// PDF reports, offline activity reminders and privacy-aware backup.
function reportText(id,en){return state.prefs.language==='en'?en:v7TranslateText(id)}
const personalReportNames={reading:'Reading Tracker',journal:'Journal & Mood',goals:'Goals Tahunan',ramadan:'Ramadan Tracker',habit:'Habit Tracker',planner:'Agenda'};
function personalReportLines(module,opts={}){
 let out=[],head=s=>out.push({title:s}),line=s=>out.push({text:String(s??'')}),from=module==='goals'?String(opts.year||goalsYear)+'-01-01':opts.start||YEAR+'-01-01',to=module==='goals'?String(opts.year||goalsYear)+'-12-31':opts.end||TODAY,within=d=>d&&d>=from&&d<=to;
 if(module!=='ramadan'){checkDate(from);checkDate(to,{min:from});line(reportText('Periode: ','Period: ')+from+reportText(' s.d. ',' to ')+to)}
 if(module==='reading'){let s=readingTotals(Number(to.slice(0,4)),to.slice(0,7)),h=s.history.filter(x=>within(x.date));head(reportText('Ringkasan koleksi','Collection summary'));line(reportText('Total koleksi saat ini: ','Books in collection: ')+s.all+reportText(' | Selesai ',' | Finished ')+s.finished+reportText(' | Sedang dibaca ',' | Reading ')+s.reading+reportText(' | Ingin dibaca ',' | Wishlist ')+s.wish);line(reportText('Halaman tercatat saat ini: ','Pages recorded: ')+fmtN(s.pages)+reportText(' | Perubahan halaman pada periode: ',' | Change during period: ')+fmtN(V5Sum(h,x=>x.delta)));line(reportText('Buku selesai pada periode: ','Books finished during period: ')+state.books.filter(b=>b.status==='Selesai'&&within(b.finish)).length);head(reportText('Koleksi buku saat ini','Current collection'));state.books.forEach(b=>{line(b.title+' - '+(authorOf(b)?.name||reportText('Tanpa penulis','No author'))+' | '+v7TranslateText(bookStatusV5(b.status)));line(reportText('Progres ','Progress ')+b.current+'/'+b.pages+' ('+pct(b.current,b.pages)+reportText('%) | Penilaian ','%) | Rating ')+(b.rating||reportText('Belum dirating','Not rated'))+reportText(' | Mulai ',' | Started ')+(b.start||'-')+reportText(' | Selesai ',' | Finished ')+(b.finish||'-'));if(b.review)line(reportText('Ulasan: ','Review: ')+b.review);for(let n of b.notes)if(within(n.date)){line(v7TranslateText(n.type)+reportText(' | Hal. ',' | Page ')+n.page+(n.chapter?' | '+n.chapter:'')+' | '+n.date);if(n.quote)line(n.quote);if(n.note)line(n.note)}});head(reportText('Riwayat membaca','Reading history'));
 out.push({columns:reportText('Tanggal|Buku|Halaman','Date|Book|Pages').split('|'),widths:[90,268,161]});
 h.forEach(x=>out.push({cells:[x.date,x.book,x.from+' -> '+x.to+' ('+(x.delta>0?'+':'')+x.delta+')'+(x.legacy?reportText(' (data lama)',' (legacy)'):'')]}))}
 else if(module==='journal'){journalAllowed();let ds=Object.keys(state.journals).filter(within).sort(),s=journalMoodStats(ds);head(reportText('Ringkasan mood & aktivitas','Mood and activity summary'));line(reportText('Hari menulis: ','Days with entries: ')+s.active+reportText(' | Hari mood tercatat: ',' | Days with mood records: ')+s.moodDays);v5moods.forEach((m,i)=>line(v7TranslateText(m[1])+': '+s.moodCounts[i]+reportText(' hari',' days')));head(reportText('Faktor pemicu','Triggers'));s.triggers.forEach(([t,n])=>line((triggerDefaults.includes(t)?v7TranslateText(t):t)+': '+n+reportText(' hari',' days')));head(reportText('Riwayat harian','Daily history'));
 out.push({columns:reportText('Tanggal|Suasana hati|Pemicu|Catatan','Date|Mood|Triggers|Entry').split('|'),widths:[78,95,110,236]});
 s.entries.forEach(([d,j])=>out.push({cells:[d,v7TranslateText(v5moods[j.mood]?.[1])||reportText('Tanpa mood','No mood selected'),j.tags.map(t=>triggerDefaults.includes(t)?v7TranslateText(t):t).join(', ')||'-',!j.text.trim()?'-':opts.includeText==='yes'?j.text:reportText('Isi tidak disertakan.','Content excluded.')]}))}
 else if(module==='goals'){let year=Number(opts.year||goalsYear),s=goalStatsV5(year);head(reportText('Ringkasan target ','Goal summary ')+year);line(reportText('Target ','Goals ')+s.total+reportText(' | Tercapai ',' | Reached ')+s.done+reportText(' | Berjalan ',' | Active ')+s.active+reportText(' | Lewat tenggat ',' | Overdue ')+s.late+reportText(' | Progress rata-rata ',' | Average progress ')+s.pct+'%');s.list.forEach(g=>{head(g.title);line(g.description);line(reportText('Kategori ','Category ')+v7TranslateText(g.category)+reportText(' | Prioritas ',' | Priority ')+v7TranslateText(g.priority)+reportText(' | Tenggat ',' | Due ')+g.due+' | '+v7TranslateText(goalStateV5(g)));line(reportText('Nilai awal ','Starting value ')+fmtN(g.initial)+reportText(' | Target ',' | Target ')+fmtN(g.target)+' '+v7TranslateText(g.unit)+reportText(' | Saat ini ',' | Current ')+fmtN(goalValue(g))+' | '+goalPctV5(g)+'%');line(reportText('Sumber: ','Source: ')+v7TranslateText(goalSourceLabelV5(g))+(g.manualOverride?reportText(' (override manual)',' (manual override)'):''));g.milestones.forEach(m=>line(reportText('Tahap: ','Milestone: ')+m.title+' | ' +v7TranslateText(m.period)+' | '+m.date+' | '+m.value+'/'+m.target+(m.completedAt?reportText(' | Selesai ',' | Finished ')+m.completedAt:''))) });line(reportText('Saldo tabungan dan investasi merupakan nilai saat ini, bukan nilai historis akhir tahun.','Savings and investments reflect current balances. Historical year-end balances may differ.'))}
 else if(module==='ramadan'){let y=String(opts.ramYear||state.ramadan.active),r=state.ramadan.years[y];req(r,'Periode tidak ditemukan.');let s=ramStatsV5(r);head('Ramadan '+y+' H');line(reportText('Periode: ','Period: ')+(r.start||reportText('Belum diatur','Not set'))+' - '+(ramEndV5(r)||reportText('Belum diatur','Not set'))+' | '+r.days+reportText(' hari',' days'));line(reportText('Puasa penuh ','Full fasts ')+s.full+'/'+r.days+reportText(' | Tidak puasa/batal ',' | Missed or broken ')+s.miss+reportText(' | Qadha perlu ',' | Makeups required ')+s.obligation+reportText(' | Selesai ',' | Finished ')+s.qadhaDone+reportText(' | Sisa ',' | Remaining ')+s.qadhaLeft+reportText(' | Belum ditentukan ',' | Undecided ')+s.pending);line(reportText('Ibadah ','Worship ')+s.completed+reportText(' pencatatan dari ',' records out of ')+r.days*s.checks+reportText(' kesempatan (',' opportunities (')+s.completion+reportText('%) | 10 malam terakhir ','%) | Last 10 nights ')+s.nightCount+'/'+(10*nightPrayers.length));line(reportText('Tilawah ','Quran reading ')+fmtN(s.pages)+' / '+fmtN(s.target)+reportText(' halaman ekuivalen | ',' equivalent pages | ')+fmtN(s.pages/r.mushafPages)+reportText(' khatam',' completions'));line(reportText('Sedekah ','Charity ')+money(s.sedekah)+reportText(' | Zakat ',' | Zakat ')+money(s.zakat));head(reportText('Puasa, ibadah & qadha','Fasting, worship and makeup fasts'));s.logs.sort(([a],[b])=>+a-+b).forEach(([d,l])=>{line(reportText('Hari ','Day ')+d+' | '+(ramDateV5(+d,r)||'-')+' | '+v7TranslateText(l.fast)+(l.reason?' | '+v7TranslateText(l.reason):''));line(reportText('Ibadah: ','Worship: ')+(l.checks.map(v7TranslateText).join(', ')||'-'));for(let [name,m] of Object.entries(l.prayerMeta||{}))line(v7TranslateText(name)+' | '+(m.rakaat||0)+reportText(' rakaat | ',' rakats | ')+(v7TranslateText(m.mode)||'-')+' | '+(m.note||''));if(l.needsQadha==='yes')line(reportText('Qadha: ','Makeup fast: ')+(l.qadha?reportText('Selesai ','Completed ')+(l.qadhaDate||reportText('tanggal lama belum dicatat','date not recorded')):reportText('Belum selesai','Incomplete')));if(l.night.length||l.dua||l.nightNote){line(reportText('Malam terakhir: ','Final nights: ')+l.night.map(v7TranslateText).join(', '));if(l.dua)line(reportText('Doa: ','Prayer: ')+l.dua);if(l.nightNote)line(reportText('Refleksi: ','Reflection: ')+l.nightNote)}});head(reportText('Tilawah','Quran reading'));r.tilawah.forEach(t=>line(t.date+' | '+t.quantity+' '+v7TranslateText(t.unit)+' | '+fmtN(t.pages)+reportText(' halaman ekuivalen | ',' equivalent pages | ')+v7TranslateText(t.slot)+' | '+(t.surah||'-')+reportText(' ayat ',' verse ')+(t.ayah||'-')+' | Juz '+(t.juz||'-')));head(reportText('Sedekah & zakat','Charity and zakat'));r.charities.forEach(c=>line((c.date||reportText('Tanggal lama','Legacy date'))+' | '+v7TranslateText(c.type)+' | '+money(c.amount)+' | '+(c.txId?(wallet(c.wallet)?.name||reportText('Dompet','Wallet')):reportText('Mandiri','Standalone'))+' | '+(c.note||'')));head(reportText('Refleksi akhir','Final reflection'));line(r.reflection||reportText('Belum ada refleksi.','No reflection yet.'));head(reportText('Perbandingan antar tahun','Yearly comparison'));Object.entries(state.ramadan.years).sort(([a],[b])=>+b-+a).forEach(([yy,rr])=>{let z=ramStatsV5(rr);line(yy+reportText(' H | Puasa ',' H | Fasting ')+z.full+'/'+rr.days+reportText(' | Ibadah ',' | Worship ')+z.completion+reportText('% | Khatam ','% | Completions ')+fmtN(z.pages/rr.mushafPages)+reportText('x | Sisa qadha ','x | Makeups left ')+z.qadhaLeft+reportText(' | Total ',' | Total ')+money(z.sedekah+z.zakat))})}
 else if(module==='habit'){
  head(reportText('Daftar dan progres kebiasaan','Habits and progress'));
  for(const h of state.habits){
   head(h.title);
   line(reportText('Target ','Target ')+h.target+' '+v7TranslateText(h.unit)+reportText('    Rentetan ','    Current streak ')+streak(h)+reportText('    Rekor ','    Best ')+longestStreak(h));
   out.push({columns:reportText('Tanggal|Progres|Status','Date|Progress|Status').split('|'),widths:[130,175,214]});
   for(const [d,n] of Object.entries(h.counts||{}).filter(([d])=>within(d)).sort(([a],[b])=>a.localeCompare(b)))
    out.push({cells:[d,n+'/'+h.target+' '+v7TranslateText(h.unit),n>=h.target?reportText('Tercapai','Reached'):reportText('Belum tercapai','Not reached')]});
  }
 }
 else if(module==='planner'){
  head(reportText('Agenda terjadwal dan tugas','Schedule and tasks'));
  out.push({columns:reportText('Tanggal|Tugas dan catatan|Waktu|Prioritas|Status','Date|Task and notes|Time|Priority|Status').split('|'),widths:[78,188,101,68,84]});
  const tasks=state.tasks.filter(t=>within(t.date)).sort((a,b)=>a.date.localeCompare(b.date));
  for(const t of tasks){
   const detail=[t.title,t.desc,...(t.sub||[]).map(z=>(z.done?'[x] ':'[ ] ')+z.title)].filter(Boolean);
   const time=t.start?t.start+' - '+t.end+'\n'+taskDurationText(duration(t)):reportText('Tanpa jam','No time');
   out.push({cells:[t.date,detail.join('\n'),time,v7TranslateText(t.priority),t.done?reportText('Selesai','Completed'):reportText('Belum selesai','Incomplete')]});
  }
  if(!tasks.length)line(reportText('Belum ada tugas.','No tasks.'));
 }
 else throw Error('Modul laporan tidak tersedia.');
 if(out.length<3)line(reportText('Belum ada catatan dalam periode ini.','No records for this period.'));return out;
}
function personalReportForm(module){if(module==='journal')journalAllowed();let opts=module==='ramadan'?sel('Periode Hijriah','ramYear',Object.keys(state.ramadan.years).sort((a,b)=>+b-+a).map(y=>[y,y+' H']),state.ramadan.active):module==='goals'?sel('Tahun target','year',v5Years(goalsYear,state.goals.map(g=>g.year)),goalsYear):'<div class="grid2">'+field('Mulai','start',TODAY.slice(0,7)+'-01','date','required')+field('Sampai','end',TODAY,'date','required')+'</div>';
 if(module==='journal')opts+=sel('Isi jurnal','includeText',[['no','Ringkasan saja (lebih privat)'],['yes','Sertakan isi jurnal pribadi']],'no')+'<div class="notice">PDF tidak terenkripsi. Simpan laporan pribadi di lokasi aman.</div>';
 form('Ekspor '+personalReportNames[module],opts+'<small>PDF dibuat secara lokal dan diunduh ke perangkat.</small>',v=>{let data=personalReportLines(module,v),bytes=personalPdfBytes(personalReportNames[module],data);downloadPdf(bytes,'Nadi-'+module+'-'+(module==='ramadan'?v.ramYear:module==='goals'?v.year:TODAY)+'.pdf')});let b=$('#saveEntry');if(b)b.innerHTML=glyph('Download')+' Unduh PDF'}
