// v0.6 — Flutter host integration. Classic JS model remains migration-compatible.
function v6Native(){return !!window.NadiNativeBridge?.postMessage}
function v6Request(action,extra={}){if(v6Native()){try{window.NadiNativeBridge.postMessage(JSON.stringify({action,...extra}));return true}catch{toast('Tidak dapat menghubungi aplikasi native.')}}return false}
function v6MirrorState(raw){if(!v6Native())return false;if(raw.length>48*1024*1024){toast('Cadangan database perangkat melewati batas ukuran yang didukung. Ekspor cadangan untuk menjaga data.');return false}return v6Request('saveSnapshot',{state:raw})}
function v6StorageStatus(){
 try{return localStorage.getItem(STORE)?'present':'empty'}catch{return 'unavailable'}
}
function v6LocalSavedAt(){try{return localStorage.getItem(STORE+'.savedAt')||'0'}catch{return '0'}}
function v6RestoreSnapshot(raw,savedAt=0,force=false){
 try{if(!force&&v6StorageStatus()!=='empty')return false;let v=JSON.parse(raw);if(!v.prefs||!v.ramadan?.years||!v.journals||!['wallets','cats','tx','savings','debts','invests','tasks','habits','authors','books','goals'].every(k=>Array.isArray(v[k])))return false;localStorage.setItem(STORE,raw);if(savedAt)localStorage.setItem(STORE+'.savedAt',String(savedAt));location.reload();return true}catch{return false}
}
let nativeInfoV6={version:'0.8.0',build:8,channel:'stable',fcm:'Belum dikonfigurasi',server:'Belum dikonfigurasi'};
function v6SetNativeInfo(info){if(info&&typeof info==='object'){nativeInfoV6={...nativeInfoV6,...info};if(page==='settings')render()}}
function v6CheckUpdate(){if(!v6Request('checkUpdate'))sheet('Pembaruan aplikasi','<div class="card stack"><h3>Preview internal</h3><p class="muted">Preview ini bukan APK yang terinstal. Update Manager berjalan pada Flutter Android setelah endpoint Cloudflare dikonfigurasi.</p>'+v5Btn('Tutup','closeModal',[],'full')+'</div>')}
function v6Notifications(){if(!v6Request('notificationSettings'))toast('Notifikasi sistem tersedia pada build Android dengan konfigurasi FCM.')}
function v6UpdatePanel(){return section('Pembaruan & aplikasi','<div class="stack"><button class="card row" onclick="v6CheckUpdate()">'+icon('Download')+'<div class="grow" style="text-align:left"><h3>Cek pembaruan</h3><small>Versi '+esc(nativeInfoV6.version)+' · '+esc(nativeInfoV6.channel)+'</small></div>'+glyph('ChevronRight')+'</button><button class="card row" onclick="v6Notifications()">'+icon('Bell')+'<div class="grow" style="text-align:left"><h3>Notifikasi pembaruan</h3><small>'+esc(v6Native()?nativeInfoV6.fcm:'Memerlukan aplikasi Android')+'</small></div>'+glyph('ChevronRight')+'</button><div class="card"><div class="statline"><span>Mode aplikasi</span><b>'+esc(v6Native()?'Offline-first · Android':'Pratinjau browser')+'</b></div><div class="statline"><span>Build</span><b>'+esc(nativeInfoV6.build)+'</b></div><div class="statline"><span>Server release</span><b>'+esc(v6Native()?nativeInfoV6.server:'Belum terhubung')+'</b></div></div></div>')}
