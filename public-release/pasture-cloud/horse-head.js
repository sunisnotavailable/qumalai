const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const seg=(v,a,b)=>clamp((v-a)/(b-a));
const ease=(v,a,b)=>(1-Math.cos(Math.PI*seg(v,a,b)))/2;
const mix=(a,b,t)=>a+(b-a)*t;
export function createHorseHeadFrames(image,sheet,canvasFactory){
 const width=200,height=312;
 const makeCanvas=()=>canvasFactory(width,height);
 const profiles=['headForward','headBack'].map((name,i)=>{
  const canvas=makeCanvas(), c=canvas.getContext('2d',{willReadFrequently:true});
  c.drawImage(image,...sheet[name],0,0,i?161:181,310);
  const pixels=c.getImageData(0,0,width,height).data;
  const layers=[[],[]];
  for(let y=0;y<height;y++){
   // Jaw meets neck below the cheek. The overlap is painted identically at
   // either endpoint and avoids a crack where the two patches meet.
   const jaw=i ? 95-42*seg(y,64,151) : 62+55*seg(y,46,128);
   const eye=i ? 57-32*seg(y,76,125) : 124+40*seg(y,72,106);
   for(let layer=0;layer<2;layer++){
    let lo=width,hi=-1;
    for(let x=0;x<width;x++){
     const inFace=i ? x<jaw+3 : x>jaw-3;
     const inNeck=i ? x>jaw-3 : x<jaw+3;
     const use=layer===0 ? (y>=37 && (y>=151 || inNeck)) : (y<151 && (y<37 || inFace));
     if(use && pixels[(y*width+x)*4+3]>10){lo=Math.min(lo,x);hi=x;}
    }
    if(hi>=lo){
     const mark=layer===0 ? (lo+hi+1)/2 : clamp(eye,lo+(hi+1-lo)*.12,lo+(hi+1-lo)*.88);
     layers[layer][y]=[lo,mark,hi+1];
    }
   }
  }
  return {canvas,layers};
 });
 // Shift the painted eye inside its own cheek before the muzzle follows.
 // A small local warp keeps the lid and the original brushwork together.
 function gazePose(source,amount){
  if(amount<=0)return source;
  const c=makeCanvas(),paint=c.getContext('2d');paint.drawImage(source,0,0);
  const x0=107,y0=57,w=34,h=27;
  const input=paint.getImageData(x0,y0,w,h),out=paint.createImageData(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const weight=(1-ease(Math.hypot((x-16)/15,(y-13)/12),.38,1))*amount;
   const sx=clamp(x+4.5*weight,0,w-1),sy=clamp(y-1.8*weight,0,h-1);
   const left=Math.floor(sx),top=Math.floor(sy),right=Math.min(left+1,w-1),bottom=Math.min(top+1,h-1);
   for(let k=0;k<4;k++){
    const v=(col,row)=>input.data[(row*w+col)*4+k];
    out.data[(y*w+x)*4+k]=mix(mix(v(left,top),v(right,top),sx-left),mix(v(left,bottom),v(right,bottom),sx-left),sy-top);
   }
  }
  paint.putImageData(out,x0,y0);return c;
 }
 const raw=Array.from({length:121},(_,index)=>{
  if(index===0 || index===120)return profiles[index===0?0:1].canvas;
  const action=index/120,frame=makeCanvas(),c=frame.getContext('2d');
  const gaze=ease(action,.015,.20)*(1-ease(action,.42,.82));
  const forward=gazePose(profiles[0].canvas,gaze);
  const yaw=ease(action,.13,.92),ear=ease(action,.045,.76);
  const neck=ease(action,.21,1);
  for(let layer=0;layer<2;layer++){
   const surface=makeCanvas(),ink=surface.getContext('2d');
   ink.globalCompositeOperation='lighter';
   for(let y=0;y<height;y+=2){
    // The backward muzzle hangs lower than the forward muzzle. Register it
    // vertically before blending the brushwork around the nose and eye.
    const u=layer===0?neck:mix(ear,yaw,ease(y,31,70));
    const tint=ease(u,.36,.66);
    const delta=layer===1 ? 19*ease(y,73,115)*(1-ease(y,125,152)) : 0;
    const rows=[Math.round(y-delta*u),Math.round(y+delta*(1-u))];
    const spans=profiles.map((pose,i)=>pose.layers[layer][rows[i]]);
    const a=spans[0]||spans[1],b=spans[1]||spans[0];
    if(!a)continue;
    const dest=a.map((v,j)=>mix(v,b[j],u));
    for(let i=0;i<2;i++){
     const span=spans[i];if(!span)continue;
     ink.globalAlpha=i?tint:1-tint;
     for(let j=0;j<2;j++){
      ink.drawImage(i?profiles[1].canvas:forward,span[j],rows[i],span[j+1]-span[j],2,
       dest[j],y,dest[j+1]-dest[j],2);
     }
    }
   }
   c.drawImage(surface,0,0);
  }
  return frame;
 });
 // Keep the root source immutable: cleanup below edits the endpoint canvases.
 const original=makeCanvas();original.getContext('2d').drawImage(profiles[0].canvas,0,0);
 const pixels=original.getContext('2d').getImageData(0,0,width,height).data;
 const backPixels=profiles[1].canvas.getContext('2d').getImageData(0,0,width,height).data;
 function span(data,y,last=false){
  const runs=[];let begin=-1;
  for(let x=0;x<=width;x++){
   const opaque=x<width&&data[(y*width+x)*4+3]>32;
   if(opaque&&begin<0)begin=x;
   if(!opaque&&begin>=0){if(x-begin>4)runs.push([begin,x]);begin=-1;}
  }
  return last?runs.at(-1):runs[0];
 }
 return raw.map((frame,index)=>{
  const c=makeCanvas(),paint=c.getContext('2d');
  const r=frame.getContext('2d',{willReadFrequently:true}),data=r.getImageData(0,0,width,height);
  // Discard isolated slivers left by the old source cutout around the muzzle.
  const visited=new Uint8Array(width*height),queue=new Int32Array(width*height);let main=[];
  for(let seed=0;seed<visited.length;seed++){
   if(visited[seed]||data.data[seed*4+3]<16)continue;
   let tail=1;queue[0]=seed;visited[seed]=1;
   for(let head=0;head<tail;head++){
    const at=queue[head],x=at%width;
    for(const next of [x>0?at-1:-1,x<width-1?at+1:-1,at-width,at+width]){
     if(next>=0&&next<visited.length&&!visited[next]&&data.data[next*4+3]>=16){visited[next]=1;queue[tail++]=next;}
    }
   }
   if(tail>main.length)main=Array.from(queue.subarray(0,tail));
  }
  visited.fill(0);for(const at of main)visited[at]=1;
  for(let i=0;i<visited.length;i++)if(!visited[i])data.data[i*4+3]=0;
  r.putImageData(data,0,0);
  // Blend neck geometry into an unchanged root. The whole shoulder painting
  // remains in place through every turn, with no pose swap at either endpoint.
  for(let y=137;y<height;y++){
   const src=span(pixels,y),back=span(backPixels,y,true);if(!src)continue;
   const pose=back?src.map((v,i)=>mix(v,back[i],ease(index/120,.21,1))):src;
   const bend=1-ease(y,155,265),dest=pose?src.map((v,i)=>mix(v,pose[i],bend)):src;
   paint.drawImage(original,src[0],y,src[1]-src[0],1,dest[0],y,dest[1]-dest[0],1);
  }
  const face=makeCanvas(),f=face.getContext('2d');f.drawImage(frame,0,0);
  f.globalCompositeOperation='destination-in';const g=f.createLinearGradient(0,140,0,172);g.addColorStop(0,'#000');g.addColorStop(1,'#0000');f.fillStyle=g;f.fillRect(0,0,width,height);
  paint.drawImage(face,0,0);
  // The source is a detachable neck with a blue, diagonally painted end cap.
  // That cap is not an anatomical contour. Fade inside the shoulder overlap,
  // before the cap, rather than drawing its cut edge on top of the chest.
  paint.globalCompositeOperation='destination-in';
  const join=paint.createLinearGradient(0,202,0,264);
  join.addColorStop(0,'#000');join.addColorStop(1,'#0000');
  paint.fillStyle=join;paint.fillRect(0,0,width,height);
  return c;
 });
}
