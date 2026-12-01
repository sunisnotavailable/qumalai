// Working coordinates match the original 835 × 470 illustration. Both the
// magnifier and the game use this contact point on the painted upper lip.
const origin={x:524,y:321};
const root={x:575,y:375};
export const MOUTH_WORLD={x:origin.x*1600/835,y:origin.y*900/470,r:18};
const mix=(a,b,u)=>a+(b-a)*u;
const rise=(t,a,b)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u);};
const paper=new WeakMap();

export function bitePose(t){
 const chew=t<=1.36?0:Math.sin((t-1.36)*Math.PI*2/.64)**2*(1-rise(t,2.33,2.8));
 const open=rise(t,.12,.52)*(1-rise(t,.72,.97))+.55*chew;
 return {open,join:rise(t,.10,.64),tear:rise(t,1.03,1.45),swallow:rise(t,1.18,2.55)};
}
function cleanedPlate(image){
 if(paper.has(image))return paper.get(image);
 const plate=document.createElement('canvas');plate.width=1670;plate.height=940;
 const c=plate.getContext('2d');c.scale(2,2);c.drawImage(image,0,0,835,470);
 // Replace only the two already painted grass tips. The mouth must be empty
 // until the player's blade arrives. A soft mask keeps the meadow grain.
 const grass=document.createElement('canvas');grass.width=154;grass.height=88;
 const patch=grass.getContext('2d');patch.scale(2,2);
 patch.drawImage(plate,1118,634,154,88,0,0,77,44);
 patch.globalCompositeOperation='destination-in';patch.filter='blur(1px)';
 patch.fillStyle='#fff';patch.beginPath();patch.moveTo(1,35);
 patch.quadraticCurveTo(13,10,26,6);patch.quadraticCurveTo(41,7,49,3);
 patch.quadraticCurveTo(63,13,73,37);patch.lineTo(60,37);
 patch.quadraticCurveTo(51,23,42,16);patch.quadraticCurveTo(29,12,23,19);
 patch.lineTo(14,40);patch.closePath();patch.fill();
 c.drawImage(grass,487,317,77,44);
 // Preserve the original curved upper lip. Its cream underside moves during chewing.
 c.fillStyle='#e8d4b5';c.beginPath();c.moveTo(505,315);c.quadraticCurveTo(517,325,529,322);
 c.quadraticCurveTo(521,331,510,324);c.closePath();c.fill();
 paper.set(image,plate);return plate;
}
function curveBlade(ctx,base,tip,width,colour){
 const cx=mix(base.x,tip.x,.48)+5,cy=mix(base.y,tip.y,.55);
 ctx.fillStyle=colour;ctx.beginPath();ctx.moveTo(base.x-width*.45,base.y);
 ctx.quadraticCurveTo(cx-width,cy,tip.x,tip.y);
 ctx.quadraticCurveTo(cx+width*.5,cy,base.x+width*.45,base.y);ctx.fill();
}
export function drawBite(ctx,image,t,blade,{highlight=false,offering=false}={}){
 const plate=cleanedPlate(image),p=bitePose(t);
 ctx.drawImage(plate,0,0,835,470);
 // Keep the entire illustration fixed. Only the lower lip opens to the blade.
 const {x,y}=origin;
 const distance=Math.hypot(blade.x-x,blade.y-y);
 const anticipation=offering ? .72*(1-rise(distance,2,29))*(1-rise(t,.55,.79)) : 0;
 const gape=6.8*Math.max(anticipation,p.open);
 // Open the narrow dark inside of the mouth under the original upper lip.
 // The lower jaw rotates down; the cheek and forehead hold their shape.
 if(gape>.07){
  ctx.fillStyle='#ead8bb';ctx.beginPath();ctx.moveTo(x-18,y-7);
  ctx.bezierCurveTo(x-12,y+1,x+1,y+3,x+10,y-4);
  ctx.quadraticCurveTo(x+8,y+5+gape,x-2,y+6+gape);
  ctx.quadraticCurveTo(x-12,y+7+gape*.4,x-18,y-7);ctx.fill();
  ctx.fillStyle='#645341';ctx.beginPath();ctx.moveTo(x-16,y-7);
  ctx.quadraticCurveTo(x-6,y+5,x+9,y-4);
  ctx.quadraticCurveTo(x+1,y+2+gape,x-5,y+gape);
  ctx.quadraticCurveTo(x-12,y-2,x-16,y-7);ctx.fill();
 }
 // Tuck the tapered point just inside the dark lip; its last painterly
 // pixels otherwise disappear against the cream chin before contact.
 const lipPoint={x:x-3,y:y-.9+.15*gape};
 const settle=offering&&distance<.5?1:p.join;
 const tip={x:mix(blade.x,lipPoint.x,settle),y:mix(blade.y,lipPoint.y,settle)};
 const recoil=Math.exp(-Math.max(0,t-1.08)*5)*Math.sin(Math.max(0,t-1.08)*18);
 const stemTip={x:mix(tip.x,root.x-9,p.tear)+4*recoil,
   y:mix(tip.y,root.y-22,p.tear)};
 curveBlade(ctx,root,stemTip,3.4,highlight?'#9caa65':'#839252');
 if(p.tear>0 && p.swallow<1){
   const len=(1-p.swallow)*22;
   curveBlade(ctx,{x:x+len*.78,y:y+len},lipPoint,2.5*(1-p.swallow),'#788549');
 }
}
