const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../../preview/index.html'),'utf8'),script=html.split('<script>')[1].split('</script>')[0];
function session(){
 let store={},nodes={};
 const style=()=>({setProperty(){}});
 const classes=()=>({toggle(){},add(){},remove(){},contains(){return false}});
 function get(selector){return nodes[selector]||(nodes[selector]={innerHTML:'',value:'',textContent:'',style:style(),classList:classes(),setAttribute(){},addEventListener(){},removeEventListener(){},querySelector(){return null},querySelectorAll(){return []},scrollIntoView(){}})}
 const ctx={console,TextEncoder,document:{querySelector:get,querySelectorAll(){return []},body:{style:style(),classList:classes()},documentElement:{style:style()},addEventListener(){},removeEventListener(){}},localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=v},removeItem:k=>delete store[k]},navigator:{},location:{protocol:'file:'},matchMedia:()=>({matches:false,addEventListener(){}}),scrollTo(){},setTimeout:()=>1,clearTimeout(){},window:{},confirm:()=>true};
 vm.createContext(ctx);vm.runInContext(script,ctx);
 return s=>vm.runInContext(s,ctx);
}
const q=session();
const grace=session();
grace("state.journalMeta.pin={digits:6};backgroundNadi(1000);resumeNadi(180999)");
assert.equal(grace("appLocked"),false);
grace("backgroundNadi(200000);backgroundNadi(300000);resumeNadi(380000)");
assert.equal(grace("appLocked"),true);
const noPin=session();
noPin("backgroundNadi(1000);resumeNadi(999999)");
assert.equal(noPin("appLocked"),false);
const notifications=session();
notifications("state.prefs.onboarded=true;guideMode='';state.prefs.language='en';window.events=[];window.NadiNativeBridge={postMessage:m=>window.events.push(JSON.parse(m))};nadiAttach();openReminders()");
assert.doesNotMatch(notifications("$('#modal').innerHTML"),/browser/i);
notifications("setAlertStatus({allowed:true,exact:false})");
assert.match(notifications("androidAlertControls()"),/Send test notification.*Set up exact alarms/);
notifications("v6Notifications();updateAlertChoice(true);testAndroidAlert()");
assert.equal(notifications("window.events.some(e=>e.action==='notificationSettings'&&e.enabled)"),true);
assert.equal(notifications("window.events.some(e=>e.action==='testAlert')"),true);
notifications("state.reminders=[{id:'sample',title:'Private note',frequency:'daily',time:'10:15',sound:'drop'}];state.journalMeta.pin={};syncAlerts()");
const schedule=()=>notifications("window.events.filter(e=>e.action==='scheduleReminders').at(-1).schedule");
assert.equal(schedule().items[0].title,'');
assert.equal(schedule().items[0].sound,'drop');
notifications("state.reminders[0].active=false;syncAlerts()");
assert.equal(schedule().items.length,0);
const forms=session();
forms("state.debts.push({...state.debts[0],id:'receipt',person:'Toko Salwa',type:'receivable'});payDebt('receipt')");
const receipt=forms("$('#modal').innerHTML");
assert.match(receipt,/entry-fields.*Dompet penerimaan.*Tanggal pembayaran.*Catatan.*form-actions/s);
for(const [id,en] of [
 ['Catat penerimaan piutang','Record receivable payment'],
 ['Catat pembayaran hutang','Record debt payment'],
 ['Sisa tagihan Rp 29.500.000','Outstanding amount Rp 29.500.000'],
 ['Dompet pembayaran','Payment wallet'],['Dompet penerimaan','Receiving wallet'],
 ['Saldo akhir perkiraan','Estimated closing balance'],
 ['Saldo bebas pakai saat ini','Current available balance'],
 ['Bebas pakai setelahnya','Available balance afterward'],
 ['Nominal cicilan','Payment amount'],['Tanggal pembayaran','Payment date'],
 ['Saldo dompet akan bertambah sesuai penerimaan.','The amount received will be added to this wallet.'],
 ['Pilih warna','Choose color'],['Terapkan','Apply'],['Tabungan','Savings']
]){
 for(const lang of ['id','en','id']){
  assert.equal(forms(`state.prefs.language='${lang}';v7TranslateText(${JSON.stringify(id)})`),lang==='id'?id:en);
 }
}
forms("state.prefs.language='en';payDebt('receipt')");
assert.equal(forms("walletEffect(activeFormTitle,'wallet').known"),true);
assert.match(forms("fmt('2024-08-12',{month:'long'})"),/August/);
assert.equal(forms("fieldValidationMessage({validity:{valueMissing:true}})"),"Please fill in this field.");
forms("state.prefs.language='id'");
assert.match(forms("fmt('2024-08-12',{month:'long'})"),/Agustus/);
// A rerender retains the scroll offset, even if the active tab is off the first screen.
forms(`globalThis.strip={scrollLeft:180,scrollWidth:700,clientWidth:320,
 getBoundingClientRect:()=>({left:0,right:320}),
 querySelector:()=>({getBoundingClientRect:()=>({left:460-strip.scrollLeft,right:550-strip.scrollLeft})})};
 $('#main').querySelectorAll=()=>[strip];rememberTabs('finance');strip.scrollLeft=0;restoreTabs('finance')`);
