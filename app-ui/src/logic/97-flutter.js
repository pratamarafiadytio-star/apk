// Only expose the summary needed for Flutter. Keep all edits in the local model.
const nadiNewDevice = v6StorageStatus()==='empty';
let nadiAttached=false;
function nadiSummary(){
 const tasks=tasksFor(TODAY),habits=dailyHabits(TODAY);
 return {name:state.prefs.name,language:state.prefs.language,ready:!!state.prefs.onboarded,
  accent:state.prefs.accent,dark:document.body.classList.contains('dark'),demo:state.demo,
  date:new Date().toLocaleDateString(state.prefs.language==='en'?'en-US':'id-ID',{weekday:'long',day:'numeric',month:'long'}),
  done:tasks.filter(t=>t.done).length+completedHabits(TODAY),total:tasks.length+habits.length,
  tasks:tasks.slice(0,5).map(t=>({id:String(t.id),title:t.title,done:!!t.done,time:t.start||''})),
  balance:money(totalCash()-totalLocked()),due:dueSoon().length};
}
function nadiAttach(){
 nadiAttached=true;
 v6Request('screen',{page,summary:nadiSummary()});
}
const nadiRender=render;
render=function(){
 nadiRender();
 if(nadiAttached)v6Request('screen',{page,summary:page==='home'?nadiSummary():null});
};
function nadiComplete(name,language){
 name=name.trim();
 if(!name||!['id','en'].includes(language))return false;
 state.prefs.language=language;
 obReplay=!!state.prefs.onboarded;
 obChoice=!obReplay&&nadiNewDevice&&state.demo?'blank':'keep';
 obName=name;obTheme=state.prefs.theme;
 finishOnboarding();
 if(obReplay)go('home');
 return true;
}
const nadiIntro=openOnboarding;
openOnboarding=function(replay=false){
 if(!v6Native())return nadiIntro(replay);
 if(replay)v6Request('tour',{summary:nadiSummary()});
};
function nadiOpen(target){
 if(target==='add'){go('planner');quickAdd()}
 else if(target==='task'){go('planner');editTask()}
 else if(target==='reminders'){go('more');openReminders()}
 else go(target);
}
function nadiBack(){
 if($('#modal')?.firstElementChild)closeModal();else go('home');
}

