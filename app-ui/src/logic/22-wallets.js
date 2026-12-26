// Offline suggestions. Saved names remain editable even if a provider is renamed.
const walletDirectory={
 Bank:['BCA','BRI','Bank Mandiri','BNI','BSI','BTN','CIMB Niaga','Bank Danamon','PermataBank','OCBC','Bank Mega','Maybank Indonesia','PaninBank','Bank Muamalat','Bank Sinarmas','SMBC Indonesia','Bank Jago','GoPay Tabungan','Jenius','SeaBank','blu by BCA Digital','Bank Neo Commerce','Bank Saqu','Bank Raya','Allo Bank','Bank Aladin Syariah','Bank Syariah Nasional','BCA Syariah','Bank Mega Syariah','Bank KB Bukopin','Bank Maspion','Bank Mayapada','Bank UOB Indonesia','HSBC Indonesia','Bank DBS Indonesia','Bank DKI','bank bjb','Bank Jateng','Bank Jatim','Bank BPD Bali','Bank DIY','Bank Aceh Syariah','Bank Sumut','Bank Nagari','Bank Riau Kepri Syariah','Bank Sumsel Babel','Bank Lampung','Bank Jambi','Bank Bengkulu','Bank Kalbar','Bank Kalsel','Bank Kalteng','Bank Kaltimtara','Bank Sulselbar','Bank SulutGo','Bank Sulteng','Bank Sultra','Bank NTB Syariah','Bank NTT','Bank Maluku Malut','Bank Papua'],
 'E-Wallet':['GoPay','OVO','DANA','ShopeePay','LinkAja','i.saku','Sakuku','AstraPay','DOKU','MotionPay'],
 Tunai:['Tunai'],Lainnya:[]
};
function walletProviders(type,name){
 const options=walletDirectory[type]||[];
 const value=options.includes(name)?name:name||!options.length?'custom':'';
 return sel('Nama dompet','provider',[
  ...(options.length?[['',pickerText('Pilih nama dompet','Choose a wallet')]]:[]),
  ...options,['custom',pickerText('Nama sendiri','Custom name')]
 ],value,'required onchange="customWalletName(this.value)"');
}
function walletNameFields(w){
 const type=Object.hasOwn(walletDirectory,w?.type)?w.type:w?'Lainnya':'Bank';
 const custom=!!w&&!walletDirectory[type].includes(w.name);
 return sel('Jenis','type',Object.keys(walletDirectory),type,'onchange="changeWalletType(this.value)"')+
  '<div id="providers">'+walletProviders(type,w?.name)+'</div><div id="customWallet" '+(custom?'':'hidden')+'>'+
  field(pickerText('Nama sendiri','Custom name'),'name',custom?w.name:'','text',custom?'required':'disabled')+'</div>';
}
function customWalletName(value){
 const custom=value==='custom',input=$('#customWallet input');
 $('#customWallet').hidden=!custom;
 input.disabled=!custom;input.required=custom;
}
function changeWalletType(type){
 $('#providers').innerHTML=walletProviders(type);
 customWalletName(formRead('provider'));
}
