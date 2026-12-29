/* BELO VINTAGE® — tactile archive interactions */
(function(){
  'use strict';
  const label=document.getElementById('label-flip');
  const turn=document.getElementById('label-turn');
  function flip(){
    if(!label)return;
    const active=label.classList.toggle('is-flipped');
    label.setAttribute('aria-pressed',String(active));
    label.setAttribute('aria-label',active?'Archiv-Etikett zurückdrehen':'Archiv-Etikett umdrehen');
    if(turn)turn.innerHTML=active?'TURN IT BACK <span>↶</span>':'TURN THE LABEL <span>↗</span>';
  }
  if(label)label.addEventListener('click',flip);
  if(turn)turn.addEventListener('click',flip);

  const notes={
    find:{no:'01 / 03',title:'THE FIND',copy:'Keine endlosen Kollektionen. Jedes Teil wird einzeln ausgewählt und muss seinen Platz im Archiv verdienen.'},
    check:{no:'02 / 03',title:'THE CHECK',copy:'Marke, Größe, Zustand und Maße gehören dazu. Du sollst wissen, was du bekommst, bevor es bei dir ankommt.'},
    keep:{no:'03 / 03',title:'THE NEXT LIFE',copy:'Einzelstücke statt Nachproduktionen. Was weg ist, ist weg. Gute Kleidung darf weiterziehen.'}
  };
  const tabs=[...document.querySelectorAll('.index-tab')];
  const no=document.getElementById('index-note-no');
  const title=document.getElementById('index-note-title');
  const copy=document.getElementById('index-note-copy');
  tabs.forEach(tab=>tab.addEventListener('click',()=>{
    const note=notes[tab.dataset.note];if(!note)return;
    tabs.forEach(t=>{const active=t===tab;t.classList.toggle('is-active',active);t.setAttribute('aria-pressed',String(active));});
    if(no)no.textContent=note.no;
    if(title)title.textContent=note.title;
    if(copy){
      copy.animate?.([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{duration:260,easing:'ease-out'});
      copy.textContent=note.copy;
    }
  }));
})();