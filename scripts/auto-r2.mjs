// Windows-only opt-in. The pre-push hook never holds up a push for a Flutter build.
import {execFileSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, writeFileSync, unlinkSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here=fileURLToPath(import.meta.url);
const root=path.dirname(path.dirname(here));
const logDir=path.join(root,'build','auto-r2');
const hookBody='#!/bin/sh\n# Nadi private R2 candidates\nnode scripts/auto-r2.mjs hook "$@" || echo "Nadi: gagal menjadwalkan kandidat R2." >&2\nexit 0\n';
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',windowsHide:true}).trim();
const isCommit=sha=>/^[0-9a-f]{40}$/.test(sha)&&!/^0+$/.test(sha);
export function isOrigin(url){
 return /^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)pratamarafiadytio-star\/apk(?:\.git)?\/?$/i.test(url);
}
export function pushedCommit(remote,url,updates){
 if(remote!=='origin'||!isOrigin(url))return;
 for(const line of updates.trim().split(/\r?\n/)){
  const [,sha,ref,old]=line.split(' ');
  if(ref==='refs/heads/main'&&isCommit(sha)&&sha!==old)return sha;
 }
}
function install(remove){
 const hooks=path.resolve(root,git('rev-parse','--git-path','hooks'));
 const local=path.resolve(root,git('rev-parse','--git-common-dir'),'hooks');
 if(hooks!==local)throw Error('Ada core.hooksPath khusus. Konfigurasi hook tidak diubah.');
 const file=path.join(hooks,'pre-push');
 if(existsSync(file)&&readFileSync(file,'utf8')!==hookBody)throw Error('Hook pre-push lain sudah ada, tidak ditimpa.');
 if(remove){
  if(existsSync(file))unlinkSync(file);
  console.log('Otomatisasi lokal Nadi nonaktif.');
  return;
 }
 if(!isOrigin(git('remote','get-url','--push','origin')))throw Error('Periksa URL origin Nadi.');
 for(const f of ['mobile/android/key.properties','mobile/android/nadi-release.jks']){
  if(!existsSync(path.join(root,f)))throw Error('Belum ada '+f);
 }
 mkdirSync(hooks,{recursive:true});
 if(!existsSync(file))writeFileSync(file,hookBody,{mode:0o755,flag:'wx'});
 console.log('Otomatisasi Nadi aktif untuk push ke origin/main dari clone ini.');
}
function run(mode,remote,url){
 if(process.platform!=='win32')throw Error('Jalankan dari Windows dengan Flutter dan Wrangler Nadi.');
 if(mode==='install'||mode==='uninstall')return install(mode==='uninstall');
 if(mode==='status'){
  const sha=git('rev-parse','refs/remotes/origin/main').slice(0,12);
  const log=path.join(logDir,sha+'.log');
  console.log('origin/main '+sha);
  if(!existsSync(log))return console.log('Belum ada log otomatis untuk commit ini.');
  console.log(log);
  console.log(readFileSync(log,'utf8').trim().split(/[\r\n]+/).slice(-16).join('\n'));
  return;
 }
 const hook=mode==='hook';
 if(!hook&&!['retry','verify'].includes(mode))throw Error('Gunakan install, uninstall, status, retry, atau verify.');
 const sha=hook?pushedCommit(remote,url,readFileSync(0,'utf8')):git('rev-parse','HEAD');
 if(!sha)return;
 if(!isCommit(sha))throw Error('Commit tidak valid.');
 if(hook){
  // Git also invokes pre-push on dry runs. Require a new tracking-ref update.
  let previous='';
  try{previous=git('rev-parse','--verify','refs/remotes/origin/main')}catch{}
  if(previous===sha)return;
  const diff=git('diff','--name-only',previous||git('rev-list','--max-parents=0',sha).split('\n')[0],sha,
    '--','app-ui/src','mobile','release/notes.json','scripts/candidate.ps1','scripts/auto-r2.mjs','scripts/auto-r2.ps1','scripts/r2-manifest.ps1');
  if(previous&&!diff)return;
 }
 const env={...process.env,GIT_TERMINAL_PROMPT:'0',GCM_INTERACTIVE:'never'};
 for(const k of Object.keys(env))if(/^GIT_(?:DIR|WORK_TREE|INDEX_FILE|PREFIX|OBJECT_DIRECTORY|ALTERNATE_OBJECT_DIRECTORIES|COMMON_DIR|QUARANTINE_PATH)$/.test(k))delete env[k];
 const args=['-NoProfile','-NonInteractive','-ExecutionPolicy','RemoteSigned','-File',path.join(root,'scripts','auto-r2.ps1'),'-Commit',sha];
 if(mode==='verify')args.push('-VerifyOnly');
 if(hook)args.push('-WaitForPush');
 const options={cwd:root,env,windowsHide:true};
 if(!hook)return execFileSync('powershell.exe',args,{...options,stdio:'inherit'});
 mkdirSync(logDir,{recursive:true});
 const name=sha.slice(0,12)+'.log';
 const log=path.join(logDir,name);
 writeFileSync(log,'Menunggu konfirmasi push '+sha+'\n');
 args.push('-LogFile',log);
 env.NADI_AUTO_COMMIT=sha;
 env.NADI_AUTO_LOG=log;
 // Windows PowerShell requires a console. Start it hidden and give it its own handles.
 execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',
  "Start-Process -FilePath powershell.exe -WindowStyle Hidden -ArgumentList ('-NoProfile -NonInteractive -ExecutionPolicy RemoteSigned -File scripts/auto-r2.ps1 -WaitForPush -Commit '+$env:NADI_AUTO_COMMIT+' -LogFile \"'+$env:NADI_AUTO_LOG+'\"')"
 ],options);
 console.error('Nadi: menunggu push sukses. Log build/auto-r2/'+name);
}
if(process.argv[1]&&path.relative(path.resolve(process.argv[1]),here)===''){
 try{run(...process.argv.slice(2))}catch(e){console.error(e.message);process.exitCode=1}
}
