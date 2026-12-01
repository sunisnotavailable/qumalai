import { TOPICS, SNOWFALL_TOPIC, SOURCES, GAME_NAMES, topicAt } from './science-data.js';

import {readingReturn, GAME_GATES, GAME_DESTINATIONS} from './science-return.js';
import {PRESENTATION} from './science-presentation.js';
import {SCIENCE_VIDEOS} from './science-videos.js';

const $=(s,root=document)=>root.querySelector(s);
const iconShapes={
 drop:'<path d="M32 7C26 18 15 29 15 40a17 17 0 0 0 34 0C49 29 38 18 32 7Z"/><path d="M23 41q0 9 9 9"/>',
 grass:'<path d="M32 56V25M32 42Q10 42 9 19q22 0 23 23ZM32 34Q34 13 55 11q0 23-23 23ZM15 57q17-6 34 0"/>',
 sheep:'<path d="M17 43v13m25-13v13M13 23q1-13 12-9 9-10 16 0 14-3 13 11 7 10-5 16H18Q4 39 13 23Z"/><ellipse cx="46" cy="33" rx="10" ry="13"/><path d="M42 30h1m6 0h1"/>',
 yarn:'<circle cx="30" cy="29" r="21"/><path d="M14 17q29-2 34 20M10 26q25-1 34 20M15 40q9-22 23-30M25 48q5-17 23-29M39 48q18 12 18-3"/>',
 bag:'<path d="M15 24h34l3 32H12ZM22 24v-9q10-12 20 0v9M14 35h36M13 44h38M22 34v11m11-11v11m10-11v11"/>',
 cloud:'<path d="M14 48a11 11 0 0 1-1-22 15 15 0 0 1 29-5 13 13 0 0 1 8 27Z"/>',
 book:'<path d="M32 17Q19 8 7 15v37q13-7 25 2 12-9 25-2V15q-12-7-25 2v37M15 24l10 2m-10 8 10 2m14-10 10-2m-10 12 10-2"/>'
};
export const icon=name=>`<svg class="science-icon" viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${iconShapes[name]||iconShapes.drop}</svg>`;
const refs=ids=>ids.map(id=>`<a href="${SOURCES[id].url}" target="_blank" rel="noopener noreferrer">${SOURCES[id].name} ↗</a>`).join('');
export function createScienceLayer({journey,pause,onWater,onMeadow,onCloud}){
 const stage=$('#stage'),dialog=$('#science-dialog'),content=$('#science-content');
 let current='source',restorePlay=false,previousFocus=null,returnContext=null;
 const mark=$('#scene-reading');
 mark.onclick=()=>open(mark.dataset.topic);
 const games={water:{},meadow:{},cloud:{}};
 const getTopic=id=>id==='snowfall'?SNOWFALL_TOPIC:TOPICS.find(t=>t.id===id)||TOPICS[0];
 const canPlayGame=game=>{const s=journey.state;
  if(s.springLeaf?.age>0&&!s.springLeaf.done)return false;
  return !s.started||s.ended||!s.waiting||s.waiting===({water:'nourish',meadow:'meadow',cloud:'cloud'}[game]);
 };
 function renderTopic(id,play=false){
  delete dialog.dataset.view;
  const topic=getTopic(id);const offerGame=topic.game&&canPlayGame(topic.game)&&journey.state.waiting!==GAME_GATES[topic.game];
  const nav=$('#science-tabs');
  const topics=[...TOPICS,SNOWFALL_TOPIC];
  nav.innerHTML=topics.map(t=>`<button type="button" data-topic="${t.id}" aria-pressed="${t.id===id}">${t.tag.split(' · ')[1]}</button>`).join('');
  nav.querySelectorAll('button').forEach(b=>b.onclick=()=>{const id=b.dataset.topic;renderTopic(id);$(`[data-topic="${id}"]`,nav).focus({preventScroll:true});});
  const layout=PRESENTATION[id];
  const steps=layout.steps.map(([title,description],i)=>`${i&&layout.sequence!==false?'<span class="visual-arrow" aria-hidden="true">→</span>':''}<div class="visual-step"><strong>${title}</strong><p>${description}</p></div>`).join('');
  content.innerHTML=`<div class="science-reading visual-reading"><h2 id="science-title">${topic.title}</h2><p class="visual-answer">${layout.answer}</p><figure class="visual-figure ${id==='roots'?'visual-diagram':''}"><img src="${layout.image}" alt="${id==='roots'?'小芽根系与土壤中的水的示意图':topic.title+'的作品插画'}"><figcaption>${id==='roots'?'小芽与水 · 示意图':'作品插画'}</figcaption></figure><div class="visual-steps ${layout.sequence===false?'visual-parallel':''}">${steps}</div>${['life','snow'].includes(id)?`<p class="visual-detail">${topic.short}</p>`:''}${topic.detail?`<p class="visual-detail">${topic.detail}</p>`:''}${topic.ask?`<p class="visual-detail">${topic.ask}</p>`:''}${topic.boundary?`<p class="science-boundary">${topic.boundary}</p>`:''}${offerGame?`<button type="button" class="science-play">${icon(topic.game==='cloud'?'cloud':topic.game==='meadow'?'yarn':'drop')}<span>前往${GAME_DESTINATIONS[topic.game]} · 从头体验<small>${GAME_NAMES[topic.game]}；会离开当前停留的位置</small></span><span aria-hidden="true">↗</span></button>`:''}<details class="science-sources"><summary>资料依据</summary>${refs(topic.sources)}</details></div><div id="science-game" hidden></div>`;
  const videos=SCIENCE_VIDEOS[id]||[];
  if(videos.length){
   const section=document.createElement('section');section.className='science-videos';
   const heading=document.createElement('h3');heading.textContent='视频';section.append(heading);
   for(const item of videos){
    if(!item?.src)continue;
    const figure=document.createElement('figure'),label=document.createElement('figcaption'),video=document.createElement('video');
    label.textContent=item.title||'了解更多';video.controls=true;video.preload='none';video.playsInline=true;
    video.src=item.src;if(item.poster)video.poster=item.poster;
    figure.append(label,video);section.append(figure);
   }
   $('.science-sources',content).before(section);
  }
  if(offerGame)$('.science-play',content).onclick=()=>showGame(topic);
  if(play&&offerGame)showGame(topic);
  content.scrollTop=0;
  updateReturn();
 }
 function showGame(topic){
  if(!canPlayGame(topic.game))return;
  if(topic.game==='meadow'){playMeadow();return;}
  if(topic.game==='water'){
   playWater();return;
  }
  if(topic.game==='cloud'){playCloud();return;}
 }
 function open(id=current,play=false){
  if(play&&!canPlayGame(getTopic(id).game))play=false;
  if((id==='cloud'||id==='cycle')&&play){playCloud();return;}
  if(id==='life'&&play){playMeadow();return;}
  if(id==='roots'&&play){playWater();return;}
  if(!dialog.open){returnContext=readingReturn(journey.state,current);updateReturn();previousFocus=document.activeElement;restorePlay=journey.state.started&&!journey.state.paused&&!journey.state.ended;if(restorePlay)pause();stage.dataset.scienceOpen='true';dialog.showModal();}
  renderTopic(id,play);$('#science-tabs button[aria-pressed="true"]').focus({preventScroll:true});
 }
 function updateReturn(){
  const r=returnContext;
  $('#science-return').textContent=`回到${r.place} · ${r.action} →`;
  dialog.dataset.returnKind=r.kind;
 }
 function close(){if(!dialog.open)return;dialog.close();}
 dialog.addEventListener('close',()=>{
  content.querySelectorAll('video').forEach(video=>video.pause());
  delete stage.dataset.scienceOpen;
  if(restorePlay&&journey.state.paused&&!journey.state.ended&&!document.hidden)pause();restorePlay=false;
  if(previousFocus?.isConnected&&!previousFocus.hidden)previousFocus.focus({preventScroll:true});
 });
 dialog.addEventListener('keydown',e=>{e.stopPropagation();});
 dialog.addEventListener('keyup',e=>e.stopPropagation());
 // Native modal focus/inertness keeps scene gestures and keyboard shortcuts out.
 $('#science-return').onclick=close;
 $('#science-open').onclick=()=>open(current);
 $('#science-ending').onclick=()=>open('cycle');
 function playWater(){
  if(!canPlayGame('water'))return;
  if(journey.state.waiting==='nourish'){
   restorePlay=true;close();return;
  }
  restorePlay=false;close();onWater();
 }
 function playMeadow(){
  if(!canPlayGame('meadow'))return;
  if(journey.state.waiting==='meadow'){restorePlay=true;close();return;}
  restorePlay=false;close();onMeadow();
 }
 function playCloud(){
  if(!canPlayGame('cloud'))return;
  if(journey.state.waiting==='cloud'){restorePlay=true;close();return;}
  restorePlay=false;close();onCloud();
 }
 function update(s,sceneTopic){
  current=sceneTopic||topicAt(s.time);
  const reading=$('#science-open');
  const label='阅读 · '+getTopic(current).tag.split(' · ')[1];
  if(reading.textContent!==label)reading.textContent=label;
  reading.hidden=s.ended||!s.started;
 }
 return {update,open,get isOpen(){return dialog.open;},get gameState(){return games;}};
}
