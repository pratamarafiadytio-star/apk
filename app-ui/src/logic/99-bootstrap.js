if(window.NadiPdfBridge||window.Capacitor?.isNativePlatform?.())document.body.classList.toggle('native-mode',true);
document.addEventListener('keydown',e=>{if(!appLocked&&e.key==='Escape')closeModal()});matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>{if(state.prefs.mode==='system')setTheme()});
if(state.journalMeta?.pin)lockApp(true);
else{render();initGuide()}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state.journalMeta?.pin)lockApp()});
if(typeof setInterval==='function'){setInterval(reminderTickV5,30000);setTimeout(reminderTickV5,1200)}

if(window.NadiNativeBridge?.postMessage){try{window.NadiNativeBridge.postMessage(JSON.stringify({action:'ready'}))}catch{}}
