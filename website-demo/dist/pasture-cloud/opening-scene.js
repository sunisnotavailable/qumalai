import { DEFAULT_WATER_PATH, smoothWaterPath, pointOnWaterPath, drawWorldWaterTrace } from './water-trace.js';

// Opening of the same painted story. A spring leaf and the family's river mark
// rhyme with the ending; the original spirit is distinct from its descendants.
export function createOpeningScene({ctx,images,atlas,OM,ease,seg,mix,base,world,cloud,part}){
 const W=1600,H=900;
 const keys=[{t:12,x:710,y:470,zoom:1.85},{t:24,x:720,y:480,zoom:1.7},
  {t:31,x:860,y:620,zoom:1.6},{t:32,x:860,y:620,zoom:1.6},
  {t:40,x:885,y:680,zoom:1.85},{t:44,x:885,y:680,zoom:1.85},
  {t:50,x:850,y:570,zoom:1.1},{t:56,x:850,y:570,zoom:1.1},
  {t:64,x:1020,y:665,zoom:1.65},{t:70,x:1220,y:735,zoom:2.8},
  {t:80,x:1280,y:747,zoom:3}];
 const companions=[{x:450,y:700,h:62},{x:1170,y:650,h:55},{x:1110,y:820,h:66}];
 let targets=[],cameraNow={x:710,y:470,zoom:1.85},routeNow=[],personalNow=[];
 const sway=a=>Math.sin(a*.62)*2.2;
 function ellipse(x,y,rx,ry,color,width=0){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(width){ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();}else{ctx.fillStyle=color;ctx.fill();}}
 function pose(name,x,y,h,alpha=1){
  if(alpha<=0)return;const p=atlas.parts[name],f=p.frame,b=p.bottomAnchorLocal,k=h/b[1];
  ctx.save();ctx.globalAlpha*=alpha;ctx.drawImage(images.openingCast,...f,x-b[0]*k,y-b[1]*k,f[2]*k,f[3]*k);ctx.restore();
 }
 function waterSpirit(x,y,h,a,awake=1,alpha=1){
  ctx.save();ctx.globalAlpha*=alpha;ctx.translate(x,y);const breath=1+Math.sin(a*1.3)*.012;ctx.scale(1/breath,breath);
  if(awake<1)pose('xiaomaquAsleep',0,0,h);
  if(awake>0)pose('xiaomaquAwake',0,0,h,awake);
  ctx.restore();
 }
 function ripple(x,y,a,strength=1){ctx.save();for(let i=0;i<3;i++){const p=(a*.23+i/3)%1;ctx.globalAlpha=strength*(1-p)*.62;ellipse(x,y,12+65*p,3+12*p,'#fffbed',1.6);}ctx.restore();}
 function projectTarget(kind,p){
  const m=OM.view(cameraNow,{W,H}),[x,y]=OM.project(m,p.x,p.y-p.h*.45);
  targets.push({kind,x,y,rx:Math.max(38,p.h*.51*cameraNow.zoom),ry:Math.max(42,p.h*.61*cameraNow.zoom)});
 }
 function travelRoute(s){
  const points=s.waterPath?.length>1?s.waterPath:DEFAULT_WATER_PATH;
  const first={x:683,y:510},stroke=points.map(p=>({x:p.x,y:p.y}));
  // Input begins near the sprite's centre, whereas its motion anchor is at
  // the foot. Join the nearby first point to that foot so release never makes
  // the spirit climb back up through its own body before it starts flowing.
  if(Math.hypot(stroke[0].x-first.x,stroke[0].y-first.y)<100){
   const dx=first.x-stroke[0].x,dy=first.y-stroke[0].y;let distance=0,previous=stroke[0];
   for(let i=0;i<stroke.length;i++){
    const raw=stroke[i];if(i)distance+=Math.hypot(raw.x-previous.x,raw.y-previous.y);
    const blend=1-Math.min(1,distance/150);
    stroke[i]={x:raw.x+dx*blend,y:raw.y+dy*blend};previous=raw;
   }
  }
  const route=[first,...stroke];
  const end=route.at(-1);
  // A broad, gentle bend returns any freely drawn line to the little sprout.
  // The visitor is never required to hit a small target to continue the story.
  if(Math.hypot(end.x-850,end.y-752)>8){
   route.push({x:mix(end.x,850,.55),y:mix(end.y,752,.65)},{x:850,y:752});
  }else route.push({x:850,y:752});
  return smoothWaterPath(route);
 }
 function mainPose(t,a){
  const fall=ease(t,32,40),join=ease(t,56,64),travel=ease(t,64,72);
  const flow=pointOnWaterPath(routeNow.length?routeNow:DEFAULT_WATER_PATH,fall);
  return {x:mix(mix(flow.x,975,join),1280,travel),
   y:mix(mix(flow.y+sway(a)*(1-fall),747,join),765,travel),
   h:mix(mix(100,76,fall),56,travel)};
 }
 function cloudRiver(t,a){
  base();ctx.drawImage(images.river,0,0,W,H);
  // A bright river-shaped opening between cloud banks, then its echo in water.
  const clouds=1-ease(t,7,11);
  cloud(-650+Math.sin(a*.08)*25,-230,2300,clouds*.96);
  cloud(2100-a*2,120,2100,clouds*.98,true);
  const mark= Math.sin(Math.PI*seg(t,1,10))*.55;
  ctx.save();ctx.globalAlpha=mark;ctx.lineWidth=16;ctx.lineCap='round';ctx.strokeStyle='#fcf8e8';ctx.beginPath();
  ctx.moveTo(1080,-40);ctx.bezierCurveTo(640,40,1220,240,770,350);ctx.bezierCurveTo(370,450,1200,520,750,760);ctx.stroke();ctx.restore();
 }
 function garden(t,a,alpha){
  world(cameraNow);ctx.globalAlpha=alpha;
  ctx.drawImage(images.garden,0,0,W,H);
  // Mirror only outside the painting for wide desktop aspect ratios.
  ctx.save();ctx.scale(-1,1);ctx.drawImage(images.garden,0,0,W,H);ctx.restore();
  ctx.save();ctx.translate(3200,0);ctx.scale(-1,1);ctx.drawImage(images.garden,0,0,W,H);ctx.restore();
  const exit=ease(t,33.5,43);
  if(exit<1){ctx.save();ctx.translate(-900*exit,-50*exit);ctx.drawImage(images.leaf,-180,-40+sway(a),1300,1300*images.leaf.height/images.leaf.width);ctx.restore();}
 }
 function nourishGround(t,a){
  const wet=ease(t,36,40),growth=ease(t,38,44);
  ctx.save();ctx.globalAlpha=.13*wet;ellipse(913,762,85+wet*16,20,'#487e9e');ctx.restore();
  if(wet>0)ripple(884,758,a,wet*(1-ease(t,45,49))*.6);
  // Root anchors are aligned; the folded leaves give way to the open pose.
  if(growth<1)pose('sproutClosed',930,760,mix(135,151,growth),1-growth);
  if(growth>0)pose('sproutOpen',930,760,151,growth);
  const flourishing=ease(t,58,64);
  if(flourishing>0){
   for(const [x,y,h] of [[1100,716,52],[1190,767,59],[1015,787,40]]){
    pose('sproutClosed',x,y,h,1-flourishing);pose('sproutOpen',x,y,h,flourishing);
   }
  }
 }
 function visitorWater(t,s,a){
  if(t<31.7||t>64)return;
  const drafting=s.waiting==='nourish'&&s.pathDraft?.length>1;
  const draft=drafting?smoothWaterPath(s.pathDraft):null;
  const visible=draft||routeNow,fall=ease(t,32,40),retreat=1-ease(t,51,63);
  if(!drafting&&t<=32)return;
  // A faint preview remains after release, while the moving water takes over
  // along exactly the same line; nothing disappears between input and film.
  drawWorldWaterTrace(ctx,visible,{alpha:(drafting?.7:.19)*retreat,lineWidth:3.1});
  if(!drafting)drawWorldWaterTrace(ctx,visible,{alpha:.8*retreat,reveal:fall,lineWidth:3.8});
  const tip=pointOnWaterPath(visible,drafting?1:fall);
  ctx.save();ctx.globalAlpha=.8*retreat;ellipse(tip.x,tip.y,5.4,3.3,'#fff6d9');ctx.restore();
  // Wet earth and tiny leaves appear only where the path reaches meadow soil.
  // The leaf sprites are existing art, kept small and widely spaced.
  const growth=drafting?.45:1,limit=drafting?1:fall;
  for(let i=1;i<=7;i++){
   const fraction=i/8;if(fraction>limit)break;
   const p=pointOnWaterPath(visible,fraction);if(p.y<620)continue;
   const bloom=drafting?growth:seg(fall,fraction,Math.min(1,fraction+.11));
   ctx.save();ctx.globalAlpha=.13*bloom*retreat;ellipse(p.x,p.y+4,24,7,'#638a9b');ctx.restore();
   const side=i%2?1:-1;
   pose('sproutOpen',p.x+side*15,p.y+3,18+15*bloom,bloom*retreat*.78);
  }
 }
 function riverPath(t,a){
  const flow=ease(t,54,64);if(flow<=0)return;
  ctx.save();ctx.lineCap='round';
  for(let i=0;i<4;i++){
   ctx.globalAlpha=flow*(.27-i*.045);ctx.strokeStyle=i%2?'#f3f5e4':'#7eb6e0';ctx.lineWidth=11-i*2;
   ctx.beginPath();ctx.moveTo(830,766+i*3);ctx.bezierCurveTo(955,825+i*5,1055,686+i*3,1295,768+i*2);ctx.stroke();
  }
  ctx.restore();
  for(let i=0;i<8;i++){
   const p=(a*.09+i/8)%1,x=mix(850,1300,p),y=760+Math.sin(p*Math.PI*2)*20;
   ctx.save();ctx.globalAlpha=flow*.7;ellipse(x,y,4+p*3,1.8,'#fffbed');ctx.restore();
  }
 }
 function render(t,s,a){
  targets=[];if(t>=80)return null;
  routeNow=travelRoute(s);personalNow=s.waterPath?.length>1?s.waterPath:DEFAULT_WATER_PATH;
  cameraNow=s.started?OM.camera(t,keys,{W,H,curve:OM.ease.sineInOut}):{x:500,y:475,zoom:1.6,rot:0};
  cameraNow.y=Math.min(cameraNow.y,H-H/(2*cameraNow.zoom));
  if(t>32&&t<40&&s.waterPath?.length>1){
   // A freely drawn river may reach beyond the old fixed close-up. Follow only
   // when necessary to keep its traveller in frame; the canonical landing is
   // already inside the original composition, so the next shot is unchanged.
   const p=mainPose(t,a),halfW=W/(2*cameraNow.zoom),halfH=H/(2*cameraNow.zoom),cy=p.y-p.h*.5;
   cameraNow.x=Math.max(p.x-halfW+90,Math.min(p.x+halfW-90,cameraNow.x));
   cameraNow.y=Math.max(cy-halfH+75,Math.min(cy+halfH-75,cameraNow.y));
   cameraNow.x=Math.max(halfW,Math.min(W-halfW,cameraNow.x));
   cameraNow.y=Math.max(halfH,Math.min(H-halfH,cameraNow.y));
  }
  if(t<14)cloudRiver(t,a);
  const handoff=ease(t,74,78),appearance=ease(t,9,14);
  if(t>=9){
   garden(t,a,appearance*(1-handoff));
   if(t<74){
    world(cameraNow);ctx.globalAlpha=appearance;
    visitorWater(t,s,a);nourishGround(t,a);riverPath(t,a);
    const p=mainPose(t,a),awake=ease(t,20.5,22.3),gone=1-ease(t,71,73.8);
    waterSpirit(p.x,p.y,p.h,a,awake,gone);
    const arrive=ease(t,46,50)*(1-ease(t,70,73));
    companions.forEach((origin,i)=>{
     const join=ease(t,52+i*.8,61+i*.8),travel=ease(t,64,72);
     const q={x:mix(mix(origin.x,950+i*30,join),1260+i*16,travel),
      y:mix(mix(origin.y,750+i*7,join)-Math.sin(join*Math.PI)*(28+i*12),767+i*5,travel)+Math.sin(a*1.2+i)*2,
      h:mix(origin.h,32,travel)};
     waterSpirit(q.x,q.y,q.h,a+i,1,arrive);
     if(s.waiting==='gather'){
      ripple(q.x,q.y+2,a+i,.55);
      projectTarget('gather',q);
     }
    });
    if(s.waiting==='nourish'){
     projectTarget('nourish',p);
     ctx.save();ctx.globalAlpha=s.dragging?.2:.1;ellipse(p.x,p.y-p.h*.45,p.h*.52,p.h*.62,'#fff5ce');ctx.restore();
    }
   }
  }
  base();
  // Clouds hide the first spatial ellipsis. The next is a close water match,
  // with a reflection opening onto the existing drinking-yak shot underneath.
  if(t>7&&t<16){
   const veil=ease(t,7.5,10)*(1-ease(t,11,15));
   ctx.save();ctx.globalAlpha=veil*.97;ctx.fillStyle='#f4f6ed';ctx.fillRect(0,0,W,H);ctx.restore();
   cloud(-150,50,2300,Math.sin(Math.PI*seg(t,7,16))*.75);
  }
  if(t>70){
   const light=ease(t,70.5,74)*(1-ease(t,76,79.5));
   ctx.save();ctx.globalAlpha=light*.98;ctx.fillStyle='#e9f4f6';ctx.fillRect(0,0,W,H);ctx.restore();
   for(let i=0;i<6;i++){
    const p=(a*.11+i/6)%1;
    ctx.save();ctx.globalAlpha=light*(1-p)*.6;ellipse(890,620,110+p*1300,20+p*250,'#fffdf0',4*(1-p)+1);ctx.restore();
   }
  }
  return {camera:cameraNow,main:mainPose(t,a),targets:[...targets],waterPath:personalNow.map(p=>({...p})),drawing:!!s.pathDraft?.length};
 }
 function hitTest(kind,x,y){return targets.some(p=>p.kind===kind&&((x-p.x)/p.rx)**2+((y-p.y)/p.ry)**2<=1);}
 function screenToWorld(x,y){
  const [a,b,c,d,e,f]=OM.view(cameraNow,{W,H}),det=a*d-b*c;
  if(!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(det)<1e-9)return null;
  return {x:(d*(x-e)-c*(y-f))/det,y:(a*(y-f)-b*(x-e))/det};
 }
 return {render,hitTest,screenToWorld,get targets(){return [...targets];}};
}
