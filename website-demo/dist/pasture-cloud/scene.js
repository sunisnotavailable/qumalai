import { GREETING, HINT_AFTER, hoofScore } from './hoof-exchange.js';
import { subjectCount } from './pasture-lens.js';
import { Journey, TIMELINE, OPENING_DURATION } from './journey.js';
import { StoryAudio } from './audio.js';
import { createSnowScene, SNOW_REST } from './snow-scene.js';
import { createFinaleScene } from './finale-scene.js';
import { createOpeningScene } from './opening-scene.js';
import { createCultureScene } from './culture-scene.js';
import { CULTURE_ASSETS, HOOF_PREVIEW_START, toBaseTime, toStoryTime, cultureText, passageAt } from './culture-timeline.js';
import { cloudTapPosition, createInteractionLayer, interactionTargets, insideTarget } from './interaction-layer.js';

const $ = id => document.getElementById(id);
const canvas=$('scene'),ctx=canvas.getContext('2d',{alpha:false}),stage=$('stage');
const W=1600,H=900,OM=window.OM;
const previewScene = new URLSearchParams(location.search).get('scene');
const hoofPreview = previewScene === 'hoofwind';
const replyPreview = previewScene === 'hoofreply';
const lensPreview = previewScene === 'pasturelens';
const snowPreview = previewScene === 'snowfall';
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const seg=(t,a,b)=>clamp((t-a)/(b-a));
const ease=(t,a,b)=>OM.ease.sineInOut(seg(t,a,b));
const mix=(a,b,p)=>a+(b-a)*p;
const audio=new StoryAudio(),events=[];
const journey=new Journey({onEvent(type,data){events.push({type,...data});if(events.length>150)events.shift();}});
let images={},atlas,openingAtlas,ready=false,last=0,ambient=0,visualTime=0,pointer=null,muted=false,hiddenPause=false,plate,cloudPlate,headFrames=[],snow,finale,opening,culture;
let wakeKeyHeld=false;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
let hoverPoint=null,attention=0,hintAnchor=null;
const project=(cam,x,y)=>OM.project(OM.view(cam,{W,H}),x,y);
const interactionLayer=createInteractionLayer({ctx,base,project,reduced:reducedMotion});
let frameTimes=[],view={scale:1,x:0,y:0},rendered={};
const imgNames={pasture:'pasture-clean.png',cloud:'cloud-bank.png',horse:'horse-rig.png',cast:'pasture-cast.png',grazing:'sheep-grazing.jpg',ridge:'snow-ridge.png',snowfield:'yuzhu-snowfield.png',maiden:'snow-maiden.png',river:'river-source.png',leaf:'spring-leaf.png',offspring:'offspring-atlas.png',garden:'dew-garden.png',openingCast:'opening-cast.png'};

