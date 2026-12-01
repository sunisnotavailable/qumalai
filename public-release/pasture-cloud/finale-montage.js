import {patrolCamera} from './patrol-sequence.js';
// One pausable sky passage spans the boundary between finale and culture.
// This is an associative montage, not a continuous geographic journey.
const clamp=n=>Math.max(0,Math.min(1,n));
const ease=(t,a,b)=>{const p=clamp((t-a)/(b-a));return p*p*(3-2*p);};
const mix=(a,b,p)=>a+(b-a)*p;
export const CRAFT_CUT=8.5;
export function skyPassAt(t){
 return {cover:ease(t,200.2,203.6)*(1-ease(t,206,209.4)),
  rain:ease(t,203.6,204.8)*(1-ease(t,208,209.6))};
}
export function drawSkyPass({ctx,cloud,t,reduced=false}){
 const {cover,rain}=skyPassAt(t);
 if(cover>0){
  ctx.save();
  if(reduced)ctx.globalAlpha*=cover;
  else ctx.translate(0,-1360*(1-cover));
  const sky=ctx.createLinearGradient(0,0,0,1360);
  sky.addColorStop(0,'#8ea9bf');sky.addColorStop(.65,'#bdcdd7');sky.addColorStop(.72,'#d2dcdf');sky.addColorStop(1,'rgba(210,220,223,0)');
  ctx.fillStyle=sky;ctx.fillRect(0,-400,1600,1760);
  const drift=reduced?0:(t-200)*18;
  cloud(-240+drift,40,2100,.65);
  cloud(1810-drift,380,1900,.68,true);
  cloud(-270+drift*.5,760,2150,1);
  ctx.restore();
 }
 if(rain>0){
  ctx.save();ctx.globalAlpha*=rain*.35;ctx.strokeStyle='#e9f2f6';ctx.lineWidth=1.6;ctx.lineCap='round';
  for(let i=0;i<28;i++){
   const x=80+(i*137)%1500,y=((reduced?i*71:(t-203.6)*155+i*71)%1050)-80;
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-5,y+22);ctx.stroke();
  }
  ctx.restore();
 }
}
export function inheritanceCamera(u){
 if(u<CRAFT_CUT){
  // First reveal the shared hands, then follow the cord toward the younger hand.
  const enter=ease(u,0,4.4),near=ease(u,5.2,CRAFT_CUT);
  return {shot:'craft',zoom:mix(mix(1.42,1.07,enter),1.8,near),
   x:mix(mix(920,800,enter),1120,near),y:mix(mix(380,450,enter),370,near)};
 }
 return patrolCamera(u);
}
