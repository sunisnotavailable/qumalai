import {createFeltShot} from './felt-story.js';
import {createBookCue} from './book-cue.js';
import {readingScene,placeReadingMark} from './scene-reading.js';
import {snowFlight} from './snow-flight.js';
import {createEncounters,encounterAt} from './encounters.js';
import {endingCoda} from './ending-coda.js';
import {createSnowFormation,formationSpiritState} from './snow-formation.js';
import {createCloudWipe,cloudWipeShotTime} from './cloud-wipe.js';
import {drawHorseBody} from './horse-body.js';
import {createCloudScene} from './cloud-scene.js';
import {cloudBeat,cloudFocus,cloudLift,cloudReady,cloudInputReady,CLOUD_ENTRY} from './cloud-play.js';
import {meadowCopy,meadowTarget,prepareKnotPreview} from './meadow-play.js';
import {createMeadowScene} from './meadow-scene.js';
import { createScienceLayer } from './science-layer.js';
import { GREETING, HINT_AFTER, hoofScore, hoofConversation } from './hoof-exchange.js';
import { subjectCount } from './pasture-lens.js';
import { Journey, TIMELINE, OPENING_DURATION, SNOW_CLOUD_GATE } from './journey.js';
import { StoryAudio } from './audio.js';
import { createSnowScene, SNOW_REST } from './snow-scene.js';
import { createFinaleScene } from './finale-scene.js';
import { createOpeningScene } from './opening-scene.js';
import { createCultureScene } from './culture-scene.js';
import {rootBeat,rootView} from './root-soil.js';
import { CULTURE_ASSETS, PASSAGES, HOOF_PREVIEW_START, toBaseTime, toStoryTime, cultureText, passageAt } from './culture-timeline.js';
import { cloudTapPosition, createInteractionLayer, interactionTargets, insideTarget } from './interaction-layer.js';

const $ = id => document.getElementById(id);
const canvas=$('scene'),ctx=canvas.getContext('2d',{alpha:false}),stage=$('stage');
const W=1600,H=900,OM=window.OM;
const previewScene = new URLSearchParams(location.search).get('scene');
const hoofPreview = previewScene === 'hoofwind';
const replyPreview = previewScene === 'hoofreply';
const lensPreview = previewScene === 'pasturelens';
const snowDragPreview = previewScene === 'snowdrag';
const snowPreview = snowDragPreview || previewScene === 'snowfall';
const springPreview = ['wake','springleaf'].includes(previewScene);
const sourcePreview=previewScene==='source';
const leafPreview=['leaflanding','dewawake'].includes(previewScene),knotPreview=previewScene==='knot',ascentPreview=previewScene==='horsecloud';
const endingPreview = previewScene === 'ending';
const patrolPreview = previewScene === 'patrol';
const montagePreview = previewScene === 'inheritance';
const plantSeasonPreview = previewScene === 'plantseasons';
const seasonPreview = previewScene === 'seasons' || plantSeasonPreview || montagePreview || endingPreview || patrolPreview;
const lifePreview = previewScene === 'life';
const racePreview = previewScene === 'race';
const gatherPreview = previewScene === 'gather';
const leopardPreview = previewScene === 'leopard';
const cloudPassPreview = previewScene==='cloudpass';
const cloudPreview = previewScene==='cloud' || new URLSearchParams(location.search).get('explore')==='cloud';
const meadowPreview = previewScene==='meadow' || new URLSearchParams(location.search).get('explore')==='meadow';
const nourishPreview = previewScene === 'nourish' || new URLSearchParams(location.search).get('explore')==='water';
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const seg=(t,a,b)=>clamp((t-a)/(b-a));
const ease=(t,a,b)=>OM.ease.sineInOut(seg(t,a,b));
const mix=(a,b,p)=>a+(b-a)*p;
const audio=new StoryAudio(),events=[];
const journey=new Journey({onEvent(type,data){events.push({type,...data});if(events.length>150)events.shift();}});
let images={},atlas,openingAtlas,ready=false,last=0,ambient=0,visualTime=0,pointer=null,muted=false,hiddenPause=false,plate,cloudPlate,snow,finale,opening,culture,meadow,cloudExperiment,cloudWipe,snowFormation;
let homeTime=0;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
let hoverPoint=null,attention=0,hintAnchor=null;
const project=(cam,x,y)=>OM.project(OM.view(cam,{W,H}),x,y);
const interactionLayer=createInteractionLayer({ctx,base,project,reduced:reducedMotion});
let frameTimes=[],view={scale:1,x:0,y:0},rendered={};
const imgNames={openingRiver:'opening-yoguzonglie-20261201.png',openingLeaf:'opening-leaf-original.png',cradle:'spring-cradle.png',edgePoses:'spring-edge-poses.png',inheritedMark:'inherited-watermark.png',leopard:'snow-leopard.png',bagOpen:'wool-bag-open.png',pasture:'pasture-clean.png',cloud:'cloud-bank.png',horse:'horse-rig.png',horseTurn:'horse-turn-study-20261201.png',cast:'pasture-cast.png',grazing:'sheep-grazing.jpg',ridge:'snow-ridge.png',snowfield:'yuzhu-snowfield.png',maiden:'snow-maiden.png',river:'river-source.png',leaf:'spring-leaf.png',seasonAutumn:'plant-season-autumn.png',seasonWinter:'plant-season-winter.png',seasonSpring:'plant-season-spring.png',offspring:'offspring-atlas.png',garden:'dew-garden.png',openingCast:'opening-cast.png'};

