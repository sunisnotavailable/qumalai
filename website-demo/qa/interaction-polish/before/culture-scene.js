import { passageAt, toBaseTime, LIFE_SHOTS, LIFE_CUT_DURATION, lifeShotAt } from './culture-timeline.js';

export function createCultureScene({ ctx, images, base, part, cloud, ease, seg, mix }) {
  const W = 1600, H = 900;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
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
    wash.addColorStop(.38, 'rgba(175,209,226,.68)');
    wash.addColorStop(1, 'rgba(210,230,232,.96)');
    ctx.fillStyle = wash; ctx.fillRect(0, 690, W, 210);
    const im = images[key];
    ctx.save(); ctx.globalAlpha *= .18; ctx.translate(0, 1510); ctx.scale(1, -1);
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
    // Water -> grazing animals -> the wool beside the tent. The visitor's
    // horizontal observation remains active, then hands its framing to the edit.
    const towardLife = ease(b, 100, 109), viewX = mix(mix(660, 850, s.explore), 920, towardLife);
    photo('pastoralLife', mix(1.16, 1.22, towardLife), viewX, mix(500, 455, towardLife));
    if (b < 100) {
      ctx.save(); ctx.globalAlpha *= (1 - ease(b, 98, 100)) * .6;
      ctx.lineWidth = 2; ctx.strokeStyle = '#f4f7e7';
      const path = [[245,713],[325,695],[410,679],[505,658],[575,632]];
      ctx.beginPath(); ctx.moveTo(...path[0]);
      const reach = ease(b, 90, 97) * (path.length - 1);
      for(let i=1;i<path.length;i++) if(reach>=i)ctx.lineTo(...path[i]);
      else if(reach>i-1){ctx.lineTo(mix(path[i-1][0],path[i][0],reach-i+1),mix(path[i-1][1],path[i][1],reach-i+1));break;}
      ctx.stroke(); ctx.restore();
    }
    ctx.restore();
    ctx.save(); ctx.globalAlpha = alpha;
    const near = ease(b, 105, 110);
    waterside('pastoralLife', a, near);
    if (b > 109.25) viewVeil(ease(b, 109.25, 110));
    companion(mix(350, 320, near), mix(790, 748, near), mix(78, 110, near), a, -.03 + .065 * towardLife);
    ctx.restore();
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
    lifeShot(shot, u, a);
    const incoming = LIFE_SHOTS.find(s => s.start > 0 && u >= s.start && u < s.start + LIFE_CUT_DURATION);
    if (incoming) {
      const transition = seg(u, incoming.start, incoming.start + LIFE_CUT_DURATION);
      // Keep the same foreground companion visible through the change of view.
      // The shallow veil hides hands switching without a whole-screen flash.
      viewVeil(Math.sin(Math.PI * transition) ** 2, incoming.key === 'raceGround' ? '#cfdfdd' : '#dce4df');
    }
    if(u < .75) viewVeil(1 - ease(u, 0, .75));
    waterside(shot.key, a);
    const i = LIFE_SHOTS.indexOf(shot), before = i > 0 ? LIFE_SHOTS[i - 1].gaze : .035;
    const turn = mix(before, shot.gaze, ease(u, shot.start + .45, shot.start + 2.5));
    companion(companionX(u), 748, 110, a, turn);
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
      return { shot: 'pastoralLife' };
    }
    if (b >= 110 && b < 114 && !passage) {
      // Cut the two backgrounds at full cloud cover. A dissolve would expose
      // the huge close-up hooves over the older, distant pasture underneath.
      if (b < 112.4) {
        ctx.save(); photo('hoofClose', mix(1.1, 1.16, seg(b, 110, 114)), 820, 500); ctx.restore();
        waterside('hoofClose', a);
      }
      const lift = reduced ? 0 : ease(b, 110, 112.4);
      companion(mix(companionX(44), 820, lift), mix(748, 545, lift), 110, a, .09, 1 - ease(b, 111.8, 112.4), 1 - lift);
      // Occlude the departing spirit before the existing world-space sprite
      // appears, so there is no jump or pair of water spirits at the hand-off.
      const veil = b < 112.4 ? ease(b, 111, 112.4) : 1 - ease(b, 112.4, 114);
      tint(veil); cloud(-150, -160, 2200, veil * .6);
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
