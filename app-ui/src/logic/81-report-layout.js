// Helvetica / Helvetica Bold widths in thousandths of an em, ASCII 32 through 126.
const pdfWidths=[
 [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,...Array(10).fill(556),278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584],
 [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,...Array(10).fill(556),333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584]
];
function pdfMeasure(s,size,bold){
 let sum=0;
 for(const ch of s)sum+=pdfWidths[+!!bold][ch.charCodeAt(0)-32]||1000;
 return sum*size/1000;
}
function pdfWrap(value,width,size,bold=false){
 const result=[];
 for(const raw of String(value??'').split(/\r?\n/)){
  let text='',used=0;
  for(const c of pdfAscii(raw)){
   const w=pdfMeasure(c,size,bold);
   if(used+w>width&&text){
    const at=text.lastIndexOf(' ');
    if(at>0&&c!==' '){
     result.push(text.slice(0,at));text=text.slice(at+1);
    }else{result.push(text);text=''}
    used=pdfMeasure(text,size,bold);
    if(c===' ')continue;
   }
   text+=c;used+=w;
  }
  result.push(text);
 }
 return result;
}
function reportLayout(title,subtitle){
 const pages=[],green='0.09 0.33 0.30',ink='0.10 0.17 0.21',muted='0.30 0.39 0.42',white='1 1 1';
 let y,cmd=[];
 function text(x,at,s,size=11,bold=false,color=ink){
  cmd.push('BT /'+(bold?'F2':'F1')+' '+size+' Tf '+color+' rg 1 0 0 1 '+x+' '+at+' Tm ('+pdfEscape(s)+') Tj ET');
 }
 function rect(x,b,w,h,fill){cmd.push(fill+' rg '+x+' '+b+' '+w+' '+h+' re f')}
 function finish(){
  rect(38,38,519,1,'0.81 0.87 0.86');
  text(38,21,'Nadi   /   '+TODAY,9,false,muted);
  text(482,21,reportText('Halaman ','Page ')+(pages.length+1),9,true,muted);
  pages.push(cmd.join('\n'));cmd=[];
 }
 function page(){
  if(cmd.length)finish();
  rect(0,765,595,77,green);
  text(38,802,'nadi.',23,true,white);
  text(120,804,title,15,true,white);
  text(38,779,subtitle,11,false,white);
  y=746;
 }
 function section(s){
  const lines=pdfWrap(s,519,14,true);
  if(y<140+lines.length*18)page();
  y-=7;
  for(const l of lines){if(y<78)page();text(38,y-13,l,14,true,green);y-=18}
  y-=7;
 }
 function textLine(s,size=11,bold=false){
  for(const l of pdfWrap(s,519,size,bold)){if(y<70)page();text(38,y-size,l,size,bold,muted);y-=size+5}
  y-=5;
 }
 function table(headers,widths,rows){
  if(!rows.length){textLine(reportText('Tidak ada catatan pada periode ini.','No records for this period.'));return}
  const size=widths.length>4?10:11,step=size+4;
  const numeric=widths.map((_,j)=>rows.some(row=>/^-?Rp\s/.test(row[j])));
  const wrap=(row,head)=>widths.map((w,i)=>pdfWrap(row[i],w-12,head?10:size,head||numeric[i]));
  const labels=headers&&wrap(headers,true);
  const height=cells=>Math.max(...cells.map(col=>col.length));
  const headerHeight=labels?height(labels)*step+10:0;
  function paint(cells,start,n,head,shade){
   const h=n*step+10;
   rect(38,y-h,519,h,head?green:shade?'0.94 0.97 0.96':white);
   let x=38;
   cells.forEach((col,i)=>{
    if(i)rect(x,y-h,0.6,h,head?'0.27 0.49 0.46':'0.83 0.88 0.87');
    col.slice(start,start+n).forEach((l,k)=>{
     const font=head?10:size,bold=head||numeric[i];
     text(numeric[i]?x+widths[i]-6-pdfMeasure(l,font,bold):x+6,y-5-font-k*step,l,font,bold,head?white:ink);
    });
    x+=widths[i];
   });
   y-=h;rect(38,y,519,0.65,'0.81 0.87 0.86');
  }
  function head(){if(labels)paint(labels,0,height(labels),true)}
  if(y<90+headerHeight)page();
  head();
  rows.forEach((row,i)=>{
   const cells=wrap(row,false),count=height(cells),h=count*step+10;
   if(y-h<52&&h<=694-headerHeight&&y<746-headerHeight){page();head()}
   for(let start=0;start<count;){
    if(y<62+step){page();head()}
    const n=Math.min(count-start,Math.floor((y-62)/step));
    paint(cells,start,n,false,i%2===0);start+=n;
   }
  });
  y-=12;
 }
 page();
 return {section,textLine,table,bytes(){finish();return encodeReport(pages)}};
}
function personalPdfBytes(title,lines){
 const {section,textLine,table,bytes}=reportLayout(v7TranslateText(title).toUpperCase(),reportText('Laporan pribadi','Personal report'));
 let rows=[],headers=null,widths;
 function flush(){if(rows.length)table(headers,widths,rows);rows=[]}
 for(const item of lines){
  if(item.title){flush();headers=null;widths=null;section(item.title);continue}
  if(item.columns){flush();headers=item.columns;widths=item.widths;continue}
  if(item.cells){rows.push(item.cells);continue}
  if(!item.text)continue;
  const parts=item.text.split(' | ');
  if(parts.length===1&&!rows.length&&!headers&&!item.text.includes(': ')){textLine(item.text);continue}
  if(parts.length===1&&item.text.includes(': ')){const i=item.text.indexOf(': ');parts.splice(0,1,item.text.slice(0,i),item.text.slice(i+2))}
  if(headers||!widths){flush();headers=null;widths=[168,351]}
  rows.push(parts.length>1?[parts.shift(),parts.join('\n')]:['',item.text]);
 }
 flush();return bytes();
}