async function load(){
 const entries=Object.entries({...imgNames,...CULTURE_ASSETS});
 const loading=$('asset-loading'),label=$('asset-loading-label'),bar=$('asset-loading-progress');
 let decoded=0,failed=false;
 bar.max=entries.length;
 const updateLoading=()=>{
  if(failed)return;
  bar.value=decoded;
  label.textContent=decoded===entries.length?'画面已就绪，正在展开旅途…':`正在准备画面 · ${decoded} / ${entries.length}`;
 };
 updateLoading();
 const slowNotice=setTimeout(()=>{if(!ready&&!failed)label.textContent=`画面仍在加载 · ${decoded} / ${entries.length}，请稍候`;},12000);
 try{
  const res=await fetch('./assets/character-atlas.json');if(!res.ok)throw new Error('atlas');atlas=await res.json();
  const openingRes=await fetch('./assets/opening-cast-metadata.json');if(!openingRes.ok)throw new Error('opening atlas');openingAtlas=await openingRes.json();
  await Promise.all(entries.map(async([key,name])=>{const im=new Image();im.src=CULTURE_ASSETS[key]||`./assets/${name}`;await im.decode();images[key]=im;decoded++;updateLoading();}));
  plate=document.createElement('canvas');plate.width=images.pasture.width;plate.height=images.pasture.height;const pc=plate.getContext('2d');pc.drawImage(images.pasture,0,0);pc.globalCompositeOperation='destination-in';const g=pc.createLinearGradient(0,0,0,180);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'#000');pc.fillStyle=g;pc.fillRect(0,0,plate.width,plate.height);
  cloudPlate=document.createElement('canvas');cloudPlate.width=images.cloud.width;cloudPlate.height=images.cloud.height;const cc=cloudPlate.getContext('2d');cc.drawImage(images.cloud,0,0);cc.globalCompositeOperation='destination-in';const edge=cc.createLinearGradient(0,0,cloudPlate.width,0);edge.addColorStop(0,'rgba(0,0,0,0)');edge.addColorStop(.07,'#000');edge.addColorStop(.93,'#000');edge.addColorStop(1,'rgba(0,0,0,0)');cc.fillStyle=edge;cc.fillRect(0,0,cloudPlate.width,cloudPlate.height);
  snowFormation=createSnowFormation({ctx,base,cloud,part,snowCrystal:(p,t,morph)=>snow.crystal(p,t,morph),reduced:reducedMotion});cloudWipe=createCloudWipe({ctx,base,image:images.cloud,reduced:reducedMotion});snow=createSnowScene({ctx,images,ease,seg,mix,part,reduced:reducedMotion});finale=createFinaleScene({ctx,images,OM,ease,seg,mix,base,world,cloud,part,reduced:reducedMotion});opening=createOpeningScene({ctx,images,atlas:openingAtlas,OM,ease,seg,mix,base,world,cloud,part,reduced:reducedMotion});culture=createCultureScene({ctx,images,base,part,cloud,ease,seg,mix,feltShot});cloudExperiment=createCloudScene({ctx,base,part,cloud,reduced:reducedMotion});meadow=createMeadowScene({ctx,images,base,part,ease,mix,reduced:reducedMotion});ready=true;loading.setAttribute('aria-busy','false');loading.hidden=true;for(const id of ['culture-start','mountain-start','pasture-start','finale-start','snow-start','leaf-start','knot-start','cloud-start','watch'])$(id).disabled=false;$('start').textContent='开始';
  if (entryTime>0) {
    $('intro').classList.add('shortcut');$('start').hidden=false;$('start').disabled=false;
    $('title').textContent = leopardPreview?'细流越过溪石':snowDragPreview?'陪小玛曲落雪':racePreview?'扎加滩上的赛马故事':sourcePreview?'草地里的黄河':leafPreview?(previewScene==='dewawake'?'草叶初醒':'随叶落下'):knotPreview?'给牧人的毛袋系结':ascentPreview?'随神驹升向云边':patrolPreview ? '走近河源的守护者' : endingPreview ? '在河源，留下这份愿望' : montagePreview ? '随水而行，生活相续' : lifePreview ? '从毛织物，望向牧野' : plantSeasonPreview ? '草木记得，寒来暑往' : seasonPreview ? '冬去春来，源流不息' : gatherPreview ? '点一下，邀同伴同行' : springPreview ? '春叶里的山纹' : cloudPassPreview ? '穿越云海，玉珠峰显现' : cloudPreview ? '陪小玛曲，升入云中' : meadowPreview ? '一缕毛线，从草场开始' : nourishPreview ? '让一株小芽舒展开来' : snowPreview ? '玉珠峰上的第一片雪' : lensPreview ? '牧野里的三处发现' : replyPreview ? '云上的马蹄回应' : '扎加滩的马蹄声';
    document.querySelector('.intro-copy').textContent = leopardPreview?'随小玛曲与伙伴汇成细流，沿着溪水，望向对岸。':snowDragPreview?'在云中牵住小玛曲，轻轻向下带。':racePreview?'随骑手来到扎加滩，点书页听觉如赛马称王的故事。':sourcePreview?'在约古宗列的草地间，找一找黄河源头的细流。':leafPreview?'先看小玛曲在手绘草叶上醒来，再随叶落下；叶片飘落时可以左右拖动。':knotPreview?'跟着绳头，看两只手怎样系紧一只毛袋。':ascentPreview?'随神驹走完最后一步，看看小玛曲身旁的天空。':patrolPreview ? '和两位生态管护同事一起，观察湿地、记录发现，再核对照片。看这些日常工作，怎样接续河源的守护。' : endingPreview ? '先看河源远景慢慢展开，片名落定后，可以重走旅程，或回看沿途的发现。' : montagePreview ? '从小玛曲汇入溪流，看云雨接续手中的经验，再走近河源的守护者。' : lifePreview ? '和小玛曲一起，看帐篷、毛袋与马毡怎样进入牧区生活，再顺着马蹄望向天空。' : plantSeasonPreview ? '看草叶枯黄、积雪停留，再从旧叶旁长出新芽。等春天回来，下一代小玛曲继续出发。' : seasonPreview ? '从山中积雪看见冬春更替，陪新一代小玛曲醒来，再随水走向河源。' : gatherPreview ? '小芽舒展开来，草叶间的同伴也看见了。点一下其中一颗水滴，看它回应小玛曲，再一起向前流去。' : springPreview ? '向下拉整片叶子，再松手，看看小玛曲怎样醒来。' : cloudPassPreview ? '随小玛曲与神驹前行。一片云从右侧经过，云后是玉珠峰。' : cloudPreview ? '牵住小玛曲，一起往高处去。看空气渐渐冷却，细小云滴在身边出现，再随神驹继续前行。' : meadowPreview ? '水润草根，羊群低头，毛纤维在牧人的手里连成线。和小玛曲一起，让这些联系发生。' : nourishPreview ? '叶尖下，小芽等待着水。牵着小玛曲，试着绕过草叶间的石头，把水送到根边。' : snowPreview ? '先走近云中的冰晶，看水汽怎样让它长大。再陪小玛曲落到雪坡，成为山上的积雪。' : lensPreview ? '跟小玛曲举起放大镜，看看露水、羊群和帐门口的生活。' : replyPreview ? '神驹在云间回过头。和小玛曲一起，听它的马蹄。' : '小玛曲望向草尖，风正从扎加滩升起。';
    $('start').textContent = '看这一段 →';


    $('watch').textContent = '只看故事 ↗';
    $('restart').textContent = '再看这段';
    $('restart').setAttribute('aria-label', '再看这段');
  }
  const reviewFrame=new URLSearchParams(location.search).get('frame');if(reviewFrame!==null&&Number.isFinite(Number(reviewFrame))){const t=clamp(Number(reviewFrame),0,TIMELINE.END);journey.seek(t);journey.state.paused=true;ambient=t;visualTime=t;stage.dataset.review='true';}
 }catch(e){failed=true;loading.setAttribute('aria-busy','false');loading.hidden=true;$('error').hidden=false;$('start').hidden=false;$('start').textContent='重新载入';$('start').disabled=false;$('start').onclick=()=>location.reload();console.error('Scene asset load',e);}
 finally{clearTimeout(slowNotice);}
}
function resize(){const dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(innerWidth*dpr);canvas.height=Math.round(innerHeight*dpr);canvas.style.width=`${innerWidth}px`;canvas.style.height=`${innerHeight}px`;view.scale=Math.max(innerWidth/W,innerHeight/H)*dpr;view.x=(canvas.width-W*view.scale)/2;view.y=(canvas.height-H*view.scale)/2;ctx.fillStyle='#b7d5ed';ctx.fillRect(0,0,canvas.width,canvas.height);}
resize();addEventListener('resize',resize);
function base(){ctx.setTransform(view.scale,0,0,view.scale,view.x,view.y);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';}
function world(cam,depth=0){base();const m=OM.view(cam,{W,H,depth});ctx.transform(...m);}
function part(sheet,name,x,y,w,h,alpha=1){if(alpha<=0)return;const a=atlas[sheet==='horse'?'horse-rig.png':'pasture-cast.png'].parts[name];ctx.save();ctx.globalAlpha*=alpha;ctx.drawImage(images[sheet],...a,x,y,w,h);ctx.restore();}
function cloud(x,y,w,alpha=1,flip=false){ctx.save();ctx.globalAlpha*=alpha;ctx.translate(x,y);if(flip)ctx.scale(-1,1);ctx.drawImage(cloudPlate,0,0,w,w*images.cloud.height/images.cloud.width);ctx.restore();}
function ellipse(x,y,rx,ry,color,line=0){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(line){ctx.strokeStyle=color;ctx.lineWidth=line;ctx.stroke();}else{ctx.fillStyle=color;ctx.fill();}}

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
 {t:90,x:3150,y:-390,zoom:1.07},{t:106.55,x:3150,y:-390,zoom:1.07},
 {t:109.4,x:3070,y:-300,zoom:1.16},{t:110.4,x:3070,y:-300,zoom:1.16},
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
 // Frame both the held crystal and its destination; follow only after release.
 if(t>=96&&t<109.4)c.y=mix(-390,-300,ease(t,96,106));
 c.zoom-=.1*ease(t,93.5,96)*(1-ease(t,106,109.4));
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
function spirit(p,t,score,opacity=1){
 if(t>=94)return;
 ctx.save();ctx.globalAlpha*=opacity*(1-ease(t,88,94));
 let answer=0;
 if(t>=47&&t<58&&score)for(const at of score.taps){const age=score.clock-at;answer=Math.max(answer,ease(age,0,.09)*(1-ease(age,.09,.48)));}
 const squash=1+Math.sin(ambient*1.65)*.025+.13*answer;
 if(t<31){ctx.save();ctx.globalAlpha=.12;ctx.translate(p.x,p.y+6);ctx.scale(1,-.23);part('cast','xiaomaqu',-p.h*.38,0,p.h*.76,p.h);ctx.restore();ripple(p.x,p.y+2,ambient,.8);}
 ctx.save();ctx.translate(p.x,p.y-(reducedMotion?0:20*answer));ctx.rotate(-.055*ease(t,30,37)+Math.sin(ambient*.8)*.012);ctx.scale(1/squash,squash);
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
 p.x=mix(p.x,horse.x-263-68*ease(t,51.5,55),join);
 p.y=mix(p.y,horse.y-2,join);
}

// Deform one connected body rather than pulling rectangular leg strips apart.
function horseBody(phase,stride,lift,settle){
 ctx.save();ctx.translate(-190,-262);
 drawHorseBody(ctx,images.horse,atlas['horse-rig.png'].parts.body,phase,stride,lift,settle);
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
 const x0=mix(p.x,932,release), y0=mix(p.y+6,-209,release);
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
  rippleAt(start,14+ease(age,0,.65)*65,1-ease(age,.1,.75));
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
 const focus=s.waiting==='cloud'?cloudFocus(s.cloudPlay):0;
 const reveal=ease(t,40.5,47)*(1-ease(t,70,76))*(1-.55*focus);if(reveal<=0)return;
 const {clock,taps,echoes,lastEcho}=score, age=clock-lastEcho;
 const track=horseTravel(t,age);
 const gait=reducedMotion?0:track.travelWeight;
 const phase=track.distance*Math.PI*2/104;
 // The eye and ear lead the continuous head drawings. The shoulder accepts
 // the shift afterwards; on departure it releases weight before the next stride.
 const turn=seg(t,44.92,48.06)*(1-ease(age,.26,2.36));
 const weightShift=ease(t,45.70,47.83)*(1-ease(age,.08,1.85));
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
 const {x,y}=track, foot={x:x+88+230*focus,y:y+5-340*cloudLift(s)};
 if(s.waiting!=='cloud'&&!s.cloudPlay.finished)hoofCloud(p,foot,score);
 ctx.save();ctx.globalAlpha*=reveal;ctx.translate(x+230*focus,y-340*cloudLift(s));ctx.scale(.76,.76);
 // Shift weight from the shoulder through the whole silhouette, with a
 // planted hoof carrying the weight before the head and mane settle.
 ctx.transform(1,0,.042*weightShift,1-.014*weightShift,0,0);
 ctx.translate(0,-220+stance);ctx.rotate(lean);ctx.translate(0,220);
 // Approved full-body sequence: forward, three-quarter, look back. The
 // third source drawing was omitted at the user's request. Crossfades keep
 // the same treatment used in the reviewed standalone study.
 const poses=[0,1,3],position=ease(turn,0,1)*2,index=Math.min(1,Math.floor(position));
 const blend=ease(position-index,0,1);
 for(const [pose,alpha] of [[poses[index],1-blend],[poses[index+1],blend]]){
  if(alpha<=0)continue;
  ctx.save();ctx.globalAlpha*=alpha;
  ctx.drawImage(images.horseTurn,pose*543,0,543,724,-370,-650,600,800);
  ctx.restore();
 }
 ctx.restore();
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
 if(!journey.state.started&&entryTime===0){
  const shot=opening.home(homeTime);
  $('intro').style.setProperty('--title-in',shot.title);
  $('intro').style.setProperty('--subtitle-in',shot.subtitle);
  if(shot.ready && !$('discovery-intro').open)$('discovery-intro').showModal();
  return;
 }
 const s=journey.state,baseTime=toBaseTime((ascentPreview || replyPreview || snowPreview || springPreview || seasonPreview || gatherPreview) && !s.started ? entryTime : visualTime),transitionTime=Math.max(0,baseTime-OPENING_DURATION),shot=cloudWipeShotTime(transitionTime);
 // Ease the final stride into a held composition. Clouds and mane keep their own breeze.
 const cloudApproach=s.mode==='interactive'||s.cloudPlay.keepView;
 const settles=s.started && cloudApproach && shot>57.05 && shot<66;
 const braking=clamp((shot-57.05)/1.3,0,1);
 const heldTime=settles?(shot<58.35?.65*braking*braking:(shot-57.7)*(1-ease(shot,60,66))):0;
 const t=shot-heldTime;
 const score=hoofScore(s,settles?baseTime-heldTime:s.started?toBaseTime(s.time):baseTime);
 const snowPassage=passageAt(visualTime);
 const snowMorph=snowPassage?.id==='snow-formation'?formationSpiritState(snowPassage.elapsed):t>=78?{appear:1,grow:1,branches:1}:null;
 const p=spiritPosition(t);
 placeHorseCompanion(p,t,score);
 p.y-=48*ease(t,53.9,58.5)*(1-ease(t,61,68))+420*cloudLift(s);
 const cam=camera(t,s,p,score);cam.y-=160*cloudLift(s);
 if(cloudApproach)cam.y-=20*ease(t,53.9,57.6)*(1-ease(t,61,68));
 const flight=snowFlight(visualTime,t,p,cam,reducedMotion);
 base();const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#a6c9e9');sky.addColorStop(.65,'#c3dcf0');sky.addColorStop(1,'#e8eff1');ctx.fillStyle=sky;ctx.fillRect(-W,-H,W*3,H*3);
 world(cam,.45);cloud(-650+Math.sin(ambient*.06)*15,-980,2500,.35);cloud(1700-ambient*1.8,-720,1800,.32,true);
 world(cam);ctx.drawImage(plate,0,0,W,H);
 // Mirrored edge continuation stays outside the main composition while observing.
 ctx.save();ctx.translate(W*2,0);ctx.scale(-1,1);ctx.drawImage(plate,0,0,W,H);ctx.restore();
 ctx.save();ctx.scale(-1,1);ctx.drawImage(plate,0,0,W,H);ctx.restore();
 // A separate transparent painted ridge gives the clouds a distant destination.
 if(t>40){ctx.save();ctx.globalAlpha=.72*ease(t,43,59)*(1-ease(t,66,75));ctx.drawImage(images.ridge,1370,-470,1600,533);ctx.restore();}
 if(s.waiting!=='cloud')cloudExperiment.foreshadow(t,ambient,project(cam,p.x,p.y));
 snow.landscape(t);
 sheep(1060,615,151,t);sheep(1180,500,78,t,2);sheep(1140,485,61,t,4);
 yak(t);if(t>.8)ripple(623,697,Math.max(0,t-.8),ease(t,.8,1.6));
 // Wind is first visible in the water, then carries the same spirit into the sky.
 waterRibbons(t);
 if(t>25&&t<33){ctx.save();ctx.globalAlpha=.12*ease(t,25,27)*(1-ease(t,29,33));ctx.fillStyle='#36597d';for(let i=0;i<3;i++){const x=1250+(ambient*33+i*100)%350;ellipse(x,465,14,4,'#36597d');}ctx.restore();}
 const air=ease(t,29,42)*(1-ease(t,70,81));
 if(air>0){world(cam,.12);cloud(250+ambient*3,70,1500,air*.8);cloud(1950-ambient*2,-310,1450,air*.9,true);}
 world(cam);const snowMemory=snow.mountainMark(t,s);snow.snowSpirit(t,ambient);const h=horse(t,s,p,score);
 // During the tilt one foreground spirit travels into its world-space pose.
 const bridging = baseTime >= 110 && baseTime < 118.5 && !passageAt(visualTime);
 const cloudCompanion=snowPassage?.id==='snow-formation'&&snowPassage.elapsed>=2.5;
 if (!cloudCompanion&&!bridging&&s.waiting!=='cloud') spirit(p,t,score,1-(snowMorph?.appear||0));
 const snowGuide=snow.landingGuide(t,s,ambient);
 snow.companions(t,ambient,s);if(!cloudCompanion)snow.crystal(p,t,snowMorph);
 // A near cloud veil crosses the lower body, never the companion's face.
 if(air>0){world(cam,-.07);cloud(-450+ambient*7,200-480*ease(t,34,45),1650,air*.87);cloud(2430-ambient*4,-15-250*ease(t,38,48),1500,air*.83,true);}
 world(cam,-.05);foreground(t);base();
 if(flight&&flight.cloudExit<1){
  cloud(-380,-480-115*flight.cloudExit,2450,(1-flight.cloudExit)*.36);
  cloud(1850,-280-90*flight.cloudExit,1750,(1-flight.cloudExit)*.3,true);
 }
 const endingScene=finale.render(t,s,ambient);
 const bankPreview=leopardPreview&&!s.started;
 const openingScene=opening.render(bankPreview?toBaseTime(entryTime):s.started || ascentPreview || replyPreview || snowPreview || springPreview || seasonPreview || gatherPreview ?baseTime:19,bankPreview?{...s,started:true}:s,ambient);
 const cultureScene = (racePreview || lifePreview || hoofPreview || lensPreview || replyPreview) && !s.started
   ? culture.render(entryTime, {...s,started:true}, 0)
   : (ascentPreview||leopardPreview)&&!s.started?null:culture.render(visualTime, s, ambient, bridging ? [...project(cam,p.x,p.y), p.h*cam.zoom] : null);
 const meadowScene=meadow.render(s,ambient,baseTime);
 const [cloudX,cloudY]=project(cam,p.x,p.y);
 const cloudScene=cloudExperiment.render(s,ambient,{x:cloudX,y:cloudY,h:p.h*cam.zoom});
 const [snowX,snowY]=project(cam,p.x,p.y-p.h*.5);
 const formation=s.started?snowFormation.render(snowPassage,{x:snowX,y:snowY,h:p.h*cam.zoom},s):null;
 rendered={flight,formation,snowMorph,snowMemory,snowGuide,cloud:cloudScene,meadow:meadowScene,culture:cultureScene,camera:cam,spirit:p,horse:h||null,time:visualTime,localTime:t,opening:openingScene||null,finale:endingScene||null};
 hintAnchor=s.mode==='auto'&&s.waiting?null:interactionLayer.render(rendered,s,ambient,hoverPoint,attention);
 rendered.cloudWipe=cloudWipe.render(transitionTime);
 stage.dataset.cloudWipe=rendered.cloudWipe.phase;
 stage.dataset.snowFormation=String(!!formation);
 ui();
}

const captions=[
 [1.4,6.5,'水纹轻轻散开，牧野醒了。'],
 [10.3,16.7,'水过之处，草木生长，牧野有了声息。'],
 [20,24.5,'它滋养草场，也走进人们的生活。'],
 [25.1,29.7,'“我想，让更远的地方也得到滋养。”'],
 [34,37.5,'风从草场升起，托住了小玛曲。'],
 [41.5,46.7,'循着扎加滩的蹄声，小玛曲望见了云中的神驹。'],
 [46.7,50,'听，神驹在打招呼。'],
 [50,54.6,'神驹：“随我往高处去。”'],
 [55,57.8,'神驹踏过最后一缕风。'],
 
 [75.5,78,'越过云海，玉珠峰的雪线渐渐显现。'],
 [82,85.5,'“我在此，守着一山的雪。”'],
 [85.5,89,'小玛曲：“雪还能滋养草场吗？”'],
 [89,93,'雪之灵：“春天到了，积雪会化成水。”'],
 [93,96,'“那我就留在山上，等春天。”'],
 [110,116,'它们积成一片雪，把水留在山上。'],
 [119,126.5,'小玛曲留在雪里，等待下一个春天。'],
 [129,134,'风雪遮住了山脊。'],
 [138,143,'漫长的冬夜过去了。'],
 [147.2,151.3,'春叶上，新一代水灵带着小玛曲的水纹。'],


 [167,174,'“我也想让远处的草木喝到水。”'],
 [175,179,'草叶又过了一年。'],

 [183.6,187.4,'新叶上，又睡着一颗露珠。'],
 [189.5,193.6,'“和我一起，去往远方。”'],
 [196.2,199.5,'小玛曲汇入水中，继续滋养大地。'],
 [200,204.9,'水的旅程，在天空延续。'],
 [206,211,'万千细流相聚，滋养的愿望生生不息。'],
 [212,217.9,'黄河之水天上来。'],
];
const openingCaptions=[
 [1,6.5,'黄河之水天上来。'],
 [7,12,'河的来处，藏在云与雪之间。'],
 [15,21,'清晨，一颗露珠在草叶上醒来。'],
 [20.9,24.25,'“我叫小玛曲。与我一起，去看看大地。”'],
 [28,31.7,'叶尖下，一株小芽等待着水。'],
 [34,39,'沿着这一缕水光，滋润脚下的大地。'],
 [40,45,'水渗进泥土，根边湿润了，小芽慢慢舒展。'],
 [46,51.7,'“我想，让更多草木也得到滋养。”'],
 [54.5,59,'同伴们也靠近了。'],
 [60,65,'我们汇在一起，就能走得更远。'],
 [66,72,'细流穿过草甸，带着共同的愿望。'],
 [76,79,'水面上，映出了牧野的生命。'],
];
const science=createScienceLayer({journey,pause,onWater:()=>start('interactive',toStoryTime(28)),onMeadow:()=>start('interactive',TIMELINE.MEADOW),onCloud:()=>start('interactive',TIMELINE.CLOUD)});
let lastUI='';
function shortChapter(b,t,passage,s){
 if(passage?.id==='source')return '约古宗列';
 if(passage?.id==='life')return passage.elapsed<8?'牛毛帐篷':passage.elapsed<15?'牧人的毛袋':passage.elapsed<26?'马背上的毡':passage.elapsed<37?'扎加滩':'草间蹄声';
 if(passage?.id==='snow-formation')return '云里的雪晶';
 if(rendered.culture?.shot==='spring-binocular')return '';
 if(passage?.id==='inheritance')return passage.elapsed<8.5?'手中的经验':'曲麻莱巡护';
 if(s.waiting==='meadow')return '草场与毛袋';
 if(b>=24.25&&b<30.4&&rendered.opening?.landing?.active)return '随叶落下';
 if(b<80)return b<12?'云上的河':b<28?'草叶初醒':b<46?'第一株小芽':b<65?'水滴相聚':'细流向前';
 if(t<34)return '曲麻莱牧野';
 if(t<55)return '神驹的蹄声';
 if(t<76)return '随风升云';
 if(t<96)return '玉珠峰';
 if(t<110)return '雪落山坡';
 if(t<128)return '与山同在';
 if(t<145)return '冬去春来';
 if(t<176)return '春叶初醒';
 return t<194?'一代又一代':'源流不息';
}
const sceneBook = $('scene-reading');
const sceneCue = createBookCue(sceneBook);
const characterCue = createBookCue($('meet-dot'));
const snowOverlays = ['caption','scene-hint','gesture','chapter','location','settings-toggle'].map($);
function suspendBookCues(){
 sceneCue.suspend();
 characterCue.suspend();
}
function ui(){
 const s=journey.state,b=toBaseTime(s.time),t=b-OPENING_DURATION,info=cultureText(['life','inheritance'].includes(passageAt(s.time)?.id)?visualTime:s.time);
 const closing=endingCoda(s.time,TIMELINE.END);
 const codaVisible=s.started&&closing.active;
 stage.dataset.coda=codaVisible?closing.phase:'story';
 stage.style.setProperty('--coda-quiet',String(codaVisible?closing.quiet:0));
 const ending=$('ending');ending.hidden=!codaVisible||closing.heading<=0;
 ending.style.setProperty('--heading-alpha',String(closing.heading));
 ending.style.setProperty('--poem-alpha',String(closing.poem));
 $('ending-heading').setAttribute('aria-hidden',String(closing.heading<=0));
 $('ending-message').setAttribute('aria-hidden',String(closing.poem<=0));
 $('ending-actions').hidden=!s.started||!s.ended;
 $('ending-actions').inert=!s.ended;
 const quietHoof=s.waiting==='hoof' && (s.hoofResponses>0 || s.hoofClock<HINT_AFTER);
 const finalDetail=s.waiting==='pasture' && s.lens.found.length===subjectCount;
 const k=[shortChapter(b,t,passageAt(s.time),s),s.started,s.paused,s.mode,s.waiting,rootBeat(s.nourishPlay.rootWatch),s.cloudPlay.phase,s.meadowPlay.phase,finalDetail,quietHoof,s.dragging,s.hoofSettling,s.ended,muted,info?.chapter,info?.place,b<12,b<28,b<44,b<64,b<80,t<30,t<44,t<76,t<96,t<106,t<128,t<145,t<176,t<192,t<210].join('|');
 if(k!==lastUI){lastUI=k;$('intro').hidden=s.started;$('toolbar').hidden=!s.started||s.ended;$('progress').hidden=!s.started||s.ended;$('chapter').hidden=!s.started||s.ended;$('pause-panel').hidden=!s.paused;$('gesture').hidden=!s.waiting||s.paused||finalDetail||quietHoof;$('pause').textContent=s.paused?'继续':'暂停';$('pause').setAttribute('aria-label',s.paused?'继续':'暂停');$('pause').disabled=s.ended;
  if(s.started){
   $('watch').textContent=s.mode==='auto'?(s.paused?'自动观看 · 已暂停':'正在自动观看'):'只看故事 · 从这里继续';
   $('watch').disabled=s.mode==='auto'||s.ended;
  }
  $('sound').textContent=muted?'声音 关':'声音 开';$('sound').setAttribute('aria-pressed',String(!muted));
  $('chapter').textContent=shortChapter(b,t,passageAt(s.time),s);
  $('location').hidden=passageAt(s.time)?.id!=='source';
  if(!$('location').hidden)$('location').textContent='青海·曲麻莱／约古宗列';
  const prompts={
   cloud:['托住风纹，陪小玛曲升云','看小玛曲自己升云','向上托风纹 · 松手可停 · ↑↓ 调整，Enter 自动演示'],
   meadow:['看看水、草、羊和毛线怎样相连','帮我演示这一段','拖动亮起的对象 · 方向键可移动 · Enter 放手或演示'],
   nourish:s.nourishPlay.rootWatch?['选一处土隙，看看水往哪里走','帮我选一处','点一处亮起的土隙 · ← 或 → 也能选择']:['牵着小玛曲，把水送到小芽旁','让小玛曲自己试试','拖动水滴 · 松手可停 · 方向键也能引水'],
   gather:['点一下同伴，邀它们一起走','帮我邀请同伴','点一下即可 · 也可按 Enter 观看回应'],
   pasture:['移动放大镜，在有细微动静的地方停一停','跟小玛曲往前看','方向键移动放大镜 · Enter 继续'],
   hoof:['让小玛曲用水声打个招呼','帮小玛曲回应一次','点击小玛曲或脚下水纹 · 空格也可以'],
   snow:s.time<TIMELINE.SNOW?['牵住小玛曲，轻轻向下带','陪它穿过云，落向山坡','向下拖动 · 中途松手可停 · ↓ 观看落雪']:['牵着小玛曲，放到下方雪坡','陪我看它落下','中途松手可停留 · 也可按 ↓ 观看落雪'],
  };
  if(s.waiting && !finalDetail){
   stage.dataset.waiting=s.waiting;$('gesture').dataset.kind=s.waiting;
   const [label,action,hint]=prompts[s.waiting];
   $('gesture-label').textContent=label;$('continue').textContent=action;$('keyboard-hint').textContent=hint;
  }else delete stage.dataset.waiting;
  stage.dataset.dragging=String(s.dragging);
 }
 stage.dataset.close=String(s.started&&t>=0&&t<11);
 stage.dataset.night=String(t>130&&t<139.5);
 stage.dataset.snowWish=String(t>=94 && t<102);
 stage.dataset.storyTime=s.time.toFixed(3);
 stage.dataset.baseTime=b.toFixed(3);stage.dataset.shot=rendered.culture?.shot||'original';
 stage.dataset.nourish=String(s.nourish);
 stage.dataset.gather=String(s.gather);
 stage.dataset.gatherCloseup=String(b>=50&&b<64);
 stage.dataset.leafAngle=s.springLeaf.angle.toFixed(3);
 stage.dataset.springCloseup=String(t>=151&&t<167);
 stage.dataset.hoofResponses=String(s.hoofResponses);
 stage.dataset.pathPoints=String(s.waterPath.length);
 stage.dataset.ending=String(s.ended); 
 stage.dataset.playing=String(s.started&&!s.ended);
 stage.dataset.contact=String(s.dragging||s.springLeaf.held);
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
  const names=rendered.culture?.lensNames||[];
  const reading='已发现 '+count+' / '+subjectCount+(names.length?' · '+names.join('、'):'');
  if(progress.textContent!==reading)progress.textContent=reading;
 }
 const entry=b<80?openingCaptions.find(([start,end])=>b>=start&&b<end):captions.find(([start,end])=>t>=start&&t<end);
 const text=s.started&&(!s.paused||stage.dataset.review)&&!s.ended?(s.waiting==='nourish'?'':s.waiting==='gather'?'草叶间的同伴，也看见了舒展的小芽。':s.waiting==='pasture'?'':s.waiting==='snow'?'':s.waiting==='hoof'?'':!s.waiting&&info?.caption!=null?info.caption:!s.waiting&&entry?entry[2]:''):'';
 const waitingForEcho = t>=50 && t<57.4 && rendered.horse && rendered.horse.score.clock < rendered.horse.score.lastEcho;
 const phase=rendered.horse?hoofConversation(rendered.horse.score):null;
 const dialogue={invite:'神驹停下，等着回音。',playing:'',listening:'神驹听见了。',answer:''};
 const snowFlight=!s.waiting&&s.snowHand&&t>96&&t<106;
 const caption = rendered.meadow?.handoff&&!s.paused?rendered.meadow.caption:snowFlight&&!s.paused?'':s.waiting==='hoof'&&!s.paused ? dialogue[phase]||'' : (b>=28&&b<46) || waitingForEcho || rendered.culture?.closing || (s.mode==='auto' && count!=null) ? '' : text;
 stage.dataset.hoofPhase=s.waiting==='hoof'?phase:'';
 const beforeLens=s.started&&!s.paused&&s.mode==='interactive'&&!s.waiting&&b>=94&&b<98;
 const springCue=rendered.finale?.leafTarget && s.mode==='interactive'&&!s.paused&&!s.springLeaf.held&&s.springLeaf.angle<.06;
 const watchingSky=s.started&&!s.paused&&s.mode==='auto'&&t>=57.9&&t<59.95;
 const visibleCaption=watchingSky?'刚才还透亮的天空，怎么多了一小片云？':springCue?'拉下叶片再松手，或在画面上按 ↓。也可以等风来。':codaVisible&&closing.heading>0?'':beforeLens?'露珠、吃草的羊和捻线的手，都藏在放大镜下。':caption;
 if($('caption').textContent!==visibleCaption)$('caption').textContent=visibleCaption;
 $('progress').firstElementChild.style.width=`${s.time/TIMELINE.END*100}%`;
 $('meadow-skip').hidden=s.waiting!=='meadow'||s.paused;
 // This shared button belongs to the current gate. Never inherit cloud's exit state.
 $('continue').hidden=!s.waiting||s.paused||s.ended;
 const inCloud=s.waiting==='cloud';stage.dataset.cloudScene=String(inCloud);
 const cloudNote=$('cloud-note');cloudNote.hidden=!inCloud||s.paused||s.cloudPlay.height<.04;
 $('cloud-actions').hidden=!inCloud||s.paused;
 if(inCloud){
  const c=s.cloudPlay,entering=!c.fromWisp&&c.age<CLOUD_ENTRY,beat=entering?'enter':cloudBeat(c);
  const words={enter:['小玛曲，正在靠近','等它在云前停稳，我们再一起往高处去。'],start:['我们一起，往高处去',c.fromWisp?'沿着小玛曲身旁的风纹向上托。这里的空气，带着看不见的水汽。':'牵住小玛曲向上走。这里的空气，带着看不见的水汽。'],cooling:['空气上升，渐渐冷却','冷却到合适条件，空气中的水汽开始凝结成微小水滴。'],formed:['细小云滴，在身边出现','继续向上，陪小玛曲进入正在形成的云。'],ready:['云出现了','松开手，和小玛曲一起随云前行。'],released:['许多小水滴，让云被看见','神驹已经在前方等候，我们随云继续走。'],out:['随云，继续前行','小玛曲仍记得，曾经滋养过的草场。']};
  if(cloudNote.dataset.beat!==beat){cloudNote.dataset.beat=beat;$('cloud-title').textContent=words[beat][0];$('cloud-detail').textContent=words[beat][1];}
  $('cloud-next').textContent=cloudReady(c)?'随云前行 →':'略过操作，继续故事 →';
  $('cloud-actions').dataset.complete=String(cloudReady(c));
  $('cloud-complete').hidden=true;
  $('cloud-actions').hidden=s.paused||entering||c.phase==='out'||c.released||c.assisted;
  $('cloud-retry').hidden=!cloudInputReady(c)||c.height<=0;
  $('cloud-next').disabled=c.phase!=='explore';$('cloud-retry').disabled=c.phase!=='explore';
  $('gesture').hidden=s.paused||!cloudInputReady(c);
  $('continue').hidden=s.paused||!cloudInputReady(c);
  $('keyboard-hint').textContent=cloudReady(c)?'松开手随云前行 · 键盘 Enter 也可继续':'向上托风纹 · 松手可停 · ↑↓ 调整，Enter 自动演示';

 }
 const inMeadow=s.waiting==='meadow';stage.dataset.meadowScene=String(inMeadow);
 const meadowNote=$('meadow-note');meadowNote.hidden=!inMeadow||s.paused;
 if(!meadowNote.hidden){
  const m=s.meadowPlay;
  const copy=meadowCopy(m);
  $('meadow-title').textContent=copy.title;$('meadow-detail').textContent=m.hint||copy.detail;
  $('meadow-footnote').textContent=copy.footnote;
  meadowNote.hidden=!copy.title&&!m.hint&&!copy.detail;
  meadowNote.dataset.phase=m.phase;

 }
 // The scene carries the proof after one short cue; no repeated explanation.
 const inWater=s.started&&!s.ended&&b>=28&&b<46;
 stage.dataset.waterScene=String(inWater);
 const note=$('nourish-note');note.hidden=!inWater||s.paused;
 if(!note.hidden){
  const p=s.nourishPlay;
  const root=p.rootWatch||rootView(b,s)?.root;
  const step=rootBeat(root);
  const line=step==='arrive'?'水到地面了。土粒之间留着细小的空隙。'
   :step==='choose'?''
   :step==='take'?'细根吸收了土里的水。'
   :step==='seep'?'小玛曲钻进土缝。水顺着土粒间的空隙往下渗。'
   :step==='leaf'?''
   :b<=32&&s.waiting!=='nourish'?'土干了，叶子也垂下了。'
   :s.waiting==='nourish'?(p.blocked?'石头挡住了这条路。':p.ready?'水到芽旁了，松开手。':'')
   :'';
  if(note.dataset.beat!==line){note.dataset.beat=line;$('nourish-title').textContent=line;$('nourish-detail').textContent='';}
  note.hidden=!line;

 }
 if(s.waiting==='nourish' && s.nourishPlay.rootWatch){
  $('gesture').hidden=s.paused || rootBeat(s.nourishPlay.rootWatch)!=='choose';
 }
 if(s.mode==='auto'&&s.waiting){
  for(const id of ['gesture','continue','meadow-skip','cloud-actions'])$(id).hidden=true;
 }
 const passage=passageAt(s.time);
 const feltBook=passage?.id==='life' && passage.elapsed>=13.45 && passage.elapsed<26;
 const topic=readingScene(b,passageAt(visualTime),s);
 const show=s.started&&!s.paused&&!s.ended&&!settings.open&&!science.isOpen&&!encounters.open;
 const encounter=s.started&&!s.ended?encounterAt(b,visualTime,rendered,project):null;
 science.update(s,encounter?.id==='leopard'?'leopard':topic);
 encounters.update(show?encounter:null,view);
 const targets=interactionTargets(rendered,s.waiting,project);
 if(encounter)targets.push({...encounter,rx:50,ry:50});
 placeReadingMark(sceneBook,show?topic:null,view,targets,snowOverlays,feltBook);
 sceneCue.update(s.started&&!s.ended?topic:null,show&&!sceneBook.hidden);
 characterCue.update(encounter?.id??null,show&&!$('meet-dot').hidden);
}
function start(mode,at=0){if(!ready)return;feltShot.reset();sceneCue.reset();characterCue.reset();opening.reset();encounters.reset();$('intro-extras').open=false;audio.unlock();audio.setPaused(false);audio.setMuted(muted);journey.start(mode);if(at)journey.seek(at);ambient=at;visualTime=at;pointer=null;hoverPoint=null;attention=0;last=performance.now();delete stage.dataset.review;canvas.focus({preventScroll:true});}
function pause(){opening.leafInput('cancel',null,journey.state);last=performance.now();delete stage.dataset.review;journey.togglePause();audio.setPaused(journey.state.paused||!!journey.readingGate);pointer=null;ui();}
$('culture-start').addEventListener('click',()=>start('interactive',toStoryTime(88)));
$('mountain-start').addEventListener('click',()=>start('interactive',toStoryTime(149)));
const settings=$('settings-dialog'), settingsToggle=$('settings-toggle');
const encounters=createEncounters({openTopic:science.open,freeze(){suspendBookCues();last=performance.now();audio.setPaused(true);},resume(){last=performance.now();audio.setPaused(journey.state.paused||!!journey.readingGate);}});
function closeSettings(){
 if(!settings.open)return;
 settings.close();settingsToggle.setAttribute('aria-expanded','false');
 last=performance.now();audio.setPaused(journey.state.paused||!!journey.readingGate);
}
settingsToggle.onclick=()=>{
 suspendBookCues();settings.showModal();settingsToggle.setAttribute('aria-expanded','true');
 audio.setPaused(true);$('settings-close').focus();
};
$('settings-close').onclick=closeSettings;
settings.addEventListener('cancel',e=>{e.preventDefault();closeSettings();});
settings.addEventListener('click',e=>{
 if(e.target===settings && !e.target.closest('button')){
  const b=settings.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeSettings();
 }
},true);
// Restore the running/paused scene before the selected control handles its action.
settings.addEventListener('click',e=>{
 if(e.target.closest('button:not(#sound):not(#settings-close)'))closeSettings();
},true);
const entryTime = leopardPreview ? toStoryTime(62.5) : snowDragPreview ? SNOW_CLOUD_GATE-.6 : racePreview ? PASSAGES.find(p=>p.id==='life').start+26 : sourcePreview?12:leafPreview?toStoryTime(previewScene==='dewawake'?16:22.4):knotPreview?TIMELINE.MEADOW:ascentPreview?toStoryTime(133.5):patrolPreview ? PASSAGES.find(p=>p.id==='inheritance').start+6 : endingPreview ? TIMELINE.END-14 : montagePreview ? toStoryTime(OPENING_DURATION+194) : lifePreview ? 124 : plantSeasonPreview ? toStoryTime(OPENING_DURATION+174) : seasonPreview ? toStoryTime(OPENING_DURATION+126) : gatherPreview ? TIMELINE.GATHER-3 : springPreview ? toStoryTime(228) : cloudPassPreview ? toStoryTime(OPENING_DURATION+66.5) : cloudPreview ? TIMELINE.CLOUD-5 : meadowPreview ? TIMELINE.MEADOW : nourishPreview ? toStoryTime(28) : snowPreview ? toStoryTime(OPENING_DURATION+76) : replyPreview ? TIMELINE.HOOF-9.4 : lensPreview ? toStoryTime(92.5) : hoofPreview ? HOOF_PREVIEW_START : 0;
function startKnot(){
 start('interactive',TIMELINE.MEADOW);
 prepareKnotPreview(journey.state.meadowPlay);
}
$('start').addEventListener('click',()=>{if(entryTime)knotPreview?startKnot():start('interactive',entryTime);});
$('discovery-intro').addEventListener('cancel',e=>e.preventDefault());
$('discovery-intro-continue').addEventListener('click',()=>{$('discovery-intro').close();start('interactive',0);});
$('leaf-start').onclick=()=>start('interactive',toStoryTime(22.4));
$('knot-start').onclick=startKnot;
$('cloud-start').onclick=()=>start('interactive',toStoryTime(133.5));
$('watch').addEventListener('click',()=>{
 const s=journey.state;
 if(!s.started){start('auto',entryTime);return;}
 if(s.ended||s.mode==='auto'||science.isOpen||encounters.open)return;
 opening.leafInput('cancel',null,s);
 const id=pointer?.id;
 pointer=null;
 if(id!=null&&canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
 journey.setMode('auto');
 ui();
 (s.paused?$('resume'):canvas).focus({preventScroll:true});
});
$('pasture-start').addEventListener('click',()=>start('interactive',toStoryTime(28)));
$('snow-start').addEventListener('click',()=>start('interactive',HOOF_PREVIEW_START));
$('finale-start').addEventListener('click',()=>start('interactive',toStoryTime(228)));
$('pause').addEventListener('click',pause);$('resume').addEventListener('click',()=>{audio.unlock();pause();if(!feltShot.ownsPausedFocus)canvas.focus({preventScroll:true});});
$('restart').addEventListener('click',()=>knotPreview&&journey.state.mode==='interactive'?startKnot():start(journey.state.mode,entryTime));
$('again').addEventListener('click',()=>start(journey.state.mode));
$('continue').addEventListener('click',()=>journey.state.waiting==='cloud'?journey.helpCloud():journey.state.waiting==='nourish'?journey.helpNourish():journey.state.waiting==='meadow'?journey.helpMeadow():journey.continue());
$('cloud-next').addEventListener('click',()=>journey.continue());
$('cloud-retry').addEventListener('click',()=>journey.retryCloud());
$('meadow-skip').addEventListener('click',()=>journey.continue());
$('sound').addEventListener('click',()=>{audio.unlock();muted=!muted;audio.setMuted(muted);ui();});
function scenePoint(e){const dpr=canvas.width/innerWidth;return {x:(e.clientX*dpr-view.x)/view.scale,y:(e.clientY*dpr-view.y)/view.scale};}
function snowPointer(q) {
 if(rendered.formation)return [q.x,q.y];
 return OM.unproject(OM.view(rendered.camera,{W,H}),q.x,q.y);
}
function tapCloud(position=0) {
 // Take a fresh time sample at input, even when a canvas frame is expensive.
 const now=performance.now();
 if(!journey.canTapHoof())return;
 const elapsed=Math.max(0,(now-last)/1000);
 tickWithFelt(journey.state.waiting==='hoof'?elapsed:Math.min(.05,elapsed));
 last=now;
 journey.respondHoof(position);
}
canvas.addEventListener('pointerdown',e=>{
 if(journey.readingGate)return;
 if(e.button!==0||pointer!==null)return;
 canvas.focus({preventScroll:true});
 const kind=journey.state.waiting,q=scenePoint(e);let accepted=false;
 hoverPoint=q;
 if(!kind && !journey.state.paused && journey.state.mode==='interactive'){
  const leaf=rendered.finale?.leafTarget;
  const hand=leaf&&insideTarget(q,leaf)&&journey.beginLeaf(q.y)?'spring-leaf':opening.leafInput('down',q,journey.state)?'opening-leaf':null;
  if(hand){pointer={id:e.pointerId,kind:hand};canvas.setPointerCapture(e.pointerId);e.preventDefault();return;}
 }
 if(journey.canTapHoof()){
  const [cloud]=interactionTargets(rendered,'hoof',project);
  if(insideTarget(q,cloud))tapCloud(cloudTapPosition(q,cloud));
  else attention=1;
  return;
 }
 if(kind==='pasture'){journey.aimLens(q.x,q.y);return;}
 if(kind&&!interactionTargets(rendered,kind,project).some(p=>insideTarget(q,p))){attention=1;return;}
 if(kind==='cloud'){const w=rendered.cloud?.windTarget;accepted=journey.beginCloud(q.y,w?{x:w.x+65,y:w.y+21}:null,q.x);}
 else if(kind==='meadow'){accepted=journey.beginMeadow(q.x,q.y);}
 else if(kind==='nourish'){
  if(journey.state.nourishPlay.rootWatch){
   const pore=opening.targets.find(target=>insideTarget(q,target));
   if(pore&&journey.choosePore(pore.index))e.preventDefault();
   return;
  }
  if(!opening.hitTest(kind,q.x,q.y))return;
  const p=opening.screenToWorld(q.x,q.y);if(p)accepted=journey.beginNourish(p.x,p.y);

 }else if(kind==='snow'){
  const p=rendered.spirit;
  accepted=journey.beginDrag(...snowPointer(q),rendered.formation?{x:0,y:0}:{x:p.x-SNOW_REST.x,y:p.y-p.h*.5-SNOW_REST.y});
 }else{
  if(kind==='gather'&&!opening.hitTest(kind,q.x,q.y))return;
  const selected=kind==='gather'?interactionTargets(rendered,kind,project).find(p=>insideTarget(q,p)):null;
  accepted=journey.beginDrag(e.clientX,e.clientY,selected?{index:selected.index}:null);
 }
 if(accepted){pointer={id:e.pointerId,kind};canvas.setPointerCapture(e.pointerId);e.preventDefault();}
});
canvas.addEventListener('pointermove',e=>{
 hoverPoint=scenePoint(e);
 if(journey.state.waiting==='pasture'){journey.aimLens(hoverPoint.x,hoverPoint.y);return;}
 if(e.pointerId!==pointer?.id)return;
 if(pointer.kind==='spring-leaf')journey.moveLeaf(hoverPoint.y);
 else if(pointer.kind==='opening-leaf')opening.leafInput('move',hoverPoint,journey.state);
 else if(pointer.kind==='cloud'){journey.moveCloud(hoverPoint.y,hoverPoint.x);}
 else if(pointer.kind==='meadow'){journey.moveMeadow(hoverPoint.x,hoverPoint.y);}
 else if(pointer.kind==='nourish'){
  const samples=e.getCoalescedEvents?.()||[];
  for(const sample of samples.length?samples:[e]){
   const q=scenePoint(sample),p=opening.screenToWorld(q.x,q.y);
   if(p)journey.moveNourish(p.x,p.y);
  }
 }else if(pointer.kind==='snow')journey.moveDrag(...snowPointer(hoverPoint));
 else journey.moveDrag(e.clientX,e.clientY);
});
canvas.addEventListener('pointerleave',()=>{if(pointer===null){hoverPoint=null;journey.leaveLens();}});
canvas.addEventListener('pointerup',e=>{
 if(e.pointerId!==pointer?.id)return;
 const kind=pointer.kind;
 if(kind==='spring-leaf'){journey.moveLeaf(scenePoint(e).y);journey.releaseLeaf();}
 else if(kind==='opening-leaf')opening.leafInput('up',scenePoint(e),journey.state);
 else if(kind==='cloud'){const q=scenePoint(e);journey.moveCloud(q.y,q.x);journey.endCloud();}
 else if(kind==='meadow'){const q=scenePoint(e);journey.moveMeadow(q.x,q.y);journey.endMeadow();}
 else if(kind==='nourish'){
  const q=scenePoint(e),p=opening.screenToWorld(q.x,q.y);if(p)journey.moveNourish(p.x,p.y);journey.endNourish();
 }
 else if(kind==='snow'){journey.moveDrag(...snowPointer(scenePoint(e)));journey.endDrag();}
 else{journey.moveDrag(e.clientX,e.clientY);journey.endDrag();}
 pointer=null;if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
});
canvas.addEventListener('pointercancel',()=>{opening?.leafInput('cancel',null,journey.state);journey.cancelDrag();pointer=null;});
canvas.addEventListener('lostpointercapture',()=>{if(pointer!==null){opening?.leafInput('cancel',null,journey.state);journey.cancelDrag();pointer=null;}});
document.addEventListener('keydown',e=>{
 const s=journey.state;if(encounters.open||science.isOpen||settings.open||!s.started)return;
 if(journey.readingGate){
  if(!e.target.closest('button,a,summary')&&e.key!=='Tab')e.preventDefault();
  return;
 }
 const control=['BUTTON','A','INPUT','SELECT','TEXTAREA'].includes(e.target.tagName);
 if(e.key==='Escape'){if(s.dragging){opening?.leafInput('cancel',null,journey.state);journey.cancelDrag();pointer=null;}else if(!s.ended)pause();e.preventDefault();return;}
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
 if(!s.paused&&!s.waiting&&!control){
  if(s.mode==='interactive'&&rendered.finale?.leafTarget&&e.key==='ArrowDown'){
   if(journey.beginLeaf(0)){journey.moveLeaf(110);journey.releaseLeaf();e.preventDefault();}
  }else if(['ArrowLeft','ArrowRight'].includes(e.key)&&opening.leafInput(e.key==='ArrowLeft'?'left':'right',null,s))e.preventDefault();
 }
 if(s.mode==='auto'||s.paused||!s.waiting||control)return;
 if(s.waiting==='cloud'&&!cloudInputReady(s.cloudPlay)){
  if(['Enter','ArrowUp','ArrowDown'].includes(e.key))e.preventDefault();
  return;
 }
 if(e.key==='Enter'){
  e.preventDefault();if(e.repeat)return;
  if(s.waiting==='cloud'){if(s.cloudPlay.holding||cloudReady(s.cloudPlay))journey.endCloud();else journey.helpCloud();}else if(s.waiting==='nourish')journey.helpNourish();else if(s.waiting==='meadow'){if(s.meadowPlay.holding)journey.endMeadow();else if(s.meadowPlay.work==='pack'&&!s.meadowPlay.assisted){const target=meadowTarget(s.meadowPlay);if(target&&journey.beginMeadow(target.x,target.y))journey.endMeadow();}else journey.helpMeadow();}else journey.continue();
 }
 if(s.waiting==='nourish'){
  const d={ArrowLeft:[-24,0],ArrowRight:[24,0],ArrowUp:[0,-24],ArrowDown:[0,24]}[e.key];
  if(d){journey.nudgeNourish(...d);e.preventDefault();}
 }
 if(s.waiting==='cloud'&&(e.key==='ArrowUp'||e.key==='ArrowDown')){journey.nudgeCloud(e.key==='ArrowUp'?-24:24);e.preventDefault();}
 if(s.waiting==='meadow'){const d={ArrowLeft:[-22,0],ArrowRight:[22,0],ArrowUp:[0,-22],ArrowDown:[0,22]}[e.key];if(d){journey.nudgeMeadow(...d);e.preventDefault();}}
 if(s.waiting==='pasture'){
  const delta={ArrowLeft:[-36,0],ArrowRight:[36,0],ArrowUp:[0,-36],ArrowDown:[0,36]}[e.key];
  if(delta){journey.aimLens(s.lens.x+delta[0],s.lens.y+delta[1]);e.preventDefault();}
 }
 if(s.waiting==='snow'&&e.key==='ArrowDown'){journey.continue();e.preventDefault();}
});
window.addEventListener('blur',()=>{opening?.leafInput('cancel',null,journey.state);journey.cancelDrag();pointer=null;});
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspendBookCues();if(document.hidden&&!encounters.open&&journey.state.started&&!journey.state.paused&&!journey.state.ended){pause();hiddenPause=true;}else if(!document.hidden){last=performance.now();if(hiddenPause)hiddenPause=false;}});
addEventListener('pagehide',e=>{if(e.persisted){if(journey.state.started&&!journey.state.paused&&!journey.state.ended)pause();audio.setPaused(true);}else audio.dispose();});
addEventListener('pageshow',e=>{if(e.persisted)last=performance.now();});
const feltShot=createFeltShot(stage);
function tickWithFelt(delta){
 const state=journey.state;
 const shot=passageAt(state.time);
 const active=state.started && shot?.id==='life' && shot.elapsed>=13.45 && shot.elapsed<23;
 if(!active){feltShot.reset();journey.tick(delta);return;}
 const held=feltShot.update(state.mode,shot.elapsed-15,state.paused || science.isOpen || !!journey.readingGate,delta);
 if(shot.elapsed<15.75){journey.tick(delta);return;}
 if(!held && !state.paused && !journey.readingGate){
  // Leave a short confirmation beat before the three-second story caption.
  if(state.mode==='interactive' && shot.elapsed<22.5)state.time=shot.start+22.5;
  journey.tick(delta);
 }
}
function frame(now){
 const elapsed=last?Math.max(0,(now-last)/1000):0;
 const dt=Math.min(elapsed,.05);
 last=Math.max(now,last);
 if(!document.hidden&&!settings.open&&!encounters.open){
  if(ready&&!journey.state.started)homeTime+=Math.min(elapsed,.1);
  // Wall-clock spacing matters to a played rhythm. Slow paint frames elsewhere
  // keep their original cinematic time cap.
  const step = window.__narrationPreview?.storyStep?.(dt,journey.state) ?? dt;
  tickWithFelt(journey.state.waiting==='hoof'?elapsed:step);
  const s=journey.state;
  if(s.waiting==='snow'&&s.time<TIMELINE.SNOW)visualTime=s.time;
  if(!s.paused&&!journey.readingGate){
   if(!s.ended)ambient+=dt;
   attention=Math.max(0,attention-dt/1.5);
   // Contact, captions and the landing cue share one frame in the snow shot.
   visualTime=s.meadowPlay.finished&&s.time<125 ? s.time : s.time>=TIMELINE.SNOW && s.time<=TIMELINE.LAND+.1 ? s.time : mix(visualTime,s.time,1-Math.exp(-dt*12));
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
window.__science=science;
window.__ready=load();requestAnimationFrame(frame);
