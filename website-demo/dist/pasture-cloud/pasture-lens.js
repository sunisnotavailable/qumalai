import { createPastureDetails } from './pasture-details.js';

// All geometry uses the 1600 × 900 pasture painting. Different flock members
// share one observation, and its little lens stays at the first sheep visited.
const dew = {id:'dew', name:'露水滑落', x:410,y:645,rx:111,ry:66};
const sheep = {id:'sheep', name:'扎什加羊', x:322,y:473,rx:86,ry:53};
const spinning = {id:'spinning', name:'牧人捻线', x:936,y:489,rx:120,ry:91};
const subjects = [dew,sheep,spinning];
const spots = [...subjects,{...sheep,x:86,y:475,rx:83,ry:52},{...sheep,x:516,y:434,rx:58,ry:39}];
export const DISCOVERY_TIME = .95;
// Hold the third close-up through the longest action (dew reaching the roots).
export const FINAL_DETAIL_TIME = 2.8;
export const subjectCount = subjects.length;
export const lensStart = () => ({x:530,y:635,dwell:0,target:null,found:[]});
export function spotAt(x,y,current) {
  const includes = (spot,pad) => ((x-spot.x)/(spot.rx+pad))**2 + ((y-spot.y)/(spot.ry+pad))**2 <= 1;
  if (current && includes(current,10)) return current;
  return spots.find(spot => includes(spot,0)) ?? null;
}

