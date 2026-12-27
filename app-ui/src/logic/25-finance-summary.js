const financePeriods=['Bulan ini','6 bulan terakhir','Satu tahun'];
let financePeriod=financePeriods[0],summaryYear;
const summaryFilters={income:'',expense:''};

function financeSummary(){
 const tabs=v5Tabs(financePeriods,financePeriod,'setFinancePeriod');
 return '<div class="finance-periods">'+tabs+'</div>'+
  (financePeriod===financePeriods[0]?currentFinanceSummary():financeTrends());
}
function setFinancePeriod(period){financePeriod=period;render()}
function monthlyComparison(){
 const month=Number(TODAY.slice(5,7))-1,rows=yearRows(YEAR),tr=pickerText;
 return '<div class="grid2 v5-top">'+['income','expense'].map(type=>{
  const income=type==='income',group=rows.filter(r=>r.type===type);
  const actual=V5Sum(group,r=>r.actual[month]),budget=V5Sum(group,r=>r.budget[month]);
  const over=actual>budget,diff=money(Math.abs(budget-actual));
  const status=actual===budget?tr('Sesuai anggaran','On budget'):
   over?tr('Lebih ','Over ')+diff:(income?tr('Kurang ','Short by '):tr('Sisa ','Left '))+diff;
  return '<div class="card mini finance-total"><div class="row">'+icon(income?'ArrowDownLeft':'ArrowUpRight',!income)+
   '<small>'+(income?'Pemasukan bulan ini':'Pengeluaran bulan ini')+'</small></div>'+
   '<div class="metric '+(income?'positive':'negative')+'">'+money(actual)+'</div>'+
   (budget?'<small>'+tr('Anggaran ','Budget ')+money(budget)+'</small>'+bar(pct(actual,budget))+
    '<small class="'+(!income&&over?'negative':'')+'">'+status+'</small>':
    '<small>'+tr('Belum ada anggaran','No budget set')+'</small>')+'</div>';
 }).join('')+'</div>';
}
function financeMonths(year){
 const months=year?range(12).map(i=>year+'-'+String(i+1).padStart(2,'0')):
  range(6).map(i=>v5ShiftMonth(TODAY.slice(0,7),i-5));
 const rows=new Map(months.map(month=>[month,{month,income:0,expense:0}]));
 for(const t of state.tx){
  if(t.type!=='income'&&t.type!=='expense')continue;
  const row=rows.get(t.date?.slice(0,7)),filter=summaryFilters[t.type];
  if(row&&validISO(t.date)&&(!filter||filter===t.cat))row[t.type]+=num(t.amount);
 }
 return [...rows.values()];
}
function setSummaryFilter(type,id){summaryFilters[type]=id;render()}
function financeTrends(){
 const tr=pickerText,year=financePeriod===financePeriods[2]?(summaryYear||YEAR):null;
 const types=['income','expense'];
 const filters=types.map(type=>{
  const options=state.cats.filter(c=>c.type===type&&(!c.deleted||state.tx.some(t=>t.cat===c.id)))
   .map(c=>[c.id,reportCategory(c.id)]);
  if(!options.some(([id])=>id===summaryFilters[type]))summaryFilters[type]='';
  return sel(type==='income'?tr('Subkategori pemasukan','Income subcategory'):tr('Subkategori pengeluaran','Expense subcategory'),
   'filter-'+type,[['',tr('Semua','All')],...options],summaryFilters[type],'onchange="setSummaryFilter(\''+type+'\',this.value)"');
 }).join('');
 const rows=financeMonths(year),max=Math.max(1,...rows.flatMap(r=>[r.income,r.expense]));
 const label=month=>fmt(month+'-01',{month:'short',year:'numeric'});
 const period=label(rows[0].month)+' – '+label(rows.at(-1).month);
 const totals=types.map(type=>'<div class="trend-'+type+'"><small>'+txLabel({type})+'</small><b>'+money(V5Sum(rows,r=>r[type]))+'</b></div>').join('');
 const chart=rows.map(row=>'<div class="trend-month"><b>'+fmt(row.month+'-01',{month:'short'})+'</b>'+
  types.map(type=>'<div class="trend-'+type+'"><div class="trend-track" aria-hidden="true">'+
   (row[type]?'<i style="width:'+row[type]/max*100+'%"></i>':'')+'</div>'+
   '<span aria-label="'+esc(label(row.month)+' · '+v7TranslateText(txLabel({type}))+' '+money(row[type]))+'">'+money(row[type])+'</span></div>').join('')+'</div>').join('');
 return '<div class="card stack finance-trends">'+
  (year?sel('Tahun','summaryYear',v5Years(year,[YEAR-1,...state.tx.map(t=>t.date?.slice(0,4))]),year,'onchange="summaryYear=Number(this.value);render()"'):'')+
  '<div class="grid2 trend-filters">'+filters+'</div><h3>'+period+'</h3>'+
  '<div class="grid2 trend-totals">'+totals+'</div><div>'+chart+'</div></div>';
}
