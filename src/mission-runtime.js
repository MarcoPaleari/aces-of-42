/* Ciclo di missione, messaggi di rinforzo e risultato persistente. */
var MissionRuntime = (() => {
  const desc=c=>c.label||({max_losses:`Perdite massime: ${c.max}`,max_turn:`Entro il turno ${c.max}`,structure_health:`Struttura almeno al ${c.minPercent}%`}[c.type]||c.type);
  let radioQueue=[],announced=new Set(),pendingFinish=false,finaleResolution=null;
  function directionFor(w){
    const side=Reinforcements.edge(w,MAP_WIDTH,MAP_HEIGHT);
    if(side==='east'||side==='west'){
      const prefix=w.y<MAP_HEIGHT/3?'nord-':w.y>MAP_HEIGHT*2/3?'sud-':'';
      return prefix+(side==='east'?'est':'ovest');
    }
    const prefix=side==='north'?'nord':'sud';
    return prefix+(w.x<MAP_WIDTH/3?'-ovest':w.x>MAP_WIDTH*2/3?'-est':'');
  }
  function radioText(w){
    const n=w.fleet.length,units=`${n} ${n===1?'velivolo':'velivoli'}`,from=directionFor(w);
    return w.team==='player'?`Qui rinforzi. ${units} da ${from}. Siamo in vista.`:`Contatto a ${from}. ${units} ${n===1?'nemico':'nemici'} in avvicinamento.`;
  }
  function showRadio(){
    const modal=document.getElementById('radioModal');
    if(!radioQueue.length){modal.hidden=true;return;}
    document.getElementById('toastBanner').classList.add('opacity-0');
    const wave=radioQueue[0],message=wave.text||radioText(wave);
    document.getElementById('radioTitle').textContent=wave.call || (wave.team==='player'?(state.currentMissionData?.front==='axis'?'TRASMISSIONE ASSE':'TRASMISSIONE ALLEATA'):'ALLARME RADAR');
    document.getElementById('radioMessage').textContent=message;modal.hidden=false;
    document.getElementById('radioContinue').focus?.();
    if(typeof CampaignMusic!=='undefined')CampaignMusic.radio(wave.team==='enemy');
    if(typeof audio!=='undefined'&&audio.enabled)audio.playRadio?.();
  }
  function reports(){
    const m=state.currentMissionData;
    return (m?.front==='axis'?m.axisBriefing?.radio:m?.radio)||[];
  }
  function announce(){
    if(state.aceArrival){radioQueue.push(state.aceArrival);state.aceArrival=null;}
    for(const cue of reports()){
      if(cue.turn===state.turn&&!announced.has(cue)){announced.add(cue);radioQueue.push(cue);}
    }
    const incoming=Reinforcements.preview(state.pendingReinforcements||[],state.turn,state).filter(w=>!announced.has(w));
    for(const wave of incoming)announced.add(wave);
    if(state.currentMissionData?.groupRadio&&incoming.length>1){
      if(!radioQueue.length)radioQueue.push({call:'CONTROLLO',text:incoming.map(w=>w.fleet.length+' '+(w.team==='player'?'amici':'nemici')+' da '+directionFor(w)+'.').join(' ')});
    }else radioQueue.push(...incoming);
    if(radioQueue.length&&document.getElementById('radioModal').hidden)showRadio();
    else if(!radioQueue.length)document.getElementById('radioModal').hidden=true;
  }
  function markers(){
    if(state.phase!=='planning')return;
    for(const w of Reinforcements.preview(state.pendingReinforcements||[],state.turn,state)){
      const side=Reinforcements.edge(w,MAP_WIDTH,MAP_HEIGHT),anchor=Reinforcements.entry(w,{},MAP_WIDTH,MAP_HEIGHT);
      ctx.save();ctx.translate(anchor.x,anchor.y);ctx.scale(1/state.camera.zoom,1/state.camera.zoom);ctx.strokeStyle=w.team==='player'?'#65d6a5':'#ff9991';ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(0,0,24,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(-12,0);ctx.lineTo(12,0);ctx.moveTo(0,-12);ctx.lineTo(0,12);ctx.stroke();
      ctx.textAlign=side==='west'?'left':side==='east'?'right':'center';ctx.font='bold 13px Inter, sans-serif';ctx.fillText(`${w.team==='player'?'AMICI':'NEMICI'} · ${directionFor(w).toUpperCase()}`,0,-34);ctx.restore();
      if(w.turn===state.turn+1){
        for(const plane of w.fleet){
          const point=Reinforcements.entry(w,plane,MAP_WIDTH,MAP_HEIGHT),scale=Math.max(1,.75/state.camera.zoom);
          const ghost={id:'preview-'+plane.id,team:w.team,planeClass:plane.planeClass,activeAbilityId:null};
          ctx.save();ctx.translate(point.x,point.y);ctx.scale(scale,scale);drawBiplane(ghost,0,0,plane.angle,true);ctx.restore();
        }
      }
    }
  }
  function radar(x,y,w,h){
    if(state.phase!=='planning')return;
    ctx.save();ctx.font='bold 9px Inter,sans-serif';ctx.textAlign='center';
    for(const wave of Reinforcements.preview(state.pendingReinforcements||[],state.turn,state)){
      const entry=Reinforcements.entry(wave,{},MAP_WIDTH,MAP_HEIGHT),px=x+entry.x/MAP_WIDTH*w,py=y+entry.y/MAP_HEIGHT*h;
      ctx.strokeStyle=wave.team==='player'?'#65d6a5':'#ff9991';ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=1.5;
      ctx.beginPath();ctx.rect(px-4,py-4,8,8);ctx.stroke();ctx.fillText(wave.team==='player'?'A':'N',px,py-6);
    }
    ctx.restore();
  }
  function init(m){radioQueue=[];announced=new Set();pendingFinish=false;finaleResolution=null;state.finaleOptional=false;state.finaleCorridorOpen=false;document.getElementById('radioModal').hidden=true;state.aceArrival=null;state.lastAirEngagementTurn=0;state.gasClouds=[];state.victoryAtStart=false;state.currentMissionData=m;state.victoryLocked=false;state.victoryStars=0;state.continuingVictory=false;const b=document.getElementById('finishAfterVictory');if(b)b.hidden=true;}
  const scoreKey='aces.missionStars.v1', sessionScores={};
  function scores(){
    try { return JSON.parse(localStorage.getItem(scoreKey)) || {}; }
    catch { return {}; }
  }
  function score(data,id){
    const value=data[id];
    return Math.max(sessionScores[id]||0, Number.isInteger(value)&&value>=1&&value<=3 ? value : 0);
  }
  function saveBest(){
    const id=state.currentMissionData?.progressId||state.currentMissionData?.id;
    if(!id)return;
    const data=scores();
    sessionScores[id]=Math.max(score(data,id),state.victoryStars);
    try { localStorage.setItem(scoreKey,JSON.stringify({...data,...sessionScores})); } catch {}
  }
  function best(m,front=document.getElementById('frontSelect')?.value){
    return score(scores(),front==='axis'&&m.axisBriefing ? m.id+':axis' : m.id);
  }
  function controls(choice){
    document.getElementById('restartGameBtn').hidden=false;
    document.getElementById('nextMissionBtn').hidden=false;
    document.getElementById('victoryChoice').hidden=!choice;
    const finale=state.currentObjective?.type==='finale';document.getElementById('finishFinale').hidden=!(finale&&choice);
    document.getElementById('resultActions').hidden=!!(finale&&choice);
    document.getElementById('continueVictory').textContent=finale?(state.currentObjective.runnerTeam==='player'?'RISCHIA PER I DISPERSI':'INTERCETTA I DISPERSI'):'CONTINUA A COMBATTERE';
  }
  function result(choice){
    state.phase=choice?'victory_choice':'gameover';
    showGameOverModal(true,state.planes.filter(p=>p.team==='player'&&(p.alive||p.escaped)).length);
    document.getElementById('gameOverTitle').textContent=choice?'Obiettivo completato!':'Vittoria confermata';
    if(state.currentObjective?.type==='pursuit'&&state.currentObjective.rendezvous&&state.currentObjective.runnerTeam==='player')document.getElementById('gameOverTitle').textContent=choice?'Uscita raggiunta!':'Fuga riuscita';
    if(state.currentObjective?.type==='pursuit'&&state.currentObjective.rendezvous?.kind==='meeting'&&state.currentObjective.runnerTeam==='player')document.getElementById('gameOverTitle').textContent='Ricongiungimento riuscito';
    if(state.currentObjective?.type==='convoy'&&state.groundUnits?.find(g=>g.id===state.currentObjective.targetId)?.arrived)document.getElementById('gameOverTitle').textContent=state.currentObjective.arrivalText||'La petroliera è arrivata in porto';
    const stars=document.getElementById('victoryStars');stars.hidden=false;stars.setAttribute('aria-label',`${state.victoryStars} stelle su 3`);stars.innerHTML=Array.from({length:3},(_,i)=>`<span class="${i<state.victoryStars?'earned':'empty'}" aria-hidden="true">★</span>`).join('');
    document.getElementById('gameOverDesc').textContent=choice?'Scegli la prossima missione oppure continua a combattere.':'Obiettivo completato.';
    if(state.currentObjective?.type==='finale'&&choice)document.getElementById('gameOverDesc').textContent=state.currentObjective.runnerTeam==='player'?'Risultato acquisito. Concludi oppure resta in volo per i tre dispersi.':'Risultato acquisito. Concludi oppure resta in volo per intercettare i tre dispersi.';
    if(state.currentObjective?.type==='survive'||state.currentObjective?.type==='escape'){
      const m=state.currentMissionData;
      const chapter=CHAPTERS.find(c=>c.missions.at(-1)===m.id);
      if(chapter){
        const entries=CAMPAIGN_MISSIONS.filter(a=>chapter.missions.includes(a.id));
        const total=entries.reduce((sum,a)=>sum+best(a,m.front),0);
        document.getElementById('gameOverTitle').textContent=chapter.title+' · Atto completato';
        document.getElementById('gameOverDesc').textContent=(m.front==='axis'?'Asse':'Alleati')+' · '+total+' su '+entries.length*3+' stelle nell’atto';
      }
    }
    controls(choice);document.getElementById('finishAfterVictory').hidden=true;updateHUD();
  }
  function advance(){
    state.turn++;
    if(state.currentObjective?.type==='overlord')Airlift.activate(state);
    for(const g of state.groundUnits||[])if(g.readyTurn===state.turn)g.alive=true;
    const arrivals=deployReinforcements();state.phase='planning';state.undoStack=[];
    state.planes.forEach(p=>{if(!p.alive)return;if(p.autonomous){if(state.currentObjective?.type==='finale')planFinaleAutonomous(p);return;}p.activeAbilityId=null;p.fireAbilityId=null;p.customPlanned=false;const c=getPlaneStats(p),d=(c.minSpeed+c.maxSpeed)*.5;p.plan=computeFlightPlan(p,p.x+Math.cos(p.angle)*d,p.y+Math.sin(p.angle)*d);});
    if(!state.planes.some(p=>p.id===state.selectedPlaneId&&p.alive))state.selectedPlaneId=state.planes.find(p=>p.alive&&!p.autonomous&&p.team==='player')?.id||null;
    planEnemyTurns();updateHUD();document.getElementById('finishAfterVictory').hidden=!state.continuingVictory;
    if(!state.victoryLocked&&state.currentObjective?.type==='pursuit'){const reached=MissionRules.outcome(state);if(reached){state.victoryAtStart=reached==='victory';finish();return;}}
    if(typeof CampaignMusic!=='undefined')CampaignMusic.turn(state);
    const upcoming=Reinforcements.preview(state.pendingReinforcements||[],state.turn,state);
    if(state.aceArrival||upcoming.length||(!state.victoryLocked&&reports().some(c=>c.turn===state.turn)))announce();else if(!arrivals)showToast(state.selectedPlaneId?`Turno ${state.turn}: pianifica le rotte`:(state.currentObjective?.type==='convoy'?'Segui il convoglio: premi ESEGUI':'Attendi i rinforzi: premi ESEGUI'));
  }
  function finish(){
    const m=state.currentMissionData, cues=m?.front==='axis'?m.axisBriefing?.eventRadio:m?.eventRadio;
    if(cues&&!state.victoryLocked){
      const events={contact:state.lastAirEngagementTurn>0,rendezvous:state.planes.some(p=>p.alive&&p.reachedRendezvous&&(state.currentObjective.runnerIds||[]).includes(p.id))};
      for(const key of ['contact','rendezvous'])if(events[key]&&cues[key]&&!announced.has('event:'+key)){announced.add('event:'+key);radioQueue.push(cues[key]);}
      if(radioQueue.length){pendingFinish=true;state.phase='radio';showRadio();return;}
    }
    if(state.victoryLocked&&state.currentObjective?.type==='finale'){
      if(Finale.optionalDone(state)||(!state.planes.some(p=>p.team==='player'&&p.alive&&!p.autonomous)&&!(state.pendingReinforcements||[]).some(w=>w.team==='player'&&w.fleet.some(p=>!p.autonomous)))){finaleEpilogue('victory');return;}
      advance();return;
    }
    if(state.victoryLocked){
      const alive=state.planes.some(p=>p.team==='player'&&p.alive), enemy=state.planes.some(p=>p.team==='enemy'&&p.alive);
      const pending=state.pendingReinforcements||[];
      if((!alive&&!pending.some(w=>w.team==='player'))||(!enemy&&!pending.some(w=>w.team==='enemy'))){result(false);return;}
      advance();return;
    }
    const outcome=MissionRules.outcome(state);
    const o=state.currentObjective;
    if(outcome&&state.currentMissionData?.isHangar){
      state.phase='gameover';
      HangarUI.result(outcome);
      return;
    }
    if(!outcome&&o?.airlift&&!announced.has('release')&&state.planes.some(p=>p.alive&&p.planeClass==='horsa'&&p.released)){
      announced.add('release');
      radioQueue.push({call:o.attackerTeam==='player'?'OSSERVATORIO':'TRAINO',text:o.attackerTeam==='player'?'Primi alianti in volo libero. Lasciate i traini e puntate agli Horsa!':'Primo cavo sganciato. Coprite gli alianti fino ai campi!'});
      pendingFinish=true;state.phase='radio';showRadio();return;
    }
    if(!outcome&&o?.type==='battery_hunt'&&!announced.has('scan'+state.turn)){
      const report=BatteryHunt.report(state);
      if(report){
        announced.add('scan'+state.turn);radioQueue.push(report);
        pendingFinish=true;state.phase='radio';showRadio();return;
      }
    }
    if(!outcome&&o?.type==='crossing'&&o.exit&&!announced.has('return')){
      const closed=state.groundUnits.filter(g=>o.targetIds.includes(g.id)&&!g.alive).length;
      if(closed>=o.required){
        announced.add('return');
        const order=o.attackerTeam==='player'?'Rotta ovest, tutti al segnale sulla costa. Chi è già passato copra i Mitchell!':'Virano a ovest. Intercettate i Mitchell prima che raggiungano la costa!';
        radioQueue.push({call:'STRETTO DI MESSINA',text:order});
        pendingFinish=true;state.phase='radio';showRadio();return;
      }
    }
    if(outcome&&o?.type==='escape'&&o.transit&&!announced.has('final')){
      const through=state.planes.filter(p=>p.escaped&&o.bomberIds.includes(p.id)).length;
      const passed=(outcome==='victory')===(o.attackerTeam==='player');
      const text=passed?(through>=o.required?'Ho contato '+through+' quadrimotori sulla rotta sud. La formazione è fuori tiro.':'Abbiamo perso gli intercettori. La rotta verso sud è libera.')
        :through?'Ne sono passati solo '+through+'. Abbiamo perso il resto della formazione.':'Nessun Liberator sul segnale. La rotta è chiusa.';
      announced.add('final');
      radioQueue.push({call:'POSTO COSTIERO',text});
      pendingFinish=true;state.phase='radio';showRadio();return;
    }
    if(outcome && o?.type==='survive' && !announced.has('final')){
      const held=(outcome==='victory')===(o.defenderTeam==='player');
      const text=held?(state.turn>=o.limitTurn?o.successCall:'Cielo libero. I rinforzi possono passare.'):'Nessun contatto nel varco. La costa resta coperta.';
      announced.add('final');
      radioQueue.push({call:'CONTROLLO COSTIERO',text});
      pendingFinish=true;state.phase='radio';showRadio();return;
    }
    if(outcome==='defeat'&&o?.type==='finale'){finaleEpilogue('defeat');return;}
    if(outcome==='defeat'){
      let reason;
      if(o?.type==='bridges')reason=o.attackerTeam==='enemy'?'La colonna non ha raggiunto l’altra sponda.':'La colonna ha raggiunto l’altra sponda.';
      if(o?.type==='recon')reason=o.attackerTeam==='player'?'Il ricognitore non è rientrato con fotografie valide entro la scadenza.':'Il ricognitore avversario è rientrato con fotografie valide.';
      if(o?.type==='battery_hunt')reason=o.attackerTeam==='enemy'?'Le due batterie hanno smesso di sparare.':
        state.turn>=o.limitTurn?'I mezzi da sbarco sono ancora sotto tiro.':'I Lightning rimasti non hanno abbastanza bombe.';
      if(o?.lossLimit)reason='La tua pattuglia ha subito troppe perdite e deve lasciare la gola.';
      if(o?.type==='escape'&&o.transit){
        const through=state.planes.filter(p=>p.escaped&&o.bomberIds.includes(p.id)).length;
        reason='Liberator passati a sud: '+through+' su '+o.bomberIds.length+'. '+(o.attackerTeam==='player'?'Servivano almeno '+o.required+' rientri.':'Non siamo riusciti a chiudere la rotta a sud.');
      }
      if(o?.type==='crossing'&&o.exit){
        const closed=state.groundUnits.filter(g=>o.targetIds.includes(g.id)&&!g.alive).length;
        reason=o.attackerTeam==='enemy'?'Due moli chiusi. I superstiti sono rientrati sotto la copertura delle batterie.'
          :!state.planes.some(p=>o.bomberIds.includes(p.id)&&(p.alive||p.escaped))?'Nessun B-25 è sopravvissuto.'
          :closed<o.required?'All’alba erano ancora aperti almeno due moli.'
          :state.planes.some(p=>p.closedPier&&p.alive&&p.reachedRendezvous)?'Tempo scaduto. Parte della formazione è rimasta fuori dal punto di raccolta.'
          :'Nessuno dei B-25 che hanno chiuso i moli è tornato al segnale.';
      }
      if(o?.type==='pursuit'&&o.requireAll)reason=o.runnerTeam==='player'?'Uno dei due dispersi è caduto prima del ricongiungimento.':'I due dispersi hanno superato il blocco.';
      if(o?.type==='overlord'){
        const r=MissionRules.landingStatus(state);
        reason=o.attackerTeam==='player'?'Gli Alleati sono a terra in entrambi i settori.':r.possibleAir<o.requiredGliders?'Troppi alianti perduti.':r.possibleSea<o.requiredShips?'Lo sbarco è stato respinto.':'Tempo scaduto prima del ricongiungimento.';
      }
      if(o?.type==='raid'&&o.limitTurn)reason=o.attackerTeam==='enemy'?
        (state.groundUnits.some(g=>g.id===o.targetId&&g.alive)?'Nessun difensore è rimasto in volo.':'La pista è fuori uso.'):'La pista è ancora operativa.';
      if(o?.type==='survive'&&o.rendezvous)reason=o.defenderTeam==='player'?'Nessuno dei due Spitfire ha potuto guidare i rinforzi.':'I rinforzi hanno trovato la via per la costa.';
      document.getElementById('victoryStars').hidden=true;state.phase='gameover';
      showGameOverModal(false,state.planes.filter(p=>p.team==='player'&&(p.alive||p.escaped)).length,reason);
      if(state.currentObjective?.type==='pursuit'&&state.currentObjective.runnerTeam==='enemy'&&state.planes.some(p=>(p.alive||p.escaped)&&p.reachedRendezvous))document.getElementById('gameOverTitle').textContent=state.currentObjective.rendezvous?.kind==='meeting'?'Il nemico ha raggiunto il punto d’incontro':'Il nemico ha raggiunto l’uscita';controls(false);updateHUD();return;}
    if(outcome==='victory'){
      state.victoryLocked=true;state.victoryStars=MissionRules.stars(state,state.currentMissionData?.stars||[],state.currentMissionData?.cumulativeStars===true);saveBest();
      const remaining=state.planes.some(p=>p.team==='enemy'&&p.alive)||(state.pendingReinforcements||[]).some(w=>w.team==='enemy'&&w.fleet?.length&&!Reinforcements.optional(w,state));
      const canFight=state.planes.some(p=>p.team==='player'&&p.alive&&!p.autonomous)||(state.pendingReinforcements||[]).some(w=>w.team==='player'&&w.fleet?.length);
      if(o?.type==='finale'){result(true);return;}
      result(remaining && canFight && !state.currentObjective?.finishOnSuccess);return;
    }
    advance();
  }
  function finaleEpilogue(outcome){
    if(finaleResolution)return;
    finaleResolution=outcome;state.phase='radio';state.finaleOptional=false;
    document.getElementById('gameOverModal').classList.add('hidden');document.getElementById('gameOverModal').classList.remove('flex');
    document.getElementById('finishAfterVictory').hidden=true;
    if(typeof CampaignMusic!=='undefined')CampaignMusic.epilogue?.();
    const lines=Finale.rollCall(state);
    radioQueue=[{call:'ULTIMO APPELLO',text:lines.length?lines.join('\n'):'Nessun velivolo rientrato in formazione.'}];showRadio();
  }
  function finaleResult(){
    const won=finaleResolution==='victory';finaleResolution=null;
    if(won){state.victoryStars=Math.max(state.victoryStars,MissionRules.stars(state,state.currentMissionData?.stars||[],state.currentMissionData?.cumulativeStars===true));saveBest();result(false);}
    else{state.phase='gameover';document.getElementById('victoryStars').hidden=true;showGameOverModal(false,state.planes.filter(p=>p.team==='player'&&(p.alive||p.escaped)).length,'La missione non ha raggiunto il suo obiettivo.');controls(false);}
    const entries=CAMPAIGN_MISSIONS.slice(1).filter(m=>!m.isTestScenario),front=state.currentMissionData.front;
    const total=entries.reduce((sum,m)=>sum+best(m,front),0);
    document.getElementById('gameOverTitle').textContent=won?'Campagna completata':'Ultimo appello';
    document.getElementById('gameOverDesc').textContent=(won?'Vittoria confermata.':'Missione non riuscita.')+'\nStelle campagna · '+total+' su '+entries.length*3;
    updateHUD();
  }
  function connect(){
    document.getElementById('radioContinue').addEventListener('click',()=>{radioQueue.shift();showRadio();if(!radioQueue.length&&finaleResolution){finaleResult();return;}if(!radioQueue.length&&pendingFinish){pendingFinish=false;finish();}});
    document.getElementById('continueVictory').addEventListener('click',()=>{
      document.getElementById('gameOverModal').classList.add('hidden');document.getElementById('gameOverModal').classList.remove('flex');
      state.continuingVictory=true;
      if(state.currentObjective?.type==='finale'){state.finaleOptional=true;if(Finale.optionalDone(state)){finaleEpilogue('victory');return;}advance();return;}
      const enemies=state.planes.some(p=>p.team==='enemy'&&p.alive),future=(state.pendingReinforcements||[]).some(w=>w.team==='enemy');
      if(!enemies&&!future){result(false);return;}
      if(state.victoryAtStart){state.victoryAtStart=false;state.phase='planning';document.getElementById('finishAfterVictory').hidden=false;updateHUD();return;}advance();
    });
    document.getElementById('finishFinale').addEventListener('click',()=>finaleEpilogue('victory'));
    document.getElementById('finishAfterVictory').addEventListener('click',()=>{if(state.currentObjective?.type==='finale'){finaleEpilogue('victory');return;}const next=document.getElementById('nextMissionBtn');if(!next.classList.contains('hidden'))next.click();else result(false);});
  }
  return {init,markers,radar,finish,connect,best,announce,radioText};
})();
