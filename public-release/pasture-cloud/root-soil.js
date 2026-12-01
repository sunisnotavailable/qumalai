// The visitor chooses which soil pore to watch. Infiltration and absorption
// then proceed on their own. Input never makes the plant drink on command.
export const PORES = [
  {x:864,y:762,path:[[864,762],[862,771],[873,776],[868,786],[880,794],[879,802],[889,810]],root:[[889,810],[903,798],[908,785],[923,774],[930,757]]},
  {x:999,y:762,path:[[999,762],[1001,772],[988,775],[990,785],[979,791],[981,799],[970,807]],root:[[970,807],[958,799],[954,785],[938,775],[930,757]]},
];
const clamp=n=>Math.min(1,Math.max(0,n));
const curve=n=>{const p=clamp(n);return p*p*(3-2*p);};
const INTRO=3.25, SEEP=3.25, ABSORB=2.7, LEAF=2.45;
export const ROOT_RUN=SEEP+ABSORB+LEAF;
export function createRootWatch(auto=false){return {age:0,elapsed:0,branch:null,auto,finished:false};}
export function pickPore(root,index){
 if(!root||root.age<INTRO||root.branch!==null||!PORES[index])return false;
 root.branch=index;return true;
}
export function tickRoot(root,dt){
 if(!root||root.finished||!(dt>0)||!Number.isFinite(dt))return;
 const previous=root.age;root.age+=dt;
 if(root.branch===null){
  if(root.auto&&root.age>=INTRO){pickPore(root,0);dt=Math.max(0,root.age-Math.max(INTRO,previous));}
  else return;
 }
 root.elapsed=Math.min(ROOT_RUN,root.elapsed+dt);root.finished=root.elapsed>=ROOT_RUN;
}
export function rootBeat(root){
 if(!root)return null;
 if(root.branch===null)return root.age<INTRO?'arrive':'choose';
 if(root.elapsed<SEEP)return 'seep';
 if(root.elapsed<SEEP+ABSORB)return 'take';
 return 'leaf';
}
export const growthAt=root=>curve((root.elapsed-SEEP-ABSORB)/LEAF);
export function rootView(t,s){
 let root=s.nourishPlay?.rootWatch,opacity=0;
 if(root){opacity=curve(root.age/1.8)*(1-curve((t-32)/6));}
 else if(t>=39.5&&t<=50&&(!s.waterGuided||s.mode==='auto')){
  root={age:t-39.5,branch:t<41.4?null:0,elapsed:Math.max(0,(t-41.4)*1.32)};
  opacity=curve((t-39.5)/1.8)*(1-curve((t-47)/3));
 }
 return root&&opacity>0?{root,opacity}:null;
}
// Time spent nosing into the selected opening comes before the wet trace.
const seepProgress=root=>curve((root.elapsed-.85)/(SEEP-.85));
function along(points,progress){
 const distance=clamp(progress)*(points.length-1);
 const i=Math.min(points.length-2,Math.floor(distance)),f=distance-i;
 return {x:points[i][0]+(points[i+1][0]-points[i][0])*f,y:points[i][1]+(points[i+1][1]-points[i][1])*f};
}
export function rootTraveller(surface,root){
 if(root.branch===null)return {...surface,depth:0,tilt:0};
 const pore=PORES[root.branch];
 const approach=curve(root.elapsed/.85),depth=seepProgress(root);
 const uptake=curve((root.elapsed-SEEP)/ABSORB);
 const tip=uptake>0?along(pore.root,uptake):along(pore.path,depth);
 const size=surface.h+(16-surface.h)*approach-4*depth;
 return {x:surface.x+(tip.x-surface.x)*approach,y:surface.y+(tip.y-surface.y)*approach,
  h:size,depth:curve(root.elapsed/(SEEP*.68)),tilt:(pore.x<surface.x?-1:1)*Math.sin(approach*Math.PI)*.38};
}
function line(ctx,points,color,width,progress=1){
 if(progress<=0)return;
 ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(...points[0]);
 const extent=clamp(progress)*(points.length-1);
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],p=clamp(extent-i+1);
  if(!p)break;
  ctx.lineTo(a[0]+(b[0]-a[0])*p,a[1]+(b[1]-a[1])*p);
 }ctx.stroke();
}
function oval(ctx,x,y,rx,ry,color,angle=0){
 ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,2*Math.PI);ctx.fillStyle=color;ctx.fill();
}
export function drawDryEarth(ctx,amount){
 if(amount<=0)return;
 ctx.save();ctx.globalAlpha*=amount;
 ctx.translate(928,763);ctx.scale(1,.29);
 const grad=ctx.createRadialGradient(0,0,5,0,0,114);
 grad.addColorStop(0,'#c6ac7e');grad.addColorStop(.62,'#c9b58bdd');grad.addColorStop(1,'#c7ba9800');
 oval(ctx,0,0,114,114,grad);ctx.restore();
 ctx.save();ctx.globalAlpha*=amount*.72;
 for(const [x,y,w] of [[873,763,13],[972,762,19],[901,772,14],[951,777,10]]){
  line(ctx,[[x-w,y+1],[x-4,y-2],[x+1,y+1],[x+w,y-3]],'#957f60',1.7);
  line(ctx,[[x,y+1],[x+5,y+5],[x+10,y+6]],'#ab9271',1);
 }ctx.restore();
}
// Paint the soil as a continuous cut face beneath the sprout. The underlying
// meadow supplies its grain; the same patch of earth stays in the same place.
function soilContour(ctx){
 ctx.beginPath();ctx.moveTo(420,787);
 ctx.bezierCurveTo(551,777,655,770,749,763);
 ctx.bezierCurveTo(804,759,850,767,887,757);ctx.quadraticCurveTo(910,753,930,757);
 ctx.bezierCurveTo(974,751,1009,761,1061,758);ctx.bezierCurveTo(1152,760,1284,778,1430,789);
 ctx.lineTo(1430,983);ctx.lineTo(420,983);ctx.closePath();
}
let earthPlate;
function makeEarthPlate(meadow){
 const canvas=document.createElement('canvas');
 canvas.width=1420;canvas.height=340;
 const brush=canvas.getContext('2d');
 // Warm painted earth on top, with cooler gravel further down.
 const wash=brush.createLinearGradient(0,0,0,340);
 wash.addColorStop(0,'#a49b80');wash.addColorStop(.36,'#a09177');wash.addColorStop(.72,'#8e8274');wash.addColorStop(1,'#797770');
 brush.fillStyle=wash;brush.fillRect(0,0,1420,340);
 brush.save();brush.globalCompositeOperation='luminosity';brush.globalAlpha=.29;
 brush.drawImage(meadow,meadow.width*.46,meadow.height*.52,meadow.width*.22,meadow.height*.10,0,0,1420,340);brush.restore();
 let seed=8041;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<5800;i++){
  const x=random()*1420,y=random()*340,r=.45+random()**3*8;
  oval(brush,x,y,r,r*(.35+random()*.48),['#caba9b34','#665e5938','#b7ab922a','#dccdab52'][i%4],random()*1.9-.95);
 }
 // Ragged rootlets break the skyline of the bank. No detached inset edge.
 for(let i=0;i<110;i++){
  const x=random()*1420,y=random()*40;
  line(brush,[[x,y],[x+4,y+4],[x+8,y+6],[x+8.6,y+12]],'#c2b39166',.75);
 }
 return canvas;
}
export function drawSoilSection(ctx,view,animate=0,meadow){
 if(!view)return;
 const {root,opacity}=view;
 ctx.save();ctx.globalAlpha*=opacity;
 soilContour(ctx);ctx.clip();
 if(!earthPlate)earthPlate=makeEarthPlate(meadow);
 ctx.drawImage(earthPlate,420,741,1010,242);
 PORES.forEach(pore=>{
  line(ctx,pore.path,'#6d716bb3',2.8);
  line(ctx,pore.root,'#dfcfa7',2.6);
  pore.root.slice(0,3).forEach(([x,y],i)=>{
   const direction=pore.x<930?-1:1;
   line(ctx,[[x,y],[x+direction*6,y+4],[x+direction*(11+i),y+5+i]],'#ded2a9',1);
  });
 });
 // Roots remain visible outside the water's chosen route.
 line(ctx,[[930,756],[925,776],[932,793],[928,805],[935,820]],'#d9cca5',2.3);
 line(ctx,[[932,793],[939,800],[940,810]],'#d9cca5',1.2);
 if(root.branch!==null){
  const p=PORES[root.branch],wet=seepProgress(root),uptake=curve((root.elapsed-SEEP)/ABSORB);
  ctx.save();ctx.filter='blur(3px)';line(ctx,p.path,'#536b68a1',16,wet);ctx.restore();
  line(ctx,p.path,'#76acb2',3.7,wet);line(ctx,p.path,'#bad9cf',1.2,wet);
  line(ctx,p.root,'#b8ddd2',3.8,uptake);line(ctx,p.root,'#f2edd0',1.3,uptake);
 }
 ctx.restore();
 ctx.save();ctx.globalAlpha*=opacity;
 for(const [i,p] of PORES.entries()){
  const active=root.branch===null||root.branch===i;
  if(!active)oval(ctx,p.x,p.y,7,2.6,'#83776588');
  if(active){
   oval(ctx,p.x,p.y,12,3.3,'#8bbbc0');oval(ctx,p.x-2,p.y-.7,8,1.2,'#d4e7db');
   if(rootBeat(root)==='choose'){
    const wave=(animate*.6+i*.5)%1;
    ctx.beginPath();ctx.ellipse(p.x,p.y,13+wave*6,4+wave*2,0,0,2*Math.PI);
    ctx.strokeStyle='rgba(240,246,223,'+(1-wave)*.9+')';ctx.lineWidth=1.8;ctx.stroke();
   }
  }
 }
 ctx.restore();
}
