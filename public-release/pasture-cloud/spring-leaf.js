export const SPRING_LEAF = Object.freeze({start:232, departure:244, quiet:6.2, windDuration:2.9});
const unit=n=>Math.max(0,Math.min(1,n));
const smooth=n=>{const q=unit(n);return q*q*(3-2*q);};
const WAKE_START = 1.25;
const REBOUND_DURATION = .32;
const HOP_DURATION = .75;
const EYES_OPEN_DELAY = .43;
const PULL_DISTANCE = 148;
export function createSpringLeaf(){
 return {age:0,angle:0,pull:0,held:false,grabY:0,grabAngle:0,rebound:null,windAge:0,windFrom:0,breeze:false,openTime:0,done:false};
}
export function beginSpringLeaf(leaf,y){
 if(!Number.isFinite(y)||leaf.angle>=1||leaf.held||leaf.rebound)return false;
 leaf.held=true;leaf.grabY=y;leaf.grabAngle=leaf.angle;return true;
}
export function moveSpringLeaf(leaf,y){
 if(!leaf.held||!Number.isFinite(y))return false;
 leaf.pull=unit((y-leaf.grabY)/PULL_DISTANCE);
 leaf.angle=leaf.grabAngle+(1-leaf.grabAngle)*leaf.pull*.8;
 return true;
}
export function releaseSpringLeaf(leaf){
 if(!leaf.held)return false;
 leaf.held=false;
 if(leaf.pull>=.08){
  leaf.rebound={age:0,pull:leaf.pull,angle:leaf.angle};
 }else{
  leaf.pull=0;leaf.breeze=true;leaf.windAge=0;leaf.windFrom=leaf.angle;
 }
 return true;
}
export function tickSpringLeaf(leaf,dt){
 if(!(dt>0)||!Number.isFinite(dt))return leaf;
 const prev=leaf.age;leaf.age+=dt;
 if(leaf.held)return leaf;
 if(leaf.rebound){
  const rebound=leaf.rebound;
  rebound.age+=dt;
  const progress=unit(rebound.age/REBOUND_DURATION);
  leaf.pull=rebound.pull*(1-progress)**2;
  leaf.angle=rebound.angle+(1-rebound.angle)*smooth(progress);
  leaf.openTime=Math.max(0,rebound.age-REBOUND_DURATION);
  leaf.done=leaf.openTime>=2.8;
  return leaf;
 }
 if(leaf.angle>=1){leaf.openTime+=dt;leaf.done=leaf.openTime>=2.8;return leaf;}
 if(!leaf.breeze){
  if(leaf.age<=SPRING_LEAF.quiet)return leaf;
  dt=leaf.age-Math.max(prev,SPRING_LEAF.quiet);
  leaf.breeze=true;leaf.windFrom=leaf.angle;
 }
 const duration=SPRING_LEAF.windDuration*(1-leaf.windFrom*.65);
 leaf.windAge+=dt;leaf.angle=leaf.windFrom+(1-leaf.windFrom)*smooth(leaf.windAge/duration);
 if(leaf.angle===1){leaf.openTime=Math.max(0,leaf.windAge-duration);leaf.done=leaf.openTime>=2.8;}
 return leaf;
}
export function sampleSpringLeaf(elapsed){return tickSpringLeaf(createSpringLeaf(),Math.max(0,elapsed));}
const wakeAge=leaf=>leaf.rebound?leaf.rebound.age-REBOUND_DURATION*.7:leaf.openTime-WAKE_START;
export function springEyes(leaf){return smooth((wakeAge(leaf)-EYES_OPEN_DELAY)/.22);}
export function springHop(leaf){
 const progress=unit(wakeAge(leaf)/HOP_DURATION);
 return 4*progress*(1-progress);
}
export function springGlance(leaf){return smooth((leaf.openTime-2.2)/.6);}
