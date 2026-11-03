// A visitor's small river is an original visual trace, not a geographic route
// or a replacement for the family's canonical IP mark.
const clamp = n => Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0));
export const DEFAULT_WATER_PATH = Object.freeze([
  {x:683,y:510},{x:714,y:551},{x:773,y:581},{x:763,y:631},
  {x:813,y:665},{x:895,y:691},{x:912,y:726},{x:850,y:752},
].map(Object.freeze));

function clean(points) {
  const result=[];
  for(const p of Array.isArray(points)?points:[]) {
    if(!p || !Number.isFinite(p.x) || !Number.isFinite(p.y))continue;
    const last=result.at(-1);
    if(!last || Math.hypot(p.x-last.x,p.y-last.y)>1e-6)result.push({x:p.x,y:p.y});
    if(result.length>=1000)break;
  }
  return result;
}

/** Gentle corner cutting preserves a hand-drawn route and its exact ends. */
export function smoothWaterPath(points) {
  let path=clean(points);
  if(path.length<2)path=DEFAULT_WATER_PATH.map(p=>({...p}));
  for(let pass=0;pass<2;pass++) {
    const next=[path[0]];
    for(let i=0;i<path.length-1;i++) {
      const a=path[i],b=path[i+1];
      next.push({x:a.x*.75+b.x*.25,y:a.y*.75+b.y*.25},
        {x:a.x*.25+b.x*.75,y:a.y*.25+b.y*.75});
    }
    next.push(path.at(-1));path=next;
  }
  return path;
}

export function pointOnWaterPath(points, progress) {
  const path=clean(points);
  if(!path.length)return {...DEFAULT_WATER_PATH[0]};
  if(clamp(progress)===0)return {...path[0]};
  if(clamp(progress)===1)return {...path.at(-1)};
  const lengths=[0];
  for(let i=1;i<path.length;i++)lengths.push(lengths[i-1]+Math.hypot(path[i].x-path[i-1].x,path[i].y-path[i-1].y));
  const target=clamp(progress)*lengths.at(-1);
  for(let i=1;i<path.length;i++)if(lengths[i]>=target) {
    const k=(target-lengths[i-1])/Math.max(.0001,lengths[i]-lengths[i-1]);
    return {x:path[i-1].x+(path[i].x-path[i-1].x)*k,y:path[i-1].y+(path[i].y-path[i-1].y)*k};
  }
  return {...path.at(-1)};
}

function revealedPath(points,reveal) {
  const p=clamp(reveal);if(!points.length||p===0)return [];
  if(p===1)return points;
  let length=0;for(let i=1;i<points.length;i++)length+=Math.hypot(points[i].x-points[i-1].x,points[i].y-points[i-1].y);
  const target=length*p,out=[points[0]];let walked=0;
  for(let i=1;i<points.length;i++) {
    const a=points[i-1],b=points[i],d=Math.hypot(b.x-a.x,b.y-a.y);
    if(walked+d>=target) {const k=(target-walked)/Math.max(d,.0001);out.push({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k});break;}
    out.push(b);walked+=d;
  }
  return out;
}

/** Draw an already positioned river. No shadows, neon or hard glass highlights. */
export function drawWorldWaterTrace(ctx,points,{alpha=1,reveal=1,lineWidth=3}={}) {
  const path=revealedPath(points, reveal);if(path.length<2||alpha<=0)return path;
  ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
  for(const [color,width,opacity] of [['#6b91ad',lineWidth*3.2,.2],['#8eb7cd',lineWidth*1.8,.65],['#fff8e5',lineWidth,1]]) {
    ctx.save();ctx.globalAlpha*=clamp(alpha)*opacity;ctx.strokeStyle=color;ctx.lineWidth=width;
    ctx.beginPath();ctx.moveTo(path[0].x,path[0].y);
    for(let i=1;i<path.length;i++)ctx.lineTo(path[i].x,path[i].y);
    ctx.stroke();ctx.restore();
  }
  ctx.restore();return path;
}

/** Fit the SAME curve into another scene, retaining its orientation and aspect. */
export function drawWaterTrace(ctx,points,{x=0,y=0,width=160,height=100,alpha=1,reveal=1,lineWidth=3}={}) {
  const path=smoothWaterPath(points),xs=path.map(p=>p.x),ys=path.map(p=>p.y);
  const left=Math.min(...xs),top=Math.min(...ys),w=Math.max(...xs)-left,h=Math.max(...ys)-top;
  const scale=Math.min(Math.abs(width)/Math.max(w,1),Math.abs(height)/Math.max(h,1));
  const ox=x+(width-w*scale)/2,oy=y+(height-h*scale)/2;
  const mapped=path.map(p=>({x:ox+(p.x-left)*scale,y:oy+(p.y-top)*scale}));
  drawWorldWaterTrace(ctx,mapped,{alpha,reveal,lineWidth});
  return {points:mapped,tip:pointOnWaterPath(mapped,reveal)};
}
