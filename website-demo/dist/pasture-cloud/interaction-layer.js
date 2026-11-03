// One geometry source for invitations, hover and pointer admission. Coordinates
// are in the 1600 x 900 story frame, not device pixels.
export const insideTarget = (p, target) => !!p && !!target
  && Number.isFinite(p.x) && Number.isFinite(p.y)
  && ((p.x - target.x) / target.rx) ** 2 + ((p.y - target.y) / target.ry) ** 2 <= 1;

export function interactionTargets(rendered, kind, project) {
  if (!kind) return [];
  if (kind === 'nourish' || kind === 'gather') return (rendered.opening?.targets || []).filter(p => p.kind === kind);
  if (kind === 'wake') return [rendered.finale?.traceTarget, rendered.finale?.wakeTarget].filter(Boolean);
  if (kind === 'snow' && rendered.spirit) {
    const p = rendered.spirit, [x, y] = project(rendered.camera, p.x, p.y - p.h * .5);
    const r = Math.max(52, 69 * rendered.camera.zoom);
    return [{ x, y, rx:r, ry:r }];
  }
  if (kind === 'hoof' && rendered.horse) {
    const h = rendered.horse, [x,y] = project(rendered.camera, h.x, h.y - 180);
    return [{x,y,rx:210 * rendered.camera.zoom,ry:205 * rendered.camera.zoom}];
  }
  return [];
}

export function invitation(s) {
  switch(s.waiting) {
    case 'nourish': return s.dragging ? '松手，让水沿着你画的路流淌' : '从小玛曲出发，画一条水路';
    case 'gather': return '轻触一颗水滴，邀它们同行';
    case 'pasture': return s.dragging ? '水与岸边的生活，一起展开' : '左右拖动，看看岸边的生活';
    case 'hoof': return s.hoofSettling ? '它听见了，一起前行' : s.hoofPulse > .2 ? '水光回应了马蹄' : s.hoofResponses ? '再轻轻回应它' : '点击神驹，回应马蹄';
    case 'snow': return s.dragging ? '松手，让雪继续落下' : '按住雪晶，向下轻带';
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
    if(!kind || s.paused || s.ended) return null;
    base();ctx.save();
    const hot=targets.some(p=>insideTarget(hover,p));
    const pulse=reduced ? .4 : .5+.5*Math.sin(a*1.8);
    const strength=.4+.2*pulse+(hot?.24:0)+attention*.2;
    let target=targets.find(p=>insideTarget(hover,p))||targets[0];
    let anchor;
    if(kind==='pasture') {
      anchor={x:790,y:660};
      if(!s.dragging) {
        ctx.strokeStyle='#fff9e5';ctx.lineWidth=1.8;ctx.globalAlpha=.7;
        ctx.beginPath();ctx.moveTo(650,645);ctx.bezierCurveTo(725,620,855,670,930,645);ctx.stroke();
        for(const [x,dir] of [[650,-1],[930,1]]){ctx.beginPath();ctx.moveTo(x-dir*10,639);ctx.lineTo(x,645);ctx.lineTo(x-dir*10,651);ctx.stroke();}
      }
    } else if(target) {
      anchor={x:target.x,y:target.y+target.ry+34};
      if(kind==='wake') {
        const points=rendered.finale?.waterTrace?.points;
        const first=points?.[0];
        const [x,y]=first ? project(rendered.finale.camera,first.x,first.y) : [target.x,target.y];
        ellipse(x,y,19+3*pulse,12+2*pulse,strength,s.wakeHolding?2.6:1.5);
        anchor={x:target.x,y:target.y+target.ry+32};
      } else if(kind==='hoof') {
        const response=s.hoofPulse||0;
        ellipse(target.x,target.y+target.ry*.82,68+response*70,11+response*15,strength*(1-response*.5),1.6+response);
        anchor={x:target.x,y:target.y+target.ry+20};
      } else {
        for(const p of targets) {
          const factor=kind==='snow'?.94:.86;
          ellipse(p.x,p.y,p.rx*factor,p.ry*factor,strength*(s.dragging?.35:1));
        }
        if(kind==='snow'&&!s.dragging) {
          ctx.save();ctx.globalAlpha=.62;ctx.strokeStyle='#547e9f';ctx.lineWidth=1.5;ctx.setLineDash([2,7]);
          ctx.beginPath();ctx.moveTo(target.x,target.y+target.ry+8);ctx.quadraticCurveTo(target.x-14,target.y+target.ry+44,target.x,target.y+target.ry+86);ctx.stroke();ctx.restore();
          const p=reduced?.5:(a*.35)%1;
          ellipse(target.x-8*Math.sin(p*Math.PI),target.y+target.ry+8+p*78,3,3,.7*(1-p));
          anchor={x:target.x+170,y:target.y+target.ry+44};
        }
        if(kind==='nourish'&&s.dragging) anchor={x:target.x,y:target.y-target.ry-35};
      }
    }
    ctx.restore();
    return anchor ? { ...anchor, text:invitation(s), hot, targets } : null;
  }
  return {render};
}
