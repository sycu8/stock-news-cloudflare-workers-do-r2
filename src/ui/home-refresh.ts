/** Refresh the current URL without discarding an in-progress filter/search edit. */
export const homeRefreshScript = `<script id="home-auto-refresh">
(()=>{
  const interval=600000;
  let lastRefresh=Date.now();
  let editing=false;
  document.addEventListener('input',()=>{editing=true;});
  document.addEventListener('change',()=>{editing=true;});
  function refresh(){
    if(document.visibilityState!=='visible'||editing||Date.now()-lastRefresh<interval)return;
    const active=document.activeElement;
    if(active&&(active.matches('input,select,textarea')||active.isContentEditable))return;
    lastRefresh=Date.now();
    location.reload();
  }
  setInterval(refresh,interval);
  document.addEventListener('visibilitychange',refresh);
})();
</script>`;
