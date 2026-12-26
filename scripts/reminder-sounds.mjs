// Short notification effects matching the offline previews. Mono PCM, no samples.
import {writeFileSync} from 'node:fs';
import '../app-ui/src/logic/79-reminder-audio.js';
for(const name of ['chime','pulse','drop']){
 const {samples,rate}=globalThis.renderReminderTone(name);
 const n=samples.length;
 const wav=Buffer.alloc(44+n*2);
 wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
 wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);
 wav.writeUInt32LE(rate,24);wav.writeUInt32LE(rate*2,28);wav.writeUInt16LE(2,32);
 wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(n*2,40);
 for(let i=0;i<n;i++)wav.writeInt16LE(Math.round(samples[i]*32767),44+i*2);
 writeFileSync(new URL('../mobile/android/app/src/main/res/raw/'+name+'.wav',import.meta.url),wav);
}
