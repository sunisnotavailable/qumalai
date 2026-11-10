import { createPastureLens, subjectCount, tourEnd } from './pasture-lens.js';
import { passageAt, toBaseTime, LIFE_SHOTS, LIFE_CUT_DURATION, lifeShotAt } from './culture-timeline.js';

export function createCultureScene({ ctx, images, base, part, cloud, ease, seg, mix }) {
  const W = 1600, H = 900;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lens = createPastureLens({ctx, images, ease, mix, reduced});
  const smooth = p => (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, p)))) / 2;
  function tint(alpha, color = '#f3f6ee') {
    if (alpha <= 0) return;
    ctx.save(); ctx.globalAlpha *= alpha; ctx.fillStyle = color; ctx.fillRect(-W, -H, W * 3, H * 3); ctx.restore();
  }
  function viewVeil(alpha, color = '#dce4df') {
    if(alpha <= 0) return;
    ctx.save(); ctx.globalAlpha *= alpha;
    const fade = ctx.createLinearGradient(0, 0, 0, 760);
    fade.addColorStop(0, color); fade.addColorStop(.72, color); fade.addColorStop(1, `${color}00`);
    ctx.fillStyle = fade; ctx.fillRect(0, 0, W, 760); ctx.restore();
  }
  function camera(zoom = 1, x = 800, y = 450) {
    if (reduced) { zoom = 1; x = 800; y = 450; }
    const halfW = W / zoom / 2, halfH = H / zoom / 2;
    x = Math.max(halfW, Math.min(W - halfW, x)); y = Math.max(halfH, Math.min(H - halfH, y));
    ctx.translate(W / 2, H / 2); ctx.scale(zoom, zoom); ctx.translate(-x, -y);
  }
  function photo(key, zoom = 1, x = 800, y = 450) {
    camera(zoom, x, y);
    ctx.save();ctx.filter='saturate(.92)';ctx.drawImage(images[key], 0, 0, W, H);ctx.restore();
  }
  function sprite(key, x, bottom, height, alpha = 1) {
    const image = images[key], width = height * image.width / image.height;
    ctx.save(); ctx.globalAlpha *= alpha;
    ctx.drawImage(image, x - width / 2, bottom - height, width, height); ctx.restore();
  }
  function ripple(x, y, a, strength = 1) {
    ctx.save(); ctx.strokeStyle = '#fffbee'; ctx.lineWidth = 1.8;
    for (let i = 0; i < 3; i++) {
      const p = (a * .19 + i / 3) % 1;
      ctx.save(); ctx.globalAlpha *= strength * (1 - p) * .55;
      ctx.beginPath(); ctx.ellipse(x, y, 15 + p * 64, 2 + p * 10, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    } ctx.restore();
  }
  function companion(x, y, h, a, turn = 0, alpha = 1, water = 1) {
    ctx.save(); ctx.globalAlpha *= alpha;
    const breathe = reduced ? 0 : Math.sin(a * 1.3) * 1.6;
    // Same painted water spirit, reflection and river mark throughout the edit.
    ctx.save(); ctx.translate(x, y + 6); ctx.scale(1, -.28);
    ctx.rotate(turn); part('cast', 'xiaomaqu', -h * .38, -h, h * .76, h, .24 * water); ctx.restore();
    ripple(x, y + 3, reduced ? 0 : a, .65 * water);
    ctx.translate(x, y + breathe); ctx.rotate(turn);
    part('cast', 'xiaomaqu', -h * .38, -h, h * .76, h);
    ctx.restore();
  }
  function waterside(key, a, alpha = 1) {
    // A shared foreground water plane frames the close-ups as a subjective
    // montage. It is not water entering a tent or a second location/event.
    ctx.save(); ctx.globalAlpha *= alpha;
    const wash = ctx.createLinearGradient(0, 690, 0, 900);
    wash.addColorStop(0, 'rgba(175,209,226,0)');
    wash.addColorStop(.38, 'rgba(175,209,226,.36)');
    wash.addColorStop(1, 'rgba(210,230,232,.72)');
    ctx.fillStyle = wash; ctx.fillRect(0, 690, W, 210);
    const im = images[key];
    ctx.save(); ctx.globalAlpha *= .06; ctx.translate(0, 1510); ctx.scale(1, -1);
    ctx.drawImage(im, 0, 0, im.width, im.height, 0, 625, W, 130); ctx.restore();
    ctx.strokeStyle = 'rgba(249,248,230,.52)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      const drift = reduced ? 0 : Math.sin(a * .35 + i) * 8;
      ctx.beginPath(); ctx.moveTo(60 + i * 350 + drift, 764 + i % 2 * 18);
      ctx.quadraticCurveTo(150 + i * 350, 755 + i % 2 * 18, 270 + i * 350 + drift, 764 + i % 2 * 18); ctx.stroke();
    }
    ctx.restore();
  }
  function companionX(u) {
    if (reduced) return 320;
    const keys = [[0,320],[8,380],[15,460],[21,600],[26,600],[37,790],[44,900]];
    for(let i=1;i<keys.length;i++) if(u<=keys[i][0])
      return mix(keys[i-1][1],keys[i][1],ease(u,keys[i-1][0],keys[i][0]));
    return keys.at(-1)[1];
  }
  // The gust travels left to right before the camera responds. Each tuft
  // stays rooted in the close-up until the lens lifts past the grass tips.
  function windGrass(elapsed, tilt = 0) {
    const opacity = ease(elapsed, 0, 1.5) * (1 - ease(tilt, .12, .64));
    if (opacity <= 0) return;
    const tufts = [[78,934,166], [275,925,116], [509,958,155], [1053,939,102], [1313,929,186], [1478,947,124]];
    const colors = ['#708888', '#9aa684', '#bdbe91', '#d4cc9f'];
    ctx.save();
    ctx.globalAlpha *= opacity * .83;
    ctx.translate(0, tilt * 380);
    for (const [root, ground, length] of tufts) {
      const arrives = 2.05 + root / W * .85;
      const bend = ease(elapsed, arrives, arrives + 1.05);
      for (let i = 0; i < 11; i++) {
        const spread = Math.sin(root * .12 + i * 2.3);
        const x = root + i * 5 + spread * 10;
        const y = ground + Math.sin(i * 2) * 5;
        const height = length * (.58 + .42 * Math.abs(Math.sin(root + i * 2)));
        const tipX = x + spread * 32 + height * (.12 + bend * .67);
        const tipY = y - height * (1 - bend * .20);
        ctx.fillStyle = colors[i % colors.length];
        ctx.beginPath();
        ctx.moveTo(x - 3, y);
        ctx.quadraticCurveTo(x + spread * 12 + bend * 9, y - height * .57, tipX, tipY);
        ctx.quadraticCurveTo(x + spread * 12 + bend * 12, y - height * .52, x + 2, y);
        ctx.fill();
      }
    }
    ctx.restore();
  }
  function source(progress, a, pair = false, opening = false) {
    ctx.save();
    photo('river', mix(opening ? 1.02 : 1.14, opening ? 1.12 : 1.02, smooth(progress)), 790, 480);
    // Original environmental figures sit on the dry bank, outside the spring.
    sprite(pair ? 'successors' : 'patrol', pair ? 1120 : 1135, 667, pair ? 239 : 229);
    ripple(383, 706, a, .6); ripple(580, 563, a + 1, .3);
    ctx.restore();
  }
  function pasture(b, s, a, alpha) {
    const tour = s.mode === 'auto';
    const departure = tour ? tourEnd : 98;
    const full = tour || s.lens.found.length === subjectCount;
    const closingTime = full && b >= departure ? b-departure : null;
    const exit = full ? 0 : ease(b, departure, departure + 1.25);
    const coast = ease(b, departure + (full ? 2.45 : .4), 109.85);
    const enter = ease(b, 89, 95.8);
    ctx.save(); ctx.globalAlpha = alpha;
    photo('pastoralLife', 1 + .15*(1-enter) + .68*coast,
      mix(800,915,coast), mix(450,495,coast));
    ctx.restore();
    const observation = lens.draw(b,s,a,alpha,exit,closingTime);
    const near = ease(b, 105, 110);
    ctx.save();ctx.globalAlpha = alpha;
    waterside('pastoralLife', a, near*(1-observation.show));
    if (b > 109.25) viewVeil(ease(b, 109.25, 110));
    const shoreX=mix(505,320,coast), shoreY=mix(752,748,near), shoreH=mix(78,110,near);
    const grip=observation.grip;
    if (grip && closingTime !== null) {
      const land=ease(closingTime,.12,2.05);
      // One spirit releases the handle and comes to rest in its own reflection.
      // With reduced motion the two still poses dissolve through an empty beat.
      if (reduced) {
        if (land<.5) companion(grip.x,grip.y,69,a,0,1-2*land,0);
        else companion(shoreX,shoreY,shoreH,a,0,2*land-1);
      } else {
        companion(mix(grip.x,shoreX,land),mix(grip.y,shoreY,land)-42*Math.sin(Math.PI*land),
          mix(69,shoreH,land),a,.08*coast,1,ease(land,.75,1));
      }
    } else {
      if (grip) companion(grip.x,grip.y,69,a,0,observation.show,0);
      if (observation.show<1) companion(shoreX,shoreY,shoreH,a,.08*coast,1-observation.show);
    }
    ctx.restore();
    observation.closing = closingTime !== null && closingTime < 3.15;
    return observation;
  }
  function lifeShot(shot, u, a) {
    // The last four seconds on the felt pad belong to Xiaomaqu's wish:
    // finish the camera move before the line, rather than competing with it.
    const p = smooth(seg(u, shot.start, shot.key === 'feltUse' ? 21 : shot.end));
    ctx.save(); photo(shot.key, mix(shot.z0, shot.z1, p), mix(shot.x0, shot.x1, p), mix(shot.y0, shot.y1, p));
    if (shot.key === 'raceGround') {
      // The independent rider has a held pose: camera travel supplies movement,
      // rather than sliding frozen hooves across the ground as a fake gait.
      sprite('groundRider', 935, 600, 278);
    }
    ctx.restore();
  }
  function life(u, a) {
    const shot = lifeShotAt(u);
    const incoming = LIFE_SHOTS.find(s => s.start > 0 && u >= s.start && u < s.start + LIFE_CUT_DURATION);
    if (incoming) {
      const transition = smooth(seg(u, incoming.start, incoming.start + LIFE_CUT_DURATION));
      const previous=LIFE_SHOTS[LIFE_SHOTS.indexOf(incoming)-1];
      if(reduced){lifeShot(transition<.5?previous:incoming,u,a);viewVeil(Math.sin(Math.PI*transition)**2);}
      else {
        // The incoming painting replaces the outgoing pixels behind a soft
        // water-shaped edge; faces and hands are never alpha-dissolved together.
        lifeShot(previous, previous.end, a);
        const edge=mix(-180,W+180,transition);
        const boundary=()=>{ctx.bezierCurveTo(edge-70,260,edge+100,440,edge,690);ctx.quadraticCurveTo(edge-20,800,edge+60,H);};
        ctx.save();ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(edge+40,0);boundary();ctx.lineTo(0,H);ctx.closePath();ctx.clip();
        lifeShot(incoming,u,a);ctx.restore();
        ctx.save();ctx.globalAlpha=Math.sin(Math.PI*transition)*.36;ctx.strokeStyle='#dcebf0';ctx.lineWidth=24;ctx.beginPath();ctx.moveTo(edge+40,0);boundary();ctx.stroke();ctx.restore();
      }
    } else lifeShot(shot,u,a);
    if(u < .75) viewVeil(1 - ease(u, 0, .75));
    waterside(shot.key, a);
    const i = LIFE_SHOTS.indexOf(shot), before = i > 0 ? LIFE_SHOTS[i - 1].gaze : .035;
    const turn = mix(before, shot.gaze, ease(u, shot.start + LIFE_CUT_DURATION/2, shot.start + 2.5));
    const hoofElapsed = u - LIFE_SHOTS.at(-1).start;
    const look = ease(hoofElapsed, 3.4, 5.15);
    companion(companionX(u), 748 - look * 11, 110, a, turn + look * .17);
    if (hoofElapsed > 0 && !reduced) windGrass(hoofElapsed);
    return shot.key;
  }
  function render(time, s, a, projectedSpirit) {
    const b = toBaseTime(time), passage = passageAt(time);
    base();
    if (!s.started) { source(.15, a, false, true); return { shot: 'source-intro' }; }
    // Keep the original close-up of the drinking yak, then open onto the new
    // living landscape. The existing drag controls this same composition.
    if (b >= 88 && b < 110 && !passage) {
      const alpha = ease(b, 88, 92);
      const observation = pasture(b, s, a, alpha);
      if (b < 92) tint(Math.sin(Math.PI * seg(b, 88, 92)) ** 2 * .58);
      return { shot: 'pastoralLife', lensLabel:observation.label, lensCount:observation.show>.6 ? observation.count : null, closing:observation.closing };
    }
    if (b >= 110 && b < 118.5 && !passage) {
      const tilt = ease(b, 110.35, 115.5);
      const lift = ease(b, 110.9, 118.5);
      const aerial = ease(b, 115.5, 118.5);
      if (reduced) {
        if (b < 115.5) {
          ctx.save(); photo('hoofClose'); ctx.restore();
        }
        tint(1 - Math.min(1, Math.abs(b - 115.5) / 1.15));
      } else {
        // Tilt into the patch of painted sky between the legs. Only sky is
        // left when the moving cloud world begins to show through.
        ctx.save();
        ctx.globalAlpha = 1 - aerial;
        photo('hoofClose', mix(1.1, 5.3, tilt), mix(820, 785, tilt), mix(500, 100, tilt));
        ctx.restore();
      }
      waterside('hoofClose', a, 1 - ease(b, 110, 113));
      const [airX, airY, airHeight] = projectedSpirit;
      companion(mix(companionX(44), airX, lift), mix(737, airY, lift),
        mix(110, airHeight, lift), a, mix(.26, -.055, lift), 1, 1 - ease(b, 110.35, 111.9));
      if (!reduced) windGrass(7 + b - 110, tilt);
      return { shot: 'hoof-to-cloud' };
    }
    if (b >= 286 && !passage) {
      source(.2 + .8 * seg(b, 286, 298), a, true); return { shot: 'source-successors' };
    }
    if (!passage) {
      if (b > 10.6 && b < 12) tint(ease(b, 10.6, 12));
      if (b >= 12 && b < 13.4) tint(1 - ease(b, 12, 13.4));
      if (b > 284.6 && b < 286) tint(ease(b, 284.6, 286));
      return null;
    }
    const u = passage.elapsed;
    let shot;
    if (passage.id === 'source') { source(u / 14, a, false, true); shot = 'source-patrol'; }
    if (passage.id === 'life') { shot = life(u, a); }
    if (passage.id === 'inheritance') {
      if (u < 8.5) {
        ctx.save(); photo('craft', mix(1.08, 1.01, smooth(u / 8)), 800, 480); ctx.restore(); shot = 'craft';
      } else { source(seg(u, 8, 18) * .2, a, true); shot = 'source-successors'; }
      if (u > 7.5 && u < 9.5) tint(Math.sin(Math.PI * seg(u, 7.5, 9.5)) ** 2);
    }
    // At passage boundaries a full veil prevents a frozen legacy composition
    // appearing for one frame. All values derive from the pausable story time.
    const entering = 1 - ease(u, 0, passage.id === 'life' ? .75 : 1.4);
    const exiting = passage.id === 'source' ? ease(u, 12.3, 14) : 0;
    if(passage.id !== 'life') tint(Math.max(entering, exiting));
    if (passage.id === 'source' && exiting > 0) cloud(-200, 80, 2350, exiting * .5);
    return { shot, passage: passage.id, elapsed: u };
  }
  return { render };
}
