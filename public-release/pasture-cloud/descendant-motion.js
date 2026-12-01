// One journey in the coordinate system of the approved spring painting.
// Fixed leaf and stream anchors keep camera movement separate from acting.
const clamp=n=>Math.max(0,Math.min(1,n));
const ramp=(t,a,b)=>clamp((t-a)/(b-a));
const smooth=(t,a,b)=>{const q=ramp(t,a,b);return q*q*(3-2*q);};
const mix=(a,b,p)=>a+(b-a)*p;
const curve=(a,b,c,p)=>({x:(1-p)**2*a.x+2*(1-p)*p*b.x+p*p*c.x,y:(1-p)**2*a.y+2*(1-p)*p*b.y+p*p*c.y});
export const DESCENDANT=Object.freeze({seed:184,grow:185.2,awake:189.2,leave:191.6,tip:194,fall:194.8,land:196,merged:196.7,flowEnd:200});
export function descendantPose(t){
 const d=DESCENDANT;
 let p={x:430,y:590},h=mix(34,90,smooth(t,d.grow,188)),angle=0;
 if(t>=d.leave&&t<d.tip){p=curve({x:430,y:590},{x:540,y:520},{x:610,y:630},smooth(t,d.leave,d.tip));angle=.1*smooth(t,192.6,d.tip);}
 else if(t>=d.tip&&t<d.fall){p={x:610,y:630};angle=.1;}
 else if(t>=d.fall){const q=ramp(t,d.fall,d.land);p={x:mix(610,650,q),y:630+70*q*q};angle=.1*(1-q);}
 const merge=smooth(t,d.land,d.merged);
 const flow=curve({x:650,y:700},{x:510,y:735},{x:530,y:820},smooth(t,d.merged,d.flowEnd));
 const awake=smooth(t,188.2,d.awake),look=smooth(t,190.2,191.3);
 return {...p,h,angle,awake,look,merge,flow,
  alpha:smooth(t,d.seed,d.seed+.5)*(1-merge),
  squash:t<d.fall?1-.07*Math.sin(Math.PI*ramp(t,d.tip,d.fall)):1-.65*merge,
  phase:t<d.seed?'absent':t<d.grow?'resting':t<188.2?'breathing':t<d.awake?'waking':t<d.leave?'looking':t<d.tip?'sliding':t<d.fall?'at-tip':t<d.land?'falling':t<d.merged?'landing':'flowing'};
}
