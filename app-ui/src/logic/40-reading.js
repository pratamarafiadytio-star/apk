// Nadi v0.5: personal modules and shared local-data workflows.
const v5moods=[['😄','Sangat senang','#63A67B'],['🙂','Senang','#93B76C'],['😐','Biasa','#C9A653'],['😴','Lelah','#7F98BD'],['😣','Stres','#C99063'],['😢','Sedih','#B67EA6']];
const triggerDefaults=['Pekerjaan','Keluarga','Keuangan','Kesehatan','Belajar','Istirahat','Lainnya'];
const templateDefaults=[
 {id:'gratitude',title:'Tiga hal yang disyukuri',body:'Tiga hal yang aku syukuri:\n1. \n2. \n3. '},
 {id:'eval',title:'Evaluasi hari ini',body:'Apa yang berjalan baik?\n\nApa yang bisa diperbaiki?\n\nPelajaran hari ini:\n'},
 {id:'reflect',title:'Refleksi diri',body:'Apa yang kurasakan?\n\nApa yang kubutuhkan?\n\nHal yang ingin aku ubah:\n'},
 {id:'achieve',title:'Pencapaian hari ini',body:'Hal yang berhasil kuselesaikan:\n\nLangkah kecil yang membuatku bangga:\n'},
 {id:'tomorrow',title:'Rencana hari esok',body:'Prioritas besok:\n1. \n2. \n3. \n\nPersiapan:\n'}
];
const goalSourcesV5=[...sources,['finance_income','Pemasukan tercatat'],['finance_expense','Pengeluaran tercatat']];
const goalCatsV5=['Keuangan','Karier','Pendidikan','Kesehatan','Pribadi','Ibadah','Lainnya'];
const standardPrayers=prayer.filter(x=>x!=='I’tikaf');
const nightPrayers=['I’tikaf','Qiyamul Lail','Doa & dzikir malam'];
const charityTypes=['Sedekah subuh','Berbagi takjil','Sedekah lainnya','Zakat fitrah','Zakat maal'];
let readView='Ringkasan',readSearch='',readSort='Terbaru',authorSearch='',authorFilter='',readingYear=YEAR,readingMonth=TODAY.slice(0,7);
let journalView='Hari ini',journalMonth=TODAY.slice(0,7),journalQuery='',journalFrom='',journalTo='',journalUnlockFailures=0,journalLockUntil=0;
let goalsYear=YEAR,goalsFilter='Semua',goalsCat='',goalsSearch='',goalsSort='Prioritas',goalView='Target';
let ramFilter='Semua',ramSearch='',reminderFilter='Semua';
const V5Sum=(a,f)=>a.reduce((s,x)=>s+num(f(x)),0);
const cleanText=v=>String(v??'').trim();
const keyText=v=>cleanText(v).toLocaleLowerCase('id-ID');
const fmtN=v=>new Intl.NumberFormat('id-ID',{maximumFractionDigits:2}).format(num(v));
const validISO=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!Number.isNaN(new Date(d+'T12:00:00').valueOf())&&dateISO(new Date(d+'T12:00:00'))===d;
function checkDate(d,opts={}){req(validISO(d),'Tanggal tidak valid.');if(opts.past)req(d<=TODAY,'Tanggal mendatang belum dapat dicatat.');if(opts.min)req(d>=opts.min,'Tanggal sebelum periode dimulai.');if(opts.max)req(d<=opts.max,'Tanggal di luar periode.');return d}
function v5Action(fn,...args){return esc(fn+'('+args.map(x=>JSON.stringify(x)).join(',')+')')}
function v5Btn(label,fn,args=[],cls='small secondary'){return '<button type="button" class="btn '+cls+'" onclick="'+v5Action(fn,...args)+'">'+esc(label)+'</button>'}
function v5Link(label,fn,...args){
 const edit=label.startsWith('Edit');
 return '<button type="button" class="link'+(edit?' edit-action':'')+'" onclick="'+v5Action(fn,...args)+'">'+(edit?glyph('Pencil'):'')+esc(label)+'</button>';
}
function v5Tabs(items,active,fn){return '<div class="v5-tabs" role="tablist">'+items.map(t=>'<button type="button" role="tab" aria-selected="'+(active===t)+'" class="v5-tab '+(active===t?'active':'')+'" onclick="'+v5Action(fn,t)+'">'+esc(t)+'</button>').join('')+'</div>'}
function v5Pill(s,cls='neutral'){return '<span class="pill '+cls+'">'+esc(s)+'</span>'}
function v5Metric(label,value,sub=''){return '<div class="card mini v5-metric"><small>'+esc(label)+'</small><div class="metric">'+esc(value)+'</div>'+(sub?'<small>'+esc(sub)+'</small>':'')+'</div>'}
function v5Metrics(items){return '<div class="grid2 v5-metrics">'+items.map(x=>v5Metric(...x)).join('')+'</div>'}
function v5Search(id,value,placeholder,handler){return '<label class="v5-search">'+'<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>'+'<input type="search" id="'+id+'" aria-label="'+esc(placeholder)+'" placeholder="'+esc(placeholder)+'" value="'+esc(value)+'" oninput="'+handler+'(this.value)"></label>'}
function v5Select(label,value,items,fn){return '<label class="field v5-filter">'+esc(label)+'<select onchange="'+fn+'(this.value)">'+items.map(o=>{let [v,l]=Array.isArray(o)?o:[o,o];return '<option value="'+esc(v)+'" '+(String(v)===String(value)?'selected':'')+'>'+esc(l)+'</option>'}).join('')+'</select></label>'}
function v5Years(preferred,extra=[]){return [...new Set([YEAR,Number(preferred),...extra.map(Number)].filter(n=>Number.isInteger(n)&&n>=1900&&n<=2200))].sort((a,b)=>b-a).map(y=>[y,String(y)])}
function v5List(items,none){return '<div class="stack">'+(items.join('')||'<div class="card">'+empty(none)+'</div>')+'</div>'}
function v5BarChart(values,labels,unit='',colors=[]){let mx=Math.max(1,...values.map(x=>Math.abs(x)));return '<div class="v5-chart" role="img" aria-label="'+esc(labels.map((l,i)=>l+': '+fmtN(values[i])+' '+unit).join(', '))+'">'+values.map((v,i)=>'<div class="v5-bar-col" title="'+esc(labels[i]+': '+fmtN(v)+' '+unit)+'"><span class="v5-bar-value">'+(v?esc(fmtN(v)):'·')+'</span><div class="v5-bar-track"><i style="height:'+Math.max(v?5:0,Math.abs(v)/mx*100)+'%;background:'+safeColor(colors[i],'#427D62')+'"></i></div><small>'+esc(labels[i])+'</small></div>').join('')+'</div>'}
function v5MonthDates(month){let f=month+'-01',n=new Date(+month.slice(0,4),+month.slice(5,7),0).getDate();return validISO(f)?range(n).map(i=>shift(f,i)):[]}
function v5ShiftMonth(month,delta){let d=new Date(month+'-01T12:00:00');d.setMonth(d.getMonth()+delta);return dateISO(d).slice(0,7)}
function v5Calendar(month,selected,cell,handler,changeMonth){let dates=v5MonthDates(month),lead=dates.length?(new Date(dates[0]+'T12:00').getDay()+6)%7:0;return '<div class="card"><div class="row between"><button class="round" aria-label="Bulan sebelumnya" onclick="'+v5Action(changeMonth,-1)+'">'+glyph('ChevronLeft')+'</button><h3>'+fmt(month+'-01',{month:'long',year:'numeric'})+'</h3><button class="round" aria-label="Bulan selanjutnya" onclick="'+v5Action(changeMonth,1)+'">'+glyph('ChevronRight')+'</button></div><div class="v5-calendar">'+['Sen','Sel','Rab','Kam','Jum','Sab','Min'].map(s=>'<small>'+s+'</small>').join('')+range(lead).map(()=>'<span></span>').join('')+dates.map(d=>{let v=cell(d);return '<button class="v5-date '+(d===selected?'selected':'')+(v?' filled':'')+'" aria-label="'+esc(d+(v?' '+v.label:''))+'" onclick="'+v5Action(handler,d)+'"><b>'+Number(d.slice(-2))+'</b><span>'+esc(v?.icon||'')+'</span></button>'}).join('')+'</div></div>'}
function v5SetList(id,html){let el=$('#'+id);if(el)el.innerHTML=html}
let genreFilter='',bookGrouping='genre';
const standardGenres=['Fiksi','Nonfiksi','Fantasi','Romansa','Misteri','Thriller','Sejarah','Biografi','Bisnis','Sains','Pengembangan diri','Komik','Puisi','Religi'];
function uniqueGenres(names){
 const genres=new Map();
 for(const raw of names){
  const name=cleanText(raw);
  if(name&&!genres.has(keyText(name)))genres.set(keyText(name),name);
 }
 return [...genres.values()];
}
function bookGenres(){return uniqueGenres([...standardGenres,...state.books.flatMap(b=>b.genres)])}
function genreFields(b,genres){
 const selected=new Set(b?.genres.map(keyText));
 const options=genres.map(name=>'<option translate="no" value="'+esc(name)+'"'+(selected.has(keyText(name))?' selected':'')+'>'+esc(name)+'</option>').join('');
 return '<label class="field">Genre · pilih satu atau lebih<select name="genres" multiple>'+options+'</select></label>'+
  field('Genre lainnya (pisahkan dengan koma)','customGenres','','text','maxlength="160"');
}
function genreTags(b){
 return b.genres.length?'<div class="book-genres">'+b.genres.map(g=>'<span>'+esc(g)+'</span>').join('')+'</div>':'';
}
function setGenreFilter(v){genreFilter=v;render()}
function setBookGrouping(v){bookGrouping=v;render()}
function bookChart(){
 const genre=bookGrouping==='genre',counts=new Map();
 for(const b of state.books){
  const names=genre?(b.genres.length?b.genres:['Tanpa genre']):[authorOf(b)?.name||'Penulis belum dipilih'];
  for(const name of names){
   const key=keyText(name);
   if(!counts.has(key))counts.set(key,{name,count:0});
   counts.get(key).count++;
  }
 }
 const rows=[...counts.values()].sort((a,b)=>b.count-a.count);
 return section('Komposisi koleksi','<div class="card stack">'+
  v5Select('Kelompokkan berdasarkan',bookGrouping,[['genre','Genre'],['author','Penulis']],'setBookGrouping')+
  (rows.map(({name,count})=>'<div><div class="row between"><span>'+esc(name)+'</span><b>'+count+'</b></div>'+bar(pct(count,state.books.length))+'</div>').join('')||empty('Belum ada buku.'))+
  (genre&&rows.length?'<small>Setiap buku dihitung sekali untuk tiap genre yang dipilih.</small>':'')+'</div>');
}
function editFavorites(){
 const choices=[['','—'],...state.books.map(b=>[b.id,b.title+(authorOf(b)?' · '+authorOf(b).name:'')])];
 form('3 buku favorit',range(3).map(i=>sel('Favorit #'+(i+1),'rank'+i,choices,state.favoriteBooks[i])).join(''),v=>{
  const ids=range(3).map(i=>v['rank'+i]).filter(Boolean);
  req(new Set(ids).size===ids.length,'Pilih buku yang berbeda di setiap posisi.');
  state.favoriteBooks=ids;
 });
}
function favoriteShelf(){
 const favorites=state.favoriteBooks.map(id=>state.books.find(b=>b.id===id)).filter(Boolean);
 return section('3 buku favorit',favorites.length?'<div class="card favorite-shelf">'+favorites.map((b,i)=>
  '<button onclick="'+v5Action('bookDetailsV5',b.id)+'">'+bookCoverV5(b)+'<small>#'+(i+1)+'</small><b translate="no">'+esc(b.title)+'</b></button>').join('')+'</div>':
  '<div class="card"><small>Pilih hingga tiga buku dari koleksi.</small></div>',state.books.length?v5Link('Pilih favorit','editFavorites'):'');
}
function v5Migrate(){
 state.favoriteBooks=[...new Set(Array.isArray(state.favoriteBooks)?state.favoriteBooks:[])].filter(id=>state.books.some(b=>b.id===id)).slice(0,3);
 state.journalMeta=state.journalMeta||{};let jm=state.journalMeta;
 jm.triggers=Array.isArray(jm.triggers)?[...new Set([...triggerDefaults,...jm.triggers.map(cleanText).filter(Boolean)])]:[...triggerDefaults];
 jm.templates=Array.isArray(jm.templates)?jm.templates:[];state.reminders=Array.isArray(state.reminders)?state.reminders:[];
 for(let b of state.books){
  b.genres=uniqueGenres(Array.isArray(b.genres)?b.genres:[b.genre]);
  b.notes=Array.isArray(b.notes)?b.notes:[];b.notes.forEach(n=>{if(!n.id)n.id=id();n.type=n.type||(n.quote?'Kutipan':'Catatan bab');n.chapter=n.chapter||'';n.date=n.date||b.start||b.finish||TODAY});
  if(!Array.isArray(b.progressHistory)){let d=b.finish||b.start||TODAY;b.progressHistory=num(b.current)>0?[{id:id(),date:d,from:0,to:num(b.current),delta:num(b.current),legacy:true}]:[]}
  b.updated=b.updated||b.finish||b.start||TODAY;
 }
 for(let j of Object.values(state.journals)){j.text=String(j.text||'');j.tags=Array.isArray(j.tags)?j.tags:[];if(!Number.isInteger(j.mood)||j.mood<0||j.mood>5)j.mood=-1;for(let t of j.tags)if(!jm.triggers.includes(t))jm.triggers.push(t)}
 for(let g of state.goals){g.year=Number(g.year)||YEAR;g.initial=g.initial===undefined?0:num(g.initial);g.description=g.description||'';g.category=g.category||(['saving','investment','finance_income','finance_expense'].includes(g.source)?'Keuangan':g.source==='reading'?'Pendidikan':'Pribadi');g.unit=g.unit||(['saving','investment','finance_income','finance_expense'].includes(g.source)?'Rp':g.source==='reading'?'buku':g.source==='quran'?'halaman':'kali');g.priority=g.priority||'Sedang';g.due=g.due||String(g.year)+'-12-31';g.milestones=Array.isArray(g.milestones)?g.milestones:[];for(let m of g.milestones){if(!m.id)m.id=id();m.period=m.period||'Bebas';m.target=num(m.target)||1;m.value=m.value===undefined?(m.done?m.target:0):num(m.value);m.done=m.value>=m.target;m.completedAt=m.completedAt||''}}
 for(let [year,r] of Object.entries(state.ramadan.years)){
  r.start=r.start||'';r.days=[29,30].includes(+r.days)?+r.days:30;r.target=Math.max(1,num(r.target)||1);r.mushafPages=Math.max(1,num(r.mushafPages)||604);r.logs=r.logs||{};r.custom=r.custom||[];r.tilawah=Array.isArray(r.tilawah)?r.tilawah:[];
  for(let [d,l] of Object.entries(r.logs)){l.checks=Array.isArray(l.checks)?l.checks:[];l.prayerMeta=l.prayerMeta||{};l.night=l.night||[];if(l.checks.includes('I’tikaf')&&!l.night.includes('I’tikaf'))l.night.push('I’tikaf');l.checks=l.checks.filter(x=>x!=='I’tikaf');l.reason=l.reason||'';if(l.needsQadha===undefined)l.needsQadha=['Tidak puasa','Batal'].includes(l.fast)?'yes':'no';l.qadhaDate=l.qadhaDate||'';l.nightNote=l.nightNote||'';l.dua=l.dua||''}
  r.tilawah.forEach(t=>{if(!t.id)t.id=id();t.unit=t.unit||'halaman';t.quantity=t.quantity??num(t.pages);t.slot=t.slot||'Bebas'});
  if(!Array.isArray(r.charities)){r.charities=[];for(let [d,l] of Object.entries(r.logs))if(num(l.amount)>0)r.charities.push({id:id(),type:'Sedekah lainnya',date:r.start?shift(r.start,+d-1):'',day:+d,amount:num(l.amount),wallet:'',txId:'',note:'Data versi lama — kaitan transaksi tidak tersedia',legacy:true});if(num(r.zakatAmount)>0)r.charities.push({id:id(),type:'Zakat fitrah',date:'',day:0,amount:num(r.zakatAmount),wallet:'',txId:'',note:'Data versi lama',legacy:true})}
 }
 if(!state.ramadan.years[state.ramadan.active])state.ramadan.active=Object.keys(state.ramadan.years)[0]||'1448';
 if(!state.ramadan.years[state.ramadan.active])state.ramadan.years[state.ramadan.active]={days:30,target:1,mushafPages:604,start:'',logs:{},tilawah:[],charities:[],custom:[],reflection:''};
}
function v5AfterChange(){v5Migrate();redraw()}
function setReadView(v){readView=v;render()}
function setReadSearch(v){readSearch=v;v5SetList('readResults',bookListV5())}
function setReadSort(v){readSort=v;render()}
function setReadYear(v){readingYear=+v;render()}
function setReadMonth(v){if(/^\d{4}-\d{2}$/.test(v)){readingMonth=v;render()}}
function setAuthorSearch(v){authorSearch=v;v5SetList('authorResults',authorListV5())}
function filterAuthorV5(i){authorFilter=i;genreFilter='';readView='Koleksi';bookFilter='Semua';readSearch='';render()}
function authorOf(b){return state.authors.find(a=>a.id===b.author)}
function readingTotals(year=readingYear,month=readingMonth){
 let h=state.books.flatMap(b=>(b.progressHistory||[]).map(x=>({...x,book:b.title}))),monthNet=V5Sum(h.filter(x=>x.date?.startsWith(month)),x=>x.delta),yearNet=V5Sum(h.filter(x=>x.date?.startsWith(String(year))),x=>x.delta);
 return {all:state.books.length,finished:state.books.filter(b=>b.status==='Selesai').length,reading:state.books.filter(b=>b.status==='Sedang baca').length,wish:state.books.filter(b=>b.status==='Wishlist').length,pages:V5Sum(state.books,b=>b.current),monthNet,yearNet,yearFinished:state.books.filter(b=>b.status==='Selesai'&&b.finish?.startsWith(String(year))).length,monthFinished:state.books.filter(b=>b.status==='Selesai'&&b.finish?.startsWith(month)).length,yearMonths:range(12).map(i=>V5Sum(h.filter(x=>x.date?.startsWith(year+'-'+String(i+1).padStart(2,'0'))),x=>x.delta)),history:h.sort((a,b)=>String(b.date).localeCompare(String(a.date)))}
}
function bookCoverUrl(b){return /^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(b.cover||'')?b.cover:''}
function bookCoverV5(b,large=false){let url=bookCoverUrl(b);return '<div class="v5-cover '+(large?'large':'')+'">'+(url?'<img src="'+esc(url)+'" alt="Sampul '+esc(b.title)+'">':'<span>'+glyph('BookOpen')+'</span><b>'+esc(b.title.slice(0,32))+'</b>')+'</div>'}
function bookStatusV5(s){return ({'Wishlist':'Wishlist','Sedang baca':'Currently reading','Selesai':'Finished'})[s]||s}
function bookCardV5(b){let progress=pct(b.current,b.pages),a=authorOf(b);return '<div class="card v5-book"><div class="row v5-book-row">'+bookCoverV5(b)+'<div class="grow"><div class="d-flex" style="gap:5px">'+v5Pill(bookStatusV5(b.status),b.status==='Selesai'?'':'neutral')+(b.rating>0?v5Pill('★ '+b.rating+'/5'):'')+'</div><button class="v5-title-button" onclick="'+v5Action('bookDetailsV5',b.id)+'"><h3 translate="no">'+esc(b.title)+'</h3></button><small>'+esc(a?.name||'Penulis belum dipilih')+'</small>'+genreTags(b)+'<div class="row between" style="margin-top:8px"><small>'+fmtN(b.current)+' / '+fmtN(b.pages)+' hal.</small><b>'+progress+'%</b></div>'+bar(progress)+'</div></div><div class="v5-actions">'+v5Btn('Progres','bookProgress',[b.id]) +v5Link('Detail','bookDetailsV5',b.id)+v5Link('Edit','editBook',b.id)+'</div></div>'}
function bookListV5(){let list=state.books.filter(b=>(!genreFilter||b.genres.some(g=>keyText(g)===genreFilter))&&(bookFilter==='Semua'||b.status===bookFilter)&&(!authorFilter||b.author===authorFilter)&&keyText(b.title+' '+(authorOf(b)?.name||'')).includes(keyText(readSearch)));if(readSort==='Judul A–Z')list.sort((a,b)=>a.title.localeCompare(b.title,'id'));else if(readSort==='Progres')list.sort((a,b)=>pct(b.current,b.pages)-pct(a.current,a.pages));else list.sort((a,b)=>String(b.updated).localeCompare(String(a.updated)));return v5List(list.map(bookCardV5),'Tidak ada buku yang sesuai. Tambahkan buku atau ubah filter.')}
function authorListV5(){let list=state.authors.filter(a=>keyText(a.name+' '+a.country+' '+a.bio).includes(keyText(authorSearch))).sort((a,b)=>a.name.localeCompare(b.name,'id'));return v5List(list.map(a=>'<div class="card"><div class="row">'+icon('BookHeart')+'<div class="grow"><h3 translate="no">'+esc(a.name)+'</h3><small>'+esc(a.country||'Negara belum diisi')+' · '+state.books.filter(b=>b.author===a.id).length+' buku</small></div>'+v5Link('Edit','editAuthor',a.id)+'</div>'+(a.bio?'<p class="muted v5-prose" translate="no">'+esc(a.bio)+'</p>':'')+'<div class="v5-actions">'+v5Btn('Lihat koleksi','filterAuthorV5',[a.id])+'</div></div>'),'Belum ada penulis yang cocok.')}
function reading(){
 if(genreFilter&&!state.books.some(b=>b.genres.some(g=>keyText(g)===genreFilter)))genreFilter='';
 let t=readingTotals(),body='';
 if(readView==='Ringkasan')body='<div class="hero v5-module-hero"><div class="row between"><small>Perjalanan membaca</small>'+glyph('BookOpen')+'</div><div class="big">'+fmtN(t.pages)+' <span style="font-size:15px">halaman</span></div><small>'+t.finished+' dari '+t.all+' buku selesai</small><div class="bar cream"><i style="width:'+pct(t.finished,t.all)+'%"></i></div></div>'+v5Metrics([['Koleksi',t.all],['Selesai',t.finished],['Sedang dibaca',t.reading],['Wishlist',t.wish]])+favoriteShelf()+bookChart()+section('Statistik membaca','<div class="card stack"><div class="grid2">'+v5Select('Tahun',readingYear,v5Years(readingYear,t.history.map(h=>h.date?.slice(0,4))),'setReadYear')+'<label class="field">Bulan<input type="month" value="'+readingMonth+'" onchange="setReadMonth(this.value)"></label></div><div class="grid2"><div><small>Halaman bulan ini</small><div class="metric">'+fmtN(t.monthNet)+'</div><small>'+t.monthFinished+' buku selesai</small></div><div><small>Halaman tahun '+readingYear+'</small><div class="metric">'+fmtN(t.yearNet)+'</div><small>'+t.yearFinished+' buku selesai</small></div></div>'+v5BarChart(t.yearMonths,['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'],'halaman')+'<small>Perubahan bersih halaman per bulan. Data lama yang belum punya riwayat ditempatkan pada tanggal mulai/selesai terdahulu.</small></div>')+section('Sedang dibaca',v5List(state.books.filter(b=>b.status==='Sedang baca').slice(0,3).map(bookCardV5),'Belum ada buku sedang dibaca.'),v5Link('Koleksi','setReadView','Koleksi'))+section('Target membaca',v5List(state.goals.filter(g=>g.source==='reading'&&g.year===readingYear).map(g=>'<div class="card"><h3 translate="no">'+esc(g.title)+'</h3><div class="row between"><small>'+fmtN(goalValue(g))+' / '+fmtN(g.target)+' '+esc(g.unit)+'</small><b>'+goalPctV5(g)+'%</b></div>'+bar(goalPctV5(g))+'</div>'),'Buat target buku di Goals Tahunan.'),v5Link('Goals','go','goals'));
 else if(readView==='Koleksi')body=favoriteShelf()+'<div class="card stack v5-top">'+v5Search('bookSearch',readSearch,'Cari buku atau penulis','setReadSearch')+'<div class="grid2">'+v5Select('Status',bookFilter,[['Semua','Semua'],['Wishlist','Wishlist'],['Sedang baca','Currently reading'],['Selesai','Finished']],'setBookFilter')+v5Select('Urutkan',readSort,['Terbaru','Judul A–Z','Progres'],'setReadSort')+'</div>'+v5Select('Genre',genreFilter,[['','Semua genre'],...uniqueGenres(state.books.flatMap(b=>b.genres)).map(g=>[keyText(g),g])],'setGenreFilter')+(authorFilter?v5Btn('Hapus filter penulis','filterAuthorV5',[''],'outline full'):'')+'</div><div id="readResults" class="v5-top">'+bookListV5()+'</div>';
 else if(readView==='Penulis')body='<div class="card stack">'+v5Search('authorSearch',authorSearch,'Cari nama, negara, bio','setAuthorSearch')+v5Btn('+ Tambah penulis','editAuthor',[],'full')+'</div><div id="authorResults" class="v5-top">'+authorListV5()+'</div>';
 else body='<div class="card"><h3>Riwayat halaman</h3><small>Perubahan bersih progres, termasuk koreksi.</small></div><div class="v5-top">'+v5List(t.history.map(h=>'<div class="card row">'+icon('BookOpen')+'<div class="grow"><h3>'+esc(h.book)+'</h3><small>'+fmt(h.date)+' · '+h.from+' → '+h.to+(h.legacy?' · data lama':'')+'</small></div><b class="'+(h.delta<0?'negative':'positive')+'">'+(h.delta>0?'+':'')+fmtN(h.delta)+'</b></div>'),'Belum ada aktivitas membaca.')+'</div>';
 return hdr('Reading Tracker','Buku, catatan, dan jejak membaca.',v5Btn('+ Buku','editBook',[],'small'))+v5Tabs(['Ringkasan','Koleksi','Penulis','Riwayat'],readView,'setReadView')+body+'<div class="v5-export">'+v5Btn('Ekspor laporan PDF','personalReportForm',['reading'],'outline full')+'</div>'
}
function editAuthor(i){let a=state.authors.find(x=>x.id===i),count=state.books.filter(b=>b.author===i).length;form(a?'Edit penulis':'Tambah penulis',field('Nama lengkap','name',a?.name||'','text','required maxlength="120"')+field('Negara asal','country',a?.country||'','text','maxlength="80"')+area('Biografi singkat','bio',a?.bio||'')+(a&&count?'<div class="notice">Jika penulis dihapus, '+count+' buku tetap ada tanpa tautan penulis.</div>':''),v=>{let name=cleanText(v.name);req(name,'Isi nama penulis.');req(!state.authors.some(x=>x.id!==i&&keyText(x.name)===keyText(name)),'Penulis sudah terdaftar.');let val={name,country:cleanText(v.country),bio:cleanText(v.bio)};if(a)Object.assign(a,val);else state.authors.push({id:id(),...val})},a?()=>{state.books.forEach(b=>{if(b.author===i)b.author=''});state.authors=state.authors.filter(x=>x.id!==i);if(authorFilter===i)authorFilter=''}:null)}
function authorSuggestV5(value){let q=keyText(value),a=state.authors.filter(x=>!q||keyText(x.name).includes(q)).slice(0,6);let html=a.map(x=>'<button type="button" class="v5-suggestion" onclick="'+v5Action('chooseBookAuthorV5',x.id)+'">'+esc(x.name)+' <small>'+esc(x.country||'')+'</small></button>').join('');if(q&&!state.authors.some(x=>keyText(x.name)===q))html+='<button type="button" class="v5-suggestion add" onclick="beginBookAuthorV5()">+ Buat penulis baru</button>';v5SetList('authorSuggestions',html)}
function chooseBookAuthorV5(i){let a=state.authors.find(x=>x.id===i);if(!a)return;$('#bookAuthorName').value=a.name;$('#bookNewAuthor').hidden=true;v5SetList('authorSuggestions','')}
function beginBookAuthorV5(){$('#bookNewAuthor').hidden=false;v5SetList('authorSuggestions','');$('#bookAuthorName').focus?.()}
function bookStatusChangeV5(input){
 const {status,start,finish,current,pages}=input.form.elements;
 if(input===start){
  delete start.dataset.auto;
  if(start.value&&status.value==='Wishlist')status.value='Sedang baca';
 }
 if(input===finish&&finish.value){
  status.value='Selesai';
  if(!start.value||start.dataset.auto&&start.value>finish.value)start.value=finish.value;
 }
 if(status.value==='Wishlist'){
  current.value='0';start.value='';finish.value='';
 }else{
  if(!start.value&&input===status){start.value=finish.value||TODAY;start.dataset.auto='1'}
  if(status.value==='Selesai'){
   if(pages.value)current.value=pages.value;
   if(!finish.value&&input===status)finish.value=TODAY;
  }else finish.value='';
 }
 [start,finish,status].forEach(refreshPickerButton);
}
function bookDateFields(b){
 const attrs='max="'+TODAY+'" onchange="bookStatusChangeV5(this)"';
 return '<div class="grid2">'+field('Tanggal mulai','start',b?.start||'','date',attrs)+
  field('Tanggal selesai','finish',b?.finish||'','date',attrs)+'</div><small>'+
  pickerText('Untuk bacaan lama, ketuk tanggal lalu nama bulan untuk memilih tahun.','For past reads, tap a date, then the month name to choose a year.')+'</small>'+
  '<div class="notice" id="bookDateNotice" role="status" hidden></div>';
}
function bookDateCorrections(b,start,finish,current){
 const history=b?.progressHistory||[],last=history.at(-1),changes=[];
 if(!last||!start||finish&&finish<start)return changes;
 for(const entry of history){
  let date=entry.date;
  if(entry===last&&current===num(b.current)){
   if(finish&&date===b.finish)date=finish;
   else if(!finish&&history.length===1&&date===b.start)date=start;
  }
  // Keep the order and page deltas when correcting a reading period.
  if(start!==b.start&&date<start)date=start;
  if(finish&&date>finish)date=finish;
  if(date!==entry.date)changes.push({entry,date});
 }
 return changes;
}
function coverFields(b){
 const url=b&&bookCoverUrl(b),tr=pickerText;
 return '<div class="book-upload"><div id="bookCoverPreview" class="v5-cover-preview">'+
  (url?'<img alt="Pratinjau sampul" src="'+esc(url)+'">':glyph('BookOpen'))+'</div>'+
  '<div class="book-upload-actions"><b>'+tr('Sampul buku','Book cover')+'</b><small>JPG, PNG, WebP · '+tr('maks. 15 MB','up to 15 MB')+'</small>'+
  '<button type="button" class="btn secondary small" onclick="this.form.elements.coverFile.click()">'+
  (url?tr('Ganti sampul','Change cover'):tr('Unggah sampul','Upload cover'))+'</button>'+
  '<input hidden name="coverFile" type="file" accept="image/jpeg,image/png,image/webp" onchange="bookPreviewV5(this)">'+
  '<button type="button" class="link negative" data-remove-cover '+(url?'':'hidden')+' onclick="clearBookCover(this.form)">Hapus sampul</button>'+
  '<input type="hidden" name="removeCover" value=""></div></div>';
}
function clearBookCover(form){
 form.elements.coverFile.value='';
 form.elements.removeCover.value='yes';
 $('#bookCoverPreview').innerHTML=glyph('BookOpen');
 form.querySelector('[data-remove-cover]').hidden=true;
 form.querySelector('.book-upload .btn').textContent=pickerText('Unggah sampul','Upload cover');
}
function bookPreviewV5(input){
 const f=input.files?.[0];
 if(!f)return;
 if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>=15*1024*1024){
  toast('Pilih JPG, PNG atau WebP maks. 15 MB.');input.value='';return;
 }
 const url=URL.createObjectURL(f),img=new Image();
 img.alt=pickerText('Pratinjau sampul','Cover preview');
 img.onload=img.onerror=()=>URL.revokeObjectURL(url);
 img.src=url;
 $('#bookCoverPreview').replaceChildren(img);
 input.form.elements.removeCover.value='';
 input.form.querySelector('[data-remove-cover]').hidden=false;
 input.form.querySelector('.book-upload .btn').textContent=pickerText('Ganti sampul','Change cover');
}
function bookChangeV5(b,current,date,legacy=false){
 const history=b.progressHistory??=[];
 const index=history.findIndex(h=>h.date>date);
 if(index!==-1){
  // A historical entry splits the next interval without changing the latest page.
  const next=history[index],from=next.from;
  if(from!==current){
   history.splice(index,0,{id:id(),date,from,to:current,delta:current-from,legacy});
   next.from=current;next.delta=next.to-current;
  }
 }else{
  const old=num(b.current);
  if(old!==current)history.push({id:id(),date,from:old,to:current,delta:current-old,legacy});
  b.current=current;
 }
 b.updated=TODAY;
}
function editBook(i){let b=state.books.find(x=>x.id===i),genres=bookGenres();
 let author='<label class="field">Penulis<input name="authorName" id="bookAuthorName" value="'+esc(authorOf(b||{})?.name||'')+'" placeholder="Ketik nama penulis" autocomplete="off" oninput="authorSuggestV5(this.value)" onfocus="authorSuggestV5(this.value)"></label><div id="authorSuggestions" class="v5-suggestions"></div><div id="bookNewAuthor" hidden>'+field('Negara penulis baru','authorCountry')+area('Bio penulis baru','authorBio')+'</div>';
 let status=sel('Status','status',[['Wishlist','Wishlist'],['Sedang baca','Currently reading'],['Selesai','Finished']],b?.status||'Wishlist','onchange="bookStatusChangeV5(this)"');
 form(b?'Edit buku':'Tambah buku',field('Judul buku','title',b?.title||'','text','required maxlength="200"')+author+genreFields(b,genres)+field('Total halaman','pages',b?.pages||'','number','min="1" max="1000000" required')+status+field('Halaman terakhir','current',b?.current||0,'number','min="0" max="1000000" required')+bookDateFields(b)+sel('Rating','rating',[[0,'Belum dirating'],[1,'★'],[2,'★★'],[3,'★★★'],[4,'★★★★'],[5,'★★★★★']],b?.rating||0)+area('Ulasan pribadi','review',b?.review||'')+coverFields(b),
 async v=>{let title=cleanText(v.title),pages=num(v.pages),current=num(v.current),status=v.status,start=v.start||'',finish=v.finish||'';req(title,'Isi judul buku.');req(Number.isInteger(pages)&&pages>0&&pages<=1000000&&Number.isInteger(current)&&current>=0&&current<=pages,'Jumlah halaman tidak valid.');req(['Wishlist','Sedang baca','Selesai'].includes(status),'Status tidak valid.');if(status==='Selesai'||current===pages){status='Selesai';current=pages;finish=finish||TODAY;start=start||finish}else if(status==='Sedang baca'||current>0){status='Sedang baca';start=start||TODAY;finish=''}else{start='';finish=''}if(start)checkDate(start,{past:true});if(finish){
  checkDate(finish,{past:true});
  req(finish>=start,pickerText('Tanggal selesai tidak boleh sebelum tanggal mulai.','Finish date cannot be before the start date.'));
 }
 const date=finish||(!b?.progressHistory?.length?start:TODAY)||TODAY;
 let existingAuthor=state.authors.find(x=>keyText(x.name)===keyText(v.authorName));let newName=cleanText(v.authorName);let authorId=existingAuthor?.id||'';let cover=v.removeCover?'':b?.cover||'';if(v.coverFile?.size){req(['image/jpeg','image/png','image/webp'].includes(v.coverFile.type),'Format sampul harus JPG, PNG atau WebP.');cover=await imageData(v.coverFile)}
 let target=b||{id:id(),notes:[],progressHistory:[],current:0};
 for(const change of bookDateCorrections(b,start,finish,current))change.entry.date=change.date;
 bookChangeV5(target,current,date);
 if(!authorId&&newName){authorId=id();state.authors.push({id:authorId,name:newName,country:cleanText(v.authorCountry),bio:cleanText(v.authorBio)})}
 const chosen=v.genres||[];
 const custom=cleanText(v.customGenres).split(',').map(g=>genres.find(name=>keyText(name)===keyText(g))||g);
 let obj={title,genres:uniqueGenres([...chosen,...custom]),pages,status,start,finish,author:authorId,rating:clamp(Math.round(num(v.rating)),0,5),review:cleanText(v.review),cover,updated:TODAY};Object.assign(target,obj);if(!b)state.books.push(target)
 },b?()=>state.books=state.books.filter(x=>x.id!==i):null);
 if(b?.progressHistory?.length){
  const entry=$('#entry'),notice=$('#bookDateNotice');
  const preview=()=>{
   const {start,finish,current}=entry.elements;
   const changes=bookDateCorrections(b,start.value,finish.value,num(current.value));
   notice.hidden=!changes.length;
   if(notice.hidden)return;
   const dates=[...new Set(changes.map(c=>c.date))].map(d=>fmt(d,{day:'numeric',month:'short',year:'numeric'})).join(', ');
   notice.textContent=pickerText(
    'Saat disimpan, '+changes.length+' catatan progres akan dipindahkan ke '+dates+'. Jumlah halaman tiap catatan tetap.',
    'Saving will move '+changes.length+(changes.length===1?' progress entry':' progress entries')+' to '+dates+'. Each page count stays the same.');
  };
  entry.addEventListener('change',preview);
  if(entry.elements)preview();
 }
}
function bookProgress(i){let b=state.books.find(x=>x.id===i);if(!b)return;form('Update progres membaca',field('Halaman terakhir','current',b.current,'number','min="0" max="'+b.pages+'" required')+field('Tanggal baca','date',TODAY,'date','required max="'+TODAY+'"')+'<div class="notice">Progres dapat dikoreksi ke halaman yang lebih kecil. Statistik mencatat perubahan bersih, bukan menjumlah halaman terakhir setiap kali.</div>',v=>{let n=num(v.current);req(Number.isInteger(n)&&n>=0&&n<=b.pages,'Halaman di luar total buku.');checkDate(v.date,{past:true});
 const historical=v.date<b.progressHistory.at(-1)?.date;
 bookChangeV5(b,n,v.date);
 if(!b.start||v.date<b.start)b.start=v.date;
 if(!historical){b.status=n===b.pages?'Selesai':'Sedang baca';b.finish=n===b.pages?v.date:''}})}
