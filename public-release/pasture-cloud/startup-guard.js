// Install before module evaluation: dependency/linking errors occur before load().
(() => {
  let reported=false;
  function startupFailed(event){
    const loading=document.getElementById('asset-loading');
    if(reported||!loading||loading.hidden)return;
    // Ignore unrelated resource events; these listeners handle script failures.
    if(event.type==='error'&&event.target!==window&&event.target?.tagName!=='SCRIPT')return;
    reported=true;
    loading.hidden=true;loading.setAttribute('aria-busy','false');
    const message=document.getElementById('error');
    message.textContent='页面启动没有完成，请点“重新载入”再试一次。';message.hidden=false;
    const start=document.getElementById('start');
    start.hidden=false;start.textContent='重新载入';start.disabled=false;
    start.addEventListener('click',()=>location.reload(),{once:true});
  }
  window.addEventListener('error',startupFailed,true);
  window.addEventListener('unhandledrejection',startupFailed);
})();
