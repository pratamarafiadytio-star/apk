// Only expose the summary needed for Flutter. Keep all edits in the local model.
const nadiNewDevice = v6StorageStatus()==='empty';
let nadiAttached=false;
function nadiAppearance(){
 const c=appearanceColors();
 return {language:state.prefs.language,accent:c.accent,ink:c.ink,surface:c.surface,bg:c.bg,dark:c.dark,pt:state.prefs.textPt||12};
}
function nadiSummary(){
 if(appLocked)return {...nadiAppearance(),ready:false};
 const tasks=tasksFor(TODAY),habits=dailyHabits(TODAY);
 return {name:state.prefs.name,language:state.prefs.language,ready:!!state.prefs.onboarded,
  ...nadiAppearance(),demo:state.demo,
  date:new Date().toLocaleDateString(state.prefs.language==='en'?'en-US':'id-ID',{weekday:'long',day:'numeric',month:'long'}),
  done:tasks.filter(t=>t.done).length+completedHabits(TODAY),total:tasks.length+habits.length,
  tasks:tasks.slice(0,5).map(t=>({id:String(t.id),title:t.title,done:!!t.done})),
  balance:money(totalCash()-totalLocked()),due:dueSoon().length};
}
function notifyFlutter(){
 if(nadiAttached)v6Request('screen',{page,appearance:nadiAppearance(),ready:!appLocked&&!!state.prefs.onboarded,guide:!!guideMode,modal:!!activePicker||!!$('#modal')?.firstElementChild});
}
function nadiAttach(){nadiAttached=true;notifyFlutter();syncBiometric()}
const nadiRender=render;
render=function(){
 if(appLocked){notifyFlutter();return}
 nadiRender();
 notifyFlutter();
 if(pendingReminderTap)nadiReminderTap();
};
function nadiOpen(target){
 if(appLocked||guideMode||activePicker)return;
 document.activeElement?.blur?.();
 if(target==='add'){closeModal();quickAdd()}
 else if(target==='task'){go('planner');editTask()}
 else if(target==='reminders'){go('more');openReminders()}
 else if(target===page){closeModal();scrollAppTop()}
 else if(['home','planner','finance','more','settings','journal','reading','goals','habit','ramadan'].includes(target))go(target);
}
function nadiBack(){
 if(appLocked)return;
 if(activePicker)closePicker();
 else if(guideMode)guideBack();
 else if($('#modal')?.firstElementChild)closeModal();
 else if(page!=='home')go('home');
}
if(typeof MutationObserver!=='undefined')new MutationObserver(notifyFlutter).observe($('#modal'),{childList:true});
