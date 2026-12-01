import {drawBite} from './meadow-bite.js';
import {drawPackedBag} from './meadow-bag.js';
import {createPastureDetails} from './pasture-details.js';
import {meadowTarget,meadowReady,meadowInstruction,MEADOW_ROOT,SHEEP_MOUTH,MEADOW_WATER,YARN_HAND,YARN_DISTANCE} from './meadow-play.js';
import {drawWorldWaterTrace,smoothWaterPath} from './water-trace.js';
import {approachingMeadow,MEADOW_APPROACH_START,MEADOW_APPROACH_END,meadowApproachCaption} from './meadow-handoff.js';

export function createMeadowScene({ctx,images,base,part,ease,mix,reduced}){
 const details=createPastureDetails({ctx,images,ease,mix,reduced});
 function ellipse(x,y,rx,ry,color,width=0){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.fillStyle=color;width?ctx.stroke():ctx.fill();}
 function wash(alpha){ctx.save();ctx.globalAlpha*=alpha;ctx.fillStyle='#e6ece2';ctx.fillRect(0,0,1600,900);ctx.restore();}
 function spirit(x,y,a,h=90){
  const pulse=reduced?0:Math.sin(a)*.012;
  ctx.save();ctx.translate(x,y+(reduced?0:Math.sin(a)*1.3));
  ctx.scale(1-pulse,1+pulse);part('cast','xiaomaqu',-h*34/90,-h,h*68/90,h);ctx.restore();
 }
 function grazing(p,a,showSpirit=true){
  const t=p.phase==='graze-response'?p.clock:p.phase==='spin-enter'?2.85:0;
  const blade={x:p.blade.x*835/1600,y:p.blade.y*470/900};
  ctx.save();ctx.scale(1600/835,900/470);
  const offering=p.phase==='graze'||p.phase==='graze-response';
  drawBite(ctx,images.grazing,t,blade,{highlight:p.phase==='graze',offering});ctx.restore();
  const wet=p.phase==='water'?Math.max(0,1-Math.hypot(p.tip.x-MEADOW_ROOT.x,p.tip.y-MEADOW_ROOT.y)/180):1;
  ctx.save();ctx.globalAlpha=.2*wet;ellipse(1100,715,90,15,'#437f8c');ctx.restore();
  const trace=p.phase==='water'?1:p.phase==='water-response'?1-ease(p.clock,.3,1.6):0;
  if(trace>0&&p.trail.length>1)drawWorldWaterTrace(ctx,smoothWaterPath(p.trail),{alpha:.42*trace,lineWidth:2.6});
  const retreat=p.phase==='water'?0:p.phase==='water-response'?ease(p.clock,0,1.7):1;
  if(showSpirit)spirit(mix(p.tip.x,1360,retreat),mix(p.tip.y,825,retreat),a);
 }
 function spinning(p,a){
  // Existing painted hands and loose wool; no fibre is plucked from a live sheep.
  ctx.save();ctx.translate(800,480);ctx.scale(4.4,4.4);details.spinning(.8+p.yarn*1.35,p.yarn);ctx.restore();
  const shade=ctx.createLinearGradient(0,0,0,300);shade.addColorStop(0,'#e8e9dcbb');shade.addColorStop(1,'#e8e9dc00');ctx.fillStyle=shade;ctx.fillRect(0,0,1600,300);
  spirit(245,800,a);
  if(p.phase==='spin'&&p.work==='draw'){
   const x=YARN_HAND.x+p.yarn*YARN_DISTANCE,end=YARN_HAND.x+YARN_DISTANCE,y=YARN_HAND.y;
   // A faint unfinished strand ends in a visible knot; the fingertips travel to it.
   ctx.save();ctx.lineWidth=2;ctx.strokeStyle='#faf0cc88';ctx.setLineDash([3,7]);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(end,y);ctx.stroke();ctx.setLineDash([]);
   ellipse(end,y,8,11,meadowReady(p)?'#fff2b9':'#ece2b4',2.2);ctx.restore();
  }
 }
 function tentArrival(p,a){
  // Cut on the same indigo stripe. The second bag is already standing
  // inside the tent; pulling back reveals the worker and felt beside it.
  const u=ease(p.clock,.14,2.5);
  const z=reduced?1.13:mix(2.5,1.13,u);
  const x=reduced?800:mix(320,800,u),y=reduced?475:mix(630,475,u);
  ctx.save();ctx.translate(800,450);ctx.scale(z,z);ctx.translate(-x,-y);
  ctx.filter='saturate(.92)';ctx.drawImage(images.tentLife,0,0,1600,900);ctx.restore();
  spirit(mix(245,320,u),mix(800,748,u),a,mix(90,110,u));
 }
 function approach(s,a,b){
  if(!approachingMeadow(s,b))return null;
  base();
  const u=ease(b,MEADOW_APPROACH_START,MEADOW_APPROACH_END-1);
  const found=s.lens.found.find(p=>p.id==='sheep');
  const origin=found||{x:322,y:473};
  // Enlarge the very same sheep image that was visible inside the retained lens.
  // First grow the remembered miniature to its full image scale, then open
  // the aperture. This avoids a giant muzzle or exposing the image's edges.
  const imageOpen=ease(b,MEADOW_APPROACH_START,MEADOW_APPROACH_START+4);
  const spread=ease(b,MEADOW_APPROACH_START+4,MEADOW_APPROACH_END-1);
  const cx=mix(origin.x,800,imageOpen),cy=mix(origin.y,450,imageOpen),radius=mix(33,350,imageOpen)+650*spread;
  ctx.save();
  if(reduced)ctx.globalAlpha=u;
  else{ctx.beginPath();ctx.arc(cx,cy,radius,0,Math.PI*2);ctx.clip();}
  if(!reduced){
   const scale=mix((33/175)/(1600/835),1,imageOpen);
   ctx.translate(mix(origin.x-444*33/175,0,imageOpen),mix(origin.y-242*33/175,0,imageOpen));ctx.scale(scale,scale);
  }
  grazing(s.meadowPlay,a,false);ctx.restore();
  if(!reduced&&u<1){ctx.save();ctx.globalAlpha=(1-u)*.75;ellipse(cx,cy,radius,radius,'#f1edce',2.5);ctx.restore();}
  // Only one Xiaomaqu crosses from the creek to the next action's exact position.
  const walk=reduced?(u<.5?0:1):ease(b,MEADOW_APPROACH_START,MEADOW_APPROACH_END-.5);
  ctx.save();if(reduced)ctx.globalAlpha=Math.abs(1-2*u);
  spirit(mix(505,MEADOW_WATER.x,walk),mix(752,MEADOW_WATER.y,walk),a,mix(78,90,walk));
  ctx.restore();
  if(b>MEADOW_APPROACH_END)wash(ease(b,MEADOW_APPROACH_END,110));
  return {handoff:true,phase:'approach',target:null,caption:meadowApproachCaption(s,b),progress:u};
 }
 function render(s,a,b){
  if(s.waiting!=='meadow')return approach(s,a,b);
  const p=s.meadowPlay;base();
  const spin=['spin','finish','out'].includes(p.phase)||(p.phase==='spin-enter'&&p.clock>=.8);
  // The choice opens on this exact settled composition. Closing it simply
  // enables the existing objects; no second wash or introduction is needed.
  if(p.phase==='out')tentArrival(p,a);
  else if(!spin)grazing(p,a);
  else if(p.work==='to-bag'){
   // Follow the thread into a match cut on the weave, then reveal where
   // that weave belongs. The interactive targets appear after the camera rests.
   const t=p.clock,first=t<1.1;
   const u=first?ease(t,0,1.1):ease(t,1.1,3.05);
   const z=reduced?1:first?mix(1,1.95,u):mix(1.95,1,u);
   const x=reduced?800:first?mix(800,1230,u):mix(736,800,u);
   const y=reduced?450:first?mix(450,565,u):mix(579,450,u);
   ctx.save();ctx.translate(800,450);ctx.scale(z,z);ctx.translate(-x,-y);
   if(first)spinning(p,a);else drawPackedBag(ctx,images,p);
   ctx.restore();
   if(!first)spirit(245,800,a);
  }
  else if(p.work==='draw')spinning(p,a);
  else {drawPackedBag(ctx,images,p);spirit(245,800,a);}
  if(p.phase==='spin-enter')wash(Math.sin(Math.PI*Math.min(1,p.clock/1.6))**2);
  const target=meadowTarget(p);
  const ready=meadowReady(p);
  if(target&&!p.assisted){
   const pulse=reduced?0:Math.sin(a*1.8)*2;
   ctx.save();ctx.globalAlpha=p.holding?.8:.95;
   if(p.phase==='water')ellipse(target.x,target.y+40,42+pulse,11,'#fff8de',2.4);
   else if(!(p.phase==='graze'&&p.holding))ellipse(target.x,target.y,ready?22:15+pulse,ready?18:13,'#fff8de',2.6);
   if(p.phase==='graze'&&p.holding&&!ready){ellipse(SHEEP_MOUTH.x,SHEEP_MOUTH.y,29,18,'#fff8de88',2);}
   ctx.restore();
  }
  const label=target&&!p.assisted?{x:target.x,y:p.work==='pack'?target.y-95:target.y+(p.work==='thread'||p.work==='cinch'?109:spin?86:92),text:p.hint||meadowInstruction(p)}:null;
  return {target,phase:p.phase,spin,ready,label};
 }
 return {render};
}
