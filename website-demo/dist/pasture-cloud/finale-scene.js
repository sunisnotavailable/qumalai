// The mountain and meadow are connected by a poetic cloud match, not a mapped
// meltwater route. Two springs give inheritance its own visible passage of time.
import { drawWaterTrace } from './water-trace.js';

export function createFinaleScene({ctx,images,OM,ease,seg,mix,base,world,cloud,part}){
 const W=1600,H=900;
 const keys=[{t:145,x:790,y:530,zoom:1.7},{t:160,x:790,y:530,zoom:1.7},
  {t:166,x:790,y:530,zoom:1.65},{t:175,x:850,y:490,zoom:1.18},
  {t:178,x:850,y:490,zoom:1.18},{t:184,x:790,y:530,zoom:1.65},
  {t:192,x:790,y:530,zoom:1.65},{t:202,x:820,y:460,zoom:1.12},
  {t:210,x:800,y:450,zoom:1},{t:218,x:800,y:450,zoom:1}];
 const frames={asleep:[210,52,480,640],awake:[858,52,480,640],later:[1524,52,480,640]};
 const surface=document.createElement('canvas');surface.width=1600;surface.height=900;
 const sc=surface.getContext('2d');
 let cameraNow={x:790,y:530,zoom:1.7},target=null,traceTarget=null,traceNow=null;
 const leafSway=a=>Math.sin(a*.62)*2.2;
 function ellipse(c,x,y,rx,ry,color,width=0){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke();}else{c.fillStyle=color;c.fill();}}
 function vignette(color,alpha){ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle=color;ctx.fillRect(0,0,W,H);ctx.restore();}
 function riverMark(x,y,size,alpha){ctx.save();ctx.translate(x,y);ctx.scale(size,size);ctx.globalAlpha=alpha;ctx.lineCap='round';ctx.lineWidth=4;ctx.strokeStyle='#fff9e8';ctx.beginPath();ctx.moveTo(4,-23);ctx.bezierCurveTo(-28,-25,-27,-1,-4,1);ctx.bezierCurveTo(25,5,27,24,-5,25);ctx.stroke();ctx.restore();}
 function dayNight(t,start,end,strength=.42){const p=seg(t,start,end);return Math.sin(Math.PI*p)**2*strength;}
 function mountainSeasons(t,a){
  if(t<128||t>154)return;
  base();
  const night=dayNight(t,129,137,.46),warm=Math.sin(Math.PI*seg(t,136,145))*.14;
  vignette('#244568',night);vignette('#ffe9bd',warm);
  // One slow night passes, snow travels across the mountain, morning returns.
  ctx.save();ctx.globalAlpha=night;ellipse(ctx,1165,157,34,34,'#fff3d3');
  for(let i=0;i<16;i++)ellipse(ctx,145+(i*97)%1300,65+(i*41)%170,1.5,1.5,'#f8f3df');ctx.restore();
  const snowfall=Math.sin(Math.PI*seg(t,131,140))*.62;
  if(snowfall>0){ctx.save();ctx.globalAlpha=snowfall;for(let i=0;i<33;i++){const x=(i*137+a*9)%1650-25,y=(i*79+(t-131)*42)%950-30;ellipse(ctx,x,y,2.1,2.1,'#fffced');}ctx.restore();}
  cloud(1700-(t-128)*70,210,1800,.22*ease(t,128,132),true);
  // Broad cloud occlusion supplies a deliberate temporal/spatial ellipsis.
  const veil=Math.sin(Math.PI*seg(t,142,154));
  if(veil>0){cloud(-120,80,2350,veil*.94);cloud(1740,430,1950,veil*.92,true);}
 }
 function childPose(t,a,later=false){
  const depart=ease(t,later?193:167,later?207:176),bob=leafSway(a);
  return {x:mix(735,1195,depart),y:mix(635,730,depart)+bob*(1-depart)-Math.sin(depart*Math.PI)*45,
   h:mix(150,54,depart),alpha:later?ease(t,183,186)*(1-ease(t,207,212)):ease(t,152,157)*(1-ease(t,174,177))};
 }
 function sprite(kind,p,a,awake=1){
  if(p.alpha<=0)return;
  ctx.save();ctx.translate(p.x,p.y);const breath=1+Math.sin(a*1.25)*.014;ctx.scale(1/breath,breath);
  const scale=p.h/624;ctx.globalAlpha=p.alpha;
  // Both face poses share the same crop and bottom anchor. The crossfade is a
  // restrained eyelid change, with no positional dissolve between two bodies.
  if(kind==='first'){
   if(awake<1){ctx.globalAlpha=p.alpha;ctx.drawImage(images.offspring,...frames.asleep,-240*scale,-624*scale,480*scale,640*scale);}
   if(awake>0){ctx.globalAlpha=p.alpha*awake;ctx.drawImage(images.offspring,...frames.awake,-240*scale,-624*scale,480*scale,640*scale);}
  }else ctx.drawImage(images.offspring,...frames.later,-240*scale,-624*scale,480*scale,640*scale);
  ctx.restore();
 }
 function leaf(t,a){
  const retreat=ease(t,193,201);if(retreat>=1)return;
  // The near leaf leaves the frame with foreground parallax as the child
  // departs; dissolving it in place would leave a giant transparent leaf
  // superimposed over the river during the pullback.
  ctx.save();ctx.translate(-1550*retreat,160*retreat);ctx.drawImage(images.leaf,-180,60+leafSway(a),1450,1450*images.leaf.height/images.leaf.width);ctx.restore();
 }
 function rippleAt(x,y,t,alpha=1){
  ctx.save();for(let i=0;i<3;i++){const k=(t*.38+i/3)%1;ctx.globalAlpha=alpha*(1-k)*.6;ellipse(ctx,x,y,10+68*k,2+12*k,'#fffbed',1.4);}ctx.restore();
 }
 function along(points,progress){
  if(!points?.length)return null;
  const lengths=points.slice(1).map((p,i)=>Math.hypot(p.x-points[i].x,p.y-points[i].y));
  let remaining=lengths.reduce((a,b)=>a+b,0)*Math.max(0,Math.min(1,progress));
  for(let i=0;i<lengths.length;i++){
   if(remaining<=lengths[i]){const q=lengths[i]?remaining/lengths[i]:0;return {x:mix(points[i].x,points[i+1].x,q),y:mix(points[i].y,points[i+1].y,q)};}
   remaining-=lengths[i];
  }
  return points[points.length-1];
 }
 function inheritedWater(t,s,a,p,later=false){
  const appear=ease(t,later?182:151,later?186:157);
  const depart=ease(t,later?193:167,later?207:176),size=p.h/150;
  const alpha=appear*(1-ease(t,later?205:173,later?211:177));
  if(alpha<=0)return null;
  // A recognizable copy of the drawn route rests on the leaf, beside the
  // child's inherited IP mark. It follows the child only as the child departs.
  const rect={x:p.x-205*size,y:p.y-113*size,width:155*size,height:100*size};
  const warmth=later?ease(t,183,186):Math.max(s.wakeWarmth||0,ease(t,160,161.2));
  const illuminated=Math.max(0,Math.min(1,warmth));
  const traceProgress=Math.min(1,illuminated/.78),connect=Math.max(0,(illuminated-.78)/.22);
  const result=drawWaterTrace(ctx,s.waterPath,{...rect,alpha:alpha*.42,lineWidth:3.5*size});
  const points=Array.isArray(result)?result:result?.points;
  const front=along(points,traceProgress),end=points?.[points.length-1];
  if(illuminated>0)drawWaterTrace(ctx,s.waterPath,{...rect,alpha:alpha*.94,reveal:traceProgress,lineWidth:4.5*size});
  // The returning light reaches the child's lower body before its eyelids open.
  // Warmth is kept on release; there is no sudden reset or success flash.
  if(front&&illuminated>0){
   ctx.save();ctx.globalAlpha=alpha*(.22+.16*illuminated)*(1-depart)*(1-connect);
   ellipse(ctx,front.x,front.y,12*size,8*size,'#fff5d6');
   ctx.globalAlpha=alpha*.9*(1-depart)*(1-connect);ellipse(ctx,front.x,front.y,3.2*size,2.3*size,'#fffbed');ctx.restore();
  }
  if(end){
   const finish={x:p.x-15*size,y:p.y-42*size};
   ctx.save();ctx.globalAlpha=alpha*(.22+.64*connect);ctx.strokeStyle='#fff6dc';ctx.lineWidth=2.8*size;ctx.lineCap='round';
   ctx.beginPath();ctx.moveTo(end.x,end.y);ctx.quadraticCurveTo(end.x+30*size,end.y+14*size,finish.x,finish.y);ctx.stroke();ctx.restore();
   if(connect>0&&connect<1){const q=connect,inv=1-q;ctx.save();ctx.globalAlpha=alpha*.7;ellipse(ctx,inv*inv*end.x+2*inv*q*(end.x+30*size)+q*q*finish.x,inv*inv*end.y+2*inv*q*(end.y+14*size)+q*q*finish.y,4*size,3*size,'#fffbed');ctx.restore();}
  }
  return {rect,points:points||[],warmth:illuminated,front,connectorProgress:connect,alpha};
 }
 function littleLife(t,a){
  // A brief echo of the earlier pastoral life, embedded in the same meadow.
  const reveal=ease(t,193,202);if(reveal<=0)return;
  ctx.save();ctx.globalAlpha=reveal*.8;
  part('cast','sheep',330,444+Math.sin(a)*.5,44,45);part('cast','sheep',392,450,32,33);
  part('cast','yakBody',252,441,60,42);part('cast','yakHead',296,449,34,34);
  ctx.restore();
 }
 function waterCycle(t,a){
  if(t<191)return;
  const rise=ease(t,191,195)*(1-ease(t,198,201));
  ctx.save();ctx.globalAlpha=rise*.43;ctx.lineWidth=2.5;ctx.strokeStyle='#fffbed';ctx.lineCap='round';
  for(let i=0;i<10;i++){const x=940+(i*73)%420,y=730-((t-191)*65+i*37)%570;ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+18,y-35,x-13,y-70,x+20,y-105);ctx.stroke();}ctx.restore();
  const cover=ease(t,194,198)*(1-ease(t,202,208));
  if(cover>0){cloud(-320+(t-194)*18,-150,1850,cover*.86);cloud(1810-(t-194)*10,20,1350,cover*.65,true);}
  const rain=ease(t,198,200)*(1-ease(t,204,207));
  ctx.save();ctx.globalAlpha=rain*.52;ctx.strokeStyle='#f1f8ff';ctx.lineWidth=2;ctx.lineCap='round';
  for(let i=0;i<36;i++){const x=110+(i*103)%1400,y=170+((t-198)*110+i*73)%520;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-4,y+17);ctx.stroke();}ctx.restore();
  for(const [x,y] of [[1130,742],[985,629],[1270,533]])rippleAt(x,y,a,rain*.8);
  // The children become small moving water glints within the painted channels.
  if(t>202){ctx.save();const glow=ease(t,202,207)*(1-ease(t,214,218));
   for(let i=0;i<8;i++){const p=seg(t,202+i*.55,214+i*.35),x=1090+Math.sin(p*Math.PI*2+i*.15)*145,y=mix(760,455,p);ctx.globalAlpha=glow*.72;ellipse(ctx,x,y,7*(1-p)+2,2.5,'#fffbed');}ctx.restore();}
 }
 function render(t,s,a){
  target=null;traceTarget=null;traceNow=null;if(t<128)return;
  mountainSeasons(t,a);if(t<145)return;
  const reveal=ease(t,147.5,150);
  cameraNow=OM.camera(t,keys,{W,H,curve:OM.ease.sineInOut});
  // Compose the new region on a retained layer. Its reveal is hidden by cloud,
  // so sky/ground never pop behind an independently appearing character.
  sc.clearRect(0,0,W,H);sc.save();const m=OM.view(cameraNow,{W,H});sc.transform(...m);
  sc.drawImage(images.river,0,0,W,H);sc.restore();
  base();ctx.globalAlpha=reveal;ctx.drawImage(surface,0,0,W,H);
  world(cameraNow);ctx.globalAlpha=reveal;leaf(t,a);
  const p=childPose(t,a),second=childPose(t,a,true),wake=ease(t,160.7,164.2);
  // First spring: inherited light answers before eyelids open.
  if(t<178){
   traceNow=inheritedWater(t,s,a,p);
   const touch=(traceNow?.warmth||0)*.28;
   const response=Math.sin(Math.PI*seg(t,160,166));
   ctx.save();ctx.globalAlpha=reveal*(.16+touch+response*.42)*p.alpha;
   const glow=ctx.createRadialGradient(p.x,p.y-55,10,p.x,p.y-55,120);
   glow.addColorStop(0,'#fff2bd');glow.addColorStop(.45,'rgba(255,244,205,.65)');glow.addColorStop(1,'rgba(255,244,205,0)');
   ctx.fillStyle=glow;ctx.fillRect(p.x-120,p.y-175,240,240);ctx.restore();
   sprite('first',{...p,alpha:p.alpha*reveal},a,wake);
   if(t>=160&&t<167)rippleAt(p.x,p.y+2,t-160,(response+touch)*reveal);
  }
  if(t>=182){traceNow=inheritedWater(t,s,a,second,true);sprite('later',{...second,alpha:second.alpha*reveal},a,1);}
  waterCycle(t,a);
  base();
  // Empty leaf + a second dusk makes the next arrival a later generation.
  const secondNight=dayNight(t,176,183,.38);vignette('#294665',secondNight);
  if(secondNight>0){ctx.save();ctx.globalAlpha=secondNight;ellipse(ctx,1170,160,27,27,'#fff3dc');ctx.restore();}
  const spring=ease(t,182,185)*(1-ease(t,188,191));vignette('#fff0c9',spring*.075);
  if(t<155){
   // Let the horizon disappear into cloud before the next region becomes
   // legible. A slow landscape crossfade otherwise leaves a mountain ghost
   // visibly planted in the meadow.
   const whiteout=ease(t,145.5,148)*(1-ease(t,150,153.5));
   vignette('#f5f7ef',whiteout*.97);
   const veil=Math.sin(Math.PI*seg(t,143,155));cloud(-80,100,2250,veil*.9);cloud(1750,475,1750,veil*.82,true);
  }
  // The family's mark crosses the cloud match; it is a visual rhyme, not a route.
  if(t>147&&t<155){const k=seg(t,147,155);riverMark(mix(760,705,k),mix(555,570,k),mix(2.1,.8,k),Math.sin(k*Math.PI)*.65);}
  if(s.waiting==='wake'){
   const cx=W/2+(p.x-cameraNow.x)*cameraNow.zoom,cy=H/2+(p.y-p.h*.5-cameraNow.y)*cameraNow.zoom;
   target={x:cx,y:cy,rx:p.h*.48*cameraNow.zoom,ry:p.h*.62*cameraNow.zoom};
   if(traceNow){const r=traceNow.rect;traceTarget={x:W/2+(r.x+r.width/2-cameraNow.x)*cameraNow.zoom,
    y:H/2+(r.y+r.height/2-cameraNow.y)*cameraNow.zoom,rx:(r.width/2+26)*cameraNow.zoom,ry:(r.height/2+25)*cameraNow.zoom};}
  }
  return {camera:cameraNow,first:p,later:second,wakeTarget:target,traceTarget,waterTrace:traceNow};
 }
 function hitTest(x,y){return [target,traceTarget].some(p=>p&&((x-p.x)/p.rx)**2+((y-p.y)/p.ry)**2<=1);}
 return {render,hitTest,get target(){return target;},get traceTarget(){return traceTarget;}};
}
