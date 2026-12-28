const vm=require('vm'),fs=require('fs'),path=require('path'),assert=require('assert/strict'),{webcrypto}=require('crypto');
const html=fs.readFileSync(path.join(__dirname,'../../preview/index.html'),'utf8'),script=html.split('<script>')[1].split('</script>')[0];let store={},storageFail=false;
function session(){
 let nodes={};const style=()=>({values:{},setProperty(k,v){this.values[k]=v}});
 function classes(){let s=new Set();return{toggle(k,v){if(v===undefined)v=!s.has(k);if(v)s.add(k);else s.delete(k);return v},add:k=>s.add(k),remove:k=>s.delete(k),contains:k=>s.has(k)}}
 function get(selector){return nodes[selector]||(nodes[selector]={innerHTML:'',value:'',textContent:'',style:style(),classList:classes(),focus(){},setAttribute(k,v){this[k]=v},removeAttribute(){},addEventListener(){},scrollIntoView(){},querySelector(){return null},querySelectorAll(){return []}})}
 const ctx={console,crypto:webcrypto,TextEncoder,document:{querySelector:get,querySelectorAll(){return []},body:{style:style(),classList:classes()},documentElement:{style:style()},addEventListener(){},removeEventListener(){}},localStorage:{getItem:k=>store[k]||null,setItem(k,v){if(storageFail)throw Error('storage denied');store[k]=v},removeItem:k=>delete store[k]},navigator:{},location:{protocol:'file:'},matchMedia:()=>({matches:false,addEventListener(){}}),scrollTo(){},setTimeout:()=>1,clearTimeout(){},window:{},confirm:()=>true,FormData:class{constructor(entry){return Object.entries(entry.values||{})}}};
 vm.createContext(ctx);vm.runInContext(script,ctx);const q=s=>vm.runInContext(s,ctx),eq=(s,v)=>assert.equal(q(s),v);
 async function submit(values,amounts=[]){let e=get('#entry');e.values=values;e.querySelector=()=>null;e.querySelectorAll=()=>amounts.map(c=>({name:c.name,value:c.value,required:true,dataset:{min:c.min??'0'}}));await e.onsubmit({preventDefault(){}});return get('#formError').textContent}
 return {q,eq,get,submit,ctx};
}
(async()=>{
 let a=session();
 // The mock has no dialog DOM. Simulate selecting Delete in the confirmation sheet.
 a.q("confirmRemoval=(trigger,remove)=>{remove();save();closeModal();render()}");a.q("obGoto(2);obName='Rafi Test';obChoice='keep';finishOnboarding(false);go('reading')");
 assert.match(a.get('#main').innerHTML,/Statistik membaca/);a.eq('readingTotals().pages',380);a.eq('state.books[0].progressHistory.length',1);
 // Author master and new author from inside the book form.
 a.q("setReadView('Penulis');editAuthor()");assert.equal(await a.submit({name:'Penulis Uji',country:'Indonesia',bio:'Profil penulis'}),'');a.eq("state.authors.at(-1).name",'Penulis Uji');
 a.q("globalThis.authorId=state.authors.at(-1).id;editAuthor(authorId)");assert.equal(await a.submit({name:'Penulis Uji Baru',country:'Indonesia',bio:'Bio edit'}),'');
 a.q("editBook()");assert.match(a.get('#modal').innerHTML,/authorSuggestions/);a.q("authorSuggestV5('Penulis Uji')");assert.match(a.get('#authorSuggestions').innerHTML,/Penulis Uji Baru/);
 assert.match(a.get('#modal').innerHTML,/<select name="genres" multiple>/);
 assert.equal(await a.submit({title:'Buku test',genres:['Fiksi','Fantasi'],customGenres:'Fantasi, Fabel',authorName:'Penulis Baru Langsung',authorCountry:'Indonesia',authorBio:'Bio baru',pages:'200',current:'0',status:'Wishlist',start:'',finish:'',rating:'0',review:''}),'');
 a.q("globalThis.bid=state.books.at(-1).id");a.eq("authorOf(state.books.at(-1)).name",'Penulis Baru Langsung');
 a.q("bookProgress(bid)");assert.equal(await a.submit({current:'60',date:a.q('TODAY')}),'');
 a.eq("state.books.find(b=>b.id===bid).status",'Sedang baca');
 a.q("bookProgress(bid)");await a.submit({current:'50',date:a.q('TODAY')});a.eq("state.books.find(b=>b.id===bid).progressHistory.at(-1).delta",-10);
 a.q("bookProgress(bid)");await a.submit({current:'200',date:a.q('TODAY')});a.eq("state.books.find(b=>b.id===bid).status",'Selesai');a.eq("state.books.find(b=>b.id===bid).finish",a.q('TODAY'));a.eq("state.books.find(b=>b.id===bid).progressHistory.reduce((s,h)=>s+h.delta,0)",200);
 a.q("addNote(bid)");await a.submit({type:'Ringkasan bab',chapter:'Bab 1',page:'10',date:a.q('TODAY'),quote:'Kutipan test',note:'Ringkasan pribadi'});
 a.q("globalThis.nid=state.books.find(b=>b.id===bid).notes.at(-1).id;addNote(bid,nid)");await a.submit({type:'Catatan bab',chapter:'Bab 2',page:'20',date:a.q('TODAY'),quote:'',note:'Edit ringkasan'});a.eq("state.books.find(b=>b.id===bid).notes[0].note",'Edit ringkasan');
 a.q("addNote(bid,nid)");a.get('#deleteEntry').onclick({currentTarget:a.get('#deleteEntry')});a.eq("state.books.find(b=>b.id===bid).notes.length",0);
 a.q("filterAuthorV5(state.books.find(b=>b.id===bid).author)");assert.match(a.get('#main').innerHTML,/Buku test/);assert(!a.get('#main').innerHTML.includes('Atomic Habits'));
 a.q("bookDetailsV5(bid)");assert.match(a.get('#modal').innerHTML,/Aktivitas membaca/);a.q("editAuthor(state.books.find(b=>b.id===bid).author)");a.get('#deleteEntry').onclick({currentTarget:a.get('#deleteEntry')});a.eq("state.books.find(b=>b.id===bid).author",'');
 a.eq("state.books.at(-1).genres.join(',')",'Fiksi,Fantasi,Fabel');
 a.q('editBook(bid)');
 for(const name of ['Fiksi','Fantasi','Fabel'])assert.ok(a.get('#modal').innerHTML.includes('value="'+name+'" selected'));
 a.q("setReadView('Koleksi');setGenreFilter('fabel')");
 assert.match(a.get('#main').innerHTML,/Buku test/);
 assert.doesNotMatch(a.q('bookListV5()'),/Atomic Habits/);
 a.q("editFavorites()");
 assert.match(await a.submit({rank0:a.q('bid'),rank1:a.q('bid')}),/berbeda/);
 a.q('editFavorites()');
 assert.equal(await a.submit({rank0:a.q('bid'),rank1:a.q('state.books[0].id'),rank2:a.q('state.books[1].id')}),'');
 a.eq('state.favoriteBooks.length',3);
 a.q("setReadView('Ringkasan')");assert.match(a.q("bookChart()"),/Fabel/);
 a.q("setBookGrouping('author')");assert.match(a.q("bookChart()"),/James Clear/);
 a.q("go('settings');editProfile()");
 await a.submit({name:'Rafi Test',birthDate:'2000-01-01',gender:'male',character:'star'});
 assert.match(a.q('profileAvatar()'),/class="profile-art"/);
 // Journal: text autosave, mood, custom trigger and template, date filter, dashboard, PIN.
 a.q("go('journal');setMood(0);autoJournalText('Catatan pribadi uji');editTriggerV5()");await a.submit({name:'Proyek'});
 a.q("toggleTag('Proyek');editTemplateV5()");await a.submit({title:'Template test',body:'Fokus besok'});
 a.q("useJournalTemplateV5(state.journalMeta.templates.at(-1).id)");
 assert.match(a.q('entry().text'),/Fokus besok/);a.eq("entry().mood",0);a.eq("journalMoodStats([TODAY]).active",1);a.eq("journalMoodStats([TODAY]).triggers[0][0]",'Proyek');
 a.q("journalView='Ringkasan';render()");assert.match(a.get('#main').innerHTML,/Tren bulanan/);a.q("journalView='Arsip';render();updateJournalSearch('Catatan pribadi')");assert.match(a.get('#journalArchiveV5').innerHTML,/Catatan pribadi/);
 assert.match(a.get('#main').innerHTML,/Ekspor laporan PDF/);
 a.q("setJournalView('Ringkasan')");
 assert.doesNotMatch(a.get('#main').innerHTML,/Ekspor laporan PDF|Pengaturan privasi|>Kalender<|journalPinSettings/);
 assert.match(a.get('#main').innerHTML,/Kalender suasana hati/);
 for(const pin of ['1234','12345','1234567','12345678']){
  await assert.rejects(a.q("setJournalPinV5('"+pin+"','"+pin+"')"),/6 digit/);
 }
 a.q("go('settings');journalPinSettings()");assert.equal(await a.submit({pin:'123456',repeat:'123456'}),'');a.eq('page','settings');a.eq("appLocked",false);assert.equal(a.q("state.journalMeta.pin.hash.length"),64);assert.notEqual(a.q("state.journalMeta.pin.hash"),'123456');
 a.q("go('journal');setJournalView('Hari ini');go('home');go('journal')");assert.doesNotMatch(a.get('#main').innerHTML,/Jurnal terkunci|lockJournalV5/);assert.match(a.get('#main').innerHTML,/Catatan pribadi/);
 // Reading goals auto-sync, baseline, manual override, milestone (and PDF).
 a.q("go('goals');editGoal()");assert.match(a.get('#modal').innerHTML,/Pemasukan tercatat/);
 assert.equal(await a.submit({title:'Target baca',description:'Baca buku',category:'Pendidikan',priority:'Tinggi',year:String(a.q('YEAR')),due:a.q("String(YEAR)+'-12-31'"),source:'reading',unit:'buku',initial:'0',target:'4',value:'0',linked:''}),'');
 a.q("globalThis.gid=state.goals.at(-1).id");a.eq("goalValue(state.goals.find(g=>g.id===gid))",2);a.eq("goalPctV5(state.goals.find(g=>g.id===gid))",50);
 a.q("updateGoalV5(gid)");assert.match(a.get('#modal').innerHTML,/name="value"/);await a.submit({mode:'manual',value:'3'});a.eq("goalValue(state.goals.find(g=>g.id===gid))",3);
 a.q("updateGoalV5(gid)");await a.submit({mode:'auto',value:'3'});a.eq("goalValue(state.goals.find(g=>g.id===gid))",2);
 a.q("addMilestone(gid)");await a.submit({title:'Milestone pertama',period:'Bulanan',date:a.q("String(YEAR)+'-12-31'"),target:'5',value:'2',completedAt:''});a.eq("state.goals.find(g=>g.id===gid).milestones[0].value",2);
 a.q("toggleMilestone(gid,state.goals.find(g=>g.id===gid).milestones[0].id)");a.eq("state.goals.find(g=>g.id===gid).milestones[0].done",true);
 // Ramadan period, qadha, daily and 10-night prayers, Quran entries, charity single ledger link.
 a.q("go('ramadan');addRamPeriodV5()");
 assert.equal(await a.submit({year:'1450',start:a.q('shift(TODAY,-24)'),days:'30',target:'1',mushafPages:'604'}),'');
 a.eq("state.ramadan.active",'1450');a.eq("ramDayV5(TODAY)",25);
 a.q("selectRamDay(1);editFastV5()");await a.submit({fast:'Tidak puasa',reason:'Sakit',needsQadha:'yes'});a.eq("ramStatsV5().qadhaLeft",1);
 a.q("editQadhaV5(1)");await a.submit({needsQadha:'yes',qadha:'yes',date:a.q('TODAY')});a.eq("ramStatsV5().qadhaLeft",0);a.eq("ramStatsV5().qadhaDone",1);
 a.q("editPrayerV5('Subuh')");await a.submit({rakaat:'2',mode:'Berjamaah',note:'Masjid',done:'yes'});a.eq("rlog().prayerMeta.Subuh.rakaat",2);a.eq("rlog().checks.includes('Subuh')",true);
 a.q("setRamTab('10 Malam');selectRamDay(25);toggleNightV5('I’tikaf');nightTextV5('dua','Doa pribadi')");a.eq("rlog().night.includes('I’tikaf')",true);a.eq("rlog().dua",'Doa pribadi');
 a.q("setRamTab('Tilawah');addTilawah()");await a.submit({date:a.q('TODAY'),unit:'juz',quantity:'2',slot:'Subuh',surah:'Al-Baqarah',ayah:'15',juz:'2'});a.eq("ram().tilawah[0].pages",40.27);assert(a.q("tilawahTargetV5().daily")>0);
 a.q("globalThis.cashBefore=wallet('w1').balance;setRamTab('Sedekah & Zakat');editCharityV5()");
 assert.equal(await a.submit({type:'Sedekah subuh',amount:'20.000',date:a.q('TODAY'),wallet:'w1',note:'Uji sedekah'},[{name:'amount',value:'20.000',min:'1'}]),'');
 a.eq("wallet('w1').balance===cashBefore-20000",true);a.eq("ramStatsV5().sedekah",20000);a.q("globalThis.cid=ram().charities[0].id;editCharityV5(cid)");
 await a.submit({type:'Berbagi takjil',amount:'30.000',date:a.q('TODAY'),wallet:'w1',note:'Edit donasi'},[{name:'amount',value:'30.000',min:'1'}]);a.eq("state.tx.filter(t=>t.charityId===cid).length",1);a.eq("wallet('w1').balance===cashBefore-30000",true);
 a.q("editCharityV5(cid)");assert.match(await a.submit({type:'Berbagi takjil',amount:'99.999.999',date:a.q('TODAY'),wallet:'w1',note:''},[{name:'amount',value:'99.999.999',min:'1'}]),/Saldo bebas pakai tidak cukup/);a.eq("wallet('w1').balance===cashBefore-30000",true);a.eq("state.tx.filter(t=>t.charityId===cid).length",1);
 a.q("editCharityV5(cid)");a.get('#deleteEntry').onclick({currentTarget:a.get('#deleteEntry')});a.eq("wallet('w1').balance===cashBefore",true);a.eq("state.tx.filter(t=>t.charityId===cid).length",0);
 a.q("setRamTab('Rekap');ramReflectionV5('Refleksi uji')");assert.match(a.get('#main').innerHTML,/Perbandingan antar tahun/);
 a.q("editReminderV5()");await a.submit({title:'Baca malam',sound:'drop',module:'reading',frequency:'daily',date:a.q('TODAY'),time:'00:00',active:'yes'});a.eq("reminderDueV5(state.reminders.at(-1),TODAY,'20:00')",true);
 a.q("markReminderV5(state.reminders.at(-1).id,false)");a.eq("reminderDueV5(state.reminders.at(-1),TODAY,'20:00')",false);
 // All report types generate real PDF bytes; journal PDF defaults to text omission.
 a.q("go('journal')");
 for(let mod of ['reading','journal','goals','ramadan','habit','planner']){let r=a.q(`personalReportLines('${mod}',{start:shift(TODAY,-50),end:TODAY,year:YEAR,ramYear:'1450',includeText:'no'})`);if(mod==='journal')assert(!JSON.stringify(r).includes('Catatan pribadi uji'));let bytes=a.q(`personalPdfBytes(personalReportNames['${mod}'],personalReportLines('${mod}',{start:shift(TODAY,-50),end:TODAY,year:YEAR,ramYear:'1450'}))`);assert.equal(Buffer.from(bytes).subarray(0,8).toString(),'%PDF-1.4');if(process.env.NADI_TEST_PDF_DIR)fs.writeFileSync(path.join(process.env.NADI_TEST_PDF_DIR,mod+'.pdf'),Buffer.from(bytes))}
 a.q("save()");let b=session();
 b.eq("state.prefs.birthDate",'2000-01-01');b.eq('state.prefs.character','star');
 b.eq("state.favoriteBooks[0]",a.q('bid'));b.eq('state.reminders.at(-1).sound','drop');
 b.eq("state.books.find(b=>b.title==='Buku test').current",200);b.eq("state.ramadan.years['1450'].reflection",'Refleksi uji');b.eq("state.goals.find(g=>g.title==='Target baca').milestones[0].done",true);b.eq("state.reminders.at(-1).title",'Baca malam');b.q("nadiOpen('journal');nadiBack()");b.eq("appLocked",true);assert.match(b.get('#appLock').innerHTML,/unlockApp/);assert.equal(b.get('#main').innerHTML,'');b.eq("nadiSummary().ready",false);
 b.get('#unlockApp').elements={pin:{value:'0000'}};
 await b.get('#unlockApp').onsubmit({preventDefault(){}});
 b.eq('appLocked',true);assert.match(b.get('#unlockError').textContent,/PIN salah/);
 b.get('#unlockApp').elements.pin.value='123456';
 await b.get('#unlockApp').onsubmit({preventDefault(){}});
 b.eq('appLocked',false);b.eq('page','home');assert.ok(b.get('#main').innerHTML);
 const old={title:'Bacaan lama',pages:'280',current:'280',status:'Selesai',start:'2025-08-10',finish:'2025-08-31'};
 b.q('editBook()');
 assert.equal(await b.submit(old),'');
 b.q('globalThis.oldBook=state.books.at(-1);editBook(oldBook.id)');
 b.eq('oldBook.progressHistory[0].date',old.finish);
 assert.equal(await b.submit({...old,finish:'2025-08-24'}),'');
 b.eq('oldBook.progressHistory[0].date','2025-08-24');
 b.q('bookProgress(oldBook.id)');
 assert.equal(await b.submit({current:'90',date:'2025-07-31'}),'');
 b.eq('oldBook.start','2025-07-31');
 b.eq('oldBook.current',280);
 b.eq('oldBook.finish','2025-08-24');
 b.eq("oldBook.progressHistory.map(h=>h.delta).join(',')",'90,190');
 // Finish an existing book before its recorded progress, then correct the finish again.
 const book={title:'Koreksi tanggal',pages:'374',current:'140',status:'Sedang baca',start:'2025-08-07'};
 b.q('editBook()');
 assert.equal(await b.submit(book),'');
 b.q('globalThis.corrected=state.books.at(-1);bookProgress(corrected.id)');
 assert.equal(await b.submit({current:'240',date:'2025-09-01'}),'');
 b.q('editBook(corrected.id)');
 const finished={...book,status:'Selesai',current:'374',finish:'2025-08-08'};
 assert.ok(await b.submit({...finished,finish:'2025-08-06'}));
 b.eq("corrected.progressHistory.at(-1).date",'2025-09-01');
 assert.equal(await b.submit(finished),'');
 b.eq("corrected.progressHistory.map(h=>h.date).join(',')",'2025-08-07,2025-08-08,2025-08-08');
 b.eq("corrected.progressHistory.map(h=>h.delta).join(',')",'140,100,134');
 b.eq('corrected.current',374);
 b.eq('corrected.finish',finished.finish);
 b.q('editBook(corrected.id)');
 assert.equal(await b.submit({...finished,finish:book.start}),'');
 b.eq("corrected.progressHistory.every(h=>h.date===corrected.finish)",true);
 b.eq("corrected.progressHistory.reduce((sum,h)=>sum+h.delta,0)",374);
 b.eq("readingTotals(2025,'2025-09').history.filter(h=>h.book===corrected.title&&h.date.startsWith('2025-09')).length",0);
 b.q('editBook()');
 assert.ok(await b.submit({...old,start:'2025-09-01'}));
 assert.ok(await b.submit({...old,finish:b.q('shift(TODAY,1)')}));
 console.log('PASS historical books, date corrections, backdated progress and validation');
 console.log('PASS v0.5: author CRUD/autocomplete, book and progress history, notes CRUD, journal autosave, templates, triggers, PIN and privacy, linked goals & milestones, Ramadan period and qadha, tilawah, prayer details, linked donation editing/reversal and error validation, reminders, six PDF modules, persistence on reload.');
})().catch(e=>{console.error(e);process.exit(1)});
