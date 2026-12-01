// A continuous cloud close-up. The crystal is a scientific illustration, not
// the water spirit's body. Its companion transforms alongside it as a fable.
// Time comes only from the pausable story passage.
export const SNOW_FORMATION_DURATION=24;
const clamp=x=>Math.max(0,Math.min(1,x));
const ramp=(t,a,b)=>clamp((t-a)/(b-a));
const ease=(t,a,b)=>(1-Math.cos(Math.PI*ramp(t,a,b)))/2;
const mix=(a,b,t)=>a+(b-a)*t;
// The close-up companion appears only while opaque cloud hides the mountain one.
export function formationCompanionAlpha(t){return ease(t,2.5,3.3);}
export function formationSpiritState(t){
 return {appear:ease(t,5.5,8),grow:ease(t,7.2,16.3),branches:ease(t,6.8,9)};
}
export function formationBeat(t){
 if(t<4)return {id:'approach',caption:'云里很冷，小玛曲朝云深处望去。',title:''};
 if(t<9)return {id:'seed',caption:'在足够冷的云中，冰晶可以形成。',title:''};
 if(t<16)return {id:'grow',caption:'水汽直接变成冰，冰晶渐渐长大。',title:''};
 if(t<21)return {id:'fall',caption:'有些雪晶碰在一起，结成雪花。',title:''};
 return {id:'return',caption:'云下，就是玉珠峰。',title:''};
}
export function createSnowFormation({ctx,base,cloud,part,snowCrystal,reduced=false}){
 function crystal(x,y,r,growth,alpha=1,rotation=0){
  ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.globalAlpha*=alpha;
  // A small hexagonal seed persists as six arms grow continuously from it.
  ctx.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3-Math.PI/2;const px=Math.cos(a)*r*.17,py=Math.sin(a)*r*.17;i?ctx.lineTo(px,py):ctx.moveTo(px,py);}ctx.closePath();ctx.fillStyle='#dceef0';ctx.fill();
  ctx.lineCap='round';ctx.lineJoin='round';
  for(const [color,width] of [['#83a9c4',Math.max(1.1,r*.046)],['#f8f9ed',Math.max(.7,r*.029)]]){
   ctx.strokeStyle=color;ctx.lineWidth=width;
   for(let i=0;i<6;i++){
    ctx.save();ctx.rotate(i*Math.PI/3);const reach=r*(.16+.84*growth);
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-reach);
    for(let k=1;k<=3;k++){
     const stem=.18+k*.17,bloom=clamp((growth-stem)/.24),at=r*stem;
     if(bloom>0){const branch=r*(.23-k*.025)*bloom;ctx.moveTo(-branch,-at-branch*.75);ctx.lineTo(0,-at);ctx.lineTo(branch,-at-branch*.75);}
    }ctx.stroke();ctx.restore();
   }
  }ctx.restore();
 }
 function render(passage,mountain,state={}){
  if(passage?.id!=='snow-formation')return null;
  const t=passage.elapsed,beat=formationBeat(t);
  const enter=ease(t,0,2.5),leave=ease(t,18.0,24),alpha=enter*(1-leave);
  const growth=ease(t,10.8,16.3),fall=ease(t,19.2,23.8);
  base();ctx.save();ctx.globalAlpha=alpha;
  // Let the painted cloud thin behind the falling character.
  const fog=ctx.createLinearGradient(0,0,0,900);fog.addColorStop(0,'#93b9d8');fog.addColorStop(.6,'#c4dce7');fog.addColorStop(1,'#edf1e7');ctx.fillStyle=fog;ctx.fillRect(-300,-100,2200,1100);
  cloud(-440+enter*90,160,1850,alpha*.68);cloud(1800-enter*70,10,1550,alpha*.54,true);
  // Peripheral cloud droplets stay round: they are not all instant snowflakes.
  ctx.save();ctx.globalAlpha=alpha*.45;ctx.strokeStyle='#f4f9f4';ctx.lineWidth=1.4;
  for(let i=0;i<22;i++){const x=210+(i*197)%1190,y=205+(i*89)%370;if(Math.hypot(x-920,y-420)<205)continue;const r=3+(i%4);ctx.beginPath();ctx.arc(x+(reduced?0:Math.sin(t*.4+i)*4),y,r,0,Math.PI*2);ctx.stroke();}ctx.restore();
  const x=930,y=410,radius=145;
  // Water vapour is invisible. Dots are explicitly labelled magnified symbols.
  if(t>10.7&&t<16.4){
   ctx.save();const visibility=ease(t,10.7,11.8)*(1-ease(t,15.2,16.4));ctx.fillStyle='#fff5ce';
   for(let i=0;i<24;i++){
    const age=(t*.26+i/24)%1,a=i*Math.PI/3+(i%3-1)*.17;
    const end=radius*(.17+.83*growth),distance=mix(280,end,age);
    ctx.globalAlpha=alpha*visibility*Math.sin(Math.PI*age)*.85;
    ctx.beginPath();ctx.arc(x+Math.cos(a)*distance,y+Math.sin(a)*distance,2.3,0,Math.PI*2);ctx.fill();
   }ctx.restore();
  }
  crystal(x,y,radius,growth,ease(t,5.5,7.1),reduced?0:fall*.12);
  if(t>=16){
   const join=ease(t,17.7,20.4);crystal(x+mix(180,28,join),y-mix(75,19,join),radius*.35,1,ease(t,16,17)*.83,-.3);
   crystal(x-mix(155,24,join),y+mix(100,22,join),radius*.27,1,ease(t,16.4,17.4)*.78,.26);
  }
  ctx.font='16px "Songti SC",serif';ctx.fillStyle='#385d77';
  ctx.restore();
  // One foreground companion stays visible while the cloud reveals the mountain.
  // Its endpoint exactly matches the underlying world pose, with no dissolve.
  const companionAlpha=formationCompanionAlpha(t),spiritMorph=formationSpiritState(t);
  const hand=state.snowCloudHand||{x:0,y:0},handoff=ease(t,17.4,24);
  const bob=reduced?0:Math.sin(Math.min(t,17.4)*.65)*2;
  const u=ramp(t,17.4,24),drift=reduced?0:Math.sin(Math.PI*u);
  // End with the same downward velocity as the first frame below the cloud.
  const companion={x:mix(367.5+hand.x,mountain.x,handoff)+24*drift*Math.sin(2*Math.PI*u),
    y:mix(193+bob+hand.y,mountain.y,u*u*(3-2*u))+61*u*u*(u-1),
    h:mix(112,mountain.h,handoff),tilt:.14*drift*Math.cos(2*Math.PI*u),alpha:companionAlpha};
  base();ctx.save();ctx.globalAlpha=companionAlpha;
  ctx.translate(companion.x,companion.y);ctx.scale(companion.h/95,companion.h/95);
  ctx.save();ctx.globalAlpha*=1-spiritMorph.appear;
  part('cast','xiaomaqu',-36.1,-47.5,72.2,95,.92);ctx.restore();
  snowCrystal({x:0,y:47.5,h:95,tilt:companion.tilt},78,spiritMorph);
  ctx.restore();
  return {phase:beat.id,elapsed:t,growth,fall,alpha,companionAlpha,companion,spiritMorph,handoff,caption:beat.caption};
 }
 return {render};
}
