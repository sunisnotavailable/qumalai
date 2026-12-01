// One story clock controls the pictures, captions and optional reading.
// These are illustrated observations, not a reconstruction of a local SOP.
export const INHERITANCE_DURATION=44;
export const PATROL_START=8.5;
export const CHECK_START=20.5;
export const RIVER_START=34.5;
const ease=(t,a,b)=>{const p=Math.max(0,Math.min(1,(t-a)/(b-a)));return p*p*p*(p*(p*6-15)+10);};
const mix=(a,b,p)=>a+(b-a)*p;
export function patrolCamera(u){
 if(u<CHECK_START){
  // Follow the held notebook out to the observer and the wetland, then
  // approach the record before cutting to the over-shoulder view.
  const open=ease(u,8.5,13.8),near=ease(u,17,20.5);
  return {shot:'patrol-observation',image:'patrolObservation',
   zoom:mix(mix(1.02,1.04,open),1.3,near),
   x:mix(mix(1135,820,open),1045,near),y:mix(mix(460,450,open),490,near)};
 }
 if(u>=27.5 && u<RIVER_START){
  return {shot:'patrol-notebook',image:'patrolNotebook',zoom:1,x:800,y:450};
 }
 if(u<RIVER_START){
  const open=ease(u,20.5,24.5),look=ease(u,26.5,31.5);
  return {shot:'patrol-check',image:'patrolCheck',
   zoom:mix(1.3,1.03,open),x:mix(mix(700,800,open),855,look),
   y:mix(555,450,open)};
 }
 // The final composition is exactly the first pose of the existing coda.
 const p=ease(u,35.3,INHERITANCE_DURATION);
 const endZoom=mix(1.14,1.02,(1-Math.cos(Math.PI*.2))/2);
 return {shot:'source-successors',image:'river',zoom:2.4*Math.pow(endZoom/2.4,p),
  x:mix(1100,790,p),y:mix(550,480,p)};
}
export function inheritanceText(u){
 const caption=u<2.2?'雨落牧野。'
  :u<4.8?'手艺也传了下来。'
  :u<PATROL_START?''
  :u<14.5?'在曲麻莱，生态管护员持续观察着这片水草。'
  :u<CHECK_START?'一人观察，一人记录。'
  :u<27.5?'“再看看刚才拍到的两只鸟。”'
  :u<RIVER_START?''
  :u<39?'一次次记录，让细微的变化有迹可循。'
  :'水滋养这里的生命。人们，也长久守着这片水草。';
 return {chapter:u<PATROL_START?'相续 · 生活与守护':'曲麻莱 · 巡护日常',
  place:u<2.2?'雨过牧野':u<4.8?'一双手，教会另一双手':u<PATROL_START?'春日草甸'
   :u<CHECK_START?'湿地观测与记录':u<RIVER_START?'照片与记录核对':'守护，留在日常里',caption};
}
