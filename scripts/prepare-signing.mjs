import {writeFileSync,existsSync} from 'node:fs';
const {KEYSTORE_B64,STORE_PASSWORD,KEY_PASSWORD,KEY_ALIAS,GOOGLE_SERVICES_B64}=process.env;
if(![KEYSTORE_B64,STORE_PASSWORD,KEY_PASSWORD,KEY_ALIAS].every(x=>typeof x==='string'&&x.length))throw Error('Signing secrets belum lengkap');
if(!existsSync('mobile/android/app'))throw Error('Jalankan npm run setup:mobile');
const property=s=>s.replace(/\\/g,'\\\\').replace(/\r/g,'\\r').replace(/\n/g,'\\n').replace(/\t/g,'\\t').replace(/ /g,'\\ ').replace(/[:=#!]/g,'\\$&');
writeFileSync('mobile/android/nadi-release.jks',Buffer.from(KEYSTORE_B64,'base64'),{mode:0o600});
writeFileSync('mobile/android/key.properties',[
 'storeFile=../nadi-release.jks','storePassword='+property(STORE_PASSWORD),'keyPassword='+property(KEY_PASSWORD),'keyAlias='+property(KEY_ALIAS)
].join('\n')+'\n',{mode:0o600});
if(GOOGLE_SERVICES_B64){const bytes=Buffer.from(GOOGLE_SERVICES_B64,'base64');JSON.parse(bytes.toString('utf8'));writeFileSync('mobile/android/app/google-services.json',bytes,{mode:0o600})}
console.log('Signing material siap (tidak dicetak).');
