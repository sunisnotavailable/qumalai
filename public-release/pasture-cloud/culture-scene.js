import {drawSkyPass, inheritanceCamera} from './finale-montage.js';
import { createPastureLens, subjectCount, tourEnd } from './pasture-lens.js';
import { passageAt, toBaseTime, LIFE_SHOTS, lifeEditAt, lifeCameraAt, lifeShotAt } from './culture-timeline.js';
import {approachingMeadow} from './meadow-handoff.js';
import {hoofAscentPose} from './hoof-ascent.js';

function drawSpringView(ctx,image,t,reduced){
  const smooth=p=>{p=Math.min(1,Math.max(0,p));return p*p*(3-2*p);};
  const lift=smooth((t-.8)/1.35);
  const zoom=1+(reduced?0:.78*lift);
  ctx.save();
  ctx.translate(800,450);ctx.scale(zoom,zoom);ctx.translate(-800-(reduced?0:66*lift),-450+(reduced?0:145*lift));
  ctx.drawImage(image,0,0,1600,900);
  ctx.restore();
  if(!lift)return;
  ctx.save();
  ctx.fillStyle='#19252d';ctx.globalAlpha=.94*lift;
  ctx.beginPath();ctx.rect(0,0,1600,900);
  // One continuous binocular field with a shallow central bridge.
  ctx.moveTo(800,266);
  ctx.bezierCurveTo(573,-23,185,116,180,449);
  ctx.bezierCurveTo(178,770,551,915,800,645);
  ctx.bezierCurveTo(1048,915,1422,771,1420,449);
  ctx.bezierCurveTo(1418,116,1027,-23,800,266);
  ctx.closePath();ctx.fill('evenodd');ctx.restore();
}

