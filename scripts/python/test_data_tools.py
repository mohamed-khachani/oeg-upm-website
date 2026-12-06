"""Integration tests use isolated copies of the repository's real data and validator."""
import contextlib
import io
import json
from pathlib import Path
import shutil
import sys
import tempfile
import unittest
from unittest.mock import patch
import zipfile

sys.path.insert(0, str(Path(__file__).parent))
from oeg_data.cli import main
from oeg_data.store import Store, snapshot, read_json

ROOT = Path(__file__).resolve().parents[2]


class DataToolsTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        for folder in ('content', 'public', 'schemas'):
            shutil.copytree(ROOT / folder, self.root / folder)
        for folder in ('scripts', 'src', 'node_modules'):
            (self.root / folder).symlink_to(ROOT / folder, target_is_directory=True)
        self.store = Store(self.root)

    def tearDown(self):
        self.tmp.cleanup()

    def cli(self, *args, ok=True):
        output = io.StringIO()
        with contextlib.redirect_stdout(output), contextlib.redirect_stderr(output):
            status = main(['--root', str(self.root), *map(str, args)])
        self.assertEqual(status, 0 if ok else 1, output.getvalue())
        return output.getvalue()

    def input_json(self, data, name='input.json'):
        p = self.root / name
        p.write_text(json.dumps(data), encoding='utf-8')
        return p

    def blog(self, *extra):
        return self.cli('new', 'blog', 'test-post', '--title-en', 'Test article', '--title-es', 'Artículo de prueba',
                        '--description-en', 'Educational test.', '--description-es', 'Prueba educativa.',
                        '--source', 'https://example.org/article', *extra)

    def test_validate_existing_data_and_schema_templates(self):
        self.cli('check')
        for kind in ('person', 'project', 'publication', 'resource', 'research', 'blog', 'opportunity', 'organization', 'award', 'page'):
            d = json.loads(self.cli('template', kind, 'test-record'))
            self.assertEqual(d['id'], 'test-record')
        self.assertIsInstance(json.loads(self.cli('template', 'config', 'navigation')), list)

    def test_blog_draft_dry_run_and_publish(self):
        before = snapshot(self.root)
        self.blog('--dry-run')
        self.assertEqual(before, snapshot(self.root))
        self.assertFalse((self.root / '.content-backups').exists())
        self.blog()
        p = self.root / 'content/blog/test-post/metadata.json'
        self.assertEqual(read_json(p)['status'], 'draft')
        self.cli('publish', 'blog', 'test-post', '--date', '2026-12-06', ok=False)
        body = self.root / 'body.mdx'
        body.write_text('An educational article.\n\n## Example\n\nReviewed content.\n', encoding='utf-8')
        self.cli('edit', 'blog', 'test-post', '--body-en', body, '--body-es', body)
        self.cli('publish', 'blog', 'test-post', '--date', '2027-01-01')
        self.assertEqual(read_json(p)['publishedAt'], '2027-01-01')
        self.cli('unpublish', 'blog', 'test-post')
        self.assertEqual(read_json(p)['status'], 'draft')

    def test_invalid_create_and_patch_are_atomic(self):
        before = snapshot(self.root)
        self.cli('new', 'person', 'invalid-person', ok=False)
        self.cli('edit', 'person', 'dgarijo', '--set', '/source="not a URL"', ok=False)
        self.cli('edit', 'person', 'dgarijo', '--set', '/slug="another-slug"', ok=False)
        self.assertEqual(before, snapshot(self.root))
        self.assertFalse((self.root / '.content-backups').exists())

    def test_create_every_entity_type_using_schema_records(self):
        from oeg_data.operations import scaffold
        for kind in ('person', 'project', 'publication', 'resource', 'research', 'opportunity', 'organization', 'award', 'page'):
            existing = self.store.records(kind)
            if existing:
                d = read_json(existing[0])
                d.update(id='test-' + kind, slug='test-' + kind)
                if kind == 'page':
                    d.pop('slug', None)
            else:
                d = scaffold(self.store, kind, 'test-' + kind)
                d.update(title={'en': 'Test', 'es': 'Prueba'}, description={'en': 'Test', 'es': 'Prueba'}, source='https://example.org/test')
                if kind == 'opportunity':
                    d.update(type='research', publishedAt='2026-12-06')
                if kind == 'award':
                    d['year'] = 2026
            self.cli('new', kind, 'test-' + kind, '--data', self.input_json(d))
            self.assertTrue(self.store.locate(kind, 'test-' + kind).exists())

    def test_archive_restore_and_references(self):
        self.assertIn('authors', self.cli('references', 'person', 'dgarijo'))
        self.cli('remove', 'person', 'dgarijo', '--confirm', 'dgarijo', ok=False)
        self.cli('archive', 'person', 'dgarijo', '--date', '2026-02-30', ok=False)
        self.cli('archive', 'person', 'dgarijo', '--date', '2026-12-06')
        archived = self.root / 'content/people/archive/dgarijo.json'
        self.assertEqual(read_json(archived)['endDate'], '2026-12-06')
        self.cli('restore', 'person', 'dgarijo')
        self.assertFalse(archived.exists())
        self.assertIsNone(read_json(self.store.locate('person', 'dgarijo'))['endDate'])

    def test_relationships_config_pages_and_translations(self):
        self.blog()
        self.cli('link', 'blog', 'test-post', 'researchAreaIds', 'data-integration')
        self.cli('link', 'blog', 'test-post', 'researchAreaIds', 'data-integration')
        self.cli('link', 'blog', 'test-post', 'researchAreaIds', 'dgarijo', ok=False)
        p = self.store.locate('blog', 'test-post')
        self.assertEqual(read_json(p)['researchAreaIds'], ['data-integration'])
        self.cli('unlink', 'blog', 'test-post', 'researchAreaIds', 'data-integration')
        self.cli('edit', 'config', 'site', '--set', '/name="Example group"')
        self.cli('edit', 'page', 'home', '--set', '/title/en="A new title"')
        self.cli('translate', 'test-key', '--en', 'A label', '--es', 'Una etiqueta')
        self.assertEqual(read_json(self.root / 'content/translations/es.json')['test-key'], 'Una etiqueta')
        self.cli('remove', 'page', 'home', '--confirm', 'home', ok=False)

    def test_asset_attachment_and_rejection(self):
        self.blog()
        image = next((self.root / 'public/editorial').glob('*.webp'))
        self.cli('asset-add', image, '--name', 'test-photo.webp', '--type', 'blog', '--id', 'test-post')
        self.assertEqual(read_json(self.store.locate('blog', 'test-post'))['photo'], '/media/test-photo.webp')
        self.cli('asset-add', image, '--name', '../escape.webp', ok=False)
        bad = self.root / 'bad.svg'
        bad.write_text('<svg><script>alert(1)</script></svg>')
        self.cli('asset-add', bad, ok=False)
        bad.write_text('<svg xmlns="http://www.w3.org/2000/svg"><a href="jav&#97;script:alert(1)"><rect /></a></svg>')
        self.cli('asset-add', bad, ok=False)

    def test_export_import_undo_and_edit_conflicts(self):
        bundle = self.root / 'data.zip'
        self.cli('export', bundle, '--assets')
        before = snapshot(self.root)
        self.cli('import', bundle)
        self.assertEqual(before, snapshot(self.root))
        self.cli('edit', 'config', 'site', '--set', '/name="Changed"')
        backup = json.loads(self.cli('backups'))[-1]
        self.cli('import', bundle, ok=False)
        self.cli('import', bundle, '--replace', '--dry-run')
        self.cli('undo', backup)
        self.assertEqual(before, snapshot(self.root))
        self.cli('undo', backup, ok=False)

    def test_zip_traversal_and_broken_relationship_import(self):
        before = snapshot(self.root)
        bundle = self.root / 'evil.zip'
        with zipfile.ZipFile(bundle, 'w') as z:
            z.writestr('content/../../escape.json', '{}')
        self.cli('import', bundle, ok=False)
        with zipfile.ZipFile(bundle, 'w') as z:
            data = read_json(self.store.locate('person', 'dgarijo'))
            data['affiliationId'] = 'nonexistent'
            z.writestr('content/people/active/dgarijo.json', json.dumps(data))
        self.cli('import', bundle, '--replace', ok=False)
        self.assertEqual(before, snapshot(self.root))

    def test_failed_commit_rolls_back_and_keeps_backup(self):
        before = snapshot(self.root)
        write = self.store._write
        calls = []
        def fail_second(p, data):
            calls.append(p)
            if len(calls) == 2:
                raise OSError('Simulated disk failure')
            write(p, data)
        with patch.object(self.store, '_write', side_effect=fail_second), self.assertRaises(OSError):
            with self.store.transaction() as tree:
                for lang in ('en', 'es'):
                    p = tree / f'content/translations/{lang}.json'
                    d = read_json(p)
                    d['test'] = 'Test'
                    p.write_text(json.dumps(d))
        self.assertEqual(before, snapshot(self.root))
        self.assertTrue(list((self.root / '.content-backups').glob('*/manifest.json')))

    def test_concurrent_edit_is_not_overwritten(self):
        p = self.root / 'content/translations/en.json'
        with self.assertRaises(ValueError):
            with self.store.transaction() as tree:
                target = tree / 'content/pages/home.json'
                data = read_json(target)
                data['title']['en'] = 'Staged title'
                target.write_text(json.dumps(data))
                data = read_json(p)
                data['external-change'] = 'External edit'
                p.write_text(json.dumps(data))
        self.assertEqual(read_json(p)['external-change'], 'External edit')
        self.assertNotEqual(read_json(self.root / 'content/pages/home.json')['title']['en'], 'Staged title')

    def test_opportunity_archive_and_restore(self):
        from oeg_data.operations import scaffold
        d = scaffold(self.store, 'opportunity', 'test-opportunity')
        d.update(title={'en': 'Test position', 'es': 'Puesto de prueba'},
                 description={'en': 'Test', 'es': 'Prueba'}, source='https://example.org/job',
                 type='doctoral', publishedAt='2026-12-06')
        self.cli('new', 'opportunity', 'test-opportunity', '--data', self.input_json(d))
        self.cli('archive', 'opportunity', 'test-opportunity')
        self.assertEqual(read_json(self.root / 'content/opportunities/archive/test-opportunity.json')['status'], 'closed')
        self.cli('restore', 'opportunity', 'test-opportunity')
        self.assertEqual(read_json(self.store.locate('opportunity', 'test-opportunity'))['status'], 'open')

    def test_publish_review_cannot_be_bypassed_and_media_paths_are_checked(self):
        self.blog()
        before = snapshot(self.root)
        self.cli('edit', 'blog', 'test-post', '--set', '/status="published"', ok=False)
        self.cli('edit', 'config', 'media', '--set', '/home/src="/editorial/not-found.webp"', ok=False)
        self.assertEqual(before, snapshot(self.root))

    def test_catalogue_wrapper_uses_staging_and_explicit_provenance(self):
        from oeg_data import operations
        source = self.root / 'catalogue'
        source.mkdir()
        (source / 'cards_data.json').write_text('[]')
        original = operations.subprocess.run
        def run(command, **kwargs):
            if str(command[1]).endswith('import-software-catalog.mjs'):
                self.assertNotEqual(Path(kwargs['cwd']), self.root)
                self.assertEqual(kwargs['env']['OEG_CATALOG_DATE'], '2026-12-06')
                self.assertEqual(kwargs['env']['OEG_CATALOG_COMMIT'], 'a' * 40)
                p = Path(kwargs['cwd']) / 'content/resources/morph-kgc.json'
                data = read_json(p)
                data['catalogUpdatedAt'] = kwargs['env']['OEG_CATALOG_DATE']
                p.write_text(json.dumps(data))
                return None
            return original(command, **kwargs)
        with patch.object(operations.subprocess, 'run', side_effect=run):
            self.cli('catalog-sync', source, '--commit', 'a' * 40, '--date', '2026-12-06', '--dry-run')
        self.assertNotEqual(read_json(self.root / 'content/resources/morph-kgc.json')['catalogUpdatedAt'], '2026-12-06')

    def test_lock_and_active_zip_assets_are_rejected(self):
        lock = self.root / '.content-tools.lock'
        lock.write_text('another operation')
        self.cli('translate', 'new-key', '--en', 'Test', '--es', 'Prueba', ok=False)
        self.assertTrue(lock.exists())
        lock.unlink()
        bundle = self.root / 'unsafe.zip'
        with zipfile.ZipFile(bundle, 'w') as z:
            z.writestr('public/media/unsafe.svg', '<svg><script>alert(1)</script></svg>')
        self.cli('import', bundle, ok=False)
        self.assertFalse((self.root / 'public/media/unsafe.svg').exists())


if __name__ == '__main__':
    unittest.main()