assert.ok(forms("strip.scrollLeft>=230 && strip.scrollLeft<=460"));
const offset=forms("strip.scrollLeft");
forms("rememberTabs('finance');strip.scrollLeft=0;restoreTabs('finance')");
assert.equal(forms("strip.scrollLeft"),offset);
q("state.tasks=[{id:'a',title:'Tidur',date:TODAY,start:'00:00',end:'08:00',est:480,category:'Istirahat',sub:[],done:false},{id:'b',title:'Kerja',date:TODAY,start:'06:00',end:'09:00',est:180,category:'Kerja',sub:[],done:false}];plannerView='Ringkasan';state.prefs.start='06:00';state.prefs.end='22:00'");
const agenda=q('planner()');
assert.match(agenda,/Waktu kosong · 24 jam/);
assert.match(agenda,/15j/);
assert.match(agenda,/Rencana seluruh hari · 24 jam/);
assert.equal(q("state.prefs.start+'|'+state.prefs.end"),'06:00|22:00');
assert.deepEqual(JSON.parse(JSON.stringify(q('themeCatalog.map(t=>[t.name,t.bg,t.soft,t.accent])'))),[
 ['🌸 Sakura Milk','#FFF5F8','#FFCDDF','#BA426E'],
 ['🍑 Peach Blush','#FFF6EF','#FFC8B8','#B65345'],
 ['🌷 Rose Latte','#FAF2F0','#DCB2B6','#844858'],
 ['🌙 Navy','#EFF4FC','#C8DBF7','#233F70'],
 ['🪻 Lilac Pink','#FBF5FF','#EDC8F3','#8E499A']
]);
q("state.ramadan.years={'1447':{days:30,start:'2026-02-01',mushafPages:604,target:1,logs:{},tilawah:[{date:'2026-03-01',juz:'30',surah:'Al-Ikhlas',pages:604}],charities:[],custom:[]},'1448':{days:30,start:'2026-03-01',mushafPages:604,target:1,logs:{},tilawah:[{date:'2026-03-02',juz:'2',surah:'Al-Baqarah',pages:302},{date:'2026-03-02',juz:'3',surah:'Ali Imran',pages:302}],charities:[],custom:[]}};state.ramadan.active='1448'");
const tilawah=q("ramTilawahV5(ram())");
assert.match(tilawah,/1\.208 halaman/);
assert.match(tilawah,/2×/);
assert.match(tilawah,/Juz 3/);
assert.match(tilawah,/2026-03-02/);
const filtered=q("JSON.stringify(personalReportLines('ramadan',{ramYear:'1448',start:'2026-03-02',end:'2026-03-02'}))");
assert.match(filtered,/Ali Imran/);
assert.doesNotMatch(filtered,/Al-Ikhlas/);
assert.equal(q("v7TranslateText('Agenda')"),'Agenda');
assert.equal(q("state.prefs.language='en';v7TranslateText('Agenda')"),'Planner');
const roundTrip=q('JSON.stringify(v7ParseSqlBackup(v7SqlText()))');
assert.equal(roundTrip,q('JSON.stringify(state)'));
assert.throws(()=>q("v7ParseSqlBackup('DROP TABLE users;')"));
assert.equal(q('v7ValidBackup(state)'),true);
console.log('PASS v0.7: full-day free-time calculation, requested palettes, dated cross-period Quran totals, Ramadan PDF date filtering, language selection mapping, and safe SQL backup parsing.');

