// Spatially staged changes in the existing painted plates. These are artistic
// time-lapse mattes, not a botanical simulation or a new interaction gate.
export function createPlantSeasons({images,ease,seg,reduced=false}){
 const W=1600,H=900,MW=400,MH=225;
 const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
 const layer=make(W,H),lc=layer.getContext('2d');
 const mask=make(MW,MH),mc=mask.getContext('2d');
 const probe=make(MW,MH),pc=probe.getContext('2d',{willReadFrequently:true});
 const pixels=mc.createImageData(MW,MH);
 const clamp=v=>Math.max(0,Math.min(1,v));
 const maps={},finished=new Map();
 for(const [kind,image] of [['autumn',images.seasonAutumn],['winter',images.seasonWinter],['spring',images.seasonSpring]]){
  pc.drawImage(image,0,0,MW,MH);
  const data=pc.getImageData(0,0,MW,MH).data,threshold=new Float32Array(MW*MH),coverage=new Float32Array(MW*MH);
  for(let y=0;y<MH;y++)for(let x=0;x<MW;x++){
   const i=y*MW+x,n=i*4,u=x/MW,v=y/MH;
   const r=data[n],g=data[n+1],b=data[n+2];
   // Fixed field: pausing freezes the change; scrubbing never resamples noise.
   const grain=(Math.sin(x*.43+y*.23)+Math.sin(x*.13-y*.39))*.018;
   const foreground=u<.76&&v>.44;
   const snow=r>170&&g>180&&b>=r&&b-r<65;
   const newGreen=g>r*.96&&g>b*1.12&&v>.4&&u<.42;
   let q;
   if(kind==='autumn')q=foreground?.12+(1-u)*.36+v*.12:.25+v*.46;
   if(kind==='winter')q=snow?.07+v*.34+u*.12:.36+v*.29;
   if(kind==='spring')q=newGreen?.3+(1-v)*.5:.05+(1-v)*.38+u*.09;
   threshold[i]=clamp(q+grain);
   // Keep one sky throughout: cloud and horizon shifts cannot signal a cut.
   coverage[i]=clamp((v-.30)/.10);
  }
  maps[kind]={threshold,coverage};
 }
 function paint(c,image,kind,progress){
  if(progress<=0)return;
  if(progress>=1&&finished.has(kind)){c.drawImage(finished.get(kind),0,0);return;}
  const {threshold,coverage}=maps[kind],out=pixels.data;
  for(let i=0;i<threshold.length;i++){
   const q=progress>=1?1:clamp((progress-threshold[i])/.22),smooth=q*q*(3-2*q);
   out[i*4+3]=Math.round(255*smooth*coverage[i]);
  }
  mc.putImageData(pixels,0,0);
  lc.clearRect(0,0,W,H);lc.globalCompositeOperation='source-over';lc.drawImage(image,0,0,W,H);
  lc.globalCompositeOperation='destination-in';lc.drawImage(mask,0,0,W,H);lc.globalCompositeOperation='source-over';
  c.drawImage(layer,0,0,W,H);
  if(progress>=1){const held=make(W,H);held.getContext('2d').drawImage(layer,0,0);finished.set(kind,held);}
 }
 function render(c,t){
  if(t<174.8)return;
  const autumn=ease(t,174.8,178.8),winter=ease(t,178.8,182.2),spring=ease(t,182.1,186.5);
  c.save();
  paint(c,images.seasonAutumn,'autumn',autumn);
  paint(c,images.seasonWinter,'winter',winter);
  paint(c,images.seasonSpring,'spring',spring);
  // Snow arrives before it stays on the leaf. A few quiet flakes are enough;
  // the drawn snow caps provide the final form rather than a glowing overlay.
  if(!reduced&&t>178.8&&t<182.4){
   const a=ease(t,178.8,179.5)*(1-ease(t,181.3,182.4));
   c.fillStyle='#f3f5f3';
   for(let i=0;i<26;i++){
    const x=((i*137+(t-178.8)*23)%1660)-30;
    const y=((i*83+(t-178.8)*108)%960)-30;
    c.globalAlpha=a*(.35+(i%4)*.12);c.beginPath();c.ellipse(x,y,1.5+(i%3)*.6,1.8+(i%3)*.6,.3,0,Math.PI*2);c.fill();
   }
  }
  if(!reduced&&t>182.7&&t<184.7){
   for(const [i,[x,y]] of [[360,505],[620,570],[930,665]].entries()){
    const q=seg(t,182.7+i*.23,183.8+i*.23);
    c.globalAlpha=Math.sin(Math.PI*q)*.65;c.fillStyle='#b9d6e2';
    c.beginPath();c.ellipse(x,y+q*38,2.4,4.5,0,0,Math.PI*2);c.fill();
   }
  }
  c.restore();
  return {autumn,winter,spring,phase:t<178.8?'yellowing':t<182.1?'settling-snow':t<186.5?'new-growth':'spring'};
 }
 return {render};
}
