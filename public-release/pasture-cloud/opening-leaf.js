const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const mix=(a,b,p)=>a+(b-a)*p;
const ramp=(t,a,b)=>clamp((t-a)/(b-a),0,1);
const ease=(t,a,b)=>{const p=ramp(t,a,b);return p*p*(3-2*p);};
export const LEAF_RELEASE=24.25;
const TOUCHDOWN=30.4;
const perch={x:683,y:510};
const minX=610,maxX=906;
// Separate the original painted blade from the surrounding clump once.
// Both layers use the same source pixels and remain aligned at release.
function splitLeaf(image){
 const blade=document.createElement('canvas');blade.width=image.width;blade.height=image.height;
 const c=blade.getContext('2d');c.beginPath();
 c.moveTo(0,800);c.bezierCurveTo(90,540,180,400,335,363);
 c.bezierCurveTo(545,322,742,400,875,505);
 c.bezierCurveTo(930,550,979,609,1025,654);
 c.bezierCurveTo(913,633,818,562,719,505);
 c.bezierCurveTo(555,420,412,400,300,430);
 c.bezierCurveTo(175,463,70,662,0,850);c.closePath();c.clip();c.drawImage(image,0,0);
 const rest=document.createElement('canvas');rest.width=image.width;rest.height=image.height;
 const r=rest.getContext('2d');r.drawImage(image,0,0);r.globalCompositeOperation='destination-out';r.drawImage(blade,0,0);
 return {blade,rest};
}
export function createOpeningLeaf(image,reduced){
 const enabled=new URLSearchParams(location.search).get('openingLeaf')!=='off';
 const {blade,rest}=splitLeaf(image);
 let landingX=715,drag=null,view=null,applied=null;
 function reset(){landingX=715;drag=null;view=null;applied=null;}
 function pose(t){
  const progress=ease(t,LEAF_RELEASE,TOUCHDOWN);
  const drift=reduced?0:Math.sin(progress*2*Math.PI)*26*Math.sin(progress*Math.PI);
  const x=mix(perch.x,715,progress)+(landingX-715)*(.72+.28*progress)+drift;
  // The near edge of the dry clearing curves behind the stone. Every point
  // along it remains on open soil, including when the visitor steers far right.
  const groundY=657-82*Math.exp(-(((landingX-795)/72)**2));
  const settle=Math.sin(ramp(t,TOUCHDOWN,TOUCHDOWN+.46)*Math.PI)*(reduced?0:2.3);
  return {x,y:mix(perch.y,groundY,progress)-Math.sin(progress*Math.PI)*12+settle,
   angle:reduced?0:Math.sin(progress*2*Math.PI+.3)*Math.sin(progress*Math.PI)*.14,
   progress,groundY};
 }
 function update(t,s,project){
  view=null;
  if(!enabled||!s.started||t<12||t>45)return null;
  const p=pose(t),[x,y]=project(p.x,p.y);
  if(t>=TOUCHDOWN&&s.nourishPlay!==applied&&!s.waterGuided&&!s.nourishPlay?.done){
   // The first ground drag starts exactly where THIS leaf settled.
   const water=s.nourishPlay;if(water){
    const point={x:landingX,y:p.groundY};water.tip={...point};water.target={...point};water.path=[{...point}];applied=water;
   }
  }
  const canSteer=t>=LEAF_RELEASE&&t<TOUCHDOWN&&s.mode==='interactive'&&!s.waiting;
  if(!canSteer)drag=null;
  const interactive=canSteer&&!s.paused;
  view={active:t>=LEAF_RELEASE&&t<TOUCHDOWN,canSteer:interactive,landed:t>=TOUCHDOWN,dragging:!!drag,
   target:{x,y,rx:137,ry:73},world:p,hint:interactive&&!drag?'左右拖动叶片，选一处落脚。':'',landingX};
  return view;
 }
 function input(type,q,s){
  if(type==='cancel'||type==='up'){const was=!!drag;drag=null;return was;}
  if(!view?.canSteer||s.paused)return false;
  if(type==='left'||type==='right'){landingX=clamp(landingX+(type==='left'?-24:24),minX,maxX);return true;}
  if(!q)return false;
  if(type==='down'){
   const hit=view.target;
   if(((q.x-hit.x)/hit.rx)**2+((q.y-hit.y)/hit.ry)**2>1)return false;
   drag={x:q.x,from:landingX};return true;
  }
  if(type==='move'&&drag){landingX=clamp(drag.from+(q.x-drag.x)*.77,minX,maxX);return true;}
  return false;
 }
 function draw(ctx,t,show){
  if(!view||show<=.001||t<LEAF_RELEASE)return;
  const p=view.world,alpha=show*(1-ease(t,33,36));
  if(alpha<=0)return;
  ctx.save();ctx.globalAlpha*=alpha;
  // A loose leaf casts a shadow directly at its selected touchdown point.
  const hover=ease(t,LEAF_RELEASE,26.5);
  ctx.save();ctx.fillStyle='#465949';ctx.globalAlpha*=hover*(.15+.26*p.progress);
  ctx.filter='blur(2px)';ctx.beginPath();ctx.ellipse(landingX+4,p.groundY+15,40+24*p.progress,4+2*p.progress,-.02,0,Math.PI*2);ctx.fill();ctx.restore();
  ctx.translate(p.x,p.y);ctx.rotate(p.angle);
  ctx.scale(1,1-.23*ease(t,TOUCHDOWN-.17,TOUCHDOWN+.46));ctx.drawImage(blade,-180-perch.x,-40-perch.y,1300,1300*image.height/image.width);
  ctx.restore();
 }
 function drawRim(ctx,t,show){
  if(!view||show<=0||t<LEAF_RELEASE||t>33)return;
  const p=view.world;
  ctx.save();ctx.globalAlpha*=show*(1-ease(t,31.5,33));
  ctx.translate(p.x,p.y);ctx.rotate(p.angle);
  ctx.scale(1,1-.23*ease(t,TOUCHDOWN-.17,TOUCHDOWN+.46));
  // Repaint only the near edge over the last few pixels of the body.
  ctx.beginPath();ctx.rect(-42,-3,70,23);ctx.clip();
  ctx.drawImage(blade,-180-perch.x,-40-perch.y,1300,1300*image.height/image.width);ctx.restore();
 }
 return {update,draw,drawRim,input,reset,rest,get current(){return view;},get enabled(){return enabled;}};
}
