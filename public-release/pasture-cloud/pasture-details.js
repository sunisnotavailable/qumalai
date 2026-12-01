// All detail drawings use a 350-unit square centred on the glass. Both close-ups
// reuse existing story artwork, so the pinned miniatures can use the same poses.
export function createPastureDetails({ctx, images, ease, mix, reduced}) {
  // Isolate the two pinching hands from the existing handwork painting.
  // Coordinates were traced on a 1152 × 648 reference. The bag drawcord
  // stays outside the masks, allowing loose fibres to be drawn into fine yarn.
  const left = new Path2D('M0 0 H142 Q205 24 255 37 Q269 40 272 55 Q304 68 352 75 Q399 77 448 90 Q463 95 476 109 Q504 126 509 137 Q514 145 524 153 Q538 163 537 175 Q531 179 521 176 Q503 174 486 167 Q507 178 520 183 Q532 188 533 199 Q536 210 520 210 L512 210 Q509 224 492 227 L484 227 Q475 233 465 231 Q457 234 455 231 L445 230 L440 225 Q425 225 423 218 Q401 214 389 212 Q373 202 355 186 Q334 169 312 158 L232 151 Q218 186 192 213 L178 222 Q103 205 0 161 Z');
  const right = new Path2D('M1152 185 V398 Q1119 408 1072 425 Q1062 428 1058 413 L1038 319 Q990 314 944 305 Q926 301 912 305 Q885 314 863 322 Q851 327 835 327 Q822 326 814 323 Q803 323 792 318 Q781 317 776 309 Q763 307 758 298 Q754 291 753 279 Q739 269 730 259 Q722 250 725 244 Q728 240 737 242 Q758 247 774 254 Q784 259 802 257 Q819 249 831 240 L836 232 Q823 228 805 229 Q787 237 770 236 Q756 234 752 227 Q749 223 752 217 Q756 212 766 212 Q785 208 799 199 Q815 196 832 196 Q848 191 857 194 Q893 199 925 218 Q947 236 1005 238 Q1011 225 1037 220 Z');
  function hand(mask, x, y, angle, dx) {
    ctx.save();ctx.translate(x+dx,y);ctx.rotate(angle);ctx.translate(-x,-y);
    ctx.clip(mask);ctx.drawImage(images.craft,0,0,1152,648);ctx.restore();
  }
  function spinning(t,progress=null) {
    const pull = progress===null ? (reduced ? Number(t>=1.65) : ease(t,.8,2.15)) : progress;
    const roll = reduced ? 0 : Math.sin(ease(t,.75,2.25)*Math.PI*4);
    ctx.save();ctx.scale(.75,.75);ctx.translate(-626,-211);
    // A clean section of woven tent cloth behind the hands.
    const im=images.craft;
    ctx.drawImage(im,im.width*.52,im.height*.12,im.width*.15,im.height*.15,365,-35,530,535);
    const lx=520-19*pull, ly=185, rx=740+mix(-69,14,pull), ry=234;
    const sag=mix(31,11,pull);
    ctx.lineCap='round';
    ctx.save();
    ctx.beginPath();ctx.moveTo(lx-28,ly-4);
    ctx.bezierCurveTo(lx-33,ly-25,lx-11,ly-29,lx-4,ly-21);
    ctx.bezierCurveTo(lx+22,ly-30,lx+29,ly+9,lx+55,ly+22);
    ctx.bezierCurveTo(lx+31,ly+24,lx+14,ly+10,lx+4,ly+13);
    ctx.bezierCurveTo(lx-13,ly+18,lx-36,ly+10,lx-28,ly-4);ctx.clip();
    const fleece=images.grazing;
    ctx.drawImage(fleece,.17*fleece.width,.27*fleece.height,.18*fleece.width,.16*fleece.height,lx-38,ly-30,95,65);
    ctx.restore();
    // Rolled fibres taper from the fleece held between the left fingers.
    for(let i=0;i<23;i++) {
      const f=i/22, bend=Math.sin(i*2.1)*4;
      ctx.strokeStyle=['#dfd2b2','#f4e5c5','#cbb998','#ece0c9'][i%4];
      ctx.lineWidth=2.2;
      ctx.beginPath();ctx.moveTo(lx-13+Math.sin(i)*8,ly-12+f*25);
      ctx.bezierCurveTo(lx+12,ly-17+f*39+bend,lx+29+8*pull,ly+21+5*f,lx+53,ly+22+f*3);
      ctx.stroke();
    }
    ctx.beginPath();ctx.moveTo(lx+49,ly+22);
    // Carry the strand over the lower fingertip and into the upper pinch.
    ctx.quadraticCurveTo((lx+rx)/2,ry+sag,rx-8,ry+12);
    ctx.quadraticCurveTo(rx+8,ry+11,rx+23,ry-13);
    ctx.strokeStyle='#c7b796';ctx.lineWidth=6;ctx.stroke();
    ctx.strokeStyle='#f8ebce';ctx.lineWidth=3.5;ctx.stroke();
    ctx.save();ctx.setLineDash([2,6]);ctx.lineDashOffset=-8*pull-roll;
    ctx.strokeStyle='#b5a780';ctx.lineWidth=1.7;ctx.stroke();ctx.restore();
    hand(left,520,185,-.035*pull,-19*pull);
    hand(right,740,234,roll*.043,mix(-69,14,pull));
    ctx.restore();
  }
  function dew(t) {
    // Track the descending edge of the painted leaf, then let go of its tip.
    ctx.drawImage(images.garden, -270,-194,560,410);
    ctx.save();ctx.translate(-332,-218);ctx.scale(1.02,1.02);
    ctx.drawImage(images.leaf,0,0,640,426);
    const slide=reduced ? Number(t>=1.2) : ease(t,.69,1.58);
    const fall=reduced ? Number(t>=1.95) : ease(t,1.58,2.06);
    const x=226+194*slide, y=150+33*slide+85*slide*slide+57*fall;
    ctx.lineCap='round';ctx.strokeStyle='#869574';ctx.lineWidth=3;
    for(let i=0;i<5;i++) {
      ctx.beginPath();ctx.moveTo(419+i*2,326);
      ctx.quadraticCurveTo(418+i*3,315,405+i*7,303+i%2*6);ctx.stroke();
    }
    if (fall < 1) {
      ctx.save();ctx.translate(x,y-8);ctx.scale(1.22,1.22);
      ctx.fillStyle='#94c8d7';ctx.strokeStyle='#6397a9';ctx.lineWidth=1.7;
      ctx.beginPath();ctx.moveTo(2,-10);ctx.bezierCurveTo(-3,-5,-12,0,-9,6);
      ctx.bezierCurveTo(-3,17,16,10,10,0);ctx.quadraticCurveTo(5,-5,2,-10);ctx.fill();ctx.stroke();
      ctx.fillStyle='#fff8dc';ctx.beginPath();ctx.ellipse(-3,0,2.5,4,.6,0,Math.PI*2);ctx.fill();ctx.restore();
    }
    const land=ease(t,1.97,2.58);
    if(land>0){
      ctx.fillStyle='rgba(83,125,124,.32)';ctx.beginPath();ctx.ellipse(420,326,24*land,5*land,0,0,2*Math.PI);ctx.fill();
      ctx.strokeStyle='rgba(238,245,212,'+(1-land)*.8+')';ctx.lineWidth=2;
      ctx.beginPath();ctx.ellipse(420,325,8+28*land,2+6*land,0,0,2*Math.PI);ctx.stroke();
    }
    ctx.restore();
  }
  return {dew,spinning};
}
