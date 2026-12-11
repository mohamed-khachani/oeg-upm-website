/** Compatibility entry point: React assets belong to the standalone admin project. */
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const portal=fileURLToPath(new URL('../../../admin_portal/',import.meta.url));
const result=spawnSync('npm',['run',process.argv.includes('--watch')?'dev':'build'],{cwd:portal,stdio:'inherit'});
process.exit(result.status??1);
