const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
let nodes={},store={},storageFail=false;
function get(s){return nodes[s]||(nodes[s]={innerHTML:'',value:'',textContent:'',style:{setProperty(){}},classList:{toggle(){},add(){},remove(){}},focus(){},setAttribute(){},removeAttribute(){},addEventListener(){},scrollIntoView(){},querySelector(){return null},querySelectorAll(){return []}})}
const ctx={console,document:{querySelector:get,querySelectorAll(){return []},body:{style:{setProperty(){}},classList:{toggle(){}}},documentElement:{style:{setProperty(){}}},addEventListener(){},removeEventListener(){}},localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>{if(storageFail)throw Error('storage denied');store[k]=v}},navigator:{},location:{protocol:'file:'},matchMedia:()=>({matches:false,addEventListener(){}}),scrollTo(){},setTimeout:()=>1,clearTimeout(){},window:{},confirm:()=>true,FormData:class{constructor(entry){return Object.entries(entry.values||{})}}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(__dirname,'../../preview/index.html'),'utf8').split('<script>')[1].split('</script>')[0],ctx);
const q=s=>vm.runInContext(s,ctx);const eq=(x,v)=>assert.equal(q(x),v);
function entryData(values,currencies=[]){let e=get('#entry');e.values=values;e.querySelector=()=>null;e.querySelectorAll=()=>currencies.map(c=>({name:c.name,value:c.value,required:true,dataset:{min:c.min??'0',...(c.max?{max:c.max}:{})}}));return e}
function event(){return {preventDefault(){}}}
(async()=>{
assert.match(get('#onboarding').innerHTML,/Susun harimu/);q("obGoto(2); obName='Rafi Test';obTheme='lilac-pink';obChoice='keep';finishOnboarding(false)");eq("state.prefs.onboarded",true);eq("state.prefs.name",'Rafi Test');eq("state.prefs.theme",'lilac-pink');assert.equal(JSON.parse(store['nadi.mobile.v1']).prefs.onboarded,true);
eq("parseIdr('Rp 12.000')",12000);eq("parseIdr('12.000.500')",12000500);eq("idrDigits('12000')",'12.000');assert.throws(()=>q("parseIdr('12,5')"));assert.match(q("field('Nominal (Rp)','amount',12000,'number','min=\"1\" required')"),/value="12\.000"/);
let mask={value:'12000',selectionStart:5,setSelectionRange(a,b){this.range=[a,b]},setCustomValidity(){}};
ctx.mask=mask;q("formatRPInput(mask)");assert.equal(mask.value,'12.000');
// Use the actual form submission handler, including FormData normalization, save and repeat click locking.
q("editWallet()");let e=entryData({name:'BCA Test',type:'Bank',balance:'12.000',icon:'Landmark',color:'#5387BB'},[{name:'balance',value:'12.000',min:'0'}]);await e.onsubmit(event());eq("state.wallets.at(-1).balance",12000);assert.equal(JSON.parse(store['nadi.mobile.v1']).wallets.at(-1).balance,12000);
q("globalThis.testWid=state.wallets.at(-1).id;addTx(testWid)");e=entryData({type:'income',wallet:q('testWid'),amount:'88.000',date:q('TODAY'),note:'Pemasukan test',cat:'c1'},[{name:'amount',value:'88.000',min:'1'}]);const p1=e.onsubmit(event()),p2=e.onsubmit(event());await Promise.all([p1,p2]);eq("wallet(testWid).balance",100000);eq("state.tx.filter(t=>t.note==='Pemasukan test').length",1);
q("addTx(testWid)");e=entryData({type:'expense',wallet:q('testWid'),amount:'12.000',date:q('TODAY'),note:'Makan',cat:'c2'},[{name:'amount',value:'12.000',min:'1'}]);await e.onsubmit(event());eq("wallet(testWid).balance",88000);
q("addTx(testWid)");e=entryData({type:'expense',wallet:q('testWid'),amount:'99.000',date:q('TODAY'),cat:'c2'},[{name:'amount',value:'99.000',min:'1'}]);await e.onsubmit(event());eq("wallet(testWid).balance",88000);assert.match(get('#formError').textContent,/tidak cukup/);
// Category validation and atomic replacement of the old wallet effects.
q("globalThis.originalTx=state.tx.at(-1);editTx(originalTx.id)");
assert.match(get('#modal').innerHTML,/Edit transaksi/);
for(const cat of ['', 'c1', 'missing']){
 assert.throws(()=>q("recordTx({...originalTx,cat:'"+cat+"'},originalTx)"),/kategori/);
}
assert.throws(()=>q("recordTx({...originalTx,amount:100001},originalTx)"),/tidak cukup/);
eq("wallet(testWid).balance",88000);
eq("state.tx.at(-1)===originalTx",true);
q("globalThis.beforeCount=state.tx.length;globalThis.beforeOther=wallet('w2').balance;globalThis.moved=recordTx({type:'transfer',amount:90000,date:TODAY,wallet:testWid,to:'w2'},originalTx)");
eq("wallet(testWid).balance",10000);
eq("wallet('w2').balance-beforeOther",90000);
eq("moved.id===originalTx.id",true);
q("recordTx(originalTx,moved)");
eq("state.tx.length",q('beforeCount'));eq("wallet('w2').balance",q('beforeOther'));
eq("walletLedger(testWid).opening",12000);eq("walletLedger(testWid).rows.at(-1).after",88000);q("walletDetails(testWid)");assert.match(get('#modal').innerHTML,/Saldo akhir saat ini/);assert.match(get('#modal').innerHTML,/Rp 88\.000/);
// Deletion is atomic even if the receiving wallet has spent part of a transfer.
q("globalThis.tempWallet={id:'temp',name:'Temp',balance:0};state.wallets.push(tempWallet);globalThis.tempTransfer=recordTx({type:'transfer',wallet:testWid,to:'temp',date:TODAY,amount:40000})");
assert.throws(()=>q("deleteWallet(tempWallet)"),/terhubung/);
q("globalThis.tempExpense=recordTx({type:'expense',cat:'c2',wallet:'temp',amount:1000,date:TODAY})");
assert.throws(()=>q("deleteTransaction(tempTransfer)"),/Saldo/);
eq("wallet(testWid).balance",48000);eq("tempWallet.balance",39000);
q("deleteTransaction(tempExpense);deleteTransaction(tempTransfer)");
eq("wallet(testWid).balance",88000);eq("tempWallet.balance",0);
assert.throws(()=>q("deleteTransaction(tempTransfer)"));
q("deleteWallet(tempWallet)");eq("wallet('temp')",undefined);
eq("taskDurationText(180)",'3 jam');eq("taskDurationText(61)",'1 jam 1 menit');
eq("taskDurationText(59)",'59 menit');
q("globalThis.a=state.invests[0];investWithdraw(a.id)");e=entryData({amount:'217.000',wallet:q('testWid'),date:q('TODAY'),basisMode:'auto',note:'Cair sebagian'},[{name:'amount',value:'217.000',min:'1',max:'1085000'}]);await e.onsubmit(event());eq("a.value",868000);eq("a.capital",800000);eq("a.withdrawn",217000);eq("a.realized",17000);eq("wallet(testWid).balance",305000);eq("state.tx.at(-1).type",'investment_withdraw');eq("investStats(a).total",85000);eq("walletLedger(testWid).rows.at(-1).after",305000);
q("investWithdraw(a.id)");e=entryData({amount:'868.000',wallet:q('testWid'),date:q('TODAY'),basisMode:'auto'},[{name:'amount',value:'868.000',min:'1',max:'868000'}]);await e.onsubmit(event());eq("a.value",0);eq("a.capital",0);eq("a.withdrawn",1085000);eq("a.realized",85000);eq("wallet(testWid).balance",1173000);
q("go('finance');setFinance('Investasi')");assert.match(get('#main').innerHTML,/Tarik dana/);assert.match(get('#main').innerHTML,/Total ditarik/);
q("setTaskStatus('t2','doing');go('planner');setPlanner('Kanban')");eq("state.tasks.find(t=>t.id==='t2').done",false);assert.match(get('#main').innerHTML,/Sedang dikerjakan/);assert.match(get('#main').innerHTML,/Status tugas/);q("setTaskStatus('t2','done')");eq("state.tasks.find(t=>t.id==='t2').done",true);
q("openOnboarding(true);obGoto(2);obChoice='blank';finishOnboarding(false)");eq("state.wallets.some(w=>w.id===testWid)",true);
q("globalThis.rd=reportData({start:shift(TODAY,-1),end:TODAY,wallet:'',type:'investment'})");eq("rd.withdrawal",1085000);assert(q("rd.tx.some(x=>x.type==='investment_withdraw')"));const bytes=q("pdfBytes(rd)");assert.equal(Buffer.from(bytes).subarray(0,8).toString(),'%PDF-1.4');if(process.env.NADI_PDF_PATH)fs.writeFileSync(process.env.NADI_PDF_PATH,Buffer.from(bytes));
storageFail=true;q("addTx(testWid)");e=entryData({type:'income',wallet:q('testWid'),amount:'1.000',date:q('TODAY'),cat:'c1',note:'session only'},[{name:'amount',value:'1.000',min:'1'}]);await e.onsubmit(event());eq("wallet(testWid).balance",1174000);assert.match(get('#toast').innerHTML,/hanya aktif sesi ini/);
console.log('PASS v0.3: onboarding, formatted input, actual submit handler (mock DOM), validation, duplicate submit guard, persistence, wallet balance ledger, partial/full investment withdrawal, status board, PDF, storage failure feedback.');
})().catch(e=>{console.error(e);process.exit(1)});
