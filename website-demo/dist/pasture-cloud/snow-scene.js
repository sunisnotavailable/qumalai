// Snow is another region of the same painted world, not a full-screen video cut.
// The one river mark is retained through condensation, falling and the snowfield.
import { drawWorldWaterTrace, smoothWaterPath } from './water-trace.js';

export const SNOW_REST = Object.freeze({x:3050,y:-350});
const LAND = Object.freeze({x:3120,y:0});

// The two ends match the ice-core drawing below, in world units.
const markScale=.82, markHeight=markScale*.88;
const north={x:5*markScale,y:-22*markHeight},south={x:-5*markScale,y:25*markHeight};
function slopeCurve(start,segments){
  const points=[start];
  for(const [cx,cy,dx,dy,x,y] of segments){
    const a=points.at(-1);
    for(let i=1;i<=32;i++){
      const u=i/32,v=1-u;
      points.push({x:v*v*v*a.x+3*v*v*u*cx+3*v*u*u*dx+u*u*u*x,
        y:v*v*v*a.y+3*v*v*u*cy+3*v*u*u*dy+u*u*u*y});
    }
  }
  return points;
}
// The first stroke leaves the lower tip with the very same leftward tangent.
const mainSlope=slopeCurve(south,[[-49,south.y,-86,60,-154,64],[-250,70,-278,139,-388,153],[-460,163,-490,195,-552,209]]);
const lowerFork=slopeCurve({x:-154,y:64},[[-179,90,-150,108,-183,139],[-208,163,-237,183,-241,207]]);
const farSlope=slopeCurve(north,[[43,-14,80,-56,137,-52],[205,-48,245,-4,308,1],[363,4,403,33,465,65]]);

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
  const textureScale=terrain.width/3200, bounds={x:LAND.x-595,y:LAND.y-310,w:1120,h:615};
  ink.width=rockMask.width=Math.ceil(bounds.w*textureScale);ink.height=rockMask.height=Math.ceil(bounds.h*textureScale);
  const ic=ink.getContext('2d'),rc=rockMask.getContext('2d',{willReadFrequently:true});
  rc.drawImage(images.snowfield,-(bounds.x-1800)*textureScale,-(bounds.y+900)*textureScale);
  const rock=rc.getImageData(0,0,rockMask.width,rockMask.height);
  for(let i=0;i<rock.data.length;i+=4){const snow=Math.max(0,Math.min(1,(rock.data[i]-.72*rock.data[i+2]+10)/65));rock.data[i+3]=Math.round(255*(1-snow));}
  rc.putImageData(rock,0,0);

  function position(t,p,ambient,s={}){
    if(t<=68)return p;
    const h=95,bob=Math.sin(ambient*.85)*2;
    if(t<96){
      const approach=ease(t,68,79),settle=ease(t,79,88);
      return {x:mix(mix(p.x,3000,approach),SNOW_REST.x,settle),
        y:mix(mix(p.y,-285,approach),SNOW_REST.y+h/2,settle)+bob,h};
    }
    const hand=s.snowHand, hold=ease(t,96,103), fall=seg(t,hand?96:103,106);
    const x=SNOW_REST.x+(hand?hand.x:16*hold),y=SNOW_REST.y+(hand?hand.y:53*hold+bob*(1-hold));
    return {x:mix(x,LAND.x,fall*(2-fall)),y:mix(y,LAND.y,fall*(.32+.68*fall))+h/2,h};
  }
  function landscape(t){
    if(t<=64)return;
    ctx.save();ctx.globalAlpha=ease(t,64,74);ctx.drawImage(terrain,1800,-900,3200,3200*terrain.height/terrain.width);ctx.restore();
  }
  function snowSpirit(t,ambient){
    const alpha=ease(t,76,83)*(1-ease(t,107,115.5));if(alpha<=0)return;
    // The broad hem is anchored in the slope while the upper body breathes.
    const x=2920,y=-510,w=910,h=w*maiden.height/maiden.width;
    ctx.save();ctx.globalAlpha=alpha;
    ctx.translate(x,y+h);ctx.scale(1,1+Math.sin(ambient*.6)*.003);
    ctx.drawImage(maiden,0,-h,w,h);
    ctx.restore();
  }
  const markPath=new Path2D();
  markPath.moveTo(5,-22);markPath.bezierCurveTo(-27,-24,-29,-2,-5,1);markPath.bezierCurveTo(25,5,27,25,-5,25);
  function mark(x,y,alpha){
    ctx.save();ctx.translate(x,y);ctx.scale(markScale,markHeight);ctx.globalAlpha*=alpha;
    ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=10;ctx.strokeStyle='rgba(92,135,170,.58)';ctx.stroke(markPath);
    ctx.lineWidth=5.4;ctx.strokeStyle='#fffbed';ctx.stroke(markPath);ctx.restore();
  }
  function crystal(p,t){
    if(t<88||t>=154)return;
    const cx=p.x,cy=p.y-p.h*.5;
    if(t>=109){mark(cx,cy,1);return;}
    const grow=ease(t,88,95),press=ease(t,106,106.52),melt=ease(t,106.3,108.6);
    if(press>0){
      // A shaded hollow and its downhill lip press into the painted slope.
      ctx.save();ctx.translate(cx,cy+9);ctx.rotate(-.17);ctx.scale(1,.28);
      ctx.globalAlpha=press*(1-ease(t,106.9,108.6));
      const hollow=ctx.createRadialGradient(0,-3,6,0,0,64);
      hollow.addColorStop(0,'rgba(82,113,153,.54)');hollow.addColorStop(.65,'rgba(102,132,168,.34)');hollow.addColorStop(1,'rgba(139,161,189,0)');
      ctx.fillStyle=hollow;ctx.fillRect(-65,-65,130,130);
      ctx.beginPath();ctx.moveTo(-48,10);ctx.quadraticCurveTo(-9,55,39,21);ctx.quadraticCurveTo(-7,66,-48,10);
      ctx.fillStyle='rgba(250,245,229,.60)';ctx.fill();ctx.restore();
    }
    ctx.save();ctx.translate(cx,cy);ctx.globalAlpha=grow*(1-melt);
    ctx.scale(1+.07*press,1-.32*press);
    ctx.lineCap='round';ctx.lineJoin='round';
    // A matte blue ice core holds the family's ivory mark on the bright slope.
    // The crystal remains one scene object, rather than a floating line icon.
    const halo=ctx.createRadialGradient(0,0,12,0,0,79);
    halo.addColorStop(0,'rgba(190,221,242,.45)');halo.addColorStop(1,'rgba(190,221,242,0)');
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
    // A low veil of snow slips out along the slope while the six arms settle.
    if(t>106&&t<107.75){
      const sweep=seg(t,106,107.75),spread=1-(1-sweep)*(1-sweep);
      ctx.save();ctx.translate(LAND.x,LAND.y);ctx.fillStyle='#fffdf0';
      ctx.globalAlpha=Math.sin(Math.PI*sweep)*.64;
      for(let i=0;i<6;i++){
        const side=i%2?1:-1,x=side*(24+spread*(22+i*4)),y=7+i*1.7-8*Math.sin(Math.PI*sweep);
        ctx.beginPath();ctx.ellipse(x,y,(4+i*.65)*(1-.3*sweep),1.4,-side*.12,0,Math.PI*2);ctx.fill();
      }
      ctx.restore();
    }
    mark(cx,cy,ease(t,88,91));
  }
  // A two-tone brush narrows and takes on the slope's blue as the tip runs dry.
  function slopeStroke(points,reveal,width,alpha){
    if(reveal<=0)return;
    const count=points.length-1,front=reveal*count,end=points.at(-1);
    const edge=[];
    for(let i=0;i<=Math.ceil(front);i++){
      const at=Math.min(i,front),j=Math.min(Math.floor(at),count-1),p=points[j],q=points[j+1];
      const u=at-j,x=mix(p.x,q.x,u),y=mix(p.y,q.y,u);
      const dx=q.x-p.x,dy=q.y-p.y,length=Math.hypot(dx,dy);
      const radius=width*.5*(1-.87*ease(at/count,.48,1));
      edge.push({x,y,nx:-dy/length*radius,ny:dx/length*radius});
    }
    ic.save();ic.globalAlpha=alpha;
    for(const [spread,base,mid,tip] of [[1.9,'rgba(104,144,177,.57)','rgba(127,160,189,.44)','rgba(151,172,198,.12)'],[1,'#fff9e9','#edf0e7','rgba(197,213,222,.30)']]){
      const tint=ic.createLinearGradient(points[0].x,points[0].y,end.x,end.y);
      tint.addColorStop(0,base);tint.addColorStop(.56,mid);tint.addColorStop(1,tip);
      ic.beginPath();ic.moveTo(edge[0].x+edge[0].nx*spread,edge[0].y+edge[0].ny*spread);
      for(const {x,y,nx,ny} of edge)ic.lineTo(x+nx*spread,y+ny*spread);
      for(let i=edge.length-1;i>=0;i--){const {x,y,nx,ny}=edge[i];ic.lineTo(x-nx*spread,y-ny*spread);}
      ic.closePath();ic.fillStyle=tint;ic.fill();
    }
    ic.restore();
  }
  let lastWater=null,personal=[];
  function mountainMark(t,s={}){
    if(t<=106.6||t>=154)return;
    ic.resetTransform();ic.globalAlpha=1;ic.globalCompositeOperation='source-over';ic.clearRect(0,0,ink.width,ink.height);
    ic.save();ic.scale(textureScale,textureScale);ic.translate(LAND.x-bounds.x,LAND.y-bounds.y);
    slopeStroke(mainSlope,ease(t,106.6,113.5),4.8,.96);
    slopeStroke(farSlope,ease(t,109.35,115.8),4.4,.90);
    slopeStroke(lowerFork,ease(t,110.4,117.4),3,.81);
    if(t>113&&s.waterPath?.length>1){
      if(lastWater!==s.waterPath){
        lastWater=s.waterPath;const points=smoothWaterPath(lastWater),first=points[0];
        const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
        const scale=Math.min(250/Math.max(1,Math.max(...xs)-Math.min(...xs)),215/Math.max(1,Math.max(...ys)-Math.min(...ys)));
        // The child's first stroke starts on the already drawn upper fork.
        personal=points.map(p=>({x:137+(p.x-first.x)*scale,y:-52+(p.y-first.y)*scale}));
      }
      drawWorldWaterTrace(ic,personal,{lineWidth:3.6,alpha:.91,reveal:ease(t,113,119.3)});
    }
    ic.restore();ic.globalCompositeOperation='destination-out';ic.globalAlpha=.37*ease(t,109,118);ic.drawImage(rockMask,0,0);
    ctx.drawImage(ink,bounds.x,bounds.y,ink.width/textureScale,ink.height/textureScale);
  }
  const flock=[[-118,-41,7], [94,-52,6], [-201,-94,5], [167,-126,5], [-55,-147,5], [39,-181,4]];
  function companions(t,ambient,s={}){
    const alpha=ease(t,91,95);if(alpha<=0||t>=110.5)return;
    const start=s.snowHand?96:103,span=106-start;
    ctx.save();ctx.strokeStyle='#fffbed';ctx.lineWidth=2.2;ctx.lineCap='round';
    for(let i=0;i<flock.length;i++){
      const [dx,dy,r]=flock[i],departure=start+span*(.16+i*.055);
      const f=seg(t,departure,106.6+i*.55), settle=1-ease(t,106.55+i*.55,107.75+i*.55);
      const drift=Math.sin(ambient*.43+i)*(1-f)*2.5;
      const x=mix(SNOW_REST.x+dx,LAND.x+dx*.63,f)+drift,y=mix(SNOW_REST.y+dy,LAND.y+dy*.14+16,f*(.32+.68*f));
      ctx.globalAlpha=alpha*settle*.72;ctx.beginPath();for(let a=0;a<3;a++){const angle=a*Math.PI/3,ax=Math.cos(angle)*r,ay=Math.sin(angle)*r;ctx.moveTo(x-ax,y-ay);ctx.lineTo(x+ax,y+ay);}ctx.stroke();
    }
    ctx.restore();
  }
  return {position,landscape,snowSpirit,crystal,mountainMark,companions};
}
