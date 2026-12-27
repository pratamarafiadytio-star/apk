// Helvetica / Helvetica Bold widths in thousandths of an em, ASCII 32 through 126.
const pdfWidths=[
 [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,...Array(10).fill(556),278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584],
 [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,...Array(10).fill(556),333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584]
];
function pdfMeasure(s,size,bold){
 const widths=reportFonts()?.[+!!bold]?.widths||pdfWidths[+!!bold];
 let sum=0;
 for(const ch of s)sum+=widths[ch.charCodeAt(0)-32]||1000;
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
function reportLayout(title,subtitle,landscape=false){
 const [width,height]=landscape?[842,595]:[595,842];
 const contentWidth=width-76,top=height-96;
 const colors=appearanceColors(),scale=state.prefs.textPt/12;
 const rgb=hex=>rgbHex(hex).map(n=>(n/255).toFixed(3)).join(' ');
 const pages=[],accent=rgb(colors.accent),ink=rgb(colors.ink),muted=rgb(readableAccent(colors.muted,colors.bg));
 const surface=rgb(colors.surface),bg=rgb(colors.bg),shadeFill=rgb(mixHex(colors.surface,colors.accent,.07));
 const line=rgb(colors.line),onAccent=rgb(colors.navtext);
 let y,cmd=[];
 function text(x,at,s,size=11,bold=false,color=ink){
  cmd.push('BT /'+(bold?'F2':'F1')+' '+size+' Tf '+color+' rg 1 0 0 1 '+x+' '+at+' Tm ('+pdfEscape(s)+') Tj ET');
 }
 function rect(x,b,w,h,fill){cmd.push(fill+' rg '+x+' '+b+' '+w+' '+h+' re f')}
 function finish(){
  rect(38,38,contentWidth,1,line);
  text(38,21,'Nadi   /   '+TODAY,9,false,muted);
  text(width-113,21,reportText('Halaman ','Page ')+(pages.length+1),9,true,muted);
  pages.push(cmd.join('\n'));cmd=[];
 }
 function page(){
  if(cmd.length)finish();
  rect(0,0,width,height,bg);
  rect(0,height-77,width,77,accent);
  // Monochrome Nadi mark, in the original nadi.svg coordinates.
  cmd.push('q '+onAccent+' rg .19 0 0 -.19 38 '+(height-18)+' cm 9 127 m 9 81 48 45 89 45 c 129 45 157 77 157 116 c 157 134 l 157 146 163 149 171 141 c 181 131 195 138 190 151 c 184 168 164 188 143 188 c 126 188 115 178 115 162 c 115 122 l 115 104 103 90 87 90 c 69 90 54 105 54 126 c 54 166 l 54 179 44 188 31 188 c 19 188 9 179 9 166 c h 138 57 m 136 28 154 10 182 11 c 184 11 l 184 13 l 185 42 167 59 140 58 c h f Q');
  text(85,height-45,'Nadi',19,true,onAccent);
  text(165,height-37,title,15,true,onAccent);
  text(165,height-60,subtitle,11,false,onAccent);
  y=top;
 }
 function section(s){
  const lines=pdfWrap(s,contentWidth,14,true);
  if(y<140+lines.length*18)page();
  y-=7;
  for(const l of lines){if(y<78)page();text(38,y-13,l,14,true,accent);y-=18}
  y-=7;
 }
 function textLine(s,size=11,bold=false){
  size=Math.round(size*scale);
  for(const l of pdfWrap(s,contentWidth,size,bold)){if(y<70)page();text(38,y-size,l,size,bold,muted);y-=size+5}
  y-=5;
 }
 function table(headers,widths,rows,numericFrom=Infinity){
  if(!rows.length){textLine(reportText('Tidak ada catatan pada periode ini.','No records for this period.'));return}
  const total=widths.reduce((sum,w)=>sum+w,0);
  widths=widths.map(w=>w/total*contentWidth);
  const size=Math.round((widths.length>4?10:11)*scale),headSize=Math.round(10*scale),step=size+5;
  const numeric=widths.map((_,j)=>j>=numericFrom||rows.some(row=>/^-?Rp\s/.test(row[j])));
  const wrap=(row,head)=>widths.map((w,i)=>pdfWrap(row[i],w-12,head?headSize:size,head||numeric[i]));
  const labels=headers&&wrap(headers,true);
  const lineCount=cells=>Math.max(...cells.map(col=>col.length));
  const headerHeight=labels?lineCount(labels)*step+10:0;
  function paint(cells,start,n,head,shade){
   const h=n*step+10;
   rect(38,y-h,contentWidth,h,head?accent:shade?shadeFill:surface);
   let x=38;
   cells.forEach((col,i)=>{
    if(i)rect(x,y-h,0.6,h,line);
    col.slice(start,start+n).forEach((l,k)=>{
     const font=head?headSize:size,bold=head||numeric[i];
     text(numeric[i]?x+widths[i]-6-pdfMeasure(l,font,bold):x+6,y-5-font-k*step,l,font,bold,head?onAccent:ink);
    });
    x+=widths[i];
   });
   y-=h;rect(38,y,contentWidth,0.65,line);
  }
  function head(){if(labels)paint(labels,0,lineCount(labels),true)}
  if(y<90+headerHeight)page();
  head();
  rows.forEach((row,i)=>{
   const cells=wrap(row,false),count=lineCount(cells),h=count*step+10;
   if(y-h<52&&h<=top-52-headerHeight&&y<top-headerHeight){page();head()}
   for(let start=0;start<count;){
    if(y<62+step){page();head()}
    const n=Math.min(count-start,Math.floor((y-62)/step));
    paint(cells,start,n,false,i%2===0);start+=n;
   }
  });
  y-=12;
 }
 page();
 return {section,textLine,table,bytes(){finish();return encodeReport(pages,width,height)}};
}
function reportCategory(id){
 const name=state.cats.find(c=>c.id===id)?.name;
 const defaults={c1:'Gaji',c2:'Makan',c3:'Transport',c4:'Sedekah / Zakat',c5:'Lainnya'};
 return name===defaults[id]?v7TranslateText(name):name;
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
