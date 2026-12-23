import {spawnSync} from 'node:child_process';
import {readdirSync} from 'node:fs';
function run(...args){const r=spawnSync(process.execPath,args,{stdio:'inherit'});if(r.status!==0)process.exit(r.status||1)}
run('scripts/build-ui.mjs');
for(const file of readdirSync('app-ui/tests').filter(n=>n.endsWith('.cjs')).sort())run('app-ui/tests/'+file);
run('--experimental-strip-types','--test','cloudflare/tests/releases.test.mjs');
