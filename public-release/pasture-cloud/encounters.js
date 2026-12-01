import {LEOPARD_TOPIC} from './science-data.js';

// Anchors are captured once per steady shot. Characters can breathe or look
// around without moving the button out from under the reader's pointer.
const encounters={
 water:{name:'小玛曲',story:'它是故事里的一滴露珠。看见草叶低垂，它想把自己的一点水，送到根边。'},
 horse:{name:'神驹·江噶佩布',story:'江噶佩布是藏族史诗《格萨尔》中格萨尔王的坐骑。在曲麻莱麻多乡的扎加滩，当地人把草滩上的石台与『赛马称王』的故事联系起来。在《黄河从这里出发》里，神驹用蹄声回应小玛曲，陪它踏上云路。这段相遇是我们为河源故事创作的。',sources:[
  ['中国藏学研究中心 · 《格萨尔》史诗研究','https://www.tibetology.ac.cn/2022-05/28/content_41986003.htm'],
  ['中新网《格萨尔赛马称王登基台黄河源头亮相》','https://www.chinanews.com/cul/2016/07-18/7943603.shtml']
 ]},
 maiden:{name:'山巅少女·可可赛极门',story:'她是本作想象的玉珠峰雪之灵。她守着山坡上的积雪，知道春暖时雪会化成水。'},
 leopard:{name:LEOPARD_TOPIC.title,topic:LEOPARD_TOPIC.id},
 sheep:{
  name:'扎什加羊',
  story:'有角的羊一定是公羊吗？\n\n看看这只低头吃草的羊。它头上有一对弯角。光凭这一点，你能猜出它是公羊还是母羊吗？\n\n在扎什加羊里，公羊和母羊都长角。有些羊的角上还能看到深浅相间的条纹。\n\n扎什加羊是曲麻莱牧区的一种绵羊。在曲麻莱的麻多乡，人们还专门繁育这种羊。',
  sources:[
   ['国家家养动物种质资源库《扎什加羊》','https://www.cdad-is.org.cn/admin/Commdscribe/view2?id=5273'],
   ['青海省科技厅《赴曲麻莱县开展畜牧业种质资源创新利用调研工作》','https://www.most.gov.cn/dfkj/qh/zxdt/202206/t20220615_181134.html']
  ]
 }
};
export function encounterAt(b,time,r,project){
 const t=r.localTime;
 if(r.opening?.bankBook){
  const [x,y]=r.opening.bankBook;return {id:'leopard',x,y};
 }
 if(b>=21.9&&b<24.22&&r.opening?.main){
  const p=r.opening.main,[x,y]=project(r.opening.camera,p.x-7,p.y-p.h-11);return {id:'water',x,y};
 }
 if(b>=94.05&&b<97.95&&r.culture?.shot==='pastoralLife')return {id:'sheep',x:280,y:405};
 if(t>=47.75&&t<50.03&&r.horse&&!r.culture&&!r.horse.score.tapPositions.length){
  const [x,y]=project(r.camera,r.horse.x+78,r.horse.y-389);return {id:'horse',x,y};
 }
 if(t>=87.15&&t<91.3&&!r.formation){
  const [x,y]=project(r.camera,3313,-525);return {id:'maiden',x,y};
 }
 return null;
}
export function createEncounters({freeze,resume,openTopic,openScience}){
 const byId=id=>document.getElementById(id);
 const dot=byId('meet-dot'),dialog=byId('meet-card');
 let anchor=null;
 function reset(){anchor=null;dot.hidden=true;}
 function update(next,view){
  if(dialog.open)return;
  if(!next){reset();return;}
  if(anchor?.id!==next.id){
   anchor=next;const info=encounters[next.id];dot.title='认识'+info.name;
   dot.setAttribute('aria-label',dot.title);dot.dataset.character=next.id;
   dot.setAttribute('aria-controls',info.topic||['horse','sheep'].includes(next.id)?'science-dialog':'meet-card');
   dot.hidden=false;

  }
  const dpr=Math.min(devicePixelRatio||1,2);
  dot.style.left=Math.max(96,Math.min(innerWidth-96,(view.x+anchor.x*view.scale)/dpr))+'px';
  dot.style.top=Math.max(78,Math.min(innerHeight-95,(view.y+anchor.y*view.scale)/dpr))+'px';
 }
 dot.onclick=()=>{
  if(!anchor||dialog.open)return;
  const info=encounters[anchor.id];
  if(info.topic||anchor.id==='horse'||anchor.id==='sheep'){(openTopic||openScience)(info.topic||(anchor.id==='horse'?'horse-spirit':'sheep'));return;}
  freeze();
  byId('meet-title').textContent=info.name;
  byId('meet-story').textContent=info.story;
  byId('meet-story').style.whiteSpace=anchor.id==='sheep'?'pre-line':'';
  const note=byId('meet-note');
  note.textContent=info.note||'';note.hidden=!info.note;
  const details=byId('meet-sources'),links=byId('meet-links');
  details.open=false;details.hidden=!info.sources;
  links.replaceChildren();
  for(const [title,url] of info.sources||[]){
   const link=document.createElement('a');
   link.href=url;link.textContent=title;link.target='_blank';link.rel='noopener noreferrer';
   links.append(link);
  }
  dialog.showModal();byId('meet-return').focus();
 };
 byId('meet-return').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{resume();dot.focus({preventScroll:true});});
 return {update,reset,get open(){return dialog.open;}};
}
