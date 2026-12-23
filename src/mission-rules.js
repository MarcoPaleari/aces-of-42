/* Regole indipendenti dall'interfaccia, utilizzabili anche nei test. */
var MissionRules = (() => {
  const pending=(s,team)=>(s.pendingReinforcements||[]).some(w=>w.team===team&&w.fleet?.length&&!(w.entryCondition&&s.currentMissionData?.front==='allied'&&w.team==='enemy'));
  function landingStatus(s){
    const o=s.currentObjective;
    const gliders=s.planes.filter(p=>p.autonomous&&p.planeClass==='horsa');
    const ships=s.groundUnits.filter(g=>o.shipIds.includes(g.id));
    return {landed:gliders.filter(p=>p.landed).length,arrived:ships.filter(g=>g.arrived).length,
      possibleAir:gliders.filter(p=>p.landed||p.alive||p.airliftPending).length,possibleSea:ships.filter(g=>g.arrived||g.alive||g.airliftPending).length};
  }
  function outcome(s){
    const o=s.currentObjective, planes=s.planes, ground=s.groundUnits;
    const allies=planes.filter(p=>p.team==='player'&&p.alive), enemies=planes.filter(p=>p.team==='enemy'&&p.alive);
    const structure=ground.find(g=>g.id===o.targetId);
    const result=team=>team==='player'?'victory':'defeat';
    const other=team=>team==='player'?'enemy':'player';
    const idsAlive=ids=>(ids||[]).some(id=>planes.some(p=>p.id===id&&p.alive));
    if(o.type==='eliminate_all'&&o.lossLimit){
      const lost=team=>planes.filter(p=>p.team===team&&!p.alive&&!p.escaped).length;
      const ours=lost('player'),theirs=lost('enemy');
      if(Math.max(ours,theirs)>=o.lossLimit&&ours!==theirs)return ours<theirs?'victory':'defeat';
    }
    if(o.type==='finale')return Finale.outcome(s);
    if(o.type==='bridges'){
      const column=ground.find(g=>g.id===o.targetId);
      const bridges=o.bridgeIds.map(id=>ground.find(g=>g.id===id));
      if(!column?.alive||bridges.every(g=>!g?.alive)||(column.bridgeCommitted&&!ground.find(g=>g.id===column.bridgeCommitted)?.alive))return result(o.attackerTeam);
      if(column.arrived)return result(other(o.attackerTeam));
      if(s.turn>=o.limitTurn)return result(o.attackerTeam);
      return null;
    }
    if(o.type==='recon'){
      const scout=planes.find(p=>p.id===o.scoutId&&p.team===o.attackerTeam);
      if(scout?.alive&&scout.reconReturned)return result(o.attackerTeam);
      if(!scout?.alive||s.turn>=o.limitTurn)return result(other(o.attackerTeam));
      return null;
    }
    if(o.type==='battery_hunt'){
      const left=ground.filter(g=>g.bombOnly&&!g.decoy&&g.alive).length;
      if(!left)return result(o.attackerTeam);
      const armed=planes.filter(p=>p.alive&&o.strikeIds.includes(p.id)&&!p.released).length;
      if(armed<left||s.turn>=o.limitTurn)return result(other(o.attackerTeam));
      return null;
    }
    if(o.type==='survive'){
      const defenders=planes.some(p=>p.alive&&p.team===o.defenderTeam&&o.survivorIds.includes(p.id));
      if(!defenders)return result(other(o.defenderTeam));
      const attackers=other(o.defenderTeam);
      if(!planes.some(p=>p.alive&&p.team===attackers)&&!pending(s,attackers))return result(o.defenderTeam);
      if(s.turn>=o.limitTurn){
        const z=o.rendezvous;
        const held=!z||planes.some(p=>p.alive&&o.survivorIds.includes(p.id)&&Math.hypot(p.x-z.x,p.y-z.y)<=z.radius);
        return result(held?o.defenderTeam:attackers);
      }
      return null;
    }
    if(o.type==='crossing'){
      const closed=ground.filter(g=>o.targetIds.includes(g.id)&&!g.alive).length;
      if(closed>=o.required){
        if(!o.exit)return result(o.attackerTeam);
        const airborne=planes.filter(p=>p.alive&&p.team===o.attackerTeam);
        if(!airborne.some(p=>p.closedPier&&o.bomberIds.includes(p.id)))return result(other(o.attackerTeam));
        if(airborne.every(p=>p.reachedRendezvous)&&!pending(s,o.attackerTeam))return result(o.attackerTeam);
      }else if(s.turn>=o.strikeTurn||!idsAlive(o.bomberIds))return result(other(o.attackerTeam));
      if(s.turn>=o.limitTurn)return result(other(o.attackerTeam));
      return null;
    }
    if(o.type==='overlord'){
      const {landed,arrived,possibleAir,possibleSea}=landingStatus(s);
      if(landed>=o.requiredGliders&&arrived>=o.requiredShips)return result(other(o.attackerTeam));
      if(possibleAir<o.requiredGliders||possibleSea<o.requiredShips||s.turn>=o.limitTurn)return result(o.attackerTeam);
      return null;
    }
    if(o.type==='raid'){
      if(!structure||!structure.alive)return result(o.attackerTeam);
      if(o.limitTurn&&s.turn>=o.limitTurn)return result(other(o.attackerTeam));
      if(!idsAlive(o.bomberIds)&&!(s.pendingReinforcements||[]).some(w=>w.team===o.attackerTeam&&(w.fleet||[]).some(p=>(o.bomberIds||[]).includes(p.id))))return result(other(o.attackerTeam));
      if(!allies.length&&!pending(s,'player'))return 'defeat';
      return null;
    }
    if(o.type==='pursuit'){
      if(o.extractSurvivors&&o.rendezvous){
        const runners=planes.filter(p=>p.alive&&o.runnerIds.includes(p.id));
        if(!runners.length)return result(other(o.runnerTeam));
        return runners.every(p=>p.reachedRendezvous)?result(o.runnerTeam):null;
      }
      if(o.requireAll&&o.rendezvous){
        const group=o.runnerIds.map(id=>planes.find(p=>p.id===id&&p.alive));
        if(group.some(p=>!p))return result(other(o.runnerTeam));
        if(group.every(p=>p.reachedRendezvous)||(!planes.some(p=>p.team!==o.runnerTeam&&p.alive)&&!pending(s,other(o.runnerTeam))))return result(o.runnerTeam);
        return null;
      }
      if(!idsAlive(o.runnerIds))return result(other(o.runnerTeam));
      if(o.rendezvous){if((o.runnerIds||[]).some(id=>planes.some(p=>p.id===id&&p.alive&&p.reachedRendezvous)))return result(o.runnerTeam);if(!allies.length&&!pending(s,'player'))return 'defeat';return null;}
      if(idsAlive(o.reliefIds)||(!idsAlive(o.pursuerIds)&&!(s.pendingReinforcements||[]).some(w=>w.team===other(o.runnerTeam))))return result(o.runnerTeam);
    }
    if(o.type==='convoy'){
      if(!structure||!structure.alive)return result(o.attackerTeam);
      if(structure.arrived)return result(other(o.attackerTeam));
      if(!planes.some(p=>p.team===o.attackerTeam&&p.alive)&&!pending(s,o.attackerTeam))return result(other(o.attackerTeam));
      return null;
    }
    if(o.type==='escape'){
      const required=o.required||1;
      const group=planes.filter(p=>o.bomberIds.includes(p.id));
      const arrived=group.filter(p=>p.escaped).length;
      const due=(s.pendingReinforcements||[]).flatMap(w=>w.fleet||[]).filter(p=>o.bomberIds.includes(p.id)).length;
      const remaining=due+group.filter(p=>p.alive&&!p.escaped).length;
      if(arrived>=required){
        if(o.transit&&remaining&&s.turn<o.limitTurn)return null;
        return result(o.attackerTeam);
      }
      if(arrived+remaining<required||s.turn>=o.limitTurn)return result(other(o.attackerTeam));
      if(!allies.length&&!pending(s,'player'))return 'defeat';
      return null;
    }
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
      if(c.type==='finale_missing')return Finale.missingCount(s)>=c.min;
      if(c.type==='recon_photos')return (s.reconPhotos||[]).filter(id=>(s.reconTrueIds||[]).includes(id)).length>=c.min;
      if(c.type==='escaped')return s.planes.filter(p=>p.escaped&&s.currentObjective.bomberIds.includes(p.id)).length>=c.min;
      if(c.type==='max_turn')return s.turn<=c.max;
      if(c.type==='max_losses')return s.planes.filter(p=>p.team==='player'&&!p.alive&&!p.escaped&&!p.airliftPending).length<=c.max;
      if(c.type==='structures_destroyed')return c.ids.every(id=>s.groundUnits.some(g=>g.id===id&&!g.alive&&!g.airliftPending));
      if(c.type==='structures_alive')return c.ids.every(id=>s.groundUnits.some(g=>g.id===id&&(g.alive||g.airliftPending)));
      if(c.type==='structure_health'){const g=s.groundUnits.find(g=>g.id===c.targetId);return !!g&&g.maxHp>0&&g.hp/g.maxHp*100>=c.minPercent;}
      return false;
    });
    return 1+(cumulative ? results.findIndex(v=>!v)===-1?results.length:results.findIndex(v=>!v) : results.filter(Boolean).length);
  }
  return {outcome,stars,landingStatus};
})();
