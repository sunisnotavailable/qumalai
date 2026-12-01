// One geographically coherent painted basin, sampled at three depth planes.
// The horizon and waterways remain connected throughout the existing tilt.
export function createOpeningPanorama({ctx,images,base,world,cloud,ease,mix,reduced}){
 const image=images.openingRiver;
 function home(elapsed){
  const end=reduced?1.35:5.35;
  const p=ease(elapsed,0,end),remaining=(1-p)*(reduced?.12:1);
  const layer=(zoom,offset)=>({x:800,y:450-offset*remaining,zoom:1+zoom*remaining,rot:0});
  const sky=layer(.16,42),ridge=layer(.52,116),bank=layer(.72,166);
  // Project contiguous bands rather than overlaying an unrelated snow peak.
  const edge=y=>{
   const a=ease(y,170,312),b=ease(y,340,638);
   const zoom=mix(mix(sky.zoom,ridge.zoom,a),bank.zoom,b);
   const centre=mix(mix(sky.y,ridge.y,a),bank.y,b);
   return {y:450+(y-centre)*zoom,width:1600*zoom};
  };
  base();
  for(let y=0;y<900;y+=6){
   const end=Math.min(y+6,900),top=edge(y),bottom=edge(end),width=(top.width+bottom.width)*.5;
   ctx.drawImage(image,0,y/900*image.height,image.width,(end-y)/900*image.height,
    (1600-width)*.5,top.y,width,bottom.y-top.y+.6);
  }
  return {ready:elapsed>=end+.38,title:ease(p,.34,.82),subtitle:ease(p,.63,.97),camera:ridge};
 }
 function story(t,a){
  base();ctx.drawImage(image,0,0,1600,900);
  const enter=ease(t,0,3.5),clouds=enter*(1-ease(t,7,11));
  cloud(-840+185*enter+Math.sin(a*.08)*25,-240,2300,clouds*.86);
  cloud(2310-210*enter-a*2,120,2100,clouds*.88,true);
 }
 return {home,story};
}
