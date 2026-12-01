import {CLOUD_EXIT,cloudFocus,cloudReady,cloudInputReady} from './cloud-play.js';
export function createCloudScene({ctx,base,part,cloud,reduced}){
 // First a distant, already-visible cloud in the direction of travel. It
 // stays behind the horse, then gives way to the close view of condensation.
 // A single wisp and two brushstrokes of wind stay beside the pupil of
 // the shot, including on the first frame returned from the reading choice.
 function skyWisp(x,y,a,strength,nudge=0,wind=null){
  if(strength<=0)return;
  ctx.save();base();ctx.globalAlpha=strength;
  const drift=reduced?0:Math.sin(a*.58)*6;
  // The horse's tail is to the right. The wisp gathers on the clear side
  // of Xiaomaqu, just upwind of the two rising strokes.
  cloud(x-222+drift,y-193,186,.96);
  cloud(x-171+drift,y-201,108,.73,true);
  const wx=wind?.x??x,wy=wind?.y??y;
  ctx.lineCap='round';
  for(let i=0;i<2;i++){
   const dx=i*16;ctx.beginPath();ctx.moveTo(wx-73+dx,wy-14-nudge);
   ctx.bezierCurveTo(wx-45+dx,wy-43-nudge,wx-51+dx,wy-84-nudge,wx-20+dx,wy-113-nudge);
   if(wind){ctx.strokeStyle='rgba(65,113,146,.42)';ctx.lineWidth=6;ctx.stroke();}
   ctx.strokeStyle=wind?'rgba(243,251,247,.98)':'rgba(222,240,240,.78)';ctx.lineWidth=wind?3:2;ctx.stroke();
  }
  ctx.restore();
 }
 function foreshadow(t,a,point){
  if(t<54.6||t>=66)return;
  const u=Math.max(0,Math.min(1,(t-54.6)/2.35));
  const out=Math.max(0,Math.min(1,(66-t)/5));
  skyWisp(point[0],point[1],a,u*u*(3-2*u)*out);
 }
 function render(s,a,anchor,wispDrift=0){
  if(s.waiting!=='cloud')return null;
  const p=s.cloudPlay,out=p.phase==='out'?(1-Math.cos(Math.PI*Math.min(1,p.exitTime/CLOUD_EXIT)))/2:0;
  const focus=cloudFocus(p),x=anchor.x+(800-anchor.x)*focus;
  const restingY=anchor.y-24*p.height;
  const y=anchor.y+(restingY-anchor.y)*focus,h=anchor.h||100;
  base();ctx.save();
  const quiet=ctx.createRadialGradient(800,460,80,800,460,490);
  quiet.addColorStop(0,`rgba(180,210,232,${.92*focus})`);quiet.addColorStop(1,'rgba(180,210,232,0)');
  ctx.fillStyle=quiet;ctx.fillRect(280,-30,1040,980);
  const nudge=!p.fromWisp&&!reduced&&!p.holding&&p.height===0&&p.age<1.2?Math.sin(Math.PI*p.age/1.2)*9:0;
  const wind=p.wind||{x,y};
  skyWisp(x,y,a+wispDrift,(1-out)*(1-p.density*.33),nudge,p.fromWisp?wind:null);
  // Distinct droplets appear only after cooling; these are condensed liquid,
  // never a depiction of invisible water vapor leaving the character's body.
  ctx.save();ctx.globalAlpha=p.density*.75*focus;
  for(let i=0;i<34;i++){
   const px=x+Math.sin(i*2.4)*(110+(i%5)*15),py=y-15+Math.cos(i*1.7)*45;
   ctx.beginPath();ctx.ellipse(px,py,2+(i%3)*.6,3+(i%2),0,0,Math.PI*2);ctx.fillStyle='#f8fcff';ctx.fill();
  }ctx.restore();
  // Let the same painted clouds gather around, rather than cover, our companion.
  cloud(x-270,y-10,330,p.density*focus*.88);
  cloud(x+20,y+4,290,p.density*focus*.82,true);
  if(!p.fromWisp&&cloudInputReady(p)&&p.height<.94){
   ctx.save();ctx.globalAlpha=focus*(p.holding?.45:.9);
   ctx.strokeStyle='#fff8df';ctx.lineWidth=2.2;ctx.lineCap='round';ctx.lineJoin='round';
   const lift=reduced?0:(Math.sin(a*2)*.5+.5)*9;
   for(let i=0;i<2;i++){const cy=y-h-28-i*18-lift;ctx.beginPath();ctx.moveTo(x-8,cy+7);ctx.lineTo(x,cy);ctx.lineTo(x+8,cy+7);ctx.stroke();}
   ctx.restore();
  }
  // Xiaomaqu accompanies the wind; the wind handle keeps its own screen position.
  // A tiny breathing deformation stays on the same anchor and stops during
  // direct input so the visual and pointer target remain aligned.
  const breath=reduced||p.holding?0:Math.sin(a*1.3)*.01*focus;
  ctx.save();ctx.translate(x,y);ctx.scale(1-breath,1+breath);
  part('cast','xiaomaqu',-h*.37,-h,h*.74,h);ctx.restore();
  if(!p.fromWisp&&cloudInputReady(p)){
   ctx.save();ctx.globalAlpha=focus*(p.holding?.48:.85);ctx.strokeStyle=cloudReady(p)?'#fff2b9':'#fff8e5';ctx.lineWidth=2;
   ctx.beginPath();ctx.ellipse(x,y-h*.47,h*.46,h*.6,0,0,Math.PI*2);ctx.stroke();ctx.restore();
  }
  ctx.restore();
  const text=p.released?'云出现了，我们随云前行':p.assisted?'陪小玛曲一起升高':cloudReady(p)?'到云里了，松手随云前行':p.hint|| (p.height>.04?'继续向上托，也可以慢慢带回':p.fromWisp?'试着向上托':'牵住小玛曲，一起往高处去');
  return {question:{x:x-222,y:y-246},windTarget:p.fromWisp&&cloudInputReady(p)?{x:wind.x-65,y:wind.y-21,endX:wind.x-16,endY:wind.y-109,rx:32,ry:30}:null,target:cloudInputReady(p)?{x,y:y-h*.47,rx:Math.max(52,h*.46),ry:Math.max(62,h*.6)}:null,height:p.height,density:p.density,ready:cloudReady(p),
   label:cloudInputReady(p)?{x:wind.x-40,y:wind.y+10,text}:null};
 }
 return {render,foreshadow};
}
