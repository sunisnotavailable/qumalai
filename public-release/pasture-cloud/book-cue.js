// Milliseconds in motion and at rest. Repeat the last cadence until activation.
const hops = [
  { lift: 780, rest: 500 },
  { lift: 650, rest: 360 },
  { lift: 540, rest: 250 },
  { lift: 460, rest: 200 }
];

export function createBookCue(button) {
  const picture = button.querySelector('.book-mark');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let subject = null;
  let seen = false;
  let animations = [];
  let suspended = false;

  function suspend() {
    if (animations.length && !suspended) {
      for (const a of animations) if (a.playState === 'running') a.pause();
      suspended = true;
    }
  }

  function clearMotion() {
    for (const a of animations) a.cancel();
    animations = [];
    suspended = false;
  }

  function reset() {
    clearMotion();
    subject = null;
    seen = false;
  }

  function update(next, visible) {
    if (next !== subject) {
      reset();
      subject = next;
    }
    if (!visible || document.hidden) {
      suspend();
      return;
    }
    if (!subject || seen || motion.matches) return;
    if (animations.length) {
      if (suspended) {
        for (const a of animations) if (a.playState === 'paused') a.play();
        suspended = false;
      }
      return;
    }
    // Count the first three seconds and all later rests on the animation clock.
    let start = 3000;
    animations = hops.map(({lift, rest}, index) => {
      const period = lift + rest;
      const land = lift / period;
      const a = picture.animate([
        {transform: 'translateY(0)', offset: 0, easing: 'ease-in-out'},
        {transform: 'translateY(-4px)', offset: .44 * land, easing: 'ease-in-out'},
        {transform: 'translateY(0)', offset: land},
        {transform: 'translateY(0)', offset: 1}
      ], {delay: start, duration: period, iterations: index === hops.length - 1 ? Infinity : 1});
      start += period;
      return a;
    });
  }

  button.addEventListener('click', () => {
    seen = true;
    clearMotion();
  }, {capture: true});
  motion.addEventListener('change', () => { if (motion.matches) clearMotion(); });
  return {update, suspend, reset};
}
