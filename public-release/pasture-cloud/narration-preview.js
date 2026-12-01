const normal=s=>s.replace(/^(小玛曲|神驹|雪之灵)[:：]/,'').replace(/[^\p{Script=Han}a-zA-Z0-9]/gu,'');
const short=[
 ['黄河之水天上来','黄河之水天上来.mp3'],['清晨一颗露珠在草叶上醒来','清晨一颗露珠在草叶上.mp3'],
 ['河的来处藏在云与雪之间','河的来处藏在云与雪之.mp3'],['我叫小玛曲与我一起去看看大地','我叫小玛曲与我一起去.mp3'],
 ['叶尖下一株小芽等待着水','叶尖下一株小芽等待着.mp3'],['沿着这一缕水光滋润脚下的大地','沿着这一缕水光滋润脚.mp3'],
 ['水渗进泥土根边湿润了小芽慢慢舒展','水渗进泥土根边湿润了.mp3'],['我想让更多草木也得到滋养','我想让更多草木也得到.mp3'],
 ['同伴们也靠近了','同伴们也靠近了.mp3'],['我们汇在一起就能走得更远','我们汇在一起就能走得.mp3'],
 ['细流穿过草甸带着共同的愿望','细流穿过草甸带着共同.mp3'],['水面上映出了牧野的生命','水面上映出了牧野的生.mp3'],
 ['看草地里有一道弯弯的水光','看草地里有一道弯弯的.mp3'],['这就是黄河源头的细流往下游去还有更多的水汇进来','这就是黄河源头的细流.mp3'],
 ['水边的草场上羊群正在吃草','水边的草场上羊群正在.mp3'],['草场养育牛羊','草场养育牛羊.mp3'],
 ['帐门边牧人正把羊毛捻成线','帐门边牧人正把羊毛捻.mp3'],['牛毛织成帐篷毛纤维也被做成日用的织物','牛毛织成帐篷毛纤维也.mp3']
].map(([text,file])=>({text,src:'./narration-clips/'+file,start:0,end:null}));
const packs = [], buffers = new Map();
const diagnostics = {last:'', played:[], missing:[], skipped:[], errors:[]};
window.__narrationPreview = diagnostics;
const stage = document.getElementById('stage');
let context, current, source, scheduledAt = 0;
let seenKey = '', seenAt = 0, quietAt = null;
let next = [], viewKey = '', lastTime = 0, lastStart, epoch = 0;
const byId = id => document.getElementById(id);
function seconds(stamp) {
  const [h, m, s] = stamp.replace(',', '.').split(':').map(Number);
  return h * 3600 + m * 60 + s;
}
function parsePack(text, src) {
  const chunks = text.trim().split(/\r?\n\s*\r?\n/).map(block => {
    const [, stamps, ...words] = block.trim().split(/\r?\n/);
    const [start,end] = stamps.split(' --> ').map(seconds);
    return {text:normal(words.join('')), start, end};
  });
  return {chunks, src};
}
function lookup(raw) {
  const text = normal(raw);
  const single = short.find(cue => cue.text === text);
  if (single) return {...single, raw};
  for (const {chunks, src} of packs) {
    for (let i = 0; i < chunks.length; i++) {
      let phrase = '';
      for (let j = i; j < chunks.length; j++) {
        phrase += chunks[j].text;
        if (phrase === text) return {text,raw,src,start:Math.max(0,chunks[i].start-.04),end:chunks[j].end+.09};
        if (!text.startsWith(phrase)) break;
      }
    }
  }
}
function prepareContext() {
  if (!context) context = new AudioContext();
  if (context.state === 'suspended') context.resume().catch(e => diagnostics.errors.push(e.message));
}
for (const event of ['pointerdown','keydown','click']) {
  document.addEventListener(event, prepareContext, {capture:true});
}
async function decoded(src) {
  if (!buffers.has(src)) {
    const result = fetch(src).then(response => {
      if (!response.ok) throw Error(src + ' ' + response.status);
      return response.arrayBuffer();
    }).then(bytes => context.decodeAudioData(bytes));
    buffers.set(src,result);
    result.catch(() => buffers.delete(src));
  }
  return buffers.get(src);
}
function silence() {
  if (!source) return;
  current.offset += Math.max(0, context.currentTime - scheduledAt);
  source.onended = null;
  source.stop();
  source.disconnect();
  source = null;
  stage.dataset.narrationStatus = 'paused';
}
function clear() {
  silence();
  epoch++;
  current = null;
  next = [];
  seenKey = viewKey = '';
  quietAt = null;
}
function frozen(s) {
  return !s.started || s.paused || document.hidden || !!document.querySelector('dialog[open]');
}
const muted = () => byId('sound').getAttribute('aria-pressed') === 'false';
function visibleLines() {
  const end = byId('ending-message');
  if (!end.closest('[hidden],[aria-hidden="true"]')) return end.innerText.split(/\n+/).filter(Boolean);
  for (const id of ['nourish-title','meadow-title','cloud-title','caption']) {
    const element = byId(id);
    if (element.closest('[hidden]')) continue;
    const raw = element.textContent.trim();
    if (id === 'cloud-title' && raw) {
      const line = byId('cloud-detail').textContent.trim();
      if (line === '神驹已经在前方等候，我们随云继续走。' ||
          line === '小玛曲仍记得，曾经滋养过的草场。') return [raw,line];
    }
    if (raw) return [raw];
  }
  return [];
}
// Nominal seconds on screen in shots shorter than their recording.
// The root close-up also has a longer interactive route.
const shortWindows = new Map([
  ['我叫小玛曲与我一起去看看大地',3.3],
  ['毛袋收起日用陪人们走过牧野',2.8],
  ['随我往高处去',.6],
  ['刚才还透亮的天空怎么多了一小片云',2.1],
  ['越过云海玉珠峰的雪线渐渐显现',2.5],
  ['水滋养这里的生命人们也长久守着这片水草',5],
  ['牧人把收好的羊毛捻成线',1.55],
  ['线在指间慢慢变长',1.5],
  ['帐门旁毛袋敞着口',1.3],
  ['一只手按住两根绳交叉的地方',1.9],
  ['绳头穿过了左手还按着交叉处',1.15],
  ['两边一收紧结就留在袋口',2.6],
  ['扎什加羊在找嫩草',1.7],
  ['这片草正等着水',1.7],
  ['我们一起往高处去',.95],
  ['空气上升渐渐冷却',2],
  ['细小云滴在身边出现',1.1],
  ['云出现了',.26],
  ['许多小水滴让云被看见',1.15]
]);
diagnostics.storyStep = (dt,s) => {
  if (!current || !source || muted() || s.paused || !seenKey.split('|').includes(current.cue.text)) return dt;
  if (s.waiting === 'meadow' && !s.meadowPlay.assisted) {
    const meadow = s.meadowPlay;
    // Only the authored beats can run slower. The user's hands stay in control.
    const timedBeat = meadow.phase === 'finish' || meadow.phase === 'spin-enter' ||
      (meadow.phase === 'spin' && ['fix','through'].includes(meadow.work));
    if (!timedBeat) return dt;
  }
  if (s.waiting === 'cloud') {
    const cloud = s.cloudPlay;
    if (cloud.phase === 'out' || cloud.released) {
      const wallTimeLeft = cloud.phase === 'out' ? 3.2-cloud.exitTime : 1.2-cloud.settleTime;
      const spoken = current.offset-current.cue.start + context.currentTime-scheduledAt;
      const queued = next.reduce((seconds,cue) => seconds + cue.end-cue.start,0);
      const remaining = Math.max(.01,current.length-spoken) + queued;
      return dt * Math.max(.01, Math.min(1, (wallTimeLeft-.16)/(remaining+.08)));
    }
    if (!cloud.assisted) return dt;
  }
  const text = current.cue.text;
  // The tent handoff is brief. The ending shortcut starts mid-sentence.
  // Use the time actually left when decoding finishes or a pause ends.
  let nextShot;
  if (text === '帐门边牧人正把羊毛捻成线') nextShot = 124;
  if (text === '水滋养这里的生命人们也长久守着这片水草' && current.joinedLate) nextShot = 412;
  if (nextShot !== undefined) {
    const audioLeft = current.length - (current.offset - current.cue.start) - (context.currentTime - scheduledAt);
    if (audioLeft > .05) return dt * Math.max(.02, Math.min(1, (nextShot-s.time-.16) / audioLeft));
  }
  let windowSeconds = shortWindows.get(text);
  if (text === '水到地面了土粒之间留着细小的空隙') windowSeconds = s.nourishPlay.rootWatch ? 3.25 : 1.9;
  if (text === '小玛曲钻进土缝水顺着土粒间的空隙往下渗') windowSeconds = s.nourishPlay.rootWatch ? 3.25 : 2.45;
  if (!windowSeconds) return dt;
  // Subtract the time the shot already spent waiting for a stable caption.
  return dt * Math.min(1, Math.max(.03, windowSeconds-.35) / current.length);
};
async function play() {
  if (!current || current.loading || source || !context || context.state !== 'running') return;
  const item = current, run = epoch;
  item.loading = true;
  try {
    const buffer = await decoded(item.cue.src);
    if (run !== epoch || current !== item || frozen(window.__pasture.state) || muted()) return;
    const stopAt = Math.min(item.cue.end ?? buffer.duration, buffer.duration);
    item.length = stopAt - item.cue.start;
    const duration = stopAt - item.offset;
    if (duration <= 0) {current = null; return;}
    const voice = context.createBufferSource();
    voice.buffer = buffer;
    voice.connect(context.destination);
    diagnostics.last = item.cue.raw;
    if (!item.started) diagnostics.played.push(item.cue.raw);
    stage.dataset.narration = item.cue.raw;
    stage.dataset.narrationStatus = 'playing';
    scheduledAt = context.currentTime;
    voice.start(scheduledAt, item.offset, duration);
    source = voice;
    item.started = true;
    voice.onended = () => {
      voice.disconnect();
      if (source !== voice) return;
      source = null;
      current = null;
      stage.dataset.narrationStatus = 'paused';
      tick();
    };
  } catch (error) {
    if (run === epoch && current === item) {diagnostics.errors.push(error.message);current = null;}
  } finally {
    item.loading = false;
  }
}
function tick() {
  const game = window.__pasture;
  if (!game) return;
  const s = game.state;
  const start = game.events.findLast(event => event.type === 'start');
  if ((start && start !== lastStart) || s.time < lastTime - 1) clear();
  if (start) lastStart = start;
  lastTime = s.time;
  if (muted()) {
    silence();
    if (frozen(s)) {quietAt = null;return;}
    if (current && !visibleLines().includes(current.cue.raw)) clear();
    const now = performance.now();
    if (current?.started && quietAt !== null) current.offset += (now-quietAt)/1000;
    quietAt = now;
    return;
  }
  quietAt = null;
  if (frozen(s)) {silence();return;}
  const lines = visibleLines();
  const key = lines.map(normal).join('|');
  if (key !== seenKey) {seenKey = key; seenAt = performance.now();}
  // A single transition frame can carry the outgoing shot's fallback caption.
  if (key !== viewKey && performance.now() - seenAt >= 160) {
    viewKey = key;
    for (const cue of next) {
      if (!lines.includes(cue.raw)) diagnostics.skipped.push(cue.raw);
    }
    next = [];
    for (const raw of lines) {
      if (current?.cue.raw === raw) continue;
      const cue = lookup(raw);
      if (cue) {
        next.push(cue);
        if (context && lines.length > 1) decoded(cue.src).catch(() => {});
      }
      else if (!diagnostics.missing.includes(raw)) diagnostics.missing.push(raw);
    }
  }
  if (!current && next.length) {
    const cue = next.shift();
    current = {cue,offset:cue.start,started:false,loading:false,joinedLate:s.time>=409 && s.time<412};
  }
  play();
}
await Promise.all(['narration-life','narration-full','narration-interaction','narration-notes','narration-cloud','narration-cloud-story'].map(async name => {
  try {
    const response = await fetch('./'+name+'.srt');
    if (!response.ok) throw Error(name+' '+response.status);
    packs.push(parsePack(await response.text(),'./'+name+'.mp3'));
  } catch (error) {diagnostics.errors.push(error.message);}
}));
setInterval(tick,50);
document.addEventListener('visibilitychange',tick);
