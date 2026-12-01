// One foreground cloud passes right-to-left. The scene cut is concealed by
// a fully opaque core, rather than by a transparent crossfade over the horse.
export const CLOUD_WIPE={start:67.6,covered:70.4,cut:70.9,reveal:71.6,end:75.4,settled:78};
const clamp=n=>Math.max(0,Math.min(1,n));
const ease=n=>(1-Math.cos(Math.PI*clamp(n)))/2;
const mix=(a,b,p)=>a+(b-a)*p;
export function cloudWipeState(t,reduced=false){
 const a=CLOUD_WIPE,active=t>a.start&&t<a.end;
 let x=1920;
 if(t<a.covered)x=mix(1920,-350,ease((t-a.start)/(a.covered-a.start)));
 else if(t<a.reveal)x=mix(-350,-850,(t-a.covered)/(a.reveal-a.covered));
 else x=mix(-850,-3000,ease((t-a.reveal)/(a.end-a.reveal)));
 return {active,x,phase:!active?'none':t<a.covered?'enter':t<a.reveal?'covered':'exit',
  alpha:reduced?(t<a.covered?ease((t-a.start)/(a.covered-a.start)):1-ease((t-a.reveal)/(a.end-a.reveal))):1};
}
export function cloudWipeShotTime(t){
 const a=CLOUD_WIPE;
 if(t<a.start||t>=a.settled)return t;
 if(t<a.cut)return Math.min(t,68.4);
 // The mountain is framed before the trailing edge starts revealing it.
 return mix(75.5,a.settled,(t-a.cut)/(a.settled-a.cut));
}
export function createCloudWipe({ctx,base,image,reduced=false}){
 const sheet=document.createElement('canvas');sheet.width=2800;sheet.height=1400;
 const c=sheet.getContext('2d');
 // Opaque interior guarantees coverage even through transparent brush texture.
 c.fillStyle='#e6edf4';c.fillRect(300,0,2200,1400);
 for(let side=0;side<2;side++)for(let i=-1;i<8;i++){
  const x=(side?2500:300)+(side?1:-1)*(20+35*Math.sin(i*2.1));
  c.beginPath();c.ellipse(x,i*210+60,180+(i%3)*22,158+(i%2)*14,0,0,Math.PI*2);c.fill();
 }
 // Feather only the silhouette. Paint detail afterward so the cloud stays drawn.
 const soft=document.createElement('canvas');soft.width=sheet.width;soft.height=sheet.height;
 const sc=soft.getContext('2d');sc.filter='blur(12px)';sc.drawImage(sheet,0,0);sc.filter='none';
 sc.globalCompositeOperation='source-atop';
 const shade=sc.createLinearGradient(0,0,0,1400);shade.addColorStop(0,'#f0f3f5');shade.addColorStop(.48,'#e5edf3');shade.addColorStop(1,'#b8cfe5');sc.fillStyle=shade;sc.fillRect(0,0,2800,1400);
 for(let i=0;i<4;i++){
  sc.save();sc.globalAlpha=.72;sc.translate(i%2?2900:-120,-360+i*390);if(i%2)sc.scale(-1,1);
  sc.drawImage(image,0,0,3050,3050*image.height/image.width);sc.restore();
 }
 sc.globalCompositeOperation='source-over';
 function render(t){
  const state=cloudWipeState(t,reduced);if(!state.active)return state;
  base();ctx.save();ctx.globalAlpha=state.alpha;
  ctx.drawImage(soft,reduced?-500:state.x,-250);ctx.restore();return state;
 }
 return {render};
}
