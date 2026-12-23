import type {Env, Release} from './types.ts';
const utf8=new TextEncoder();
function b64url(input: ArrayBuffer|Uint8Array|string) {
  const bytes=typeof input==='string'?utf8.encode(input):input instanceof Uint8Array?input:new Uint8Array(input);
  let binary='';for (let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(binary).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
}
export function fcmConfigured(env:Env){return !!(env.FCM_PROJECT_ID&&env.FCM_CLIENT_EMAIL&&env.FCM_PRIVATE_KEY)}
async function getToken(env:Env){
  if(!fcmConfigured(env))throw Error('FCM belum dikonfigurasi');
  const pem=env.FCM_PRIVATE_KEY!.replace(/\\n/g,'\n');
  const der=Uint8Array.from(atob(pem.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g,'')),c=>c.charCodeAt(0));
  const key=await crypto.subtle.importKey('pkcs8',der,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);
  const now=Math.floor(Date.now()/1000);
  const assertion=b64url(JSON.stringify({alg:'RS256',typ:'JWT'}))+'.'+b64url(JSON.stringify({
    iss:env.FCM_CLIENT_EMAIL,scope:'https://www.googleapis.com/auth/firebase.messaging',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600
  }));
  const signed=assertion+'.'+b64url(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,utf8.encode(assertion)));
  const response=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:signed})});
  if(!response.ok)throw Error('Autentikasi FCM gagal');
  const data=await response.json() as {access_token?: string};if(!data.access_token)throw Error('Token FCM tidak tersedia');return data.access_token;
}
export async function sendReleasePush(env:Env,release:Release){
  const token=await getToken(env);
  const result=await fetch('https://fcm.googleapis.com/v1/projects/'+encodeURIComponent(env.FCM_PROJECT_ID!)+'/messages:send',{
    method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
    body:JSON.stringify({message:{topic:'nadi_release_'+release.channel,notification:{title:'Nadi '+release.version+' tersedia',body:'Buka Nadi untuk melihat pembaruan terbaru.'},data:{type:'release',channel:release.channel,build:String(release.build)},android:{priority:'NORMAL',notification:{channel_id:'nadi_updates',tag:'nadi-release'}}}})
  });
  if(!result.ok)throw Error('FCM menolak permintaan ('+result.status+')');
}
