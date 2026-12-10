/* Ciclo di missione, messaggi di rinforzo e risultato persistente. */
var MissionRuntime = (() => {
  const direction=w=>{const x=(w.x-1280)/1280,y=(w.y-960)/960;return Math.abs(x)>=Math.abs(y)?(x<0?'ovest':'est'):(y<0?'nord':'sud');};
  const desc=c=>c.label||({max_losses:`Perdite massime: ${c.max}`,max_turn:`Entro il turno ${c.max}`,structure_health:`Struttura almeno al ${c.minPercent}%`}[c.type]||c.type);
  function briefing(m){
    const lines=(m.reinforcements||[]).map(w=>`${w.team==='player'?'Alleati':'Nemici'}: turno ${w.turn}, da ${direction(w)}`);
    const stars=['★ Completa l’obiettivo',...(m.stars||[]).map(c=>'★ '+desc(c))];
    const extra=[...lines,...stars];if(extra.length)document.getElementById('briefingObjective').textContent+='\n\n'+extra.join('\n');
  }
  function markers(){
    if(state.phase!=='planning')return;
    for(const w of state.pendingReinforcements||[]){
      ctx.save();ctx.translate(w.x,w.y);ctx.scale(1/state.camera.zoom,1/state.camera.zoom);ctx.strokeStyle=w.team==='player'?'#65d6a5':'#ff9991';ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(0,0,24,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(-12,0);ctx.lineTo(12,0);ctx.moveTo(0,-12);ctx.lineTo(0,12);ctx.stroke();
      ctx.textAlign='center';ctx.font='bold 13px Inter, sans-serif';ctx.fillText(`${w.team==='player'?'ALLEATI':'NEMICI'} · T${w.turn} · ${direction(w).toUpperCase()}`,0,-34);ctx.restore();
    }
  }
  function radar(x,y,w,h){
    if(state.phase!=='planning')return;
    ctx.save();ctx.font='bold 9px Inter,sans-serif';ctx.textAlign='center';
    for(const wave of state.pendingReinforcements||[]){
      const px=x+wave.x/MAP_WIDTH*w,py=y+wave.y/MAP_HEIGHT*h;
      ctx.strokeStyle=wave.team==='player'?'#65d6a5':'#ff9991';ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=1.5;
      ctx.beginPath();ctx.rect(px-4,py-4,8,8);ctx.stroke();ctx.fillText('T'+wave.turn,px,py-6);
    }
    ctx.restore();
  }
  function init(m){state.currentMissionData=m;state.victoryLocked=false;state.victoryStars=0;state.continuingVictory=false;const b=document.getElementById('finishAfterVictory');if(b)b.hidden=true;}
  function saveBest(){
    const id=state.currentMissionData?.id;if(!id)return;
    try {const key='aces.missionStars.v1',data=JSON.parse(localStorage.getItem(key)||'{}');data[id]=Math.max(data[id]||0,state.victoryStars);localStorage.setItem(key,JSON.stringify(data));const select=document.getElementById('missionSelect'),value=select.value;populateMissionDropdown();select.value=value;}catch{}
  }
  function best(m){try{return JSON.parse(localStorage.getItem('aces.missionStars.v1')||'{}')[m.id]||0;}catch{return 0;}}
  function controls(choice){
    document.getElementById('restartGameBtn').hidden=choice;
    document.getElementById('nextMissionBtn').hidden=choice;
    document.getElementById('victoryChoice').hidden=!choice;
  }
  function result(choice){
    state.phase=choice?'victory_choice':'gameover';
    showGameOverModal(true,state.planes.filter(p=>p.team==='player'&&p.alive).length);
    document.getElementById('gameOverTitle').textContent=choice?'Obiettivo completato!':'Vittoria confermata';
    document.getElementById('gameOverDesc').textContent=`${'★'.repeat(state.victoryStars)}${'☆'.repeat(3-state.victoryStars)} · Stelle fissate al successo.${choice?' Concludi oppure continua a combattere.':''}`;
    controls(choice);document.getElementById('finishAfterVictory').hidden=true;updateHUD();
  }
  function advance(){
    state.turn++;const arrivals=deployReinforcements();state.phase='planning';state.undoStack=[];
    state.planes.forEach(p=>{if(!p.alive)return;p.activeAbilityId=null;p.customPlanned=false;const c=getPlaneStats(p),d=(c.minSpeed+c.maxSpeed)*.5;p.plan=computeFlightPlan(p,p.x+Math.cos(p.angle)*d,p.y+Math.sin(p.angle)*d);});
    if(!state.planes.some(p=>p.id===state.selectedPlaneId&&p.alive))state.selectedPlaneId=state.planes.find(p=>p.alive&&p.team==='player')?.id||null;
    planEnemyTurns();updateHUD();document.getElementById('finishAfterVictory').hidden=!state.continuingVictory;
    if(!arrivals)showToast(state.selectedPlaneId?`Turno ${state.turn}: pianifica le rotte`:'Attendi i rinforzi alleati: premi ESEGUI');
  }
  function finish(){
    if(state.victoryLocked){
      const alive=state.planes.some(p=>p.team==='player'&&p.alive), enemy=state.planes.some(p=>p.team==='enemy'&&p.alive);
      const pending=state.pendingReinforcements||[];
      if((!alive&&!pending.some(w=>w.team==='player'))||(!enemy&&!pending.some(w=>w.team==='enemy'))){result(false);return;}
      advance();return;
    }
    const outcome=MissionRules.outcome(state);
    if(outcome==='defeat'){state.phase='gameover';showGameOverModal(false,state.planes.filter(p=>p.team==='player'&&p.alive).length);controls(false);updateHUD();return;}
    if(outcome==='victory'){
      state.victoryLocked=true;state.victoryStars=MissionRules.stars(state,state.currentMissionData?.stars||[]);saveBest();result(true);return;
    }
    advance();
  }
  function connect(){
    document.getElementById('continueVictory').addEventListener('click',()=>{
      document.getElementById('gameOverModal').classList.add('hidden');document.getElementById('gameOverModal').classList.remove('flex');
      state.continuingVictory=true;
      const enemies=state.planes.some(p=>p.team==='enemy'&&p.alive),future=(state.pendingReinforcements||[]).some(w=>w.team==='enemy');
      if(!enemies&&!future){result(false);return;}advance();
    });
    document.getElementById('finishVictory').addEventListener('click',()=>result(false));
    document.getElementById('finishAfterVictory').addEventListener('click',()=>result(false));
  }
  return {init,briefing,markers,radar,finish,connect,best};
})();
