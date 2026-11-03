// Added passages share the story clock. The original choreography keeps its
// own coordinate in time so no input gate drifts away from its painted pose.
const additions = [
  { id: 'source', at: 12, duration: 14 },
  { id: 'life', at: 110, duration: 44 },
  { id: 'inheritance', at: 286, duration: 18 },
];
let offset = 0;
export const PASSAGES = Object.freeze(additions.map(p => {
  const start = p.at + offset; offset += p.duration;
  return Object.freeze({ ...p, start, end: start + p.duration });
}));
export function toStoryTime(baseTime) {
  return baseTime + PASSAGES.reduce((sum, p) => sum + (baseTime >= p.at ? p.duration : 0), 0);
}
export function toBaseTime(storyTime) {
  let shift = 0;
  for (const p of PASSAGES) {
    if (storyTime < p.start) break;
    if (storyTime < p.end) return p.at;
    shift += p.duration;
  }
  return storyTime - shift;
}
export function passageAt(time) {
  const passage = PASSAGES.find(p => time >= p.start && time < p.end);
  return passage ? { ...passage, elapsed: time - passage.start } : null;
}
export const CULTURE_ASSETS = Object.freeze({
  river: '../assets-wave3-20261102/assets/yoguzonglie-basin.png',
  snowfield: '../assets-wave3-20261102/assets/yuzhu-landform.png',
  pastoralLife: '../assets-trial-20261102/assets/pasture-life.png',
  bagClose: '../assets-trial-20261102/assets/wool-bag-closeup.png',
  tentLife: '../assets-wave3-20261102/assets/tent-life.png',
  feltUse: '../assets-wave3-20261102/assets/felt-pad-use.png',
  raceGround: '../assets-wave2-20261102/assets/zagatang-clean.png',
  groundRider: '../assets-wave2-20261102/assets/ground-rider.png',
  hoofClose: '../assets-wave2-20261102/assets/hoof-closeup.png',
  patrol: '../assets-wave2-20261102/assets/patrol-observer.png',
  successors: '../assets-wave2-20261102/assets/patrol-successors.png',
  craft: '../assets-wave2-20261102/assets/craft-inheritance.png',
});

export function cultureText(time) {
  const passage = passageAt(time), b = toBaseTime(time);
  if (passage?.id === 'source') return {
    chapter: '约古宗列 · 河源景观', place: '青海 · 曲麻莱 / 约古宗列',
    caption: passage.elapsed < 7 ? '在曲麻莱，细小的水流，汇成河的起点。' : '有人守着这片水草，等待每一个清晨。',
  };
  if (passage?.id === 'life') {
    const u = passage.elapsed;
    return { chapter: u < 28 ? '牧区生活 · 织物里的温度' : '扎加滩 · 赛马的记忆',
      place: u < 10 ? '牛毛帐篷' : u < 19 ? '毛袋' : u < 28 ? '马毡' : '曲麻莱 · 扎加滩',
      caption: u < 10 ? '草场养育牛羊，毛织物留住生活的温暖。'
        : u < 19 ? '毛袋收起日用，织物挡住风。'
        : u < 28 ? '一块马毡，铺在即将出发的马背上。'
        : u < 38 ? '在扎加滩，人们记得格萨尔赛马称王的故事。'
        : '马蹄踏过草滩，回声随风，去往云间。' };
  }
  if (passage?.id === 'inheritance') return {
    chapter: '相续 · 生活与守护', place: passage.elapsed < 8 ? '一双手，教会另一双手' : '约古宗列 · 守护的延续',
    caption: passage.elapsed < 8 ? '手中的经验，也传给了下一代。' : '水滋养这里的生活。人们，也一代代守着水的源头。',
  };
  if (b >= 90 && b < 110) return { place: '曲麻莱 · 牧区生活' };
  if (b >= 149 && b < 159) return { place: '玉珠峰', chapter: '玉珠峰 · 云后见山' };
  if (b >= 286) return { place: '青海 · 曲麻莱', chapter: '曲麻莱 · 源流不息' };
  return null;
}
