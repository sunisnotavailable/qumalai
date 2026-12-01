const clamp=v=>Math.max(0,Math.min(1,v));
const smooth=v=>{v=clamp(v);return v*v*(3-2*v);};

// One continuous deformation field for the existing body painting. Adjacent
// triangles share the same vertices, including where legs meet the torso.
export function bodyVertex(x,y,phase,stride,lift,settle){
 const centers=[42,155,289,371],beats=[0,Math.PI,Math.PI+.65,.65];
 const offsets=beats.map((beat,i)=>{
  const a=phase+beat,up=Math.max(0,Math.cos(a));
  return [12*stride*Math.sin(a)+(i===2?3*lift:0),-11*stride*up*up-settle-(i===2?20*lift:0)];
 });
 let left=0;while(left<2&&x>centers[left+1])left++;
 const u=smooth((x-centers[left])/(centers[left+1]-centers[left]));
 const weight=smooth((y-144)/(269-144));
 const dx=offsets[left][0]*(1-u)+offsets[left+1][0]*u;
 const dy=offsets[left][1]*(1-u)+offsets[left+1][1]*u;
 return [x+dx*weight,y+dy*weight];
}

export function drawHorseBody(ctx,image,rect,phase,stride,lift,settle){
 const [sx,sy,sw,sh]=rect;
 // The torso stays uncut. Below it, a shared mesh bends into the four legs.
 ctx.drawImage(image,sx,sy,sw,144*sh/327,0,0,400,144);
 const rows=[144,170,196,222,246,269,298,327],cols=20;
 function triangle(src,dst){
  const [a,b,c]=src,[p,q,r]=dst;
  const den=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);
  const aa=((q[0]-p[0])*(c[1]-a[1])-(r[0]-p[0])*(b[1]-a[1]))/den;
  const cc=((r[0]-p[0])*(b[0]-a[0])-(q[0]-p[0])*(c[0]-a[0]))/den;
  const bb=((q[1]-p[1])*(c[1]-a[1])-(r[1]-p[1])*(b[1]-a[1]))/den;
  const dd=((r[1]-p[1])*(b[0]-a[0])-(q[1]-p[1])*(c[0]-a[0]))/den;
  ctx.save();ctx.beginPath();
  // Subpixel overlap prevents Canvas clip antialiasing from drawing a crack.
  const mid=[(p[0]+q[0]+r[0])/3,(p[1]+q[1]+r[1])/3];
  dst.forEach((v,i)=>{const len=Math.hypot(v[0]-mid[0],v[1]-mid[1]),k=(len+.55)/len;
   const x=mid[0]+(v[0]-mid[0])*k,y=mid[1]+(v[1]-mid[1])*k;i?ctx.lineTo(x,y):ctx.moveTo(x,y);
  });ctx.closePath();ctx.clip();
  ctx.transform(aa,bb,cc,dd,p[0]-aa*a[0]-cc*a[1],p[1]-bb*a[0]-dd*a[1]);
  ctx.drawImage(image,sx,sy,sw,sh,0,0,400,327);ctx.restore();
 }
 for(let j=0;j<rows.length-1;j++)for(let i=0;i<cols;i++){
  const a=[i*20,rows[j]],b=[(i+1)*20,rows[j]],c=[(i+1)*20,rows[j+1]],d=[i*20,rows[j+1]];
  const p=[a,b,c,d].map(v=>bodyVertex(...v,phase,stride,lift,settle));
  triangle([a,b,c],[p[0],p[1],p[2]]);triangle([a,c,d],[p[0],p[2],p[3]]);
 }
}
