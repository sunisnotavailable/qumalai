import {PORES,rootBeat,rootView,rootTraveller,growthAt,drawDryEarth,drawSoilSection} from './root-soil.js';
import { ROOT, STONE } from './nourish-play.js';
import { DEFAULT_WATER_PATH, smoothWaterPath, pointOnWaterPath, drawWorldWaterTrace } from './water-trace.js';
import {createOpeningLeaf,LEAF_RELEASE} from './opening-leaf.js';
import {createOpeningPanorama} from './opening-panorama.js';
import {createLeopardHead} from './leopard-head.js';

// Opening of the same painted story. A spring leaf and the family's river mark
// rhyme with the ending; the original spirit is distinct from its descendants.
export function createOpeningScene({ctx,images,atlas,OM,ease,seg,mix,base,world,cloud,part,reduced=false}){
 const W=1600,H=900;
 const landing=createOpeningLeaf(images.openingLeaf,reduced);
 const panorama=createOpeningPanorama({ctx,images,base,world,cloud,ease,mix,reduced});
 const keys=[{t:12,x:710,y:470,zoom:1.85},{t:24,x:720,y:480,zoom:1.7},
  {t:31,x:860,y:620,zoom:1.6},{t:32,x:860,y:620,zoom:1.6},
  {t:40,x:885,y:680,zoom:1.85},{t:44,x:885,y:680,zoom:1.85},
  {t:50,x:850,y:570,zoom:1.25},{t:56,x:850,y:570,zoom:1.25},
  {t:64,x:938,y:665,zoom:1.65},{t:66.2,x:938,y:680,zoom:2.68},
  {t:69,x:1262,y:649,zoom:2.37},{t:76.7,x:1262,y:649,zoom:2.37}];
 const companions=[{x:450,y:700,h:62},{x:1170,y:650,h:55},{x:1110,y:820,h:66}];
 let targets=[],cameraNow={x:710,y:470,zoom:1.85},routeNow=[],personalNow=[],gatherNow=null;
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
  targets.push({kind,index:p.index,x,y,rx:Math.max(38,p.h*.51*cameraNow.zoom),ry:Math.max(42,p.h*.61*cameraNow.zoom)});
 }
 function travelRoute(s){
  const points=s.waterPath?.length>1?s.waterPath:DEFAULT_WATER_PATH;
  const leaf=landing.current;
  const first=leaf?.landed?{x:leaf.landingX,y:leaf.world.groundY}:{x:683,y:510};
  if(leaf?.landed&&!s.waterPath?.length){
   // Stay on the open side of the stone if this visitor switches to watching.
   const side=first.x>=STONE.x?880:710;
   return smoothWaterPath([first,{x:side,y:first.y},{x:side,y:711},{x:850,y:752}]);
  }
  const stroke=points.map(p=>({x:p.x,y:p.y}));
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
 function mainPose(t,a,s={}){
  const fall=ease(t,32,40),join=ease(t,56,64),travel=ease(t,64,72);
  let flow=pointOnWaterPath(routeNow.length?routeNow:DEFAULT_WATER_PATH,fall);
  if(landing.current&&t<=32)flow=landing.current.world;
  if(s.waterGuided){const q=s.nourishPlay.tip;flow={x:mix(q.x,850,fall),y:mix(q.y,752,fall)};}
  return {x:mix(mix(flow.x,975,join),1280,travel),
   y:mix(mix(flow.y+(t<LEAF_RELEASE?0:sway(a)*(1-fall)),747,join),765,travel),
   h:mix(mix(s.waterGuided?mix(100,76,Math.min(1,s.nourishPlay.travel/200)):100,76,fall),56,travel)};
 }
 function cloudRiver(t,a){
  panorama.story(t,a);
  const mark= Math.sin(Math.PI*seg(t,1,10))*.55;
  ctx.save();ctx.globalAlpha=mark;ctx.lineWidth=16;ctx.lineCap='round';ctx.strokeStyle='#fcf8e8';ctx.beginPath();
  ctx.moveTo(1080,-40);ctx.bezierCurveTo(640,40,1220,240,770,350);ctx.bezierCurveTo(370,450,1200,520,750,760);ctx.stroke();ctx.restore();
 }
 // The cat steps from the original sloping ledge onto the next painted rock.
 // Face it into the bank so its curled tail stays inside the source painting.
 const leopardOnBank={frontX:1545,frontY:668.5,width:336.6,tilt:.14};
 let leopardHead;
 function bankLeopard(t){
  ctx.save();
  ctx.translate(leopardOnBank.frontX,leopardOnBank.frontY);
  ctx.scale(-1,1);
  ctx.rotate(leopardOnBank.tilt);
  const scale=leopardOnBank.width/images.leopard.width;
  ctx.scale(scale,scale);
  ctx.translate(-90,-425);
  for(const [x,y,rx] of [[90,425,29],[211,389,25],[306,349,25],[438,343,28]]){
   ellipse(x,y,rx,6,'rgba(71,78,86,.28)');
  }
  if(!reduced && !leopardHead)leopardHead=createLeopardHead(images.leopard);
  ctx.drawImage(leopardHead?leopardHead(t-66.2):images.leopard,0,0);
  ctx.restore();
 }
 function garden(t,a,alpha){
  world(cameraNow);ctx.globalAlpha=alpha;
  ctx.drawImage(images.garden,0,0,W,H);
  // Mirror only outside the painting for wide desktop aspect ratios.
  ctx.save();ctx.scale(-1,1);ctx.drawImage(images.garden,0,0,W,H);ctx.restore();
  ctx.save();ctx.translate(3200,0);ctx.scale(-1,1);ctx.drawImage(images.garden,0,0,W,H);ctx.restore();
  // At 66.2 the ledge is outside the shot. The pan reveals the cat on the rock.
  if(t>=66.2 && alpha>0)bankLeopard(t);
  const exit=landing.enabled?ease(t,LEAF_RELEASE,30.8):ease(t,33.5,43);
  if(exit<1){ctx.save();ctx.translate(-900*exit,-50*exit);ctx.drawImage(landing.enabled&&t>=LEAF_RELEASE?landing.rest:images.openingLeaf,-180,-40,1300,1300*images.openingLeaf.height/images.openingLeaf.width);ctx.restore();}
 }
 function nourishGround(t,a,s,section){
  const wet=section?Math.min(1,section.root.elapsed/3):(s.waterGuided?ease(t,32,35):ease(t,38,42));
  const growth=s.nourishPlay?.rootWatch?growthAt(s.nourishPlay.rootWatch):section?growthAt(section.root):ease(t,42,45.2);
  drawDryEarth(ctx,ease(t,23,27)*(1-growth)*(1-(section?.opacity||0)));
  drawSoilSection(ctx,section,reduced?0:a,images.garden);
  ctx.save();ctx.globalAlpha=.13*wet;ellipse(913,762,85+wet*16,20,'#487e9e');ctx.restore();
  if(wet>0)ripple(884,758,a,wet*(1-ease(t,45,49))*.6);
  // Root anchors are aligned; the folded leaves give way to the open pose.
  if(growth<1){
   // Bend the existing painted leaves around their planted base.
   ctx.save();ctx.translate(930,757);ctx.rotate(.32*(1-growth));
   ctx.scale(1,.69+.31*growth);ctx.filter='saturate(.59)';
   pose('sproutClosed',0,0,136,1-growth);ctx.restore();
  }
  if(growth>0){ctx.save();ctx.translate(930,760);ctx.rotate(Math.sin(a*1.2)*.018*growth);pose('sproutOpen',0,0,151,growth);ctx.restore();}
  const flourishing=ease(t,58,64);
  if(flourishing>0){
   for(const [x,y,h] of [[1100,716,52],[1190,767,59],[1015,787,40]]){
    pose('sproutClosed',x,y,h,1-flourishing);pose('sproutOpen',x,y,h,flourishing);
   }
  }
 }
 function waterGarden(t,s,a,section){
  if(t<28||t>51)return;
  const opacity=ease(t,28,31)*(1-ease(t,46,51))*(1-(section?.opacity||0));
  if(opacity<=.001)return;
  const play=s.nourishPlay,waiting=s.waiting==='nourish';
  ctx.save();ctx.globalAlpha*=opacity;
  // Broad brush-like ground patches, no diagram or tiled game board.
  const soil=ctx.createRadialGradient(925,774,8,925,774,102);
  soil.addColorStop(0,'#a9b9a760');soil.addColorStop(1,'#a9b9a700');
  ellipse(925,774,116,41,soil);
  ctx.save();ctx.translate(STONE.x,STONE.y);
  ellipse(2,15,57,15,'#54778d29');
  ctx.beginPath();ctx.moveTo(-49,4);ctx.bezierCurveTo(-53,-16,-30,-33,-4,-35);ctx.bezierCurveTo(24,-36,44,-19,49,5);ctx.bezierCurveTo(45,28,-39,30,-49,4);
  // Reuse the painted rock pigment already present in the meadow plate.
  ctx.save();ctx.clip();const im=images.garden;
  ctx.drawImage(im,im.width*.573,im.height*.814,im.width*.147,im.height*.094,-55,-36,110,66);ctx.restore();
  ctx.restore();
  if(waiting&&!play.rootWatch){
   const pulse=.5+.5*Math.sin(a*1.7);
   if(!s.waterGuided)ripple(play.tip.x,play.tip.y+3,a,.35);
   ctx.save();ctx.globalAlpha*=.35+.18*pulse;
   ellipse(ROOT.x,ROOT.y,38+4*pulse,10+2*pulse,'#f9f3ce',2);ctx.restore();
  }
  if(s.waterGuided){
   const wet=play.ready?.55:Math.min(.4,play.travel/1100);
   const trace=play.path;
   drawWorldWaterTrace(ctx,smoothWaterPath(trace),{alpha:.36,lineWidth:2.8});
   for(let i=0;i<7;i++){
    const q=pointOnWaterPath(trace,(a*.2+i/7)%1);
    ellipse(q.x,q.y,2.8,1.4,'#fff9df99');
   }
   if(waiting&&!play.rootWatch){ripple(play.tip.x,play.tip.y+4,a,.5);}
   for(const [gx,gy,h] of [[721,685,33],[774,736,27],[856,776,31]]){
    const distance=Math.min(...trace.map(q=>Math.hypot(q.x-gx,q.y-gy)));
    const life=Math.max(0,1-distance/62);
    ctx.save();ctx.translate(gx,gy);ctx.rotate(Math.sin(a*1.4+gx)*.045);
    pose('sproutClosed',0,0,h,1-life);pose('sproutOpen',0,0,h+7*life,life);ctx.restore();
   }
   ctx.save();ctx.globalAlpha*=wet;ellipse(play.tip.x,play.tip.y+4,24,7,'#608fa2');ctx.restore();
  }
  ctx.restore();
 }
 function visitorWater(t,s,a){
  if(t<31.7||t>64||s.waterGuided)return;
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
  const flow=ease(t,54,64)*(1-ease(t,72.8,74));if(flow<=0)return;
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
  targets=[];gatherNow=null;if(t>=80)return null;
  personalNow=s.waterPath?.length>1?s.waterPath:DEFAULT_WATER_PATH;
  cameraNow=s.started?OM.camera(t,keys,{W,H,curve:OM.ease.sineInOut}):{x:500,y:475,zoom:1.6,rot:0};
  if(t>66.2){
   // End at the same painted right edge on both wide and cropped desktops.
   const visibleWidth=Math.min(W,H*ctx.canvas.width/ctx.canvas.height);
   const visibleHeight=Math.min(H,W*ctx.canvas.height/ctx.canvas.width);
   const arrive=ease(t,66.2,69);
   cameraNow.x+=(W-visibleWidth)/(2*2.37)*arrive;
   // On shallow desktops reserve a little sky above the highest tip of the tail.
   cameraNow.y-=Math.max(0,649-489+14-visibleHeight/(2*2.37))*arrive;
  }
  cameraNow.y=Math.min(cameraNow.y,H-H/(2*cameraNow.zoom));
  if(t>32&&t<40&&s.waterPath?.length>1){
   // A freely drawn river may reach beyond the old fixed close-up. Follow only
   // when necessary to keep its traveller in frame; the canonical landing is
   // already inside the original composition, so the next shot is unchanged.
   const p=mainPose(t,a,s),halfW=W/(2*cameraNow.zoom),halfH=H/(2*cameraNow.zoom),cy=p.y-p.h*.5;
   cameraNow.x=Math.max(p.x-halfW+90,Math.min(p.x+halfW-90,cameraNow.x));
   cameraNow.y=Math.max(cy-halfH+75,Math.min(cy+halfH-75,cameraNow.y));
   cameraNow.x=Math.max(halfW,Math.min(W-halfW,cameraNow.x));
   cameraNow.y=Math.max(halfH,Math.min(H-halfH,cameraNow.y));
  }
  const section=rootView(t,s);
  let traveller;
  if(section){
   const breath=section.opacity;
   traveller=rootTraveller(mainPose(t,a,s),section.root);
   const follow=traveller.depth;
   cameraNow={...cameraNow,x:mix(cameraNow.x,mix(914,traveller.x,follow*.82),breath),
    y:mix(cameraNow.y,mix(702,traveller.y-13,follow),breath),
    zoom:mix(cameraNow.zoom,mix(2.38,3.95,follow),breath)};
  }
  const landingScene=landing.update(t,s,(x,y)=>OM.project(OM.view(cameraNow,{W,H}),x,y));
  routeNow=travelRoute(s);
  if(t<14)cloudRiver(t,a);
  // Exchange the two shores only while the water reflection fills the frame.
  const handoff=ease(t,75.9,76.7),appearance=ease(t,9,14);
  if(t>=9){
   garden(t,a,appearance*(1-handoff));
   if(t<74){
    world(cameraNow);ctx.globalAlpha=appearance;
    const surfaceAlpha=1-(section?.opacity||0);
    if(surfaceAlpha>0){
     ctx.save();ctx.globalAlpha*=surfaceAlpha;visitorWater(t,s,a);ctx.restore();
    }
    waterGarden(t,s,a,section);nourishGround(t,a,s,section);riverPath(t,a);
    landing.draw(ctx,t,surfaceAlpha);
    const p=mainPose(t,a,s),awake=ease(t,20.5,22.3),gone=1-ease(t,71,73.8);
    const soilDepth=section?.opacity||0;
    ctx.save();ctx.translate(mix(p.x,traveller?.x??p.x,soilDepth),mix(p.y,traveller?.y??p.y,soilDepth));
    if(traveller)ctx.rotate(traveller.tilt*soilDepth);
    if(t>52&&t<56&&!reduced)ctx.rotate(Math.sin(Math.PI*seg(t,53.1,55.3))*.065);
    if(s.waterGuided&&s.waiting==='nourish'&&s.nourishPlay.holding)ctx.rotate(Math.max(-.1,Math.min(.1,(s.nourishPlay.target.x-p.x)/700)));
    waterSpirit(0,0,mix(p.h,traveller?.h??p.h,soilDepth),a,awake,gone);ctx.restore();
    landing.drawRim(ctx,t,surfaceAlpha);
    const arrive=ease(t,46,50)*(1-ease(t,70,73));
    const selected=s.gatherChoice??1,group=[];
    companions.forEach((origin,i)=>{
     const order=i===selected?0:1+(i<selected?i:i-1);
     const join=ease(t,54.5+order*.45,61+order*.5),travel=ease(t,64,72);
     const invitation=i===selected&&!reduced?Math.max(0,Math.sin(a*1.6))**4*5*(1-ease(t,52,52.6)):0;
     const reply=i===selected?Math.sin(Math.PI*seg(t,52,53.3)):Math.sin(Math.PI*seg(t,53.4+order*.25,54.4+order*.25));
     const press=i===selected?(s.gatherPress||0):0;
     const retry=i===selected&&!reduced?Math.sin(Math.PI*(1-(s.gatherFeedback||0)/.7))*3*(s.gatherFeedback>0?1:0):0;
     const q={x:mix(mix(origin.x,[895,1045,1110][i],join),[1215,1315,1360][i],travel),
      y:mix(mix(origin.y,[767,775,784][i],join)-Math.sin(join*Math.PI)*(28+i*12),[773,781,792][i],travel)+Math.sin(a*1.2+i)*2-invitation-(reduced?0:reply*12)-retry,
      h:mix(origin.h,32,travel),index:i};
     group.push(q);
     // The companions rise gently as they first become visible, then settle
     // at their original positions before the invitation can be answered.
     const entrance=reduced?0:Math.sin(Math.PI*seg(t,46,50));
     ctx.save();ctx.translate(q.x,q.y-entrance*5);
     ctx.scale((1+press*.08)*(1-entrance*.025),(1-press*.07)*(1+entrance*.025));
     waterSpirit(0,0,q.h,a+i,1,arrive);ctx.restore();
     if(reply>0)ripple(q.x,q.y+2,t-52+i,reply*.75);
     if(s.waiting==='gather'){
      if(i===selected)ripple(q.x,q.y+2,a+i,.35);
      projectTarget('gather',q);
     }
    });
    // A single answered invitation travels to the protagonist before anyone
    // converges. Positions then ease continuously into the existing river shot.
    if(t>=50&&t<72){
     const from=group[selected],u=seg(t,52.3,54.1),visible=Math.sin(Math.PI*u);
     if(visible>0){
      ctx.save();ctx.globalAlpha=visible*.8;const x=mix(from.x,p.x,u),y=mix(from.y,p.y,u)-Math.sin(Math.PI*u)*28;
      ellipse(x,y,7,3,'#fff5d7');ellipse(x,y,20,7,'#fff7e2',1.5);ctx.restore();
     }
     gatherNow={selected,companions:group,phase:t<=52?'invite':t<54.5?'answer':t<64?'join':'depart',response:u};
    }
    if(s.waiting==='nourish' && s.nourishPlay.rootWatch){
     if(rootBeat(s.nourishPlay.rootWatch)==='choose'){
      PORES.forEach((pore,index)=>{
       const [x,y]=OM.project(OM.view(cameraNow,{W,H}),pore.x,pore.y);
       targets.push({kind:'nourish',index,x,y,rx:44*cameraNow.zoom,ry:24*cameraNow.zoom});
      });
     }
    } else if(s.waiting==='nourish'){
     projectTarget('nourish',p);
     ctx.save();ctx.globalAlpha=s.dragging?.2:.1;ellipse(p.x,p.y-p.h*.45,p.h*.52,p.h*.62,'#fff5ce');ctx.restore();
    }
   }
  }
  base();
  if(landingScene?.hint){
   const target=landingScene.target;
   const x=Math.max(245,Math.min(W-245,target.x)),y=Math.min(H-96,target.y+75);
   ctx.save();ctx.font='600 21px "Songti SC","Noto Serif CJK SC",serif';ctx.textAlign='center';
   ctx.lineWidth=3.5;ctx.lineJoin='round';ctx.strokeStyle='rgba(245,246,221,.93)';
   ctx.strokeText(landingScene.hint,x,y);ctx.fillStyle='#284d55';ctx.fillText(landingScene.hint,x,y);ctx.restore();
  }
  // Clouds hide the first spatial ellipsis. The next is a close water match,
  // with a reflection opening onto the existing drinking-yak shot underneath.
  if(t>7&&t<16){
   const veil=ease(t,7.5,10)*(1-ease(t,11,15));
   ctx.save();ctx.globalAlpha=veil*.97;ctx.fillStyle='#f4f6ed';ctx.fillRect(0,0,W,H);ctx.restore();
   cloud(-150,50,2300,Math.sin(Math.PI*seg(t,7,16))*.75);
  }
  if(t>70){
   const light=ease(t,74.25,75.8)*(1-ease(t,76.8,79.5));
   ctx.save();ctx.globalAlpha=light;ctx.fillStyle='#e9f4f6';ctx.fillRect(0,0,W,H);ctx.restore();
   for(let i=0;i<6;i++){
    const p=(a*.11+i/6)%1;
    ctx.save();ctx.globalAlpha=light*(1-p)*.6;ellipse(890,620,110+p*1300,20+p*250,'#fffdf0',4*(1-p)+1);ctx.restore();
   }
  }
  // Open water just outside the tail remains clear on both desktop crops.
  const bankBook=t>=69 && t<74.6?OM.project(OM.view(cameraNow,{W,H}),1218,560):null;
  return {camera:cameraNow,main:mainPose(t,a,s),bankBook,rootTraveller:traveller,landing:landingScene,gather:gatherNow,targets:[...targets],waterPath:personalNow.map(p=>({...p})),drawing:!!s.pathDraft?.length,root:OM.project(OM.view(cameraNow,{W,H}),ROOT.x,ROOT.y),stone:OM.project(OM.view(cameraNow,{W,H}),STONE.x,STONE.y)};
 }
 function hitTest(kind,x,y){return targets.some(p=>p.kind===kind&&((x-p.x)/p.rx)**2+((y-p.y)/p.ry)**2<=1);}
 function screenToWorld(x,y){
  const [a,b,c,d,e,f]=OM.view(cameraNow,{W,H}),det=a*d-b*c;
  if(!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(det)<1e-9)return null;
  return {x:(d*(x-e)-c*(y-f))/det,y:(a*(y-f)-b*(x-e))/det};
 }
 return {render,hitTest,screenToWorld,home:panorama.home,leafInput:landing.input,reset:landing.reset,get targets(){return [...targets];}};
}
