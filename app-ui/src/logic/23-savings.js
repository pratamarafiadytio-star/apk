// Count deposits starting on the first day, including the deadline. A day
// missing from a shorter month falls on the last day of that month.
function savingPlan(amount,start,end){
 if(!validISO(start)||!validISO(end)||start>end||amount<=0)return [];
 const days=(Date.parse(end)-Date.parse(start))/86400000+1;
 const [y,m,d]=start.split('-').map(Number),[ey,em,ed]=end.split('-').map(Number);
 const lastDay=new Date(Date.UTC(ey,em,0)).getUTCDate();
 const months=(ey-y)*12+em-m+Number(ed>=Math.min(d,lastDay));
 return [days,Math.ceil(days/7),months].map(count=>({count,amount:Math.ceil(amount/count)}));
}
function savingSimulation(g){
 const tr=pickerText,left=g.target-saved(g);
 const title='<b>'+tr('Simulasi tabungan','Savings plan')+'</b>';
 if(!g.date)return '<div class="saving-plan">'+title+'<small>'+tr('Isi tanggal target untuk melihat simulasi.','Set a target date to see your plan.')+'</small></div>';
 if(left<=0||g.date<TODAY)return '<div class="saving-plan">'+title+'<small>'+(left<=0?tr('Target tercapai','Goal reached'):tr('Tenggat terlewat. Ubah tanggal target.','Deadline passed. Update your target date.'))+'</small></div>';
 const start=g.createdOn||TODAY,original=savingPlan(g.target,start,g.date);
 const current=savingPlan(left,TODAY,g.date);
 const adjusted=left!==g.target||start!==TODAY;
 const date=fmt(start,{day:'numeric',month:'short',year:'numeric'});
 return '<div class="saving-plan">'+title+
  '<small>'+(g.estimatedStart?tr('Perkiraan mulai','Estimated start'):tr('Mulai','Start'))+' · '+date+'</small>'+
  '<div class="saving-rates'+(adjusted?' adjusted':'')+'"><small></small><small>'+tr('Sejak awal','Original')+'</small>'+(adjusted?'<small>'+tr('Mulai hari ini','From today')+'</small>':'')+
  original.map((p,i)=>'<span>'+[tr('Harian','Daily'),tr('Mingguan','Weekly'),tr('Bulanan','Monthly')][i]+'</span><b>'+money(p.amount)+'</b>'+(adjusted?'<b>'+money(current[i]?.amount)+'</b>':'')).join('')+
  '</div><small>'+tr('Pilih satu jadwal. Setoran terakhir cukup sebesar sisa target.','Choose one schedule. Only pay the remaining balance on the final date.')+'</small></div>';
}
