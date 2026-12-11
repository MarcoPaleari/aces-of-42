/* Regole indipendenti dall'interfaccia, utilizzabili anche nei test. */
var MissionRules = (() => {
  const pending=(s,team)=>(s.pendingReinforcements||[]).some(w=>w.team===team&&w.fleet?.length);
  function outcome(s){
    const o=s.currentObjective, planes=s.planes, ground=s.groundUnits;
    const allies=planes.filter(p=>p.team==='player'&&p.alive), enemies=planes.filter(p=>p.team==='enemy'&&p.alive);
    const structure=ground.find(g=>g.id===o.targetId);
    if((o.type==='protect_ground'||o.type==='protect_targets')&&(!structure||!structure.alive))return 'defeat';
    if(!allies.length)return pending(s,'player')?null:'defeat';
    if(o.type==='engage_air'){
      const afterTwo=s.lastAirEngagementTurn>o.minTurns;
      const noTargets=!enemies.length&&!pending(s,'enemy')&&s.lastAirEngagementTurn>0&&s.turn>=o.minTurns;
      return afterTwo||noTargets?'victory':null;
    }
    if(o.type==='protect_targets')return o.requiredIds.every(id=>planes.some(p=>p.id===id&&!p.alive))?'victory':null;
    if(o.type==='destroy_ground')return structure&&!structure.alive?'victory':null;
    if(o.type==='assassinate_boss'){
      const boss=planes.find(p=>p.id===o.targetId);
      if(boss&&!boss.alive)return 'victory';
    }
    if(!enemies.length&&!pending(s,'enemy'))return 'victory';
    return null;
  }
  function stars(s,conditions=[],cumulative=false){
    const results=conditions.slice(0,2).map(c=>{
      if(c.type==='max_turn')return s.turn<=c.max;
      if(c.type==='max_losses')return s.planes.filter(p=>p.team==='player'&&!p.alive).length<=c.max;
      if(c.type==='structure_health'){const g=s.groundUnits.find(g=>g.id===c.targetId);return !!g&&g.maxHp>0&&g.hp/g.maxHp*100>=c.minPercent;}
      return false;
    });
    return 1+(cumulative ? results.findIndex(v=>!v)===-1?results.length:results.findIndex(v=>!v) : results.filter(Boolean).length);
  }
  return {outcome,stars};
})();
