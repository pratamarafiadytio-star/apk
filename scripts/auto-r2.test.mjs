import assert from 'node:assert/strict';
import {test} from 'node:test';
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
