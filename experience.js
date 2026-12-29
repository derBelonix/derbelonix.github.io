/* BELO VINTAGE / Archive Hunt. Five local daily attempts, points are cosmetic collector progress. */
(function(){
  const root=document.querySelector('.archive-experience');if(!root)return;
  const $=s=>root.querySelector(s),key='belo_archive_hunt_v1';
  const day=()=>new Date().toLocaleDateString('en-CA');
  const fresh=()=>({day:day(),used:[],points:0,total:0});
  let state;try{state=JSON.parse(localStorage.getItem(key)||'null')}catch(e){state=null}
  if(!state||state.day!==day())state=fresh();
  if(!Array.isArray(state.used))state.used=[];
  if(!Number.isFinite(state.points))state.points=0;
  if(!Number.isFinite(state.total))state.total=0;
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(state))}catch(e){}};
  const rank=points=>Math.floor(points/100)+1;
  const pad=n=>String(n).padStart(2,'0');
  function render(){
    $('#ax-points').textContent=String(state.points).padStart(3,'0');
    $('#ax-rank').textContent=pad(rank(state.points));
    $('#ax-left').textContent=pad(Math.max(0,5-state.used.length));
    $('#ax-date').textContent=state.day.replaceAll('-','.');
    $('#ax-progress-fill').style.width=(state.used.length/5*100)+'%';
    root.querySelectorAll('.ax-case').forEach((b,i)=>{
      const opened=state.used.includes(i);b.disabled=opened||state.used.length>=5;
      if(opened){b.classList.add('is-open');b.querySelector('b').textContent='✓';b.querySelector('i').textContent='COLLECTED';}
      else{b.classList.remove('is-open');b.querySelector('b').textContent='?';b.querySelector('i').textContent='OPEN FILE';}
    });
    if(state.used.length>=5)$('#ax-result').textContent='Für heute ist das Archiv geschlossen. Morgen warten fünf neue Fächer auf dich.';
  }
  root.querySelectorAll('.ax-case').forEach(b=>b.addEventListener('click',()=>{
    const i=Number(b.dataset.case);if(state.used.includes(i)||state.used.length>=5)return;
    const points=[10,15,20,25,30][Math.floor(Math.random()*5)];
    state.used.push(i);state.points+=points;state.total++;save();
    b.classList.add('is-open');b.querySelector('b').textContent='+'+points;b.querySelector('i').textContent='POINTS FOUND';
    $('#ax-result').textContent='Nice find. +'+points+' Archive Points. Dein Collector Score wächst.';
    render();
  }));
  render();
})();