assert.deepEqual(JSON.parse(q('JSON.stringify(allocationMinutes(state.tasks))')),[['Istirahat',420],['Kerja',120]]);
assert.match(agenda,/62,5%/);
assert.doesNotMatch(agenda,/Efisiensi blok|Kelola nama/);
assert.throws(()=>q("taskMinutes('09:00','')"),/jam selesai/);
assert.throws(()=>q("taskMinutes('12:00','11:50')"),/setelah/);
assert.equal(q("taskMinutes('11:47','12:50')"),63);
assert.equal(q("taskMinutes('','')"),0);

const daily=session();
daily("state.prefs.textPt=15");
assert.match(daily("appearancePanel()"),/15 pt/);
assert.doesNotMatch(daily("appearancePanel()"),/Rp 12/);
daily("state.savings[0].icon='PiggyBank';migrate()");
assert.equal(daily("state.savings[0].icon"),'Coins');
assert.match(daily("walletProviders('Bank')"),/Bank Mandiri/);
assert.match(daily("walletProviders('E-Wallet')"),/GoPay/);
assert.equal(daily("pdfWrap('W'.repeat(300),72,11,true).every(l=>pdfMeasure(l,11,true)<=72)"),true);
const longPdf=Buffer.from(daily("personalPdfBytes('Agenda',[{columns:['Tanggal','Tugas'],widths:[95,424]},{cells:[TODAY,'W'.repeat(5000)+' END_MARKER']}])")).toString('latin1');
assert.ok((longPdf.match(/\(Tanggal\)/g)||[]).length>1);
assert.match(longPdf,/END_MARKER/);
daily("state.habits[0].weekdays=[];habitDate=TODAY");
const habits=daily('habit()');
assert.equal((habits.match(/class="v5-calendar"/g)||[]).length,1);
assert.ok(!habits.includes(daily("state.habits[0].title")));
assert.doesNotMatch(habits,/class="heat"/);
daily("state.habits=[{id:'wake',createdOn:shift(TODAY,-1),title:'Bangun jam 6 WIB',frequency:'Harian',weekdays:range(7),unit:'kali',target:1,logs:[],counts:{}}]");
const card=()=>daily('habitCard(state.habits[0])');
assert.match(card(),/Harian · 1 kali/);
assert.match(card(),/Kurangi progres.*0\/1 kali.*Tambah progres/);
assert.match(card(),/Streak 0.*Rekor 0 hari terjadwal/);
daily("adjustHabit('wake',1)");
assert.match(card(),/aria-pressed="true".*1\/1 kali.*Streak 1.*Rekor 1 hari terjadwal/);
daily("setHabitDate(shift(TODAY,-1))");
assert.match(card(),/0\/1 kali.*Streak 0.*Rekor 0 hari terjadwal/);
daily("toggleHabit('wake');setHabitDate(TODAY)");
assert.match(card(),/Streak 2.*Rekor 2 hari terjadwal/);
daily("adjustHabit('wake',-1)");
assert.match(card(),/0\/1 kali.*Streak 1.*Rekor 1 hari terjadwal/);
daily("editReminderV5()");
assert.match(daily("$('#modal').innerHTML"),/id="reminderDate" hidden/);
assert.match(daily("$('#modal').innerHTML"),/name="sound"/);
daily("reminderFrequency('once')");
assert.equal(daily("$('#reminderDate').hidden"),false);
daily("reminderFrequency('daily')");
assert.equal(daily("$('#reminderDate').hidden"),true);

