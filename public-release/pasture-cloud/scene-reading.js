// Coordinates are in the same 1600 × 900 frame as the painted scene.
// The clock only chooses when a book appears. Opening it is always optional.
const marks = {
  source: [1050, 540, '草原里的黄河'],
  dew: [425, 330, '露珠从哪里来？'],
  roots: [1170, 355, '小芽从哪里喝水？'],
  life: [400, 270, '毛袋和马毡是怎么用的？'],
  horse: [999, 277, '赛马的故事'],
  cloud: [490, 330, '这片云是怎么来的？'],
  snowfall: [1280, 360, '云里的雪花是怎么长大的？'],
  snow: [1080, 460, '雪落到山上以后，水去了哪里？'],
  cycle: [440, 370, '一滴水，后来还能去哪儿？'],
  patrol: [755, 100, '巡护员为什么要做记录？']
};

export function readingScene(b, passage, state) {
  if (passage?.id === 'source') return 'source';
  if (passage?.id === 'life') {
    if (passage.elapsed >= 26) return 'horse';
    if (passage.elapsed >= 8) return 'life';
    return null;
  }
  if (passage?.id === 'snow-formation') return passage.elapsed >= 7 ? 'snowfall' : null;
  if (passage?.id === 'inheritance') return passage.elapsed >= 8.5 ? 'patrol' : null;
  if (b >= 13 && b < 24.2) return 'dew';
  if (b >= 31.4 && b < 45) return 'roots';
  if (state.waiting === 'meadow' && state.meadowPlay.phase === 'spin' &&
      !['draw','to-bag'].includes(state.meadowPlay.work)) return 'life';
  if (b >= 139 && b < 151) return 'cloud';
  if (b >= 182 && b < 198) return 'snow';
  if (b >= 226 && b < 250) return 'cycle';
  return null;
}

export function placeReadingMark(button, topic, view, targets, snowOverlays, feltBook = false) {
  button.hidden = !topic;
  if (!topic) return;
  const [defaultX, defaultY, label] = marks[topic];
  const [x, y] = feltBook && topic === 'life' ? [825, 150] : [defaultX, defaultY];
  if (button.dataset.topic !== topic) {
    button.dataset.topic = topic;
    button.title = label;
    button.setAttribute('aria-label', '阅读科普 · ' + label);
  }
  const ratio = Math.min(devicePixelRatio || 1, 2);
  const scale = view.scale / ratio;
  const fit = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const top = fit((view.y + y * view.scale) / ratio, 90, innerHeight - 150);
  const left = fit((view.x + x * view.scale) / ratio, 34, innerWidth - 34);
  // Keep the whole hit area clear, including the length of a wind stroke.
  const blocks = targets.map(t => ({
    left: view.x / ratio + (Math.min(t.x, t.endX ?? t.x) - t.rx) * scale - 32,
    right: view.x / ratio + (Math.max(t.x, t.endX ?? t.x) + t.rx) * scale + 32,
    top: view.y / ratio + (Math.min(t.y, t.endY ?? t.y) - t.ry) * scale - 32,
    bottom: view.y / ratio + (Math.max(t.y, t.endY ?? t.y) + t.ry) * scale + 32
  }));
  // The drag hint follows the snowflake; captions also move between shots.
  // Reserve the book radius, its four-pixel lift and breathing room around text.
  if (topic === 'snowfall' || topic === 'snow') {
    for (const el of snowOverlays) {
      if (el.hidden || !el.textContent.trim()) continue;
      const box = el.getBoundingClientRect();
      if (box.width && box.height) blocks.push({
        left: box.left - 31, right: box.right + 31,
        top: box.top - 31, bottom: box.bottom + 35
      });
    }
  }
  const candidates = [[left, top], [innerWidth-left, top], [left, 100], [innerWidth-left, 100]];
  const clear = candidates.find(([cx,cy]) => blocks.every(box =>
    cx < box.left || cx > box.right || cy < box.top || cy > box.bottom));
  button.hidden = !clear;
  if (clear) {
    button.style.left = clear[0] + 'px';
    button.style.top = clear[1] + 'px';
  }
}
