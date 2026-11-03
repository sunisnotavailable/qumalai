const patrol=document.getElementById('patrol');
const caption=document.getElementById('patrolCaption');
document.querySelectorAll('[data-patrol]').forEach(button=>button.addEventListener('click',()=>{
 const group=button.dataset.patrol;
 patrol.src=`assets/patrol-${group}.png`;
 patrol.className=`patrol ${group}`;
 patrol.alt=group==='observer'?'巡护者独自在水边观察记录':'同一巡护者与年轻同行者在水边共同观察记录';
 caption.textContent=group==='observer'?'清晨，有人静静看着水的来处。':'把观察与记录，交给下一双眼睛。';
 document.querySelectorAll('[data-patrol]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
}));
document.getElementById('riderToggle').addEventListener('change',e=>{document.getElementById('rider').hidden=!e.target.checked;});
