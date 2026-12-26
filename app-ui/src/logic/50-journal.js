// Journal, mood, local privacy lock.
function journalIsLocked(){return !!state.journalMeta?.pin&&!journalUnlocked}
function journalAllowed(){req(!journalIsLocked(),'Buka kunci jurnal terlebih dahulu.')}
function entry(){journalAllowed();return state.journals[journalDate]||(state.journals[journalDate]={mood:-1,tags:[],text:''})}
function setJournalView(v){journalAllowed();journalView=v;render()}
function selectJournalDate(d){checkDate(d);journalDate=d;journalMonth=d.slice(0,7);journalView='Hari ini';render()}
function changeJournalMonth(delta){journalMonth=v5ShiftMonth(journalMonth,delta);render()}
function journalDateStep(delta){selectJournalDate(shift(journalDate,delta))}
function journalMoodStats(dates){let entries=dates.map(d=>[d,state.journals[d]]).filter(([d,j])=>j&&(j.text.trim()||j.mood>=0||j.tags.length));let moodCounts=range(6).map(i=>entries.filter(([d,j])=>j.mood===i).length),triggers={};for(let [d,j] of entries)for(let t of j.tags)triggers[t]=(triggers[t]||0)+1;return {entries,moodCounts,active:entries.filter(([d,j])=>j.text.trim()).length,moodDays:moodCounts.reduce((a,b)=>a+b,0),triggers:Object.entries(triggers).sort((a,b)=>b[1]-a[1])}}
function moodCalendarCell(d){let j=state.journals[d];if(!j)return null;if(j.mood>=0)return {icon:v5moods[j.mood][0],label:v5moods[j.mood][1]+(j.text.trim()?', ada jurnal':'')};return j.text.trim()?{icon:'•',label:'Ada jurnal'}:null}
function moodTimelineV5(dates){return '<div class="v5-mood-trend" role="list">'+dates.map(d=>{let j=state.journals[d],m=v5moods[j?.mood];return '<button type="button" title="'+esc(d+' '+(m?.[1]||'Belum dicatat'))+'" onclick="'+v5Action('selectJournalDate',d)+'" class="'+(m?'recorded':'')+'" style="--mood-color:'+safeColor(m?.[2],'#B7C4BC')+'"><span>'+esc(m?.[0]||'·')+'</span><small>'+Number(d.slice(-2))+'</small></button>'}).join('')+'</div>'}
function journalDashboardV5(){let dates=v5MonthDates(journalMonth),s=journalMoodStats(dates),week=range(7).map(i=>shift(TODAY,i-6)),w=journalMoodStats(week);return v5Metrics([['Hari menulis',s.active,'Bulan dipilih'],['Mood tercatat',s.moodDays,'Bulan dipilih'],['Jurnal 7 hari',w.active],['Mood 7 hari',w.moodDays]])+section('Kalender suasana hati',v5Calendar(journalMonth,journalDate,moodCalendarCell,'selectJournalDate','changeJournalMonth'))+section('Distribusi mood bulan ini','<div class="card stack">'+v5moods.map((m,i)=>'<div class="row"><span style="font-size:20px">'+m[0]+'</span><div class="grow"><div class="row between"><small>'+m[1]+'</small><b>'+s.moodCounts[i]+'</b></div><div class="bar"><i style="width:'+pct(s.moodCounts[i],s.moodDays)+'%;background:'+m[2]+'"></i></div></div></div>').join('')+'</div>')+section('Tren 7 hari terakhir','<div class="card">'+moodTimelineV5(week)+'</div>')+section('Tren bulanan','<div class="card">'+moodTimelineV5(dates)+'<small>Setiap emoji mewakili mood yang dicatat; titik berarti belum tercatat.</small></div>')+section('Pemicu paling sering','<div class="card stack">'+(s.triggers.length?s.triggers.map(([t,n])=>'<div class="row"><div class="grow"><div class="row between"><small>'+esc(t)+'</small><b>'+n+' hari</b></div>'+bar(pct(n,s.entries.length))+'</div></div>').join(''):empty('Belum ada pemicu yang tercatat pada bulan ini.'))+'</div>')}
function journalArchiveV5(){journalAllowed();let list=Object.entries(state.journals).filter(([d,j])=>(j.text.trim()||j.mood>=0||j.tags.length)&&(!journalFrom||d>=journalFrom)&&(!journalTo||d<=journalTo)&&keyText(j.text+' '+j.tags.join(' ')+' '+(v5moods[j.mood]?.[1]||'')).includes(keyText(journalQuery))).sort(([a],[b])=>b.localeCompare(a));return v5List(list.map(([d,j])=>'<button type="button" class="card v5-archive-row" onclick="'+v5Action('selectJournalDate',d)+'"><div class="row"><span style="font-size:26px">'+(v5moods[j.mood]?.[0]||'✎')+'</span><div class="grow"><h3>'+fmt(d,{weekday:'long',day:'numeric',month:'short',year:'numeric'})+'</h3><small>'+esc(v5moods[j.mood]?.[1]||'Tanpa mood')+'</small></div>'+glyph('ChevronRight')+'</div><p class="v5-truncate">'+esc(j.text||j.tags.join(' · ')||'Catatan mood')+'</p></button>'),'Tidak ada jurnal yang cocok.')}
function updateJournalSearch(v){journalQuery=v;v5SetList('journalArchiveV5',journalArchiveV5())}
function updateJournalRange(which,v){if(which==='from')journalFrom=v;else journalTo=v;v5SetList('journalArchiveV5',journalFrom&&journalTo&&journalTo<journalFrom?empty('Tanggal akhir harus sesudah tanggal awal.'):journalArchiveV5())}
function autoJournalText(v){journalAllowed();let j=entry();j.text=String(v);let ok=save();let l=$('#journalSaved');if(l)l.textContent=ok?'Tersimpan otomatis · perangkat ini':'Belum tersimpan permanen · ekspor cadangan'}
function setMood(i){journalAllowed();if(journalDate>TODAY){toast('Mood harian belum dapat dicatat untuk tanggal mendatang.');return}req(Number.isInteger(i)&&i>=0&&i<v5moods.length,'Mood tidak valid.');let j=entry();j.mood=j.mood===i?-1:i;redraw()}
function toggleTag(t){journalAllowed();if(!state.journalMeta.triggers.includes(t))return;let j=entry();j.tags=j.tags.includes(t)?j.tags.filter(x=>x!==t):[...j.tags,t];redraw()}
function deleteJournalV5(){journalAllowed();if(!state.journals[journalDate])return;if(confirm('Hapus jurnal, mood, dan pemicu pada tanggal ini?')){delete state.journals[journalDate];redraw();toast('Catatan harian dihapus')}}
function manageTriggersV5(){journalAllowed();sheet('Kelola pemicu mood',v5List(state.journalMeta.triggers.map(t=>'<div class="card row"><div class="grow"><h3>'+esc(t)+'</h3><small>'+Object.values(state.journals).filter(j=>j.tags.includes(t)).length+' catatan</small></div>'+(triggerDefaults.includes(t)?'<small>Bawaan</small>':v5Link('Edit / hapus','editTriggerV5',t))+'</div>'),'Belum ada pemicu.')+'<div class="v5-top">'+v5Btn('+ Pemicu kustom','editTriggerV5',[],'full')+'</div>')}
function editTriggerV5(old){journalAllowed();form(old?'Edit pemicu':'Pemicu mood baru',field('Nama pemicu','name',old||'','text','required maxlength="36"'),v=>{let t=cleanText(v.name);req(t,'Isi nama pemicu.');req(!state.journalMeta.triggers.some(x=>x!==old&&keyText(x)===keyText(t)),'Pemicu sudah ada.');if(old){state.journalMeta.triggers=state.journalMeta.triggers.map(x=>x===old?t:x);Object.values(state.journals).forEach(j=>j.tags=j.tags.map(x=>x===old?t:x))}else state.journalMeta.triggers.push(t)},old&&!triggerDefaults.includes(old)?()=>{state.journalMeta.triggers=state.journalMeta.triggers.filter(t=>t!==old);Object.values(state.journals).forEach(j=>j.tags=j.tags.filter(t=>t!==old))}:null)}
function useJournalTemplateV5(i){journalAllowed();let t=[...templateDefaults,...state.journalMeta.templates].find(x=>x.id===i);if(!t)return;let j=entry();j.text+=(j.text?'\n\n':'')+(templateDefaults.includes(t)?v7TranslateText(t.body):t.body);closeModal();journalView='Hari ini';redraw();toast('Template ditambahkan')}
function openTemplatesV5(){journalAllowed();sheet('Template jurnal',v5List([...templateDefaults,...state.journalMeta.templates].map(t=>'<div class="card"><div'+(templateDefaults.includes(t)?'':' translate="no"')+'><h3>'+esc(t.title)+'</h3><p class="v5-truncate muted">'+esc(t.body)+'</p></div><div class="v5-actions">'+v5Btn('Gunakan','useJournalTemplateV5',[t.id])+(templateDefaults.some(x=>x.id===t.id)?'':v5Link('Edit / hapus','editTemplateV5',t.id))+'</div></div>'),'Belum ada template.')+'<div class="v5-top">'+v5Btn('+ Template sendiri','editTemplateV5',[],'full')+'</div>')}
function editTemplateV5(i){journalAllowed();let t=state.journalMeta.templates.find(x=>x.id===i);form(t?'Edit template':'Template jurnal baru',field('Nama template','title',t?.title||'','text','required maxlength="80"')+area('Isi template','body',t?.body||''),v=>{let title=cleanText(v.title),body=cleanText(v.body);req(title&&body,'Isi nama dan template.');if(t)Object.assign(t,{title,body});else state.journalMeta.templates.push({id:id(),title,body})},t?()=>state.journalMeta.templates=state.journalMeta.templates.filter(x=>x.id!==i):null)}
async function pinHashV5(pin,salt){req(globalThis.crypto?.subtle,'Kunci PIN memerlukan browser yang mendukung Web Crypto.');let enc=new TextEncoder(),key=await crypto.subtle.importKey('raw',enc.encode(pin),{name:'PBKDF2'},false,['deriveBits']);let bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:Uint8Array.from(salt),iterations:150000,hash:'SHA-256'},key,256);return Array.from(new Uint8Array(bits)).map(b=>b.toString(16).padStart(2,'0')).join('')}
function journalPinSettings(){
 if(state.journalMeta.pin){
  sheet('PIN aplikasi','<div class="stack">'+v5Btn('Ganti PIN','configurePin',['change'],'full')+
   biometricSettings()+v5Btn('Nonaktifkan kunci','configurePin',['off'],'outline full')+'</div>');
 }else configurePin('create');
}
function configurePin(action){
 const steps=[];
 if(action!=='create')steps.push(['old','PIN saat ini']);
 if(action!=='off')steps.push(['pin','Buat PIN baru'],['repeat','Ulangi PIN baru']);
 pinForm(action==='off'?'Nonaktifkan kunci':'PIN aplikasi',steps,'PIN mengunci tampilan aplikasi. Data dan cadangan tetap tidak terenkripsi.',async v=>{
  if(action!=='create')await verifyPin(v.old);
  if(action==='off'){resetBiometric();delete state.journalMeta.pin;journalUnlocked=false;return}
  await setJournalPinV5(v.pin,v.repeat);
 });
}
async function setJournalPinV5(pin,repeat){req(/^\d{6}$/.test(pin)&&pin===repeat,'PIN harus 6 digit dan sama.');req(globalThis.crypto?.subtle,'Web Crypto tidak tersedia.');let salt=Array.from(crypto.getRandomValues(new Uint8Array(16))),hash=await pinHashV5(pin,salt);if(state.journalMeta.pin)resetBiometric();state.journalMeta.pin={salt,hash,digits:6};journalUnlocked=true;journalUnlockFailures=0;journalLockUntil=0}
async function verifyPin(value){
 req(Date.now()>=journalLockUntil,'Terlalu banyak percobaan. Tunggu 30 detik.');
 const pin=state.journalMeta.pin;
 const hash=await pinHashV5(value,pin.salt);
 if(hash!==pin.hash){
  if(++journalUnlockFailures>=5){journalLockUntil=Date.now()+30000;journalUnlockFailures=0}
  throw Error('PIN salah.');
 }
 if(!pin.digits)pin.digits=value.length;
 journalUnlockFailures=0;journalLockUntil=0;
}
function unlockJournalV5(){
 if(!state.journalMeta.pin)return;
 pinForm('Buka jurnal pribadi',[['pin','Masukkan PIN']],'',async v=>{
  await verifyPin(v.pin);journalUnlocked=true;journalView='Hari ini';
 });
}
function lockJournalV5(){if(!state.journalMeta.pin)return;journalUnlocked=false;closeModal();if(page==='journal')render()}
function journal(){applyStickers();if(journalIsLocked())return hdr('Journal & Mood','Ruang refleksi pribadi.')+'<div class="card v5-lock">'+icon('ShieldCheck')+'<h2>Jurnal terkunci</h2><p class="muted">Masukkan PIN untuk membuka catatan dan statistik mood.</p>'+v5Btn('Buka dengan PIN','unlockJournalV5',[],'full')+'</div>';
 let body='',j=state.journals[journalDate]||{mood:-1,tags:[],text:''};
 if(journalView==='Ringkasan')body=journalDashboardV5();
 else if(journalView==='Arsip')body='<div class="card stack">'+v5Search('journalQuery',journalQuery,'Cari kata atau pemicu','updateJournalSearch')+'<div class="grid2"><label class="field">Dari<input type="date" value="'+esc(journalFrom)+'" onchange="updateJournalRange(\'from\',this.value)"></label><label class="field">Sampai<input type="date" value="'+esc(journalTo)+'" onchange="updateJournalRange(\'to\',this.value)"></label></div></div><div class="v5-top" id="journalArchiveV5">'+journalArchiveV5()+'</div>';
 else body='<div class="card"><div class="row between"><button class="round" aria-label="Hari sebelumnya" onclick="journalDateStep(-1)">'+glyph('ChevronLeft')+'</button><h3>'+fmt(journalDate,{day:'numeric',month:'long',year:'numeric'})+'</h3><button class="round" aria-label="Hari selanjutnya" onclick="journalDateStep(1)">'+glyph('ChevronRight')+'</button></div><input type="date" value="'+esc(journalDate)+'" required aria-label="Pilih tanggal jurnal" onchange="selectJournalDate(this.value)" style="margin-top:8px"></div>'+section('Bagaimana perasaanmu?','<div class="card"><div class="row between sticker-head"><h3>Tema stiker</h3>'+v5Link(stickerPack().name,'editStickers')+'</div><div class="v5-moods">'+v5moods.map(([emoji,label,color],i)=>'<button type="button" aria-pressed="'+(j.mood===i)+'" class="v5-mood '+(j.mood===i?'active':'')+'" style="--mood-color:'+color+'" onclick="setMood('+i+')"><span>'+emoji+'</span><small>'+label+'</small></button>').join('')+'</div><div class="divider"></div><div class="row between"><h3>Faktor pemicu</h3>'+v5Link('Kelola','manageTriggersV5')+'</div><div class="d-flex v5-top">'+state.journalMeta.triggers.map(t=>'<button class="tag '+(j.tags.includes(t)?'on':'')+'" aria-pressed="'+j.tags.includes(t)+'" onclick="'+v5Action('toggleTag',t)+'">'+esc(t)+'</button>').join('')+'</div></div>')+section('Refleksi hari ini','<div class="card stack"><div class="row between"><small>Tulis bebas atau pakai template.</small>'+v5Btn('Template','openTemplatesV5')+'</div><textarea id="journalText" class="v5-journal-text" placeholder="Apa yang ingin kamu ceritakan hari ini?" aria-label="Isi jurnal" oninput="autoJournalText(this.value)">'+esc(j.text)+'</textarea><div class="row between"><small id="journalSaved">Tersimpan otomatis · lokal</small>'+v5Link('Hapus catatan','deleteJournalV5')+'</div></div>')+section('Aktivitas pada tanggal ini',v5Metrics([['Tugas selesai',tasksFor(journalDate).filter(t=>t.done).length],['Habit selesai',completedHabits(journalDate)]]));
 return hdr('Journal & Mood','Ruang refleksi pribadi.',state.journalMeta.pin?v5Btn('Kunci','lockJournalV5',[],'small secondary'):'')+
  v5Tabs(['Hari ini','Ringkasan','Arsip'],journalView,'setJournalView')+body+
  (journalView==='Arsip'?'<div class="v5-export">'+v5Btn('Ekspor laporan PDF','personalReportForm',['journal'],'outline full')+'</div>':'');
}
function go(p){if(page==='journal'&&p!=='journal'&&state.journalMeta?.pin)journalUnlocked=false;page=p;closeModal();render();scrollAppTop()}
