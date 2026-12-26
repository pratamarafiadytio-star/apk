const vm=require('vm'),fs=require('fs'),assert=require('assert/strict');
let nodes={},store={};const get=s=>nodes[s]||(nodes[s]={innerHTML:'',textContent:'',style:{setProperty(){}},classList:{toggle(){},add(){},remove(){}},focus(){}});
const context={console,document:{querySelector:get,body:{style:{},classList:{toggle(){},add(){},remove(){}}},documentElement:{style:{setProperty(){}}},addEventListener(){}},localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v},navigator:{},location:{protocol:'file:'},matchMedia:()=>({matches:false,addEventListener(){}}),scrollTo(){},setTimeout:()=>1,clearTimeout(){},window:{},confirm:()=>true};
vm.createContext(context);vm.runInContext(fs.readFileSync(require('path').join(__dirname,'../../preview/index.html'),'utf8').split('<script>')[1].split('</script>')[0],context);
const val=expr=>vm.runInContext(expr,context);
for(const p of ['home','planner','finance','habit','reading','journal','goals','ramadan','settings','more']){val('go('+JSON.stringify(p)+')');assert.match(get('#main').innerHTML,/<h1(?:\s|>)/);console.log('rendered',p,get('#main').innerHTML.length)}
for(const [group,tabs] of [['Finance',['Ringkasan','Dompet','Transaksi','Tabungan','Hutang','Investasi','Laporan']],['Planner',['List','Kanban','Kalender','Ringkasan']],['RamTab',['Harian','Tilawah','Qadha','Rekap']]])for(const t of tabs){val("go('"+(group==='Finance'?'finance':group==='Planner'?'planner':'ramadan')+"');set"+group+"("+JSON.stringify(t)+")");assert(get('#main').innerHTML.length>200)}
val("recordTx({type:'income',wallet:'w1',cat:'c1',amount:50000,date:TODAY,note:'test'})");
assert.equal(val("wallet('w1').balance"),5250000);
val("recordTx({type:'transfer',wallet:'w1',to:'w2',amount:50000,date:TODAY,note:'test'})");
assert.equal(val("wallet('w1').balance"),5200000);assert.equal(val("wallet('w2').balance"),900000);
assert.throws(()=>val("recordTx({type:'expense',wallet:'w1',amount:99999999,cat:'c2',date:TODAY})"));
val("form=(title,fields,callback,remove)=>{globalThis.submit=callback}; savingMove('s1','deposit');submit({wallet:'w1',amount:'100000',date:TODAY,note:''})");
assert.equal(val("wallet('w1').balance"),5200000);assert.equal(val("saved(state.savings[0])"),2100000);assert.equal(val("goalValue(state.goals[0])"),2100000);
val("savingMove('s1','withdraw');submit({wallet:'w1',amount:'10000',date:TODAY,note:'test',use:'expense',cat:'c2'})");assert.equal(val("wallet('w1').balance"),5190000);assert.equal(val("saved(state.savings[0])"),2090000);
val("payDebt('d1');submit({wallet:'w1',amount:'50000',date:TODAY})");assert.equal(val("state.debts[0].remain"),300000);
val("bookProgress('b1');submit({current:'320',date:TODAY})");assert.equal(val("goalValue(state.goals[1])"),2);
val("go('planner'); toggleTask('t2')");assert.equal(val("state.tasks.find(t=>t.id==='t2').done"),true);
val("go('ramadan');setFast('Tidak puasa');addSedekah();submit({wallet:'w1',amount:'15000',date:TODAY})");assert.equal(val('rlog().amount'),15000);assert.equal(val("wallet('w1').balance"),5125000);
val("go('journal');entry().text='Test jurnal';save()");assert.equal(JSON.parse(store['nadi.mobile.v1']).journals[val('journalDate')].text,'Test jurnal');
console.log('PASS: page rendering functions, tabs, transfer, overspending validation, savings allocation, linked goal, debt, reading goal sync, task, Ramadan donation, persistence.');