const firstRun=session();
firstRun("introLanguage('en')");
for(const [step,title] of ['Plan your day','Know your spending','Make time for yourself','What should we call you?'].entries()){
 firstRun('previewStep('+step+')');
 assert.ok(firstRun("$('#onboarding').innerHTML").includes(title));
}
firstRun("obName=' ';startGuide()");
assert.ok(!firstRun('state.prefs.onboarded'));
firstRun("obName='Ana';startGuide()");
assert.equal(firstRun("state.prefs.language+'|'+state.prefs.name+'|'+page"),'en|Ana|home');
assert.equal(firstRun("nadiSummary().total"),0);
for(const route of ['planner','planner','finance','more','settings']){
 firstRun('guideNext()');assert.equal(firstRun('page'),route);
}
firstRun('guideNext()');
assert.equal(firstRun('guideMode'),'success');
assert.match(firstRun("$('#onboarding').innerHTML"),/Welcome/);
firstRun("completeGuide();state.tasks.push({id:'one',date:TODAY,title:'Sample'});openOnboarding(true);guideNext();endGuide();completeGuide()");
assert.equal(firstRun('state.tasks.length'),1);
assert.equal(firstRun('state.prefs.name'),'Ana');
assert.equal(firstRun('guideMode'),'');
assert.equal(firstRun('page'),'home');
firstRun("Object.assign(state.tasks[0],{title:'Tugas hari ini',priority:'Tinggi'});useJournalTemplateV5('gratitude')");
assert.match(firstRun("entry().text"),/^Three things I am grateful for/);
const report=firstRun("JSON.stringify(personalReportLines('planner'))");
assert.match(report,/Schedule and tasks/);
assert.match(report,/Tugas hari ini/);
assert.match(report,/No time/);
assert.match(Buffer.from(firstRun("pdfBytes(reportData({start:TODAY,end:TODAY}))")).toString('latin1'),/TRANSACTION REPORT/);
assert.equal(firstRun("v7TranslateText('Jumlah tugas')"),'Total tasks');
assert.equal(firstRun("state.prefs.language='id';v7TranslateText('Journal & Mood')"),'Jurnal & suasana hati');
assert.match(firstRun("JSON.stringify(personalReportLines('planner'))"),/Agenda terjadwal dan tugas/);
console.log('PASS 0.9.1: three intro pages, name, tour, replay, localized templates and PDF labels');

