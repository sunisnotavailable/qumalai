import { subjectCount } from './pasture-lens.js';
import { HINT_AFTER } from './hoof-exchange.js';
// One geometry source for invitations, hover and pointer admission. Coordinates
// are in the 1600 x 900 story frame, not device pixels.
export function cloudTapPosition(p, cloud) {
  const dx=cloud.endX-cloud.x, dy=cloud.endY-cloud.y;
  const length=dx*dx+dy*dy;
  return length ? Math.max(0,Math.min(1,((p.x-cloud.x)*dx+(p.y-cloud.y)*dy)/length)) : 0;
}

export function insideTarget(p,target) {
  if (!p || !target || !Number.isFinite(p.x) || !Number.isFinite(p.y)) return false;
  const u=target.endX==null ? 0 : cloudTapPosition(p,target);
  const x=target.x+((target.endX ?? target.x)-target.x)*u;
  const y=target.y+((target.endY ?? target.y)-target.y)*u;
  return ((p.x-x)/target.rx)**2+((p.y-y)/target.ry)**2<=1;
}

export function interactionTargets(rendered, kind, project) {
  if (!kind) return [];
  if (kind === 'nourish' || kind === 'gather') return (rendered.opening?.targets || []).filter(p => p.kind === kind);
  if (kind === 'wake') return [rendered.finale?.traceTarget, rendered.finale?.wakeTarget].filter(Boolean);
  if (kind === 'snow' && rendered.spirit) {
    const p = rendered.spirit, [x, y] = project(rendered.camera, p.x, p.y - p.h * .5);
    const r = Math.max(52, 69 * rendered.camera.zoom);
    return [{ x, y, rx:r, ry:r }];
  }
  if (kind === 'hoof' && rendered.horse?.foot && rendered.spirit) {
    const p=rendered.spirit, foot=rendered.horse.foot;
    const [x,y]=project(rendered.camera,p.x+12,p.y+6);
    const [endX,endY]=project(rendered.camera,foot.x,foot.y);
    return [{x,y,endX,endY,rx:96*rendered.camera.zoom,ry:68*rendered.camera.zoom}];
  }
  return [];
}

export function invitation(s) {
  switch(s.waiting) {
    case 'nourish': return s.dragging ? '松手，让水沿着你画的路流淌' : '从小玛曲出发，画一条水路';
    case 'gather': return '轻触一颗水滴，邀它们同行';
    case 'pasture': return s.lens.found.length===subjectCount ? '三处都看到了，一起望向帐门。' : '移动放大镜，在有动静的地方停一停';
    case 'hoof': return '敲敲这片云，听它怎么答';
    case 'snow': return s.dragging ? '松开手，让它轻轻落下' : '托住小玛曲，往下送一送';
    case 'wake': return s.wakeHolding ? '晨光正沿水纹流向它' : s.wakeWarmth > 0 ? '这份水光还在，继续按住' : '按住水纹，让晨光流向它';
    default: return '';
  }
}

export function createInteractionLayer({ctx, base, project, reduced}) {
  function ellipse(x,y,rx,ry,alpha,line=1.6) {
    ctx.save(); ctx.globalAlpha *= alpha; ctx.lineWidth = line;
    ctx.strokeStyle='#f9f5df'; ctx.shadowColor='#315e84';ctx.shadowBlur=3;
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.stroke();ctx.restore();
  }
  function render(rendered,s,a,hover,attention=0) {
    const kind=s.waiting,targets=interactionTargets(rendered,kind,project);
    if(s.paused || s.ended) return null;
    if(rendered.culture?.lensLabel) return rendered.culture.lensLabel;
    if(!kind) return null;
    base();ctx.save();
    const hot=targets.some(p=>insideTarget(hover,p));
    const pulse=reduced ? .4 : .5+.5*Math.sin(a*1.8);
    const strength=.4+.2*pulse+(hot?.24:0)+attention*.2;
    let target=targets.find(p=>insideTarget(hover,p))||targets[0];
    let anchor;
    if(kind==='pasture') {
      if (s.pastureIdle >= 2.8 && !s.lens.dwell) anchor = {x:755, y:730};
    } else if(target) {
      anchor={x:target.x,y:target.y+target.ry+34};
      if(kind==='wake') {
        const points=rendered.finale?.waterTrace?.points;
        const first=points?.[0];
        const [x,y]=first ? project(rendered.finale.camera,first.x,first.y) : [target.x,target.y];
        ellipse(x,y,19+3*pulse,12+2*pulse,strength,s.wakeHolding?2.6:1.5);
        anchor={x:target.x,y:target.y+target.ry+32};
      } else if(kind==='hoof') {
        anchor = null;
        if ((s.hoofClock>=HINT_AFTER || attention>.15) && !s.hoofResponses) {
          anchor={x:target.x+32,y:target.y+36};
        }
      } else if(kind==='snow') {
        // Leave the space between the snowflake and the mountainside clear.
        // A short arc rests under it like a hand and disappears on contact.
        if(!s.dragging) {
          const radius=target.rx*.86;
          ctx.save();ctx.globalAlpha=strength;ctx.lineWidth=2;
          ctx.strokeStyle='#eff5ec';ctx.shadowColor='#4b7190';ctx.shadowBlur=3;
          ctx.beginPath();ctx.arc(target.x,target.y,radius,.29*Math.PI,.71*Math.PI);ctx.stroke();ctx.restore();
        }
        anchor={x:target.x+target.rx+108,y:target.y+9};
      } else {
        for(const p of targets) {
          ellipse(p.x,p.y,p.rx*.86,p.ry*.86,strength*(s.dragging?.35:1));
        }
        if(kind==='nourish'&&s.dragging) anchor={x:target.x,y:target.y-target.ry-35};
      }
    }
    ctx.restore();
    return anchor ? { ...anchor, text:invitation(s), hot, targets } : null;
  }
  return {render};
}
