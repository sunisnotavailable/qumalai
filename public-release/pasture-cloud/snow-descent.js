// Coordinates are on the painted left shoulder of Yuzhu Peak. The grip still
// travels 70 units across and 350 down to the original delivery threshold.
export const SNOW_REST = Object.freeze({x:2850,y:-580});
export const SNOW_LAND = Object.freeze({x:2920,y:-230});
// Entry to the final glide when the flake was released from inside the cloud.
export const SNOW_SLOPE_ENTRY_Y = -355;

const clamp = n => Math.max(0,Math.min(1,n));
const ease = n => {const p=clamp(n);return p*p*(3-2*p);};
export const snowShelfY = x => SNOW_LAND.y + 27 - (x-SNOW_LAND.x)*.16;

// The same crystal has an airborne position, a contact point and a resting
// position. Later eddies cross the frame after the main character lands.
export const snowTrails = Object.freeze(Array.from({length:22},(_,index)=>{
  const group=index%4;
  const dx=-154+(index*73)%315;
  const x=SNOW_LAND.x+dx;
  const arrival=106+group*1.72+Math.floor(index/4)*.30;
  const duration=[7.4,4.8,4.7,4.45][group]+(index%3)*.21;
  return {x,y:snowShelfY(x)+(index%3-1)*5,
    start:arrival-duration,arrival,
    drift:18+(index*13)%47,height:355+(index*37)%168,
    r:[12,6,9,5,7][index%5],phase:index*2.1};
}));

export function trailPose(trail,time,reduced=false){
  const p=clamp((time-trail.start)/(trail.arrival-trail.start));
  const down=p*(.64+.36*p);
  const wind=reduced?0:Math.sin(p*Math.PI*1.8+trail.phase)*Math.sin(Math.PI*p)*19;
  return {x:trail.x-trail.drift*(1-p)+wind,y:trail.y-trail.height*(1-down),
    opacity:ease((time-trail.start)/.65),turn:reduced?0:(1-p)*.35*Math.sin(p*5+trail.phase),
    impact:ease((time-trail.arrival)/.6),arrived:time>=trail.arrival};
}