async function load(){
 try{
  const res=await fetch('./assets/character-atlas.json');if(!res.ok)throw new Error('atlas');atlas=await res.json();
  const openingRes=await fetch('./assets/opening-cast-metadata.json');if(!openingRes.ok)throw new Error('opening atlas');openingAtlas=await openingRes.json();
  await Promise.all(Object.entries({...imgNames,...CULTURE_ASSETS}).map(async([key,name])=>{const im=new Image();im.src=CULTURE_ASSETS[key]||`./assets/${name}`;await im.decode();images[key]=im;}));
  plate=document.createElement('canvas');plate.width=images.pasture.width;plate.height=images.pasture.height;const pc=plate.getContext('2d');pc.drawImage(images.pasture,0,0);pc.globalCompositeOperation='destination-in';const g=pc.createLinearGradient(0,0,0,180);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'#000');pc.fillStyle=g;pc.fillRect(0,0,plate.width,plate.height);
  cloudPlate=document.createElement('canvas');cloudPlate.width=images.cloud.width;cloudPlate.height=images.cloud.height;const cc=cloudPlate.getContext('2d');cc.drawImage(images.cloud,0,0);cc.globalCompositeOperation='destination-in';const edge=cc.createLinearGradient(0,0,cloudPlate.width,0);edge.addColorStop(0,'rgba(0,0,0,0)');edge.addColorStop(.07,'#000');edge.addColorStop(.93,'#000');edge.addColorStop(1,'rgba(0,0,0,0)');cc.fillStyle=edge;cc.fillRect(0,0,cloudPlate.width,cloudPlate.height);
  prepareHeadTurn();snow=createSnowScene({ctx,images,ease,seg,mix});finale=createFinaleScene({ctx,images,OM,ease,seg,mix,base,world,cloud,part});opening=createOpeningScene({ctx,images,atlas:openingAtlas,OM,ease,seg,mix,base,world,cloud,part});culture=createCultureScene({ctx,images,base,part,cloud,ease,seg,mix});ready=true;for(const id of ['culture-start','mountain-start','pasture-start','finale-start','snow-start','start','watch'])$(id).disabled=false;$('start').textContent='与小玛曲同行 →';
  if (hoofPreview || lensPreview || replyPreview || snowPreview) {
    $('title').textContent = snowPreview ? '玉珠峰上的第一片雪' : lensPreview ? '牧野里的三处发现' : replyPreview ? '云上的马蹄回应' : '扎加滩的马蹄声';
    document.querySelector('.intro-copy').textContent = snowPreview ? '小玛曲化成了一片雪。陪它在玉珠峰落下，看看那道熟悉的弯纹去了哪里。' : lensPreview ? '跟小玛曲举起放大镜，看看露水、羊群和帐门口的生活。' : replyPreview ? '神驹在云间回过头。和小玛曲一起，听它的马蹄。' : '小玛曲望向草尖，风正从扎加滩升起。';
    $('start').textContent = '看这一段 →';
    document.querySelector('.chapter-shortcuts').hidden = true;
    $('restart').textContent = '再看这段';
    $('restart').setAttribute('aria-label', '再看这段');
  }
  const reviewFrame=new URLSearchParams(location.search).get('frame');if(reviewFrame!==null&&Number.isFinite(Number(reviewFrame))){const t=clamp(Number(reviewFrame),0,TIMELINE.END);journey.seek(t);journey.state.paused=true;ambient=t;visualTime=t;stage.dataset.review='true';}
 }catch(e){$('error').hidden=false;$('start').textContent='重新载入';$('start').disabled=false;$('start').onclick=()=>location.reload();console.error('Scene asset load',e);}
}
function resize(){const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(innerWidth*dpr);canvas.height=Math.round(innerHeight*dpr);canvas.style.width=`${innerWidth}px`;canvas.style.height=`${innerHeight}px`;view.scale=Math.max(innerWidth/W,innerHeight/H)*dpr;view.x=(canvas.width-W*view.scale)/2;view.y=(canvas.height-H*view.scale)/2;ctx.fillStyle='#b7d5ed';ctx.fillRect(0,0,canvas.width,canvas.height);}
resize();addEventListener('resize',resize);
function base(){ctx.setTransform(view.scale,0,0,view.scale,view.x,view.y);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';}
function world(cam,depth=0){base();const m=OM.view(cam,{W,H,depth});ctx.transform(...m);}
function part(sheet,name,x,y,w,h,alpha=1){if(alpha<=0)return;const a=atlas[sheet==='horse'?'horse-rig.png':'pasture-cast.png'].parts[name];ctx.save();ctx.globalAlpha*=alpha;ctx.drawImage(images[sheet],...a,x,y,w,h);ctx.restore();}
function cloud(x,y,w,alpha=1,flip=false){ctx.save();ctx.globalAlpha*=alpha;ctx.translate(x,y);if(flip)ctx.scale(-1,1);ctx.drawImage(cloudPlate,0,0,w,w*images.cloud.height/images.cloud.width);ctx.restore();}
function ellipse(x,y,rx,ry,color,line=0){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(line){ctx.strokeStyle=color;ctx.lineWidth=line;ctx.stroke();}else{ctx.fillStyle=color;ctx.fill();}}

// Keep the long neck and the nearer face on separate depth planes. In the two
// paintings the muzzle swaps sides of the neck; a single silhouette morph
// stretches the gap under the jaw and abruptly swaps the eyes halfway round.
function prepareHeadTurn(){
 const width=200,height=312;
 const sheet=atlas['horse-rig.png'].parts;
 const makeCanvas=()=>Object.assign(document.createElement('canvas'),{width,height});
 const profiles=['headForward','headBack'].map((name,i)=>{
  const canvas=makeCanvas(), c=canvas.getContext('2d',{willReadFrequently:true});
  c.drawImage(images.horse,...sheet[name],0,0,i?161:181,310);
  const pixels=c.getImageData(0,0,width,height).data;
  const layers=[[],[]];
  for(let y=0;y<height;y++){
   // Jaw meets neck below the cheek. The overlap is painted identically at
   // either endpoint and avoids a crack where the two patches meet.
   const jaw=i ? 95-42*seg(y,64,151) : 62+55*seg(y,46,128);
   const eye=i ? 57-32*seg(y,76,125) : 124+40*seg(y,72,106);
   for(let layer=0;layer<2;layer++){
    let lo=width,hi=-1;
    for(let x=0;x<width;x++){
     const inFace=i ? x<jaw+3 : x>jaw-3;
     const inNeck=i ? x>jaw-3 : x<jaw+3;
     const use=layer===0 ? (y>=37 && (y>=151 || inNeck)) : (y<151 && (y<37 || inFace));
     if(use && pixels[(y*width+x)*4+3]>10){lo=Math.min(lo,x);hi=x;}
    }
    if(hi>=lo){
     const mark=layer===0 ? (lo+hi+1)/2 : clamp(eye,lo+(hi+1-lo)*.12,lo+(hi+1-lo)*.88);
     layers[layer][y]=[lo,mark,hi+1];
    }
   }
  }
  return {canvas,layers};
 });
 headFrames=Array.from({length:41},(_,index)=>{
  if(index===0 || index===40)return profiles[index===0?0:1].canvas;
  const u=index/40,frame=makeCanvas(),c=frame.getContext('2d');
  const tint=ease(u,.22,.78);
  for(let layer=0;layer<2;layer++){
   const surface=makeCanvas(),ink=surface.getContext('2d');
   ink.globalCompositeOperation='lighter';
   for(let y=0;y<height;y+=2){
    // The backward muzzle hangs lower than the forward muzzle. Register it
    // vertically before blending the brushwork around the nose and eye.
    const delta=layer===1 ? 19*ease(y,73,115)*(1-ease(y,125,152)) : 0;
    const rows=[Math.round(y-delta*u),Math.round(y+delta*(1-u))];
    const spans=profiles.map((pose,i)=>pose.layers[layer][rows[i]]);
    const a=spans[0]||spans[1],b=spans[1]||spans[0];
    if(!a)continue;
    const dest=a.map((v,j)=>mix(v,b[j],u));
    for(let i=0;i<2;i++){
     const span=spans[i];if(!span)continue;
     ink.globalAlpha=i?tint:1-tint;
     for(let j=0;j<2;j++){
      ink.drawImage(profiles[i].canvas,span[j],rows[i],span[j+1]-span[j],2,
       dest[j],y,dest[j+1]-dest[j],2);
     }
    }
   }
   c.drawImage(surface,0,0);
  }
  return frame;
 });
}

// All positions live in one world. The same river and water spirit survive the ascent.
const cameraKeys=[
 {t:0,x:640,y:663,zoom:3.15},{t:3.6,x:640,y:663,zoom:3.15},
 {t:8.5,x:675,y:650,zoom:2.18},{t:10,x:675,y:650,zoom:2.18},
 {t:16,x:800,y:450,zoom:1.17},{t:21,x:800,y:450,zoom:1.17},
 {t:26.5,x:1010,y:570,zoom:1.37},{t:30,x:1010,y:570,zoom:1.37},
 {t:38,x:1080,y:-215,zoom:1.06},{t:43,x:1120,y:-345,zoom:1.02},
 {t:49,x:1120,y:-345,zoom:1.02},{t:55,x:1165,y:-340,zoom:1.12},
 {t:59,x:1165,y:-340,zoom:1.12},{t:68,x:1550,y:-350,zoom:.88},
 {t:74,x:3180,y:-210,zoom:.78},{t:77,x:3180,y:-210,zoom:.78},
 {t:83,x:3160,y:-260,zoom:1.08},
 {t:90,x:3170,y:-210,zoom:1.28},{t:106.55,x:3170,y:-210,zoom:1.28},
 {t:109.4,x:3160,y:-107,zoom:1.48},{t:110.4,x:3160,y:-107,zoom:1.48},
 {t:120,x:3300,y:-160,zoom:.85},{t:128,x:3300,y:-180,zoom:.76},
];
function camera(t,s,p,score) {
 const c=OM.camera(t,cameraKeys,{W,H,curve:OM.ease.sineInOut});
 const observe=ease(t,12,17)*(1-ease(t,21,27));
 c.x+=(s.explore-.35)*420*observe;
 const tracking=ease(t,40.5,46)*(1-ease(t,76,81));
 if(tracking>0 && p && score){
  // Lag the horse's push by a fraction of a stride. As the horse recedes
  // into the ridge, hand the same frame centre over to the water spirit.
  const age=score.clock-score.lastEcho;
  const trail=horseTravel(t,age-.36);
  const departing=ease(age,.18,3.4);
  const mountain=ease(t,67.5,76);
  // Hold the conversation in a two-shot. Xiaomaqu can close the gap without
  // pushing the horse backwards in the frame when the camera starts following.
  const followX=1120+Math.max(0,trail.x-1290);
  const focusX=mix(followX,p.x+142,mountain);
  const focusY=mix(-345,-302,mountain) - 8*departing*(1-mountain);
  const flyWide=ease(t,55,72);
  c.x=mix(c.x,focusX,tracking);
  c.y=mix(c.y,focusY,tracking);
  c.zoom=mix(c.zoom,mix(1.025,.82,flyWide),tracking);
 }
 c.y+=Math.sin(ambient*.25)*1.6*ease(t,5,10)*(1-ease(t,87,94));
 const halfW=canvas.width/view.scale/c.zoom/2,halfH=canvas.height/view.scale/c.zoom/2;
 c.x=mix(clamp(c.x,halfW,W-halfW),c.x,ease(t,33,43));
 c.y=Math.min(c.y,H-halfH);
 return c;
}
function spiritPosition(t){
 let x=760,y=737;
 x=mix(x,1030,ease(t,20,28));y=mix(y,745,ease(t,20,28));
 y=mix(y,-215,ease(t,30,38));x=mix(x,920,ease(t,37,44));
 x+=520*ease(t,53.4,68);y-=25*ease(t,53.4,68);
 return snow.position(t,{x,y:y+Math.sin(ambient*1.65)*3.3,h:mix(83,95,ease(t,32,45))},ambient,journey.state);
}
function yak(t){
 const breathe=Math.sin(ambient*1.15)*2.2;
 part('cast','yakBody',35,332+breathe,520,360-breathe);
 ctx.save();ctx.translate(414,432+breathe*.3);ctx.rotate(mix(-.09,.025,ease(t,.4,1.9))+Math.sin(ambient*1.5)*.008);
 part('cast','yakHead',-48,-65,340,338);ctx.restore();
}
function sheep(x,y,size,t,offset=0){ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(ambient*.62+offset)*.014);const h=size*(1+Math.sin(ambient*.9+offset)*.007);part('cast','sheep',-size*.54,-h,size*1.08,h);ctx.restore();}
function ripple(x,y,t,opacity=1){ctx.save();ctx.globalAlpha*=opacity;for(let i=0;i<4;i++){const p=((t*.28+i*.25)%1+1)%1;ellipse(x,y,12+p*99,2+p*15,`rgba(246,250,244,${.7*(1-p)})`,1.6*(1-p)+.7);}ctx.restore();}
function spirit(p,t){
 if(t>=94)return;
 ctx.save();ctx.globalAlpha*=1-ease(t,88,94);
 const squash=1+Math.sin(ambient*1.65)*.025;
 if(t<31){ctx.save();ctx.globalAlpha=.12;ctx.translate(p.x,p.y+6);ctx.scale(1,-.23);part('cast','xiaomaqu',-p.h*.38,0,p.h*.76,p.h);ctx.restore();ripple(p.x,p.y+2,ambient,.8);}
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(-.055*ease(t,30,37)+Math.sin(ambient*.8)*.012);ctx.scale(1/squash,squash);
 part('cast','xiaomaqu',-p.h*.38,-p.h,p.h*.76,p.h);ctx.restore();ctx.restore();
}
// The hoof that closes the exchange is also the first forward stride. Its
// distance drives both the rig and the tracking shot across the clock handoff.
function horseTravel(t,age){
 const run=Math.max(0,age-.12);
 const strideDistance=29*(run-.95*(1-Math.exp(-run/.95)));
 const arrival=ease(t,40.5,48.15);
 const rise=seg(t,64,77);
 const acceleration=1230*rise*rise;
 const distance=230*arrival+strideDistance+acceleration;
 const travelWeight=Math.max(
  ease(t,40.5,42)*(1-ease(t,45.2,48.15)),
  ease(run,0,1.55)
 );
 return {x:1060+distance,y:-165+18*(1-arrival)-.037*strideDistance-146*rise*rise,
  distance,travelWeight};
}
function placeHorseCompanion(p,t,score){
 if(t<47 || t>=76)return;
 const age=score.clock-score.lastEcho;
 const join=ease(age,.10,2.65)*(1-ease(t,68,76));
 if(!join)return;
 const horse=horseTravel(t,age);
 // Keep visible sky between the droplet and the trailing mane in profile.
 p.x=mix(p.x,horse.x-263,join);
 p.y=mix(p.y,horse.y-2,join);
}

