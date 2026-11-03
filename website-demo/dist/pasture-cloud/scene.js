import { Journey, TIMELINE, OPENING_DURATION } from './journey.js';
import { StoryAudio } from './audio.js';
import { createSnowScene } from './snow-scene.js';
import { createFinaleScene } from './finale-scene.js';
import { createOpeningScene } from './opening-scene.js';
import { createCultureScene } from './culture-scene.js';
import { CULTURE_ASSETS, HOOF_PREVIEW_START, toBaseTime, toStoryTime, cultureText, passageAt } from './culture-timeline.js';
import { createInteractionLayer, interactionTargets, insideTarget } from './interaction-layer.js';

const $ = id => document.getElementById(id);
const canvas=$('scene'),ctx=canvas.getContext('2d',{alpha:false}),stage=$('stage');
const W=1600,H=900,OM=window.OM;
const hoofPreview = new URLSearchParams(location.search).get('scene') === 'hoofwind';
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
const imgNames={pasture:'pasture-clean.png',cloud:'cloud-bank.png',horse:'horse-rig.png',cast:'pasture-cast.png',ridge:'snow-ridge.png',snowfield:'yuzhu-snowfield.png',maiden:'snow-maiden.png',river:'river-source.png',leaf:'spring-leaf.png',offspring:'offspring-atlas.png',garden:'dew-garden.png',openingCast:'opening-cast.png'};

