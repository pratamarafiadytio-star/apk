// Verse counts and juz boundaries adapted from Tanzil Quran Metadata 1.0
// (C) 2008–2009 Tanzil.info, CC BY. https://tanzil.net/docs/quran_metadata
// Indonesian transliterations, in canonical surah order.
const surahs=[
 ["Al-Fatihah",7],
 ["Al-Baqarah",286],
 ["Ali Imran",200],
 ["An-Nisa",176],
 ["Al-Ma'idah",120],
 ["Al-An'am",165],
 ["Al-A'raf",206],
 ["Al-Anfal",75],
 ["At-Taubah",129],
 ["Yunus",109],
 ["Hud",123],
 ["Yusuf",111],
 ["Ar-Ra'd",43],
 ["Ibrahim",52],
 ["Al-Hijr",99],
 ["An-Nahl",128],
 ["Al-Isra",111],
 ["Al-Kahfi",110],
 ["Maryam",98],
 ["Taha",135],
 ["Al-Anbiya",112],
 ["Al-Hajj",78],
 ["Al-Mu'minun",118],
 ["An-Nur",64],
 ["Al-Furqan",77],
 ["Asy-Syu'ara",227],
 ["An-Naml",93],
 ["Al-Qasas",88],
 ["Al-Ankabut",69],
 ["Ar-Rum",60],
 ["Luqman",34],
 ["As-Sajdah",30],
 ["Al-Ahzab",73],
 ["Saba",54],
 ["Fatir",45],
 ["Yasin",83],
 ["As-Saffat",182],
 ["Sad",88],
 ["Az-Zumar",75],
 ["Ghafir",85],
 ["Fussilat",54],
 ["Asy-Syura",53],
 ["Az-Zukhruf",89],
 ["Ad-Dukhan",59],
 ["Al-Jasiyah",37],
 ["Al-Ahqaf",35],
 ["Muhammad",38],
 ["Al-Fath",29],
 ["Al-Hujurat",18],
 ["Qaf",45],
 ["Az-Zariyat",60],
 ["At-Tur",49],
 ["An-Najm",62],
 ["Al-Qamar",55],
 ["Ar-Rahman",78],
 ["Al-Waqi'ah",96],
 ["Al-Hadid",29],
 ["Al-Mujadilah",22],
 ["Al-Hasyr",24],
 ["Al-Mumtahanah",13],
 ["As-Saff",14],
 ["Al-Jumu'ah",11],
 ["Al-Munafiqun",11],
 ["At-Tagabun",18],
 ["At-Talaq",12],
 ["At-Tahrim",12],
 ["Al-Mulk",30],
 ["Al-Qalam",52],
 ["Al-Haqqah",52],
 ["Al-Ma'arij",44],
 ["Nuh",28],
 ["Al-Jinn",28],
 ["Al-Muzzammil",20],
 ["Al-Muddassir",56],
 ["Al-Qiyamah",40],
 ["Al-Insan",31],
 ["Al-Mursalat",50],
 ["An-Naba",40],
 ["An-Nazi'at",46],
 ["Abasa",42],
 ["At-Takwir",29],
 ["Al-Infitar",19],
 ["Al-Mutaffifin",36],
 ["Al-Insyiqaq",25],
 ["Al-Buruj",22],
 ["At-Tariq",17],
 ["Al-A'la",19],
 ["Al-Gasyiyah",26],
 ["Al-Fajr",30],
 ["Al-Balad",20],
 ["Asy-Syams",15],
 ["Al-Lail",21],
 ["Ad-Duha",11],
 ["Asy-Syarh",8],
 ["At-Tin",8],
 ["Al-Alaq",19],
 ["Al-Qadr",5],
 ["Al-Bayyinah",8],
 ["Az-Zalzalah",8],
 ["Al-Adiyat",11],
 ["Al-Qari'ah",11],
 ["At-Takasur",8],
 ["Al-Asr",3],
 ["Al-Humazah",9],
 ["Al-Fil",5],
 ["Quraisy",4],
 ["Al-Ma'un",7],
 ["Al-Kausar",3],
 ["Al-Kafirun",6],
 ["An-Nasr",3],
 ["Al-Lahab",5],
 ["Al-Ikhlas",4],
 ["Al-Falaq",5],
 ["An-Nas",6]
];
const juzStarts=[[1,1],[2,142],[2,253],[3,93],[4,24],[4,148],[5,82],[6,111],[7,88],[8,41],[9,93],[11,6],[12,53],[15,1],[17,1],[18,75],[21,1],[23,1],[25,21],[27,56],[29,46],[33,31],[36,28],[39,32],[41,47],[46,1],[51,31],[58,1],[67,1],[78,1]];

function juzFor(surah,ayah){
 const index=surahs.findIndex(([name])=>name===surah)+1;
 if(!index||!Number.isInteger(+ayah)||+ayah<1||+ayah>surahs[index-1][1])return '';
 return String(juzStarts.filter(([s,a])=>s<index||s===index&&a<=+ayah).length);
}
function tilawahPositionFields(t={}){
 const names=surahs.map(([name],i)=>[name,(i+1)+'. '+name]);
 const count=surahs.find(([name])=>name===t.surah)?.[1];
 if(t.surah&&!count)names.push([t.surah,t.surah]);
 const verses=range(count||0).map(i=>String(i+1));
 if(t.ayah&&!verses.includes(String(t.ayah)))verses.push(String(t.ayah));
 const change='onchange="syncTilawahPosition(this)"';
 return sel('Surah terakhir','surah',[['','—'],...names],t.surah,change)+
  sel('Ayat terakhir','ayah',[['','—'],...verses],t.ayah,change+(!verses.length?' disabled':''))+
  sel('Juz terakhir','juz',[['','—'],...range(30).map(i=>[i+1,'Juz '+(i+1)])],t.juz,change);
}
function syncTilawahPosition(input){
 const {surah,ayah,juz}=input.form.elements;
 const count=surahs.find(([name])=>name===surah.value)?.[1]||0;
 if(input===juz){
  // Keep a partial position when only the juz is known.
  if(!juz.value||!count||(+juz.value>=+juzFor(surah.value,1)&&+juz.value<=+juzFor(surah.value,count))){
   if(ayah.value&&juz.value!==juzFor(surah.value,ayah.value))ayah.value='';
   refreshPickerButton(ayah);return;
  }
  surah.value='';
  refreshPickerButton(surah);
 }
 if(input!==ayah){
  ayah.innerHTML='<option value="">—</option>'+range(surah.value?count:0).map(i=>'<option value="'+(i+1)+'">'+(i+1)+'</option>').join('');
  ayah.disabled=!surah.value;
  refreshPickerButton(ayah);
 }
 if(input!==juz){
  const first=juzFor(surah.value,1);
  juz.value=juzFor(surah.value,ayah.value)||(first===juzFor(surah.value,count)?first:'');
  refreshPickerButton(juz);
 }
}
function tilawahPosition(v,old){
 const surah=cleanText(v.surah),ayah=cleanText(v.ayah),juz=cleanText(v.juz);
 if(old&&['surah','ayah','juz'].every(k=>String(old[k]||'')===String(v[k]||'')))return {surah,ayah,juz};
 const count=surahs.find(([name])=>name===surah)?.[1];
 const exact=juzFor(surah,ayah);
 req((!surah||count)&&(!ayah||exact)&&(!juz||Number.isInteger(+juz)&&+juz>=1&&+juz<=30),'Posisi tilawah tidak valid.');
 return {surah,ayah,juz:exact||juz};
}