// The four lower legs separate below the belly in the existing painting.
// Two joined bands move each shin; the hoof translates without being scaled.
function horseBody(phase,stride,lift,settle){
 const [x,y,w,h]=atlas['horse-rig.png'].parts.body;
 const sx=w/400,sy=h/327,hip=184,pastern=269;
 ctx.save();ctx.translate(-190,-262);
 ctx.drawImage(images.horse,x,y,w,(hip+1)*sy,0,0,400,hip+1);
 const legs=[0,83,238,341,400], beats=[0,Math.PI,Math.PI+.65,.65];
 for(let i=0;i<4;i++){
  const a=phase+beats[i], swing=Math.sin(a);
  const swingUp=Math.max(0,Math.cos(a));
  const dx=17*stride*swing+(i===2?3*lift:0);
  const dy=-15*stride*swingUp*swingUp-settle-(i===2?26*lift:0);
  const left=legs[i],width=legs[i+1]-left;
  ctx.save();ctx.translate(left,hip);
  ctx.transform(1,0,dx/(pastern-hip),1+dy/(pastern-hip),0,0);
  ctx.drawImage(images.horse,x+left*sx,y+hip*sy,width*sx,(pastern-hip+1)*sy,0,0,width,pastern-hip+1);
  ctx.restore();
  ctx.drawImage(images.horse,x+left*sx,y+pastern*sy,width*sx,(327-pastern)*sy,
   left+dx,pastern+dy,width,327-pastern);
 }
 ctx.restore();
}
// Feather a shallow strip of the existing painted cloud bank once. It stays in
// the landscape when the riders push off, like the surface that carried the beat.
let hoofShelf;
function cloudShelf(){
 if(hoofShelf)return hoofShelf;
 const c=document.createElement('canvas');c.width=760;c.height=108;
 const paint=c.getContext('2d');
 paint.drawImage(images.cloud,0,0,c.width,c.height);
 paint.globalCompositeOperation='destination-in';
 const ends=paint.createLinearGradient(0,0,c.width,0);
 ends.addColorStop(0,'transparent');ends.addColorStop(.19,'white');ends.addColorStop(.8,'white');ends.addColorStop(1,'transparent');
 paint.fillStyle=ends;paint.fillRect(0,0,c.width,c.height);
 const bottom=paint.createLinearGradient(0,0,0,c.height);
 bottom.addColorStop(0,'white');bottom.addColorStop(.5,'white');bottom.addColorStop(1,'transparent');
 paint.fillStyle=bottom;paint.fillRect(0,0,c.width,c.height);
 hoofShelf=c;return c;
}

