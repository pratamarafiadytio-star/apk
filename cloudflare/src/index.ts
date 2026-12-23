import type {Env,Channel,Release} from './types.ts';
import {fcmConfigured,sendReleasePush} from './fcm.ts';

class HttpError extends Error { status:number; constructor(status:number,message:string){super(message);this.status=status} }
const JSON_HEADERS={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
function json(data:unknown,status=200){return new Response(JSON.stringify(data),{status,headers:JSON_HEADERS})}
function channel(v:unknown):Channel {if(v==='stable'||v==='beta')return v;throw new HttpError(400,'Channel harus stable atau beta.')}
function assert(c:unknown,status:number,message:string): asserts c {if(!c)throw new HttpError(status,message)}
function releaseOrigin(req:Request,env:Env){const o=env.PUBLIC_ORIGIN||new URL(req.url).origin;const u=new URL(o);assert(u.protocol==='https:'||u.hostname==='localhost'||u.hostname==='127.0.0.1',500,'PUBLIC_ORIGIN harus HTTPS.');return u.origin}
function releaseView(r:Release,origin:string){
  let changelog:string[]=[];try{changelog=JSON.parse(r.changelog)}catch{}
  return {version:r.version,latest_version:r.version,build:r.build,version_code:r.build,channel:r.channel,min_supported_build:r.min_supported_build,sha256:r.sha256,size_bytes:r.size_bytes,published_at:r.published_at,changelog,download_url:origin+'/downloads/'+r.channel+'/'+r.build,notification_sent_at:r.notification_sent_at}
}
async function latest(env:Env,c:Channel){return env.DB.prepare('SELECT * FROM releases WHERE channel = ? ORDER BY build DESC LIMIT 1').bind(c).first<Release>()}
async function byBuild(env:Env,c:Channel,b:number){return env.DB.prepare('SELECT * FROM releases WHERE channel = ? AND build = ?').bind(c,b).first<Release>()}
async function authorized(req:Request,env:Env){
  assert(env.ADMIN_TOKEN&&env.ADMIN_TOKEN.length>=24,503,'ADMIN_TOKEN belum dikonfigurasi dengan aman.');
  const provided=req.headers.get('Authorization')||'';
  assert(provided.startsWith('Bearer ')&&provided.length<4096,401,'Token diperlukan.');
  const enc=new TextEncoder(),digest=async(s:string)=>new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(s)));
  const [a,b]=await Promise.all([digest(provided.slice(7)),digest(env.ADMIN_TOKEN)]);
  let diff=0;for(let i=0;i<a.length;i++)diff|=a[i]^b[i];
  assert(diff===0,401,'Token tidak valid.');
}
async function requestBody(req:Request){
  assert((req.headers.get('Content-Type')||'').includes('application/json'),415,'Kirim application/json.');
  const announced=Number(req.headers.get('Content-Length')||0);assert(!announced||announced<=32768,413,'Payload terlalu besar.');
  const reader=req.body?.getReader();assert(reader,400,'Body diperlukan.');const decoder=new TextDecoder();let text='',total=0;
  try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;assert(total<=32768,413,'Payload terlalu besar.');text+=decoder.decode(value,{stream:true})}text+=decoder.decode()}finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
  try{const d=JSON.parse(text);assert(d&&typeof d==='object'&&!Array.isArray(d),400,'Body tidak valid.');return d as Record<string,unknown>}catch(e){if(e instanceof HttpError)throw e;throw new HttpError(400,'JSON tidak valid.')}
}
function validateRelease(data:Record<string,unknown>){
  const c=channel(data.channel);
  const version=String(data.version||'');
  assert(/^\d{1,4}\.\d{1,4}\.\d{1,4}(?:-[0-9A-Za-z.-]{1,32})?$/.test(version),400,'Versi harus SemVer (mis. 1.0.0).');
  assert(c!=='stable'||!version.includes('-'),400,'Stable tidak boleh memiliki prerelease label.');
  const build=Number(data.build),min=Number(data.min_supported_build||0),size=Number(data.size_bytes),sha=String(data.sha256||'').toLowerCase();
  assert(Number.isSafeInteger(build)&&build>=1&&build<=2100000000,400,'Build number tidak valid.');
  assert(Number.isSafeInteger(min)&&min>=0&&min<=build,400,'Minimum supported build tidak valid.');
  assert(Number.isSafeInteger(size)&&size>0&&size<=2*1024*1024*1024,400,'Ukuran APK tidak valid.');
  assert(/^[a-f0-9]{64}$/.test(sha),400,'SHA-256 tidak valid.');
  assert(Array.isArray(data.changelog)&&data.changelog.length<=30&&data.changelog.every(x=>typeof x==='string'&&x.trim().length>0&&x.length<=300),400,'Changelog harus berupa daftar teks (maksimal 30 poin).');
  const changelog=JSON.stringify(data.changelog);
  return {c,version,build,min,size,sha,changelog,objectKey:'releases/'+c+'/'+build+'/'+sha+'.apk',notify:data.notify===true};
}
async function notify(env:Env,r:Release){
  if(r.notification_sent_at)return {status:'already_sent'};
  if(!fcmConfigured(env))return {status:'not_configured'};
  try{await sendReleasePush(env,r);const at=new Date().toISOString();await env.DB.prepare('UPDATE releases SET notification_sent_at = ? WHERE channel = ? AND build = ?').bind(at,r.channel,r.build).run();r.notification_sent_at=at;return {status:'sent'}}catch(e){console.error('Release notification failed:',e instanceof Error?e.message:'unknown');return {status:'failed',message:'Release tersimpan. Notifikasi dapat dicoba ulang.'}}
}
async function publish(req:Request,env:Env){
  await authorized(req,env);
  const v=validateRelease(await requestBody(req));
  let existing=await byBuild(env,v.c,v.build);
  if(existing){assert(existing.sha256===v.sha&&existing.version===v.version&&existing.size_bytes===v.size&&existing.min_supported_build===v.min&&existing.changelog===v.changelog,409,'Build sudah ada dengan metadata berbeda. Naikkan build number.');return json({release:releaseView(existing,releaseOrigin(req,env)),notification:{status:existing.notification_sent_at?'already_sent':'not_requested'},idempotent:true})}
  const object=await env.RELEASES.head(v.objectKey);
  assert(object&&object.size===v.size,409,'APK belum ada di R2 atau ukuran file tidak cocok.');
  // SQL guard makes monotonic release checks atomic, including concurrent attempts.
  await env.DB.prepare('INSERT INTO releases (channel,build,version,min_supported_build,sha256,size_bytes,object_key,changelog) SELECT ?,?,?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM releases WHERE channel = ? AND build >= ?)').bind(v.c,v.build,v.version,v.min,v.sha,v.size,v.objectKey,v.changelog,v.c,v.build).run();
  existing=await byBuild(env,v.c,v.build);
  assert(existing&&existing.sha256===v.sha&&existing.version===v.version&&existing.size_bytes===v.size&&existing.min_supported_build===v.min&&existing.changelog===v.changelog,409,'Build number harus lebih tinggi dari release sebelumnya.');
  const result=v.notify?await notify(env,existing):{status:'not_requested'};
  return json({release:releaseView(existing,releaseOrigin(req,env)),notification:result},201)
}
function rangeSize(value:string|null,size:number){if(!value)return null;const m=/^bytes=(\d*)-(\d*)$/.exec(value);if(!m||(!m[1]&&!m[2]))return false;let start:number,end:number;if(!m[1]){const suffix=Number(m[2]);if(!Number.isSafeInteger(suffix)||suffix<=0)return false;start=Math.max(0,size-suffix);end=size-1}else{start=Number(m[1]);end=m[2]?Math.min(Number(m[2]),size-1):size-1;}if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||end<start||start>=size)return false;return {offset:start,length:end-start+1}}
async function download(req:Request,env:Env,r:Release){
  const meta=await env.RELEASES.head(r.object_key);assert(meta&&meta.size===r.size_bytes,404,'File APK tidak tersedia.');
  const hdr=new Headers({'Content-Type':'application/vnd.android.package-archive','Content-Disposition':'attachment; filename="nadi-'+r.version+'-'+r.channel+'.apk"','Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff','Accept-Ranges':'bytes','ETag':meta.httpEtag||'"'+r.sha256+'"'});
  if(req.headers.get('If-None-Match')===hdr.get('ETag')&&!req.headers.has('Range'))return new Response(null,{status:304,headers:hdr});
  let range=rangeSize(req.headers.get('Range'),meta.size);
  if(req.headers.has('If-Range')&&req.headers.get('If-Range')!==hdr.get('ETag'))range=null;
  if(range===false){hdr.set('Content-Range','bytes */'+meta.size);return new Response(null,{status:416,headers:hdr})}
  hdr.set('Content-Length',String(range?range.length:meta.size));if(range)hdr.set('Content-Range','bytes '+range.offset+'-'+(range.offset+range.length-1)+'/'+meta.size);
  if(req.method==='HEAD')return new Response(null,{status:range?206:200,headers:hdr});
  const object=await env.RELEASES.get(r.object_key,range?{range}:undefined);assert(object?.body,404,'File APK tidak ditemukan.');
  return new Response(object.body,{status:range?206:200,headers:hdr})
}
function secureHeaders(res:Response){const h=new Headers(res.headers);h.set('X-Content-Type-Options','nosniff');h.set('Referrer-Policy','strict-origin-when-cross-origin');h.set('X-Frame-Options','DENY');h.set('Permissions-Policy','camera=(), microphone=(), geolocation=()');h.set('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");return new Response(res.body,{status:res.status,statusText:res.statusText,headers:h})}
export async function handle(req:Request,env:Env):Promise<Response>{
  const u=new URL(req.url),p=u.pathname,method=req.method;
  try{
    if(p==='/api/health'&&method==='GET')return json({ok:true,service:'nadi-releases'});
    if(p==='/api/version'&&method==='GET'){
      const c=channel(u.searchParams.get('channel')||'stable');const r=await latest(env,c);
      return r?json({available:true,...releaseView(r,releaseOrigin(req,env))}):json({available:false,channel:c,message:'Belum ada release.'})
    }
    if(p==='/api/releases'&&method==='GET'){
      const c=channel(u.searchParams.get('channel')||'stable');const list=await env.DB.prepare('SELECT * FROM releases WHERE channel = ? ORDER BY build DESC LIMIT 50').bind(c).all<Release>();
      return json({releases:list.results.map(r=>releaseView(r,releaseOrigin(req,env)))})
    }
    if(p==='/api/admin/releases'&&method==='POST')return await publish(req,env);
    if(p==='/api/admin/status'&&method==='GET'){await authorized(req,env);const stable=await latest(env,'stable'),beta=await latest(env,'beta');return json({stable:stable?releaseView(stable,releaseOrigin(req,env)):null,beta:beta?releaseView(beta,releaseOrigin(req,env)):null,fcm:fcmConfigured(env)})}
    if(p==='/api/admin/notify'&&method==='POST'){await authorized(req,env);const body=await requestBody(req),c=channel(body.channel),b=Number(body.build);assert(Number.isSafeInteger(b)&&b>0,400,'Build tidak valid.');const r=await byBuild(env,c,b);assert(r,404,'Release tidak ditemukan.');const current=await latest(env,c);assert(current?.build===b,409,'Hanya release terbaru yang dapat diberitahukan.');return json({notification:await notify(env,r)})}
    if(p==='/download'&&(method==='GET'||method==='HEAD')){const c=channel(u.searchParams.get('channel')||'stable'),r=await latest(env,c);assert(r,404,'Belum ada APK yang dirilis.');return new Response(null,{status:302,headers:{Location:releaseOrigin(req,env)+'/downloads/'+c+'/'+r.build,'Cache-Control':'no-store'}})}
    const matched=/^\/downloads\/(stable|beta)\/(\d+)$/.exec(p);
    if(matched&&(method==='GET'||method==='HEAD')){const r=await byBuild(env,channel(matched[1]),Number(matched[2]));assert(r,404,'Release tidak ditemukan.');return await download(req,env,r)}
    if(p.startsWith('/api/')||p.startsWith('/downloads/'))return json({error:'Endpoint tidak ditemukan.'},404);
    if(method!=='GET'&&method!=='HEAD')return json({error:'Metode tidak diperbolehkan.'},405);
    return secureHeaders(await env.ASSETS.fetch(req));
  }catch(e){if(e instanceof HttpError)return json({error:e.message},e.status);console.error('Nadi release API:',e instanceof Error?e.message:'unknown');return json({error:'Layanan sementara tidak tersedia.'},503)}
}
export default {fetch:handle};
