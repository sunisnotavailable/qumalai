const clamp=x=>Math.max(0,Math.min(1,x));
const ease=(t,a,b)=>(1-Math.cos(Math.PI*clamp((t-a)/(b-a))))/2;
const mix=(a,b,p)=>a+(b-a)*p;
// Coordinates refer to the existing 1600 × 900 hoof painting. Stage the
// companion through the gap before the camera magnifies that foreground.
const keys=[
 {t:110,x:783.6363636364,y:751.8181818182,h:110,cx:820,cy:490.9090909091,z:1.1},
 {t:111.5,x:785,y:590,h:100,cx:820,cy:490.9090909091,z:1.1},
 {t:113,x:760,y:480,h:90,cx:805,cy:470,z:1.8},
 {t:115.5,x:785,y:145,h:90,cx:785,cy:145,z:4.2},
];
export function hoofAscentPose(t,air=[800,450,90]){
 const end=keys.findIndex(k=>t<=k.t);
 const a=keys[Math.max(0,(end<0?keys.length-1:end)-1)],b=keys[end<0?keys.length-1:end];
 const p=a===b?0:ease(t,a.t,b.t);
 const pose=Object.fromEntries(['x','y','h','cx','cy','z'].map(k=>[k,mix(a[k],b[k],p)]));
 const handoff=ease(t,115.5,118.5);
 return {camera:{x:pose.cx,y:pose.cy,zoom:pose.z},imagePoint:{x:pose.x,y:pose.y},
  x:mix(800+(pose.x-pose.cx)*pose.z,air[0],handoff),
  y:mix(450+(pose.y-pose.cy)*pose.z,air[1],handoff),
  h:mix(pose.h,air[2],handoff),handoff,plateAlpha:1-handoff,
  tilt:ease(t,111.5,115.5),turn:mix(.26,-.055,ease(t,110,115.5))};
}
