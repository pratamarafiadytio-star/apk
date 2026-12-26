import assert from 'node:assert/strict';
import {test} from 'node:test';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {pushedCommit} from './auto-r2.mjs';

const url='https://github.com/pratamarafiadytio-star/apk.git';
const prev='a'.repeat(40),head='b'.repeat(40),zero='0'.repeat(40);
const update='refs/heads/main '+head+' refs/heads/main '+prev;
test('Nadi selects only updates sent to its main branch',()=>{
 assert.equal(pushedCommit('origin',url,update),head);
 assert.equal(pushedCommit('origin','git@github.com:pratamarafiadytio-star/apk.git','refs/tags/v1 '+head+' refs/tags/v1 '+zero+'\r\n'+update),head);
 for(const remote of ['legacy','new'])assert.equal(pushedCommit(remote,url,update),undefined);
 for(const other of [url+'-fork',url.replace('github.com','github.com.example.org')])assert.equal(pushedCommit('origin',other,update),undefined);
});
test('Nadi ignores empty, unchanged, deleted and non-main updates',()=>{
 for(const line of ['',update.replace(prev,head),update.replace(head,zero),update.replaceAll('/main','/dev'),update.replace(head,'bad')]){
  assert.equal(pushedCommit('origin',url,line),undefined);
 }
});

test('R2 only treats an explicit missing key as a free build number', {skip:process.platform!=='win32'},()=>{
 const script=String.raw`
  $ErrorActionPreference='Stop'
  . ./scripts/r2-manifest.ps1
  $esc=[char]27
  $record=[System.Management.Automation.ErrorRecord]::new(
      [Exception]::new("The specified $esc[31mkey$esc[0m does not exist."),'NativeCommandError','NotSpecified',$null)
  if (!(Test-NadiMissingKey @($record))) {throw 'Missed native error'}
  if (!(Test-NadiMissingKey @('The specified key does','not exist.'))) {throw 'Missed line break'}
  if (!(Test-NadiMissingKey @('NoSuchKey'))) {throw 'Missed S3 code'}
  foreach ($reason in '404 Not Found','NoSuchBucket','Unauthorized','Authentication error','fetch failed','') {
    if (Test-NadiMissingKey @($reason)) {throw "Unsafe classification: $reason"}
  }
 `;
 execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','RemoteSigned','-Command',script],
  {cwd:fileURLToPath(new URL('../',import.meta.url)),windowsHide:true});
});