export function createCultureScene({ ctx, images, base, part, cloud, ease, seg, mix, feltShot }) {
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
  function patrolPair() {
    // Contact shadows share the ground and camera with the transparent figures.
    // Keep the held posture; do not bend painted limbs to invent a gesture.
    ctx.save();ctx.fillStyle='rgba(65,79,76,.22)';ctx.filter='blur(2.6px)';
    for(const [x,rx] of [[1032,29],[1133,31],[1210,34]]){
      ctx.beginPath();ctx.ellipse(x,662,rx,5,0,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();sprite('successors',1120,667,239);
  }
  function companion(x, y, h, a, turn = 0, alpha = 1, water = 1, entrance = 0) {
    ctx.save(); ctx.globalAlpha *= alpha;
    const breathe = reduced ? 0 : Math.sin(a * 1.3) * 1.6;
    // Same painted water spirit, reflection and river mark throughout the edit.
    ctx.save(); ctx.translate(x, y + 6); ctx.scale(1, -.28);
    ctx.rotate(turn); part('cast', 'xiaomaqu', -h * .38, -h, h * .76, h, .24 * water); ctx.restore();
    ripple(x, y + 3, reduced ? 0 : a, .65 * water);
    const hop = reduced ? 0 : entrance;
    ctx.translate(x, y + breathe - hop * 4); ctx.rotate(turn);
    const pulse = reduced ? 0 : Math.sin(a * 1.3) * .012;
    ctx.scale(1-hop*.025-pulse,1+hop*.025+pulse);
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
    const keys = [[0,320],[8,380],[15,460],[21,600],[26,600],[37,790],[44,760]];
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
    photo(opening?'openingRiver':'river', mix(opening ? 1.02 : 1.14, opening ? 1.12 : 1.02, smooth(progress)), 790, 480);
    // Original environmental figures sit on the dry bank, outside the spring.
    if(pair)patrolPair();else sprite('patrol',1135,667,229);
    ripple(383, 706, a, .6); ripple(580, 563, a + 1, .3);
    ctx.restore();
  }
  // One gust links two views: below the sheep's eye, then at the same place
  // in the wider pasture frame. The painting underneath the magnifier remains
  // at its native scale and position by the time the child can explore it.
  function grazingBreeze(x,y,beat){
    ctx.save();ctx.translate(x,y);
    for(let i=0;i<7;i++){
      const bx=(i-3)*5,by=(i%3)*2;
      const h=14+(i*11)%18;
      const bend=6+(i%3)*3+beat*(6+i*.8);
      ctx.fillStyle=['#718b77','#80957c','#92a080','#a8ad84'][i%4];
      ctx.beginPath();ctx.moveTo(bx-1.4,by);
      ctx.quadraticCurveTo(bx+2,by-h*.72,bx+bend,by-h);
      ctx.quadraticCurveTo(bx+3,by-h*.43,bx+1.7,by);ctx.fill();
    }
    ctx.restore();
  }
  function pasture(b, s, a, alpha) {
    const tour = s.mode === 'auto' && !s.lens.keepView;
    const departure = tour ? tourEnd : 98;
    const full = tour || s.lens.found.length === subjectCount;
    const closingTime = full && b >= departure ? b-departure : null;
    const exit = full ? 0 : ease(b, departure, departure + 1.25);
    // Interactive visitors approach the discovered sheep, rather than first
    // travelling to the tent and then cutting back to the same grass.
    const coast = tour ? ease(b, departure + (full ? 2.45 : .4), 109.85) : 0;
    ctx.save(); ctx.globalAlpha = alpha;
    if(b<91.35){
      const look=ease(b,89.45,91.34);
      photo('grazing',1.62,mix(907,948,look),mix(438,562,look));
      // Keep the painted upper eyelid. Its small iris turns towards the wind-
      // bent grass; movement stays inside the eye and never shifts the head.
      ctx.save();ctx.scale(W/835,H/470);
      const gaze=ease(b,88.9,89.7);
      ctx.fillStyle='#332f31';ctx.beginPath();
      ctx.ellipse(508.2+gaze*2,266.4+gaze*1.1,1.8,2.1,-.35,0,Math.PI*2);ctx.fill();
      ctx.restore();
      grazingBreeze(1048,639,reduced?0:ease(b,89.45,91.3));
    }else{
      const open=ease(b,91.35,94.15);
      photo('pastoralLife',mix(2.05,1,open)+.68*coast,
        mix(mix(559,800,open),915,coast),mix(mix(577,450,open),495,coast));
      if(open<1){
        ctx.save();ctx.globalAlpha*=1-open;
        grazingBreeze(639,638,reduced?0:1-ease(b,91.35,93.5));
        ctx.restore();
      }
    }
    ctx.restore();
    const observation = lens.draw(b,s,a,alpha,exit,closingTime);
    const near = tour ? ease(b, 105, 110) : 0;
    ctx.save();ctx.globalAlpha = alpha;
    waterside('pastoralLife', a, near*(1-observation.show));
    if (tour && b > 109.25) viewVeil(ease(b, 109.25, 110));
    const shoreX=mix(505,320,coast), shoreY=mix(752,748,near), shoreH=mix(78,110,near);
    const grip=observation.grip;
    if(approachingMeadow(s,b)){
      // The approach renderer takes over this same companion in the foreground.
    } else if (grip && closingTime !== null) {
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
      if (observation.show<1) companion(shoreX,shoreY,shoreH,a,.08*coast,(1-observation.show)*ease(b,91.4,93.4));
    }
    ctx.restore();
    observation.closing = closingTime !== null && closingTime < 3.15;
    return observation;
  }
  function lifeShot(shot, u, a) {
    const pose=lifeCameraAt(shot.key,u);
    ctx.save(); photo(shot.key,pose.zoom,pose.x,pose.y);
    if (shot.key === 'raceGround') {
      // The independent rider has a held pose: camera travel supplies movement,
      // rather than sliding frozen hooves across the ground as a fake gait.
      sprite('groundRider', 935, 600, 278);
    }
    ctx.restore();
  }
  function life(u, a, afterBag = false) {
    const shot = lifeShotAt(u);
    const edit=lifeEditAt(u);
    if(edit){
      const incoming=LIFE_SHOTS.find(s=>s.start===edit.at);
      const previous=LIFE_SHOTS[LIFE_SHOTS.indexOf(incoming)-1];
      const transition=smooth(seg(u,edit.at,edit.at+edit.duration));
      if(reduced){
        // Still compositions, with a covered cut rather than doubled hands.
        lifeShot(transition<.5?previous:incoming,u,a);
        viewVeil(Math.sin(Math.PI*transition)**2);
      }else if(edit.kind==='open-air'){
        // From the held felt-pad view to open grassland: breathe through daylight,
        // not a moving edge. The companion is drawn once, after the background.
        lifeShot(transition<.5?previous:incoming,u,a);
        viewVeil(Math.sin(Math.PI*transition)**2,'#e5ece4');
      }else{
        // Cut between matching wool tones / viewing directions. Never dissolve
        // different painted hands together, or imply that one object morphs.
        lifeShot(transition<.5?previous:incoming,u,a);
      }
    }else lifeShot(shot,u,a);
    feltShot?.draw(ctx,W,H);
    if(!afterBag && u < .75) viewVeil(1 - ease(u, 0, .75));
    if(edit){
      const incoming=LIFE_SHOTS.find(s=>s.start===edit.at),previous=LIFE_SHOTS[LIFE_SHOTS.indexOf(incoming)-1];
      const blend=smooth(seg(u,edit.at,edit.at+edit.duration));
      waterside(previous.key,a,1-blend);waterside(incoming.key,a,blend);
    }else waterside(shot.key, a, afterBag?ease(u,0,.8):1);
    const i = LIFE_SHOTS.indexOf(shot), before = i > 0 ? LIFE_SHOTS[i - 1].gaze : .035;
    const turn = mix(before, shot.gaze, ease(u, shot.start + (lifeEditAt(shot.start)?.duration||0)/2, shot.start + 2.5));
    const hoofElapsed = u - LIFE_SHOTS.at(-1).start;
    const look = ease(hoofElapsed, 3.4, 5.15);
    // This is a fresh life-shot entrance; the following shots keep the same
    // companion and therefore do not replay the small rise.
    const entry = !afterBag && !reduced ? Math.sin(Math.PI * seg(u, 0, 1.6)) : 0;
    companion(companionX(u), 748 - look * 11, 110, a, turn + look * .17, 1, 1, entry);
    if (hoofElapsed > 0 && !reduced) windGrass(hoofElapsed);
    return shot.key;
  }
  function render(time, s, a, projectedSpirit) {
    const b = toBaseTime(time), passage = passageAt(time);
    base();
    if(passage?.id==='snow-formation')return null;
    if (!s.started) { source(.15, a, false, true); return { shot: 'source-intro' }; }
    // Keep the original close-up of the drinking yak, then open onto the new
    // living landscape. The existing drag controls this same composition.
    if (b >= 88 && b < 110 && !passage) {
      const alpha = ease(b, 88, 88.85);
      const observation = pasture(b, s, a, alpha);
      return { shot: 'pastoralLife', lensLabel:observation.label, lensCount:observation.show>.6 ? observation.count : null, lensNames:observation.names||[], lensSubject:observation.subject, lensPhase:observation.detailPhase, lensDwell:observation.dwell, closing:observation.closing };
    }
    if (b >= 110 && b < 118.5 && !passage) {
      const ascent=hoofAscentPose(b,projectedSpirit);
      if (reduced) {
        if (b < 115.5) {
          ctx.save(); photo('hoofClose'); ctx.restore();
        }
        tint(1 - Math.min(1, Math.abs(b - 115.5) / 1.15));
        // No diagonal crossing of the painted legs in reduced-motion mode.
        if(b<115.5)companion(320,737,110,a,.26,1-ease(b,114.4,115.4),1-ease(b,110,111.5));
        else companion(...projectedSpirit,a,-.055,ease(b,115.6,116.6),0);
      } else {
        // First float clear of the hooves, then follow the same image-space
        // gap upward. The character and painted legs share this camera.
        ctx.save();
        ctx.globalAlpha = ascent.plateAlpha;
        photo('hoofClose',ascent.camera.zoom,ascent.camera.x,ascent.camera.y);
        ctx.restore();
        waterside('hoofClose', a, 1 - ease(b, 110, 111.5));
        const breath=Math.sin(a*1.3)*1.6*ascent.handoff;
        companion(ascent.x,ascent.y-breath,ascent.h,a,
          ascent.turn+Math.sin(a*.8)*.012*ascent.handoff,1,1-ease(b,110,111.5));
        windGrass(7+b-110,ascent.tilt);
      }
      return { shot: 'hoof-to-cloud',ascent };
    }
    if (b >= 286 && !passage) {
      source(.2 + .8 * seg(b, 286, 290), a, true); return { shot: 'source-successors' };
    }
    if (!passage) {
      if (b > 10.6 && b < 12) tint(ease(b, 10.6, 12));
      if (b >= 12 && b < 13.4) tint(1 - ease(b, 12, 13.4));
      return null;
    }
    const u = passage.elapsed;
    let shot;
    if (passage.id === 'source') { source(u / 14, a, false, true); shot = 'source-patrol'; }
    if (passage.id === 'life') { shot = life(u, a, s.meadowPlay?.finished); }
    if (passage.id === 'inheritance') {
      if(u>=4.8 && u<8.5){
        drawSpringView(ctx,images.springView,u-4.8,reduced);
        return {shot:'spring-binocular',passage:passage.id,elapsed:u};
      }
      const pose=inheritanceCamera(u);
      ctx.save();
      photo(pose.image||'craft',pose.zoom,pose.x,pose.y);
      if(pose.shot==='source-successors'){
        patrolPair();
        ripple(383,706,a,.6);ripple(580,563,a+1,.3);
      }
      ctx.restore();
      // Continue the same sky and rain across the frozen base-time boundary.
      // The hands are never superimposed; the cut follows a shared gesture.
      drawSkyPass({ctx,cloud,t:206+u,reduced});
      return {shot:pose.shot,passage:passage.id,elapsed:u,camera:pose};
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
