import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {handle} from '../src/index.ts';

function fixture(){
 const sql=new DatabaseSync(':memory:');sql.exec(readFileSync(new URL('../migrations/0001_releases.sql',import.meta.url),'utf8'));
 const files=new Map(); 
 const env={ADMIN_TOKEN:'test-admin-token-very-long-1234567890',PUBLIC_ORIGIN:'https://nadi.example.test',
  DB:{prepare(q){const s=sql.prepare(q);let args=[];return {bind(...v){args=v;return this},async first(){return s.get(...args)||null},async all(){return {results:s.all(...args)}},async run(){const r=s.run(...args);return {meta:{changes:r.changes}}}}}},
  RELEASES:{async head(key){let b=files.get(key);return b?{size:b.length,httpEtag:'"'+createHash('sha256').update(b).digest('hex')+'"'}:null},async get(key,opts){let b=files.get(key);if(!b)return null;const chunk=opts?.range?b.subarray(opts.range.offset,opts.range.offset+opts.range.length):b;return {size:b.length,body:new ReadableStream({start(c){c.enqueue(new Uint8Array(chunk));c.close()}})}}},
  ASSETS:{async fetch(){return new Response('<html></html>',{headers:{'Content-Type':'text/html'}})}}};
 const bytes=Buffer.from('test binary not a real apk'),sha=createHash('sha256').update(bytes).digest('hex');
 function upload(channel,build,content=bytes){const hash=createHash('sha256').update(content).digest('hex');files.set('releases/'+channel+'/'+build+'/'+hash+'.apk',content);return {sha256:hash,size_bytes:content.length}}
 function req(p,opts={}){return handle(new Request('https://nadi.example.test'+p,opts),env)}
 function release(channel='stable',build=6,version='0.6.0'){return {channel,build,version,min_supported_build:0,sha256:sha,size_bytes:bytes.length,changelog:['Catatan perubahan'],notify:false}}
 function post(path,data,authenticated=true){return req(path,{method:'POST',headers:{'Content-Type':'application/json',...(authenticated?{Authorization:'Bearer '+env.ADMIN_TOKEN}:{})},body:JSON.stringify(data)})}
 return {env,sql,files,bytes,sha,req,release,post,upload}
}
test('empty release API is valid and download remains unavailable',async()=>{const f=fixture();let r=await f.req('/api/version');assert.equal(r.status,200);assert.equal((await r.json()).available,false);assert.equal((await f.req('/download')).status,404)});
test('auth and payload validation, no publish before R2 file, stable prerelease rejected',async()=>{const f=fixture();assert.equal((await f.post('/api/admin/releases',f.release(),false)).status,401);assert.equal((await f.post('/api/admin/releases',{...f.release(),sha256:'invalid'})).status,400);assert.equal((await f.post('/api/admin/releases',f.release())).status,409);assert.equal((await f.post('/api/admin/releases',f.release('stable',6,'1.0.0-beta.1'))).status,400)});
test('release publish, idempotency, history, channel isolation, monotonic build, download and Range',async()=>{
 const f=fixture();f.upload('stable',6);let response=await f.post('/api/admin/releases',f.release());assert.equal(response.status,201);let first=await response.json();assert.equal(first.release.build,6);assert.equal(first.release.download_url,'https://nadi.example.test/downloads/stable/6');
 response=await f.post('/api/admin/releases',f.release());assert.equal(response.status,200);assert.equal((await response.json()).idempotent,true);
 assert.equal((await f.post('/api/admin/releases',{...f.release(),changelog:['different']})).status,409);
 f.upload('stable',5);assert.equal((await f.post('/api/admin/releases',f.release('stable',5,'0.5.0'))).status,409);
 f.upload('beta',7);assert.equal((await f.post('/api/admin/releases',f.release('beta',7,'0.7.0-beta.1'))).status,201);
 assert.equal((await (await f.req('/api/version?channel=stable')).json()).build,6);assert.equal((await (await f.req('/api/version?channel=beta')).json()).build,7);
 const list=await (await f.req('/api/releases')).json();assert.equal(list.releases.length,1);
 const dl=await f.req('/download');assert.equal(dl.status,302);assert.equal(dl.headers.get('location'),first.release.download_url);
 const body=await f.req('/downloads/stable/6');assert.equal(body.status,200);assert.deepEqual(Buffer.from(await body.arrayBuffer()),f.bytes);assert.equal(body.headers.get('content-type'),'application/vnd.android.package-archive');
 const range=await f.req('/downloads/stable/6',{headers:{Range:'bytes=0-3'}});assert.equal(range.status,206);assert.equal(range.headers.get('content-range'),'bytes 0-3/'+f.bytes.length);assert.equal(await range.text(),'test');
 const head=await f.req('/downloads/stable/6',{method:'HEAD'});assert.equal(head.status,200);assert.equal(Number(head.headers.get('content-length')),f.bytes.length);
 assert.equal((await f.req('/downloads/stable/6',{headers:{Range:'bytes=999-'}})).status,416);
 f.upload('stable',8);const newer=await f.post('/api/admin/releases',{...f.release('stable',8,'0.8.0'),notify:true});assert.equal(newer.status,201);assert.equal((await newer.json()).notification.status,'not_configured');
 assert.equal((await f.post('/api/admin/notify',{channel:'stable',build:6})).status,409);
 const status=await f.req('/api/admin/status',{headers:{Authorization:'Bearer '+f.env.ADMIN_TOKEN}});assert.equal(status.status,200);assert.equal((await status.json()).stable.build,8);
});
test('static assets have security headers; health exposes no secrets',async()=>{const f=fixture();const r=await f.req('/');assert.match(r.headers.get('Content-Security-Policy'),/script-src 'self'/);const health=await (await f.req('/api/health')).json();assert.equal(health.ok,true);assert(!JSON.stringify(health).includes(f.env.ADMIN_TOKEN))});
