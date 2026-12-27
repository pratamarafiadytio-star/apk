// Refresh the active view from the in-memory model. Never reload the WebView
// or replace an unsaved form with an older snapshot.
function installPullRefresh(){
 const screen=$('#deviceScreen'),app=$('#app'),hint=$('#pullStatus');
 let origin=null,ready=false,busy=false;
 const top=()=>screen.scrollTop<=0&&window.scrollY<=0;
 const allowed=()=>!busy&&!appLocked&&!guideMode&&!activePicker&&!$('#modal').firstElementChild&&
  !document.hidden&&!document.activeElement?.matches('input,textarea,select')&&top();
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(([entry])=>{
  screen.style.setProperty('--top-height',Math.ceil(entry.target.getBoundingClientRect().height)+'px');
 }).observe($('#topHeader'));
 function cancel(){
  origin=null;ready=false;
  if(!busy)hint.textContent='';
 }
 screen.addEventListener('touchstart',e=>{
  cancel();
  if(e.touches.length!==1||!allowed()||e.target.closest('input,textarea,select,.tabs,.v5-tabs,#calendarScroller,.drag-handle,[contenteditable]'))return;
  origin=e.touches[0];
 },{passive:true});
 screen.addEventListener('touchmove',e=>{
  if(!origin)return;
  if(e.touches.length!==1||!top())return cancel();
  const touch=e.touches[0],dy=touch.clientY-origin.clientY;
  if(dy<0||Math.abs(touch.clientX-origin.clientX)>Math.max(12,dy))return cancel();
  ready=dy>=82;
  hint.textContent=dy<16?'':ready?pickerText('Lepas untuk menyegarkan','Release to refresh'):pickerText('Tarik untuk menyegarkan','Pull to refresh');
 },{passive:true});
 screen.addEventListener('touchcancel',cancel);
 screen.addEventListener('touchend',()=>{
  if(!ready||!allowed())return cancel();
  cancel();
  busy=true;
  hint.textContent=pickerText('Memperbarui…','Refreshing…');
  app.classList.add('refreshing');
  app.setAttribute('aria-busy','true');
  const route=page;
  const controls=[...app.querySelectorAll('#reportFilter input,#reportFilter select')].map(el=>[el.name,el.value]);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   try{
    if(page!==route||appLocked||guideMode||activePicker||$('#modal').firstElementChild)return;
    checkDayRollover();updateClock();render();
    for(const [key,value] of controls){
     const el=$('#reportFilter')?.elements.namedItem(key);
     if(el)el.value=value;
    }
    reminderTickV5();
   }finally{
    setTimeout(()=>{
     app.classList.remove('refreshing');
     app.removeAttribute('aria-busy');
     busy=false;cancel();
    },240);
   }
  }));
 });
}
if(typeof window.requestAnimationFrame==='function')installPullRefresh();
