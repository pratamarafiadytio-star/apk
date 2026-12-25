const v7Palettes=[
 {id:'sakura',name:'🌸 Sakura Milk',accent:'#BA426E',hero:'#8E3155',bg:'#FFF5F8',surface:'#FFFCFD',soft:'#FFCDDF',ink:'#482735',muted:'#876B78',line:'#F0D8E1',outer:'#F3E2E8',peach:'#F7E5D9'},
 {id:'peach-blush',name:'🍑 Peach Blush',accent:'#B65345',hero:'#8E3F37',bg:'#FFF6EF',surface:'#FFFCF8',soft:'#FFC8B8',ink:'#49302B',muted:'#8D7068',line:'#F1DDD4',outer:'#F3E5DD',peach:'#F8E3D7'},
 {id:'rose-latte',name:'🌷 Rose Latte',accent:'#844858',hero:'#683643',bg:'#FAF2F0',surface:'#FFFCFB',soft:'#DCB2B6',ink:'#402B30',muted:'#806B6D',line:'#EAD9D7',outer:'#EFE2DF',peach:'#F5E5DC'},
 {id:'lilac-pink',name:'🪻 Lilac Pink',accent:'#8E499A',hero:'#6E3979',bg:'#FBF5FF',surface:'#FFFCFF',soft:'#EDC8F3',ink:'#3C2B42',muted:'#78677D',line:'#E9DCEB',outer:'#EEE4F0',peach:'#F7E4E5'}
];
themeCatalog.splice(0,themeCatalog.length,...v7Palettes);
function v7NormalizePrefs(){
 let p=state.prefs,legacy={sage:['sakura','#427D62'],pink:['sakura','#B45477'],lavender:['lilac-pink','#7864AD'],blue:['sakura','#467DB1'],peach:['peach-blush','#BC6A48'],mint:['rose-latte','#358781']};
 if(!themeCatalog.some(t=>t.id===p.theme)){
  let [next,oldAccent]=legacy[p.theme]||['sakura',''];
  p.theme=next;
  if(typeof p.accent!=='string'||!p.accent||p.accent.toLowerCase()===oldAccent.toLowerCase())p.accent=themeCatalog.find(t=>t.id===next).accent;
 }
 if(!/^#[0-9a-f]{6}$/i.test(p.accent||''))p.accent=themeCatalog.find(t=>t.id===p.theme).accent;
 if(!['id','en'].includes(p.language))p.language='id';
}
v7NormalizePrefs();
const v7BaseMigratePrefs=migrate;
migrate=function(){v7BaseMigratePrefs();v7NormalizePrefs()};

function v7FreeMinutes(tasks){
 let blocks=tasks.filter(t=>t.start&&t.end).map(t=>[min(t.start),min(t.end)]).filter(([a,b])=>b>a).sort((a,b)=>a[0]-b[0]),used=0,end=0;
 for(let [start,finish] of blocks){let left=Math.max(start,end);if(finish>left)used+=finish-left;end=Math.max(end,finish)}
 return Math.max(0,1440-used);
}
const v7OriginalPlanner=planner;
planner=function(){
 let start=state.prefs.start,end=state.prefs.end,html;
 state.prefs.start='00:00';state.prefs.end='24:00';
 try{html=v7OriginalPlanner()}finally{state.prefs.start=start;state.prefs.end=end}
 let tasks=tasksFor(selectedDate),free=hours(v7FreeMinutes(tasks)),planned=tasks.reduce((s,t)=>s+duration(t),0),oldFree=hours(Math.max(0,1440-planned));
 html=html.replace('<small>Waktu kosong</small><div class="metric">'+oldFree+'</div>','<small>Waktu kosong · 24 jam</small><div class="metric">'+free+'</div>');
 html=html.replace('<small>Waktu kosong (total blok)</small><b>'+oldFree+'</b>','<small>Waktu kosong dari 24 jam</small><b>'+free+'</b>');
 return html.replace('Jam aktif 00:00–24:00','Rencana seluruh hari · 24 jam');
};

const v7BaseMigrate=v5Migrate;
v5Migrate=function(){
 v7BaseMigrate();
 for(let r of Object.values(state.ramadan.years||{})){
  for(let t of r.tilawah||[]){
   if(!Number.isFinite(Number(t.pages))||Number(t.pages)<=0){
    let quantity=num(t.quantity??t.pages);
    t.pages=t.unit==='juz'?Math.round(quantity*r.mushafPages/30*100)/100:quantity;
   }
  }
 }
};
function v7AllTilawah(){
 let order=0,all=[];
 for(let [year,r] of Object.entries(state.ramadan.years||{}).sort(([a],[b])=>Number(a)-Number(b))){
  for(let t of r.tilawah||[])all.push({t,year,order:order++});
 }
 return all.sort((a,b)=>String(a.t.date||'').localeCompare(String(b.t.date||''))||
  String(a.t.updatedAt||a.t.recordedAt||'').localeCompare(String(b.t.updatedAt||b.t.recordedAt||''))||a.order-b.order);
}
const v7BaseRamTilawah=ramTilawahV5;
ramTilawahV5=function(r){
 let html=v7BaseRamTilawah(r).replace('Posisi terakhir','Posisi terakhir periode ini'),all=v7AllTilawah(),last=all.at(-1),pages=all.reduce((s,x)=>s+num(x.t.pages),0),perMushaf=Math.max(1,num(r.mushafPages)||604),lastPosition=last?'<div class="card"><h3>'+esc(last.t.surah||'Surah belum dicatat')+'</h3><small>Juz '+esc(last.t.juz||'—')+' · Ayat '+esc(last.t.ayah||'—')+' · Tanggal '+esc(last.t.date||'—')+'</small><small>Catatan '+esc(last.year)+' H</small></div>':empty('Belum ada posisi tilawah yang dicatat.');
 return html+section('Perjalanan tilawah keseluruhan','<div class="card"><div class="row between"><div><small>Total bacaan lintas periode</small><div class="metric">'+fmtN(pages)+' halaman</div></div><div style="text-align:right"><small>Khatam</small><div class="metric">'+fmtN(pages/perMushaf)+'×</div><small>'+Math.floor(pages/perMushaf)+' khatam penuh</small></div></div></div>')+section('Posisi terakhir · berdasarkan tanggal',lastPosition);
};

const v7BaseReportLines=personalReportLines;
personalReportLines=function(module,opts={}){
 if(module!=='ramadan'||(!opts.start&&!opts.end))return v7BaseReportLines(module,opts);
 let r=state.ramadan.years[String(opts.ramYear||state.ramadan.active)];
 req(r,'Periode Ramadan tidak ditemukan.');
 let from=opts.start||r.start||YEAR+'-01-01',to=opts.end||ramEndV5(r)||TODAY;
 checkDate(from);checkDate(to,{min:from});
 let logs=r.logs,tilawah=r.tilawah,charities=r.charities;
 try{
  r.logs=Object.fromEntries(Object.entries(logs).filter(([d])=>{let date=ramDateV5(+d,r);return date&&date>=from&&date<=to}));
  r.tilawah=tilawah.filter(t=>t.date&&t.date>=from&&t.date<=to);
  r.charities=charities.filter(c=>{let date=c.date||(r.start&&c.day?shift(r.start,c.day-1):'');return date&&date>=from&&date<=to});
  return [{text:'Rentang tanggal: '+from+' s.d. '+to},...v7BaseReportLines(module,opts)];
 }finally{r.logs=logs;r.tilawah=tilawah;r.charities=charities}
};
personalReportForm=function(module){
 if(module==='journal'&&journalIsLocked()){toast('Buka jurnal dengan PIN terlebih dahulu.');return}
 let r=module==='ramadan'?state.ramadan.years[String(state.ramadan.active)]:null,range='<div class="grid2">'+field('Mulai','start',r?.start||TODAY.slice(0,7)+'-01','date','required')+field('Sampai','end',TODAY,'date','required')+'</div>';
 let opts=module==='ramadan'?sel('Periode Hijriah','ramYear',Object.keys(state.ramadan.years).sort((a,b)=>+b-+a).map(y=>[y,y+' H']),state.ramadan.active)+range:module==='goals'?sel('Tahun target','year',v5Years(goalsYear,state.goals.map(g=>g.year)),goalsYear):range;
 if(module==='journal')opts+=sel('Isi jurnal','includeText',[['no','Ringkasan saja (lebih privat)'],['yes','Sertakan isi jurnal pribadi']],'no')+'<div class="notice">PDF tidak terenkripsi. Simpan laporan pribadi di lokasi aman.</div>';
 form('Ekspor '+personalReportNames[module],opts+'<small>PDF dibuat secara lokal dan diunduh ke perangkat.</small>',v=>{
  if(module==='ramadan'||!['goals'].includes(module)){checkDate(v.start);checkDate(v.end,{min:v.start})}
  let data=personalReportLines(module,v),bytes=personalPdfBytes(personalReportNames[module],data),suffix=module==='ramadan'?v.ramYear+'-'+v.start+'-sd-'+v.end:module==='goals'?v.year:v.start+'-sd-'+v.end;
  downloadPdf(bytes,'Nadi-'+module+'-'+suffix+'.pdf');
 });let b=$('#saveEntry');if(b)b.innerHTML=glyph('Download')+' Unduh PDF';
};

function v7ValidBackup(value){
 return !!value&&typeof value==='object'&&!Array.isArray(value)&&value.prefs&&value.ramadan?.years&&value.journals&&
  ['wallets','cats','tx','savings','debts','invests','tasks','habits','authors','books','goals'].every(k=>Array.isArray(value[k]));
}
function v7ParseSqlBackup(text){
 let match=String(text).trim().match(/^-- NADI_BACKUP_V1\r?\nCREATE TABLE nadi_backup \(id INTEGER PRIMARY KEY CHECK \(id = 1\), state_json TEXT NOT NULL\);\r?\nINSERT INTO nadi_backup \(id, state_json\) VALUES \(1, '((?:''|[^'])*)'\);$/);
 req(match,'File SQL bukan cadangan Nadi yang didukung. Impor hanya menerima format ekspor resmi Nadi.');
 return JSON.parse(match[1].replace(/''/g,"'"));
}
function v7DownloadFile(filename,text,mime){
 if(window.NadiPdfBridge?.postMessage){
  let bytes=new TextEncoder().encode(text),chunks=[];
  for(let i=0;i<bytes.length;i+=8000)chunks.push(String.fromCharCode(...bytes.slice(i,i+8000)));
  window.NadiPdfBridge.postMessage(JSON.stringify({filename,data:btoa(chunks.join('')),mime}));return;
 }
 let a=document.createElement('a'),url=URL.createObjectURL(new Blob([text],{type:mime}));
 a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
}
function v7SqlText(value=state){
 let json=JSON.stringify(value),escaped=json.replace(/'/g,"''");
 return "-- NADI_BACKUP_V1\nCREATE TABLE nadi_backup (id INTEGER PRIMARY KEY CHECK (id = 1), state_json TEXT NOT NULL);\nINSERT INTO nadi_backup (id, state_json) VALUES (1, '"+escaped+"');\n";
}
function v7SqlBackup(){
 let run=()=>v7DownloadFile('Nadi-Backup-'+TODAY+'.sql',v7SqlText(),'application/sql');
 let message='File SQL berisi semua data lokal, termasuk jurnal dan informasi keuangan, tanpa enkripsi.';
 if(state.journalMeta?.pin)form('Konfirmasi cadangan pribadi',field('PIN jurnal','pin','','password','inputmode="numeric" required')+'<div class="notice">'+message+'</div>',async v=>{req(await pinHashV5(v.pin,state.journalMeta.pin.salt)===state.journalMeta.pin.hash,'PIN salah.');run()});
 else if(confirm(message+' Lanjutkan ekspor?'))run();
}
importData=async function(e){
 try{
  let file=e.target.files?.[0];if(!file)return;
  req(file.size<=48*1024*1024,'File cadangan terlalu besar (maksimal 48 MB).');
  let text=await file.text(),value=/\.sql$/i.test(file.name)?v7ParseSqlBackup(text):JSON.parse(text);
  req(v7ValidBackup(value),'Cadangan tidak sesuai format Nadi.');
  if(!confirm('Ganti seluruh data lokal dengan isi cadangan ini?'))return;
  let old=state;
  try{
   state=value;migrate();migrateV03();migrateV04();v5Migrate();journalUnlocked=false;
   req(save(),'Data tidak dapat disimpan ke penyimpanan lokal. Data sebelumnya dipertahankan.');
   render();toast('Cadangan dipulihkan ke perangkat ini.');
  }catch(error){state=old;throw error}
 }catch(error){toast(error.message||'Impor gagal')}
 finally{if(e.target)e.target.value=''}
};

const v7Translations={
 'Beranda':'Home','Agenda':'Planner','Tambah':'Add','Keuangan':'Finance','Lainnya':'More','Pengaturan':'Settings',
 'Tampilan & personalisasi':'Appearance & personalization','Tampilan':'Appearance','Tema warna':'Color themes',
 'Pilih tema':'Choose a theme','Jenis font':'Font family','Ukuran tulisan':'Text size','Mode layar':'Display mode',
 'Warna sendiri':'Custom colors','Warna utama':'Accent color','Latar aplikasi':'App background','Warna kartu':'Card color',
 'Hari yang lebih rapi.':'A more balanced day.','Pengaturan':'Settings','Sesuaikan aplikasi dengan kebutuhanmu.':'Make the app yours.',
 'Bahasa aplikasi':'App language','Bahasa':'Language','Bahasa Indonesia':'Bahasa Indonesia','English':'English',
 'Penyimpanan perangkat':'On-device storage','Data tersimpan di perangkat ini. Tidak ada akun cloud atau sinkronisasi.':'Data is stored on this device. There is no cloud account or sync.',
 'Data disimpan lokal per perangkat: SQLite internal di Android, penyimpanan browser di preview. Tidak ada sinkronisasi cloud.':'Data stays on this device: internal SQLite on Android, browser storage in preview. There is no cloud sync.',
 'Ekspor cadangan JSON':'Export JSON backup','Impor cadangan':'Import JSON / SQL backup','Unduh cadangan SQL':'Download SQL backup',
 'Mulai dari data kosong':'Start with empty data','Muat ulang data contoh':'Reload sample data',
 'Data lokal':'Local data','Data contoh aktif':'Sample data active','Data pribadi lokal':'Private local data',
 'Pengenalan aplikasi':'App introduction','Lihat onboarding lagi':'View the introduction again',
 'Pembaruan & aplikasi':'App & updates','Cek pembaruan':'Check for updates','Notifikasi pembaruan':'Update notifications',
 'Kategori':'Categories','Kategori keuangan':'Finance categories','Kategori tugas':'Task categories',
 'Agenda terjadwal dan tugas':'Scheduled agenda and tasks','Alokasi waktu':'Time allocation',
 'Waktu kosong':'Free time','Waktu kosong (total blok)':'Free time in the 24-hour day','Waktu kosong · 24 jam':'Free time · 24 hours',
 'Waktu kosong dari 24 jam':'Free time in 24 hours','Terjadwal':'Scheduled','Selesai':'Completed',
 'Jam aktif 00:00–24:00':'Planning across all 24 hours','Atur jadwal dan prioritasmu.':'Plan your schedule and priorities.',
 'Kalender 24 jam. Pegang blok untuk menggeser. Tarik garis kecil di bawah blok untuk mengubah durasi.':'24-hour calendar. Drag a block to move it. Drag its lower handle to change its duration.',
 'Belum ada tugas di tanggal ini.':'No tasks on this date yet.','Belum ada agenda.':'No agenda items yet.',
 'Posisi terakhir':'Latest position','Posisi terakhir periode ini':'Latest position this period',
 'Perjalanan tilawah keseluruhan':'All-time Quran reading','Posisi terakhir · berdasarkan tanggal':'Latest position · by date',
 'Surah belum dicatat':'Surah not recorded','Total bacaan lintas periode':'Pages read across all periods',
 'Khatam penuh':'Full completions','Halaman terakhir':'Last page','Tanggal baca':'Reading date',
 'Ekspor laporan modul':'Export module reports','Laporan modul':'Module reports','Ekspor PDF':'Export PDF',
 'Mulai':'From','Sampai':'To','Rentang tanggal':'Date range','Ekspor':'Export',
 'Koleksi':'Collection','Statistik membaca':'Reading statistics','Riwayat halaman':'Page history',
 'Sedang dibaca':'Currently reading','Target membaca':'Reading goal','Wishlist':'Wishlist',
 'Pemasukan':'Income','Pengeluaran':'Expenses','Transfer':'Transfer','Pilih status':'Choose a status',
 'Cari':'Search','Semua':'All','Edit':'Edit','Hapus':'Delete','Batal':'Cancel','Simpan':'Save','Tutup':'Close',
 'Nama':'Name','Tanggal':'Date','Tanggal awal':'Start date','Tanggal selesai':'End date','Catatan':'Notes',
 'Deskripsi':'Description','Jumlah':'Amount','Total':'Total','Target':'Goal','Progres':'Progress',
 'Laporan dibuat secara lokal dan diunduh ke perangkat.':'Reports are generated locally and downloaded to this device.',
 'PDF dibuat secara lokal dan diunduh ke perangkat.':'PDF is generated locally and downloaded to this device.',
 'Pengingat aktivitas':'Activity reminders','Privasi jurnal':'Journal privacy',
 'Kunci tampilan PIN':'Set a display PIN','Penyimpanan lokal tersedia':'Local storage available',
 'Baca buku':'Read a book','Istirahat':'Rest','Hari ini':'Today','Minggu':'Week','Bulan':'Month',
 'Ringkasan':'Overview','Daftar':'List','Status tugas':'Task status','Kalender':'Calendar',
 'Pilih rentang tanggal untuk laporan.':'Choose a date range for the report.',
 'Tema saat ini':'Current theme','Penyimpanan lokal aktif':'Local storage is active',
 'Data tersimpan di browser ini. Ekspor cadangan dari Pengaturan untuk memindahkan data.':'Data is stored in this browser. Export a backup from Settings to move it.'
};
function v7TranslateText(value){
 if((state.prefs.language||'id')!=='en')return value;
 let trimmed=String(value||'').trim(),translated=v7Translations[trimmed];
 return translated===undefined?value:String(value).replace(trimmed,translated);
}
function v7TranslateDom(root=document.body){
 if((state.prefs.language||'id')!=='en'){if(document.documentElement)document.documentElement.lang='id';return}
 if(document.documentElement)document.documentElement.lang='en';
 if(!root||!document.createTreeWalker)return;
 let walker=document.createTreeWalker(root,4),node;
 while((node=walker.nextNode())){
  const text=v7TranslateText(node.nodeValue);
  if(text!==node.nodeValue)node.nodeValue=text;
 }
 for(let element of root.querySelectorAll?.('[placeholder],[aria-label],[title],[alt]')||[]){
  for(let attr of ['placeholder','aria-label','title','alt'])if(element.hasAttribute(attr)){
   const original=element.getAttribute(attr),translated=v7TranslateText(original);
   if(original!==translated)element.setAttribute(attr,translated);
  }
 }
}
function setAppLanguageV7(language){
 if(!['id','en'].includes(language))return;
 state.prefs.language=language;document.documentElement.lang=language;save();render();
}
function v7LanguagePanel(){
 return section('Bahasa aplikasi','<div class="card stack"><label class="field">Bahasa<select aria-label="Bahasa" onchange="setAppLanguageV7(this.value)"><option value="id" '+((state.prefs.language||'id')==='id'?'selected':'')+'>Bahasa Indonesia</option><option value="en" '+(state.prefs.language==='en'?'selected':'')+'>English</option></select></label><small>Preferensi bahasa tersimpan di perangkat ini.</small></div>');
}
const v7BaseSettings=settings;
settings=function(){
 let html=v7BaseSettings().replace('<div id="appearanceAnchor">',v7LanguagePanel()+'<div id="appearanceAnchor">');
 html=html.replace('Data tersimpan di perangkat ini. Simpan cadangan untuk berpindah versi atau perangkat.','Data disimpan lokal per perangkat: SQLite internal di Android, penyimpanan browser di preview. Tidak ada sinkronisasi cloud.');
 html=html.replace('Impor cadangan<input type="file" accept="application/json"','Impor JSON / SQL<input type="file" accept="application/json,.json,.sql,application/sql,text/plain"');
 let importAt=html.indexOf('Impor JSON / SQL<input');
 if(importAt>=0)html=html.slice(0,importAt)+btn('Unduh cadangan SQL','v7SqlBackup()','outline full')+html.slice(importAt);
 let versionAt=html.indexOf('<p class="muted" style="text-align:center;margin:22px 0">Nadi v0.6');
 if(versionAt>=0)html=html.slice(0,versionAt)+section('Info aplikasi','<div class="card"><div class="statline"><span>Versi</span><b>'+esc(nativeInfoV6.version)+'</b></div><div class="statline"><span>Build</span><b>'+esc(nativeInfoV6.build)+'</b></div></div>')+html.slice(versionAt);
 return html;
};

save=function(){
 v5Migrate();let raw=JSON.stringify(state),localSaved=false,markerError,savedAt=String(Date.now());
 try{localStorage.setItem(STORE+'.savedAt',savedAt);localStorage.setItem(STORE,raw);localSaved=true}catch{}
 let nativeSaved=v6MirrorState(raw);
 if(!localSaved&&nativeSaved)try{localStorage.setItem(STORE+'.savedAt',savedAt)}catch(error){markerError=error}
 storageAvailable=localSaved||nativeSaved;updateStudio();
 if(!storageAvailable){toast('Penyimpanan penuh atau tidak tersedia. Ekspor cadangan.');return false}
 if(!localSaved&&nativeSaved)toast(markerError?'Data dikirim ke database lokal perangkat, tetapi penanda pemulihan tidak tersimpan. Periksa ruang penyimpanan.':'Data dikirim ke database lokal perangkat.');
 return true;
};
function v7NavCapsule(nav){
 if(!nav)return;
 if(!nav._v7ClickGuard&&nav.addEventListener){
  nav.addEventListener('click',e=>{if(nav._v7DidDrag){e.preventDefault();e.stopImmediatePropagation();nav._v7DidDrag=false}},true);
  nav._v7ClickGuard=true;
 }
 if(!nav.querySelector||!nav.querySelectorAll)return;
 let capsule=nav.querySelector('.nav-capsule');
 if(!capsule&&nav.insertAdjacentHTML){nav.insertAdjacentHTML('afterbegin','<span class="nav-capsule" aria-hidden="true"></span>');capsule=nav.querySelector('.nav-capsule')}
 if(!capsule)return;
 let buttons=[...nav.querySelectorAll('button')],routes=['home','planner',null,'finance','more'],selected=['habit','reading','journal','goals','ramadan','settings'].includes(page)?'more':page,active=routes.indexOf(selected),current=buttons[active];
 if(current){let nr=nav.getBoundingClientRect(),br=current.getBoundingClientRect();capsule.style.left=(br.left-nr.left)+'px';capsule.style.width=br.width+'px'}
 nav.onpointerdown=e=>{
  let button=e.target.closest?.('button'),index=buttons.indexOf(button);
  if(index<0||!button.classList.contains('active'))return;
  nav._v7Drag={pointer:e.pointerId,x:e.clientX,y:e.clientY,moved:false,route:routes[index]};
  nav.classList.add('is-dragging');
  try{nav.setPointerCapture(e.pointerId)}catch{}
 };
 nav.onpointermove=e=>{
  let drag=nav._v7Drag;if(!drag||drag.pointer!==e.pointerId)return;
  if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<7)return;
  drag.moved=true;e.preventDefault();
  let target=document.elementFromPoint?.(e.clientX,e.clientY)?.closest?.('.nav button'),idx=buttons.indexOf(target);
  if(idx<0)return;
  let rect=target.getBoundingClientRect(),nr=nav.getBoundingClientRect();
  capsule.style.left=(rect.left-nr.left)+'px';capsule.style.width=rect.width+'px';
  drag.route=routes[idx];
 };
 nav.onpointerup=e=>{
  let drag=nav._v7Drag;if(!drag||drag.pointer!==e.pointerId)return;nav._v7Drag=null;nav.classList.remove('is-dragging');
  if(!drag.moved)return;
  nav._v7DidDrag=true;setTimeout(()=>{nav._v7DidDrag=false},0);
  if(drag.route&&drag.route!==page)go(drag.route);else v7NavCapsule(nav);
 };
 nav.onpointercancel=()=>{nav._v7Drag=null;nav.classList.remove('is-dragging');v7NavCapsule(nav)};
}
let v7LastPage='';
const v7BaseRender=render;
function v7RenderFrame(previous,animateFallback){
 v7BaseRender();v7LastPage=page;
 let main=$('#main');if(main){
  main.setAttribute?.('data-page',page);
  if(animateFallback&&previous&&previous!==page){main.classList.add?.('page-morph');setTimeout(()=>main.classList.remove?.('page-morph'),240)}
 }
 v7NavCapsule($('#nav'));v7TranslateDom(document.body);
}
render=function(){
 let previous=v7LastPage,changing=previous&&previous!==page;
 if(changing&&typeof document.startViewTransition==='function'){
  try{document.startViewTransition(()=>v7RenderFrame(previous,false));return}
  catch(error){if(error?.name!=='InvalidStateError')throw error}
 }
 v7RenderFrame(previous,!!changing);
};
if(typeof MutationObserver!=='undefined'&&document.body){
 new MutationObserver(()=>v7TranslateDom(document.body)).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['placeholder','aria-label','title','alt']});
}
v7NormalizePrefs();
if(document.documentElement)document.documentElement.lang=state.prefs.language;
