// Mood indices remain stable for existing journals, statistics and backups.
const journalPacks=[
 {id:'classic',name:'Ekspresi',en:'Faces',icons:['😄','🙂','😐','😴','😣','😢']},
 {id:'cats',name:'Kucing',en:'Cats',icons:['😻','😸','🐱','😽','🙀','😿']},
 {id:'sky',name:'Langit',en:'Sky',icons:['🌈','☀️','🌤️','🌙','⛈️','🌧️']},
 {id:'garden',name:'Taman',en:'Garden',icons:['🌻','🌷','🌿','🍂','🌵','🥀']},
];
function stickerPack(){
 const pack=journalPacks.find(p=>p.id===state.prefs.stickers)||journalPacks[0];
 return {...pack,name:state.prefs.language==='en'?pack.en:pack.name};
}
function applyStickers(){
 const pack=stickerPack();
 v5moods.forEach((m,i)=>m[0]=pack.icons[i]);
}
function chooseStickers(id){
 journalAllowed();
 if(!journalPacks.some(p=>p.id===id))return;
 state.prefs.stickers=id;applyStickers();closeModal();redraw();
}
function editStickers(){
 journalAllowed();
 const en=state.prefs.language==='en';
 sheet(en?'Choose sticker theme':'Pilih tema stiker','<div class="stack">'+journalPacks.map(pack=>
  '<button class="pack-choice" aria-pressed="'+(pack.id===stickerPack().id)+'" onclick="'+v5Action('chooseStickers',pack.id)+'"><b>'+(en?pack.en:pack.name)+'</b><span aria-hidden="true">'+pack.icons.join(' ')+'</span></button>'
 ).join('')+'<small>'+(en?'Changing stickers keeps your mood history.':'Mengganti stiker tidak mengubah riwayat suasana hati.')+'</small></div>');
}
applyStickers();
