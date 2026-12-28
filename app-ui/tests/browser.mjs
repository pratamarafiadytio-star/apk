// Optional local browser checks. Use a fresh browser profile and only the offline preview.
import puppeteer from 'puppeteer-core';
import {existsSync} from 'node:fs';
import assert from 'node:assert/strict';
const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe',
 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/google-chrome','/usr/bin/chromium',
 '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p=>p&&existsSync(p));
assert(executablePath,'Set CHROME_PATH to a Chromium browser');
const browser=await puppeteer.launch({headless:true,executablePath,args:['--disable-background-networking','--disable-sync','--disable-extensions']});
try{
 const tab=await browser.newPage(),errors=[];
 tab.on('pageerror',error=>errors.push(error.stack||error.message));
 tab.on('dialog',dialog=>dialog.dismiss());
 await tab.setOfflineMode(true);
 await tab.setViewport({width:360,height:800,isMobile:true,hasTouch:true});
 await tab.goto(new URL('../../preview/index.html',import.meta.url).href);
 await tab.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}'});
 await tab.evaluate(()=>{
  state.prefs.onboarded=true;
  guideMode='success';
  completeGuide();
  go('home');
 });
 const results=await tab.evaluate(async()=>{
  const issues=[],seen=new Set(),forms=new Set(),pickers=new Set();
  const panels={
   home:[],more:[],settings:[],habit:[],
   finance:['setFinance','Ringkasan','Dompet','Kategori','Anggaran','Transaksi','Tabungan','Hutang','Investasi','Laporan'],
   planner:['setPlanner','List','Kanban','Kalender','Ringkasan'],
   reading:['setReadView','Ringkasan','Koleksi','Penulis','Riwayat'],
   journal:['setJournalView','Hari ini','Ringkasan','Arsip'],
   goals:['setGoalView','Target','Riwayat'],
   ramadan:['setRamTab','Harian','Qadha','10 Malam','Tilawah','Sedekah & Zakat','Rekap']
  };
  const openAction=/^(edit|add|open(?!Onboarding)|book|askDeleteWallet|saving|debt|payDebt|walletDetails|invest|journalPinSettings|goalDetail|updateGoal|manageTriggers|reportsMenu|personalReportForm|startTransfer|scheduleTask)/;
  const visible=el=>el.getClientRects().length&&!el.closest('[hidden],[inert]');
  const buttons=root=>[...root.querySelectorAll('button:enabled')].filter(visible);
  const handler=button=>button.getAttribute('onclick')||'';
  function check(root,context){
   for(const button of buttons(root)){
    if(!button.onclick&&!button.onpointerdown&&button.type!=='submit'&&!button.matches('.pin-pad [data-key]'))issues.push(context+' missing handler '+button.outerHTML.slice(0,120));
    const name=handler(button).match(/^([\w$]+)\(/)?.[1];
    if(name&&typeof window[name]!=='function')issues.push(context+' missing '+name);
    // Scrolling a button into view should leave its center free of fixed headers and footers.
    button.scrollIntoView({block:'center',inline:'center',behavior:'instant'});
    const rect=button.getBoundingClientRect();
    const hit=document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2);
    if(!button.contains(hit))issues.push(context+' blocked '+(name||button.textContent.trim()||button.className)+' by '+(hit?.className||hit?.tagName));
   }
   if(root.scrollWidth>root.clientWidth+2)issues.push(context+' overflow '+root.scrollWidth+'/'+root.clientWidth);
  }
  function checkPickers(root,context){
   for(const button of buttons(root).filter(b=>b.matches('.picker-trigger'))){
    const key=context+' '+button.getAttribute('aria-label');
    if(pickers.has(key))continue;
    pickers.add(key);
    button.click();
    if(!activePicker||!$('#pickerBody')?.childElementCount)issues.push(key+' did not open');
    $('#pickerLayer [data-cancel]')?.click();
    if(activePicker||root.inert)issues.push(key+' did not close');
   }
  }
  let views=0;
  for(const [module,[setter,...tabs]] of Object.entries(panels)){
   go(module);
   for(const name of tabs.length?tabs:['']){
    const context=module+' '+name;
    if(setter){
     const target=buttons($('#main')).find(b=>handler(b).startsWith(setter+'(')&&handler(b).includes(name));
     if(target)target.click();
     else if(name==='Kategori')setFinance(name);
     else{issues.push('Missing tab '+context);continue}
    }
    await Promise.resolve();
    views++;
    check($('#main'),context);
    checkPickers($('#main'),context);
    const actions=buttons($('#main')).map(handler);
    for(const code of actions){
     if(!openAction.test(code)||seen.has(code))continue;
     const target=buttons($('#main')).find(b=>handler(b)===code);
     if(!target)continue;
     seen.add(code);
     target.click();
     await Promise.resolve();
     if(code.startsWith('askDeleteWallet(')){
      if(!$('#pickerApply.confirm-delete'))issues.push(code+' missing confirmation');
      nadiBack();
      continue;
     }
     if(code.startsWith('openTaskStat(')&&!code.includes('late')){
      if(page!=='planner'||selectedDate!==TODAY)issues.push(code+' failed navigation');
      go(module);
      continue;
     }
     if(code.startsWith('openGoalYearV5(')){
      if(goalView!=='Target')issues.push(code+' failed navigation');
      setGoalView(name);
      continue;
     }
     const modal=$('#modal .sheet');
     if(!modal){issues.push(code+' did not open a sheet');continue}
     check(modal,code);
     checkPickers(modal,code);
     if($('#entry')){
      forms.add(code.split('(')[0]);
      if(!$('#entry button[type=submit]'))issues.push(code+' missing submit');
     }
     if($('#deleteEntry')){
      $('#deleteEntry').click();
      if(!$('#pickerApply'))issues.push(code+' missing delete confirmation');
      nadiBack();
      if(!$('#entry'))issues.push(code+' lost form on cancel');
     }
     modal.querySelector('.heading button')?.click();
     if($('#modal').firstElementChild){issues.push(code+' failed close');closeModal()}
    }
   }
  }
  return {views,actions:seen.size,forms:forms.size,pickers:pickers.size,issues:[...new Set(issues)]};
 });
 console.log(results);
 assert.equal(results.views,32);
 assert(results.actions>80&&results.forms>=30&&results.pickers>150);
 assert.deepEqual(errors,[]);
 assert.deepEqual(results.issues,[]);
 await tab.setViewport({width:320,height:568,isMobile:true,hasTouch:true});
 await tab.evaluate(async()=>{
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  function click(selector){
   const node=$(selector);
   check(node?.getClientRects().length&&!node.disabled&&!node.closest('[inert]'),'Cannot click '+selector);
   node.click();
  }
  function set(name,value){
   const input=$('#entry').elements.namedItem(name);
   input.value=value;
   input.dispatchEvent(new Event('input',{bubbles:true}));
   input.dispatchEvent(new Event('change',{bubbles:true}));
  }
  function pick(name,value){
   const input=$('#entry').elements.namedItem(name);
   input.pickerButton.click();
   const index=[...input.options].findIndex(o=>o.value===value);
   click('[data-option="'+index+'"]');
   check(input.value===value&&!activePicker,name+' not selected');
  }
  async function submit(){
   const title=$('#modal h2').textContent;
   click('#saveEntry');
   await new Promise(resolve=>setTimeout(resolve,0));
   check(!$('#entry'),title+' failed '+$('#formError')?.textContent);
  }
  function action(fn,root='#main'){
   click(root+' button[onclick^="'+fn+'("]');
  }
  for(const dest of ['planner','finance','more','home']){
   click('#nav button[onclick*="'+dest+'"]');
   check(page===dest,'Wrong destination '+dest);
  }
  click('#nav .add');
  action('editTask','#modal');
  click('#saveEntry');
  check($('#formError').textContent,'Missing required field error');
  set('title','QA task');set('sub','QA subtask');set('start','10:15');set('end','11:00');
  await submit();
  const task=state.tasks.find(t=>t.title==='QA task');
  check(task?.sub.length===1,'Task not saved');
  go('planner');setPlanner('List');
  click('button[onclick^="toggleTask("][onclick*="'+task.id+'"]');
  check(task.done,'Task not complete');
  setPlanner('Kalender');
  for(const mode of ['Bulanan','Mingguan','Harian']){
   click('button[onclick^="setCalendarMode("][onclick*="'+mode+'"]');
   check(calendarMode===mode,'Calendar mode '+mode);
  }
  go('habit');action('editHabit');await Promise.resolve();
  set('title','QA habit');pick('frequency','Hari tertentu');
  check(!$('#weekdays').hidden,'Missing weekdays');
  pick('frequency','Harian');await submit();
  const habit=state.habits.find(h=>h.title==='QA habit');
  click('button[onclick^="toggleHabit("][onclick*="'+habit.id+'"]');
  check(habitValue(habit,TODAY)===1,'Habit count');
  go('goals');setGoalView('Target');action('editGoal');
  set('title','QA goal');set('target','250');await submit();
  check(state.goals.some(g=>g.title==='QA goal'&&g.target===250),'Goal not saved');
  go('journal');setJournalView('Hari ini');
  const note=$('#main textarea');
  note.value='QA journal';note.dispatchEvent(new Event('input',{bubbles:true}));
  action('setMood');
  check(entry().text==='QA journal','Journal autosave');
  go('ramadan');setRamTab('Harian');
  const before=rlog().checks.length;
  action('togglePrayer');
  check(Math.abs(before-rlog().checks.length)===1,'Prayer checkbox');
  action('togglePrayer');
  go('settings');action('openReminders');action('editReminderV5','#modal');await Promise.resolve();
  set('title','QA reminder');pick('frequency','once');check(!$('#reminderDate').hidden,'Reminder date');
  await Promise.resolve();
  click('#reminderDate .picker-trigger');
  const tomorrow=shift(TODAY,1);
  if(!document.querySelector('[data-value="'+tomorrow+'"]'))click('[data-move="1"]');
  click('[data-value="'+tomorrow+'"]');click('#pickerApply');
  check($('#entry').elements.date.value===tomorrow,'Reminder date not applied');
  pick('frequency','daily');pick('active','no');await submit();
  check(state.reminders.at(-1).active===false&&!state.reminders.at(-1).date,'Reminder not saved');
  go('finance');setFinance('Transaksi');action('addTx');await Promise.resolve();
  const balance=wallet('w1').balance;
  set('amount','12000');pick('cat','c2');await submit();
  check(wallet('w1').balance===balance-12000,'Expense balance');
  const tx=state.tx.at(-1);
  click('button[onclick^="editTx("][onclick*="'+tx.id+'"]');
  set('amount','10000');await submit();
  check(wallet('w1').balance===balance-10000,'Edited balance');
  click('button[onclick^="askDeleteTx("][onclick*="'+tx.id+'"]');
  click('.picker-actions [data-cancel]');
  check(wallet('w1').balance===balance-10000,'Cancel changed balance');
  click('button[onclick^="askDeleteTx("][onclick*="'+tx.id+'"]');
  click('#pickerApply');
  check(wallet('w1').balance===balance,'Deletion did not restore balance');
  go('reading');setReadView('Koleksi');action('editBook');await Promise.resolve();
  set('title','QA book');set('pages','374');pick('status','Sedang baca');set('current','120');
  click('.pick-select-multiple');click('[data-option="0"]');
  const search=$('.option-query');search.value='fant';search.dispatchEvent(new Event('input'));
  click('[data-option="2"]');click('#pickerApply');
  click('.pick-select-multiple');click('[data-option="2"]');nadiBack();
  set('customGenres','Fabel, fantasi');await submit();
  const book=state.books.find(b=>b.title==='QA book');
  check(book.genres.join(',')==='Fiksi,Fantasi,Fabel','Genre search/apply/cancel');
  click('button[onclick^="editBook("][onclick*="'+book.id+'"]');await Promise.resolve();
  for(const [name,value] of [['start','2025-08-07'],['finish','2025-08-08']]){
   $('#entry').elements.namedItem(name).pickerButton.click();
   click('[data-months]');
   const year=$('.picker-nav input');year.value='2025';year.dispatchEvent(new Event('input',{bubbles:true}));
   click('[data-value="2025-08"]');click('[data-value="'+value+'"]');click('#pickerApply');
  }
  check(!$('#bookDateNotice').hidden,'Missing date notice');
  await submit();
  check(book.current===374&&book.finish==='2025-08-08'&&book.progressHistory.every(x=>x.date<=book.finish),'Historical finish');
 });
 await tab.reload();
 assert.deepEqual(await tab.evaluate(()=>{
  const book=state.books.find(b=>b.title==='QA book');
  return [book.finish,book.current,book.genres,entry().text,state.tasks.find(t=>t.title==='QA task')?.done];
 }),['2025-08-08',374,['Fiksi','Fantasi','Fabel'],'QA journal',true]);
 assert.deepEqual(errors,[]);
 console.log('PASS browser navigation, changes, cancellation, deletion, date correction and reload');
 const context=await browser.createBrowserContext();
 const fresh=await context.newPage();
 fresh.on('pageerror',error=>errors.push(error.stack||error.message));
 await fresh.setOfflineMode(true);
 await fresh.setViewport({width:320,height:568,isMobile:true,hasTouch:true});
 await fresh.goto(tab.url());
 await fresh.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}'});
 async function tap(selector){
  const button=await fresh.waitForSelector(selector,{visible:true,timeout:4000});
  await button.evaluate(el=>el.scrollIntoView({block:'center',inline:'center',behavior:'instant'}));
  await fresh.locator(selector).setTimeout(4000).click();
 }
 await tap('.intro-languages [lang=en]');
 await tap('#tourNext');
 await tap('.intro-header .guide-back');
 for(let i=0;i<3;i++)await tap('#tourNext');
 await fresh.type('#introName','QA');
 await tap('#tourNext');
 await tap('button[onclick="endGuide()"]');
 await tap('button[onclick="completeGuide()"]');
 assert.deepEqual(await fresh.evaluate(()=>[page,guideMode,state.prefs.language,state.books.length,state.wallets.length]),['home','','en',0,0]);
 await fresh.evaluate(()=>{state.prefs.mode='dark';render()});
 await tap('#nav .add');
 await tap('#modal button[onclick^="editBook("]');
 await tap('.pick-select-multiple');
 await tap('[data-option="0"]');
 await tap('#pickerApply');
 await tap('#modal .heading button');
 await tap('#nav button[onclick*="more"]');
 await tap('#main button[onclick*="settings"]');
 assert.equal(await fresh.evaluate(()=>page),'settings');
 await tap('button[onclick="journalPinSettings()"]');
 const typePin=async digits=>{
  for(const digit of digits)await tap('[data-key="'+digit+'"]');
  await tap('.pin-pad ~ button[type=submit],#saveEntry');
 };
 await typePin('0⌫612345');
 await typePin('612345');
 await fresh.waitForSelector('#entry',{hidden:true,timeout:4000});
 await fresh.reload();
 assert.equal(await fresh.evaluate(()=>appLocked),true);
 await typePin('612345');
 await fresh.waitForSelector('#unlockApp',{hidden:true,timeout:4000});
 assert.equal(await fresh.evaluate(()=>appLocked),false);
 assert.deepEqual(errors,[]);
 console.log('PASS narrow screen, first run, English, dark mode, quick add, PIN keypad and unlock');
}finally{
 await browser.close();
}
