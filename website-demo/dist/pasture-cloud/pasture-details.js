// All detail drawings use a 350-unit square centred on the glass. Both close-ups
// reuse existing story artwork, so the pinned miniatures can use the same poses.
export function createPastureDetails({ctx, images, ease, mix, reduced}) {
  // Isolate the two pinching hands from the existing handwork painting.
  // Coordinates were traced on a 1152 × 648 reference. The bag drawcord
  // stays outside the masks, allowing loose fibres to be drawn into fine yarn.
  const left = new Path2D('M0 0H145 Q166 10 226 26 Q270 32 275 54 Q318 62 363 74 Q443 78 468 105 Q487 122 509 136 L533 160 Q544 172 534 180 L511 176 Q498 176 491 171 L525 187 Q540 195 530 207 Q522 215 505 210 Q505 224 489 227 Q475 230 467 224 Q457 241 446 234 Q436 234 432 229 Q417 228 408 219 Q389 218 373 206 L327 172 Q311 158 282 154 L219 150 Q210 200 180 219 Q104 208 0 164Z');
  const right = new Path2D('M1152 177V400 Q1100 428 1061 427 L1039 319 Q982 311 932 304 Q889 312 853 327 Q828 335 805 324 L776 316 Q754 311 753 298 Q741 291 740 277 Q730 271 724 255 Q721 244 735 242 Q748 242 760 252 L790 260 Q808 259 832 242 L837 231 Q816 227 788 235 Q766 239 754 230 Q747 225 749 217 Q754 209 765 210 Q787 207 800 200 Q848 181 883 198 Q919 215 951 229 Q981 237 1006 237 Q1017 222 1040 218Z');
  function hand(mask, x, y, angle, dx) {
    ctx.save();ctx.translate(x+dx,y);ctx.rotate(angle);ctx.translate(-x,-y);
    ctx.clip(mask);ctx.drawImage(images.craft,0,0,1152,648);ctx.restore();
  }
  function spinning(t) {
    const pull = reduced ? Number(t>=1.65) : ease(t,.8,2.15);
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
    ctx.quadraticCurveTo((lx+rx)/2,ry+sag,rx+20,ry+4+roll*1.5);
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
