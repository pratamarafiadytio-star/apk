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
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&state.journalMeta?.pin)lockApp();
 else checkDayRollover();
});
if(typeof setInterval==='function'){setInterval(()=>{checkDayRollover();reminderTickV5()},30000);setTimeout(reminderTickV5,1200)}

if(window.NadiNativeBridge?.postMessage){try{window.NadiNativeBridge.postMessage(JSON.stringify({action:'ready'}))}catch{}}