function hoofCloud(p,foot,score) {
 const {clock,taps,tapPositions,echoes,lastEcho}=score;
 const sinceLast=clock-lastEcho;
 const bank=ease(clock,-3.6,-1.2)*(1-ease(sinceLast,2.4,4.6));
 if(bank<=0)return;
 // At takeoff the footprint stays behind even while the horse moves ahead.
 const release=ease(sinceLast,0,.6);
 const x0=mix(p.x+12,932,release), y0=mix(p.y+6,-209,release);
 const x1=mix(foot.x,1380,release), y1=mix(foot.y,-158,release);
 const dx=x1-x0, dy=y1-y0;
 const along=f=>[x0+dx*f,y0+dy*f+5*Math.sin(Math.PI*f)];
 ctx.save();ctx.lineCap='round';
 ctx.save();ctx.globalAlpha*=bank*.77;
 ctx.transform(1,dy/Math.max(dx,1),0,1,x0,y0);
 ctx.drawImage(cloudShelf(),-155,-16,dx+335,64);
 ctx.restore();

 function rippleAt(f,width,opacity,warm=false) {
  if(opacity<=0)return;
  const [x,y]=along(f),depth=width*.17;
  ctx.save();ctx.translate(x,y);ctx.globalAlpha*=opacity;
  // Leave the sides open: the rings catch light like the cloud's own brushwork.
  ctx.beginPath();ctx.ellipse(0,1,width,depth,0,.05*Math.PI,.95*Math.PI);
  ctx.strokeStyle=warm?'#8593ac':'#6f9bb8';ctx.lineWidth=warm?3.4:2.8;ctx.stroke();
  ctx.beginPath();ctx.ellipse(0,0,width,depth,0,.12*Math.PI,.88*Math.PI);
  ctx.strokeStyle=warm?'#fff1cb':'#edfaff';ctx.lineWidth=2.1;ctx.stroke();ctx.restore();
 }
 for(let i=0;i<taps.length;i++){
  const age=clock-taps[i];if(age<0 || age>1.23)continue;
  const start=clamp(tapPositions?.[i] ?? 0);
  rippleAt(start,7+ease(age,0,.58)*39,1-ease(age,.05,.6));
  const arrival=mix(.91,.34,start);
  const travel=ease(age,0,arrival);
  const f=reducedMotion?1:mix(start,1,travel);
  const visible=reducedMotion?ease(age,.18,arrival):ease(age,0,.09);
  rippleAt(f,11+travel*16,visible*(1-ease(age,arrival,arrival+.3)));
  if(!reducedMotion){
   const tail=mix(start,1,ease(age-.12,0,arrival));
   rippleAt(tail,10+travel*8,.48*ease(age,.08,.19)*(1-ease(age,arrival-.02,arrival+.14)));
  }
 }
 for(const at of [...GREETING,...echoes]){
  const age=clock-at;if(age<0 || age>.84)continue;
  const spread=ease(age,0,.84);
  rippleAt(1,14+68*spread,1-spread,true);
  if(at===GREETING[1] || at===echoes[0]){
   // The second greeting passes the turn to the patch under Xiaomaqu.
   const f=reducedMotion?0:1-ease(age,0,.65);
   rippleAt(f,12+spread*9,ease(age,0,.12)*(1-ease(age,.55,.84)),true);
  }
 }
 if(sinceLast>=0 && sinceLast<2.5){
  const f=ease(sinceLast,0,1.35),length=244*f;
  ctx.globalAlpha*=ease(sinceLast,0,.16)*(1-ease(sinceLast,1.45,2.5));
  ctx.translate(x1,y1);ctx.beginPath();ctx.moveTo(-10,2);
  ctx.bezierCurveTo(length*.28,13*f,length*.48,-27*f,length,-20*f);
  ctx.bezierCurveTo(length*.68,-11*f,length*.36,27*f,-10,2);
  const mist=ctx.createLinearGradient(0,0,Math.max(length,1),0);
  mist.addColorStop(0,'rgba(236,242,240,.08)');mist.addColorStop(.45,'rgba(248,245,224,.8)');mist.addColorStop(1,'rgba(241,246,241,0)');
  ctx.fillStyle=mist;ctx.fill();
 }
 ctx.restore();
}
function horse(t,s,p,score=hoofScore(s,toBaseTime(s.time))) {
 const reveal=ease(t,40.5,47)*(1-ease(t,70,76));if(reveal<=0)return;
 const {clock,taps,echoes,lastEcho}=score, age=clock-lastEcho;
 const track=horseTravel(t,age);
 const gait=reducedMotion?0:track.travelWeight;
 const phase=track.distance*Math.PI*2/104;
 const turn=ease(t,45.7,48.35)*(1-ease(age,.10,1.58));
 const first=taps[0]??Infinity;
 const listen=ease(clock-first,.25,.94)*(1-ease(age,-.06,.8));
 let lift=0,step=0;
 for(const at of [...GREETING,...echoes]){
  const dt=clock-at;
  const raising=ease(dt,-.25,-.11)*(1-ease(dt,-.11,0));
  const weight=ease(dt,-.055,.08)*(1-ease(dt,.08,.40));
  lift=Math.max(lift,raising);step=Math.max(step,weight);
 }
 const stance=reducedMotion?0:step*4.4+gait*(2-3*Math.cos(phase*2));
 const lean=reducedMotion?0:.014*gait*Math.sin(phase*2)-lift*.009+step*.011;
 const wind=Math.sin(ambient*.85);
 const {x,y}=track, foot={x:x+88,y:y+5};
 hoofCloud(p,foot,score);
 ctx.save();ctx.globalAlpha*=reveal;ctx.translate(x,y);ctx.scale(.76,.76);
 // Shift weight from the shoulder through the whole silhouette, with a
 // planted hoof carrying the weight before the head and mane settle.
 ctx.translate(0,-220+stance);ctx.rotate(lean);ctx.translate(0,220);
 ctx.save();ctx.translate(-160,-250);ctx.rotate(-.12+wind*.022-gait*.06);
 part('horse','tail',-210,-48,285,222);ctx.restore();
 ctx.save();ctx.translate(0,-50);horseBody(phase,gait,reducedMotion?0:lift,stance);ctx.restore();
 const neck=-.025-turn*.055-listen*.115-step*.022+wind*.008;
 ctx.save();ctx.translate(140,-220);ctx.rotate(neck);
 ctx.save();ctx.translate(0,-120);ctx.rotate(-.065+wind*.016-gait*.045);
 part('horse','mane',-330,-95,370,253);ctx.restore();
 ctx.drawImage(headFrames[Math.round(turn*(headFrames.length-1))],-49,-272);
 ctx.restore();ctx.restore();
 return {x,y,turn,reveal,foot,score,step,join:ease(age,.10,2.65)};
}
function waterRibbons(t){
 const strength=ease(t,26,30)*(1-ease(t,39,43));if(strength<=0)return;
 ctx.save();ctx.strokeStyle=`rgba(246,252,255,${strength*.48})`;ctx.lineWidth=2;ctx.lineCap='round';
 for(let j=0;j<7;j++){const p=(ambient*.1+j/7)%1;const x=1030+(j-3)*24;const y=745-p*(100+990*ease(t,30,38));ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+25,y-35,x-10,y-72,x+28,y-110);ctx.stroke();}
 ctx.restore();
}
function foreground(t){
 const wind=.7+ease(t,25,30)*1.2;
 ctx.save();ctx.lineCap='round';
 for(let side=0;side<2;side++)for(let i=0;i<15;i++){
  const x=side?1520+i*8:20+i*8,y=870+(i%3)*17,h=45+(i*37)%100;
  ctx.strokeStyle=i%3?'#6685a29c':'#e8edcead';ctx.lineWidth=4+i%4;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x-12+Math.sin(ambient*.7+i)*wind*5,y-h*.55,x-22+Math.sin(ambient*.7+i)*wind*11,y-h);ctx.stroke();
 }ctx.restore();
}

