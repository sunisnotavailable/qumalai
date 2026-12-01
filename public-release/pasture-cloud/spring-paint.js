// The light facets on the snow character before it settles.
export function frostFork(c,x,y,size,alpha=1){
 if(alpha<=0)return;
 c.save();c.globalAlpha*=alpha;c.translate(x,y);c.scale(size,size);c.rotate(-.10);
 // A sunlit facet and its shaded facet meet on each ridge. The ends
 // interrupt the shadow so the shape reads in the material of the ground.
 const arms=[
  [-.025,.015,-.86,-.59,-.76,-.15,-.29,-.49],
  [-.025,.015,.035,-1,-.32,-.58,.23,-.50],
  [-.025,.015,.79,-.54,.24,-.53,.57,-.08]
 ];
 for(const [rx,ry,tx,ty,lx,ly,hx,hy] of arms){
  c.beginPath();c.moveTo(rx,ry);c.quadraticCurveTo(lx,ly,tx,ty);
  c.lineTo(rx,ry);c.fillStyle='#64859e';c.fill();
  c.beginPath();c.moveTo(rx,ry);c.lineTo(tx,ty);c.quadraticCurveTo(hx,hy,rx,ry);
  c.fillStyle='#fff5dc';c.fill();
  c.beginPath();c.moveTo(rx,ry);c.lineTo(tx,ty);c.lineWidth=.028;c.strokeStyle='#f2f3e7';c.stroke();
 }
 c.lineCap='round';c.beginPath();c.moveTo(-.035,0);c.quadraticCurveTo(.01,.14,-.13,.24);
 c.lineWidth=.065;c.strokeStyle='#8ca8b8';c.stroke();c.restore();
}

// The retained lip is composited after the sleeping body. Only the small
// moving area is updated; adjacent painted poses share the same blade and tip.
export function createCradle(images){
 const paper=images.cradle,poses=images.edgePoses;
 const rim=document.createElement('canvas');
 rim.width=paper.width;rim.height=paper.height/2;
 const paint=rim.getContext('2d');
 paint.drawImage(paper,0,rim.height,rim.width,rim.height,0,0,rim.width,rim.height);
 const w=poses.width/8,h=poses.height/8;
 let last=-1;
 function sample(index,alpha){
  paint.globalAlpha=alpha;
  paint.drawImage(poses,(index%8)*w,Math.floor(index/8)*h,w,h,1782,452,w,h);
 }
 function drawEdge(ctx,amount){
  // Three extra poses above the resting fold supply the tiny anticipatory lift.
  const frame=Math.min(63,Math.max(0,3+amount*60));
  if(frame!==last){
   const i=Math.floor(frame),fraction=frame-i;
   paint.clearRect(1782,452,w,h);
   sample(i,1-fraction);
   if(fraction){paint.globalCompositeOperation='lighter';sample(i+1,fraction);}
   paint.globalCompositeOperation='source-over';paint.globalAlpha=1;last=frame;
  }
  ctx.drawImage(rim,-245,330,1130,335);
 }
 function drawBlade(ctx){
  ctx.drawImage(paper,0,0,rim.width,rim.height,-245,330,1130,335);
 }
 return {drawBlade,drawEdge};
}
