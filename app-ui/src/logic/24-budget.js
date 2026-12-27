let budgetYear;
function categoryBudgets(c,year){
 return range(12).map(i=>num(c.budgets?.[year]?.[i]));
}
function yearRows(year){
 const rows=new Map();
 function row(type,c){
  const key=type+':'+(c?.id||'');
  if(!rows.has(key))rows.set(key,{
   name:(c?reportCategory(c.id):'')||pickerText('Tanpa kategori','Uncategorized'),type,
   budget:c?categoryBudgets(c,year):range(12).map(()=>0),actual:range(12).map(()=>0)
  });
  return rows.get(key);
 }
 const categories=new Map(state.cats.map(c=>[c.id,c]));
 for(const c of state.cats)if(categoryBudgets(c,year).some(Boolean))row(c.type,c);
 for(const t of state.tx){
  if(!['income','expense'].includes(t.type)||!t.date?.startsWith(year+'-')||!validISO(t.date))continue;
  const c=categories.get(t.cat);
  row(t.type,c?.type===t.type?c:null).actual[Number(t.date.slice(5,7))-1]+=num(t.amount);
 }
 return [...rows.values()];
}
function budgetPage(){
 const year=budgetYear||YEAR,tr=pickerText;
 const years=v5Years(year,[YEAR-1,YEAR+1,...state.tx.map(t=>t.date?.slice(0,4)),...state.cats.flatMap(c=>Object.keys(c.budgets||{}))]);
 const rows=state.cats.filter(c=>!c.deleted).map(c=>
  '<button class="listrow row full budget-row" onclick="'+v5Action('editBudget',c.id)+'">'+catIcon(c,'Wallet')+
  '<div class="grow"><h3 translate="no">'+esc(reportCategory(c.id))+'</h3><small>'+txLabel(c)+'</small></div><b>'+money(V5Sum(categoryBudgets(c,year),n=>n))+'</b>'+glyph('ChevronRight')+'</button>');
 return '<div class="card stack"><h2>'+tr('Anggaran bulanan','Monthly budgets')+'</h2>'+
  sel('Tahun','budgetYear',years,year,'onchange="budgetYear=Number(this.value);render()"')+
  '<small>'+tr('Pilih kategori untuk mengatur anggaran tiap bulan. Nominal di bawah adalah total setahun.','Select a category to set monthly budgets. Amounts below are annual totals.')+'</small>'+
  (rows.join('')||btn('+ Tambah kategori','editCat()','full'))+'</div>'+
  section(tr('Anggaran vs aktual','Budget vs actual'),'<div class="card stack"><small>'+tr('Rekap satu tahun dan tren bulanan per kategori, tanpa detail mutasi.','Annual summary and monthly trends by category, without transaction details.')+'</small>'+
  '<button class="btn full" onclick="downloadAnnualReport()">'+glyph('Download')+tr(' Unduh PDF tahunan',' Download annual PDF')+'</button></div>');
}
function editBudget(id){
 const c=state.cats.find(c=>c.id===id);
 if(!c)return;
 const year=budgetYear||YEAR,values=categoryBudgets(c,year);
 const fields=values.map((n,i)=>field(fmt(year+'-'+String(i+1).padStart(2,'0')+'-01',{month:'long'})+' (Rp)','m'+i,n||'','number','min="0"')).join('');
 form(pickerText('Anggaran','Budget')+' · '+year,'<h3 translate="no">'+esc(reportCategory(c.id))+'</h3>'+
  '<button type="button" class="btn small secondary" onclick="repeatJanuary()">'+pickerText('Salin Januari ke semua bulan','Copy January to all months')+'</button>'+fields,v=>{
   const amounts=range(12).map(i=>parseIdr(v['m'+i])||0);
   c.budgets??={};
   c.budgets[year]=amounts;
  });
}
function repeatJanuary(){
 const fields=$('#entry').elements;
 for(let i=1;i<12;i++)fields['m'+i].value=fields.m0.value;
}
function annualPdfBytes(year){
 const tr=reportText,rows=yearRows(year);
 const {section,table,textLine,bytes}=reportLayout(tr('ANGGARAN VS AKTUAL','BUDGET VS ACTUAL'),tr('Rekap tahunan','Annual summary')+'   /   '+year,true);
 const labels=[tr('Kategori','Category'),tr('Anggaran','Budget'),tr('Aktual','Actual'),tr('Aktual - anggaran','Actual - budget')];
 const months=range(12).map(i=>fmt(year+'-'+String(i+1).padStart(2,'0')+'-01',{month:'short'}));
 const sum=values=>V5Sum(values,n=>n);
 if(!rows.length)textLine(tr('Belum ada anggaran atau transaksi tahun ini.','No budgets or transactions for this year.'));
 for(const type of ['income','expense']){
  const group=rows.filter(r=>r.type===type);
  if(!group.length)continue;
  const title=v7TranslateText(txLabel({type}));
  section(title+' / '+year);
  const totals={name:'Total',budget:[],actual:[]};
  for(const key of ['budget','actual'])totals[key]=range(12).map(i=>V5Sum(group,r=>r[key][i]));
  const all=[...group,totals];
  table(labels,[132,129,129,129],all.map(r=>[r.name,money(sum(r.budget)),money(sum(r.actual)),money(sum(r.actual)-sum(r.budget))]));
  section(title+' / '+tr('Tren aktual per bulan (Rp)','Monthly actuals (Rp)'));
  const size=Math.round(10*state.prefs.textPt/12);
  const widest=totals.actual.reduce((w,n)=>Math.max(w,pdfMeasure(fmtN(n),size,true)),0);
  const count=widest<=94?6:widest<=147?4:3;
  for(let i=0;i<12;i+=count){
   table([labels[0],...months.slice(i,i+count)],[130,...Array(count).fill(636/count)],
    all.map(r=>[r.name,...r.actual.slice(i,i+count).map(fmtN)]),1);
  }
 }
 return bytes();
}
function downloadAnnualReport(){
 try{
  const year=budgetYear||YEAR;
  const filename=pickerText('Nadi-Anggaran-vs-Aktual-','Nadi-Budget-vs-Actual-')+year+'.pdf';
  if(downloadPdf(annualPdfBytes(year),filename)==='browser')toast('PDF dibuat. Cek folder unduhan.');
 }catch(err){toast(err.message||'Gagal membuat PDF.')}
}
