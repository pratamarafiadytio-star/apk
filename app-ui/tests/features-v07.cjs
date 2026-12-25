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

const firstRun=session();
firstRun("tourLanguage='en';previewStep(1)");
assert.match(firstRun("$('#onboarding').innerHTML"),/Drink water/);
firstRun("previewStep(7);obName=' ';previewFinish()");
assert.ok(!firstRun('state.prefs.onboarded'));
firstRun("obName='Ana';previewFinish()");
assert.equal(firstRun("state.prefs.language+'|'+state.prefs.name+'|'+page"),'en|Ana|home');
assert.equal(firstRun("nadiSummary().total"),0);
firstRun("state.tasks.push({id:'one',date:TODAY,title:'Sample'});openOnboarding(true);previewStep(6);previewFinish()");
assert.equal(firstRun('state.tasks.length'),1);
