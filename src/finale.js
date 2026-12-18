/* Stato della missione finale, indipendente dall'interfaccia. */
var Finale=(()=>{
  const pending=(s,id)=>(s.pendingReinforcements||[]).some(w=>(w.fleet||[]).some(p=>p.id===id));
  function corridorOpen(s){const o=s.currentObjective;return o.corridorIds.every(id=>s.groundUnits.some(g=>g.id===id&&!g.alive))||o.interceptIds.every(id=>s.planes.some(p=>p.id===id&&!p.alive&&!p.escaped));}
  function outcome(s){
    const o=s.currentObjective,runner=o.runnerTeam,other=runner==='player'?'enemy':'player',result=t=>t==='player'?'victory':'defeat';
    const group=o.bomberIds.map(id=>s.planes.find(p=>p.id===id)),arrived=group.filter(p=>p?.escaped).length;
    const possible=group.filter(p=>p?.escaped||p?.alive).length+o.bomberIds.filter(id=>!s.planes.some(p=>p.id===id)&&pending(s,id)).length;
    if(corridorOpen(s)&&arrived>=o.required)return result(runner);
    if(possible<o.required||s.turn>=o.limitTurn)return result(other);
    return null;
  }
  function optionalDone(s){const o=s.currentObjective;return s.turn>=o.limitTurn||o.missingIds.every(id=>{const p=s.planes.find(p=>p.id===id);return p?!p.alive:!pending(s,id);});}
  function missingCount(s){const runner=s.currentObjective.runnerTeam;return s.currentObjective.missingIds.filter(id=>{const p=s.planes.find(p=>p.id===id);return runner==='player'?p?.escaped:p&&!p.alive&&!p.escaped;}).length;}
  function rollCall(s){return s.planes.filter(p=>p.team==='player').map(p=>p.name+' · '+(p.escaped?'RIENTRATO':p.alive?'IN VOLO':'PERDUTO'));}
  return {corridorOpen,outcome,optionalDone,missingCount,rollCall};
})();
