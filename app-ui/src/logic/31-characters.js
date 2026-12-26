// Original tiny portraits share a simple face so they remain readable in the header.
function characterLabel(i){
 return pickerText(['Inisial','Persik','Bintang','Bakpao','Bunga','Stroberi','Awan','Tunas','Jamur','Bulan'][i],
 ['Initial','Peach','Star','Steamed bun','Flower','Strawberry','Cloud','Sprout','Mushroom','Moon'][i]);
}
function characterArt(key){
 const shapes={
  peach:'<path fill="#83c190" d="M33 17Q36 1 52 6Q49 19 33 17Z"/><path fill="#ffa99e" d="M32 17C4 1-6 48 32 58C70 48 60 1 32 17Z"/><path stroke="#ec7c73" d="M32 17q5 5 4 11"/>',
  star:'<path fill="#ffda73" d="M27 9Q32-1 37 9L43 21L56 23Q65 25 58 33L49 42L51 54Q52 62 43 58L32 52L21 58Q12 62 13 54L15 42L6 33Q-1 25 8 23L21 21Z"/>',
  bun:'<path fill="#ffe6c5" d="M5 39Q5 20 25 12Q32 3 39 12Q59 20 59 39Q59 55 32 55Q5 55 5 39Z"/><path stroke="#d99d7d" d="M24 19l4-5m4 4v-5m8 6-4-5"/>',
  bloom:'<g fill="#ffa7bf">'+Array.from({length:6},(_,i)=>'<circle cx="32" cy="15" r="12" transform="rotate('+i*60+' 32 32)"/>').join('')+'</g><circle fill="#ffdf80" cx="32" cy="32" r="17"/>',
  berry:'<path fill="#ff898b" d="M32 14C-11 8 14 56 32 59C50 56 75 8 32 14Z"/><path fill="#79bf91" d="M32 12Q25 2 16 9L24 15L15 21L28 20L32 25L36 20L49 21L40 15L48 8Q38 4 32 12Z"/><path stroke="#fff3c2" d="M16 28l1 2m30-2-1 2M26 49l1 2m10-2-1 2"/>',
  cloud:'<path fill="#c1e4ff" d="M16 52C1 52-2 29 12 26C10 10 33 3 40 19Q55 15 55 29C68 37 58 54 48 52Z"/>',
  sprout:'<path fill="#88bc76" d="M32 22Q11 23 12 6Q28 4 32 18Q36 3 53 6Q51 23 32 22Z"/><rect fill="#cbeba0" x="7" y="19" width="50" height="37" rx="18"/>',
  mushroom:'<rect fill="#fff0ce" x="13" y="22" width="38" height="35" rx="15"/><path fill="#fa8781" d="M9 29Q1 28 6 19Q13 4 32 4Q51 4 58 19Q63 28 55 29Z"/><g fill="#fff6eb" stroke="none"><circle cx="17" cy="18" r="5"/><circle cx="33" cy="12" r="6"/><circle cx="48" cy="20" r="4"/></g>',
  moon:'<path fill="#d8c7ff" d="M35 5Q52 6 58 23Q46 14 39 24Q32 35 19 26Q10 20 6 28Q8 7 35 5Z"/><circle cx="32" cy="34" r="25" fill="#e0d4ff"/><path fill="#ffdb79" d="M45 2l3 7 7 2-7 3-3 7-3-7-7-3 7-2Z"/>'
 };
 const y=key==='mushroom'?40:key==='bloom'?32:36;
 const eyes=key==='moon'?'<path d="M19 0q4 5 8 0m10 0q4 5 8 0"/>':'<path d="M23-2v3m18-3v3"/>';
 return '<svg class="profile-art" viewBox="0 0 64 64" aria-hidden="true" stroke="#684249" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" fill="none">'+shapes[key]+
  '<g transform="translate(0 '+y+')"><g fill="#f26378" opacity=".52" stroke="none"><ellipse cx="18" cy="5" rx="4" ry="2.6"/><ellipse cx="46" cy="5" rx="4" ry="2.6"/></g><g stroke-width="3.3">'+eyes+'</g><path d="M29 3q3 4 6 0"/></g></svg>';
}
