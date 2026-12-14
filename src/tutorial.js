/* Guida contestuale non bloccante; le istruzioni seguono le azioni del giocatore. */
var TutorialCoach = (() => {
  let step=-1,start=null,dragged=false,box=null;
  const instructions=[
    '1 / 3 · Tocca il tuo aereo oppure trascinalo subito per scegliere la rotta.',
    '2 / 3 · Trascina il mirino. Resta dentro la cornice dorata per non perdere l’aereo.',
    '3 / 3 · Premi ESEGUI: tutti gli aerei voleranno contemporaneamente.',
    'Ottimo! Per colpire, porta il nemico nel cono di tiro davanti al tuo aereo.'
  ];
  function show(){if(!box)return;box.hidden=step<0;box.querySelector('span').textContent=instructions[step] || '';const canvas=box.querySelector('canvas'),ctx=canvas?.getContext('2d');if(ctx&&step>=0){ctx.clearRect(0,0,180,60);ctx.fillStyle='#849785';ctx.fillRect(0,0,180,60);const plane=state.planes.find(p=>p.team==='player'&&p.alive);if(plane)drawBiplane({...plane,isBriefing:true},35,30,0,true,ctx);ctx.strokeStyle='#f8d78a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(55,30);ctx.lineTo(130,30);ctx.stroke();ctx.fillStyle='#f3c55c';ctx.beginPath();ctx.arc(135,30,12,0,Math.PI*2);ctx.fill();ctx.fillStyle='#1b2a25';ctx.font='bold 14px sans-serif';ctx.fillText(step===2?'▶':'➤',130,35);}}
  function startMission(mission){
    if(!box){box=document.createElement('div');box.id='tutorialCoach';box.innerHTML='<canvas width="180" height="60" aria-label="Schema dei comandi"></canvas><span></span><button type="button" aria-label="Chiudi suggerimento">×</button>';box.setAttribute('role','status');document.body.appendChild(box);box.querySelector('button').addEventListener('click',()=>{step=-1;show();});}
    step=mission.tutorial?0:-1;start=null;dragged=false;show();
    document.querySelectorAll('[data-lesson]').forEach(tip=>{tip.hidden=tip.dataset.lesson!==mission.lesson;});
  }
  function connect(canvas,execute){
    canvas.addEventListener('pointerdown',e=>{if(step<0)return;start={x:e.clientX,y:e.clientY,mode:state.pointer.mode};dragged=false;});
    canvas.addEventListener('pointermove',e=>{if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>10)dragged=true;});
    canvas.addEventListener('pointerup',e=>{
      if(!start||step<0)return;
      if(step===0&&!dragged){const p=screenToWorld(e.clientX,e.clientY);const hit=findTouchedHandleOrPlane(p.x,p.y);if(hit?.type==='plane'&&hit.plane.team==='player')step=1;}
      else if(step<=1&&dragged&&start.mode==='drag-handle'&&getSelectedPlane()?.customPlanned)step=2;
      start=null;show();
    });
    execute.addEventListener('click',()=>{if(step===2){step=3;show();}});
  }
  return {startMission,connect};
})();
