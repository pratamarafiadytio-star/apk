let alerts={allowed:false,exact:false},lastSchedule='',pendingReminderTap=false;
function syncAlerts(force=false){
 if(!v6Native()||!nadiAttached||!state.prefs.onboarded||guideMode)return;
 const schedule={english:state.prefs.language==='en',private:!!state.journalMeta?.pin,
  items:(state.reminders||[]).filter(r=>r.active!==false).map(r=>({
   id:r.id,title:state.journalMeta?.pin?'':r.title,time:r.time,date:r.date||'',frequency:r.frequency,sound:r.sound,lastSeen:r.lastSeen||''
  }))};
 const key=JSON.stringify(schedule);
 if(!force&&lastSchedule===key)return;
 if(v6Request('scheduleReminders',{schedule}))lastSchedule=key;
}
function setAlertStatus(status){
 const changed=status.allowed!==alerts.allowed||status.exact!==alerts.exact;
 alerts=status;
 const panel=$('#androidReminders');
 if(panel&&changed)panel.innerHTML=androidAlertControls();
 syncAlerts(changed);
}
function androidAlertControls(){
 const t=pickerText;
 return '<div class="notice">'+(alerts.allowed?t('Notifikasi aktif, termasuk saat Nadi ditutup.','Notifications are on, even when Nadi is closed.'):t('Izinkan notifikasi agar pengingat muncul di HP.','Allow notifications to receive reminders on your phone.'))+'</div>'+
  (alerts.allowed?v5Btn(t('Kirim notifikasi uji','Send test notification'),'testAndroidAlert',[],'full'):v5Btn(t('Izinkan notifikasi','Allow notifications'),'requestAndroidAlerts',[],'full'))+
  (alerts.allowed&&!alerts.exact?'<small>'+t('Android bisa menunda pengingat. Izinkan alarm tepat waktu untuk jadwal yang lebih akurat.','Android may delay reminders. Allow exact alarms for more accurate timing.')+'</small>'+v5Btn(t('Atur alarm tepat waktu','Set up exact alarms'),'openAlertSettings',['exact'],'outline full'):'')+
  v5Btn(t('Pengaturan notifikasi Android','Android notification settings'),'openAlertSettings',['notifications'],'outline full');
}
function reminderControls(){
 if(v6Native())return '<div id="androidReminders" class="stack">'+androidAlertControls()+'</div>';
 return '<div class="notice">'+pickerText('Biarkan tab Nadi terbuka agar pengingat berjalan.','Keep the Nadi tab open for reminders.')+'</div>'+browserPermissionControls()+v5Btn(pickerText('Coba notifikasi','Try notifications'),'previewAlerts',['reminder'],'outline full');
}
function browserPermissionControls(){
 const t=pickerText;
 if(typeof Notification==='undefined'||!Notification.requestPermission)
  return '<small>'+t('Browser ini hanya mendukung pratinjau dalam aplikasi.','Only in-app previews are available in this browser.')+'</small>';
 if(Notification.permission==='denied')
  return '<small>'+t('Notifikasi diblokir. Buka pengaturan situs di sebelah alamat browser, lalu izinkan notifikasi.','Notifications blocked. Allow notifications in site settings next to the address bar.')+'</small>';
 if(Notification.permission==='granted'&&state.prefs.browserReminders)
  return '<small>'+t('Notifikasi browser aktif.','Browser notifications enabled.')+'</small>';
 return v5Btn(t('Izinkan notifikasi browser','Allow browser notifications'),'enableBrowserRemindersV5',[],'outline full');
}
function previewAlerts(kind='update'){
 warmReminderAudio();
 const t=pickerText;
 const examples={
  update:[t('Pembaruan tersedia','Update available'),t('Versi baru Nadi siap diunduh.','A new version of Nadi is ready to download.')],
  reminder:[t('Pengingat aktivitas','Activity reminder'),t('Saatnya cek agenda hari ini.','Time to check today’s planner.')],
  pdf:[t('PDF berhasil disimpan','PDF saved'),'Download/Nadi/'+t('Laporan','Report')+'.pdf']
 };
 const [title,body]=examples[kind];
 sheet(t('Pratinjau notifikasi','Notification preview'),'<div class="stack" id="alertPreview" data-kind="'+kind+'"><div class="row">'+
  Object.keys(examples).map(k=>v5Btn({update:t('Pembaruan','Update'),reminder:t('Pengingat','Reminder'),pdf:'PDF'}[k],'previewAlerts',[k],k===kind?'small':'small secondary')).join('')+
  '</div><div class="card row">'+icon(kind==='pdf'?'Download':'Bell')+'<div class="grow"><small>Nadi · '+t('Contoh','Sample')+'</small><h3>'+title+'</h3><div>'+body+'</div></div></div>'+
  '<small>'+t('Ketuk nada untuk mencoba notifikasi. Contoh ini tidak mengunduh file atau memasang pembaruan.','Tap a sound to test a notification. This sample won’t download files or install updates.')+'</small>'+
  '<div class="row">'+['chime','pulse','drop'].map((sound,i)=>v5Btn([t('Lonceng','Chime'),t('Denyut','Pulse'),t('Tetes air','Water drop')][i],'testBrowserAlert',[title,body,sound],'small secondary')).join('')+'</div>'+
  '<div role="status" id="alertResult"></div>'+browserPermissionControls()+'</div>');
}
function testBrowserAlert(title,body,sound){
 const t=pickerText;
 playReminderSound(sound,true);
 let sent=false;
 if(state.prefs.browserReminders&&typeof Notification!=='undefined'&&Notification.permission==='granted'){
  try{
   new Notification('Nadi · '+t('Uji','Test')+' — '+title,{body,silent:true,tag:'nadi-preview'});
   sent=true;
  }catch{}
 }
 const result=$('#alertResult');
 result.className='notice';
 result.textContent=sent?t('Notifikasi uji dikirim ke browser.','Test notification sent to browser.'):t('Pratinjau dalam aplikasi saja.','In-app preview only.');
}
function testAndroidAlert(){
 const sound=state.reminders.find(r=>r.active!==false&&r.sound&&r.sound!=='silent')?.sound||'chime';
 v6Request('testAlert',{sound});
}
function openAlertSettings(target){v6Request('alertSettings',{target})}
function requestAndroidAlerts(){v6Request('allowReminders')}
function updateAlertChoice(enabled){
 closeModal();
 v6Request('notificationSettings',{enabled});
}
function showUpdateAlerts(){
 const on=!!nativeInfoV6.updates,t=pickerText;
 sheet(t('Notifikasi pembaruan','Update notifications'),'<div class="stack"><div class="notice">'+
  (on?t('Pemeriksaan versi otomatis aktif.','Automatic update checks are on.'):t('Periksa versi baru setiap 6 jam saat online. Android dapat menyesuaikan waktunya untuk menghemat baterai.','Check every 6 hours when online. Android may adjust timing to save battery.'))+'</div>'+
  v5Btn(on?t('Nonaktifkan','Turn off'):t('Aktifkan','Turn on'),'updateAlertChoice',[!on],'full')+
  v5Btn(t('Pengaturan notifikasi Android','Android notification settings'),'openAlertSettings',['notifications'],'outline full')+
  v5Btn(t('Batal','Cancel'),'closeModal',[],'secondary full')+'</div>');
}
function nadiReminderTap(){
 pendingReminderTap=true;
 if(appLocked||guideMode||activePicker||$('#entry')?.isConnected)return;
 pendingReminderTap=false;
 openReminders();
}
