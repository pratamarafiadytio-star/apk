let appLocked=false;

function pinPad(){
 return '<div class="pin-pad">'+icon('ShieldCheck')+
  '<h2 aria-live="polite"></h2><div class="pin-dots" role="status"></div>'+
  '<small>4–8 digit</small><div class="pin-keys">'+
  [1,2,3,4,5,6,7,8,9,'',0,'⌫'].map(key=>key===''?'<span></span>':
   '<button type="button" data-key="'+key+'" '+(key==='⌫'?'aria-label="Hapus digit"':'')+'>'+key+'</button>').join('')+
  '</div></div>';
}

// Keep digits in the active form only. Hardware keyboards use the same input path.
function bindPinPad(entry,steps,button,error){
 const pad=entry.querySelector?.('.pin-pad');
 if(!pad)return;
 let step=0;
 const input=()=>entry.elements.namedItem(steps[step][0]);
 function refresh(){
  const length=input().value.length;
  pad.querySelector('h2').textContent=steps[step][1];
  const dots=pad.querySelector('.pin-dots');
  dots.innerHTML=range(8).map(i=>'<i class="'+(i<length?'filled':'')+'"></i>').join('');
  dots.setAttribute('aria-label',length+' / 8');
  button.textContent=step<steps.length-1?'Lanjut':'Konfirmasi';
  button.disabled=length<4;
 }
 function type(key){
  if(button.getAttribute('aria-busy'))return;
  const el=input();
  if(key==='⌫')el.value=el.value.slice(0,-1);
  else if(el.value.length<8)el.value+=key;
  error.textContent='';refresh();
 }
 pad.addEventListener('click',e=>{
  const key=e.target.dataset.key;
  if(key)type(key);
 });
 entry.tabIndex=-1;
 entry.addEventListener('keydown',e=>{
  if(/^\d$/.test(e.key)||e.key==='Backspace'){
   e.preventDefault();type(e.key==='Backspace'?'⌫':e.key);
  }else if(e.key==='Enter'&&e.target===entry){
   e.preventDefault();button.click();
  }
 });
 const submit=entry.onsubmit;
 entry.onsubmit=async e=>{
  e.preventDefault();
  if(button.disabled||input().value.length<4)return;
  if(step<steps.length-1){step++;refresh();entry.focus();return}
  await submit(e);
  if(entry.isConnected){
   for(const [name] of steps)entry.elements.namedItem(name).value='';
   step=0;refresh();entry.focus();
  }
 };
 refresh();entry.focus({preventScroll:true});
}
function pinForm(title,steps,notice,onSubmit){
 const inputs=steps.map(([name])=>'<input name="'+name+'" type="hidden">').join('');
 form(title,inputs+pinPad()+(notice?'<small>'+esc(notice)+'</small>':''),onSubmit);
 bindPinPad($('#entry'),steps,$('#saveEntry'),$('#formError'));
}
function lockApp(initial=false){
 if(appLocked||!state.journalMeta?.pin)return;
 appLocked=true;journalUnlocked=false;
 if(initial){migrate();migrateV03();v5Migrate();setTheme()}
 const gate=$('#appLock');
 document.body.classList.add('app-locked');
 gate.hidden=false;
 gate.innerHTML='<form id="unlockApp" autocomplete="off"><b>Nadi</b><input type="hidden" name="pin">'+pinPad()+
  '<div role="alert" class="error" id="unlockError"></div><button class="btn full" type="submit" id="unlockSubmit">Konfirmasi</button></form>';
 const entry=$('#unlockApp'),button=$('#unlockSubmit'),error=$('#unlockError');
 entry.onsubmit=async e=>{
  e.preventDefault();
  button.disabled=true;button.setAttribute('aria-busy','true');
  try{
   await verifyPin(entry.elements.pin.value);
  }catch(err){
   error.textContent=err.message;button.removeAttribute('aria-busy');return;
  }
  appLocked=false;journalUnlocked=true;
  gate.hidden=true;gate.innerHTML='';document.body.classList.remove('app-locked');
  render();if(initial)initGuide();
 };
 bindPinPad(entry,[['pin','Masukkan PIN']],button,error);
 notifyFlutter();
}
