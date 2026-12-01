// One continuous layer hides the mountain before night; it stays opaque
// through the change of landscape. The spring plate is already below dawn.
function paintSpindrift(ctx, wisps, drift, speed, opacity, color){
 ctx.save();
 ctx.globalAlpha*=opacity;
 for(const [x,y,width,height,angle,strength] of wisps){
  ctx.save();
  ctx.translate(x+drift*speed,y);
  ctx.rotate(angle);
  ctx.scale(width,height);
  const haze=ctx.createRadialGradient(0,0,0,0,0,1);
  haze.addColorStop(0,`rgba(${color},${strength})`);
  haze.addColorStop(.55,`rgba(${color},${strength*.47})`);
  haze.addColorStop(1,`rgba(${color},0)`);
  ctx.fillStyle=haze;
  ctx.fillRect(-1,-1,2,2);
  ctx.restore();
 }
 ctx.restore();
}

const distantWisps=[
 [-160,235,710,48,-.09,.64],[415,192,510,38,-.13,.55],[1040,151,660,58,-.06,.58]
];
const nearWisps=[
 [-480,785,660,112,-.16,.8],[90,751,420,72,-.22,.74],
 [610,688,480,124,-.13,.79],[1160,740,570,86,-.18,.62]
];

export function paintWinterPassage({ctx,cloud,t,ease,mix,reduced}){
 if(t<=128||t>=150)return;
 const cover=ease(t,128.2,134.6)*(1-ease(t,146.2,149.6));
 const dusk=ease(t,134.4,139.3),dawn=ease(t,142.3,148.1);
 const shade=(day,night,spring)=>'rgb('+day.map((v,i)=>Math.round(mix(mix(v,night[i],dusk),spring[i],dawn))).join(',')+')';
 const sky=ctx.createLinearGradient(0,0,0,900);
 sky.addColorStop(0,shade([177,202,219],[10,22,41],[187,211,220]));
 sky.addColorStop(.68,shade([206,219,224],[19,34,54],[251,232,196]));
 sky.addColorStop(1,shade([220,228,223],[24,40,59],[225,226,201]));
 ctx.save();ctx.globalAlpha=cover;ctx.fillStyle=sky;ctx.fillRect(0,0,1600,900);ctx.restore();
 const drift=reduced?0:t-128;
 const billow=ease(t,128,133.5)*(1-ease(t,135.8,140));
 if(billow>.001){
  paintSpindrift(ctx,distantWisps,drift,35,billow,'227,237,243');
  ctx.save();ctx.translate(0,434);ctx.rotate(-.11);ctx.scale(1,.275);
  cloud(-890+drift*65,-55,2480,billow*.54);ctx.restore();
  paintSpindrift(ctx,nearWisps,drift,97,billow,'243,245,237');
 }
 // Stagger near particles and distant spindrift; both fade in the long night.
 const wind=ease(t,128,133.9)*(1-ease(t,135.5,140));
 if(wind>.001){
  ctx.save();ctx.lineCap='round';
  for(let i=0;i<(reduced?56:290);i++){
   const d=((i*263)%193)/193,phase=i*2.39996;
   const x=((i*137+drift*(73+195*d)+Math.sin(drift*.74+phase)*17)%1710)-55;
   const y=((i*89+drift*(33+98*d)+Math.sin(drift*1.04+phase)*9)%984)-44;
   ctx.globalAlpha=wind*(.28+.65*d);ctx.strokeStyle=i%4?'#f3f3e9':'#e0eef3';
   ctx.lineWidth=.6+1.65*d;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+3*d,y+d,x+3+19*d*d,y+1.4+6*d);ctx.stroke();
  }ctx.restore();
 }
 const night=ease(t,137.1,140)*(1-ease(t,142.8,146.2));
 if(night>.001){
  ctx.save();ctx.globalAlpha=.62*night;
  for(let i=0;i<23;i++){
   ctx.fillStyle='#d4e0df';ctx.beginPath();ctx.arc(42+i*709%1520,28+i*41%226,.65+i%3*.36,0,2*Math.PI);ctx.fill();
  }
  const orbit=reduced?.54:Math.max(0,Math.min(1,(t-135.6)/8));
  const angle=-Math.PI*.78+orbit*Math.PI*.55,x=680+930*Math.cos(angle),y=1080+930*Math.sin(angle);
  // Enlarge the painted moon while preserving its matte surface and orbit.
  ctx.translate(x,y);ctx.scale(2.3,2.3);ctx.translate(-x,-y);
  ctx.globalAlpha=night*.88*(reduced?1:1-ease(t,143,143.6));ctx.beginPath();ctx.arc(x,y,20,0,2*Math.PI);ctx.clip();ctx.fillStyle='#e4e3d0';ctx.fillRect(x-22,y-22,44,44);
  ctx.fillStyle='#c3c8bf';ctx.beginPath();ctx.ellipse(x-5,y+5,10,14,-.4,0,2*Math.PI);ctx.fill();ctx.restore();
 }
 const morning=ease(t,144.5,146.6)*(1-ease(t,146.9,150));
 if(morning>.001)cloud(-340+drift*9,480,1960,morning*.18);
}
