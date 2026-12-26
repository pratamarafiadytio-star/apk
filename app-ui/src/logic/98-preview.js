// One first-run flow for Android and the browser preview.
let tourLanguage='id',guideMode='',guideIndex=0,guideTimer;
const introPages=[
 ['Susun harimu','Plan your day','Atur agenda dan tandai tugas yang sudah selesai.','Plan your schedule and check off completed tasks.'],
 ['Kenali arus uangmu','Know your spending','Catat pengeluaran dan sisihkan uang untuk tujuanmu.','Track spending and set money aside for your goals.'],
 ['Luangkan waktu untukmu','Make time for yourself','Bangun kebiasaan kecil dan simpan cerita harian di jurnal.','Build small habits and keep your daily stories in a journal.']
];
const guideSteps=[
 ['home','Home','Beranda','Home','Cek progres hari ini. Akses cepat membantumu mencatat uang atau menambah tugas.','Check today’s progress. Use shortcuts to record spending or add a task.'],
 ['planner','CalendarDays','Agenda','Planner','Coba centang tugas contoh ini. Di Agenda, ketuk + Tugas untuk membuat jadwalmu sendiri.','Try checking off this sample task. Tap + Task in Planner to schedule your own.'],
 ['planner','Plus','Tambah cepat','Quick add','Tombol + di tengah menu bawah membuka pilihan tugas, transaksi, kebiasaan, dan buku.','Use the + in the bottom bar to add a task, transaction, habit or book.'],
 ['finance','Wallet','Keuangan','Finance','Geser untuk membagi contoh saldo Rp 1.000.000 antara tabungan dan uang yang bisa dipakai.','Move the slider to split a sample Rp 1.000.000 balance into savings and available funds.'],
 ['more','LayoutGrid','Lainnya','More','Buka kebiasaan, bacaan, jurnal, target tahunan, dan Ramadan dari sini.','Find your habits, books, journal, yearly goals and Ramadan tracker here.'],
 ['settings','Settings','Pengaturan','Settings','Atur bahasa dan tema. Ekspor cadangan sebelum pindah HP agar catatanmu tetap aman.','Change the language and theme. Export a backup before switching phones to keep your notes safe.']
];
function introText(id,en){return tourLanguage==='en'?en:id}
function introIllustration(i){
 const t=introText;
 const art=[
  '<div class="day-card"><strong>'+t('Hari ini','Today')+'</strong><span>'+glyph('CircleCheck')+t('Jalan pagi','Morning walk')+'</span><span>'+glyph('Clock3')+t('Baca buku','Read a book')+'</span></div>',
  '<div class="day-card"><strong>'+t('Dana liburan','Trip fund')+'</strong><b>Rp 1.800.000</b><div class="intro-meter"><i></i></div></div>',
  '<div class="day-card"><strong>'+t('Jurnal hari ini','Today’s journal')+'</strong><span>'+glyph('Heart')+t('Aku bersyukur','I’m grateful')+'</span><i class="ink-lines"></i></div>'
 ][i];
 return '<div aria-hidden="true" class="intro-art art-'+i+'"><div class="intro-orbit"></div>'+art+'<div class="float-badge">'+glyph(['CalendarDays','Wallet','NotebookPen'][i])+'</div><div class="float-chip">'+(i===1?'60%':glyph(i===0?'CircleCheck':'MoonStar'))+'</div><b class="shine">✦</b></div>';
}
function guideLayer(mode,html){
 guideMode=mode;
 const layer=$('#onboarding');
 layer.classList.add('open');layer.setAttribute?.('aria-hidden','false');
 layer.setAttribute?.('data-stage',mode);layer.setAttribute?.('lang',tourLanguage);
 layer.setAttribute?.('role','dialog');layer.setAttribute?.('aria-modal','true');
 layer.innerHTML=html;layer.scrollTop=0;
 for(const id of ['#deviceScreen','#nav']){const element=$(id);if(element)element.inert=true}
 lockAppScroll(true);
}
function introLanguage(lang){
 if(!['id','en'].includes(lang))return;
 tourLanguage=lang;renderOnboarding();
}
function previewStep(step){
 obStep=clamp(step,0,3);renderOnboarding()
}
function renderOnboarding(){
 const t=introText,i=obStep,profile=i===3;
 const brand='<header class="intro-header"><div class="brand nadi-logo"></div><b>Nadi</b>'+
 (i?'<button class="guide-back" onclick="previewStep('+(i-1)+')" aria-label="'+t('Kembali','Back')+'">'+glyph('ChevronLeft')+'</button>':'')+'</header>';
 const languages=i===0?'<div class="intro-languages" role="group" aria-label="'+t('Pilih bahasa','Choose a language')+'">'+['id','en'].map((l,j)=>'<button lang="'+l+'" aria-pressed="'+(l===tourLanguage)+'" onclick="introLanguage(this.lang)">'+(j?'English':'Bahasa Indonesia')+'</button>').join('')+'</div>':'';
 const dots=profile?'':'<div class="intro-dots" aria-label="'+(i+1)+' / 3">'+[0,1,2].map(n=>'<i class="'+(n===i?'on':'')+'"></i>').join('')+'</div>';
 const action='<button id="tourNext" class="guide-next" '+(profile&&!obName.trim()?'disabled ':'')+'onclick="'+(profile?'startGuide()':'previewStep('+(i+1)+')')+'">'+(profile?t('Mulai tur','Start tour'):i===2?t('Isi nama','Set your name'):t('Lanjut','Next'))+glyph('ChevronRight')+'</button>';
 const body=profile?'<div class="intro-avatar">'+glyph('Heart')+'</div><h1>'+t('Mau dipanggil siapa?','What should we call you?')+'</h1><p>'+t('Namamu muncul di Beranda dan tersimpan di HP ini.','Your name appears on Home and stays on this phone.')+'</p><label class="intro-field">'+t('Nama pengguna','Username')+'<input id="introName" name="onboard_name" autocomplete="nickname" maxlength="32" value="'+esc(obName)+'" placeholder="'+t('Misalnya, Dita','For example, Alex')+'" enterkeyhint="done" oninput="introInput(this.value)" onkeydown="if(event.key===\'Enter\'&&!event.isComposing)startGuide()"></label>':
 introIllustration(i)+'<h1>'+t(...introPages[i].slice(0,2))+'</h1><p>'+t(...introPages[i].slice(2))+'</p>'+languages;
 guideLayer(profile?'name':'intro','<div class="intro-shell">'+brand+'<section class="intro-body">'+body+'</section><footer>'+dots+action+'</footer></div>');
}
function introInput(v){obName=v;$('#tourNext').disabled=!v.trim()}
function startGuide(){
 if(guideMode!=='name'||!obName.trim())return;
 document.activeElement?.blur?.();
 state.prefs.language=tourLanguage;
 state.prefs.guidePending=true;
 obChoice=nadiNewDevice&&state.demo?'blank':'keep';
 guideMode='tour';finishOnboarding();showGuide(0);
}
function showGuide(n){
 guideIndex=n;guideMode='tour';
 const t=introText,[route,icon,id,en,desc,copy]=guideSteps[n];
 if(page!==route||!n)go(route);else scrollAppTop();
 const main=$('#main');main.setAttribute?.('data-coach',String(n));
 const next=n===guideSteps.length-1?t('Selesai','Finish'):t('Lanjut','Next');
 const sample=guideSample(n);
 const demo=n===2?'<div class="guide-demo">'+['ListTodo','Wallet','CircleCheck','BookOpen'].map((ic,k)=>'<button type="button" aria-pressed="false" onclick="guideTry('+k+')">'+glyph(ic)+t(['Tugas','Transaksi','Kebiasaan','Buku'][k],['Task','Transaction','Habit','Book'][k])+'</button>').join('')+'</div><div id="guideExample" aria-live="polite">'+t('Pilih ikon untuk melihat contoh.','Tap an icon to see an example.')+'</div>':'';
 guideLayer('tour','<div class="guide-card"><div class="tour-progress">'+guideSteps.map((_,i)=>'<i class="'+(i<=n?'passed':'')+'"></i>').join('')+'</div><div class="guide-meta"><b>'+t('TUR NADI','NADI TOUR')+' · '+(n+1)+' / '+guideSteps.length+'</b><button onclick="endGuide()">'+t('Lewati','Skip')+'</button></div><h2>'+glyph(icon)+t(id,en)+'</h2><p>'+t(desc,copy)+'</p>'+(demo||sample)+'<div class="guide-actions">'+(n?'<button class="guide-back" aria-label="'+t('Kembali','Back')+'" onclick="guideBack()">'+glyph('ChevronLeft')+'</button>':'')+'<button class="guide-next" onclick="guideNext()">'+next+glyph('ChevronRight')+'</button></div></div>');
}
function guideSample(n){
 const t=introText;
 if(n===1)return '<button class="tour-task" aria-pressed="false" onclick="tourTask(this)"><span class="check">'+glyph('Check')+'</span><b>'+t('Jalan pagi','Morning walk')+'</b><small>07:00 – 07:30</small></button>';
 if(n===3)return '<div class="tour-balance"><label>'+t('Contoh alokasi tabungan','Sample savings allocation')+'<input type="range" min="0" max="1000000" step="50000" value="250000" oninput="tourBalance(this)"></label><div class="row between"><small>'+t('Tabungan','Savings')+'<b id="tourSaved">Rp 250.000</b></small><small>'+t('Bebas pakai','Available')+'<b id="tourFree">Rp 750.000</b></small></div></div>';
 return '';
}
function tourTask(button){
 const done=button.getAttribute('aria-pressed')!=='true';
 button.setAttribute('aria-pressed',String(done));
 button.querySelector('.check').classList.toggle('on',done);
 button.querySelector('small').textContent=done?introText('Selesai','Done'):'07:00 – 07:30';
}
function tourBalance(input){
 $('#tourSaved').textContent=money(+input.value);
 $('#tourFree').textContent=money(1000000-input.value);
}
function guideTry(k){
 if(guideMode!=='tour'||guideIndex!==2)return;
 const examples=[
  ['Tugas · Kirim proposal besok','Task · Send proposal tomorrow'],
  ['Transaksi · Makan siang Rp 25.000','Transaction · Lunch Rp 25.000'],
  ['Kebiasaan · Jalan pagi 15 menit','Habit · Walk for 15 minutes'],
  ['Buku · Baca 10 halaman','Book · Read 10 pages']
 ];
 document.querySelectorAll('.guide-demo button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===k)));
 $('#guideExample').textContent=introText(...examples[k]);
}
function guideNext(){if(guideMode==='tour')guideIndex<guideSteps.length-1?showGuide(guideIndex+1):endGuide()}
function guideBack(){
 if(guideMode==='intro'||guideMode==='name'){if(obStep)previewStep(obStep-1)}
 else if(guideMode==='tour'){if(guideIndex)showGuide(guideIndex-1);else if(obReplay)endGuide()}
}
function endGuide(){
 if(guideMode!=='tour')return;
 $('#main').setAttribute?.('data-coach','');
 guideLayer('success','<div class="intro-success" role="status"><div class="welcome-mark" aria-hidden="true"><i></i><i></i><div class="brand nadi-logo"></div></div><h1>'+introText('Selamat datang','Welcome')+'</h1><div class="welcome-name">'+esc(state.prefs.name)+'</div><button type="button" class="guide-next" onclick="completeGuide()">'+introText('Buka Nadi','Open Nadi')+glyph('ChevronRight')+'</button></div>');
 go('home');
 clearTimeout(guideTimer);guideTimer=setTimeout(completeGuide,3800);
}
function completeGuide(){
 if(guideMode!=='success')return;
 clearTimeout(guideTimer);guideMode='';
 delete state.prefs.guidePending;obReplay=false;
 for(const id of ['#deviceScreen','#nav']){const element=$(id);if(element)element.inert=false}
 const layer=$('#onboarding');layer.classList.remove('open');layer.setAttribute?.('aria-hidden','true');layer.innerHTML='';
 lockAppScroll(false);save();notifyFlutter();if(pendingReminderTap)nadiReminderTap();
}
function previewFinish(){if(guideMode==='name')startGuide();else if(guideMode==='tour')endGuide()}
function initGuide(){
 if(!state.prefs.onboarded)openOnboarding(false);
 else if(state.prefs.guidePending){tourLanguage=state.prefs.language;showGuide(0)}
}