function bookDetailsV5(i){let b=state.books.find(x=>x.id===i);if(!b)return;let a=authorOf(b);sheet('Detail buku','<div class="card row">'+bookCoverV5(b,true)+'<div class="grow"><h2 translate="no">'+esc(b.title)+'</h2><small>'+esc(a?.name||'Penulis belum dipilih')+'</small>'+genreTags(b)+'<p class="v5-prose">'+bookStatusV5(b.status)+' · '+(b.rating?'★ '+b.rating+'/5':'Belum dirating')+'</p>'+bar(pct(b.current,b.pages))+'<small>'+fmtN(b.current)+' / '+fmtN(b.pages)+' halaman · '+pct(b.current,b.pages)+'%</small></div></div><div class="grid2 v5-top">'+v5Metric('Mulai',b.start?fmt(b.start):'—')+v5Metric('Selesai',b.finish?fmt(b.finish):'—')+'</div><div class="v5-actions">'+v5Btn('Update progres','bookProgress',[i])+v5Btn('Edit buku / rating','editBook',[i],'outline small')+'</div>'+section('Ulasan pribadi','<div class="card">'+(b.review?'<p class="v5-prose" translate="no">'+esc(b.review)+'</p>':empty('Belum ada ulasan.'))+'</div>')+section('Kutipan & catatan',v5List(b.notes.map(n=>noteCardV5(b,n)),'Belum ada kutipan atau catatan.'),v5Link('+ Tambah','addNote',i))+section('Aktivitas membaca',v5List([...b.progressHistory].reverse().map(h=>'<div class="card row"><div class="grow"><h3>'+fmt(h.date)+'</h3><small>'+h.from+' → '+h.to+' halaman'+(h.legacy?' · data lama':'')+'</small></div><b>'+(h.delta>0?'+':'')+fmtN(h.delta)+'</b></div>'),'Belum ada aktivitas.')))}
function bookNotes(i){bookDetailsV5(i)}
function noteCardV5(b,n){return '<div class="card"><div class="row between">'+v5Pill(n.type)+'<small>Hal. '+esc(n.page||'—')+'</small></div>'+(n.chapter?'<h3 class="v5-top">'+esc(n.chapter)+'</h3>':'')+(n.quote?'<blockquote class="v5-quote">'+esc(n.quote)+'</blockquote>':'')+(n.note?'<p class="v5-prose" translate="no">'+esc(n.note)+'</p>':'')+'<div class="row between"><small>'+fmt(n.date)+'</small>'+v5Link('Edit / hapus','addNote',b.id,n.id)+'</div></div>'}
function addNote(i,nid){let b=state.books.find(x=>x.id===i),n=b?.notes.find(x=>x.id===nid);if(!b)return;form(n?'Edit catatan':'Tambah kutipan / catatan',sel('Jenis','type',['Kutipan','Catatan bab','Ringkasan bab'],n?.type||'Kutipan')+field('Judul bab (opsional)','chapter',n?.chapter||'')+field('Nomor halaman','page',n?.page||'','number','min="1" max="'+b.pages+'" required')+field('Tanggal','date',n?.date||TODAY,'date','required')+area('Kutipan','quote',n?.quote||'')+area('Catatan / ringkasan','note',n?.note||''),v=>{let page=num(v.page);req(Number.isInteger(page)&&page>=1&&page<=b.pages,'Halaman tidak valid.');req(cleanText(v.quote)||cleanText(v.note),'Isi kutipan atau catatan.');checkDate(v.date,{past:true});let x={type:v.type,chapter:cleanText(v.chapter),page,date:v.date,quote:cleanText(v.quote),note:cleanText(v.note)};if(n)Object.assign(n,x);else b.notes.push({id:id(),...x})},n?()=>b.notes=b.notes.filter(x=>x.id!==nid):null)}
