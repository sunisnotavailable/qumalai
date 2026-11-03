import { passageAt, toBaseTime } from './culture-timeline.js';

export function createCultureScene({ ctx, images, base, part, cloud, ease, seg, mix }) {
  const W = 1600, H = 900;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const smooth = p => (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, p)))) / 2;
  function tint(alpha, color = '#f3f6ee') {
    if (alpha <= 0) return;
    ctx.save(); ctx.globalAlpha *= alpha; ctx.fillStyle = color; ctx.fillRect(-W, -H, W * 3, H * 3); ctx.restore();
  }
  function camera(zoom = 1, x = 800, y = 450) {
    if (reduced) { zoom = 1; x = 800; y = 450; }
    const halfW = W / zoom / 2, halfH = H / zoom / 2;
    x = Math.max(halfW, Math.min(W - halfW, x)); y = Math.max(halfH, Math.min(H - halfH, y));
    ctx.translate(W / 2, H / 2); ctx.scale(zoom, zoom); ctx.translate(-x, -y);
  }
  function photo(key, zoom = 1, x = 800, y = 450) {
    camera(zoom, x, y); ctx.drawImage(images[key], 0, 0, W, H);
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
  function source(progress, a, pair = false, opening = false) {
    ctx.save();
    photo('river', mix(opening ? 1.02 : 1.14, opening ? 1.12 : 1.02, smooth(progress)), 790, 480);
    // Original environmental figures sit on the dry bank, outside the spring.
    sprite(pair ? 'successors' : 'patrol', pair ? 1120 : 1135, 667, pair ? 239 : 229);
    ripple(383, 706, a, .6); ripple(580, 563, a + 1, .3);
    ctx.restore();
  }
  function pasture(b, s, a, alpha) {
    ctx.save(); ctx.globalAlpha = alpha;
    photo('pastoralLife', 1.13, mix(750, 875, s.explore), 490);
    const x = mix(450, 920, ease(b, 100, 110)), y = 777 + Math.sin(a * 1.3) * 2;
    ripple(x, y + 4, a, .75);
    part('cast', 'xiaomaqu', x - 27, y - 77, 57, 77);
    ctx.restore();
  }
  const shots = [
    { key: 'tentLife', start: 0, end: 10, x: 790, y: 470, z0: 1.01, z1: 1.1 },
    { key: 'bagClose', start: 10, end: 19, x: 670, y: 490, z0: 1.04, z1: 1.12 },
    { key: 'feltUse', start: 19, end: 28, x: 850, y: 470, z0: 1.1, z1: 1.02 },
    { key: 'raceGround', start: 28, end: 38, x: 850, y: 460, z0: 1.03, z1: 1.1 },
    { key: 'hoofClose', start: 38, end: 44, x: 820, y: 500, z0: 1.01, z1: 1.1 },
  ];
  function lifeShot(shot, u, a) {
    const p = smooth(seg(u, shot.start, shot.end));
    ctx.save(); photo(shot.key, mix(shot.z0, shot.z1, p), shot.x, shot.y);
    if (shot.key === 'raceGround') {
      // The independent rider has a held pose: camera travel supplies movement,
      // rather than sliding frozen hooves across the ground as a fake gait.
      sprite('groundRider', 935, 600, 278);
    }
    ctx.restore();
  }
  function life(u, a) {
    const i = Math.max(0, shots.findIndex(shot => u < shot.end));
    const shot = shots[i], transition = seg(u, shot.start, shot.start + 1.25);
    if (i > 0 && transition < 1) {
      // Switch at the opaque point of a soft ivory veil; hands and faces never
      // double-expose. Camera movement continues on either side of the cut.
      lifeShot(transition < .5 ? shots[i - 1] : shot, transition < .5 ? shots[i - 1].end : u, a);
      tint(Math.sin(Math.PI * transition) ** 2);
    } else lifeShot(shot, u, a);
    return shot.key;
  }
  function render(time, s, a) {
    const b = toBaseTime(time), passage = passageAt(time);
    base();
    if (!s.started) { source(.15, a, false, true); return { shot: 'source-intro' }; }
    // Keep the original close-up of the drinking yak, then open onto the new
    // living landscape. The existing drag controls this same composition.
    if (b >= 88 && b < 110 && !passage) {
      const alpha = ease(b, 88, 92);
      pasture(b, s, a, alpha);
      if (b < 92) tint(Math.sin(Math.PI * seg(b, 88, 92)) ** 2 * .58);
      if (b > 108.6) tint(ease(b, 108.6, 110));
      return { shot: 'pastoralLife' };
    }
    if (b >= 110 && b < 114 && !passage) {
      const leave = 1 - ease(b, 110, 114);
      ctx.save(); ctx.globalAlpha = leave;
      photo('hoofClose', mix(1.1, 1.16, seg(b, 110, 114)), 820, 500); ctx.restore();
      const veil = Math.sin(Math.PI * seg(b, 110, 114));
      tint(veil * .78); cloud(-150, -160, 2200, veil * .8);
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
    const entering = 1 - ease(u, 0, 1.4);
    const exiting = passage.id === 'source' ? ease(u, 12.3, 14) : 0;
    tint(Math.max(entering, exiting));
    if (passage.id === 'source' && exiting > 0) cloud(-200, 80, 2350, exiting * .5);
    return { shot, passage: passage.id, elapsed: u };
  }
  return { render };
}
