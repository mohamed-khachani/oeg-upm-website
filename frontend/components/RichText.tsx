import { useRef } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { imageUrl } from '../api';
import { Markdown } from '@tiptap/markdown';
import Image from '@tiptap/extension-image';
import { TableKit } from '@tiptap/extension-table';
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Quote,
  Code2,
  Heading2,
  Link2,
  Undo2,
  Redo2,
} from 'lucide-react';
const EditorialImage = Image.extend({
  renderHTML({ HTMLAttributes }) {
    const source = HTMLAttributes.src;
    return [
      'img',
      {
        ...HTMLAttributes,
        src:
          typeof source === 'string' && source.startsWith('/')
            ? imageUrl(source)
            : source,
        referrerpolicy: 'no-referrer',
      },
    ];
  },
});
/** Edit a Markdown section visually while serializing only sections actually changed. */
export function RichText({
  value,
  onChange,
  compact = false,
}: {
  value: string;
  onChange: (value: string) => void;
  compact?: boolean;
}) {
  const change = useRef(onChange);
  change.current = onChange;
  const editor = useEditor({
    extensions: [StarterKit, EditorialImage, TableKit, Markdown],
    content: value,
    contentType: 'markdown',
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: 'visual-prose',
        'aria-label': 'Editor visual del contenido',
      },
    },
    onUpdate: ({ editor }) => change.current(editor.getMarkdown()),
  });
  if (!editor) return <div className="loading">Preparando editor…</div>;
  return (
    <div className={`rich-text ${compact ? 'compact' : ''}`}>
      <div
        className="rich-toolbar"
        role="toolbar"
        aria-label="Formato de texto"
      >
        {[
          {
            icon: Heading2,
            title: 'Título de sección',
            run: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
            active: editor.isActive('heading', { level: 2 }),
          },
          {
            icon: Bold,
            title: 'Negrita',
            run: () => editor.chain().focus().toggleBold().run(),
            active: editor.isActive('bold'),
          },
          {
            icon: Italic,
            title: 'Cursiva',
            run: () => editor.chain().focus().toggleItalic().run(),
            active: editor.isActive('italic'),
          },
          {
            icon: List,
            title: 'Lista',
            run: () => editor.chain().focus().toggleBulletList().run(),
            active: editor.isActive('bulletList'),
          },
          {
            icon: ListOrdered,
            title: 'Lista numerada',
            run: () => editor.chain().focus().toggleOrderedList().run(),
            active: editor.isActive('orderedList'),
          },
          {
            icon: Quote,
            title: 'Cita',
            run: () => editor.chain().focus().toggleBlockquote().run(),
            active: editor.isActive('blockquote'),
          },
          {
            icon: Code2,
            title: 'Bloque de código',
            run: () => editor.chain().focus().toggleCodeBlock().run(),
            active: editor.isActive('codeBlock'),
          },
          {
            icon: Link2,
            title: 'Enlace',
            run: () => {
              const url = prompt('Dirección del enlace (https://…)');
              if (url && /^https?:\/\//i.test(url))
                editor
                  .chain()
                  .focus()
                  .extendMarkRange('link')
                  .setLink({ href: url })
                  .run();
            },
            active: editor.isActive('link'),
          },
          {
            icon: Undo2,
            title: 'Deshacer',
            run: () => editor.chain().focus().undo().run(),
            active: false,
          },
          {
            icon: Redo2,
            title: 'Rehacer',
            run: () => editor.chain().focus().redo().run(),
            active: false,
          },
        ].map(({ icon: Icon, title, run, active }) => (
          <button
            type="button"
            key={title}
            title={title}
            aria-label={title}
            className={active ? 'active' : ''}
            onClick={run}
          >
            <Icon size={17} />
          </button>
        ))}
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
