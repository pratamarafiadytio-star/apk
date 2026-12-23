import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const website=process.argv.includes('website');
const folder=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..',website?'cloudflare/public':'preview');
const port=website?8081:8080;
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png'};
createServer(async(req,res)=>{
 try{
  const u=new URL(req.url,'http://localhost');
  if(website&&u.pathname.startsWith('/api/')){
   res.setHeader('Content-Type','application/json');
   if(u.pathname==='/api/version')return res.end(JSON.stringify({available:false,channel:'stable'}));
   if(u.pathname==='/api/releases')return res.end(JSON.stringify({releases:[]}));
   res.statusCode=503;return res.end(JSON.stringify({error:'Gunakan Wrangler untuk API asli.'}));
  }
  let target=path.resolve(folder,'.'+decodeURIComponent(u.pathname));
  if(target!==folder&&!target.startsWith(folder+path.sep)){res.statusCode=403;return res.end();}
  if(u.pathname.endsWith('/'))target=path.join(target,'index.html');
  const bytes=await readFile(target);res.setHeader('Content-Type',types[path.extname(target)]||'application/octet-stream');
  res.end(bytes);
 }catch{res.statusCode=404;res.end('Tidak ditemukan')}
}).listen(port,'127.0.0.1',()=>console.log('Buka http://localhost:'+port+' (Ctrl+C untuk berhenti)'));
