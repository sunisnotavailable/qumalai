import {SNOW_CLOUD_GATE} from './journey.js';
import {SNOW_REST,SNOW_SLOPE_ENTRY_Y} from './snow-descent.js';

const mix=(a,b,p)=>a+(b-a)*p;
const smooth=u=>u*u*(3-2*u);
const restScreenY=622;
const restCameraY=SNOW_SLOPE_ENTRY_Y-(restScreenY-450)/.97;

export function snowFlight(time,t,p,camera,reduced=false){
 if(time<SNOW_CLOUD_GATE||t<78||t>=112)return null;
 if(t>=96){
  // Keep the ledge fixed in the world. The camera covers only part of the
  // remaining fall, then returns to the existing shot after snow has landed.
  const u=Math.min(1,(t-96)/10),down=u*(.64+.36*u);
  const framedY=mix(restCameraY,-520,down);
  const pullback=smooth(Math.max(0,(t-106)/6));
  camera.y=mix(framedY,camera.y,pullback);
  return null;
 }
 const u=(t-78)/18,down=u*(.85+.15*u),sway=reduced?0:Math.sin(Math.PI*u);
 p.x=mix(2840,SNOW_REST.x,down)+sway*42*Math.sin(3*Math.PI*u);
 p.h=95;p.tilt=sway*.16*Math.cos(3*Math.PI*u);
 camera.x=mix(3160,3150,smooth(u));camera.zoom=mix(.86,.97,smooth(u));camera.rot=0;
 // Frame the flake moving down across the painting as well as toward the ledge.
 // Reveal the mountain spirit in time for her reply, then let the flake
 // cross a nearly stationary ridge for the remainder of the approach.
 const reveal=.92*smooth(Math.min(1,(t-78)/6.5))+.08*smooth(u);
 camera.y=mix(-870,restCameraY,reveal);
 p.y=camera.y+(mix(425,restScreenY,down)-450)/camera.zoom+p.h/2;
 return {progress:u,cloudExit:smooth(Math.min(1,(t-78)/8)),phase:u<.45?'below-cloud':'approach-slope'};
}
