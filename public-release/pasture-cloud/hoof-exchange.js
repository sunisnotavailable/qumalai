// Seconds relative to the moment the horse has finished its greeting.
// The water strikes, their echoes and the painted hooves share this score.
export const GREETING = [-1.36, -.63];
// Once the second hoof is down, both the painting and the cloud accept the child.
export const CLOUD_OPENS = GREETING[1];
export const HINT_AFTER = .95;
export const PHRASE_PAUSE = 1.8;
const FORELEG_PREPARATION = .48;
export const LANDING_HOLD = .55;
export const MAX_TAPS = 4;
const demoTaps = [.54, 1.34];

export function phraseClosesAt(taps) {
  if (!taps.length) return Infinity;
  const last = taps.at(-1);
  const lastGap = taps.length > 1 ? last - taps.at(-2) : PHRASE_PAUSE;
  const quiet = taps.length >= MAX_TAPS ? .8 : Math.min(PHRASE_PAUSE, Math.max(1.4,lastGap+.55));
  return last + quiet;
}

export function echoAt(taps, i) {
  return phraseClosesAt(taps) + FORELEG_PREPARATION + (taps[i] - taps[0]);
}

// Shared dialogue phases keep character feedback and instructions in agreement.
export function hoofConversation(score) {
 const {clock,taps,echoes,lastEcho}=score;
 if(!taps.length)return clock<0?'greeting':'invite';
 if(clock<phraseClosesAt(taps))return 'playing';
 if(clock<echoes[0])return 'listening';
 return clock<=lastEcho+LANDING_HOLD?'answer':'depart';
}

export function hoofScore(state, baseTime) {
  const offset = baseTime - 130;
  const demo = !state.hoofTaps?.length && (state.mode === 'auto' || (offset > 0 && (!state.waiting || state.waiting==='cloud')));
  const taps = demo ? demoTaps : state.hoofTaps || [];
  const clock = demo ? offset : offset + (state.hoofClock || 0);
  const echoes = taps.map((_, i) => echoAt(taps, i));
  return { clock, taps, tapPositions: demo ? [] : state.hoofTapPositions || [], echoes, lastEcho: echoes.at(-1) ?? Infinity };
}
