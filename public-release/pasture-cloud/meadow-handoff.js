// Base-story seconds: the final lens closes before we enter its sheep detail.
export const MEADOW_APPROACH_START=101.2;
export const MEADOW_APPROACH_END=108;
export function approachingMeadow(s,b){
 return s.started&&(s.mode==='interactive'||s.lens.keepView)&&s.waiting!=='pasture'&&b>=MEADOW_APPROACH_START&&b<110;
}
const names={dew:'露水落到草根',sheep:'羊低头吃草',spinning:'牧人把羊毛捻成线'};
export function meadowDiscoverySummary(found=[]){
 const seen=[...new Set(found.map(p=>p.id))].filter(id=>names[id]);
 return seen.length?`刚才，你看见了${seen.map(id=>names[id]).join('、')}。`:'溪水、草场、羊群和牧人的双手，在这里相连。';
}
export function meadowApproachCaption(s,b){
 if(b<103.6)return s.lens.found.length===3?'水、草、羊和牧人的双手，原来彼此相连。':'循着溪水，我们再走近草根。';
 return s.mode==='auto'?'':'“这一次，与我一起，亲手滋润这片草。”';
}