function draw(){
 if(!ready)return;
 const s=journey.state,baseTime=toBaseTime((replyPreview || snowPreview) && !s.started ? entryTime : visualTime),t=Math.max(0,baseTime-OPENING_DURATION);
 const score=hoofScore(s,s.started ? toBaseTime(s.time) : baseTime);
 const p=spiritPosition(t);
 placeHorseCompanion(p,t,score);
 const cam=camera(t,s,p,score);
 base();const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#a6c9e9');sky.addColorStop(.65,'#c3dcf0');sky.addColorStop(1,'#e8eff1');ctx.fillStyle=sky;ctx.fillRect(-W,-H,W*3,H*3);
 world(cam,.45);cloud(-650+Math.sin(ambient*.06)*15,-980,2500,.35);cloud(1700-ambient*1.8,-720,1800,.32,true);
 world(cam);ctx.drawImage(plate,0,0,W,H);
 // Mirrored edge continuation stays outside the main composition while observing.
 ctx.save();ctx.translate(W*2,0);ctx.scale(-1,1);ctx.drawImage(plate,0,0,W,H);ctx.restore();
 ctx.save();ctx.scale(-1,1);ctx.drawImage(plate,0,0,W,H);ctx.restore();
 // A separate transparent painted ridge gives the clouds a distant destination.
 if(t>40){ctx.save();ctx.globalAlpha=.72*ease(t,43,59)*(1-ease(t,66,75));ctx.drawImage(images.ridge,1370,-470,1600,533);ctx.restore();}
 snow.landscape(t);
 sheep(1060,615,151,t);sheep(1180,500,78,t,2);sheep(1140,485,61,t,4);
 yak(t);if(t>.8)ripple(623,697,Math.max(0,t-.8),ease(t,.8,1.6));
 // Wind is first visible in the water, then carries the same spirit into the sky.
 waterRibbons(t);
 if(t>25&&t<33){ctx.save();ctx.globalAlpha=.12*ease(t,25,27)*(1-ease(t,29,33));ctx.fillStyle='#36597d';for(let i=0;i<3;i++){const x=1250+(ambient*33+i*100)%350;ellipse(x,465,14,4,'#36597d');}ctx.restore();}
 const air=ease(t,29,42)*(1-ease(t,70,81));
 if(air>0){world(cam,.12);cloud(250+ambient*3,70,1500,air*.8);cloud(1950-ambient*2,-310,1450,air*.9,true);}
 world(cam);snow.mountainMark(t,s);snow.snowSpirit(t,ambient);const h=horse(t,s,p,score);
 // During the tilt one foreground spirit travels into its world-space pose.
 const bridging = baseTime >= 110 && baseTime < 118.5 && !passageAt(visualTime);
 if (!bridging) spirit(p,t);
 snow.companions(t,ambient,s);snow.crystal(p,t);
 // A near cloud veil crosses the lower body, never the companion's face.
 if(air>0){world(cam,-.07);cloud(-450+ambient*7,200-480*ease(t,34,45),1650,air*.87);cloud(2430-ambient*4,-15-250*ease(t,38,48),1500,air*.83,true);}
 if(t>65&&t<84){world(cam,-.04);const sweep=ease(t,68,79);cloud(2150+1350*sweep,-185,1800,.9*Math.sin(Math.PI*ease(t,65,84)));}
 world(cam,-.05);foreground(t);base();
 const endingScene=finale.render(t,s,ambient);
 const openingScene=opening.render(s.started || replyPreview || snowPreview ?baseTime:19,s,ambient);
 const cultureScene = (hoofPreview || lensPreview || replyPreview) && !s.started
   ? culture.render(entryTime, {...s,started:true}, 0)
   : culture.render(visualTime, s, ambient, bridging ? [...project(cam,p.x,p.y), p.h*cam.zoom] : null);
 rendered={culture:cultureScene,camera:cam,spirit:p,horse:h||null,time:visualTime,localTime:t,opening:openingScene||null,finale:endingScene||null};
 hintAnchor=interactionLayer.render(rendered,s,ambient,hoverPoint,attention);
 ui();
}