function reportsMenuV5(){sheet('Laporan modul','<div class="stack">'+Object.entries(personalReportNames).filter(([k])=>k!=='journal').map(([k,n])=>'<button class="card row" style="text-align:left" onclick="'+v5Action('personalReportForm',k)+'">'+icon(k==='reading'?'BookOpen':k==='journal'?'NotebookPen':k==='goals'?'Target':k==='ramadan'?'MoonStar':'ListTodo')+'<div class="grow"><h3>'+n+'</h3><small>Ekspor PDF</small></div>'+glyph('ChevronRight')+'</button>').join('')+'<button class="card row" onclick="go(\'finance\');setFinance(\'Laporan\')">'+icon('Wallet')+'<div class="grow"><h3>Laporan keuangan</h3></div>'+glyph('ChevronRight')+'</button></div>')}
const reminderSounds=[['chime','Lonceng'],['pulse','Denyut'],['drop','Tetes air'],['silent','Senyap']];
let reminderAudio,playingReminder;
const reminderBuffers=new Map();
function prepareReminderAudio(){
 const Audio=window.AudioContext||window.webkitAudioContext;
 if(!Audio)return;
 reminderAudio??=new Audio({latencyHint:'interactive'});
 if(reminderAudio.state==='suspended')reminderAudio.resume().catch(()=>{});
 return reminderAudio;
}
function prepareToneBuffer(ctx,sound){
 if(reminderBuffers.has(sound))return;
 const {samples,rate}=globalThis.renderReminderTone(sound);
 const buffer=ctx.createBuffer(1,samples.length,rate);
 buffer.copyToChannel(samples,0);
 reminderBuffers.set(sound,buffer);
}
function warmReminderAudio(){
 try{
  const ctx=prepareReminderAudio();
  if(!ctx)return;
  for(const sound of ['chime','pulse','drop']){
   if(reminderBuffers.has(sound))continue;
   const warm=()=>prepareToneBuffer(ctx,sound);
   if(window.requestIdleCallback)window.requestIdleCallback(warm,{timeout:400});
   else setTimeout(warm,40);
  }
 }catch{}
}
function playReminderSound(sound='chime',preview=false){
 try{
  playingReminder?.stop();
  playingReminder=null;
  if(sound==='silent')return;
  const ctx=prepareReminderAudio();
  if(!ctx)throw Error();
  prepareToneBuffer(ctx,sound);
  playingReminder=ctx.createBufferSource();
  playingReminder.buffer=reminderBuffers.get(sound);
  playingReminder.connect(ctx.destination);
  playingReminder.start();
 }catch{if(preview)toast('Suara tidak tersedia di perangkat ini.')}
}
document.addEventListener('pointerdown',()=>{
 if(!v6Native()&&reminderAudio?.state!=='running'&&state.reminders?.some(r=>r.active!==false&&r.sound!=='silent')){
  try{prepareReminderAudio()}catch{}
 }
});
function reminderFrequency(value){
 const box=$('#reminderDate'),once=value==='once';
 box.hidden=!once;
 const input=box.querySelector?.('input');
 if(input){input.disabled=!once;input.required=once}
}
function editReminderV5(i){
 warmReminderAudio();
 try{prepareReminderAudio()}catch{}
 let r=state.reminders.find(x=>x.id===i);form(r?'Edit pengingat':'Pengingat aktivitas baru',field('Nama pengingat','title',r?.title||'','text','required maxlength="100"')+sel('Modul','module',[['reading','Reading'],['journal','Journal'],['goals','Goals'],['ramadan','Ramadan'],['habit','Habit'],['planner','Agenda'],['finance','Keuangan']],r?.module||'reading')+sel('Frekuensi','frequency',[['daily','Setiap hari'],['once','Satu tanggal']],r?.frequency||'daily','onchange="reminderFrequency(this.value)"')+
 '<div id="reminderDate" '+(r?.frequency==='once'?'':'hidden')+'>'+field('Tanggal','date',r?.date||TODAY,'date',r?.frequency==='once'?'required':'disabled')+'</div>'+field('Jam','time',r?.time||'20:00','time','required')+
 sel('Suara notifikasi','sound',reminderSounds,r?.sound||'chime','onchange="playReminderSound(this.value,true)"')+
 '<button type="button" class="btn outline" onclick="playReminderSound(this.form.elements.sound.value,true)">Coba suara</button>'+sel('Status','active',[['yes','Aktif'],['no','Nonaktif']],r?.active===false?'no':'yes'),v=>{let title=cleanText(v.title);req(title&&/^\d{2}:\d{2}$/.test(v.time),'Isi nama dan jam.');let h=Number(v.time.slice(0,2)),m=Number(v.time.slice(3));req(h<24&&m<60,'Jam tidak valid.');if(v.frequency==='once')checkDate(v.date);let obj={title,sound:v.sound||'chime',module:v.module,frequency:v.frequency,date:v.frequency==='once'?v.date:'',time:v.time,active:v.active==='yes',lastSeen:r&&r.frequency===v.frequency&&r.time===v.time&&r.date===(v.frequency==='once'?v.date:'')?r.lastSeen||'':''};if(r)Object.assign(r,obj);else state.reminders.push({id:id(),...obj});if(obj.active&&v6Native()&&!alerts.allowed)requestAndroidAlerts()},r?()=>state.reminders=state.reminders.filter(x=>x.id!==i):null)}
