// Only the system prompt handles biometric data. A device binding never enters the backup.
let biometricBinding='',biometricSeq=0;
const biometricPending=new Map();
function biometricSalt(){
 return (state.journalMeta.pin?.salt||[]).map(n=>n.toString(16).padStart(2,'0')).join('');
}
function pairedBiometric(){
 return v6Native()&&!!biometricBinding&&biometricBinding===biometricSalt();
}
function biometricResult(request,status){
 const done=biometricPending.get(request);
 if(!done)return;
 biometricPending.delete(request);
 done(status);
}
function biometricRequest(mode){
 if(!v6Native())return Promise.resolve('unavailable');
 const request=++biometricSeq;
 return new Promise(resolve=>{
  const timer=setTimeout(()=>biometricResult(request,'unavailable'),60000);
  biometricPending.set(request,status=>{clearTimeout(timer);resolve(status)});
  if(!v6Request('biometric',{request,mode,salt:biometricSalt(),english:state.prefs.language==='en'}))
   biometricResult(request,'unavailable');
 });
}
async function syncBiometric(){
 if(!v6Native())return;
 const value=await biometricRequest('status');
 biometricBinding=/^[0-9a-f]{32}$/.test(value)?value:'';
 const key=$('#bioUnlock');
 if(key)key.hidden=!pairedBiometric();
}
function resetBiometric(){
 biometricBinding='';
 if(v6Native())void biometricRequest('disable');
}
function biometricSettings(){
 if(!v6Native())return '';
 const label=pairedBiometric()?pickerText('Nonaktifkan biometrik','Disable biometrics'):pickerText('Aktifkan sidik jari / biometrik','Enable fingerprint / biometrics');
 return v5Btn(label,'configureBiometric',[],'secondary full')+
  '<small>'+pickerText('Gunakan sidik jari atau biometrik kuat yang terdaftar di Android. PIN tetap bisa dipakai.','Use your fingerprint or another strong biometric enrolled on Android. You can still use your PIN.')+'</small>';
}
function biometricError(status){
 if(status==='enroll')return pickerText('Daftarkan sidik jari di Pengaturan Android dulu.','Enroll a fingerprint in Android Settings first.');
 if(status==='cancel')return pickerText('Verifikasi dibatalkan.','Verification canceled.');
 return pickerText('Biometrik tidak tersedia. Gunakan PIN atau aktifkan ulang biometrik.','Biometrics unavailable. Use your PIN or enable biometrics again.');
}
function configureBiometric(){
 const disable=pairedBiometric();
 pinForm(pickerText('Sidik jari / biometrik','Fingerprint / biometrics'),[['pin','PIN saat ini']],'',async v=>{
  await verifyPin(v.pin);
  const salt=biometricSalt(),result=await biometricRequest(disable?'disable':'enable');
  req(result==='ok'&&salt===biometricSalt(),biometricError(result));
  biometricBinding=disable?'':salt;
 });
}
function biometricKey(){
 return '<button type="button" id="bioUnlock" '+(pairedBiometric()?'':'hidden')+' aria-label="'+pickerText('Buka dengan biometrik','Unlock with biometrics')+'">'+
 '<svg viewBox="0 0 24 24" width="29" height="29" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M3 10a9 9 0 0 1 18 1v3M4 17c2-2 1-5 2-7a6 6 0 0 1 11-2M18 11q0 7-2 10M7 20c3-4 1-9 3-10a3 3 0 0 1 5 2q0 6-2 10M12 13q0 5-2 8"/></svg></button>';
}
