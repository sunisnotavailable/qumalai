// Draw the approved cutout at the original framing, over a stationary clean plate.
export function createFeltShot(stage) {
 const layer=document.createElement('section');
 layer.hidden=true;
 layer.style.cssText='position:absolute;inset:0;z-index:4;overflow:hidden';
 layer.innerHTML='<button type="button" aria-label="把毛毡放上马背" style="position:absolute;inset:0;background:transparent;padding:0;touch-action:none"><canvas width="1672" height="941" hidden></canvas></button><p aria-live="polite" style="position:absolute;bottom:3%;left:50%;transform:translateX(-50%);background:#233c4ce6;color:white;padding:.5em 1em;border-radius:2em;pointer-events:none">扶着毡边，向右搭到马背上。</p>';
 stage.append(layer);
 const button=layer.querySelector('button'),note=layer.querySelector('p'),canvas=layer.querySelector('canvas'),ctx=canvas.getContext('2d');
 const clean=new Image(),original=new Image(),mask=new Path2D();
 clean.src="./assets/felt-overhead/side-clean.png";
 let opacity=0;
 ["M0 0 H103 Q115 16 130 24 L139 43 Q151 44 165 65 L166 70 L159 74 Q174 89 193 102 L221 105 Q240 110 252 118 L272 127 Q276 131 270 133 Q267 137 261 135 Q258 141 249 137 L239 134 Q231 132 225 130 Q233 138 225 139 L191 133 Q182 132 177 123 L170 115 L139 96 Q128 105 119 109 Q106 106 97 89 L96 85 Q68 69 47 49 L21 28 L17 31 L14 24 Z", "M0 0 L9 0 Q20 36 25 63 L30 82 Q47 97 53 121 Q65 119 75 137 Q81 149 75 156 L72 159 Q80 169 88 176 L104 182 Q115 184 124 195 L142 208 Q146 216 137 215 L119 206 L119 212 Q128 223 142 227 Q133 235 124 237 Q119 239 115 236 Q109 240 103 235 Q96 236 92 231 L76 200 L51 181 Q43 189 31 193 Q26 194 23 190 L6 174 Q3 171 6 163 L0 161 Z", "M109 181 Q126 141 161 117 L174 113 Q205 107 237 112 Q294 121 332 121 Q382 122 446 105 L454 104 Q425 119 411 161 Q401 194 393 231 Q388 258 374 267 Q363 276 327 274 Q226 272 143 232 L124 225 Q115 218 116 208 Z"].forEach(path=>mask.addPath(new Path2D(path)));
 original.src='../assets-wave3-20261102/assets/felt-pad-use.png';
 let x=-34,y=-5,drag=null,done=false,active=false,locked=false,auto=false;
 let buttonFocusedAtPause=false,autoOrigin=null,landing=null;
 const ease=t=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u);};
 function paint(){
  if(!original.naturalWidth||!clean.naturalWidth)return;
  ctx.drawImage(clean,0,0,canvas.width,canvas.height);ctx.save();
  ctx.scale(canvas.width/600,canvas.height/337);
  ctx.translate(6*x,3.37*y);
  if(x||y)ctx.clip(mask);
  ctx.drawImage(original,0,0,600,337);ctx.restore();
 }
 function place(){
  drag=null;landing={x,y,elapsed:0};
 }
 function move(e){
  const scale=Math.max(layer.clientWidth/1672,layer.clientHeight/941);
  x=Math.max(-38,Math.min(0,drag.x+100*(e.clientX-drag.px)/(1672*scale)));
  y=Math.max(-12,Math.min(0,drag.y+100*(e.clientY-drag.py)/(941*scale)));
  paint();
 }
 button.onpointerdown=e=>{
  if(locked||auto||done||landing||drag||e.button!==0)return;
  drag={id:e.pointerId,x,y,px:e.clientX,py:e.clientY};button.setPointerCapture(e.pointerId);
 };
 button.onpointermove=e=>{if(drag?.id===e.pointerId)move(e);};
 button.onpointerup=e=>{if(drag?.id!==e.pointerId)return;move(e);drag=null;if(x>=-9&&y>=-10)place();};
 button.onlostpointercapture=()=>{drag=null;};
 button.onclick=e=>{if(!e.detail&&!locked&&!auto&&!done&&!landing)place();};
 clean.onload=original.onload=()=>{if(active)paint();};
 return {
  draw(scene,width,height){
   if(!active||!original.naturalWidth||!clean.naturalWidth)return;
   scene.save();scene.globalAlpha*=opacity;
   scene.drawImage(canvas,0,0,width,height);scene.restore();
  },
  get ownsPausedFocus(){return buttonFocusedAtPause;},
  reset(){buttonFocusedAtPause=false;autoOrigin=null;landing=null;if(!active)return;layer.hidden=true;active=false;done=false;drag=null;x=-34;y=-5;note.textContent='扶着毡边，向右搭到马背上。';},
  update(mode,t,paused,delta){
   if(paused&&!locked) buttonFocusedAtPause=document.activeElement===button&&!done&&mode==='interactive';
   if(mode==='auto'&&!auto&&active){
    // The story clock held while the visitor positioned the felt.
    autoOrigin={x,y,t};
    if(drag&&button.hasPointerCapture(drag.id))button.releasePointerCapture(drag.id);
    drag=null;
   }
   const entering=t<.75;
   locked=paused||entering;auto=mode==='auto';layer.hidden=paused;
   if(paused)drag=null;
   if(!active){active=true;paint();}
   opacity=ease((t+1.55)/.75);
   if(entering&&!paused){
    // Establish the bare horse before the herder carries the felt into reach.
    const carry=ease((t+.65)/1.4);
    x=-80+46*carry;y=-10+5*carry;paint();
   }
   note.hidden=auto||entering;button.tabIndex=auto||entering?-1:0;
   if(!paused&&buttonFocusedAtPause){
    buttonFocusedAtPause=false;
    // The resume control may still own focus for a frame after its panel closes.
    const focused=document.activeElement;
    if(!auto&&!done&&document.hasFocus()&&(focused===document.body||focused?.closest('[hidden]'))) button.focus({preventScroll:true});
   }
   if(landing&&!paused){
    landing.elapsed+=delta;
    const remaining=1-ease(landing.elapsed/.36);
    x=landing.x*remaining;y=landing.y*remaining;paint();
    if(!remaining){landing=null;done=true;note.textContent='毛毡放稳了。';}
   }else if(auto&&!done&&!paused&&!entering){
    const startX=autoOrigin?.x??-34,startY=autoOrigin?.y??-5;
    const duration=3*Math.max(Math.abs(startX)/34,Math.abs(startY)/12,.15);
    const remaining=Math.max(0,1-(t-Math.max(.75,autoOrigin?.t??.75))/duration);
    x=startX*remaining;y=startY*remaining;paint();
    if(remaining===0)done=true;
   }
   return !auto&&!done;
  }
 };
}
