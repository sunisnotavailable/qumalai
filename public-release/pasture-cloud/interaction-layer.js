import {snowReady,cloudSnowReady,TIMELINE} from './journey.js';
import { subjectCount } from './pasture-lens.js';
import { hoofConversation } from './hoof-exchange.js';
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
  if(kind==='cloud')return [rendered.cloud?.target,rendered.cloud?.windTarget].filter(Boolean);
  if(kind==='meadow')return rendered.meadow?.target?[rendered.meadow.target]:[];
  if (kind === 'nourish' || kind === 'gather') return (rendered.opening?.targets || []).filter(p => p.kind === kind);
  if(kind==='snow'&&rendered.formation?.companion){
    const p=rendered.formation.companion;return [{x:p.x,y:p.y,rx:Math.max(52,p.h*.58),ry:Math.max(52,p.h*.58)}];
  }
  if (kind === 'snow' && rendered.spirit) {
    const p = rendered.spirit, [x, y] = project(rendered.camera, p.x, p.y - p.h * .5);
    const r = Math.max(52, 69 * rendered.camera.zoom);
    return [{ x, y, rx:r, ry:r }];
  }
  if (kind === 'hoof' && rendered.horse?.foot && rendered.spirit) {
    const p=rendered.spirit;
    const [x,y]=project(rendered.camera,p.x,p.y-p.h*.35);
    const [footX,footY]=project(rendered.camera,p.x,p.y+6);
    return [{x,y,footX,footY,rx:Math.max(52,64*rendered.camera.zoom),ry:Math.max(64,p.h*.7*rendered.camera.zoom)}];
  }
  return [];
}

export function invitation(s) {
  switch(s.waiting) {
    case 'nourish': return s.nourishPlay.rootWatch?'点一处水光':s.nourishPlay.ready?'松手，让水渗入根边':s.nourishPlay.blocked?'绕过石头试试':s.dragging?'':s.nourishPlay.travel>10?'从这里，继续引水':'牵住小玛曲，把水送到芽旁。';
    case 'gather': return s.gatherMistake?(s.dragging?'这次不用拖，松手后点一下':'点一下就好，同伴会自己靠近'):s.dragging?'松开手，看它回应':'点一下同伴，邀它们一起走';
    case 'pasture': return s.lens.found.length===subjectCount ? '三处都看到了，一起望向帐门。' : '移动放大镜，在有动静的地方停一停';
    case 'hoof': return '点小玛曲，发出水声';
    case 'snow': if(s.time<TIMELINE.SNOW)return cloudSnowReady(s)?'松手，陪它穿过云':s.dragging?'轻轻向下带':s.snowCloudHand?.y>15?'从这里，继续向下牵':'牵住小玛曲，轻轻向下带';
    return snowReady(s)?'松手，把它留在雪里':s.dragging?'慢慢向下，靠近雪坡':s.snowHand?.y>25?'从这里，继续牵它落下':'牵住小玛曲，放到下方雪坡';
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
    if(kind==='cloud'||kind==='meadow'){
      const label=rendered[kind]?.label;
      return label?{...label,hot:targets.some(p=>insideTarget(hover,p)),targets}:null;
    }
    if(rendered.culture?.lensLabel) return rendered.culture.lensLabel;
    if(!kind||kind==='meadow'||kind==='cloud') return null;
    base();ctx.save();
    const hot=targets.some(p=>insideTarget(hover,p));
    const pulse=reduced ? .4 : .5+.5*Math.sin(a*1.8);
    const strength=.4+.2*pulse+(hot?.24:0)+attention*.2;
    let target=targets.find(p=>insideTarget(hover,p))||targets[0];
    if(kind==='gather')target=(s.dragging||s.gatherMistake?null:targets.find(p=>insideTarget(hover,p)))||targets.find(p=>p.index===s.gatherChoice)||targets[0];
    let anchor;
    if(kind==='pasture') {
      if (s.pastureIdle >= 2.8 && !s.lens.dwell) anchor = {x:755, y:730};
    } else if(target) {
      anchor={x:target.x,y:target.y+target.ry+34};
      if(kind==='gather') {
        const tap=reduced?0:Math.max(0,Math.sin(a*2.1))**6;
        if(!s.dragging){
          ellipse(target.x,target.y+target.ry*.7,22-6*tap,8-2*tap,strength,2);
        }
        anchor={x:target.x,y:target.y-target.ry-45};
      } else if(kind==='hoof') {
        const phase=hoofConversation(rendered.horse.score);
        if(phase==='invite'||phase==='playing'){
          ellipse(target.footX,target.footY,39+6*pulse,11+2*pulse,.8,2.4);
          ellipse(target.footX,target.footY,55+8*pulse,16+2*pulse,.3,1.2);
        }
        const text=phase==='invite'?'点小玛曲，发出水声':phase==='playing'?'再点一下，或停手听它回答':phase==='listening'?'神驹听到了…':'听，它在回应你的节奏';
        const at=(phase==='answer'||phase==='listening')?project(rendered.camera,rendered.horse.foot.x,rendered.horse.foot.y):[target.footX,target.footY];
        anchor={x:at[0],y:at[1]+48,text};
      } else if(kind==='snow') {
        const guide=rendered.snowGuide;
        if(guide){
          const [gx,gy]=project(rendered.camera,guide.x,guide.y);
          ctx.save();ctx.font='15px "Songti SC",serif';ctx.textAlign='center';ctx.fillStyle='#355b77';ctx.shadowColor='#fff8df';ctx.shadowBlur=9;
          ctx.fillText(guide.label,gx,gy+55);ctx.restore();
        }
        // Leave the space between the snowflake and the mountainside clear.
        // A short arc rests under it like a hand and disappears on contact.
        if(!s.dragging) {
          const radius=target.rx*.86;
          ctx.save();ctx.globalAlpha=strength;ctx.lineWidth=2;
          ctx.strokeStyle='#eff5ec';ctx.shadowColor='#4b7190';ctx.shadowBlur=3;
          ctx.beginPath();ctx.arc(target.x,target.y,radius,.29*Math.PI,.71*Math.PI);ctx.stroke();ctx.restore();
        }
        // Keep the invitation below the actual cloud companion, so the
        // scientific crystal cannot be mistaken for the drag target.
        // The companion target already follows the pointer in story space.
        anchor=rendered.formation?.companion
          ? {x:target.x,y:target.y+target.ry+18}
          : {x:target.x+target.rx+165,y:target.y-12};
      } else {
        for(const p of targets) {
          if(kind==='nourish')continue;
          ellipse(p.x,p.y,p.rx*.86,p.ry*.86,strength*(s.dragging?.35:1));
        }
        if(kind==='nourish'){if(s.nourishPlay.rootWatch)anchor={x:(targets[0].x+targets.at(-1).x)/2,y:target.y-55};else if(s.dragging)anchor=null;else anchor={x:target.x,y:target.y+target.ry+15};}
      }
    }
    ctx.restore();
    return anchor ? { ...anchor, text:anchor.text||invitation(s), hot, targets } : null;
  }
  return {render};
}
