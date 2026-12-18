/* Trasforma la prospettiva senza spostare unità o modificare la cronologia. */
var MissionPerspective=(()=>{
 const opposite=team=>team==='player'?'enemy':team==='enemy'?'player':team;
 function apply(base,front){
  const m=JSON.parse(JSON.stringify(base));
  const axis=front==='axis'&&!!m.axisBriefing;
  // La formazione del giocatore conserva sempre i velivoli di serie.
  const opposing=axis?'player':'enemy';
  const formation=axis?m.playerFleet:m.enemyFleet;
  const incoming=(m.reinforcements||[]).filter(w=>w.team===opposing).flatMap(w=>w.fleet);
  for(const p of [...(formation||[]),...incoming]){
    if(!p.enemyAce)continue;
    const {name,planeClass,livery}=p.enemyAce;
    Object.assign(p,{name,planeClass,livery});
  }
  if(!axis){m.front='allied';return m;}
  [m.playerFleet,m.enemyFleet]=[m.enemyFleet,m.playerFleet];
  for(const g of m.groundUnits||[])g.team=opposite(g.team);
  for(const w of m.reinforcements||[])w.team=opposite(w.team);
  if(m.axisBriefing.objective)m.objective=m.axisBriefing.objective;
  if(m.axisBriefing.lessons)m.lessons=m.axisBriefing.lessons;else delete m.lessons;
  if(m.objective.attackerTeam)m.objective.attackerTeam=opposite(m.objective.attackerTeam);
  if(m.objective.defenderTeam)m.objective.defenderTeam=opposite(m.objective.defenderTeam);
  if(m.objective.runnerTeam)m.objective.runnerTeam=opposite(m.objective.runnerTeam);
  m.objective.label=m.axisBriefing.label;
  if(m.axisBriefing.story)m.story=m.axisBriefing.story;
  if(m.axisBriefing.tacticalTip)m.tacticalTip=m.axisBriefing.tacticalTip;
  if(m.axisBriefing.stars)m.stars=m.axisBriefing.stars;
  [m.abilityLimits,m.enemyAbilityLimits]=[m.enemyAbilityLimits,m.abilityLimits];
  m.front='axis';m.progressId=m.id+':axis';return m;
 }
 return {apply};
})();
