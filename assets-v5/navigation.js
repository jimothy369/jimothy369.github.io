/* Native scrolling, minimal reveal animation, and accessible mobile menu. */
(()=>{
 const menu=document.querySelector('.menu'),nav=document.querySelector('#nav');
 document.documentElement.classList.add('js-menu');
 const close=()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false')};
 menu.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open))});
 nav.addEventListener('click',e=>{if(e.target.closest('a'))close()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const items=[...document.querySelectorAll('[data-reveal]')];
 if(!motion.matches && 'IntersectionObserver' in window){
  document.documentElement.classList.add('js');
  const observer=new IntersectionObserver(entries=>{entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('seen');observer.unobserve(e.target)}})},{threshold:.08});
  items.forEach(el=>observer.observe(el));
 }
 const hero=document.querySelector('.hero');
 if(hero){let pending=false;const update=()=>{pending=false;const y=Math.max(0,window.scrollY);hero.style.setProperty('--parallax',motion.matches?'0px':`${Math.min(y*.10,90)}px`)};window.addEventListener('scroll',()=>{if(!pending){pending=true;requestAnimationFrame(update)}},{passive:true});motion.addEventListener('change',update);update()}
})();

/* The personal page originally had no water script. Load it once there, too.
   Existing homepage, experience and research markup requires no changes. */
if(!document.querySelector('script[src*="/assets-v5/water.js"]')&&!window.__fluidLoaded){
 const script=document.createElement('script');script.src='/assets-v5/water.js?v=5.1.1';script.defer=true;document.head.appendChild(script);
}
