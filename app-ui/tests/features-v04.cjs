const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../../preview/index.html'),'utf8');
const script=html.split('<script>')[1].split('</script>')[0];
let store={},storageFail=false;
function session(){
 let nodes={};const style=()=>({values:{},setProperty(k,v){this.values[k]=v}});
 function classes(){let s=new Set();return{toggle(k,v){if(v===undefined)v=!s.has(k);if(v)s.add(k);else s.delete(k);return v},add:k=>s.add(k),remove:k=>s.delete(k),contains:k=>s.has(k)}}
 function get(selector){return nodes[selector]||(nodes[selector]={innerHTML:'',value:'',textContent:'',style:style(),classList:classes(),focus(){},setAttribute(k,v){this[k]=v},removeAttribute(){},addEventListener(){},scrollIntoView(){},querySelector(){return null},querySelectorAll(){return []}})}
 const ctx={console,document:{querySelector:get,querySelectorAll(){return []},body:{style:style(),classList:classes()},documentElement:{style:style()},addEventListener(){},removeEventListener(){}},localStorage:{getItem:k=>store[k]||null,setItem(k,v){if(storageFail)throw Error('storage denied');store[k]=v},removeItem:k=>delete store[k]},navigator:{},location:{protocol:'file:'},matchMedia:()=>({matches:false,addEventListener(){}}),scrollTo(){},setTimeout:()=>1,clearTimeout(){},window:{},confirm:()=>true,FormData:class{constructor(entry){return Object.entries(entry.values||{})}}};
 vm.createContext(ctx);vm.runInContext(script,ctx);const q=s=>vm.runInContext(s,ctx),eq=(s,v)=>assert.equal(q(s),v);
 async function submit(values,amounts=[]){let e=get('#entry');e.values=values;e.querySelector=()=>null;e.querySelectorAll=()=>amounts.map(c=>({name:c.name,value:c.value,required:true,dataset:{min:c.min??'0'}}));await e.onsubmit({preventDefault(){}})}
 return {q,eq,get,submit,ctx};
}
(async()=>{
 assert.equal((html.match(/@font-face\{/g)||[]).length,10);
 for(const id of ['deviceShell','deviceScreen','studioControls','previewMock','previewFull','homeIndicator','deviceStatus'])assert.match(html,new RegExp('id="'+id+'"'));
 let a=session();
 a.q("obGoto(2);obName='Rafi Lokal';obChoice='blank';finishOnboarding(false)");
 for(const k of ['wallets','tx','tasks','habits','savings','debts','invests'])a.eq('state.'+k+'.length',0);
 a.eq('state.demo',false);
 a.q('openAppearance()');assert.match(a.get('#main').innerHTML,/Jenis font/);assert.match(a.get('#main').innerHTML,/Warna sendiri/);assert.match(a.get('#main').innerHTML,/DM Sans/);
 for (const font of ['poppins','nunito','manrope','dm-sans','system','inter']){a.q(`chooseFont('${font}')`);a.eq('state.prefs.font',font);assert.equal(a.ctx.document.documentElement.style.values['--font-family'],a.q('fontCatalog.find(f=>f.id===state.prefs.font).family'))}
 a.q("chooseFont('nunito');chooseFontSize('large');setAccent('#e9d7fc',false);setCustomColor('customBg','#e4e0f5');setCustomColor('customSurface','#ffffff');render()");
 let prefs=JSON.parse(store['nadi.mobile.v1']).prefs;
 assert.equal(prefs.font,'nunito');assert.equal(prefs.fontSize,'large');assert.equal(prefs.accent,'#e9d7fc');assert.equal(prefs.customBg,'#e4e0f5');assert.equal(prefs.customSurface,'#ffffff');
 a.eq("appearanceColors().bg",'#e4e0f5');a.eq("appearanceColors().surface",'#ffffff');assert(a.q('contrast(appearanceColors().accent,appearanceColors().surface)>=4.5'));
 assert.equal(a.ctx.document.documentElement.style.values['--font-scale'],'1.12');assert.equal(a.get('#studioFont').textContent,'Nunito');assert.match(a.get('#studioTheme').textContent,/Kustom/);
 a.q("switchPreview('full')");assert(a.ctx.document.body.classList.contains('preview-full'));a.q("switchPreview('mock')");assert(!a.ctx.document.body.classList.contains('preview-full'));
 a.q("go('finance');setFinance('Dompet');editWallet()");assert.equal(a.get('#deviceScreen').style.overflowY,'hidden');
 await a.submit({name:'Dompet internal',type:'Bank',balance:'12.000',icon:'Landmark',color:'#5387bb'},[{name:'balance',value:'12.000'}]);
 a.eq("state.wallets[0].balance",12000);assert.equal(a.get('#deviceScreen').style.overflowY,'');
 a.q("globalThis.testW=state.wallets[0].id;addTx(testW)");
 await a.submit({type:'income',wallet:a.q('testW'),amount:'88.000',date:a.q('TODAY'),cat:'c1',note:'Input nyata'},[{name:'amount',value:'88.000',min:'1'}]);
 a.eq('state.wallets[0].balance',100000);assert.match(a.get('#toast').innerHTML,/Berhasil disimpan/);
 a.q("go('planner');editTask()");
 await a.submit({title:'Belajar Excel',desc:'Latihan pivot',date:a.q('TODAY'),category:'Belajar',priority:'Tinggi',start:'09:00',end:'11:30',est:'150',sub:'Buka file\nLatihan',status:'todo'});
 a.eq('state.tasks[0].est',150);a.eq('state.tasks[0].sub.length',2);
 // Fresh JS context = reopening the application against the same storage origin.
 let b=session();b.eq("state.prefs.name",'Rafi Lokal');b.eq("state.prefs.font",'nunito');b.eq("state.prefs.customBg",'#e4e0f5');b.eq('state.wallets[0].balance',100000);b.eq("state.tasks[0].title",'Belajar Excel');assert.equal(b.get('#onboarding').classList.contains('open'),false);
 b.q("chooseTheme('lilac-pink')");b.eq('state.prefs.customBg',null);b.eq('state.prefs.customSurface',null);b.eq('state.prefs.font','nunito');
 b.q("state.prefs.mode='dark';redraw();setAccent('#000000',false)");assert(b.q('appearanceColors().dark'));assert(b.q('contrast(appearanceColors().accent,appearanceColors().surface)>=4.5'));b.q("setCustomColor('customBg','#102020');setCustomColor('customSurface','#162a28')");b.eq("appearanceColors().surface",'#162a28');
 storageFail=true;b.q("chooseFont('poppins')");assert.equal(b.get('#studioStorage').textContent,'Sesi sementara · ekspor cadangan');assert.match(b.get('#toast').innerHTML,/Penyimpanan penuh/);
 console.log('PASS v0.4: offline font assets, real font/size/color preferences, contrast, theme reset, active phone mock controls, blank onboarding, real wallet/task form submission, local persistence across reload, storage error. UI geometry and touch require browser/device testing.');
})().catch(e=>{console.error(e);process.exit(1)});
