import {drawBite} from './meadow-bite.js';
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
const observations = {
 dew:{watch:'停一停，看水珠落到草根旁。',done:'水落在草根旁，润湿了泥土。'},
 sheep:{watch:'停一停，看它扯下草尖。',done:'它扯下了草尖，草场养育着羊群。'},
 spinning:{watch:'停一停，看松散羊毛捻成线。',done:'羊毛经过牧人的双手，捻成了线。'},
};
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

  function grazing(dwell) {
    // Give the child a moment to recognize the muzzle before it opens.
    drawBite(ctx,images.grazing,Math.max(0,(dwell-.84)*1.47),{x:542,y:340});
  }
  function detail(id,t,radius) {
    ctx.save();ctx.scale(radius/175,radius/175);
    if (id==='sheep') { ctx.translate(-444,-242); grazing(t); }
    else details[id](t);
    ctx.restore();
  }
  function pin(spot, glint = 0, showName = true) {
    const r=33;
    ctx.save();ctx.translate(spot.x,spot.y);
    const pinAlpha=ctx.globalAlpha;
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
    if(showName){
      ctx.globalAlpha=pinAlpha;ctx.font='14px "Songti SC",serif';ctx.textAlign='center';
      const width=ctx.measureText(spot.name).width+16;
      ctx.fillStyle='rgba(246,247,231,.88)';ctx.fillRect(-width/2,46,width,24);
      ctx.fillStyle='#305565';ctx.fillText(spot.name,0,63);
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
    const tourView = s.mode==='auto' && !s.lens.keepView;
    const {x,y,target,dwell,found} = tourView ? tourLens(b,s.lens,ease,mix) : s.lens;
    const reveal = ease(dwell,.5,.9);
    const radius = 104 + 37*reveal;
    const entry = tourView ? ease(b,93.4,95.2) : ease(b,95.8,97.5);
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
      pin(spot,glint,target?.id!==spot.id || u>0);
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
    const recognized=target && found.some(spot=>spot.id===target.id);
    const complete=recognized && dwell>=FINAL_DETAIL_TIME;
    const phase=!target?'search':!recognized?'focus':complete?'complete':'watch';
    let label=null;
    if(show>.65 && u<.8){
      if(target){
        // Recognition and the count use the same threshold. A known miniature
        // names itself immediately on return, while its action plays again.
        const what=observations[target.id];
        const text=recognized
          ? `${target.name}\n${complete?what.done:what.watch}${complete?(found.length===subjectCount?'\n三处都看见了，接下来亲手试试。':'\n看完了，再找找别处。'):''}`
          : '这里有一点动静…\n停一停，看看是什么。';
        label=y>590?{x:Math.min(1370,x+radius+165),y:y-65,text}:{x,y:y+radius+24,text};
      }else if(found.length){
        const last=found.at(-1);
        let lx=Math.min(1370,Math.max(230,last.x+200)),ly=last.y-65;
        // Put the reminder beside the retained discovery, away from the moving
        // glass; use the quiet sky if the visitor is inspecting that space.
        if(Math.abs(lx-x)<radius+175 && Math.abs(ly+30-y)<radius+35){lx=800;ly=185;}
        label={x:lx,y:ly,text:`已找到「${last.name}」`};
      }
    }
    return {show, label, count:found.length, grip, names:found.map(spot=>spot.name),subject:target?.id||null,detailPhase:phase,dwell};
  }
  return {draw};
}
