// The existing last twelve seconds become a coda, rather than a new end timer.
// Pause, reading, replay and deterministic previews all use the story clock.
const ease=(t,a,b)=>{const p=Math.max(0,Math.min(1,(t-a)/(b-a)));return p*p*(3-2*p);};
export function endingCoda(time,end){
 const u=time-(end-12);
 return {active:u>=0,heading:ease(u,4,6),poem:ease(u,7,8.5),
  quiet:ease(u,2.8,4),actions:time>=end,
  phase:u<0?'story':u<4?'landscape':u<7?'title':u<12?'poem':'actions'};
}