const captions=[
 [1.4,6.5,'水纹轻轻散开，牧野醒了。'],
 [10.3,16.7,'水过之处，草木生长，牧野有了声息。'],
 [20,24.5,'它滋养草场，也走进人们的生活。'],
 [25.1,29.7,'“我想，让更远的地方也得到滋养。”'],
 [34,37.5,'风从草场升起，托住了小玛曲。'],
 [44,49,'云，渐渐有了神驹的模样。'],
 [50,57.4,'神驹：“一起，去往更远的地方。”'],
 [59,64.5,'“我在云中，仍记得大地。”'],
 [69,74.5,'越过云海，玉珠峰的雪线渐渐显现。'],
 [78,82.5,'“我在此，守着一山的雪。”'],
 [83,88,'“化作雪，还能继续前行吗？”'],
 [88.5,94,'“雪会记住水的愿望。待春回，它会继续远行。”'],
 [94,101.3,'“愿我化雪，长久滋润大地。”'],
 [107,112,'熟悉的河纹，留在雪中。'],
 [119,126.5,'山收下了雪，也留下了一滴水的愿望。'],
 [129,135,'夜与昼交替，山中走过了漫长的冬天。'],
 [138,144,'春风再起，水的愿望仍在。'],
 [151,158,'草叶上，小玛曲的后代带着熟悉的河纹，静静等待晨光。'],
 [160,163.2,'水光，正流向新的生命。'],
 [163.2,166.5,'新的小玛曲，醒来了。'],
 [167,174,'它也愿将这份光，送往更远的大地。'],
 [176,182,'又一轮寒来暑往，又一个春天。'],
 [184,189,'不同的模样，同样的河纹。一代接着一代。'],
 [189.5,194,'“水还要去往远方。与我同行吧。”'],
 [195,200,'水汽升起，在天空相聚。'],
 [200,205,'自云雪而下，入草木，过牧野。'],
 [206,211,'万千细流相聚，滋养的愿望生生不息。'],
 [212,217.9,'黄河之水天上来。'],
];
const openingCaptions=[
 [1,6.5,'黄河之水天上来。'],
 [7,12,'河的来处，藏在云与雪之间。'],
 [15,21,'清晨，一颗露珠在草叶上醒来。'],
 [22,27.5,'“我叫小玛曲。与我一起，去看看大地。”'],
 [28,31.7,'叶尖下，一株小芽等待着水。'],
 [34,39,'沿着这一缕水光，滋润脚下的大地。'],
 [40,45,'泥土湿润了，小芽慢慢舒展。'],
 [46,51.7,'“我想，让更多草木也得到滋养。”'],
 [54,59,'更多水滴回应了它。'],
 [60,65,'我们汇在一起，就能走得更远。'],
 [66,72,'细流穿过草甸，带着共同的愿望。'],
 [73,79,'水面上，映出了牧野的生命。'],
];
let lastUI='';
function ui(){
 const s=journey.state,b=toBaseTime(s.time),t=b-OPENING_DURATION,info=cultureText(s.time);
 const quietHoof=s.waiting==='hoof' && (s.hoofResponses>0 || s.hoofClock<HINT_AFTER);
 const finalDetail=s.waiting==='pasture' && s.lens.found.length===subjectCount;
 const k=[s.started,s.paused,s.waiting,finalDetail,quietHoof,s.dragging,s.hoofSettling,s.wakeHolding,s.ended,muted,info?.chapter,info?.place,b<12,b<28,b<44,b<64,b<80,t<30,t<44,t<76,t<96,t<106,t<128,t<145,t<176,t<192,t<210].join('|');
 if(k!==lastUI){lastUI=k;$('intro').hidden=s.started;$('toolbar').hidden=!s.started;$('progress').hidden=!s.started;$('chapter').hidden=!s.started||s.ended;$('pause-panel').hidden=!s.paused;$('ending').hidden=!s.ended;$('gesture').hidden=!s.waiting||s.paused||finalDetail||quietHoof;$('pause').textContent=s.paused?'继续':'暂停';$('pause').setAttribute('aria-label',s.paused?'继续':'暂停');$('pause').disabled=s.ended;
  $('sound').textContent=muted?'声音 关':'声音 开';$('sound').setAttribute('aria-pressed',String(!muted));
  $('chapter').textContent=info?.chapter||(b<12?'云河 · 天地之间':b<28?'初醒 · 草叶上的天空':b<44?'滋养 · 一株小芽':b<64?'汇聚 · 与水同行':b<80?'细流 · 走向牧野':t<30?'牧野 · 水过之处':t<44?'升云 · 随风而起':t<76?'神驹 · 向远方同行':t<106?'玉珠峰 · 雪中之愿':t<128?'与山同在 · 雪的纹样':t<145?'岁月 · 冬去春来':t<176?'春回 · 新的水灵':t<192?'代际 · 一脉相承':'曲麻莱 · 源流不息');
  $('location').textContent=info?.place||'';$('location').hidden=!s.started||!info?.place||s.waiting||s.ended;
  const prompts={
   nourish:['从小玛曲出发，画一条弯弯的水路','让水自然流淌','按住水滴画线，松手让它沿水路前行；也可按 Enter'],
   gather:['轻触周围的一颗水滴，邀它们一起前行','与水同行','也可按 Enter，或点击「与水同行」'],
   pasture:['移动放大镜，在有细微动静的地方停一停','跟小玛曲往前看','方向键移动放大镜 · Enter 继续'],
   hoof:['轻敲小玛曲身边的云面','让小玛曲回应一声','点击云面或轻按空格 · 按自己的节奏'],
   snow:['托住小玛曲，往下送一送，再松手','让雪轻轻落下','也可按 ↓ 放下小玛曲'],
   wake:[s.wakeHolding?'水光正慢慢流向它。':'按住叶上的水纹，让晨光流向新的生命。','让晨光唤醒它','松手可停留；也可按住 Enter，或点击按钮观看'],
  };
  if(s.waiting && !finalDetail){
   stage.dataset.waiting=s.waiting;$('gesture').dataset.kind=s.waiting;
   const [label,action,hint]=prompts[s.waiting];
   $('gesture-label').textContent=label;$('continue').textContent=action;$('keyboard-hint').textContent=hint;
  }else delete stage.dataset.waiting;
  stage.dataset.dragging=String(s.dragging);
 }
 stage.dataset.close=String(s.started&&t>=0&&t<11);
 stage.dataset.night=String(t>130&&t<136);
 stage.dataset.snowWish=String(t>=94 && t<102);
 stage.dataset.storyTime=s.time.toFixed(3);
 stage.dataset.baseTime=b.toFixed(3);stage.dataset.shot=rendered.culture?.shot||'original';
 stage.dataset.nourish=String(s.nourish);
 stage.dataset.gather=String(s.gather);
 stage.dataset.wake=String(s.wake);
 stage.dataset.warmth=String(s.wakeWarmth);
 stage.dataset.hoofResponses=String(s.hoofResponses);
 stage.dataset.pathPoints=String(s.waterPath.length);
 stage.dataset.ending=String(s.ended); 
 stage.dataset.playing=String(s.started&&!s.ended);
 stage.dataset.contact=String(s.dragging||s.wakeHolding);
 const cloudHot=journey.canTapHoof() && interactionTargets(rendered,'hoof',project).some(target=>insideTarget(hoverPoint,target));
 stage.dataset.hot=String(cloudHot || !!hintAnchor?.hot);
 const hint=$('scene-hint');hint.hidden=!hintAnchor;
 if(hintAnchor){
  const dpr=Math.min(devicePixelRatio||1,2),scale=view.scale/dpr;
  const x=(view.x/dpr)+hintAnchor.x*scale,y=(view.y/dpr)+hintAnchor.y*scale;
  hint.dataset.kind=s.waiting;hint.style.left=`${clamp(x,170,innerWidth-190)}px`;hint.style.top=`${clamp(y,170,innerHeight-130)}px`;
  if(hint.textContent!==hintAnchor.text)hint.textContent=hintAnchor.text;
 }
 const count=rendered.culture?.lensCount;
 const progress=$('lens-progress');
 progress.hidden=!s.started || s.paused || count==null;
 if(!progress.hidden){
  const reading='已发现 '+count+' / '+subjectCount;
  if(progress.textContent!==reading)progress.textContent=reading;
 }
 const entry=b<80?openingCaptions.find(([start,end])=>b>=start&&b<end):captions.find(([start,end])=>t>=start&&t<end);
 const text=s.started&&(!s.paused||stage.dataset.review)&&!s.ended?(s.waiting==='nourish'?'“愿这一点水，能让你舒展开来。”':s.waiting==='gather'?'一滴水的愿望，得到了更多回应。':s.waiting==='pasture'?'':s.waiting==='snow'?'“愿我化雪，长久滋润大地。”':s.waiting==='hoof'?'':s.waiting==='wake'?(s.waterPath.length?'你曾画下的水路，也在这缕水光里。':'同一枚河纹，留在新一代的水光里。'):!s.waiting&&info?.caption?info.caption:!s.waiting&&entry?entry[2]:''):'';
 const waitingForEcho = t>=50 && t<57.4 && rendered.horse && rendered.horse.score.clock < rendered.horse.score.lastEcho;
 const caption = waitingForEcho || rendered.culture?.closing || (s.mode==='auto' && count!=null) ? '' : text;
 if($('caption').textContent!==caption)$('caption').textContent=caption;
 $('progress').firstElementChild.style.width=`${s.time/TIMELINE.END*100}%`;
}
function start(mode,at=0){if(!ready)return;audio.unlock();audio.setPaused(false);audio.setMuted(muted);journey.start(mode);if(at)journey.seek(at);ambient=at;visualTime=at;pointer=null;hoverPoint=null;attention=0;wakeKeyHeld=false;last=performance.now();delete stage.dataset.review;canvas.focus({preventScroll:true});}
function pause(){last=performance.now();delete stage.dataset.review;journey.togglePause();audio.setPaused(journey.state.paused);pointer=null;wakeKeyHeld=false;ui();}
function revisit(at){audio.unlock();audio.setPaused(false);journey.seek(at);journey.state.paused=false;ambient=at;visualTime=at;pointer=null;wakeKeyHeld=false;last=performance.now();canvas.focus({preventScroll:true});}
$('culture-start').addEventListener('click',()=>start('interactive',toStoryTime(88)));
$('mountain-start').addEventListener('click',()=>start('interactive',toStoryTime(149)));
const entryTime = snowPreview ? TIMELINE.SNOW-5 : replyPreview ? TIMELINE.HOOF-9.4 : lensPreview ? TIMELINE.PASTURE - 2 : hoofPreview ? HOOF_PREVIEW_START : 0;
$('start').addEventListener('click',()=>start('interactive',entryTime));
$('watch').addEventListener('click',()=>start('auto',entryTime));
$('pasture-start').addEventListener('click',()=>start('interactive',toStoryTime(28)));
$('snow-start').addEventListener('click',()=>start('interactive',HOOF_PREVIEW_START));
$('snow-again').addEventListener('click',()=>start('interactive',toStoryTime(OPENING_DURATION+64)));
$('finale-start').addEventListener('click',()=>start('interactive',toStoryTime(230)));
$('finale-again').addEventListener('click',()=>revisit(toStoryTime(OPENING_DURATION+124)));
$('pause').addEventListener('click',pause);$('resume').addEventListener('click',()=>{audio.unlock();pause();canvas.focus({preventScroll:true});});
$('restart').addEventListener('click',()=>start(journey.state.mode,entryTime));
$('again').addEventListener('click',()=>start(journey.state.mode));
$('continue').addEventListener('click',()=>journey.continue());
$('sound').addEventListener('click',()=>{audio.unlock();muted=!muted;audio.setMuted(muted);ui();});
function scenePoint(e){const dpr=canvas.width/innerWidth;return {x:(e.clientX*dpr-view.x)/view.scale,y:(e.clientY*dpr-view.y)/view.scale};}
function snowPointer(q) {
 return OM.unproject(OM.view(rendered.camera,{W,H}),q.x,q.y);
}
function tapCloud(position=0) {
 // Take a fresh time sample at input, even when a canvas frame is expensive.
 const now=performance.now();
 if(!journey.canTapHoof())return;
 const elapsed=Math.max(0,(now-last)/1000);
 journey.tick(journey.state.waiting==='hoof'?elapsed:Math.min(.05,elapsed));
 last=now;
 journey.respondHoof(position);
}
canvas.addEventListener('pointerdown',e=>{
 if(e.button!==0||pointer!==null)return;
 canvas.focus({preventScroll:true});
 const kind=journey.state.waiting,q=scenePoint(e);let accepted=false;
 hoverPoint=q;
 if(journey.canTapHoof()){
  const [cloud]=interactionTargets(rendered,'hoof',project);
  if(insideTarget(q,cloud))tapCloud(cloudTapPosition(q,cloud));
  else attention=1;
  return;
 }
 if(kind==='pasture'){journey.aimLens(q.x,q.y);return;}
 if(kind&&!interactionTargets(rendered,kind,project).some(p=>insideTarget(q,p))){attention=1;return;}
 if(kind==='nourish'){
  if(!opening.hitTest(kind,q.x,q.y))return;
  const p=opening.screenToWorld(q.x,q.y);if(p)accepted=journey.beginWaterPath(p.x,p.y);
 }else if(kind==='wake'){
  if(finale.hitTest(q.x,q.y))accepted=journey.beginWake();
 }else if(kind==='snow'){
  const p=rendered.spirit;
  accepted=journey.beginDrag(...snowPointer(q),{x:p.x-SNOW_REST.x,y:p.y-p.h*.5-SNOW_REST.y});
 }else{
  if(kind==='gather'&&!opening.hitTest(kind,q.x,q.y))return;
  accepted=journey.beginDrag(e.clientX,e.clientY);
 }
 if(accepted){pointer={id:e.pointerId,kind};canvas.setPointerCapture(e.pointerId);e.preventDefault();}
});
canvas.addEventListener('pointermove',e=>{
 hoverPoint=scenePoint(e);
 if(journey.state.waiting==='pasture'){journey.aimLens(hoverPoint.x,hoverPoint.y);return;}
 if(e.pointerId!==pointer?.id)return;
 if(pointer.kind==='nourish'){
  const q=scenePoint(e),p=opening.screenToWorld(q.x,q.y);if(p)journey.appendWaterPath(p.x,p.y);
 }else if(pointer.kind==='snow')journey.moveDrag(...snowPointer(hoverPoint));
 else if(pointer.kind!=='wake')journey.moveDrag(e.clientX,e.clientY);
});
canvas.addEventListener('pointerleave',()=>{if(pointer===null){hoverPoint=null;journey.leaveLens();}});
canvas.addEventListener('pointerup',e=>{
 if(e.pointerId!==pointer?.id)return;
 const kind=pointer.kind;
 if(kind==='nourish'){
  const q=scenePoint(e),p=opening.screenToWorld(q.x,q.y);if(p)journey.appendWaterPath(p.x,p.y);journey.endWaterPath();
 }else if(kind==='wake')journey.endWake();
 else if(kind==='snow'){journey.moveDrag(...snowPointer(scenePoint(e)));journey.endDrag();}
 else{journey.moveDrag(e.clientX,e.clientY);journey.endDrag();}
 pointer=null;if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
});
canvas.addEventListener('pointercancel',()=>{journey.cancelDrag();pointer=null;});
canvas.addEventListener('lostpointercapture',()=>{if(pointer!==null){journey.cancelDrag();pointer=null;}});
document.addEventListener('keydown',e=>{
 const s=journey.state;if(!s.started)return;
 const control=['BUTTON','A','INPUT','SELECT','TEXTAREA'].includes(e.target.tagName);
 if(e.key==='Escape'){if(s.dragging){journey.cancelDrag();pointer=null;}else if(!s.ended)pause();e.preventDefault();return;}
 if(e.code==='Space'&&!control){
  e.preventDefault();if(e.repeat)return;
  if(journey.canTapHoof())tapCloud();
  else if(s.waiting==='hoof'&&!s.paused)return;
  else if(!s.paused && s.time>=TIMELINE.HOOF-1.6 && s.time<TIMELINE.HOOF)return;
  // An extra beat during the departure belongs to the musical exchange, not
  // an accidental pause. The toolbar / Escape remain available throughout.
  else if(!s.paused&&s.hoofResponses>0&&s.time>=TIMELINE.HOOF&&s.time<TIMELINE.HOOF+4)return;
  else pause();return;
 }
 if(s.paused||!s.waiting||control)return;
 if(e.key==='Enter'){
  e.preventDefault();if(e.repeat)return;
  if(s.waiting==='wake')wakeKeyHeld=journey.beginWake();else journey.continue();
 }
 if(s.waiting==='pasture'){
  const delta={ArrowLeft:[-36,0],ArrowRight:[36,0],ArrowUp:[0,-36],ArrowDown:[0,36]}[e.key];
  if(delta){journey.aimLens(s.lens.x+delta[0],s.lens.y+delta[1]);e.preventDefault();}
 }
 if(s.waiting==='snow'&&e.key==='ArrowDown'){journey.continue();e.preventDefault();}
});
document.addEventListener('keyup',e=>{if(e.key==='Enter'&&wakeKeyHeld){journey.endWake();wakeKeyHeld=false;}});
window.addEventListener('blur',()=>{journey.cancelDrag();pointer=null;wakeKeyHeld=false;});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&journey.state.started&&!journey.state.paused&&!journey.state.ended){pause();hiddenPause=true;}else if(!document.hidden){last=performance.now();if(hiddenPause)hiddenPause=false;}});
addEventListener('pagehide',e=>{if(e.persisted){if(journey.state.started&&!journey.state.paused&&!journey.state.ended)pause();audio.setPaused(true);}else audio.dispose();});
addEventListener('pageshow',e=>{if(e.persisted)last=performance.now();});
function frame(now){
 const elapsed=last?Math.max(0,(now-last)/1000):0;
 const dt=Math.min(elapsed,.05);
 last=Math.max(now,last);
 if(!document.hidden){
  // Wall-clock spacing matters to a played rhythm. Slow paint frames elsewhere
  // keep their original cinematic time cap.
  journey.tick(journey.state.waiting==='hoof'?elapsed:dt);
  const s=journey.state;
  if(!s.paused){
   if(!s.ended)ambient+=dt;
   attention=Math.max(0,attention-dt/1.5);
   // Contact, captions and the landing cue share one frame in the snow shot.
   visualTime=s.time>=TIMELINE.SNOW && s.time<=TIMELINE.LAND+.1 ? s.time : mix(visualTime,s.time,1-Math.exp(-dt*12));
  }
  audio.update({...s,storyTime:s.time,time:toBaseTime(s.time)});
  draw();
  if(dt>0){
   frameTimes.push(dt*1000);
   if(frameTimes.length>180)frameTimes.shift();
  }
 }
 requestAnimationFrame(frame);
}
// Readable diagnostics and deterministic preview are local production aids.
window.__pasture={get state(){return {...journey.state};},get rendered(){return rendered;},get events(){return [...events];},get performance(){return {meanFrameMs:frameTimes.reduce((a,b)=>a+b,0)/Math.max(1,frameTimes.length)};},seek(t){journey.seek(t);journey.state.paused=true;ambient=t;visualTime=t;audio.setPaused(true);draw();return rendered;},start,journey};
window.__ready=load();requestAnimationFrame(frame);