q("state.prefs.language='id';plannerView='List';state.tasks[0].done=true");
const list=q('planner()');
for (const [label,n] of [['Jumlah tugas',2],['Belum selesai',1],['Sudah selesai',1]]) {
 assert.ok(list.includes(label+'</small><div class="metric">'+n+'</div>'),label);
}
assert.doesNotMatch(list,/00:00|08:00|06:00|09:00/);
const prefs=session();
assert.equal(prefs('journalPacks.length'),4);
prefs("chooseStickers('cats'); chooseFontSize(15); chooseFontSize(22)");
assert.equal(prefs('v5moods[0][0]'),'😻');
assert.equal(prefs('nadiSummary().pt'),15);
assert.equal(prefs("state.prefs.stickers='invalid';stickerPack().id"),'classic');
console.log('PASS 0.9: counts without hours, sticker themes and point size');
const latest=session();
assert.equal(latest('surahs.length'),114);
assert.equal(latest('surahs.reduce((a,s)=>a+s[1],0)'),6236);
assert.equal(latest('juzStarts.length'),30);
for(const [surah,verse,juz] of [['Al-Fatihah',7,'1'],['Al-Baqarah',141,'1'],['Al-Baqarah',142,'2'],['An-Nas',6,'30']]){
 assert.equal(latest("juzFor('"+surah+"',"+verse+")"),juz);
}
assert.throws(()=>latest("tilawahPosition({surah:'Al-Fatihah',ayah:'8'})"),/tidak valid/);
assert.match(latest("home()"),/homeClock">\d\d:\d\d/);
assert.match(latest('home()'),/08:30 . 10:00.*1 jam 30 menit/);
for(const view of ['Kanban','Kalender']){
 const cards=latest("plannerView='"+view+"';planner()");
 assert.match(cards,/Jumlah tugas.*Belum selesai.*Sudah selesai/);
}
latest("state.prefs.language='en'");
assert.equal(latest("['Mulai','Selesaikan','Kembalikan'].map(v7TranslateText).join('/')"),'Start/Complete/Move back');
assert.equal(latest("savingPlan(3000000,'2026-12-27','2027-02-28').map(p=>p.amount).join(',')"),'46875,300000,1000000');
assert.equal(latest("savingPlan(99,'2027-01-31','2027-02-28')[2].count"),2);
assert.equal(latest("savingPlan(100,'2027-02-28','2027-02-28').every(p=>p.amount===100)"),true);
assert.equal(latest("savingPlan(100,'2027-03-01','2027-02-28').length"),0);
latest(`state.cats[1].budgets={'2027':[75,100]};
 state.tx=[{type:'expense',date:'2027-02-28',cat:'c2',amount:90,note:'PRIVATE_MARK'},
 {type:'expense',date:'2026-02-28',cat:'c2',amount:300},
 {type:'transfer',date:'2027-02-28',amount:300}]`);
assert.equal(latest("yearRows(2027).length"),1);
assert.equal(latest("yearRows(2027)[0].actual.join(',')"),'0,90,0,0,0,0,0,0,0,0,0,0');
const annual=Buffer.from(latest('annualPdfBytes(2027)')).toString('latin1');
assert.match(annual,/BUDGET VS ACTUAL/);
assert.match(annual,/\/MediaBox \[0 0 842 595\]/);
assert.match(annual,/Food/);
assert.match(annual,/Rp 175/);
assert.doesNotMatch(annual,/PRIVATE_MARK/);
latest("state.prefs.language='id'");
assert.match(Buffer.from(latest("pdfBytes(reportData({start:'2027-01-01',end:'2027-12-31'}))")).toString('latin1'),/REPORT MUTASI/);
console.log('PASS agenda, Quran metadata, savings simulation and annual budget report');

const financeUI=session();
financeUI(`state.prefs.language='id';TODAY='2026-02-28';YEAR=2026;
 state.cats=demo().cats;
 state.cats[1].budgets={2026:[0,150000]};
 state.tx=[
  {type:'expense',date:'2025-08-31',cat:'c2',amount:10},
  {type:'expense',date:'2025-09-01',cat:'c2',amount:20},
  {type:'income',date:'2026-02-28',cat:'c1',amount:400000},
  {type:'expense',date:'2026-02-28',cat:'c2',amount:50000},
  {type:'expense',date:'2026-02-28',cat:'c3',amount:30000},
  {type:'transfer',date:'2026-02-28',amount:40000},
  {type:'expense',date:'2026-03-01',cat:'c2',amount:90000}
 ];financeTab='Anggaran'`);
assert.match(financeUI('finance()'),/>Kategori<.*>Anggaran<.*>Transaksi<.*editBudget.*downloadAnnualReport/);
assert.doesNotMatch(financeUI("financeTab='Laporan';finance()"),/editBudget|downloadAnnualReport|budgetCategories|budgetYear/);
assert.match(financeUI("financeTab='Ringkasan';finance()"),/Bulan ini.*6 bulan terakhir.*Satu tahun.*Anggaran Rp 150.000.*Sisa Rp 70.000/);
assert.equal(financeUI("financeMonths().map(r=>r.expense).join(',')"),'20,0,0,0,0,80000');
assert.equal(financeUI("financeMonths(2026).length"),12);
assert.equal(financeUI("financeMonths(2026)[2].expense"),90000);
financeUI("setSummaryFilter('expense','c2');setFinancePeriod('6 bulan terakhir')");
assert.match(financeUI('financeSummary()'),/Rp 400.000.*Rp 50.020/);
assert.equal(financeUI("financeMonths(2026)[1].expense"),50000);
assert.equal(financeUI("setFinancePeriod('Satu tahun');financeSummary().match(/trend-month/g).length"),12);
const wide=Buffer.from(financeUI("pdfBytes(reportData({start:'2025-01-01',end:TODAY}))")).toString('latin1');
assert.match(wide,/\/MediaBox \[0 0 842 595\]/);
assert.match(Buffer.from(financeUI("personalPdfBytes('Buku',[{text:'Test'}])")).toString('latin1'),/\/MediaBox \[0 0 595 842\]/);
console.log('PASS finance navigation, monthly budgets, cross-year trends, category filters and PDF orientation');
