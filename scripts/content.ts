import {
  readFileSync,
  writeFileSync,
  renameSync,
  existsSync,
  mkdirSync,
} from 'node:fs';
import path from 'node:path';
import { validateFile } from '../src/lib/validation';
const [action, type, arg, date] = process.argv.slice(2);
const dirs: Record<string, string> = {
  person: 'people/active',
  publication: 'publications',
  project: 'projects',
  resource: 'resources',
  opportunity: 'opportunities/active',
  research: 'research',
};
if (action === 'add' && type && dirs[type] && arg) {
  const entity = JSON.parse(readFileSync(arg, 'utf8'));
  if (!/^[a-zA-Z0-9][a-zA-Z0-9-]*$/.test(entity.id))
    throw Error('Invalid entity id');
  const dest = `content/${dirs[type]}/${entity.id}.json`;
  if (existsSync(dest)) throw Error('Destination already exists');
  mkdirSync(path.dirname(dest), { recursive: true });
  writeFileSync(dest, JSON.stringify(entity, null, 2) + '\n', { flag: 'wx' });
  try {
    validateFile(dest);
  } catch (error) {
    throw Error(
      `Validation failed for ${dest}; correct the file before building. ${String(error)}`,
    );
  }
  console.log(`Created ${dest}. Run npm run validate.`);
} else if (
  (action === 'archive' || action === 'restore') &&
  (type === 'person' || type === 'opportunity') &&
  arg
) {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9-]*$/.test(arg)) throw Error('Invalid id');
  const group = type === 'person' ? 'people' : 'opportunities';
  const from = `content/${group}/${action === 'archive' ? 'active' : 'archive'}/${arg}.json`;
  const to = `content/${group}/${action === 'archive' ? 'archive' : 'active'}/${arg}.json`;
  if (existsSync(to)) throw Error('Destination already exists');
  const e = JSON.parse(readFileSync(from, 'utf8'));
  if (action === 'archive') {
    if (type === 'person') {
      if (
        !date ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        Number.isNaN(Date.parse(date)) ||
        new Date(date).toISOString().slice(0, 10) !== date
      )
        throw Error('Provide an end date as YYYY-MM-DD');
      e.endDate = date;
    } else e.status = 'closed';
  } else {
    if (type === 'person') e.endDate = null;
    else e.status = 'open';
  }
  writeFileSync(from, JSON.stringify(e, null, 2) + '\n');
  mkdirSync(path.dirname(to), { recursive: true });
  renameSync(from, to);
  validateFile(to);
  console.log(
    `Moved ${arg} to ${action === 'archive' ? 'archive' : 'active'}. Run npm run validate && npm run build.`,
  );
} else
  throw Error(
    'Usage: npm run content -- add person|publication|project|resource|opportunity|research FILE.json | archive person ID YYYY-MM-DD | restore person ID | archive opportunity ID | restore opportunity ID',
  );
