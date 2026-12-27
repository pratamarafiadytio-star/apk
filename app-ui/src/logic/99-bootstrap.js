if(window.NadiPdfBridge||window.Capacitor?.isNativePlatform?.())document.body.classList.toggle('native-mode',true);
document.addEventListener('keydown',e=>{if(!appLocked&&e.key==='Escape'){if(activePicker)closePicker();else closeModal()}});matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>{if(state.prefs.mode==='system')setTheme()});
if(state.journalMeta?.pin)lockApp(true);
else{render();initGuide()}
function checkDayRollover(){
 const next=dateISO();
 if(document.hidden||next===TODAY)return;
 if(habitDate===TODAY)habitDate=next;
 if(selectedDate===TODAY)selectedDate=next;
 if(journalDate===TODAY&&!$('#modal')?.firstElementChild&&page!=='journal')journalDate=next;
 TODAY=next;YEAR=+next.slice(0,4);
 if(!appLocked&&!activePicker&&!$('#modal')?.firstElementChild&&page!=='journal')render();
}
// Never persist the grace period. A new WebView always starts locked.
let hiddenSince=null,minuteTimer;
function backgroundNadi(now=Date.now()){
 document.body.classList.add('pin-away');
 if(!appLocked&&state.journalMeta?.pin)hiddenSince??=now;
}
function resumeNadi(now=Date.now()){
 if(hiddenSince!==null){
  const elapsed=now-hiddenSince;
  if(elapsed<0||elapsed>=180000)lockApp();
  hiddenSince=null;
 }
 if(!document.hidden)document.body.classList.remove('pin-away');
 updateClock();
}
function localClock(){return new Date().toTimeString().slice(0,5)}
function updateClock(){for(const id of ['#homeClock','#deviceTime']){const el=$(id);if(el)el.textContent=localClock()}}
function scheduleMinute(){
 updateClock();
 clearTimeout(minuteTimer);
 if(document.hidden&&v6Native())return;
 minuteTimer=setTimeout(()=>{
  scheduleMinute();
  checkDayRollover();
  reminderTickV5();
 },60000-Date.now()%60000);
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)backgroundNadi();
 else{
  resumeNadi();
  checkDayRollover();
  reminderTickV5();
 }
 scheduleMinute();
});
if(typeof setInterval==='function'){scheduleMinute();setTimeout(reminderTickV5,1200)}

if(window.NadiNativeBridge?.postMessage){try{window.NadiNativeBridge.postMessage(JSON.stringify({action:'ready'}))}catch{}}