function reminderDueV5(r,date=dateISO(),time=new Date().toTimeString().slice(0,5)){return r.active!==false&&(r.frequency==='daily'?r.time<=time&&r.lastSeen!==date:!r.lastSeen&&r.date&&(r.date<date||r.date===date&&r.time<=time))}
function markReminderV5(i,open=false){let r=state.reminders.find(x=>x.id===i);if(!r)return;r.lastSeen=dateISO();save();if(open)go(r.module);else openReminders()}
async function enableBrowserRemindersV5(){if(typeof Notification==='undefined'||typeof Notification.requestPermission!=='function'){toast('Notifikasi sistem tidak tersedia. Pengingat dalam aplikasi tetap aktif.');return}const panel=$('#alertPreview');try{let p=await Notification.requestPermission();state.prefs.browserReminders=p==='granted';save();toast(p==='granted'?'Notifikasi aktif selama aplikasi terbuka.':'Izin notifikasi belum diberikan.');if(panel){if(panel.isConnected)previewAlerts(panel.dataset.kind)}else if($('#modal')?.querySelector?.('[onclick*="enableBrowserRemindersV5"]'))openReminders()}catch{toast('Notifikasi browser tidak tersedia.')}}
let notifiedReminders=new Set();
function reminderTickV5(){let date=dateISO(),time=new Date().toTimeString().slice(0,5);let due=state.reminders.filter(r=>reminderDueV5(r,date,time));let pending=due.filter(r=>!notifiedReminders.has(r.id+'-'+date));if(pending.length&&(!v6Native()||!alerts.allowed)){const audible=pending.find(r=>r.sound!=='silent');if(audible)playReminderSound(audible.sound);for(let r of pending){notifiedReminders.add(r.id+'-'+date);if(state.prefs.browserReminders&&typeof Notification!=='undefined'&&Notification.permission==='granted'){try{new Notification('Nadi — '+v7TranslateText('Pengingat aktivitas'),{body:v7TranslateText('Buka Nadi untuk melihat pengingat.'),silent:true})}catch{}}}toast(pending.length+' pengingat aktivitas jatuh tempo. Buka ikon lonceng.')}let top=$('#topHeader');if(top?.setAttribute)top.setAttribute('data-reminder-count',String(due.length))}
function openReminders(){let due=dueSoon(),custom=state.reminders||[],todo=state.tasks.filter(t=>!t.done&&t.date<=TODAY),q=V5Sum(Object.values(state.ramadan.years),r=>ramStatsV5(r).qadhaLeft),gs=state.goals.filter(g=>goalStateV5(g)==='Lewat tenggat');sheet('Pengingat','<div class="stack">'+v5Btn('+ Pengingat aktivitas','editReminderV5',[],'full')+reminderControls()+'</div>'+section('Pengingat terjadwal',v5List(custom.map(r=>'<div class="card"><div class="row between"><h3>'+esc(r.title)+'</h3>'+v5Pill(r.active===false?'Nonaktif':reminderDueV5(r)?'Jatuh tempo':r.lastSeen===dateISO()?'Sudah dibaca':'Terjadwal')+'</div><small>'+esc(r.time)+' · '+(r.frequency==='daily'?'Setiap hari':esc(r.date))+' · '+(reminderSounds.find(([id])=>id===r.sound)?.[1]||'Lonceng')+'</small><div class="v5-actions">'+v5Btn('Buka modul','markReminderV5',[r.id,true])+v5Link('Tandai dibaca','markReminderV5',r.id,false)+v5Link('Edit','editReminderV5',r.id)+'</div></div>'),'Belum ada pengingat aktivitas.'))+section('Jatuh tempo & aktivitas','<div class="stack">'+(due.length?due.map(x=>'<div class="card row">'+icon('Wallet')+'<div class="grow"><h3>'+esc(x.person)+'</h3><small>'+fmt(x.due)+' · '+money(x.remain)+'</small></div>'+v5Btn('Buka','go',['finance'])+'</div>').join(''):'')+(todo.length?'<div class="card row">'+icon('ListTodo')+'<div class="grow"><h3>'+todo.length+' tugas hari ini / terlambat</h3></div>'+v5Btn('Buka','go',['planner'])+'</div>':'')+(q?'<div class="card row">'+icon('MoonStar')+'<div class="grow"><h3>'+q+' qadha tersisa</h3></div>'+v5Btn('Buka','go',['ramadan'])+'</div>':'')+(gs.length?'<div class="card row">'+icon('Target')+'<div class="grow"><h3>'+gs.length+' target lewat tenggat</h3></div>'+v5Btn('Buka','go',['goals'])+'</div>':'')+(!due.length&&!todo.length&&!q&&!gs.length?'<div class="card">'+empty('Tidak ada aktivitas jatuh tempo.')+'</div>':'')+'</div>'))}
function exportBackupV5(){let msg='Cadangan JSON berisi seluruh data lokal, termasuk isi jurnal dan informasi keuangan. File tidak terenkripsi. Lanjutkan ekspor?';if(state.journalMeta.pin){pinForm('Konfirmasi cadangan pribadi',[['pin','Masukkan PIN']],msg,async v=>{await verifyPin(v.pin);exportData()})}else if(confirm(msg))exportData()}
async function importData(e){try{let f=e.target.files?.[0];if(!f)return;let v=JSON.parse(await f.text());req(v.prefs&&v.ramadan?.years&&v.journals&&['wallets','cats','tx','savings','debts','invests','tasks','habits','authors','books','goals'].every(k=>Array.isArray(v[k])),'Cadangan tidak sesuai format Nadi.');if(!confirm('Ganti seluruh data lokal dengan isi cadangan ini?'))return;let old=state;try{state=v;migrate();migrateV03();migrateV04();v5Migrate();let ok=save();render();toast(ok?'Cadangan dipulihkan':'Cadangan aktif sesi ini. Penyimpanan gagal.')}catch(err){state=old;throw err}}catch(err){toast(err.message||'Impor gagal')}finally{if(e.target)e.target.value=''}}
function v5SettingsExtras(){return section('Pengingat & laporan','<div class="stack"><button class="card row" onclick="openReminders()">'+icon('Bell')+'<div class="grow" style="text-align:left"><h3>Pengingat aktivitas</h3><small>Jam dan frekuensi pilihanmu</small></div>'+glyph('ChevronRight')+'</button><button class="card row" onclick="reportsMenuV5()">'+icon('FileText')+'<div class="grow" style="text-align:left"><h3>Ekspor laporan modul</h3><small>PDF per modul</small></div>'+glyph('ChevronRight')+'</button><button class="card row" onclick="journalPinSettings()">'+icon('ShieldCheck')+'<div class="grow" style="text-align:left"><h3>PIN aplikasi</h3><small>'+(state.journalMeta.pin?pickerText('Terkunci setelah 3 menit di latar belakang','Locks after 3 minutes in the background'):'Buat PIN untuk membuka Nadi')+'</small></div>'+glyph('ChevronRight')+'</button></div>')}