// Automatic viewing uses the same detail animations and the same recognition
// threshold. Sampling the route by story time also works after a scrub.
const tour = [{spot:dew,arrive:95.3},{spot:sheep,arrive:98.95},{spot:spinning,arrive:102.45}];
export const tourEnd = tour.at(-1).arrive + FINAL_DETAIL_TIME;
function tourLens(b,start,ease,mix) {
  let x=start.x, y=start.y, target=null, dwell=0;
  const found=[];
  for(const {spot,arrive} of tour) {
    if (b < arrive-.95) break;
    const p=ease(b,arrive-.95,arrive);
    x=mix(x,spot.x,p); y=mix(y,spot.y,p);
    target=b>=arrive ? spot : null;
    dwell=Math.max(0,b-arrive);
    if(dwell>=DISCOVERY_TIME) found.push(spot);
  }
  return {x,y,target,dwell,found};
}
export function createPastureLens({ctx, images, ease, mix, reduced}) {
  const details = createPastureDetails({ctx,images,ease,mix,reduced});
  const W = 1600, H = 900;
  const plate = images.pastoralLife;
  // Downsample once. This keeps the soft focus available in browsers where
  // Canvas filters are absent and keeps the stationary frost off the frame loop.
  const frost = document.createElement('canvas');
  frost.width = 640; frost.height = 360;
  const glass = frost.getContext('2d');
  glass.filter = 'blur(1.3px) saturate(.82)';
  glass.drawImage(plate,-2,-2,frost.width+4,frost.height+4);
  glass.filter = 'none';
  glass.fillStyle = 'rgba(223,234,232,.18)'; glass.fillRect(0,0,frost.width,frost.height);
  const pixels = glass.getImageData(0,0,frost.width,frost.height);
  let seed = 17;
  for (let i=0;i<pixels.data.length;i+=4) {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    const grain = (seed/4294967296-.5)*7;
    for (let c=0;c<3;c++) pixels.data[i+c] += grain;
  }
  glass.putImageData(pixels,0,0);

  const sheep = document.createElement('canvas');
  sheep.width = 835; sheep.height = 470;
  sheep.getContext('2d').drawImage(images.grazing,0,0,835,470);
  function grazing(dwell) {
    // Deform just the muzzle and neck in the existing painting. The shoulder,
    // horizon and grass roots remain stationary as the mouth pulls the blade.
    const tug = reduced ? 0 : ease(dwell,.98,1.58)*(1-ease(dwell,1.65,2.04));
    ctx.drawImage(sheep,0,0);
    for (let y=180; tug>0 && y<356; y+=3) {
      const weight = ease(y,180,310)*(1-ease(y,324,356));
      const dx = -19*tug*weight;
      ctx.drawImage(sheep,383,y,143,3,383,y,143+dx,3);
      ctx.drawImage(sheep,526,y,83,3,526+dx,y,83-dx,3);
    }
    const elapsed = Math.max(0,dwell-1.58);
    const spring = reduced ? 0 : elapsed ? Math.exp(-elapsed*5)*Math.cos(elapsed*17) : tug;
    const mouth = 526-19*tug;
    ctx.lineCap='round'; ctx.lineJoin='round';
    ctx.fillStyle='#79884f';
    ctx.beginPath();ctx.moveTo(563,357);
    ctx.quadraticCurveTo(552-8*spring,334,541-17*spring,320+6*spring);
    ctx.quadraticCurveTo(551-5*spring,343,563,357);ctx.fill();
    ctx.strokeStyle='#7c864d';ctx.lineWidth=2.7;
    const tip = ease(dwell,1.55,1.95);
    ctx.beginPath();ctx.moveTo(mouth,322);
    ctx.quadraticCurveTo(mouth+8,326,mouth+19-10*tip,339-12*tip);ctx.stroke();
  }
  function detail(id,t,radius) {
    ctx.save();ctx.scale(radius/175,radius/175);
    if (id==='sheep') { ctx.translate(-444,-242); grazing(t); }
    else details[id](t);
    ctx.restore();
  }
  function pin(spot, glint = 0) {
    const r=33;
    ctx.save();ctx.translate(spot.x,spot.y);
    ctx.strokeStyle='#466f7c';ctx.lineCap='round';ctx.lineWidth=8;
    ctx.beginPath();ctx.moveTo(23,23);ctx.lineTo(36,39);ctx.stroke();
    ctx.save();ctx.beginPath();ctx.arc(0,0,r,0,2*Math.PI);ctx.clip();
    detail(spot.id,spot.id==='dew' ? 1.25 : 2.4,r);ctx.restore();
    ctx.beginPath();ctx.arc(0,0,r,0,2*Math.PI);ctx.lineWidth=5;ctx.stroke();
    ctx.strokeStyle='#f4e8bc';ctx.lineWidth=2.4;ctx.stroke();
    if (glint > 0) {
      ctx.globalAlpha *= glint;ctx.strokeStyle='#fffae1';ctx.lineWidth=4;
      ctx.beginPath();ctx.arc(0,0,r,Math.PI*1.03,Math.PI*1.64);ctx.stroke();
    }
    ctx.restore();
  }
  function clue(spot,time,index) {
    const wave = reduced ? .64 : .5+.5*Math.cos(time*1.55-index*2.1);
    ctx.save();ctx.translate(spot.x,spot.y);
    ctx.globalAlpha*=.55+.42*wave;ctx.lineCap='round';
    if(spot.id==='dew') {
      ctx.translate(0,reduced ? 0 : wave*3);
      ctx.fillStyle='#c7e9ec';ctx.strokeStyle='#679aa5';ctx.lineWidth=1.6;
      ctx.beginPath();ctx.moveTo(0,-13);ctx.bezierCurveTo(-4,-7,-12,1,-6,6);
      ctx.bezierCurveTo(4,15,15,3,6,-6);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.strokeStyle='#fff8db';ctx.beginPath();ctx.moveTo(-4,-1);ctx.lineTo(-2,-5);ctx.stroke();
      ctx.beginPath();ctx.ellipse(0,16,9+9*wave,2+2*wave,0,0,Math.PI*2);ctx.stroke();
    } else if(spot.id==='sheep'){
      ctx.translate(28,28);ctx.lineWidth=2.8;ctx.strokeStyle='#839069';
      ctx.beginPath();for(let i=0;i<5;i++){ctx.moveTo(i*3,1);ctx.quadraticCurveTo(i*3,-6,i*4-6+6*wave,-14+i%2*4);}ctx.stroke();
    } else {
      ctx.strokeStyle='#f2e1b6';ctx.lineWidth=3;
      ctx.beginPath();ctx.moveTo(-2,0);ctx.bezierCurveTo(-8,13,9+7*wave,20,5+8*wave,29);ctx.stroke();
    }
    ctx.restore();
  }
  function draw(b, s, ambient, alpha, exit, closingTime) {
    const {x,y,target,dwell,found} = s.mode==='auto' ? tourLens(b,s.lens,ease,mix) : s.lens;
    const reveal = ease(dwell,.5,.9);
    const radius = 104 + 37*reveal;
    const entry = s.mode==='auto' ? ease(b,93.4,95.2) : ease(b,95.8,97.5);
    const u = Math.max(0,closingTime ?? 0);
    const show = entry*(1-exit)*(1-ease(u,2.25,3.15));
    if (show <= 0) return {show:0, label:null};
    ctx.save();ctx.globalAlpha *= alpha*show;
    ctx.save();ctx.globalAlpha *= 1-ease(u,.55,2.05);
    ctx.drawImage(frost,0,0,W,H);ctx.restore();
    subjects.forEach((subject,index)=>{
      if (!found.some(spot=>spot.id===subject.id)) clue(subject,ambient,index);
    });
    for (const spot of found) {
      const delay = subjects.findIndex(subject=>subject.id===spot.id)*.25;
      const glint = !reduced && u>0 ? ease(u,.8+delay,1.25+delay)*(1-ease(u,1.4+delay,1.85+delay)) : 0;
      pin(spot,glint);
    }
    // The last large glass settles exactly onto the pin it leaves in the painting.
    const tuck = target && !reduced ? ease(u,0,.95) : 0;
    const cx=mix(x,target?.x ?? x,tuck), cy=mix(y,target?.y ?? y,tuck);
    const scale=mix(1,33/radius,tuck);
    ctx.save();ctx.globalAlpha *= 1-ease(u,reduced ? 0 : .65,1.02);
    ctx.translate(cx,cy);ctx.scale(scale,scale);
    ctx.save();
    ctx.beginPath();ctx.arc(0,0,radius,0,2*Math.PI);ctx.clip();
    const mag = 1.55;
    ctx.drawImage(plate,-x*mag,-y*mag,W*mag,H*mag);
    if (target && reveal > 0) {
      ctx.save();ctx.globalAlpha *= reveal;detail(target.id,dwell,radius);ctx.restore();
    }
    ctx.restore();
    // A short painted handle sits inside the water spirit's silhouette.
    ctx.strokeStyle='#476d7d';ctx.lineCap='round';ctx.lineWidth=17;
    ctx.beginPath();ctx.moveTo(radius*.68,radius*.72);ctx.lineTo(radius*.98,radius*1.12);ctx.stroke();
    ctx.strokeStyle='#bdd7d8';ctx.lineWidth=7;ctx.stroke();
    ctx.beginPath();ctx.arc(0,0,radius+2,0,Math.PI*2);ctx.strokeStyle='#476d7d';ctx.lineWidth=9;ctx.stroke();
    ctx.strokeStyle='#e8eedb';ctx.lineWidth=4;ctx.stroke();
    ctx.beginPath();ctx.arc(0,0,radius-4,Math.PI*1.07,Math.PI*1.49);ctx.strokeStyle='rgba(255,251,226,.72)';ctx.lineWidth=2;ctx.stroke();
    ctx.restore();ctx.restore();
    const grip={x:cx+radius*.93*scale+4.5,y:cy+radius*1.10*scale+37};
    const label = target && dwell >= 2.15 && show > .65 && u===0 ? {x,y:y+154,text:target.name} : null;
    return {show, label, count:found.length, grip};
  }
  return {draw};
}
