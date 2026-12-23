'use strict';
const btn=document.querySelector('#downloadButton'),label=document.querySelector('#downloadLabel'),meta=document.querySelector('#releaseMeta'),list=document.querySelector('#releaseList');
function el(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e}
function bytes(n){return Number.isFinite(n)?(n/1024/1024).toLocaleString('id-ID',{maximumFractionDigits:1})+' MB':'—'}
function date(s){try{return new Intl.DateTimeFormat('id-ID',{dateStyle:'long'}).format(new Date(s))}catch{return 'Tanggal belum tersedia'}}
function safeDownload(r){if(!r||r.channel!=='stable'||!Number.isSafeInteger(r.build)||r.build<=0)return null;return '/downloads/stable/'+r.build}
function renderRelease(r){const card=el('article',undefined,'release-item'),head=el('div',undefined,'release-title');head.append(el('h3','Nadi '+r.version),el('span',date(r.published_at),'release-meta'));card.append(head,el('p','Build '+r.build+' · Android · '+bytes(r.size_bytes)));const ul=el('ul');for(const note of Array.isArray(r.changelog)?r.changelog:[])ul.append(el('li',String(note)));if(ul.children.length)card.append(ul);const url=safeDownload(r);if(url){const a=el('a','Unduh APK ↗','release-download');a.href=url;card.append(a)}const checksum=el('details');checksum.append(el('summary','SHA-256','release-checksum'),el('p',String(r.sha256||''),'release-checksum'));card.append(checksum);return card}
async function load(){
 try{const [a,b]=await Promise.all([fetch('/api/version?channel=stable',{cache:'no-store'}),fetch('/api/releases?channel=stable',{cache:'no-store'})]);if(!a.ok||!b.ok)throw Error('Release API belum tersedia.');const current=await a.json(),history=await b.json();list.replaceChildren();if(current.available&&safeDownload(current)){btn.href=safeDownload(current);btn.classList.remove('disabled');btn.removeAttribute('aria-disabled');label.textContent='Download APK';meta.textContent='v'+current.version+' · '+bytes(current.size_bytes)+' · Android 10+'}else{label.textContent='Belum ada release';meta.textContent='APK stabil belum diterbitkan. Kunjungi kembali setelah rilis.'}
 const releases=Array.isArray(history.releases)?history.releases:[];if(releases.length)for(const r of releases)list.append(renderRelease(r));else list.append(el('div','Belum ada release yang dipublikasikan.','release-item'))
 }catch{label.textContent='Release belum terhubung';meta.textContent='Tidak dapat memuat versi. Coba lagi nanti.';list.replaceChildren(el('div','Riwayat release belum tersedia.','release-item'))}
}
load();
