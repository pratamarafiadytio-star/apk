// Browser equivalent of the Flutter first run. Practice has no write access to the model.
let tourLanguage='id',tourTried=false;
function previewStep(step){
 obStep=step;tourTried=false;renderOnboarding();
}
function previewFinish(){
 if(!obReplay&&!obName.trim())return;
 state.prefs.language=tourLanguage;
 if(!obReplay&&nadiNewDevice&&state.demo)obChoice='blank';
 finishOnboarding();
 if(obReplay)go('home');
}
function renderOnboarding(){
 const t=(id,en)=>tourLanguage==='en'?en:id;
 const steps=[
 ['Home',t('Beranda','Home'),t('Centang tugas untuk menambah progres harian.','Check off tasks to increase your daily progress.'),t('Minum air','Drink water'),t('1 dari 1 selesai','1 of 1 complete')],
 ['CalendarDays','Agenda',t('Atur jam mulai dan selesai. Coba ketuk jadwal ini.','Set start and end times. Try opening this time slot.'),t('09.00 · Jalan pagi','09:00 · Morning walk'),t('09.00 – 09.30 · 30 menit','09:00 – 09:30 · 30 minutes')],
 ['Plus',t('Tambah cepat','Quick add'),t('Ketuk + di tengah navigasi untuk membuka pintasan.','Tap + in the middle of the navigation bar to open shortcuts.'),'+',t('Tugas · Transaksi · Jurnal','Task · Transaction · Journal')],
 ['Wallet',t('Keuangan','Money'),t('Buat dompet dan pisahkan tabungan dari saldo bebas pakai.','Set up a wallet and separate savings from spending money.'),'Rp150.000',t('Tabungan Rp50.000 · Tersedia Rp100.000','Saved Rp50.000 · Available Rp100.000')],
 ['LayoutGrid',t('Lainnya','More'),t('Temukan jurnal, bacaan, target, dan Ramadhan. Coba buka Kebiasaan.','Find your journal, books, goals and Ramadan. Try opening Habits.'),t('Kebiasaan','Habits'),t('Minum air · 3 hari beruntun','Drink water · 3 day streak')],
 ['Settings',t('Pengaturan','Settings'),t('Ubah bahasa dan tema. Ekspor cadangan sebelum pindah HP.','Change language and theme. Export a backup before switching phones.'),t('Pengaturan','Settings'),t('Bahasa · Cadangan · Cek pembaruan','Language · Backup · Check updates')]
 ];
 let body='',finish=obStep===7||obReplay&&obStep===6;
 if(obStep===0){
  body='<h1>'+t('Pilih bahasa','Choose your language')+'</h1><p>'+t('Hari lebih rapi. Pikiran lebih tenang.','A clearer plan for a calmer day.')+'</p>'+
   ['id','en'].map((l,i)=>'<button class="ob-choice '+(l===tourLanguage?'active':'')+'" onclick="tourLanguage=\''+l+'\';renderOnboarding()"><b>'+(i?'English':'Bahasa Indonesia')+'</b><span class="radio-dot"></span></button>').join('');
 }else if(obStep===7){
  body='<h1>'+t('Mau dipanggil siapa?','What should we call you?')+'</h1><p>'+t('Namamu hanya tersimpan di perangkat ini.','Your name stays on this device.')+'</p>'+field(t('Nama pengguna','Username'),'onboard_name',obName,'text','maxlength="32" oninput="obName=this.value;document.querySelector(\'#tourNext\').disabled=!obName.trim()"');
 }else{
  const [icon,title,copy,action,result]=steps[obStep-1];
  body='<progress value="'+obStep+'" max="6"></progress><h1>'+title+'</h1><p>'+copy+'</p><button class="ob-choice active" onclick="tourTried=!tourTried;renderOnboarding()">'+glyph(tourTried?'CircleCheck':icon)+'<b>'+action+'</b></button><p>'+(tourTried?result:t('Ketuk untuk mencoba. Contoh tidak disimpan.','Tap to try. Examples are not saved.'))+'</p>';
 }
 $('#onboarding').innerHTML='<div class="onboarding-shell tour-preview"><div class="ob-top"><div class="ob-logo"><div class="brand">n.</div><b>nadi</b></div>'+(obReplay?'<button onclick="finishOnboarding(true)">'+t('Tutup','Close')+'</button>':obStep>0&&obStep<7?obStep+' / 6':'')+'</div><div class="ob-step">'+body+'</div><div class="ob-actions">'+(obStep?'<button class="ob-back" onclick="previewStep('+(obStep-1)+')" aria-label="'+t('Kembali','Back')+'">'+glyph('ChevronLeft')+'</button>':'')+'<button class="btn" id="tourNext" '+(obStep===7&&!obName.trim()?'disabled':'')+' onclick="'+(finish?'previewFinish()':'previewStep('+(obStep+1)+')')+'">'+(obStep===0?t('Mulai tur','Start tour'):obStep===6?t('Selesai tur','Finish tour'):obStep===7?t('Masuk ke Beranda','Go to Home'):t('Lanjut','Next'))+glyph('ChevronRight')+'</button></div></div>';
}
