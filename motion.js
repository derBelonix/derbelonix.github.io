/* BELO VINTAGE · Motion system. No dependencies. */
(()=>{
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const header=document.querySelector('.bar');
 const updateHeader=()=>header?.classList.toggle('is-scrolled',scrollY>24);
 updateHeader();addEventListener('scroll',updateHeader,{passive:true});
 const revealTargets=['.hero-txt','.leine','.index-intro','.index-interactive','.shop-h','.category-panel','.grid','.service','.foot'];
 if(!reduce&&'IntersectionObserver'in window){
  document.documentElement.classList.add('reveal-ready');
  const io=new IntersectionObserver(entries=>entries.forEach(entry=>{
   if(entry.isIntersecting){entry.target.classList.add('is-visible');io.unobserve(entry.target)}
  }),{threshold:.12,rootMargin:'0px 0px -35px 0px'});
  revealTargets.forEach(sel=>document.querySelectorAll(sel).forEach((el,i)=>{
   el.dataset.reveal='';el.style.setProperty('--reveal-delay',Math.min(i%4,3)*85+'ms');io.observe(el);
  }));
 }
 const glow=document.querySelector('.archive-experience');
 if(glow&&!reduce&&matchMedia('(pointer:fine)').matches){
  glow.addEventListener('pointermove',e=>{
   const r=glow.getBoundingClientRect();
   glow.style.setProperty('--motion-x',((e.clientX-r.left)/r.width*100)+'%');
   glow.style.setProperty('--motion-y',((e.clientY-r.top)/r.height*100)+'%');
  },{passive:true});
 }
 const note=document.querySelector('.index-note');
 document.querySelectorAll('.index-tab').forEach(tab=>tab.addEventListener('click',()=>{
  if(!note)return;
  note.classList.add('is-changing');
  setTimeout(()=>note.classList.remove('is-changing'),reduce?0:180);
 }));
})();
