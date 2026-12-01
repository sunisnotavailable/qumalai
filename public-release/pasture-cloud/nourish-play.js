// World-space rules for the painted first-nourishment scene.
export const WATER_START = {x:683,y:510};
export const ROOT = {x:903,y:752,r:35};
export const STONE = {x:795,y:637,rx:49,ry:35};
export const ASSIST_PATH = [{x:715,y:570},{x:711,y:654},{x:762,y:721},{x:845,y:750},{x:903,y:752}];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const inStone=p=>((p.x-STONE.x)/(STONE.rx+10))**2+((p.y-STONE.y)/(STONE.ry+8))**2<1;
export function createNourishPlay(){return {tip:{...WATER_START},target:{...WATER_START},path:[{...WATER_START}],holding:false,blocked:false,ready:false,done:false,assisted:false,assistIndex:0,travel:0};}
export function aimWater(play,x,y){
 if(!Number.isFinite(x)||!Number.isFinite(y)||play.done)return false;
 play.target={x:clamp(x,570,1100),y:clamp(y,505,805)};return true;
}
// Test the entire short motion segment, including a grazing contact between its endpoints.
function clearStep(from,to){
 const rx=STONE.rx+10,ry=STONE.ry+8,x=(from.x-STONE.x)/rx,y=(from.y-STONE.y)/ry;
 const dx=(to.x-from.x)/rx,dy=(to.y-from.y)/ry;
 const u=clamp(-(x*dx+y*dy)/(dx*dx+dy*dy||1),0,1);
 return (x+dx*u)**2+(y+dy*u)**2>=1;
}
function moveAlong(play,dx,dy){
 const distance=Math.hypot(dx,dy);
 if(distance<.01)return true;
 const steps=Math.ceil(distance/3);
 for(let i=0;i<steps;i++){
  const next={x:play.tip.x+dx/steps,y:play.tip.y+dy/steps};
  if(!clearStep(play.tip,next))return false;
  play.travel+=distance/steps;play.tip=next;
  if(Math.hypot(next.x-play.path.at(-1).x,next.y-play.path.at(-1).y)>4)play.path.push({...next});
 }
 return true;
}
function updateWater(play){
 if(play.path.length>500)play.path=play.path.filter((_,j)=>j%2===0||j===play.path.length-1);
 play.ready=Math.hypot(play.tip.x-ROOT.x,play.tip.y-ROOT.y)<=ROOT.r;
}
// Process every pointer movement before release. A stationary pointer cannot steer
// the traveller around a rock; only a fresh movement along its edge can do that.
export function dragWater(play,x,y){
 const previous=play.target,wasBlocked=play.blocked;
 if(!aimWater(play,x,y))return false;
 const mx=play.target.x-previous.x,my=play.target.y-previous.y;
 if(Math.hypot(mx,my)<.01)return true;
 play.blocked=!moveAlong(play,play.target.x-play.tip.x,play.target.y-play.tip.y);
 if(play.blocked&&wasBlocked){
  // The tangent is perpendicular to the normal of the elliptical stone.
  const tx=-(play.tip.y-STONE.y)/(STONE.ry+8)**2,ty=(play.tip.x-STONE.x)/(STONE.rx+10)**2;
  const length=Math.hypot(tx,ty),along=(mx*tx+my*ty)/length;
  const x=clamp(play.tip.x+tx/length*along,570,1100),y=clamp(play.tip.y+ty/length*along,505,805);
  moveAlong(play,x-play.tip.x,y-play.tip.y);
 }
 updateWater(play);return true;
}
export function stepWater(play,dt){
 if(play.done||(!play.holding&&!play.assisted)||!Number.isFinite(dt)||dt<=0)return;
 const route=play.assistRoute||ASSIST_PATH;
 if(play.assisted)play.target={...route[play.assistIndex]};
 const dx=play.target.x-play.tip.x,dy=play.target.y-play.tip.y,d=Math.hypot(dx,dy);
 if(d<2){if(play.assisted&&play.assistIndex<route.length-1)play.assistIndex++;return;}
 const scale=Math.min(1,220*Math.min(dt,.1)/d);
 play.blocked=!moveAlong(play,dx*scale,dy*scale);
 updateWater(play);
}
