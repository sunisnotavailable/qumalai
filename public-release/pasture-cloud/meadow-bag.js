// The source painting already contains a woven bag. Yarn is put away in it;
// this does not turn a short length of yarn into a woven bag.
export const SKEIN={x:488,y:782};
export const CROSS={x:808,y:305};
export const LOOP={x:877,y:365};
export const LOOSE_END={x:1035,y:435};
export const THREAD_EXIT={x:915,y:350};
export const PULL={x:163,y:15};
const mix=(a,b,u)=>a+(b-a)*u;
const smooth=(a,b,n)=>{const u=Math.max(0,Math.min(1,(n-a)/(b-a)));return u*u*(3-2*u);};
// Three contours traced on the original painting: back rim, front lip and hem.
// Raising the front lip closes the visible opening. Both seams outside it are pinned.
const folds=[
 [594,169,194,242],[622,145,188,253],[655,119,175,263],[682,111,173,271],
 [709,110,188,280],[736,115,193,286],[762,124,185,289],[786,135,181,291],
 [811,126,188,292],[840,114,201,293],[875,111,205,291],[907,110,214,281],
 [923,118,207,267],[941,127,183,264],[961,131,171,259],[980,141,165,250]
];
function surface(width,height,read=false){
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 return canvas.getContext('2d',{willReadFrequently:read});
}
function makeBagPlate(image){
 const background=surface(1600,900,true);background.drawImage(image,0,0,1600,900);
 const left=folds[0][0],top=98,width=folds.at(-1)[0]-left+1;
 const original=background.getImageData(left,top,width,201);
 const collar={left,top,original,result:new ImageData(new Uint8ClampedArray(original.data),width),columns:[]};
 for(let i=1;i<folds.length;i++){
  const a=folds[i-1],b=folds[i];
  for(let x=a[0];x<b[0];x++){
   const t=(x-a[0])/(b[0]-a[0]);
   collar.columns.push({back:mix(a[1],b[1],t)-top,lip:mix(a[2],b[2],t)-top,hem:mix(a[3],b[3],t)-top,
    pull:smooth(594,660,x)*(1-smooth(920,980,x))});
  }
 }
 return {background,collar,cinch:0};
}
function tighten(paint,amount){
 const {collar,background:g}=paint,{original,result}=collar;
 const stride=original.width*4,src=original.data,dst=result.data;
 for(let c=0;c<collar.columns.length;c++){
  const {back,lip,hem,pull}=collar.columns[c];
  const raised=mix(lip,back,amount*pull*.82);
  for(let y=Math.ceil(back);y<hem;y++){
   const sourceY=y<raised?mix(back,lip,(y-back)/(raised-back)):mix(lip,hem,(y-raised)/(hem-raised));
   const low=Math.floor(sourceY),i=y*stride+c*4,j=low*stride+c*4;
   for(let k=0;k<3;k++)dst[i+k]=mix(src[j+k],src[j+stride+k],sourceY-low);
  }
 }
 g.putImageData(result,collar.left,collar.top);
 paint.cinch=amount;
}
function skein(ctx,x,y,scale,angle){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);
 ctx.fillStyle='#d4c4a4';ctx.beginPath();ctx.ellipse(0,0,47,30,-.28,0,Math.PI*2);ctx.fill();
 const colours=['#bdae90','#f5ead4','#d8c7a7','#ead9b9'];
 ctx.lineCap='round';
 for(let i=0;i<20;i++){
  const f=i/19;ctx.strokeStyle=colours[i%4];ctx.lineWidth=2.8+(i%3)*.25;
  ctx.beginPath();ctx.ellipse((f-.5)*47,(-f+.5)*9,15+6*Math.sin(f*3.14),26,-.42+.25*f,0,Math.PI*2);ctx.stroke();
 }
 ctx.beginPath();ctx.moveTo(32,10);ctx.bezierCurveTo(55,14,52,34,78,23);ctx.lineWidth=3;ctx.strokeStyle='#e6d7b9';ctx.stroke();ctx.restore();
}
// Mask the two original painted arms once, including their cuffs. The two
// finger holes remain transparent, so the rope can go between finger and thumb.
const handPaths={
 fixed:[
  'M1015 286 Q1023 267 1026 246 Q1027 207 1049 184 L1086 139 Q1094 129 1114 124 Q1205 104 1258 65 Q1262 29 1304 -4 L1680 -4 L1680 44 Q1591 91 1544 144 Q1493 201 1404 227 Q1365 247 1334 224 Q1295 204 1280 159 L1267 144 Q1232 158 1204 193 Q1175 225 1130 249 Q1143 267 1132 280 Q1127 292 1110 287 Q1116 306 1102 309 Q1094 312 1080 299 Q1077 313 1067 307 L1054 289 L1064 274 L1059 262 L1043 269 L1030 281 Z',
  'M1090 245 Q1101 235 1132 218 L1140 202 Q1110 200 1100 219 Z'],
 moving:[
  'M1018 461 Q1022 454 1031 455 L1050 464 L1063 472 L1053 451 Q1049 443 1054 432 Q1057 423 1073 421 L1111 405 Q1141 390 1170 381 Q1206 371 1250 373 Q1309 368 1371 314 Q1374 293 1394 275 Q1442 230 1474 196 Q1514 139 1563 114 L1680 42 L1680 408 Q1636 438 1580 479 Q1536 516 1499 511 Q1461 508 1439 476 Q1413 434 1403 415 Q1340 442 1290 481 Q1237 521 1200 539 Q1186 549 1171 540 Q1154 549 1130 542 Q1107 548 1084 530 Q1060 524 1052 510 Q1030 504 1029 493 Q1012 481 1018 461 Z',
  'M1087 450 L1122 438 Q1146 420 1155 425 Q1143 443 1129 453 Q1111 466 1096 470 Z']
};
const handSprites=new WeakMap();
function hands(image){
 if(handSprites.has(image))return handSprites.get(image);
 const items={};
 for(const [id,contours] of Object.entries(handPaths)){
  const g=surface(660,558,true),clip=new Path2D(contours.join(' '));
  g.translate(-1013,0);g.clip(clip,'evenodd');g.drawImage(image,0,0,1672,941);
  // Restore the painted edge of the fingers against the fibres of the old rope.
  const pixels=g.getImageData(0,0,660,558),d=pixels.data;
  for(let y=0;y<558;y++)for(let x=0;x<660;x++){
   const i=(y*660+x)*4;if(!d[i+3])continue;
   const sourceX=x+1013;
   if(d[i+2]>d[i]+1){d[i+3]=0;continue;}
   if(sourceX<(id==='fixed'?1240:1370)&&y>(id==='fixed'?190:372)){
    const warmth=(d[i]-d[i+1])/Math.max(d[i],1);
    d[i+3]*=smooth(.12,.177,warmth);
   }
  }
  g.putImageData(pixels,0,0);items[id]=g.canvas;
 }
 handSprites.set(image,items);return items;
}
function hand(ctx,sprite,at,id,angle=0){
 const fixed=id==='fixed';
 ctx.save();ctx.translate(at.x,at.y);ctx.rotate(angle);
 ctx.scale(fixed?-1.35:1.4,fixed?1.35:1.4);
 ctx.drawImage(sprite,1013-(fixed?1064:1050),-(fixed?276:450));ctx.restore();
}
// Take a short run of real braided wool from the original painting. Straighten
// its shallow curve, then lay that same painted fibre around each new bend.
const cordTextures=new WeakMap();
function textures(image){
 if(cordTextures.has(image))return cordTextures.get(image);
 const result=[];
 for(let tint=0;tint<=1;tint++){
  const g=surface(96,25);
  for(let x=0;x<96;x++){
   const u=x/95,y=320+10*u+3*Math.sin(Math.PI*u);
   g.drawImage(image,762+x,y-12,1,25,x,0,1,25);
  }
  if(tint){g.fillStyle='rgba(155,99,50,.26)';g.fillRect(0,0,96,25);}
  const edge=g.createLinearGradient(0,0,0,25);
  edge.addColorStop(0,'transparent');edge.addColorStop(.12,'#fff');
  edge.addColorStop(.88,'#fff');edge.addColorStop(1,'transparent');
  g.globalCompositeOperation='destination-in';g.fillStyle=edge;g.fillRect(0,0,96,25);
  result.push(g.canvas);
 }
 cordTextures.set(image,result);return result;
}
function cord(ctx,curves,width,paint){
 const path=new Path2D();path.moveTo(curves[0][0],curves[0][1]);
 for(const segment of curves.slice(1))path.bezierCurveTo(...segment);
 ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#aa9273';ctx.lineWidth=width;ctx.stroke(path);
 let [x,y]=curves[0],last={x,y},travel=0;
 for(const [x1,y1,x2,y2,x3,y3] of curves.slice(1)){
  const steps=Math.max(4,Math.ceil((Math.hypot(x1-x,y1-y)+Math.hypot(x2-x1,y2-y1)+Math.hypot(x3-x2,y3-y2))/6));
  for(let i=1;i<=steps;i++){
   const t=i/steps,u=1-t,nx=u**3*x+3*u*u*t*x1+3*u*t*t*x2+t**3*x3,ny=u**3*y+3*u*u*t*y1+3*u*t*t*y2+t**3*y3;
   const dx=nx-last.x,dy=ny-last.y,length=Math.hypot(dx,dy);
   if(length>.01){
    // Alternate the sampled interval to avoid a visible seam at the tile end.
    const pixel=travel*25/width%160,offset=pixel<80?pixel:160-pixel;
    ctx.save();ctx.translate(last.x,last.y);ctx.rotate(Math.atan2(dy,dx));
    ctx.drawImage(paint,offset,0,Math.min(16,(length+.9)*25/width),25,-.45,-width/2,length+.9,width);
    ctx.restore();travel+=length;
   }
   last={x:nx,y:ny};
  }
  x=x3;y=y3;
 }
}
function knot(ctx,images,p){
 const tie=['thread','through','cinch'].includes(p.work)||p.phase==='finish';
 const fixedProgress=p.work==='fix'?smooth(0,1.3,p.clock):Number(tie);
 const left={x:CROSS.x-145*p.cinch,y:CROSS.y-8*p.cinch};
 const u=p.work==='through'?smooth(0,1,p.clock):0;
 let tip=LOOSE_END;
 if(p.work==='thread')tip=p.thread;
 if(p.work==='through'){
  // The end dips into the opening before the hand takes it out on the other side.
  const dip=smooth(0,.45,u),emerge=smooth(.45,1,u);
  tip={x:mix(mix(p.thread.x,LOOP.x,dip),THREAD_EXIT.x,emerge),
   y:mix(mix(p.thread.y,LOOP.y,dip),THREAD_EXIT.y,emerge)};
 }
 if(p.work==='cinch'||p.phase==='finish')tip={x:THREAD_EXIT.x+PULL.x*p.cinch,y:THREAD_EXIT.y+PULL.y*p.cinch};
 const turned=p.work==='through'?u:Number(p.work==='cinch'||p.phase==='finish');
 const endDirection=mix(-1,1,turned);
 const grip={x:tip.x-endDirection*22,y:tip.y+mix(13,0,turned)};
 const l=hands(images.bagClose),[raw,dyed]=textures(images.bagClose),width=15;
 // Show the two loose ends first. As the left thumb arrives it gathers one
 // end into a real loop, with a fixed crossing held under the fingertips.
 const spread=fixedProgress*(1-p.cinch);
 const far={x:mix(838,961,spread),y:mix(349,438,spread)};
 const fixedEnd={x:mix(748,left.x-22,fixedProgress),y:mix(458,left.y+12,fixedProgress)};
 cord(ctx,[[614,266],[624,289,734,321,CROSS.x,CROSS.y],
  [CROSS.x+43,CROSS.y-31,far.x+14,far.y-59,far.x-19,far.y-22],
  [far.x-57,far.y+20,mix(800,CROSS.x+31,fixedProgress),mix(409,CROSS.y+28,fixedProgress),mix(773,CROSS.x-1,fixedProgress),mix(435,CROSS.y+4,fixedProgress)],
  [mix(761,CROSS.x-24,fixedProgress),mix(444,CROSS.y-4,fixedProgress),fixedEnd.x+11,fixedEnd.y-11,fixedEnd.x,fixedEnd.y]],width,raw);
 // The working end goes into the loop from below; the near lip is painted
 // again on top for the instant when the end passes behind it.
 cord(ctx,[[969,260],[959,281,943,293,917,301],[876,308,851,307,825,309],
  [mix(763,826,p.cinch),mix(475,323,p.cinch),grip.x-endDirection*(52+22*p.cinch),grip.y+85-82*p.cinch,grip.x,grip.y],
  [grip.x+endDirection*8,grip.y+(tip.y-grip.y)*.32,tip.x-endDirection*5,tip.y+1,tip.x,tip.y]],width-1,dyed);
 ctx.lineCap='round';
 for(let i=0;i<5;i++){
  const offset=i-2;
  ctx.beginPath();ctx.moveTo(tip.x-endDirection*2,tip.y+offset*1.5);
  ctx.quadraticCurveTo(tip.x+endDirection*5,tip.y+offset*1.9,tip.x+endDirection*(8+3*Math.cos(i)),tip.y-3+offset*2.4);
  ctx.strokeStyle=i%2?'#c9ab86':'#e4ceb0';ctx.lineWidth=2;ctx.stroke();
 }
 if(p.work==='through'||p.work==='cinch'||p.phase==='finish'){
  const z=p.cinch;
  cord(ctx,[[mix(915,835,z),mix(431,337,z)],[mix(882,825,z),mix(437,337,z),mix(829,811,z),mix(343,322,z),807,309]],width,raw);
 }
 const fixedAt={x:mix(26,left.x,fixedProgress),y:mix(244,left.y,fixedProgress)};
 const movingArrival=p.work==='fix'?smooth(.5,1.65,p.clock):Number(tie);
 const rightAt={x:mix(1584,grip.x,movingArrival),y:mix(480,grip.y,movingArrival)};
 // Cuffs enter from opposite edges. A forefinger holds the visible crossing;
 // the other hand travels with the working end rather than moving the plate.
 hand(ctx,l.fixed,fixedAt,'fixed',mix(-.12,0,fixedProgress)-p.cinch*.05);
 hand(ctx,l.moving,rightAt,'moving',.06*p.cinch);
}
const cache=new WeakMap();
export function drawPackedBag(ctx,images,p){
 const dropping=p.work==='drop';
 const settled=['fix','thread','through','cinch'].includes(p.work)||p.phase==='finish'||p.phase==='out';
 const u=dropping?smooth(.12,1.65,p.clock):Number(settled);
 const image=images.bagOpen;
 if(!image)return;
 let painted=cache.get(image);
 if(!painted){painted=makeBagPlate(image);cache.set(image,painted);}
 if(painted.cinch!==p.cinch)tighten(painted,p.cinch);
 ctx.drawImage(painted.background.canvas,0,0);
 knot(ctx,images,p);
 if(!settled&&u<1){
  const travel=smooth(0,.75,u),settle=smooth(.7,1,u);
  const x=mix(SKEIN.x,795,travel);
  const y=mix(SKEIN.y,110,travel)-120*Math.sin(travel*Math.PI)+settle*93;
  ctx.save();
  if(u>.69){ctx.beginPath();ctx.rect(0,0,1600,194);ctx.clip();}
  skein(ctx,x,y,1-.25*u,-.18+.48*travel);
  ctx.restore();
 }
}
