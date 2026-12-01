const clamp=n=>Math.max(0,Math.min(1,n));
const ease=n=>(1-Math.cos(Math.PI*clamp(n)))/2;
export const CLOUD_TRAVEL=270;
export const CLOUD_EXIT=3.2;
export const CLOUD_ENTRY=1.2;
export function cloudInputReady(p){return (p.fromWisp||p.age>=CLOUD_ENTRY)&&p.phase==='explore'&&!p.released&&!p.assisted;}
export function cloudFocus(p){return ease(p.fromWisp?p.height/.55:p.age/CLOUD_ENTRY)*(p.phase==='out'?1-ease(p.exitTime/CLOUD_EXIT):1);}
// Keep the new altitude through the handoff, blending into the mountain journey.
export function cloudLift(s){return s.waiting==='cloud'?s.cloudPlay.height:s.cloudPlay.finished?1-ease((s.time-198)/9):0;}
export function createCloudPlay(){return {fromWisp:true,wind:null,height:0,density:0,age:0,formed:false,holding:false,drag:null,assisted:false,assistTime:0,phase:'explore',exitTime:0,finished:false,released:false,settleTime:0,hint:''};}
export function cloudDensity(height){return clamp((height-.25)/.6);}
export function cloudReady(p){return p.height>=.94;}
export function beginCloud(p,y,wind,x){
 if(p.phase!=='explore'||p.assisted||p.released||p.holding||!Number.isFinite(y))return false;
 p.holding=true;p.hint='';
 if(wind&&Number.isFinite(wind.x)&&Number.isFinite(wind.y))p.wind={...wind};
 p.drag={y,x,height:p.height,lastY:y,wind:p.wind?{...p.wind}:null};return true;
}
export function moveCloud(p,y,x){
 if(!p.holding||!p.drag||!Number.isFinite(y))return false;
 const next=clamp(p.drag.height+(p.drag.y-y)/CLOUD_TRAVEL);
 p.hint=next<p.height-.04?'风带回较暖处，云滴渐渐散去':'';
 p.height=p.fromWisp?next:Math.max(p.height,next);p.drag.lastY=y;
 // The grabbed wind stays in screen coordinates; the story camera may recenter
 // Xiaomaqu without pulling this same strand away from the pointer.
 if(p.drag.wind){
  p.wind={x:p.drag.wind.x+(Number.isFinite(x)&&Number.isFinite(p.drag.x)?x-p.drag.x:0),y:p.drag.wind.y-(p.height-p.drag.height)*CLOUD_TRAVEL};
 }
 return true;
}
export function cancelCloud(p){p.holding=false;p.drag=null;}
export function releaseCloud(p){
 if(p.phase!=='explore')return false;
 cancelCloud(p);
 if(cloudReady(p)){p.released=true;p.settleTime=0;p.hint='';}
 return true;
}
export function nudgeCloud(p,dy){
 if(p.phase!=='explore'||p.assisted||p.released||!Number.isFinite(dy))return false;
 const prior=p.height;cancelCloud(p);p.height=clamp(p.height+(p.fromWisp?-dy:Math.max(0,-dy))/CLOUD_TRAVEL);if(p.wind)p.wind.y-=(p.height-prior)*CLOUD_TRAVEL;return true;
}
export function departCloud(p){if(p.phase!=='explore')return false;cancelCloud(p);p.assisted=false;p.phase='out';p.exitTime=0;return true;}
export function tickCloud(p,dt){
 if(!Number.isFinite(dt)||dt<=0||p.finished)return;
 p.age+=dt;
 if(p.phase==='out'){
  p.exitTime+=dt;p.height+=(1-p.height)*(1-Math.exp(-dt*2.8));
  p.density+=(1-p.density)*(1-Math.exp(-dt*2.8));
  if(p.exitTime>=CLOUD_EXIT){p.height=1;p.finished=true;}return;
 }
 if(p.assisted&&!p.released){
  p.assistTime+=dt;p.height=Math.min(1,p.height+dt*.22);
  if(p.height===1)releaseCloud(p);
 }
 p.density+=(cloudDensity(p.height)-p.density)*(1-Math.exp(-dt*3.8));
 if(p.density>.72)p.formed=true;
 // A quick drag-and-release still lets the condensation be seen before departure.
 if(p.released){p.settleTime+=dt;if(p.settleTime>=1.2&&p.formed)departCloud(p);}
}
export function cloudBeat(p){
 if(p.phase==='out')return 'out';
 if(p.released)return 'released';
 if(cloudReady(p))return 'ready';
 if(p.density>.65)return 'formed';
 if(p.height>.25)return 'cooling';
 return 'start';
}
