// The mountain and meadow are connected by a poetic cloud match, not a mapped
// meltwater route. Two springs give inheritance its own visible passage of time.
import {drawSkyPass} from './finale-montage.js';
import {descendantPose, DESCENDANT} from './descendant-motion.js';
import {createPlantSeasons} from './plant-seasons.js';
import {drawWaterTrace} from './water-trace.js';
import {sampleSpringLeaf,springEyes,springGlance,springHop} from './spring-leaf.js';
import {paintWinterPassage} from './winter-passage.js';

export function createFinaleScene({ctx,images,OM,ease,seg,mix,base,world,cloud,part,reduced=false}){
 const W=1600,H=900;
 const plants=createPlantSeasons({images,ease,seg,reduced});
 const keys=[{t:145.4,x:790,y:530,zoom:1.32},{t:152,x:835,y:578,zoom:1.92},{t:164,x:835,y:578,zoom:1.92},
  {t:166,x:790,y:530,zoom:1.65},{t:175,x:850,y:490,zoom:1.18},
  {t:178.8,x:810,y:510,zoom:1.2},{t:183,x:720,y:520,zoom:1.24},
  {t:188,x:480,y:530,zoom:1.5},{t:191.6,x:480,y:530,zoom:1.5},
  {t:194.8,x:680,y:580,zoom:1.5},{t:196.7,x:650,y:570,zoom:1.45},
  {t:200,x:650,y:520,zoom:1.2},{t:204,x:820,y:460,zoom:1.12},
  {t:210,x:800,y:450,zoom:1},{t:218,x:800,y:450,zoom:1}];
 const frames={asleep:[210,52,480,640],later:[1524,52,480,640]};
 // Reuse the painted sleeping body. Cover only the two baked-in eyelids with
 // nearby blue paint once, then animate a single pair of eyes continuously.
 const childBody=document.createElement('canvas');childBody.width=480;childBody.height=640;
 const bc=childBody.getContext('2d');bc.drawImage(images.offspring,...frames.asleep,0,0,480,640);
 for(const [x,y] of [[267,316],[365,307]]){
  const patch=document.createElement('canvas');patch.width=80;patch.height=54;
  const pc=patch.getContext('2d');pc.drawImage(images.offspring,210+x-40,52+y-27-48,80,54,0,0,80,54);
  pc.globalCompositeOperation='destination-in';pc.save();pc.translate(40,27);pc.scale(40,27);
  const mask=pc.createRadialGradient(0,0,0,0,0,1);mask.addColorStop(0,'#000');mask.addColorStop(.8,'#000');mask.addColorStop(1,'transparent');
  pc.fillStyle=mask;pc.fillRect(-1,-1,2,2);pc.restore();bc.drawImage(patch,x-40,y-27);
 }
 bc.drawImage(images.inheritedMark,134,420);
 // Patch out the baked-in eyes once; later generations can now wake and
 // look toward the stream without swapping the entire character drawing.
 const laterBody=document.createElement('canvas');laterBody.width=480;laterBody.height=640;
 const lb=laterBody.getContext('2d');lb.drawImage(images.offspring,...frames.later,0,0,480,640);
 for(const [x,y] of [[267,300],[361,298]]){
  const patch=document.createElement('canvas');patch.width=72;patch.height=84;
  const c=patch.getContext('2d');c.drawImage(images.offspring,1524+x-36,52+y-120,72,84,0,0,72,84);
  c.globalCompositeOperation='destination-in';
  const g=c.createRadialGradient(36,42,12,36,42,42);g.addColorStop(0,'#000');g.addColorStop(.7,'#000');g.addColorStop(1,'transparent');
  c.fillStyle=g;c.fillRect(0,0,72,84);lb.drawImage(patch,x-36,y-42);
 }
 lb.drawImage(images.inheritedMark,134,420);
 // Tint the inherited river mark while retaining its painted brush texture.
 // Blue body highlights and the eyes are left untouched.
 function warmRiverMark(c){
  const image=c.getImageData(0,0,480,640),d=image.data;
  for(let i=0;i<d.length;i+=4){
   const r=d[i],g=d[i+1],b=d[i+2];
   const warm=Math.max(0,Math.min(1,(r-b-5)/18))*Math.max(0,Math.min(1,(r-170)/45));
   if(!warm)continue;
   d[i]=Math.round(r+(255-r)*.25*warm);
   d[i+1]=Math.round(g+(190-g)*.58*warm);
   d[i+2]=Math.round(b+(105-b)*.69*warm);
  }
  c.putImageData(image,0,0);
 }
 warmRiverMark(bc);warmRiverMark(lb);
 const surface=document.createElement('canvas');surface.width=1600;surface.height=900;
 const sc=surface.getContext('2d');
 let cameraNow={x:835,y:578,zoom:1.92},target=null;
 function ellipse(c,x,y,rx,ry,color,width=0){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke();}else{c.fillStyle=color;c.fill();}}
 function vignette(color,alpha){ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle=color;ctx.fillRect(0,0,W,H);ctx.restore();}
 function winter(t){base();paintWinterPassage({ctx,cloud,t,ease,mix,reduced});}

 // Keep the spring plate through the child's arrival. Returning to the old
 // green leaf here would undo the growth and read as a fourth slide change.
 function plantSeasons(t){
  if(t<174.8||t>=206)return;
  ctx.save();ctx.globalAlpha=1;
  const state=plants.render(ctx,t);ctx.restore();return state;
 }

 function childPose(t){
  const depart=ease(t,167,176);
  const seatDepth=14*(1-ease(t,166,167));
  return {x:mix(735,1195,depart),y:mix(635,730,depart)-Math.sin(depart*Math.PI)*45+seatDepth,
   h:mix(150,54,depart),alpha:ease(t,145.4,146.2)*(1-ease(t,174,177))};
 }
 function sprite(p,a,awake=1,look=0){
  if(p.alpha<=0)return;
  ctx.save();ctx.translate(p.x,p.y);if(!reduced)ctx.rotate(look*.032);
  const breath=1+(reduced?0:Math.sin(a*1.25)*.014*awake);ctx.scale(1/breath,breath);
  const scale=p.h/624;ctx.globalAlpha=p.alpha;
   ctx.drawImage(childBody,-240*scale,-624*scale,480*scale,640*scale);
   ctx.save();ctx.translate(-240*scale,-624*scale);ctx.scale(scale,scale);
   for(const [x,y] of [[267,316],[365,307]]){
    const k=Math.max(0,Math.min(1,awake));
    const cx=x+9*look,cy=y+3-8*k+8*look,rx=mix(25,11,k);
    ctx.fillStyle='#244967';ctx.beginPath();ctx.moveTo(cx-rx,cy-3);
    ctx.bezierCurveTo(cx-rx*.65,cy+12+13*k,cx+rx*.64,cy+11+14*k,cx+rx,cy-3);
    ctx.bezierCurveTo(cx+rx*.74,cy+4-32*k,cx-rx*.6,cy+4-31*k,cx-rx,cy-3);ctx.fill();
   }
   ctx.restore();
  ctx.restore();
 }
 function leaf(t,draw){
  const retreat=ease(t,174.1,176.3);if(retreat>=1)return;
  // The near leaf leaves the frame with foreground parallax as the child
  // departs; dissolving it in place would leave a giant transparent leaf
  // superimposed over the river during the pullback.
  ctx.save();
  if(reduced)ctx.globalAlpha*=1-retreat;
  else ctx.translate(-1550*retreat,160*retreat);
  if(retreat>0)ctx.filter=`sepia(${retreat*.9}) saturate(${1-retreat*.35})`;
  draw(ctx);ctx.restore();
 }
 function nextGeneration(t,s,a){
  const p=descendantPose(t);if(t<DESCENDANT.seed||t>205.5)return p;
  // A short inherited trace stays on the leaf, never attached as a tail.
  const trace=ease(t,186.8,188.8)*(1-ease(t,191,192));
  if(trace>0)drawWaterTrace(ctx,s.waterPath,{x:310,y:574,width:100,height:26,alpha:trace*.48,lineWidth:2});
  if(p.alpha>0){
   ctx.save();ctx.globalAlpha=p.alpha;
   if(t<DESCENDANT.fall)ellipse(ctx,p.x,p.y+1,p.h*.24,2.4,'rgba(64,112,132,.24)');
   ctx.translate(p.x,p.y);ctx.rotate(reduced?0:p.angle);
   const breath=reduced?1:1+Math.sin(a*1.3)*.012*p.awake;
   ctx.scale((1+p.merge*.22)/breath,p.squash*breath);
   const z=p.h/624;ctx.scale(z,z);ctx.drawImage(laterBody,-240,-624);
   // Closed lids precede an eye opening, then a small downward glance.
   for(const [x,y] of [[267,300],[361,298]]){
    ellipse(ctx,x-240+p.look*5,y-624+p.look*8,18-7*p.awake,1.6+22*p.awake,'#183f60');
   }
   ctx.restore();
  }
  // The impact and travelling glint share exactly the same landing point.
  if(t>=DESCENDANT.land){
   const impact=seg(t,DESCENDANT.land,DESCENDANT.land+1.8);
   ctx.save();ctx.globalAlpha=(1-impact)*.72;
   ellipse(ctx,650,700,8+impact*54,2+impact*15,'#edf4e7',2);ctx.restore();
   const light=ease(t,196.1,196.7)*(1-ease(t,200,201.5));
   if(light>0){
    ctx.save();ctx.globalAlpha=light;
    // Short flecks sit within the painted foreground channel, not the sky.
    ellipse(ctx,p.flow.x,p.flow.y,13,3,'#fff8da');
    for(let i=1;i<=5;i++){
     const behind=descendantPose(Math.max(196.7,t-i*.14)).flow;
     ctx.globalAlpha=light*(1-i/6)*.55;ellipse(ctx,behind.x,behind.y,7-i*.6,1.7,'#f4f7e9');
    }
    ctx.restore();
   }
  }
  return p;
 }

 function littleLife(t,a){
  // A brief echo of the earlier pastoral life, embedded in the same meadow.
  const reveal=ease(t,193,202);if(reveal<=0)return;
  ctx.save();ctx.globalAlpha=reveal*.8;
  part('cast','sheep',330,444+Math.sin(a)*.5,44,45);part('cast','sheep',392,450,32,33);
  part('cast','yakBody',252,441,60,42);part('cast','yakHead',296,449,34,34);
  ctx.restore();
 }
 function render(t,s,a){
  target=null;if(t<128)return;
  if(t<145.4){winter(t);return {season:t<134.5?'blizzard':t<142.3?'winter-night':'first-light',leafTarget:null};}
  const reveal=1;
  cameraNow=reduced&&t<164?{x:835,y:578,zoom:1.92,rot:0}:OM.camera(t,keys,{W,H,curve:OM.ease.sineInOut});
  // Compose the new region on a retained layer. Its reveal is hidden by cloud,
  // so sky/ground never pop behind an independently appearing character.
  sc.clearRect(0,0,W,H);sc.save();const m=OM.view(cameraNow,{W,H});sc.transform(...m);
  sc.drawImage(images.river,0,0,W,H);sc.restore();
  base();ctx.globalAlpha=reveal;ctx.drawImage(surface,0,0,W,H);
  const state=s.springLeaf??sampleSpringLeaf(t-152);
  const bend=state.pull*(reduced?.025:.105);
  function bendLeaf(c){c.translate(-245,470);c.rotate(bend);c.translate(245,-470);}
  function clipSeatedBody(){
   ctx.beginPath();
   ctx.moveTo(0,0);
   ctx.lineTo(W,0);
   ctx.lineTo(W,H);
   ctx.lineTo(790,H);
   ctx.lineTo(790,677);
   ctx.bezierCurveTo(760,670,749,659,730,646);
   ctx.bezierCurveTo(706,630,686,600,665,583);
   ctx.lineTo(640,561);
   ctx.lineTo(640,H);
   ctx.lineTo(0,H);
   ctx.closePath();
   ctx.clip();
  }
  world(cameraNow);ctx.globalAlpha=reveal;
  ctx.save();bendLeaf(ctx);
  leaf(t,c=>c.drawImage(images.leaf,-180,60,1450,1450*images.leaf.height/images.leaf.width));
  const contact=1-ease(t,167,169);
  if(contact>0){
   ctx.save();ctx.globalAlpha*=contact;ctx.translate(735,651);ctx.scale(1,.18);
   const shade=ctx.createRadialGradient(0,0,0,0,0,48);
   shade.addColorStop(0,'#304e4969');shade.addColorStop(.55,'#304e4944');shade.addColorStop(1,'#304e4900');
   ellipse(ctx,0,0,48,48,shade);ctx.restore();
  }
  ctx.restore();
  const plantState=plantSeasons(t);
  const p=childPose(t);
  // The inherited water pattern travels with the body under the near lip.
  if(t<178){
   const offsetX=p.x+245,offsetY=p.y-470;
   p.x=-245+offsetX*Math.cos(bend)-offsetY*Math.sin(bend);
   p.y=470+offsetX*Math.sin(bend)+offsetY*Math.cos(bend);
   if(!reduced)p.y-=18*springHop(state);
   ctx.save();
   if(t<167){
    const unbent=ctx.getTransform();
    bendLeaf(ctx);clipSeatedBody();ctx.setTransform(unbent);
   }
   sprite(p,a,springEyes(state),springGlance(state));
   ctx.restore();
   const opening=state.angle;
   if(t>=151.98&&t<=164.1&&opening<1&&!state.rebound){
    const [x,y]=OM.project(OM.view(cameraNow,{W,H}),635,608);
    target={x,y,rx:235,ry:68};
   }
  }
  const second=nextGeneration(t,s,a);
  base();
  drawSkyPass({ctx,cloud,t,reduced});
  // The morning wash settles before the leaf tip can be touched.
  vignette('#fff0cf',.08*(1-ease(t,149,155)));

  winter(t);
  return {plants:plantState,season:t<150?'spring-light':t<152?'curled-leaf':state.angle<1?'peeling':state.openTime<1.25?'revealed':'awake',camera:cameraNow,first:p,later:second,leafTarget:target,leafAngle:state.angle,eyes:springEyes(state),glance:springGlance(state)};
 }
 function hitTest(x,y){return !!target&&((x-target.x)/target.rx)**2+((y-target.y)/target.ry)**2<=1;}
 return {render,hitTest,get target(){return target;}};

}
