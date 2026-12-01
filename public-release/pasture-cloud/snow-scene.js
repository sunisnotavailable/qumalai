// Snow keeps the protagonist recognizable. Landing accumulates snow, not water.
import {snowReady} from './journey.js';
import {SNOW_REST,SNOW_LAND,SNOW_SLOPE_ENTRY_Y,snowShelfY,snowTrails,trailPose} from './snow-descent.js';
export {SNOW_REST,SNOW_LAND};
const LAND=SNOW_LAND;
export function createSnowScene({ctx,images,ease,seg,mix,part,reduced=false}) {
  const terrain=document.createElement('canvas');
  terrain.width=images.snowfield.width;terrain.height=images.snowfield.height;
  const tc=terrain.getContext('2d');tc.drawImage(images.snowfield,0,0);
  tc.globalCompositeOperation='destination-in';
  const edge=tc.createLinearGradient(0,0,terrain.width,0);
  edge.addColorStop(0,'#0000');edge.addColorStop(.13,'#000');edge.addColorStop(.91,'#000');edge.addColorStop(1,'#0000');
  tc.fillStyle=edge;tc.fillRect(0,0,terrain.width,terrain.height);
  // The new high camera sees above the old image boundary. Feather only its
  // empty sky into the continuing sky; the painted summit and slope stay solid.
  const upperSky=tc.createLinearGradient(0,0,0,110);
  upperSky.addColorStop(0,'#0000');upperSky.addColorStop(1,'#000');
  tc.fillStyle=upperSky;tc.fillRect(0,0,terrain.width,terrain.height);
  const maiden=document.createElement('canvas');maiden.width=images.maiden.width;maiden.height=images.maiden.height;
  const mc=maiden.getContext('2d');mc.drawImage(images.maiden,0,0);
  mc.globalCompositeOperation='destination-in';const hem=mc.createLinearGradient(0,0,0,maiden.height);
  hem.addColorStop(0,'#000');hem.addColorStop(.78,'#000');hem.addColorStop(1,'#0000');mc.fillStyle=hem;mc.fillRect(0,0,maiden.width,maiden.height);
  function position(t,p,ambient,s={}){
    if(t<=68)return p;
    const h=95,bob=Math.sin(ambient*.85)*2;
    if(t<96){
      const approach=ease(t,68,79),settle=ease(t,79,92);
      return {x:mix(mix(p.x,3000,approach),SNOW_REST.x,settle),
        y:mix(mix(p.y,-285,approach),SNOW_REST.y+h/2,settle)+bob,h};
    }
    const hand=s.snowHand,fall=seg(t,96,106);
    const x=SNOW_REST.x+(hand?.x||0),y=hand?SNOW_REST.y+(hand.y||0):SNOW_SLOPE_ENTRY_Y;
    // A continuous, slightly wind-bent descent. A release close to the bank
    // leaves only the remaining distance and never lifts the spirit back up.
    const glide=reduced?0:Math.sin(Math.PI*fall)*Math.min(24,(LAND.y-y)*.09);
    return {x:mix(x,LAND.x,fall)+glide,y:mix(y,LAND.y,fall*(.64+.36*fall))+h/2,h};
  }
  function landscape(t){
    if(t<=64)return;
    ctx.save();ctx.globalAlpha=ease(t,64,74);
    ctx.drawImage(terrain,1800,-900,3200,3200*terrain.height/terrain.width);
    drawLedge();ctx.restore();
  }
  function snowSpirit(t,ambient){
    const alpha=ease(t,76,83)*(1-ease(t,89,96));if(alpha<=0)return;
    // The broad hem is anchored in the slope while the upper body breathes.
    const x=2920+140*ease(t,93.5,96),y=-510,w=910,h=w*maiden.height/maiden.width;
    ctx.save();ctx.globalAlpha=alpha;
    ctx.translate(x,y+h);ctx.scale(1,1+Math.sin(ambient*.6)*.003);
    ctx.drawImage(maiden,0,-h,w,h);
    ctx.restore();
  }

  function oval(x,y,rx,ry,color){ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();}
  // Broad filled ice facets, without the old outlined snowflake or S monogram.
  function frostRosette(x,y,r,alpha=1){
    ctx.save();ctx.translate(x,y);ctx.globalAlpha*=alpha;
    for(let i=0;i<6;i++){
      ctx.save();ctx.rotate(i*Math.PI/3);
      ctx.beginPath();ctx.moveTo(-r*.13,-r*.21);ctx.quadraticCurveTo(-r*.22,-r*.58,0,-r);
      ctx.quadraticCurveTo(r*.18,-r*.62,r*.12,-r*.22);ctx.closePath();
      ctx.fillStyle=i%2?'#edf6f3':'#d5e8ee';ctx.fill();
      ctx.beginPath();ctx.moveTo(0,-r*.3);ctx.lineTo(0,-r*.92);ctx.lineTo(r*.09,-r*.57);ctx.closePath();ctx.fillStyle='#f7f9ef';ctx.fill();ctx.restore();
    }ctx.restore();
  }
  // Use brushwork sampled from this very mountain. The slate band fades into
  // the surrounding face, instead of reading as a platform floating in front.
  function swatch(source,width,height,horizon){
    const tile=document.createElement('canvas');tile.width=width;tile.height=height;
    const paint=tile.getContext('2d'),image=images.snowfield;
    if(horizon){
      paint.beginPath();paint.moveTo(0,31);paint.bezierCurveTo(28,32,54,18,76,20);
      paint.bezierCurveTo(118,18,128,4,156,7);paint.bezierCurveTo(208,5,220,24,277,26);
      paint.quadraticCurveTo(294,26,320,30);paint.lineTo(320,90);paint.lineTo(0,90);paint.closePath();paint.clip();
      paint.fillStyle='#fff9e9';paint.fillRect(0,0,width,height);paint.globalAlpha=.48;
    }
    paint.drawImage(image,source[0]*image.width,source[1]*image.height,
      source[2]*image.width,source[3]*image.height,0,0,width,height);
    paint.globalAlpha=1;paint.globalCompositeOperation='destination-in';
    const sides=paint.createLinearGradient(0,0,width,0);
    sides.addColorStop(0,'#0000');sides.addColorStop(.21,'#000');sides.addColorStop(.74,'#000');sides.addColorStop(1,'#0000');
    paint.fillStyle=sides;paint.fillRect(0,0,width,height);
    const edges=paint.createLinearGradient(0,0,0,height);
    edges.addColorStop(0,horizon?'#000':'#0000');edges.addColorStop(.36,'#000');edges.addColorStop(.57,'#000');edges.addColorStop(1,'#0000');
    paint.fillStyle=edges;paint.fillRect(0,0,width,height);return tile;
  }
  const ridgePatch=swatch([.595,.358,.19,.22],400,150,false);
  const freshSnow=swatch([.21,.43,.30,.22],320,90,true);
  function drawLedge(){
    ctx.save();ctx.translate(LAND.x,snowShelfY(LAND.x));ctx.rotate(-.16);
    ctx.drawImage(ridgePatch,-202,-62,404,146);ctx.restore();
  }
  function cap(center,width,height,opacity){
    if(height<=0||opacity<=0)return;
    ctx.save();ctx.globalAlpha*=opacity;
    ctx.translate(center,snowShelfY(center));ctx.rotate(-.16);
    ctx.drawImage(freshSnow,-width*.62,-height*1.17,width*1.24,height*2.5);
    ctx.restore();
  }
  function landingGuide(t,s,ambient){
    if(t<93.5||t>=106.3)return null;
    const near=snowReady(s),held=s.waiting==='snow'&&s.dragging;
    const alpha=ease(t,93.5,95.6)*(1-ease(t,106,106.3));
    return {x:LAND.x,y:snowShelfY(LAND.x),alpha,held,near,label:s.waiting==='snow'?(near?'到了，可以松手':'下方这道石沿，是落雪处'):''};
  }
  // Six short ice branches, each with a single pair of side facets.
  function dendrite(grow){
    const reach=mix(24,46,grow);
    ctx.save();ctx.rotate(.10);
    for(let i=0;i<6;i++){
      ctx.save();ctx.rotate(i*Math.PI/3);ctx.scale(1,reach/46);
      ctx.beginPath();ctx.moveTo(-8,-15);ctx.lineTo(-6,-23);
      ctx.lineTo(-13,-31);ctx.quadraticCurveTo(-14,-35,-10,-34);
      ctx.lineTo(-4,-31);ctx.lineTo(-4,-41);ctx.quadraticCurveTo(-4,-43,-2,-45);
      ctx.quadraticCurveTo(0,-48,2,-45);ctx.lineTo(4,-42);ctx.lineTo(4,-31);
      ctx.lineTo(10,-34);ctx.quadraticCurveTo(14,-35,13,-31);
      ctx.lineTo(6,-23);ctx.lineTo(8,-15);ctx.closePath();
      ctx.fillStyle=i%2?'#dfedf0':'#eef5f2';ctx.fill();
      ctx.lineWidth=1.1;ctx.strokeStyle='#91b6c8';ctx.lineJoin='round';ctx.stroke();
      ctx.beginPath();ctx.moveTo(0,-44);ctx.lineTo(1,-24);ctx.lineTo(11,-32);
      ctx.lineTo(5,-22);ctx.lineTo(3,-17);ctx.lineTo(-1,-17);ctx.closePath();
      ctx.fillStyle='#bbd6e2';ctx.fill();ctx.restore();
    }
    ctx.restore();
  }
  function crystal(p,t,morph=null){
    if((!morph&&t<88)||t>=112)return;
    const appear=morph?.appear??ease(t,88,90),grow=morph?.grow??ease(t,89.4,93.8);
    const settle=ease(t,106.6,111.5),cx=p.x,cy=p.y-p.h*.5;
    // Rest the same six arms into the slope. The lower branches disappear
    // under the accumulating rim as the upper facets take its perspective.
    ctx.save();ctx.translate(cx,cy+26*settle);ctx.rotate((p.tilt??0)*(1-settle)-.16*settle);
    ctx.scale(1+.14*settle,1-.70*settle);ctx.globalAlpha*=appear*(1-.6*settle);
    if(t>106.6){ctx.beginPath();ctx.rect(-90,-100,180,166*(1-settle));ctx.clip();}
    ctx.save();ctx.globalAlpha*=morph?.branches??ease(t,89.1,90.9);dendrite(grow);ctx.restore();
    // The old droplet dissolves as the centre becomes a rounded hexagonal ice plate.
    const coreX=mix(35,29,grow),coreY=mix(44,35,grow);
    const body=new Path2D();body.moveTo(-4,-coreY);
    body.bezierCurveTo(-24*(1-grow),-coreY-16*(1-grow),-24*(1-grow),-coreY+4,-8,-coreY+3);
    body.bezierCurveTo(-8,-coreY*.40,-coreX,-coreY*.14,-coreX,coreY*.28);
    body.bezierCurveTo(-coreX,coreY*.9,-coreX*.45,coreY,0,coreY);
    body.bezierCurveTo(coreX*.75,coreY,coreX,coreY*.71,coreX,coreY*.24);
    body.bezierCurveTo(coreX,-coreY*.16,coreX*.37,-coreY*.52,5,-coreY*.91);
    body.closePath();
    const ice=ctx.createLinearGradient(-coreX,-coreY,coreX,coreY);
    ice.addColorStop(0,'#f7f9f0');ice.addColorStop(1,'#c0d9e3');
    const frozen=ease(grow,.12,.85);
    ctx.save();ctx.globalAlpha*=1-frozen;ctx.fillStyle=ice;ctx.fill(body);ctx.restore();
    if(frozen>0){
      const radius=mix(31,27,frozen),vertices=Array.from({length:6},(_,i)=>{
        const a=i*Math.PI/3-Math.PI/2;return [Math.cos(a)*radius,Math.sin(a)*radius];
      });
      const plate=new Path2D();
      for(let i=0;i<6;i++){
        const v=vertices[i],prev=vertices[(i+5)%6],next=vertices[(i+1)%6];
        const a=[mix(v[0],prev[0],.18),mix(v[1],prev[1],.18)],b=[mix(v[0],next[0],.18),mix(v[1],next[1],.18)];
        if(i===0)plate.moveTo(...a);else plate.lineTo(...a);
        plate.quadraticCurveTo(v[0],v[1],b[0],b[1]);
      }
      plate.closePath();ctx.save();ctx.globalAlpha*=frozen;
      ctx.fillStyle='#bddbe7';ctx.fill(plate);
      // Reuse the actual painted eyes, cream river marking and blue brushwork.
      // The ice plate clips away the outline of the former droplet.
      ctx.save();ctx.clip(plate);
      part('cast','xiaomaqu',-43,-53,80,91,.88);
      const frost=ctx.createLinearGradient(-23,-20,20,28);
      frost.addColorStop(0,'rgba(232,246,245,.38)');frost.addColorStop(.56,'rgba(235,246,241,.07)');
      frost.addColorStop(1,'rgba(175,210,226,.24)');ctx.fillStyle=frost;ctx.fill(plate);
      ctx.restore();
      ctx.lineWidth=1.35;ctx.strokeStyle='#cce4e9';ctx.stroke(plate);
      // The small drop on the upper ice facet remains visible above the eyes.
      ctx.beginPath();ctx.moveTo(3,-38);ctx.bezierCurveTo(-2,-31,-1,-28,3,-28);
      ctx.bezierCurveTo(7,-28,8,-31,3,-38);ctx.fillStyle='#c5e0e7';ctx.fill();
      ctx.lineWidth=.8;ctx.strokeStyle='#7ba3b6';ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    if(t>=106){
      const cover=ease(t,106,111.5);
      cap(LAND.x,52+cover*87,cover*43,cover);
    }
  }
  function mountainMark(t){
    if(t<106||t>=154)return null;
    const spring=ease(t,137,145),alpha=1-ease(t,149,154);
    ctx.save();ctx.globalAlpha*=alpha;
    let gathered=0;
    for(const trail of snowTrails){
      const impact=trailPose(trail,t,reduced).impact;
      if(!impact)continue;
      gathered+=impact;cap(trail.x,trail.r*(2.4+impact*4),trail.r*impact*(1-.4*spring),impact*.97);
    }
    const cover=gathered/snowTrails.length;
    const buried=ease(t,106.6,111.5);
    cap(LAND.x,52+buried*120,buried*43,buried);
    // Small joined cornices conserve the same shelf silhouette into the pullback.
    for(const dx of [-97,84]){
      cap(LAND.x+dx,36+cover*148,cover*(dx<0?22:18),cover);
    }
    ctx.restore();
    return {phase:t<111.5?'settling':t<137?'snow-stored':'spring',cover,buried};
  }
  function companions(t){
    if(t<98||t>=116)return;
    for(const trail of snowTrails){
      const pose=trailPose(trail,t,reduced);
      if(!pose.opacity||pose.arrived)continue;
      ctx.save();ctx.translate(pose.x,pose.y);ctx.rotate(pose.turn);
      // A blue underside keeps the flakes readable against the pale mountain.
      ctx.save();ctx.translate(0,1.5);ctx.scale(1,.76);
      oval(0,0,trail.r*.53,trail.r*.72,'rgba(88,133,165,'+(.5*pose.opacity)+')');ctx.restore();
      frostRosette(0,0,trail.r,pose.opacity);ctx.restore();
    }
  }
  return {position,landscape,snowSpirit,crystal,mountainMark,companions,landingGuide};
}
