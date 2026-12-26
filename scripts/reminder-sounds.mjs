// Short notification effects matching the offline previews. Mono PCM, no samples.
import {writeFileSync} from 'node:fs';
const rate=24000;
const tones={chime:[[0,880,.65,880],[.085,1320,.68,1320]],pulse:[[0,490,.18,490],[.21,490,.18,490]],drop:[[0,420,.35,1560]]};
for(const [name,events] of Object.entries(tones)){
 const n=Math.ceil(rate*Math.max(...events.map(([start,,duration])=>start+duration)));
 const wav=Buffer.alloc(44+n*2);
 wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
 wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
 wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*2,28);wav.writeUInt16LE(2,32);
 wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(n*2,40);
 for(let i=0;i<n;i++){
  let sample=0;
  for(const [start,hz,duration,end] of events){
   const t=i/rate-start;
   if(t<0||t>=duration)continue;
   const k=Math.log(end/hz)/duration;
   const phase=2*Math.PI*hz*(k?Math.expm1(k*t)/k:t);
   sample+=Math.sin(phase)*Math.min(1,t/.012)*Math.exp(-7*Math.max(0,t-.012)/duration);
  }
  wav.writeInt16LE(Math.round(sample*15000),44+i*2);
 }
 writeFileSync(new URL('../mobile/android/app/src/main/res/raw/'+name+'.wav',import.meta.url),wav);
}
