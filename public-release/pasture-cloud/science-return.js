import {topicAt} from './science-data.js';
import {passageAt} from './culture-timeline.js';

const places={patrol:'巡护现场',source:'云河开场',dew:'清晨草叶旁',roots:'草甸',life:'牧野',horse:'神驹身边',cloud:'云中',snow:'玉珠峰',cycle:'源流之间'};
export const GAME_GATES={water:'nourish',meadow:'meadow',cloud:'cloud'};
export const CHOICE_NAMES={roots:'小芽',life:'牧野',cloud:'升云'};
export const GAME_DESTINATIONS={water:'小芽旁',meadow:'牧野',cloud:'升云段'};

// Capture once, before pausing for reading. Reading another topic never changes
// the story's return destination, play state, or unfinished interaction.
export function readingReturn(s,sceneTopic){
 let place=sceneTopic==='leopard'?'溪石旁':places[topicAt(s.time)],action='继续观看',kind='watch';
 let detail='从刚才停下的画面接着播放，不会跳到新读的知识场景。';
 if(!s.started)return {place:'开场',action:'选择体验方式',kind:'intro',detail:'回到开场后，选择亲手体验或观看故事。'};
 if(s.ended)return {place:'片尾',action:'看看旅途的终点',kind:'ending',detail:'回到片尾画面，不会重新开始故事。'};
 const passage=passageAt(s.time);
 if(passage?.id==='life'&&passage.elapsed>=26)place='扎加滩';
 const waiting=s.mode==='interactive'&&s.waiting;
 const gates={
  nourish:['小芽旁','亲手送水','牵着小玛曲，把水送到根边。已经送出的水会保留。'],
  gather:['同伴身边','点一下邀请','轻点一位同伴，看看它怎样回应你。'],
  pasture:['牧野','继续用放大镜观察','移动放大镜，接着看草叶、羊和牧人。找到的发现会保留。'],
  meadow:['牧野','继续润草根','牵小玛曲，把水送到草根；刚才的进度会保留。'],
  hoof:['神驹身边','点水纹，回应马蹄','轻点小玛曲脚下的水纹，停手后听神驹回应。'],
  cloud:['小玛曲身边','继续向上牵','牵着小玛曲向上，云出现后松手。刚才升到的位置会保留。'],
  snow:['雪坡','继续落雪','牵住雪态小玛曲，放到雪坡上。刚才的位置会保留。'],
 };
 if(gates[waiting]){
  [place,action,detail]=gates[waiting];kind='operate';
  if(waiting==='meadow'){
   const p=s.meadowPlay?.phase;
   if(p==='graze'){place='羊群旁';action='继续拨草尖';detail='捏住草尖，拨到羊嘴边，再松手看看它吃草。';}
   else if(p==='spin'){place='牧人身边';const work=s.meadowPlay.work;action=work==='pack'?'收起线团':work==='thread'?'把绳头穿过圈':work==='cinch'?'接着拉紧袋结':'继续牵线';detail='回到刚才的毛袋旁，接着完成手里的动作。';if(['to-bag','drop','fix','through'].includes(work)){kind='watch';action='继续观看';}}
   else if(p&&p!=='water'){action='继续看动作';kind='watch';detail='先看完刚才的变化，下一步需要动手时会有提示。';}
  }
  if(waiting==='snow'&&passageAt(s.time)?.id==='snow-formation'){place='云中';action='继续牵引';detail='牵住刚化成雪的小玛曲，轻轻向下带。刚才的位置会保留。';}
  if(waiting==='hoof'&&s.hoofTaps?.length){action='听神驹回应';kind='watch';detail='刚才的水声已经送出。回去听神驹接着回应，不用重新点。';}
  if(waiting==='cloud'&&s.cloudPlay?.fromWisp){place='薄云旁';action='托起这股风';detail='沿着小玛曲身旁的风纹向上拖，刚才升到的位置会保留。';}
  if(waiting==='cloud'&&(s.cloudPlay?.released||s.cloudPlay?.assisted||s.cloudPlay?.phase==='out')){action='继续看升云';kind='watch';detail='接着看已经开始的升云动作，不用重新牵。';}
  if(waiting==='nourish'&&s.nourishPlay?.rootWatch){
   const root=s.nourishPlay.rootWatch;
   place='小芽根边';
   if(root.branch===null&&!root.auto&&root.age>=3.25){kind='operate';action='选一处土隙';detail='回到刚才的土壤近景，点一处水光，观察水怎样渗向细根。';}
   else {kind='watch';action='继续观察';detail='回到原来的土壤近景，接着观察小芽。';}
  }
  if(waiting==='nourish'&&s.nourishPlay?.assisted){action='继续看送水';kind='watch';detail='接着看小玛曲送水的演示，不用重新操作。';}
 }
 if(s.springLeaf?.age>0&&!s.springLeaf.done && !s.ended){place='春叶旁';action='继续看春叶';detail='回到刚才的画面，可以向下拉叶片，或等风吹来。';}
 if(s.paused){detail=`画面仍停在刚才的位置。回去后点“继续同行”，再${action}。`;action='保持暂停';kind='paused';}
 return {place,action,kind,detail};
}
