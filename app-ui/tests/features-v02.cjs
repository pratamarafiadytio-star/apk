const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
let nodes={},store={};const get=s=>nodes[s]||(nodes[s]={innerHTML:'',value:'',textContent:'',style:{setProperty(){}},classList:{toggle(){},add(){},remove(){}},focus(){}});
const ctx={console,document:{querySelector:get,body:{style:{setProperty(){}},classList:{toggle(){},add(){},remove(){}}},documentElement:{style:{setProperty(){}}},addEventListener(){},removeEventListener(){}},localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v},navigator:{},location:{protocol:'file:'},matchMedia:()=>({matches:false,addEventListener(){}}),scrollTo(){},setTimeout:()=>1,clearTimeout(){},window:{},confirm:()=>true};
vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(__dirname,'../../preview/index.html'),'utf8').split('<script>')[1].split('</script>')[0],ctx);
const q=s=>vm.runInContext(s,ctx);const equals=(x,v)=>assert.equal(q(x),v);
q("form=(title,fields,callback,remove)=>{globalThis.submit=callback;globalThis.fields=fields}");
q("editCat('c2');submit({name:'Makanan & kopi',type:'expense',icon:'Coffee',color:'#D46B81'})");equals("state.cats.find(c=>c.id==='c2').icon",'Coffee');equals("state.cats.find(c=>c.id==='c2').color",'#D46B81');
q("editTaskCat('tc2');submit({name:'Study',icon:'BookOpen',color:'#9A73BB'})");equals("state.tasks.find(t=>t.id==='t2').category",'Study');
q("chooseTheme('sakura')");equals("state.prefs.theme",'sakura');equals("state.prefs.accent",'#BA426E');
// Debt with initial cash flow and installments.
q("editDebt();submit({type:'debt',person:'Dewi',amount:'200000',borrow:TODAY,due:shift(TODAY,7),wallet:'w1',cash:'yes'});globalThis.newDebt=state.debts.at(-1);");
equals("wallet('w1').balance",5400000);equals("newDebt.remain",200000);
q("payDebt(newDebt.id);submit({wallet:'w1',amount:'50000',date:TODAY,note:'Cicilan'})");equals("newDebt.remain",150000);equals("wallet('w1').balance",5350000);assert.throws(()=>q("submit({wallet:'w1',amount:'150001',date:TODAY})"));
q("editDebt();submit({type:'receivable',person:'Dito',amount:'100000',borrow:TODAY,due:shift(TODAY,5),wallet:'w2',cash:'yes'});globalThis.newRecv=state.debts.at(-1)");equals("wallet('w2').balance",750000);
q("payDebt(newRecv.id);submit({wallet:'w2',amount:'100000',date:TODAY,note:''})");equals("wallet('w2').balance",850000);equals("newRecv.remain",0);
// Savings across wallets and use as optional expense.
q("editSaving();submit({title:'Laptop',target:'500000',date:'',icon:'Laptop',color:'#5387BB'});globalThis.newSaving=state.savings.at(-1)");
q("savingMove(newSaving.id,'deposit');submit({wallet:'w1',amount:'100000',date:TODAY,note:'A'})");
q("savingMove(newSaving.id,'deposit');submit({wallet:'w2',amount:'50000',date:TODAY,note:'B'})");
equals("saved(newSaving)",150000);equals("wallet('w1').balance",5350000);equals("wallet('w2').balance",850000);
q("savingMove(newSaving.id,'withdraw');submit({wallet:'w1',amount:'20000',date:TODAY,note:'Lepas',use:'release'})");equals("saved(newSaving)",130000);equals("wallet('w1').balance",5350000);
q("savingMove(newSaving.id,'withdraw');submit({wallet:'w2',amount:'30000',date:TODAY,note:'Beli charger',use:'expense',cat:'c2'})");equals("saved(newSaving)",100000);equals("wallet('w2').balance",820000);equals("state.tx.at(-1).kind",'saving_withdraw');assert.throws(()=>q("submit({wallet:'w2',amount:'99999',date:TODAY,note:'invalid',use:'expense'})"));
// Investment principal, cash conversion, and manual valuations.
q("editInvest();submit({title:'Emas',type:'Emas',capital:'100000',value:'105000',date:TODAY,wallet:'',icon:'Gem',color:'#C69246'});globalThis.newInvest=state.invests.at(-1)");
q("investMove(newInvest.id,'capital');submit({amount:'50000',date:TODAY,wallet:'w1'})");equals("newInvest.capital",150000);equals("newInvest.value",155000);equals("wallet('w1').balance",5300000);equals("state.tx.at(-1).type",'investment');
q("investMove(newInvest.id,'value');submit({amount:'165000',date:TODAY})");equals("newInvest.value-newInvest.capital",15000);equals("(newInvest.value-newInvest.capital)/newInvest.capital*100",10);equals("wallet('w1').balance",5300000);
// Subtask, duration from time range, undated time queue and calendar day move.
q("editTask();submit({title:'Audit',desc:'Detail',date:TODAY,category:'Study',priority:'Tinggi',start:'09:00',end:'11:30',est:'1',sub:'First\\nSecond'.replace(/\\\\n/g,'\\n'),done:'false'});globalThis.nt=state.tasks.at(-1)");
equals("nt.end",'11:30');equals("nt.est",150);q("toggleSubtask(nt.id,nt.sub[0].id)");equals("nt.sub[0].done",true);
q("placeTask(nt,shift(TODAY,1),600,90)");equals("nt.start",'10:00');equals("nt.end",'11:30');equals("nt.date===shift(TODAY,1)",true);
q("go('planner');setPlanner('Kalender');setCalendarMode('Harian')");assert.match(get('#main').innerHTML,/data-cal-day/);assert.match(get('#main').innerHTML,/23:00/);assert.match(get('#main').innerHTML,/resize-handle/);q("setCalendarMode('Mingguan')");assert.equal((get('#main').innerHTML.match(/data-cal-day=/g)||[]).length,7);q("setCalendarMode('Bulanan')");assert.equal((get('#main').innerHTML.match(/month-cell /g)||[]).length,42);
// Habit numeric target and streak with consecutive completed days.
q("editHabit();submit({title:'Baca',frequency:'Harian',target:'20',unit:'halaman',icon:'BookOpen',color:'#9A73BB'});globalThis.nh=state.habits.at(-1)");q("setHabitValue(nh,TODAY,19)");equals("nh.logs.includes(TODAY)",false);equals("nh.createdOn===TODAY",true);
equals("dailyHabits(shift(TODAY,-1)).includes(nh)",false);
assert.throws(()=>q("setHabitValue(nh,shift(TODAY,-1),20)"),/tidak terjadwal/);
// Simulate the second day for the consecutive streak test.
q("nh.createdOn=shift(TODAY,-1);setHabitValue(nh,shift(TODAY,-1),20);setHabitValue(nh,TODAY,20)");equals("streak(nh)",2);assert.throws(()=>q("setHabitValue(nh,shift(TODAY,1),20)"));
q("save()");assert.equal(JSON.parse(store['nadi.mobile.v1']).prefs.theme,'sakura');
// Report validation and actual generated bytes: dates, filters, types, and multiple pages.
q("globalThis.rd=reportData({start:shift(TODAY,-1),end:TODAY,wallet:'',type:''});globalThis.wd=reportData({start:shift(TODAY,-1),end:TODAY,wallet:'w2',type:'saving'})");equals("rd.savings.length",4);equals("rd.invests.find(x=>x.title==='Emas').last.value",165000);equals("wd.savings.length",2);assert.throws(()=>q("reportData({start:shift(TODAY,1),end:TODAY})"));
let bytes=q("pdfBytes(rd)");assert.equal(Buffer.from(bytes).subarray(0,8).toString(),'%PDF-1.4');if(process.env.NADI_PDF_PATH)fs.writeFileSync(process.env.NADI_PDF_PATH,Buffer.from(bytes));
console.log('PASS: 9 requested feature areas, report data/bytes, and integration checks. This is a model-level smoke test, not a browser gesture or Android device test.');
