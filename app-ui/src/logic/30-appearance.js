// v0.4 — offline typography, theme customization and preview shell.
const fontCatalog=[
 {id:'inter',name:'Inter',family:'"Nadi Inter",system-ui,sans-serif'},
 {id:'poppins',name:'Poppins',family:'"Nadi Poppins",system-ui,sans-serif'},
 {id:'nunito',name:'Nunito',family:'"Nadi Nunito",system-ui,sans-serif'},
 {id:'manrope',name:'Manrope',family:'"Nadi Manrope",system-ui,sans-serif'},
 {id:'dm-sans',name:'DM Sans',family:'"Nadi DMSans",system-ui,sans-serif'},
 {id:'system',name:'Bawaan HP',family:'system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif'}
];
let previewMode='mock';
let storageAvailable=true;
try{if(typeof localStorage.removeItem==='function'){localStorage.setItem(STORE+'.check','1');localStorage.removeItem(STORE+'.check')}}catch{storageAvailable=false}
function migrateV04(){
 let p=state.prefs;
 if(!fontCatalog.some(f=>f.id===p.font))p.font='inter';
 if(!Number.isInteger(p.textPt)||p.textPt<10||p.textPt>16)p.textPt=({small:11,normal:12,large:14})[p.fontSize]||12;
 p.customBg=/^#[0-9a-f]{6}$/i.test(p.customBg||'')?p.customBg:null;
 p.customSurface=/^#[0-9a-f]{6}$/i.test(p.customSurface||'')?p.customSurface:null;
}
function rgbHex(v){return [1,3,5].map(i=>parseInt(v.slice(i,i+2),16))}
function mixHex(a,b,t){return '#'+rgbHex(a).map((v,i)=>Math.round(v+(rgbHex(b)[i]-v)*t).toString(16).padStart(2,'0')).join('')}
function luminance(c){return rgbHex(c).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0)}
function contrast(a,b){let [x,y]=[luminance(a),luminance(b)].sort((a,b)=>b-a);return (x+.05)/(y+.05)}
function readableAccent(raw,surface){let target=contrast('#000000',surface)>contrast('#ffffff',surface)?'#000000':'#ffffff';if(contrast(raw,surface)>=4.5)return raw;for(let i=1;i<=20;i++){let c=mixHex(raw,target,i/20);if(contrast(c,surface)>=4.5)return c}return target}
function appearanceColors(){
 migrateV04();let p=state.prefs,th=themeCatalog.find(t=>t.id===p.theme)||themeCatalog[0],raw=safeColor(p.accent,th.accent),systemDark=p.mode==='dark'||(p.mode==='system'&&matchMedia('(prefers-color-scheme:dark)').matches);
 let colors=systemDark?{bg:'#151D1C',surface:'#202C29',ink:'#F2F5F3',muted:'#B2C1BC',line:'#34443F',soft:'#31483F',outer:'#101918',hero:'#203E35',peach:'#42362D'}:{...th};
 if(p.customBg||p.customSurface){
   colors.bg=p.customBg||colors.bg;
   let bgDark=luminance(colors.bg)<.22;
   colors.surface=p.customSurface||mixHex(colors.bg,bgDark?'#000000':'#ffffff',bgDark?.16:.87);
   let darkSurface=luminance(colors.surface)<.18,darkBg=luminance(colors.bg)<.18;
   // Constrain an extreme light/dark surface mismatch rather than rendering unreadable text between cards.
   if(darkSurface!==darkBg)colors.surface=mixHex(colors.bg,colors.surface,.17);
   let dark=luminance(colors.surface)<.18;
   colors.ink=dark?'#F4F6F5':'#172B27';
   if(Math.min(contrast(colors.ink,colors.surface),contrast(colors.ink,colors.bg))<4.5)colors.ink=dark?'#ffffff':'#000000';
   colors.muted=readableAccent(mixHex(colors.ink,colors.surface,.42),colors.surface);
   colors.line=mixHex(colors.surface,colors.ink,.13);
   colors.soft=mixHex(colors.surface,raw,dark?.27:.12);
   colors.outer=mixHex(colors.bg,dark?'#000000':'#172B27',dark?.12:.08);
   colors.peach=mixHex(colors.surface,'#CE8A65',dark?.18:.13);
 }
 let accent=readableAccent(raw,colors.surface),navtext=contrast(accent,'#ffffff')>=4.5?'#ffffff':'#101413';
 let heroEnd=raw;
 for(let i=0;contrast(heroEnd,'#ffffff')<4.5&&i<24;i++)heroEnd=mixHex(heroEnd,'#000000',.10);
 colors.hero=mixHex(heroEnd,'#101B1A',.36);
 return {...colors,accent,raw,navtext,heroEnd,dark:luminance(colors.surface)<.18};
}
function setTheme(){
 let p=state.prefs,c=appearanceColors(),root=document.documentElement.style,body=document.body;
 body.classList.toggle('dark',c.dark);
 let vals={'bg':c.bg,'surface':c.surface,'ink':c.ink,'muted':c.muted,'line':c.line,'soft':c.soft,'outer':c.outer,'hero':c.hero,'hero-end':c.heroEnd,'peach':c.peach,'accent':c.accent,'accent-raw':c.raw,'navtext':c.navtext,'font-family':fontCatalog.find(f=>f.id===p.font).family,'font-scale':p.textPt/12};
 for(let [k,v] of Object.entries(vals)){root.setProperty('--'+k,String(v));body.style.setProperty?.('--'+k,String(v))}
 let profile=$('#profile');if(profile)profile.innerHTML=profileAvatar();
 let clock=$('#deviceTime');if(clock)clock.textContent=new Date().toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'});
 let themeMeta=document.querySelector('meta[name="theme-color"]');themeMeta?.setAttribute?.('content',c.bg);
 updateStudio();
}
function updateStudio(){
 let p=state.prefs,selected=fontCatalog.find(f=>f.id===p.font),th=themeCatalog.find(t=>t.id===p.theme)||themeCatalog[0];
 let name=$('#studioTheme'),font=$('#studioFont'),stat=$('#studioStorage');
 if(name)name.textContent=th.name+(p.customBg||p.customSurface||safeColor(p.accent,th.accent).toLowerCase()!==th.accent.toLowerCase()?' · Kustom':'');
 if(font)font.textContent=selected?.name||'Inter';
 if(stat){stat.textContent=storageAvailable?'Penyimpanan lokal aktif':'Sesi sementara · ekspor cadangan';stat.classList.toggle('warn',!storageAvailable)}
 let local=$('#storageState');if(local){local.textContent=storageAvailable?'Penyimpanan lokal tersedia':'Tidak dapat menyimpan · ekspor cadangan';local.classList.toggle('warn',!storageAvailable)}
}
function save(){
 try{v5Migrate();let raw=JSON.stringify(state);localStorage.setItem(STORE,raw);storageAvailable=true;v6MirrorState(raw);updateStudio();return true}
 catch{storageAvailable=false;updateStudio();toast('Penyimpanan penuh atau tidak tersedia. Ekspor cadangan.');return false}
}
function chooseTheme(k){let t=themeCatalog.find(x=>x.id===k);if(!t)return;Object.assign(state.prefs,{theme:k,accent:t.accent,customBg:null,customSurface:null});redraw()}
function chooseFont(id){if(!fontCatalog.some(f=>f.id===id))return;state.prefs.font=id;redraw()}
function chooseFontSize(v){let n=Number(v);if(!Number.isInteger(n)||n<10||n>16)return;state.prefs.textPt=n;redraw()}
function setAccent(v,renderNow=true){if(!/^#[0-9a-f]{6}$/i.test(v))return;state.prefs.accent=v;save();setTheme();refreshColorLabels();if(renderNow)render()}
function setCustomColor(key,v){if(!['customBg','customSurface'].includes(key)||!/^#[0-9a-f]{6}$/i.test(v))return;state.prefs[key]=v;save();setTheme();refreshColorLabels()}
function resetAppearanceColors(){let t=themeCatalog.find(x=>x.id===state.prefs.theme)||themeCatalog[0];chooseTheme(t.id)}
function refreshColorLabels(){
 let c=appearanceColors();
 for(let [id,val] of [['accentValue',c.raw],['bgValue',c.bg],['surfaceValue',c.surface]]){let node=$('#'+id);if(node)node.textContent=val.toUpperCase()}
}
function appearancePanel(){
 migrateV04();let p=state.prefs,c=appearanceColors(),font=fontCatalog.find(f=>f.id===p.font);
 const colorRow=(name,desc,id,value,handler,first=false)=>'<div class="color-control '+(first?'first':'')+'"><div class="grow"><h3>'+name+'</h3><small>'+desc+' · <span class="hex" id="'+id+'">'+value.toUpperCase()+'</span></small></div><input aria-label="'+name+'" type="color" value="'+value+'" oninput="'+handler+'" onchange="render()"></div>';
 return '<div class="card appearance-card"><div class="appearance-sample"><div class="sample-aa">Aa</div><div class="sample-body"><h3>Hari yang lebih rapi.</h3><small>'+esc(font.name)+' · '+p.textPt+' pt</small></div><div class="sample-cta">'+glyph('Check')+'</div></div>'
 +'<div><div class="appearance-title"><h3>Jenis font</h3><small>Offline</small></div><div class="font-grid" style="margin-top:9px">'+fontCatalog.map(f=>'<button type="button" class="font-choice '+(p.font===f.id?'active':'')+'" aria-pressed="'+(p.font===f.id)+'" onclick="chooseFont(\''+f.id+'\')"><span class="font-aa" style="font-family:'+esc(f.family)+'">Aa</span><span class="font-name" style="font-family:'+esc(f.family)+'">'+esc(f.name)+'</span><span class="font-check">'+(p.font===f.id?glyph('CircleCheck'):'')+'</span></button>').join('')+'</div></div>'
 +'<div class="row between"><h3>Ukuran tulisan</h3><div class="pt-control"><button aria-label="Perkecil" '+(p.textPt===10?'disabled':'')+' onclick="chooseFontSize('+(p.textPt-1)+')">−</button><output>'+p.textPt+' pt</output><button aria-label="Perbesar" '+(p.textPt===16?'disabled':'')+' onclick="chooseFontSize('+(p.textPt+1)+')">+</button></div></div>'
 +'<div class="softline"></div><div><div class="appearance-title"><h3>Mode layar</h3>'+glyph('Palette')+'</div><div class="tabs" style="margin:9px 0 0">'+['light','dark','system'].map((s,i)=>'<button class="tab '+(p.mode===s?'active':'')+'" onclick="state.prefs.mode=\''+s+'\';redraw()">'+glyph(['Sun','MoonStar','Monitor'][i])+' '+['Terang','Gelap','Sistem'][i]+'</button>').join('')+'</div></div>'
 +'<div><h3>Tema warna</h3><div class="theme-grid" style="margin-top:9px">'+themeCatalog.map(t=>'<button class="theme-card '+(p.theme===t.id?'active':'')+'" aria-pressed="'+(p.theme===t.id)+'" onclick="chooseTheme(\''+t.id+'\')"><div class="theme-sample" style="--sample-bg:'+t.bg+';--sample-accent:'+t.accent+'"><div></div><div></div><div></div></div><div class="theme-name">'+t.name+(p.theme===t.id?glyph('CircleCheck'):'')+'</div></button>').join('')+'</div></div>'
 +'<div class="softline"></div><div><div class="appearance-title" style="margin-bottom:9px"><h3>Warna sendiri</h3>'+link('Reset warna','resetAppearanceColors()')+'</div>'
 +colorRow('Warna utama','Tombol & ikon','accentValue',c.raw,'setAccent(this.value,false)',true)
 +colorRow('Latar aplikasi','Layar utama','bgValue',c.bg,"setCustomColor('customBg',this.value)")
 +colorRow('Warna kartu','Panel & formulir','surfaceValue',c.surface,"setCustomColor('customSurface',this.value)")
 +'<small>Kontras teks disesuaikan otomatis. Kartu diselaraskan dengan tingkat terang/gelap latar. Pilih tema lagi atau Reset warna untuk kembali ke palet.</small></div></div>';
}
function scrollAppTop(){let screen=$('#deviceScreen');if(screen)screen.scrollTop=0;scrollTo({top:0,behavior:'instant'})}
function lockAppScroll(locked){document.body.style.overflow=locked?'hidden':'';let screen=$('#deviceScreen');if(screen)screen.style.overflowY=locked?'hidden':''}
function go(p){page=p;closeModal();render();scrollAppTop()}
function switchPreview(mode){
 previewMode=mode==='full'?'full':'mock';document.body.classList.toggle('preview-full',previewMode==='full');
 for(let [id,v] of [['previewMock','mock'],['previewFull','full']]){let b=$('#'+id);if(b){b.classList.toggle('active',v===previewMode);b.setAttribute?.('aria-pressed',String(v===previewMode))}}
}
function openAppearance(){
 if(!state.prefs.onboarded){openOnboarding(false);return}
 closeModal();go('settings');let section=$('#appearanceAnchor');section?.scrollIntoView?.({block:'start',behavior:'smooth'});
}
