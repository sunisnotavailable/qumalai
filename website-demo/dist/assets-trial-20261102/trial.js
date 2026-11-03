const $=id=>document.getElementById(id);
const scenes={
 pasture:{file:'pasture-life.png',tag:'曲麻莱 · 牧区生活',caption:'草场、牛羊与毛织，连着牧家的生活。',alt:'蓝白绘本风牧区：织物帐篷、牧人和牛羊，前景有水面与石头'},
 closeup:{file:'wool-bag-closeup.png',tag:'牧野 · 毛织生活近景',caption:'一件日用的织物，留下手的温度。',alt:'毛袋与衣袖、双手的生活近景，背景延续同一座帐篷'},
 source:{file:'source-wetland.png',tag:'约古宗列 · 河源意象',caption:'从草根之间，看见水的来处。',alt:'高原草甸中的小泉水与蜿蜒细流'},
 zagatang:{file:'zagatang-memory.png',tag:'扎加滩 · 赛马文化意象',caption:'风过草滩，马蹄将接上云的方向。',alt:'草滩上的石台意象、骑马的人和远处观看者'}
};
const stage=$('stage'),camera=$('camera'),scene=$('scene'),veil=$('veil');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let active='pasture',motion=false,busy=false,epoch=0,focus=0,focusNow=0,zoom=0,targetX=0,targetY=0,x=0,y=0,last=0,phase=0,loadError=false;
const images=new Map();
function preload(file){const img=new Image();img.src=`assets/${file}`;images.set(file,img);return img.decode();}
const ready=Promise.all([...Object.values(scenes).map(s=>preload(s.file)),preload('wool-props.png')]);
ready.then(()=>{$('loading').hidden=true;}).catch(()=>{loadError=true;$('loading').textContent='有素材尚未载入，请刷新页面重试。';});
const delay=ms=>new Promise(r=>setTimeout(r,reduce?0:ms));
function update(){const s=scenes[active];scene.src=`assets/${s.file}`;scene.alt=s.alt;$('sceneTag').textContent=s.tag;$('caption').textContent=s.caption;stage.setAttribute('aria-label',s.tag);stage.dataset.scene=active;
 document.querySelectorAll('nav button[data-scene]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.scene===active)));
 $('props').hidden=active!=='pasture'||!$('layers').checked;$('layers').disabled=active!=='pasture';
 $('detail').disabled=!['pasture','closeup'].includes(active);$('detail').textContent=active==='closeup'?'回到牧野':'靠近毛袋';
 $('hint').textContent=active==='pasture'?'轻轻移动鼠标观察；点毛袋进入近景。':active==='closeup'?'观察织物与手的关系，再回到牧野。':'轻轻移动鼠标；也可以让镜头缓慢推近。';
}
async function go(next,approach=false){if(!scenes[next]||next===active||busy||loadError)return;busy=true;const token=++epoch;try{await ready;}catch{busy=false;return;}
 if(approach&&!reduce){camera.style.transformOrigin='79% 70%';focus=1;await delay(650);}
 veil.classList.add('cover');await delay(450);if(token!==epoch)return;
 active=next;focus=focusNow=zoom=phase=0;x=y=targetX=targetY=0;camera.style.transformOrigin=active==='closeup'?'50% 60%':'55% 65%';update();
 await delay(60);veil.classList.remove('cover');await delay(450);busy=false;
}
document.querySelectorAll('nav button[data-scene]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.scene)));
$('detail').addEventListener('click',()=>go(active==='closeup'?'pasture':'closeup',active==='pasture'));
$('bag').addEventListener('click',()=>go('closeup',true));
$('layers').addEventListener('change',update);
$('motion').addEventListener('click',()=>{motion=!motion;$('motion').setAttribute('aria-pressed',String(motion));$('motion').textContent=motion?'停住镜头':'开始缓慢推近';});
stage.addEventListener('pointermove',e=>{if(reduce||busy)return;const r=stage.getBoundingClientRect();targetX=(e.clientX-r.left)/r.width-.5;targetY=(e.clientY-r.top)/r.height-.5;});
stage.addEventListener('pointerleave',()=>{targetX=targetY=0;});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&active==='closeup')go('pasture');});
document.addEventListener('visibilitychange',()=>{last=0;});
function tick(now){const dt=last?Math.min((now-last)/1000,.06):0;last=now;
 if(!document.hidden){const a=1-Math.exp(-dt*4);x+=(targetX-x)*a;y+=(targetY-y)*a;focusNow+=(focus-focusNow)*a;if(motion&&!busy&&!reduce){phase+=dt;zoom=(1-Math.cos(phase/9*Math.PI))*.04;}const scale=reduce?1:1.025+zoom+focusNow*.15;camera.style.transform=`translate(${x*-1.6}%, ${y*-1.1}%) scale(${scale})`;}
 requestAnimationFrame(tick);
}
update();requestAnimationFrame(tick);
