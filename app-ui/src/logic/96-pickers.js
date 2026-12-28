// Keep the original inputs for form submission, constraints and existing change handlers.
let activePicker=null;
function fieldValidationMessage(el){
 const en=state.prefs.language==='en';
 if(el.name==='cat'&&el.validity?.valueMissing)return en?'Choose a category before saving.':'Pilih kategori dulu sebelum menyimpan.';
 if(el.validity?.rangeUnderflow)return (en?'Minimum value: ':'Nilai minimum ')+el.min;
 if(el.validity?.rangeOverflow)return (en?'Maximum value: ':'Nilai maksimum ')+el.max;
 if(el.validity?.valueMissing)return en?'Please fill in this field.':'Lengkapi kolom yang wajib diisi.';
 return en?'Enter a valid value.':'Masukkan nilai yang valid.';
}
const pickerSelector='input[type="date"],input[type="month"],input[type="color"],select';
function pickerText(id,en){return state.prefs.language==='en'?en:id}
function refreshPickerButton(input){
 const button=input?.pickerButton;
 if(!button)return;
 const {type,value}=input;
 const title=input.getAttribute('aria-label')||input.closest('label')?.firstChild?.textContent?.trim()||'';
 if(button.disabled!==input.disabled)button.disabled=input.disabled;
 if(type==='select-one'||type==='select-multiple'){
  const label=Array.from(input.selectedOptions,o=>o.textContent).join(', ')||pickerText('Pilih','Choose');
  button.firstElementChild.textContent=label;
  button.setAttribute('aria-label',title+' '+label);
  button.classList.toggle('empty-value',(input.required||input.multiple)&&!value);
 }else if(type==='color'){
  button.style.setProperty('--swatch',safeColor(value));
  button.innerHTML='<i></i><span>'+esc(value.toUpperCase())+'</span>';
  button.setAttribute('aria-label',title+' '+value);
 }else{
  const month=type==='month';
  const label=value?fmt(month?value+'-01':value,month?{month:'long',year:'numeric'}:{day:'numeric',month:'short',year:'numeric'}):
   (month?pickerText('Pilih bulan','Select month'):pickerText('Pilih tanggal','Select date'));
  button.innerHTML='<span>'+esc(label)+'</span>'+glyph('CalendarDays');
  button.setAttribute('aria-label',title+' '+label);
  button.classList.toggle('empty-value',!value);
 }
}
function setupPickers(root){
 if(!root?.querySelectorAll)return;
 const inputs=root.matches?.(pickerSelector)?[root]:root.querySelectorAll(pickerSelector);
 for(const input of inputs){
  if(input.pickerButton)continue;
  const button=document.createElement('button');
  input.pickerButton=button;
  button.type='button';
  button.className='picker-trigger pick-'+input.type;
  button.setAttribute('aria-haspopup','dialog');
  if(input.type==='select-one'||input.type==='select-multiple'){
   button.innerHTML='<span translate="no"></span>'+glyph('ChevronRight');
   input.addEventListener('change',()=>refreshPickerButton(input));
  }
  button.onclick=()=>openPicker(input);
  input.hidden=true;
  input.after(button);
  input.addEventListener('input',()=>refreshPickerButton(input));
  refreshPickerButton(input);
 }
}
function openPicker(input,confirmation=null){
 if(activePicker||input.disabled||appLocked)return;
 const layer=$('#pickerLayer'),color=input.type==='color';
 const select=input.type==='select-one'||input.type==='select-multiple';
 const name=confirmation?.title||(select?(input.getAttribute('aria-label')||input.closest('label')?.firstChild?.textContent?.trim()||pickerText('Pilih','Choose')):color?pickerText('Pilih warna','Choose color'):input.type==='month'?pickerText('Pilih bulan','Select month'):pickerText('Pilih tanggal','Select date'));
 const previous=[];
 for(const el of [$('#deviceScreen'),$('#modal'),$('#nav')]){
  if(el&&!el.inert){el.inert=true;previous.push(el)}
 }
 const date=input.value||dateISO();
 const p=activePicker={input,previous,value:input.value,month:date.slice(0,7),months:input.type==='month'};
 lockAppScroll(true);
 layer.innerHTML='<div class="picker-shade"><section class="picker-panel" role="dialog" aria-modal="true" aria-labelledby="pickerTitle">'+
  '<div class="row between"><h2 id="pickerTitle">'+esc(name)+'</h2><button type="button" class="round" data-cancel aria-label="Tutup">×</button></div>'+
  '<div id="pickerBody"></div><div class="picker-actions"><button type="button" class="btn outline" data-cancel>Batal</button>'+
  '<button type="button" class="btn" id="pickerApply">Terapkan</button></div></section></div>';
 layer.onclick=e=>{
  if(e.target.matches('.picker-shade,[data-cancel]'))closePicker();
 };
 layer.onkeydown=e=>{
  if(e.key!=='Tab')return;
  const items=[...layer.querySelectorAll('button:enabled,input:enabled')];
  if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items.at(-1).focus()}
  if(!e.shiftKey&&document.activeElement===items.at(-1)){e.preventDefault();items[0].focus()}
 };
 $('#pickerApply').onclick=()=>{
  if(p!==activePicker)return;
  closePicker();
  if(input.value===p.value)return;
  input.value=p.value;
  input.dispatchEvent(new Event('input',{bubbles:true}));
  input.dispatchEvent(new Event('change',{bubbles:true}));
 };
 if(select)selectPicker(p);
 else if(confirmation)confirmPicker(p,confirmation);
 else if(color)colorPicker(p);
 else datePicker(p);
 layer.querySelector('[data-cancel]').focus({preventScroll:true});
 notifyFlutter();
}
function closePicker(){
 if(!activePicker)return;
 const {input,previous}=activePicker;
 activePicker=null;
 const layer=$('#pickerLayer');
 layer.innerHTML='';layer.onclick=layer.onkeydown=null;
 for(const el of previous)el.inert=false;
 lockAppScroll(!!$('#modal').firstElementChild);
 if(!appLocked)input.pickerButton?.focus?.({preventScroll:true});
 notifyFlutter();
}
function confirmPicker(p,{message,remove}){
 const body=$('#pickerBody'),apply=$('#pickerApply');
 body.innerHTML='<p class="delete-message">'+esc(message)+'</p><div role="alert" class="error"></div>';
 apply.classList.add('confirm-delete');
 apply.innerHTML=glyph('Trash2')+' '+pickerText('Hapus','Delete');
 apply.onclick=()=>{
  if(activePicker!==p)return;
  try{
   remove();
   const persisted=save();
   closePicker();closeModal();render();
   toast(persisted?'Dihapus':'Perubahan hanya aktif sesi ini.');
  }catch(e){body.querySelector('.error').textContent=e.message}
 };
}
function confirmRemoval(trigger,remove,message){
 openPicker({pickerButton:trigger},{title:pickerText('Konfirmasi hapus','Confirm deletion'),remove,
  message:message||pickerText('Hapus item ini beserta riwayatnya?','Delete this item and its history?')});
}
function selectPicker(p){
 const input=p.input,body=$('#pickerBody'),panel=body.parentElement;
 panel.classList.add('select-panel');
 if(!input.multiple)panel.querySelector('.picker-actions').remove();
 const choices=Array.from(input.options).filter(o=>!o.hidden&&(!input.required||o.value));
 body.innerHTML=(choices.length>8?'<input type="search" class="option-query" placeholder="'+pickerText('Cari pilihan','Search options')+'">':'')+
  '<div class="option-list">'+choices.map(o=>'<button type="button" data-option="'+o.index+'" aria-pressed="'+o.selected+'" '+(o.disabled||input.required&&!o.value?'disabled':'')+'><span translate="no">'+esc(o.textContent)+'</span>'+glyph('Check')+'</button>').join('')+
  '<small '+(choices.length?'hidden':'')+'>'+pickerText('Tidak ada hasil','No results')+'</small></div>';
 const list=body.querySelector('.option-list'),query=body.querySelector('input');
 function applySelection(){
  if(activePicker!==p||!input.isConnected)return;
  closePicker();
  input.dispatchEvent(new Event('input',{bubbles:true}));
  input.dispatchEvent(new Event('change',{bubbles:true}));
 }
 if(input.multiple)$('#pickerApply').onclick=()=>{
  if(activePicker!==p)return;
  for(const item of list.querySelectorAll('button[data-option]')){
   input.options[item.dataset.option].selected=item.getAttribute('aria-pressed')==='true';
  }
  applySelection();
 };
 if(query)query.oninput=()=>{
  let count=0;
  const term=query.value.trim().toLowerCase();
  for(const item of list.querySelectorAll('button')){
   item.hidden=!item.textContent.toLowerCase().includes(term);
   if(!item.hidden)count++;
  }
  list.lastElementChild.hidden=!!count;
 };
 list.onclick=e=>{
  const item=e.target.closest('button[data-option]');
  if(!item||item.disabled||activePicker!==p)return;
  if(input.multiple){
   item.setAttribute('aria-pressed',item.getAttribute('aria-pressed')!=='true');
   return;
  }
  const index=Number(item.dataset.option);
  if(input.selectedIndex===index||!input.isConnected)return closePicker();
  input.selectedIndex=index;
  applySelection();
 };
 const current=list.querySelector('[aria-pressed=true]');
 if(current)list.scrollTop=current.offsetTop-list.offsetTop-(list.clientHeight-current.offsetHeight)/2;
}
function datePicker(p){
 const input=p.input,monthOnly=input.type==='month',today=dateISO().slice(0,monthOnly?7:10);
 const allowed=v=>(!input.min||v>=input.min)&&(!input.max||v<=input.max);
 const year=Number(p.month.slice(0,4)),body=$('#pickerBody');
 const title=fmt(p.month+'-01',{month:'long',year:'numeric'});
 const move=(n)=>p.months?String(year+n).padStart(4,'0')+p.month.slice(4):v5ShiftMonth(p.month,n);
 const validMonth=m=>/^\d{4}-\d{2}$/.test(m)&&Number(m.slice(0,4))>0&&
  (!input.min||m>=input.min.slice(0,7))&&(!input.max||m<=input.max.slice(0,7));
 const canMove=n=>p.months?year+n>=Math.max(1,Number(input.min.slice(0,4)))&&year+n<=(Number(input.max.slice(0,4))||9999):validMonth(move(n));
 const nav=(n,label)=>'<button type="button" class="round" data-move="'+n+'" aria-label="'+label+'" '+(canMove(n)?'':'disabled')+'>'+glyph(n<0?'ChevronLeft':'ChevronRight')+'</button>';
 const center=p.months?'<input type="number" inputmode="numeric" aria-label="Tahun" value="'+year+'" min="1" max="9999">':
  '<button type="button" class="picker-heading" data-months>'+esc(title)+' ▾</button>';
 const cell=(value,label,canPick,aria)=>'<button type="button" data-value="'+value+'" aria-label="'+esc(aria)+'" aria-pressed="'+(p.value===value)+'" '+
  (value===today?'aria-current="date" ':'')+(canPick?'':'disabled')+'>'+esc(label)+'</button>';
 let grid='';
 if(p.months){
  grid=range(12).map(i=>{
   const m=p.month.slice(0,4)+'-'+String(i+1).padStart(2,'0');
   return cell(m,fmt(m+'-01',{month:'short'}),validMonth(m),fmt(m+'-01',{month:'long'}));
  }).join('');
 }else{
  const days=v5MonthDates(p.month),lead=(new Date(days[0]+'T12:00').getDay()+6)%7;
  grid=range(7).map(i=>'<small>'+fmt(shift('2024-01-01',i),{weekday:'short'})+'</small>').join('')+
   '<span></span>'.repeat(lead)+days.map(d=>cell(d,Number(d.slice(-2)),allowed(d),fmt(d,{dateStyle:'full'}))).join('');
 }
 body.innerHTML='<div class="row between picker-nav">'+nav(-1,'Sebelumnya')+center+nav(1,'Berikutnya')+'</div>'+
  '<div class="picker-grid '+(p.months?'pick-months':'')+'">'+grid+'</div>'+
  '<div class="row between picker-shortcuts"><button class="link" type="button" data-today '+(allowed(today)?'':'disabled')+'>'+(monthOnly?'Bulan ini':'Hari ini')+'</button>'+
  (!input.required&&!monthOnly?'<button class="link" type="button" data-clear>Kosongkan</button>':'')+'</div>';
 $('#pickerApply').disabled=(p.months&&!monthOnly)||(!p.value&&input.required)||!!p.value&&(!allowed(p.value)||p.value.slice(0,7)!==p.month);
 body.oninput=e=>{
  if(!e.target.matches('input'))return;
  const y=e.target.valueAsNumber;
  if(!Number.isInteger(y)||y<1||y>9999){
   body.querySelectorAll('[data-value]').forEach(b=>b.disabled=true);
   $('#pickerApply').disabled=true;
   return;
  }
  p.month=String(y).padStart(4,'0')+p.month.slice(4);
  body.querySelectorAll('[data-value]').forEach(b=>{
   const m=p.month.slice(0,4)+b.dataset.value.slice(4);
   b.dataset.value=m;b.disabled=!validMonth(m);
   b.setAttribute('aria-pressed',p.value===m);
  });
  body.querySelectorAll('[data-move]').forEach(b=>b.disabled=!canMove(+b.dataset.move));
  $('#pickerApply').disabled=true;
 };
 body.onclick=e=>{
  const b=e.target.closest('button');
  if(!b||b.disabled)return;
  const data=b.dataset;
  if('move' in data)p.month=move(+data.move);
  if('months' in data)p.months=true;
  if('value' in data){
   p.month=data.value.slice(0,7);
   if(!p.months||monthOnly)p.value=data.value;
   p.months=monthOnly;
  }
  if('today' in data){p.month=today.slice(0,7);p.value=today;p.months=monthOnly}
  if('clear' in data){p.value='';p.months=false}
  datePicker(p);
 };
}
function colorPicker(p){
 const body=$('#pickerBody'),colors=[...new Set([state.prefs.accent,...catColors,'#FFFFFF','#000000'].map(c=>safeColor(c).toLowerCase()))];
 body.innerHTML='<div class="picker-color-value"><i id="colorSample"></i><label>HEX<input id="pickerHex" maxlength="7" autocomplete="off" spellcheck="false"></label></div>'+
  '<div class="picker-palette">'+colors.map(c=>'<button type="button" aria-label="'+c+'" data-swatch="'+c+'" style="background:'+c+';color:'+ (contrast(c,'#ffffff')>4.5?'white':'black')+'">'+glyph('Check')+'</button>').join('')+'</div>'+
  ['Merah','Hijau','Biru'].map((name,i)=>'<label class="picker-channel"><span>'+name+'</span><input type="range" min="0" max="255" step="1" data-channel="'+i+'"><output></output></label>').join('');
 const hex=$('#pickerHex'),apply=$('#pickerApply');
 function preview(value){
  p.value=value.toLowerCase();
  apply.disabled=false;
  hex.setAttribute('aria-invalid','false');
  if(document.activeElement!==hex)hex.value=value.toUpperCase();
  $('#colorSample').style.background=value;
  const rgb=rgbHex(value);
  body.querySelectorAll('[data-channel]').forEach((el,i)=>{
   const ramp=n=>'rgb('+rgb.map((v,j)=>i===j?n:v).join(',')+')';
   el.style.background='linear-gradient(to right,'+ramp(0)+','+ramp(255)+')';
   el.value=rgb[i];el.nextElementSibling.textContent=rgb[i];
  });
  body.querySelectorAll('[data-swatch]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.swatch===p.value));
 }
 body.onclick=e=>{
  const button=e.target.closest('[data-swatch]');
  if(button){hex.blur();preview(button.dataset.swatch)}
 };
 body.oninput=e=>{
  if(e.target===hex){
   if(/^#?[\da-f]{6}$/i.test(hex.value))preview('#'+hex.value.slice(-6));
   else{apply.disabled=true;hex.setAttribute('aria-invalid','true')}
  }else if(e.target.matches('[data-channel]')){
   const rgb=rgbHex(p.value);
   rgb[+e.target.dataset.channel]=e.target.valueAsNumber;
   preview('#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join(''));
  }
 };
 preview(p.value);
}
if(typeof MutationObserver!=='undefined'){
 new MutationObserver(records=>{
  const inputs=new Set();
  for(const r of records){
   if(r.target.pickerButton)inputs.add(r.target);
   if(r.type==='attributes')continue;
   if(r.target.tagName==='OPTION')inputs.add(r.target.closest('select'));
   for(const node of r.addedNodes)if(node.nodeType===1&&node.isConnected&&node.childElementCount+Number(node.matches(pickerSelector))>0)setupPickers(node);
  }
  inputs.forEach(refreshPickerButton);
 }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled']});
}