async function load(){
 try{
  const res=await fetch('./assets/character-atlas.json');if(!res.ok)throw new Error('atlas');atlas=await res.json();
  const openingRes=await fetch('./assets/opening-cast-metadata.json');if(!openingRes.ok)throw new Error('opening atlas');openingAtlas=await openingRes.json();
  await Promise.all(Object.entries({...imgNames,...CULTURE_ASSETS}).map(async([key,name])=>{const im=new Image();im.src=CULTURE_ASSETS[key]||`./assets/${name}`;await im.decode();images[key]=im;}));
  plate=document.createElement('canvas');plate.width=images.pasture.width;plate.height=images.pasture.height;const pc=plate.getContext('2d');pc.drawImage(images.pasture,0,0);pc.globalCompositeOperation='destination-in';const g=pc.createLinearGradient(0,0,0,180);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'#000');pc.fillStyle=g;pc.fillRect(0,0,plate.width,plate.height);
  cloudPlate=document.createElement('canvas');cloudPlate.width=images.cloud.width;cloudPlate.height=images.cloud.height;const cc=cloudPlate.getContext('2d');cc.drawImage(images.cloud,0,0);cc.globalCompositeOperation='destination-in';const edge=cc.createLinearGradient(0,0,cloudPlate.width,0);edge.addColorStop(0,'rgba(0,0,0,0)');edge.addColorStop(.07,'#000');edge.addColorStop(.93,'#000');edge.addColorStop(1,'rgba(0,0,0,0)');cc.fillStyle=edge;cc.fillRect(0,0,cloudPlate.width,cloudPlate.height);
  prepareHeadTurn();snow=createSnowScene({ctx,images,ease,seg,mix});finale=createFinaleScene({ctx,images,OM,ease,seg,mix,base,world,cloud,part});opening=createOpeningScene({ctx,images,atlas:openingAtlas,OM,ease,seg,mix,base,world,cloud,part});culture=createCultureScene({ctx,images,base,part,cloud,ease,seg,mix});ready=true;for(const id of ['culture-start','mountain-start','pasture-start','finale-start','snow-start','start','watch'])$(id).disabled=false;$('start').textContent='与小玛曲同行 →';
  if (hoofPreview) {
    $('title').textContent = '扎加滩的马蹄声';
    document.querySelector('.intro-copy').textContent = '小玛曲望向草尖，风正从扎加滩升起。';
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

// Morph the two painted head silhouettes into a shared outline at each scanline.
// This avoids dissolving two separate heads over one another during the turn.
function prepareHeadTurn(){
 const width=200,height=312,step=2;
 const poses=['headForward','headBack'].map((name,i)=>{const cv=document.createElement('canvas');cv.width=width;cv.height=height;const c=cv.getContext('2d',{willReadFrequently:true});c.drawImage(images.horse,...atlas['horse-rig.png'].parts[name],0,0,i?161:181,310);const pixels=c.getImageData(0,0,width,height).data;const rows=[];for(let y=0;y<height;y+=step){let left=width,right=0;for(let yy=y;yy<Math.min(height,y+step);yy++)for(let x=0;x<width;x++)if(pixels[(yy*width+x)*4+3]>35){left=Math.min(left,x);right=Math.max(right,x+1);}rows.push(right>left?{left,right}:null);}return {cv,rows};});
 headFrames=Array.from({length:41},(_,i)=>{const k=i/40,cv=document.createElement('canvas');cv.width=width;cv.height=height;const c=cv.getContext('2d');if(i===0||i===40){c.drawImage(poses[i===0?0:1].cv,0,0);return cv;}for(let y=0;y<height;y+=step){const a=poses[0].rows[y/step],b=poses[1].rows[y/step];if(!a&&!b)continue;const aa=a||b,bb=b||a,l=mix(aa.left,bb.left,k),r=mix(aa.right,bb.right,k);const j=k<.5?0:1,row=poses[j].rows[y/step];if(row)c.drawImage(poses[j].cv,row.left,y,row.right-row.left,step,l,y,r-l,step);}return cv;});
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
 {t:90,x:3190,y:-250,zoom:1.35},{t:96,x:3190,y:-250,zoom:1.35},
 {t:106,x:3140,y:-100,zoom:1.65},{t:110,x:3140,y:-100,zoom:1.65},
 {t:120,x:3300,y:-160,zoom:.85},{t:128,x:3300,y:-180,zoom:.76},
];
function camera(t,s){const c=OM.camera(t,cameraKeys,{W,H,curve:OM.ease.sineInOut});const observe=ease(t,12,17)*(1-ease(t,21,27));c.x+=(s.explore-.35)*420*observe;c.y+=Math.sin(ambient*.25)*1.6*ease(t,5,10);const halfW=canvas.width/view.scale/c.zoom/2,halfH=canvas.height/view.scale/c.zoom/2;c.x=mix(clamp(c.x,halfW,W-halfW),c.x,ease(t,33,43));c.y=Math.min(c.y,H-halfH);return c;}
function spiritPosition(t){
 let x=760,y=737;
 x=mix(x,1030,ease(t,20,28));y=mix(y,745,ease(t,20,28));
 y=mix(y,-215,ease(t,30,38));x=mix(x,920,ease(t,37,44));
 x+=520*ease(t,53.4,68);y-=25*ease(t,53.4,68);
 return snow.position(t,{x,y:y+Math.sin(ambient*1.65)*3.3,h:mix(83,95,ease(t,32,45))},ambient);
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
function hoofCall(s){
 if(s.waiting!=='hoof'||s.hoofSettling)return 0;
 const phase=s.hoofClock%4.6;
 return Math.max(...[.5,1.35].map(at=>phase>=at&&phase<at+.65?Math.sin(Math.PI*(phase-at)/.65):0));
}
function horse(t,s){
 const reveal=ease(t,41,48)*(1-ease(t,69,76));if(reveal<=0)return;
 const call=hoofCall(s),answer=s.hoofPulse||0;
 const travel=ease(t,53,68);
 const turn=ease(t,46.8,49.55)*(1-ease(t,50.8,54));
 const arrival=reducedMotion ? 1 : ease(t,41,47);
 const onward=ease(t,68,77);const x=1290-144*(1-arrival)+520*travel+1300*onward,y=-165+Math.sin(ambient*1.15)*4-20*travel-170*onward+call*3-answer*4;
 const scale=.76;ctx.save();ctx.globalAlpha*=reveal;ctx.translate(x,y);ctx.scale(scale,scale);
 // Tail, body, mane and neck pivot separately; the turn is held before rejoining.
 ctx.save();ctx.translate(-160,-250);ctx.rotate(Math.sin(ambient*.8)*.05-.12);part('horse','tail',-210,-48,285,222);ctx.restore();
 ctx.save();ctx.translate(0,-50);ctx.rotate(Math.sin(ambient*.9)*.018);part('horse','body',-190,-262,400,327);ctx.restore();
 ctx.save();ctx.translate(140,-340);ctx.rotate(-.08+Math.sin(ambient*.7)*.025);part('horse','mane',-330,-95,370,253);ctx.restore();
 ctx.save();ctx.translate(140,-220);ctx.rotate(-.025-turn*.065+answer*.105+Math.sin(ambient*.65)*.012);
 ctx.drawImage(headFrames[Math.round(turn*40)],-49,-272);ctx.restore();
 ctx.restore();
 // The horse's call and the visitor's reply share the same cloud surface.
 // Their waves travel toward one another rather than becoming rhythm-game UI.
 if(s.waiting==='hoof'||answer>.01){
  for(const [cx,cy,force] of [[x-20,y-8,call],[930,-218,answer]]){
   if(force<=0)continue;ctx.save();ctx.globalAlpha=force*.72;
   ellipse(cx,cy,35+(1-force)*94,8+(1-force)*17,'#fff9e7',2.6);
   ellipse(cx,cy+2,28+(1-force)*80,7+(1-force)*13,'#769db9',1.3);ctx.restore();
  }
  ctx.save();ctx.globalAlpha=answer*.38;ctx.strokeStyle='#fff9e7';ctx.lineWidth=2;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(940,-250);ctx.bezierCurveTo(1050,-310,1120,-235,1250,-295);ctx.stroke();ctx.restore();
 }
 return {x,y,turn,reveal,call,answer};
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
 const s=journey.state,baseTime=toBaseTime(visualTime),t=Math.max(0,baseTime-OPENING_DURATION);
 const cam=camera(t,s);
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
 const p=spiritPosition(t);
 const air=ease(t,29,42)*(1-ease(t,70,81));
 if(air>0){world(cam,.12);cloud(250+ambient*3,70,1500,air*.8);cloud(1950-ambient*2,-310,1450,air*.9,true);}
 world(cam);snow.mountainMark(t,s);snow.snowSpirit(t,ambient);const h=horse(t,s);
 // During the tilt one foreground spirit travels into its world-space pose.
 const bridging = baseTime >= 110 && baseTime < 118.5 && !passageAt(visualTime);
 if (!bridging) spirit(p,t);
 snow.crystal(p,t,ambient);snow.companions(t,ambient);
 // A near cloud veil crosses the lower body, never the companion's face.
 if(air>0){world(cam,-.07);cloud(-450+ambient*7,200-480*ease(t,34,45),1650,air*.87);cloud(2430-ambient*4,-15-250*ease(t,38,48),1500,air*.83,true);}
 if(t>65&&t<84){world(cam,-.04);const sweep=ease(t,68,79);cloud(2150+1350*sweep,-185,1800,.9*Math.sin(Math.PI*ease(t,65,84)));}
 world(cam,-.05);foreground(t);base();
 const endingScene=finale.render(t,s,ambient);
 const openingScene=opening.render(s.started?baseTime:19,s,ambient);
 const cultureScene = hoofPreview && !s.started
   ? culture.render(HOOF_PREVIEW_START, {started:true}, 0)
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
 [50,56.2,'神驹回望：“一起，去往更远的地方。”'],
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
 const s=journey.state,b=toBaseTime(s.time),t=b-OPENING_DURATION,info=cultureText(s.time);const k=[s.started,s.paused,s.waiting,s.dragging,s.hoofSettling,s.wakeHolding,s.ended,muted,info?.chapter,info?.place,b<12,b<28,b<44,b<64,b<80,t<30,t<44,t<76,t<96,t<106,t<128,t<145,t<176,t<192,t<210].join('|');
 if(k!==lastUI){lastUI=k;$('intro').hidden=s.started;$('toolbar').hidden=!s.started;$('progress').hidden=!s.started;$('chapter').hidden=!s.started||s.ended;$('pause-panel').hidden=!s.paused;$('ending').hidden=!s.ended;$('gesture').hidden=!s.waiting||s.paused;$('pause').textContent=s.paused?'继续':'暂停';$('pause').setAttribute('aria-label',s.paused?'继续':'暂停');$('pause').disabled=s.ended;
  $('sound').textContent=muted?'声音 关':'声音 开';$('sound').setAttribute('aria-pressed',String(!muted));
  $('chapter').textContent=info?.chapter||(b<12?'云河 · 天地之间':b<28?'初醒 · 草叶上的天空':b<44?'滋养 · 一株小芽':b<64?'汇聚 · 与水同行':b<80?'细流 · 走向牧野':t<30?'牧野 · 水过之处':t<44?'升云 · 随风而起':t<76?'神驹 · 向远方同行':t<106?'玉珠峰 · 雪中之愿':t<128?'与山同在 · 雪的纹样':t<145?'岁月 · 冬去春来':t<176?'春回 · 新的水灵':t<192?'代际 · 一脉相承':'曲麻莱 · 源流不息');
  $('location').textContent=info?.place||'';$('location').hidden=!s.started||!info?.place||s.waiting||s.ended;
  const prompts={
   nourish:['从小玛曲出发，画一条弯弯的水路','让水自然流淌','按住水滴画线，松手让它沿水路前行；也可按 Enter'],
   gather:['轻触周围的一颗水滴，邀它们一起前行','与水同行','也可按 Enter，或点击「与水同行」'],
   pasture:['按住画面，沿溪流左右拖动','随风前行','也可用 ← → 观察，Enter 继续'],
   hoof:[s.hoofSettling?'神驹听见了你的回应。':'听见马蹄，也轻轻回应它。','随神驹前行','点击神驹或按空格回应，按自己的节奏就好'],
   snow:['按住雪晶，向下轻划，让愿望落向山间','化雪落下','也可按 ↓，或点击「化雪落下」'],
   wake:[s.wakeHolding?'水光正慢慢流向它。':'按住叶上的水纹，让晨光流向新的生命。','让晨光唤醒它','松手可停留；也可按住 Enter，或点击按钮观看'],
  };
  if(s.waiting){
   stage.dataset.waiting=s.waiting;$('gesture').dataset.kind=s.waiting;
   const [label,action,hint]=prompts[s.waiting];
   $('gesture-label').textContent=label;$('continue').textContent=action;$('keyboard-hint').textContent=hint;
  }else delete stage.dataset.waiting;
  stage.dataset.dragging=String(s.dragging);
 }
 stage.dataset.close=String(s.started&&t>=0&&t<11);
 stage.dataset.night=String(t>130&&t<136);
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
 stage.dataset.hot=String(!!hintAnchor?.hot);
 const hint=$('scene-hint');hint.hidden=!hintAnchor;
 if(hintAnchor){
  const dpr=Math.min(devicePixelRatio||1,2),scale=view.scale/dpr;
  const x=(view.x/dpr)+hintAnchor.x*scale,y=(view.y/dpr)+hintAnchor.y*scale;
  hint.dataset.kind=s.waiting;hint.style.left=`${clamp(x,170,innerWidth-190)}px`;hint.style.top=`${clamp(y,170,innerHeight-130)}px`;
  if(hint.textContent!==hintAnchor.text)hint.textContent=hintAnchor.text;
 }
 const entry=b<80?openingCaptions.find(([start,end])=>b>=start&&b<end):captions.find(([start,end])=>t>=start&&t<end);
 const text=s.started&&(!s.paused||stage.dataset.review)&&!s.ended?(s.waiting==='nourish'?'“愿这一点水，能让你舒展开来。”':s.waiting==='gather'?'一滴水的愿望，得到了更多回应。':s.waiting==='pasture'?'水流经过草场，也养育了岸边的牛羊。':s.waiting==='snow'?'“愿我化雪，长久滋润大地。”':s.waiting==='hoof'?'水光与马蹄，在云间相互回应。':s.waiting==='wake'?(s.waterPath.length?'你曾画下的水路，也在这缕水光里。':'同一枚河纹，留在新一代的水光里。'):!s.waiting&&info?.caption?info.caption:!s.waiting&&entry?entry[2]:''):'';
 if($('caption').textContent!==text)$('caption').textContent=text;
 $('progress').firstElementChild.style.width=`${s.time/TIMELINE.END*100}%`;
}
function start(mode,at=0){if(!ready)return;audio.unlock();audio.setPaused(false);audio.setMuted(muted);journey.start(mode);if(at)journey.seek(at);ambient=at;visualTime=at;pointer=null;hoverPoint=null;attention=0;wakeKeyHeld=false;last=performance.now();delete stage.dataset.review;canvas.focus({preventScroll:true});}
function pause(){delete stage.dataset.review;journey.togglePause();audio.setPaused(journey.state.paused);pointer=null;wakeKeyHeld=false;ui();}
function revisit(at){audio.unlock();audio.setPaused(false);journey.seek(at);journey.state.paused=false;ambient=at;visualTime=at;pointer=null;wakeKeyHeld=false;last=performance.now();canvas.focus({preventScroll:true});}
$('culture-start').addEventListener('click',()=>start('interactive',toStoryTime(88)));
$('mountain-start').addEventListener('click',()=>start('interactive',toStoryTime(149)));
const entryTime = hoofPreview ? HOOF_PREVIEW_START : 0;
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
function horseHit(x,y){
 return interactionTargets(rendered,'hoof',project).some(p=>insideTarget({x,y},p));
}
canvas.addEventListener('pointerdown',e=>{
 if(e.button!==0||pointer!==null)return;
 canvas.focus({preventScroll:true});
 const kind=journey.state.waiting,q=scenePoint(e);let accepted=false;
 hoverPoint=q;
 if(kind&&kind!=='pasture'&&!interactionTargets(rendered,kind,project).some(p=>insideTarget(q,p))){attention=1;return;}
 if(kind==='nourish'){
  if(!opening.hitTest(kind,q.x,q.y))return;
  const p=opening.screenToWorld(q.x,q.y);if(p)accepted=journey.beginWaterPath(p.x,p.y);
 }else if(kind==='wake'){
  if(finale.hitTest(q.x,q.y))accepted=journey.beginWake();
 }else if(kind==='hoof'){
  if(horseHit(q.x,q.y))journey.respondHoof();return;
 }else{
  if(kind==='gather'&&!opening.hitTest(kind,q.x,q.y))return;
  accepted=journey.beginDrag(e.clientX,e.clientY);
 }
 if(accepted){pointer={id:e.pointerId,kind};canvas.setPointerCapture(e.pointerId);e.preventDefault();}
});
canvas.addEventListener('pointermove',e=>{
 hoverPoint=scenePoint(e);
 if(e.pointerId!==pointer?.id)return;
 if(pointer.kind==='nourish'){
  const q=scenePoint(e),p=opening.screenToWorld(q.x,q.y);if(p)journey.appendWaterPath(p.x,p.y);
 }else if(pointer.kind!=='wake')journey.moveDrag(e.clientX,e.clientY);
});
canvas.addEventListener('pointerleave',()=>{if(pointer===null)hoverPoint=null;});
canvas.addEventListener('pointerup',e=>{
 if(e.pointerId!==pointer?.id)return;
 const kind=pointer.kind;
 if(kind==='nourish'){
  const q=scenePoint(e),p=opening.screenToWorld(q.x,q.y);if(p)journey.appendWaterPath(p.x,p.y);journey.endWaterPath();
 }else if(kind==='wake')journey.endWake();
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
  if(s.waiting==='hoof'&&!s.paused)journey.respondHoof();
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
 if(s.waiting==='pasture'&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){s.explore=clamp(s.explore+(e.key==='ArrowRight'?.12:-.12));e.preventDefault();}
 if(s.waiting==='snow'&&e.key==='ArrowDown'){journey.continue();e.preventDefault();}
});
document.addEventListener('keyup',e=>{if(e.key==='Enter'&&wakeKeyHeld){journey.endWake();wakeKeyHeld=false;}});
window.addEventListener('blur',()=>{journey.cancelDrag();pointer=null;wakeKeyHeld=false;});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&journey.state.started&&!journey.state.paused&&!journey.state.ended){pause();hiddenPause=true;}else if(!document.hidden){last=performance.now();if(hiddenPause)hiddenPause=false;}});
addEventListener('pagehide',e=>{if(e.persisted){if(journey.state.started&&!journey.state.paused&&!journey.state.ended)pause();audio.setPaused(true);}else audio.dispose();});
addEventListener('pageshow',e=>{if(e.persisted)last=performance.now();});
function frame(now){const dt=last?Math.min((now-last)/1000,.05):0;last=now;if(!document.hidden){journey.tick(dt);if(!journey.state.paused){if(!journey.state.ended)ambient+=dt;attention=Math.max(0,attention-dt/1.5);visualTime=journey.state.dragging&&journey.state.waiting==='snow'?journey.state.time:mix(visualTime,journey.state.time,1-Math.exp(-dt*12));}audio.update({...journey.state,storyTime:journey.state.time,time:toBaseTime(journey.state.time)});draw();if(dt>0){frameTimes.push(dt*1000);if(frameTimes.length>180)frameTimes.shift();}}requestAnimationFrame(frame);}
// Readable diagnostics and deterministic preview are local production aids.
window.__pasture={get state(){return {...journey.state};},get rendered(){return rendered;},get events(){return [...events];},get performance(){return {meanFrameMs:frameTimes.reduce((a,b)=>a+b,0)/Math.max(1,frameTimes.length)};},seek(t){journey.seek(t);journey.state.paused=true;ambient=t;visualTime=t;audio.setPaused(true);draw();return rendered;},start,journey};
window.__ready=load();requestAnimationFrame(frame);
