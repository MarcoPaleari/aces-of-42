/* Guida contestuale non bloccante; le istruzioni seguono le azioni del giocatore. */
var TutorialCoach = (() => {
  let step=-1,start=null,dragged=false,box=null;
  const instructions=[
    '1 / 3 · Tocca il tuo aereo verde per selezionarlo.',
    '2 / 3 · Trascina il mirino sulla mappa per scegliere la rotta.',
    '3 / 3 · Premi ESEGUI: tutti gli aerei voleranno contemporaneamente.',
    'Ottimo! Per colpire, porta il nemico nel cono di tiro davanti al tuo aereo.'
  ];
  function show(){if(!box)return;box.hidden=step<0;box.querySelector('span').textContent=instructions[step] || '';}
  function startMission(mission){
    if(!box){box=document.createElement('div');box.id='tutorialCoach';box.innerHTML='<span></span><button type="button" aria-label="Chiudi suggerimento">×</button>';box.setAttribute('role','status');document.body.appendChild(box);box.querySelector('button').addEventListener('click',()=>{step=-1;show();});}
    step=mission.tutorial?0:-1;start=null;dragged=false;show();
    document.querySelectorAll('[data-lesson]').forEach(tip=>{tip.hidden=tip.dataset.lesson!==mission.lesson;});
  }
  function connect(canvas,execute){
    canvas.addEventListener('pointerdown',e=>{if(step<0)return;start={x:e.clientX,y:e.clientY,mode:state.pointer.mode};dragged=false;});
    canvas.addEventListener('pointermove',e=>{if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>10)dragged=true;});
    canvas.addEventListener('pointerup',e=>{
      if(!start||step<0)return;
      if(step===0&&!dragged){const p=screenToWorld(e.clientX,e.clientY);const hit=findTouchedHandleOrPlane(p.x,p.y);if(hit?.type==='plane'&&hit.plane.team==='player')step=1;}
      else if(step===1&&dragged&&start.mode==='drag-handle')step=2;
      start=null;show();
    });
    execute.addEventListener('click',()=>{if(step>=0&&step<3){step=3;show();}});
  }
  return {startMission,connect};
})();
