// Shared by Web Audio and the Android WAV generator. Normalize after mixing.
globalThis.renderReminderTone=function(name){
 const rate=24000;
 const tones={chime:[[0,880,.65,880],[.085,1320,.68,1320]],pulse:[[0,490,.18,490],[.21,490,.18,490]],drop:[[0,420,.35,1560]]};
 const events=tones[name]||tones.chime;
 const samples=new Float32Array(Math.ceil(rate*Math.max(...events.map(([start,,duration])=>start+duration))));
 for(const [start,hz,duration,end] of events){
  const k=Math.log(end/hz)/duration;
  for(let i=Math.round(start*rate);i<Math.round((start+duration)*rate);i++){
   const t=i/rate-start;
   const phase=2*Math.PI*hz*(k?Math.expm1(k*t)/k:t);
   const envelope=Math.min(1,t/.008,(duration-t)/.025)*Math.exp(-2.1*t/duration);
   samples[i]+=Math.sin(phase)*envelope;
  }
 }
 let peak=0;
 for(let i=0;i<samples.length;i++){
  samples[i]=Math.tanh(1.4*samples[i]);
  peak=Math.max(peak,Math.abs(samples[i]));
 }
 for(let i=0;i<samples.length;i++)samples[i]/=peak;
 return {samples,rate};
};
