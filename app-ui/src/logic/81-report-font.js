// The same two embedded TrueType faces used by the WebView. Read the
// horizontal advances directly so line breaks also work before fonts load.
let lastReportFont;
function reportFonts(){
 const family=fontCatalog.find(f=>f.id===state.prefs.font)?.name.replaceAll(' ','');
 if(!family||typeof atob!=='function')return null;
 if(lastReportFont?.family===family)return lastReportFont.faces;
 if(state.prefs.font==='system'){
  if(!document.createElement)return null;
  const faces=[400,700].map(systemReportFace);
  lastReportFont={family,faces};
  return faces;
 }
 const css=$('style')?.textContent||'';
 const faces=[400,700].map(weight=>{
  const marker='font-family:"Nadi '+family+'";font-style:normal;font-weight:'+weight+';';
  const start=css.indexOf(marker);
  if(start<0)return null;
  const base=css.indexOf('ttf;base64,',start)+11;
  const data=atob(css.slice(base,css.indexOf(')',base)));
  return fontMetrics(data,family+(weight===700?'-Bold':'-Regular'));
 });
 if(!faces.every(Boolean))return null;
 lastReportFont={family,faces};
 return faces;
}
function fontMetrics(data,name){
 const view=new DataView(Uint8Array.from(data,c=>c.charCodeAt(0)).buffer);
 const u=i=>view.getUint16(i),signed=i=>view.getInt16(i),tables={};
 for(let i=12;i<12+16*u(4);i+=16)tables[data.slice(i,i+4)]=view.getUint32(i+8);
 const {cmap,head,hhea,hmtx}=tables;
 const units=n=>Math.round(n*1000/u(head+18));
 // All bundled fonts have a Unicode format 4 cmap.
 const sub=cmap+view.getUint32(cmap+8);
 if(u(sub)!==4)return null;
 const count=u(sub+6)/2,end=sub+14,start=end+2*count+2,delta=start+2*count,offset=delta+2*count;
 function width(code){
  let i=0;
  while(u(end+i)<code)i+=2;
  if(code<u(start+i))return 0;
  const ptr=offset+i;
  const glyph=(u(ptr)?u(ptr+u(ptr)+2*(code-u(start+i))):code)+signed(delta+i)&65535;
  return units(u(hmtx+4*Math.min(glyph,u(hhea+34)-1)));
 }
 return {data,name,widths:range(95).map(i=>width(32+i)),ascent:units(signed(hhea+4)),
  descent:units(signed(hhea+6)),bbox:range(4).map(i=>units(signed(head+36+2*i)))};
}
function embedReportFonts(objects){
 const faces=reportFonts();
 if(!faces)return;
 if(faces[0].masks){faces.forEach((face,i)=>embedSystemFace(objects,i,face));return}
 faces.forEach(({data,name,widths,ascent,descent,bbox},i)=>{
  const descriptor=objects.length+1;
  objects[2+i]='<< /Type /Font /Subtype /TrueType /BaseFont /'+name+' /Encoding /WinAnsiEncoding /FirstChar 32 /LastChar 126 /Widths ['+widths.join(' ')+'] /FontDescriptor '+descriptor+' 0 R >>';
  objects.push('<< /Type /FontDescriptor /FontName /'+name+' /Flags 32 /FontBBox ['+bbox.join(' ')+'] /ItalicAngle 0 /Ascent '+ascent+' /Descent '+descent+' /CapHeight '+ascent+' /StemV '+(i?120:80)+' /FontFile2 '+(descriptor+1)+' 0 R >>');
  objects.push('<< /Length '+data.length+' /Length1 '+data.length+' >>\nstream\n'+data+'\nendstream');
 });
}

// System fonts are not accessible as files in a WebView. Capture the actual
// system-ui glyphs as uncolored PDF Type 3 masks with a searchable text map.
function systemReportFace(weight){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=128;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 ctx.font=weight+' 96px system-ui';
 const widths=[];
 const masks=range(95).map(i=>{
  const ch=String.fromCharCode(32+i);
  ctx.clearRect(0,0,128,128);
  ctx.fillText(ch,12,96);
  widths.push(Math.round(ctx.measureText(ch).width*1000/96));
  const pixels=ctx.getImageData(0,0,128,128).data;
  let mask='';
  for(let p=3;p<pixels.length;){
   let bits=0;
   for(let k=0;k<8;k++,p+=4)bits=bits*2+Number(pixels[p]<128);
   mask+=bits.toString(16).padStart(2,'0');
  }
  return mask.match(/.{64}/g).join('\n');
 });
 return {widths,masks};
}
function embedSystemFace(objects,index,{widths,masks}){
 function stream(content){
  objects.push('<< /Length '+content.length+' >>\nstream\n'+content+'\nendstream');
  return objects.length+' 0 R';
 }
 const map=stream('/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /SystemUnicode def\n/CMapType 2 def\n1 begincodespacerange\n<20> <7E>\nendcodespacerange\n1 beginbfrange\n<20> <7E> <0020>\nendbfrange\nendcmap\nCMapName currentdict /CMap defineresource pop\nend end');
 const names=masks.map((_,i)=>'/g'+i);
 const procs=masks.map((mask,i)=>names[i]+' '+stream(widths[i]+' 0 -125 -334 1209 1000 d1\nq 1333.33 0 0 1333.33 -125 -333.33 cm\nBI /W 128 /H 128 /IM true /BPC 1 /F /AHx ID\n'+mask+'>\nEI Q'));
 objects[2+index]='<< /Type /Font /Subtype /Type3 /FontBBox [-125 -334 1209 1000] /FontMatrix [.001 0 0 .001 0 0] /CharProcs << '+procs.join(' ')+' >> /Encoding << /Type /Encoding /Differences [32 '+names.join(' ')+'] >> /FirstChar 32 /LastChar 126 /Widths ['+widths.join(' ')+'] /ToUnicode '+map+' /Resources << >> >>';
}
