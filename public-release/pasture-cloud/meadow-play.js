import {MOUTH_WORLD} from './meadow-bite.js';
import {SKEIN,LOOP,LOOSE_END,THREAD_EXIT,PULL} from './meadow-bag.js';
// Each action belongs to an object in the 1600x900 painted scene.
export const MEADOW_WATER={x:1240,y:794};
export const MEADOW_ROOT={x:1100,y:710,r:57};
export const GRASS_TIP={x:1090,y:675};
export const SHEEP_MOUTH=MOUTH_WORLD;
// Match the painted right fingertips in pasture-details.spinning's 4.4 × .75 transform.
export const YARN_HAND={x:1014.5,y:569.1};
export const YARN_DISTANCE=273.9;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function guideGrassTip(x,y){
 const dx=x-SHEEP_MOUTH.x,dy=y-SHEEP_MOUTH.y;
 const distance=Math.hypot(dx,dy);
 // A short magnetic approach makes the drawn tip meet the lip even with
 // imprecise pointer movement. Moving away carries the blade away again.
 const remaining=clamp((distance-SHEEP_MOUTH.r)/18,0,1);
 return {x:SHEEP_MOUTH.x+dx*remaining,y:SHEEP_MOUTH.y+dy*remaining};
}
export function createMeadowPlay(){return {phase:'water',work:'draw',cinch:0,thread:{...LOOSE_END},clock:0,age:0,tip:{...MEADOW_WATER},trail:[{...MEADOW_WATER}],blade:{...GRASS_TIP},yarn:0,holding:false,drag:null,assisted:false,hint:'',finished:false};}
export const BAG_ARRIVAL=3.2;
export function prepareKnotPreview(p){
 Object.assign(p,createMeadowPlay(),{phase:'spin',work:'to-bag',yarn:1});
}
export function meadowTarget(p){
 if(p.phase==='water')return {...p.tip,y:p.tip.y-40,rx:65,ry:78};
 if(p.phase==='graze')return {...p.blade,rx:75,ry:75};
 if(p.phase==='spin'&&p.work==='pack')return {...SKEIN,rx:76,ry:63};
 if(p.phase==='spin'&&p.work==='thread')return {...p.thread,rx:56,ry:48};
 if(p.phase==='spin'&&p.work==='cinch')return {x:THREAD_EXIT.x+PULL.x*p.cinch,y:THREAD_EXIT.y+PULL.y*p.cinch,rx:64,ry:49};
 if(p.phase==='spin'&&p.work==='draw')return {x:YARN_HAND.x+p.yarn*YARN_DISTANCE,y:YARN_HAND.y,rx:78,ry:70};
 return null;
}
export function beginMeadow(p,x,y){
 const t=meadowTarget(p);
 if(!t||p.holding||p.assisted||!Number.isFinite(x)||!Number.isFinite(y)||((x-t.x)/t.rx)**2+((y-t.y)/t.ry)**2>1)return false;
 p.holding=true;p.hint='';p.drag={x,y,lastX:x,lastY:y,tip:{...p.tip},blade:{...p.blade},yarn:p.yarn,thread:{...p.thread},cinch:p.cinch};return true;
}
export function moveMeadow(p,x,y){
 if(!p.holding||!p.drag||!Number.isFinite(x)||!Number.isFinite(y))return false;
 const d=p.drag;
 if(p.phase==='water'){
  p.tip={x:clamp(d.tip.x+x-d.x,820,1390),y:clamp(d.tip.y+y-d.y,640,835)};
  if(Math.hypot(p.tip.x-p.trail.at(-1).x,p.tip.y-p.trail.at(-1).y)>4)p.trail.push({...p.tip});
  if(p.trail.length>180)p.trail=p.trail.filter((_,i)=>i%2===0||i===p.trail.length-1);
 }else if(p.phase==='graze'){
  p.blade=guideGrassTip(clamp(d.blade.x+x-d.x,950,1150),clamp(d.blade.y+y-d.y,590,720));
 }else if(p.phase==='spin'&&p.work==='thread'){
  p.thread={x:clamp(d.thread.x+x-d.x,758,1130),y:clamp(d.thread.y+y-d.y,281,548)};
 }else if(p.phase==='spin'&&p.work==='cinch'){
  const dx=x-d.x,dy=y-d.y,len2=PULL.x**2+PULL.y**2;
  const across=Math.abs(dx*PULL.y-dy*PULL.x)/Math.sqrt(len2);
  if(across<85)p.cinch=clamp(d.cinch+(dx*PULL.x+dy*PULL.y)/len2,0,1);
  p.hint=across>=85?'往右轻拉，两只手会一起收紧。':'';
 }else if(p.phase==='spin'&&p.work==='draw'){
  // Motion must stay near the strand, not anywhere on the canvas.
  if(Math.abs(y-YARN_HAND.y)>110)p.hint='跟着毛线，慢慢向右牵。';
  else {p.yarn=clamp(d.yarn+(x-d.x)/YARN_DISTANCE,0,1);p.hint='';}
 }
 d.lastX=x;d.lastY=y;return true;
}
function phase(p,next){p.phase=next;p.clock=0;p.holding=false;p.drag=null;p.hint='';}
export function meadowReady(p){
 if(p.phase==='water')return Math.hypot(p.tip.x-MEADOW_ROOT.x,p.tip.y-MEADOW_ROOT.y)<=MEADOW_ROOT.r;
 if(p.phase==='graze')return Math.hypot(p.blade.x-SHEEP_MOUTH.x,p.blade.y-SHEEP_MOUTH.y)<1;
 if(p.phase!=='spin')return false;
 if(p.work==='thread'){
  const dx=p.thread.x-LOOP.x,dy=p.thread.y-LOOP.y;
  // Match the slope of the actual opening held by the left thumb.
  return ((dx*.74+dy*.67)/58)**2+((dy*.74-dx*.67)/24)**2<=1;
 }
 if(p.work==='cinch')return p.cinch>=.98;
 return p.work==='draw'&&p.yarn>=1;
}
export function meadowInstruction(p){
 if(p.phase==='spin'&&p.work==='pack')return '点一下线团，把它收进毛袋';
 if(p.phase==='spin'&&p.work==='thread')return meadowReady(p)?'绳头穿进圈里了，松手':'带着手里的绳头，穿进绳圈';
 if(p.phase==='spin'&&p.work==='cinch')return meadowReady(p)?'结收好了，松手':'抓住穿过的绳头，向右收紧';
 if(meadowReady(p))return p.phase==='spin'?'线连好了，松手看看':p.phase==='graze'?'到羊嘴边了，松手让它吃草':'水到草根了，松手让它渗进去';
 return p.phase==='water'?(p.trail.length===1&&!p.holding?'先给这丛草送一点水。':'牵小玛曲，把水送到这片草根'):p.phase==='graze'?'捏住这片草尖，拨到羊嘴边':p.phase==='spin'?(p.yarn>0?'接着牵线，直到右边的小结处':'牵住线头，慢慢向右拉'):'';
}
export function endMeadow(p){
 if(!p.holding)return false;p.release={x:p.drag.lastX,y:p.drag.lastY};p.holding=false;p.drag=null;
 if(p.phase==='water'){
  if(meadowReady(p)){phase(p,'water-response');return true;}
  p.hint='水还没到草根，再牵近一些。';
 }else if(p.phase==='graze'){
  if(meadowReady(p)){phase(p,'graze-response');return true;}
  p.hint='把这片草尖，轻轻拨到羊嘴边。';
 }else if(p.phase==='spin'){
  if(p.work==='draw'&&p.yarn>=1){phase(p,'spin');p.work='to-bag';return true;}
  if(p.work==='pack'){
   const near=Math.hypot(p.release.x-SKEIN.x,p.release.y-SKEIN.y)<86;
   if(near){p.work='drop';p.clock=0;return true;}
  }
  if(p.work==='thread'){
   if(meadowReady(p)){p.work='through';p.clock=0;return true;}
   p.hint='绳头还在圈外，捏住它再移近些。';return false;
  }
  if(p.work==='cinch'&&meadowReady(p)){p.cinch=1;phase(p,'finish');return true;}
  p.hint=p.work==='draw'?'再牵一点，把毛线抽长。':p.work==='cinch'?'袋口已经收拢一点，再拉紧袋绳。':'轻点一下线团。';
 }
 return false;
}
export function cancelMeadow(p){p.holding=false;p.drag=null;}
export function tickMeadow(p,dt){
 if(!Number.isFinite(dt)||dt<=0||p.finished)return;
 p.age+=dt;p.clock+=dt;
 if(p.assisted){
  if(p.phase==='water'){const k=1-Math.exp(-dt*2);p.tip.x+=(MEADOW_ROOT.x-p.tip.x)*k;p.tip.y+=(MEADOW_ROOT.y-p.tip.y)*k;p.trail.push({...p.tip});if(p.clock>1.7)phase(p,'water-response');}
  else if(p.phase==='graze'){
   const k=1-Math.exp(-dt*2);
   p.blade.x+=(SHEEP_MOUTH.x-p.blade.x)*k;p.blade.y+=(SHEEP_MOUTH.y-p.blade.y)*k;
   if(p.clock>1.7){p.blade={x:SHEEP_MOUTH.x,y:SHEEP_MOUTH.y};phase(p,'graze-response');}
  }
  else if(p.phase==='spin'&&p.work==='draw'){
   p.yarn=clamp(p.yarn+dt*.65,0,1);if(p.yarn===1){p.work='to-bag';p.clock=0;}
  }else if(p.phase==='spin'&&p.work==='pack'&&p.clock>1.3){p.work='drop';p.clock=0;}
  else if(p.phase==='spin'&&p.work==='thread'){
   const k=1-Math.exp(-dt*2.75);
   p.thread.x+=(LOOP.x-p.thread.x)*k;p.thread.y+=(LOOP.y-p.thread.y)*k;
   if(p.clock>=1.45){p.work='through';p.clock=0;}
  }else if(p.phase==='spin'&&p.work==='cinch'){
   p.cinch=clamp(p.cinch+dt*.62,0,1);if(p.cinch===1)phase(p,'finish');
  }
 }
 if(p.phase==='spin'&&p.work==='to-bag'&&p.clock>=BAG_ARRIVAL){p.work='pack';p.clock=0;}
 else if(p.phase==='spin'&&p.work==='drop'&&p.clock>=1.85){p.work='fix';p.clock=0;}
 else if(p.phase==='spin'&&p.work==='fix'&&p.clock>=1.85){p.work='thread';p.clock=0;}
 else if(p.phase==='spin'&&p.work==='through'&&p.clock>=1.15){p.work='cinch';p.clock=0;}
 else if(p.phase==='water-response'&&p.clock>=1.7)phase(p,'graze');
 else if(p.phase==='graze-response'&&p.clock>=2.85)phase(p,'spin-enter');
 else if(p.phase==='spin-enter'&&p.clock>=1.6)phase(p,'spin');
 else if(p.phase==='finish'&&p.clock>=2.6)phase(p,'out');
 else if(p.phase==='out'&&p.clock>=2.5)p.finished=true;
}

// Scene narration stays quiet while the local object hint describes the gesture.
export function meadowCopy(p){
 const key=p.phase==='spin'?p.work:p.phase;
 const titles={
  water:'这片草正等着水。','water-response':'',graze:'扎什加羊在找嫩草。',
  'graze-response':'','spin-enter':'牧人把收好的羊毛捻成线。',draw:'线在指间慢慢变长。',
  'to-bag':'跟着毛线，看袋上的织纹。',pack:'帐门旁，毛袋敞着口。',
  drop:'',fix:'一只手按住两根绳交叉的地方。',thread:'',through:'绳头穿过了，左手还按着交叉处。',cinch:'',finish:'两边一收紧，结就留在袋口。',out:'袋子就放在帐门旁。'
 };
 return {title:key==='water'&&p.trail.length===1&&!p.holding?'':titles[key]||'',detail:'',footnote:''};
}
