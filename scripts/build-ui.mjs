import {readFile,writeFile,readdir,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const src=path.join(root,'app-ui','src');
async function joinFiles(folder,extension){
 const dir=path.join(src,folder);
 const files=(await readdir(dir)).filter(n=>n.endsWith(extension)).sort();
 return (await Promise.all(files.map(async n=>'\n/* File: '+n+' */\n'+await readFile(path.join(dir,n),'utf8')))).join('\n');
}
const [template,styles,logic]=await Promise.all([readFile(path.join(src,'index.template.html'),'utf8'),joinFiles('styles','.css'),joinFiles('logic','.js')]);
if(!template.includes('/* BUILD:STYLES */')||!template.includes('/* BUILD:LOGIC */'))throw Error('Template markers missing');
const mark='data:image/svg+xml;base64,'+(await readFile(path.join(src,'nadi.svg'))).toString('base64');
const html=template.replaceAll('%%NADI_MARK%%',mark).replace('/* BUILD:STYLES */',()=>styles.replaceAll('%%NADI_MARK%%',mark)).replace('/* BUILD:LOGIC */',()=>logic);
if((html.match(/<script>/g)||[]).length!==1||(html.match(/<\/script>/g)||[]).length!==1)throw Error('Generated HTML must have exactly one script');
for(const dest of ['preview/index.html','mobile/assets/index.html']){
 const target=path.join(root,dest);
 await mkdir(path.dirname(target),{recursive:true});await writeFile(target,html,'utf8');
}
console.log('Built preview/index.html + mobile/assets/index.html ('+Buffer.byteLength(html)+' bytes)');
