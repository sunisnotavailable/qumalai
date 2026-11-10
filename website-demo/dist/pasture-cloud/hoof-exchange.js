// Seconds relative to the moment the horse has finished its greeting.
// The water strikes, their echoes and the painted hooves share this score.
export const GREETING = [-1.36, -.63];
// Once the second hoof is down, both the painting and the cloud accept the child.
export const CLOUD_OPENS = GREETING[1];
export const HINT_AFTER = .95;
export const PHRASE_PAUSE = 1.32;
const FORELEG_PREPARATION = .28;
export const LANDING_HOLD = .55;
export const MAX_TAPS = 4;
const demoTaps = [.54, 1.34];

export function phraseClosesAt(taps) {
  if (!taps.length) return Infinity;
  const last = taps.at(-1);
  const lastGap = taps.length > 1 ? last - taps.at(-2) : PHRASE_PAUSE;
  const quiet = taps.length >= MAX_TAPS ? .64 : Math.min(PHRASE_PAUSE, Math.max(.86,lastGap+.4));
  return last + quiet;
}

export function echoAt(taps, i) {
  return phraseClosesAt(taps) + FORELEG_PREPARATION + (taps[i] - taps[0]);
}

export function hoofScore(state, baseTime) {
  const offset = baseTime - 130;
  const demo = !state.hoofTaps?.length && (state.mode === 'auto' || (offset > 0 && !state.waiting));
  const taps = demo ? demoTaps : state.hoofTaps || [];
  const clock = demo ? offset : offset + (state.hoofClock || 0);
  const echoes = taps.map((_, i) => echoAt(taps, i));
  return { clock, taps, tapPositions: demo ? [] : state.hoofTapPositions || [], echoes, lastEcho: echoes.at(-1) ?? Infinity };
}
