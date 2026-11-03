// Snow is another region of the same painted world, not a full-screen video cut.
// The one river mark is retained through condensation, falling and the snowfield.
import { drawWaterTrace } from './water-trace.js';

export function createSnowScene({ctx,images,ease,seg,mix}) {
  const terrain=document.createElement('canvas');
  terrain.width=images.snowfield.width;terrain.height=images.snowfield.height;
  const tc=terrain.getContext('2d');tc.drawImage(images.snowfield,0,0);
  tc.globalCompositeOperation='destination-in';
  const edge=tc.createLinearGradient(0,0,terrain.width,0);
  edge.addColorStop(0,'#0000');edge.addColorStop(.13,'#000');edge.addColorStop(.91,'#000');edge.addColorStop(1,'#0000');
  tc.fillStyle=edge;tc.fillRect(0,0,terrain.width,terrain.height);
  const maiden=document.createElement('canvas');maiden.width=images.maiden.width;maiden.height=images.maiden.height;
  const mc=maiden.getContext('2d');mc.drawImage(images.maiden,0,0);
  mc.globalCompositeOperation='destination-in';const hem=mc.createLinearGradient(0,0,0,maiden.height);
  hem.addColorStop(0,'#000');hem.addColorStop(.78,'#000');hem.addColorStop(1,'#0000');mc.fillStyle=hem;mc.fillRect(0,0,maiden.width,maiden.height);
  // Runtime depth compositing: painted dark ridges occlude the new snow lines.
  const ink=document.createElement('canvas'),rockMask=document.createElement('canvas');
  ink.width=rockMask.width=terrain.width;ink.height=rockMask.height=terrain.height;
  const ic=ink.getContext('2d'),rc=rockMask.getContext('2d',{willReadFrequently:true});
  rc.drawImage(images.snowfield,0,0);const rock=rc.getImageData(0,0,rockMask.width,rockMask.height);
  for(let i=0;i<rock.data.length;i+=4){const snow=Math.max(0,Math.min(1,(rock.data[i]-.72*rock.data[i+2]+10)/65));rock.data[i+3]=Math.round(255*(1-snow));}
  rc.putImageData(rock,0,0);

  function position(t,p,ambient){
    if(t<=68)return p;
    const approach=ease(t,68,79),settle=ease(t,79,88),fall=seg(t,96,106);
    return {x:mix(mix(p.x,3000,approach),3050,settle)+70*fall,
      y:mix(mix(p.y,-285,approach),-302.5,settle)+350*fall+Math.sin(ambient*.85)*2*(1-fall),h:95};
  }
  function landscape(t){
    if(t<=64)return;
    ctx.save();ctx.globalAlpha=ease(t,64,74);ctx.drawImage(terrain,1800,-900,3200,3200*terrain.height/terrain.width);ctx.restore();
  }
  function snowSpirit(t,ambient){
    const alpha=ease(t,76,83)*(1-ease(t,112,121));if(alpha<=0)return;
    // The broad hem is anchored in the slope while the upper body breathes.
    const x=2920,y=-510,w=910,h=w*maiden.height/maiden.width;
    ctx.save();ctx.globalAlpha=alpha;
    ctx.translate(x,y+h);ctx.scale(1,1+Math.sin(ambient*.6)*.003);
    ctx.drawImage(maiden,0,-h,w,h);
    ctx.restore();
  }
  function mark(x,y,size,alpha=1,shape=0,paint=ctx){
    paint.save();paint.translate(x,y);paint.scale(size,size*.88);paint.globalAlpha*=alpha;
    paint.lineCap='round';paint.lineJoin='round';
    const m=(a,b)=>mix(a,b,shape);const path=new Path2D();
    path.moveTo(m(5,18),m(-22,-35));path.bezierCurveTo(m(-27,-12),m(-24,-34),m(-29,-32),m(-2,-14),m(-5,-1),m(1,-10));path.bezierCurveTo(m(25,32),m(5,-7),m(27,33),m(25,18),m(-5,-18),m(25,32));
    // A soft blue underpaint keeps the ivory river legible on white snow.
    paint.strokeStyle='#7296b8';paint.lineWidth=m(9,1.75);paint.globalAlpha*=m(.36,.2);paint.stroke(path);
    paint.globalAlpha=alpha;paint.strokeStyle='#fffbed';paint.lineWidth=m(5.4,1.25);
    paint.stroke(path);paint.restore();
  }
  function crystal(p,t,ambient){
    if(t<88||t>=111)return;
    const grow=ease(t,88,95),land=ease(t,106,110),cx=p.x,cy=p.y-p.h*.5;
    ctx.save();ctx.translate(cx,cy);ctx.globalAlpha=grow*(1-land);
    ctx.rotate(Math.sin(ambient*.55)*.035*(1-seg(t,96,106)));
    ctx.lineCap='round';ctx.lineJoin='round';
    // A matte blue ice core holds the family's ivory mark on the bright slope.
    // The crystal remains one scene object, rather than a floating line icon.
    const halo=ctx.createRadialGradient(0,0,12,0,0,79);
    halo.addColorStop(0,'rgba(190,221,242,.54)');halo.addColorStop(1,'rgba(190,221,242,0)');
    ctx.fillStyle=halo;ctx.fillRect(-80,-80,160,160);
    ctx.beginPath();for(let i=0;i<6;i++){const angle=i*Math.PI/3-Math.PI/2,x=Math.cos(angle)*38,y=Math.sin(angle)*42;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.closePath();
    ctx.fillStyle='rgba(123,173,211,.74)';ctx.fill();ctx.strokeStyle='#e7f1f4';ctx.lineWidth=2.2;ctx.stroke();
    for(const [color,width] of [['#688eae',5],['#fffbed',2.8]]){
      ctx.strokeStyle=color;ctx.lineWidth=width;
      for(let i=0;i<6;i++){
        ctx.save();ctx.rotate(i*Math.PI/3);const r=32+28*grow;
        ctx.beginPath();ctx.moveTo(0,-30);ctx.lineTo(0,-r);
        ctx.moveTo(-9,-r+9);ctx.lineTo(0,-r+18);ctx.lineTo(9,-r+9);ctx.stroke();ctx.restore();
      }
    }
    ctx.restore();
    if(t<106)mark(cx,cy,.82,ease(t,88,91));
  }
  function mountainMark(t,s={}){
    if(t<106)return;
    const p=ease(t,107.4,120),x=mix(3120,3250,p),y=mix(0,-24,p),size=mix(.82,11,p);
    // Exactly the same path grows into the slope; it never blinks into a second icon.
    ic.resetTransform();ic.globalAlpha=1;ic.globalCompositeOperation='source-over';ic.clearRect(0,0,ink.width,ink.height);
    ic.save();ic.scale(ink.width/3200,ink.width/3200);ic.translate(-1800,900);
    mark(x,y,size,mix(1,.75,p),p,ic);
    // Thin tributary snow lines echo the central mark after the landing is readable.
    ic.save();ic.globalAlpha=.38*ease(t,111,119);ic.strokeStyle='#fffbed';ic.lineWidth=4;ic.lineCap='round';
    const paths=[[[2990,-75],[2860,-150],[2850,-250],[2750,-285]],[[3390,100],[3510,180],[3590,170],[3680,240]],[[3180,-230],[3210,-340],[3320,-350],[3360,-435]]];
    for(let i=0;i<paths.length;i++){
      const a=ease(t,111+i,119+i);ic.setLineDash([700*a,800]);const q=paths[i];ic.beginPath();ic.moveTo(...q[0]);ic.bezierCurveTo(...q[1],...q[2],...q[3]);ic.stroke();
    }
    ic.restore();
    // The visitor's first water route remains a tributary of the family's mark.
    // It is not substituted for the canonical IP motif or a real glacier map.
    const inheritance=ease(t,110.5,119);
    if(inheritance>0)drawWaterTrace(ic,s.waterPath,{
      x:3380,y:-220,width:275,height:245,alpha:.84*inheritance,
      reveal:ease(t,110.5,119),lineWidth:6,
    });
    ic.restore();ic.globalCompositeOperation='destination-out';ic.globalAlpha=.58*ease(t,109,118);ic.drawImage(rockMask,0,0);
    ctx.drawImage(ink,1800,-900,3200,3200*ink.height/ink.width);
  }
  function companions(t,ambient){
    const alpha=ease(t,91,96)*(1-ease(t,108,113));if(alpha<=0)return;
    ctx.save();ctx.strokeStyle='#fffbed';ctx.lineWidth=2.2;ctx.lineCap='round';ctx.globalAlpha=alpha*.65;
    for(let i=0;i<13;i++){
      const f=seg(t,96+i*.1,107+i*.15),x=2750+(i*157)%1050+Math.sin(ambient*.5+i)*9,y=-480+(i*59)%250+f*440;
      const r=4+(i%3)*2;ctx.beginPath();for(let a=0;a<3;a++){const angle=a*Math.PI/3,dx=Math.cos(angle)*r,dy=Math.sin(angle)*r;ctx.moveTo(x-dx,y-dy);ctx.lineTo(x+dx,y+dy);}ctx.stroke();
    }
    ctx.restore();
  }
  return {position,landscape,snowSpirit,crystal,mountainMark,companions};
}
