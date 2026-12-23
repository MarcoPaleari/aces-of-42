// Compila e valida i dati del gioco senza dipendere dal template HTML.
export function compileGameData({aircraft, abilityCatalog, missions, reinforcementRules}) {
const renderTypes=new Set(['fighter','bomber','scout','thunderbolt','jet','transport']);
const runtimeClasses={};
for(const [id,plane] of Object.entries(aircraft)){
  if(plane.key!==id||!renderTypes.has(plane.renderClass)||!Array.isArray(plane.abilityIds))throw Error(`Definizione aereo non valida: ${id}`);
  if(!plane.image)throw Error(`Manca l'immagine del velivolo: ${id}`);
  if(plane.propellers!==undefined&&(!Array.isArray(plane.propellers)||plane.propellers.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)||!Number.isFinite(p.radius)||p.radius<=0)))throw Error(`Eliche non valide: ${id}`);
  if(['enemyStats','enemyLabel','enemyTitle','enemyIntel','images'].some(key=>key in plane)||(plane.weapons||[]).some(w=>'enemy' in w))throw Error(`Definizione mista non ammessa: ${id}`);
  if(!Number.isFinite(plane.maxHp)||!Number.isFinite(plane.minSpeed)||!Number.isFinite(plane.maxSpeed)||plane.maxHp<=0||plane.minSpeed<=0||plane.maxSpeed<plane.minSpeed)throw Error(`Statistiche aereo non valide: ${id}`);
  if((plane.bombDamage!==undefined||plane.bombRadius!==undefined)&&(!(plane.bombDamage>0)||!(plane.bombRadius>0)||!Number.isFinite(plane.bombDamage)||!Number.isFinite(plane.bombRadius)))throw Error(`Bombe non valide: ${id}`);
  const abilities=plane.abilityIds.map(ref=>{const ability=abilityCatalog[ref];if(!ability||!ability.id||!Number.isFinite(ability.cooldown))throw Error(`Bonus inesistente o non valido: ${ref}`);return ability;});
  if(new Set(abilities.map(a=>a.id)).size!==abilities.length)throw Error(`Bonus duplicato: ${id}`);
  const {abilityIds,...stats}=plane;runtimeClasses[id]={...stats,abilities};
}
if(!runtimeClasses.spitfire)throw Error('Manca il caccia predefinito');
if(!Array.isArray(missions)||!missions.length)throw Error('La campagna è vuota');
const ids=new Set();
const missionIds=new Set();
for(const m of missions){
  const mapWidth=m.mapSize?.width??2560,mapHeight=m.mapSize?.height??1920;
  if(!Number.isFinite(mapWidth)||!Number.isFinite(mapHeight)||mapWidth<800||mapHeight<800)throw Error(`Dimensioni mappa non valide: ${m.title}`);
  if(!m.title||!m.objective?.label||!Array.isArray(m.playerFleet)||!m.playerFleet.length||!Array.isArray(m.enemyFleet)||!m.enemyFleet.length)throw Error(`Missione incompleta: ${m.title}`);
  if(m.id){if(missionIds.has(m.id))throw Error(`ID missione duplicato: ${m.id}`);missionIds.add(m.id);}
  ids.clear();for(const unit of [...m.playerFleet,...m.enemyFleet,...(m.groundUnits||[])]){if(!unit.id||ids.has(unit.id))throw Error(`ID duplicato nella missione ${m.title}: ${unit.id}`);ids.add(unit.id);if(unit.planeClass&&!runtimeClasses[unit.planeClass])throw Error(`Aereo sconosciuto: ${unit.planeClass}`);}
  for(const wave of m.reinforcements||[]){
    if(!Number.isInteger(wave.turn)||wave.turn<2||!['player','enemy'].includes(wave.team)||!Number.isFinite(wave.x)||!Number.isFinite(wave.y)||wave.x<0||wave.x>mapWidth||wave.y<0||wave.y>mapHeight||(wave.edge!==undefined&&!['west','east','north','south'].includes(wave.edge))||!Array.isArray(wave.fleet)||!wave.fleet.length)throw Error(`Rinforzi non validi: ${m.title}`);
    if(wave.entryCondition&&(wave.entryCondition.type!=='isolated_ace'||!Number.isInteger(wave.entryCondition.maxOtherEnemies)||wave.entryCondition.maxOtherEnemies<0||wave.fleet.length!==1||wave.team!=='enemy'||!wave.fleet[0].enemyAce))throw Error('Ingresso condizionale non valido: '+m.title);
    if(wave.entryRadio&&(!wave.entryRadio.call||!wave.entryRadio.text))throw Error('Radio ingresso non valida: '+m.title);
    const side=reinforcementRules.edge(wave,mapWidth,mapHeight);
    for(const unit of wave.fleet){
      if(unit.hpPercent!==undefined&&(!Number.isFinite(unit.hpPercent)||unit.hpPercent<=0||unit.hpPercent>100))throw Error('Salute rinforzo non valida: '+unit.id);
      const offset=side==='west'||side==='east'?wave.y+unit.dy:wave.x+unit.dx;
      const limit=side==='west'||side==='east'?mapHeight:mapWidth;
      if(!unit.id||ids.has(unit.id)||!runtimeClasses[unit.planeClass]||!Number.isFinite(unit.dx)||!Number.isFinite(unit.dy)||!Number.isFinite(unit.angle)||offset<40||offset>limit-40||!reinforcementRules.pointsInward(side,unit.angle))throw Error(`Aereo rinforzo non valido o non diretto verso l'interno: ${unit.id||m.title}`);
      ids.add(unit.id);
    }
  }
  if(!['eliminate_all','protect_ground','destroy_ground','assassinate_boss','protect_targets','engage_air','raid','pursuit','convoy','escape','survive','crossing','overlord','battery_hunt','recon','bridges','finale'].includes(m.objective.type))throw Error(`Obiettivo sconosciuto: ${m.objective.type}`);
  if(!['eliminate_all','engage_air','pursuit','escape','survive','crossing','overlord','battery_hunt','recon','bridges','finale'].includes(m.objective.type)&&!ids.has(m.objective.targetId))throw Error(`Bersaglio inesistente: ${m.objective.targetId}`);
  if(m.objective.lossLimit!==undefined&&(!Number.isInteger(m.objective.lossLimit)||m.objective.lossLimit<1||m.objective.type!=='eliminate_all'))throw Error('Soglia di ritirata non valida: '+m.title);
  if(m.objective.type==='engage_air'&&(!Number.isInteger(m.objective.minTurns)||m.objective.minTurns<1))throw Error(`Turni di ingaggio non validi: ${m.title}`);
  const enemies=[...m.enemyFleet,...(m.reinforcements||[]).filter(w=>w.team==='enemy').flatMap(w=>w.fleet)];
  const allPlanes=[...m.playerFleet,...m.enemyFleet,...(m.reinforcements||[]).flatMap(w=>w.fleet)];
  const planeIds=new Set(allPlanes.map(p=>p.id));
  const zone=m.objective.type==='crossing'?m.objective.exit:m.objective.type==='survive'?m.objective.rendezvous:null;
  if(zone&&(!(zone.x>=0&&zone.x<=mapWidth&&zone.y>=0&&zone.y<=mapHeight&&zone.radius>0)||
    (m.objective.type==='crossing'&&(!Number.isInteger(m.objective.strikeTurn)||m.objective.strikeTurn<1||m.objective.strikeTurn>=m.objective.limitTurn))))
    throw Error('Zona o scadenza non valida: '+m.title);
  if(m.objective.type==='finale'){
    const o=m.objective,runner=o.runnerTeam,formation=[...m[runner+'Fleet']||[],...(m.reinforcements||[]).filter(w=>w.team===runner&&w.turn<=o.limitTurn).flatMap(w=>w.fleet)],other=runner==='player'?'enemy':'player',z=o.exit;
    const group=(a,n)=>Array.isArray(a)&&a.length>=n&&new Set(a).size===a.length;
    if(!['player','enemy'].includes(runner)||!group(o.bomberIds,1)||!group(o.missingIds,3)||o.missingIds.length!==3||o.bomberIds.some(id=>o.missingIds.includes(id))||[...o.bomberIds,...o.missingIds].some(id=>!formation.some(p=>p.id===id))||!group(o.corridorIds,1)||o.corridorIds.some(id=>!m.groundUnits?.some(g=>g.id===id&&g.team===other))||!group(o.interceptIds,1)||o.interceptIds.some(id=>!m[other+'Fleet'].some(p=>p.id===id))||!Number.isInteger(o.required)||o.required<1||o.required>o.bomberIds.length||!Number.isInteger(o.limitTurn)||o.limitTurn<25||o.limitTurn>32||!z||!(z.x>=0&&z.x<=mapWidth&&z.y>=0&&z.y<=mapHeight&&z.radius>0))throw Error('Finale non valido: '+m.title);
  }
  if(m.cloudBanks!==undefined&&(!Array.isArray(m.cloudBanks)||m.cloudBanks.some(b=>!Number.isFinite(b.x)||!Number.isFinite(b.y)||!Number.isFinite(b.rx)||!Number.isFinite(b.ry)||b.rx<=0||b.ry<=0||b.x<0||b.x>mapWidth||b.y<0||b.y>mapHeight)))throw Error('Nubi operative non valide: '+m.title);
  if(m.objective.type==='bridges'){
    const {attackerTeam,targetId,bridgeIds,engineId,trainIds,routes,limitTurn}=m.objective;
    const ground=m.groundUnits||[],unit=id=>ground.find(g=>g.id===id),motion=r=>r&&Number.isFinite(r.x)&&Number.isFinite(r.y)&&r.x>=0&&r.x<=mapWidth&&r.y>=0&&r.y<=mapHeight&&Number.isFinite(r.speed)&&r.speed>0&&(!r.waypoints||Array.isArray(r.waypoints)&&r.waypoints.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=mapWidth&&p.y>=0&&p.y<=mapHeight));
    if(!['player','enemy'].includes(attackerTeam)||!unit(targetId)||unit(targetId).team===attackerTeam||!motion(unit(targetId).motion)||!Array.isArray(bridgeIds)||bridgeIds.length!==2||new Set(bridgeIds).size!==2||bridgeIds.some(id=>!unit(id)||unit(id).team===attackerTeam||!motion(routes?.[id]))||!unit(engineId)||!motion(unit(engineId).motion)||!Array.isArray(trainIds)||!trainIds.length||new Set([engineId,...trainIds]).size!==trainIds.length+1||trainIds.some(id=>!unit(id)||unit(id).unitType!=='flak'||!motion(unit(id).motion))||!Number.isInteger(limitTurn)||limitTurn<1)throw Error('Attraversamenti o treno non validi: '+m.title);
  }
  if(m.objective.type==='recon'){
    const {attackerTeam,scoutId,siteIds,exit,photoRadius,limitTurn}=m.objective;
    if(!['player','enemy'].includes(attackerTeam)||!m[attackerTeam+'Fleet'].some(p=>p.id===scoutId)||!Array.isArray(siteIds)||siteIds.length<2||new Set(siteIds).size!==siteIds.length||siteIds.some(id=>!m.groundUnits?.some(g=>g.id===id&&g.unitType==='recon_site'&&g.team!==attackerTeam))||!exit||!(exit.x>=0&&exit.x<=mapWidth&&exit.y>=0&&exit.y<=mapHeight&&exit.radius>0)||!(Number.isFinite(photoRadius)&&photoRadius>0)||!Number.isInteger(limitTurn)||limitTurn<1)throw Error('Ricognizione non valida: '+m.title);
  }
  if(m.objective.type==='overlord'){
    const {airlift:a,shipIds,requiredShips,requiredGliders,limitTurn}=m.objective;
    if(!a?.lanes?.length||!shipIds?.length||new Set(shipIds).size!==shipIds.length||
       ![requiredShips,requiredGliders,limitTurn].every(n=>Number.isInteger(n)&&n>0)||
       requiredShips>shipIds.length||requiredGliders>a.lanes.length||
       shipIds.some(id=>!m.groundUnits.some(g=>g.id===id&&g.motion&&g.team!==m.objective.attackerTeam&&(g.motion.delay===undefined||Number.isInteger(g.motion.delay)&&g.motion.delay>=0&&g.motion.delay<limitTurn)))||
       ![a.towSpeed,a.glideSpeed,a.releaseX,a.startX,a.gap,a.glideRange].every(n=>Number.isFinite(n)&&n>0)||
       a.startX+a.gap+110>=mapWidth||a.releaseX>=a.startX||
       a.lanes.some(({x,y,delay=0},i)=>!Number.isInteger(delay)||delay<0||delay>=limitTurn||!(x>0&&x<a.releaseX&&y>0&&y<mapHeight)||x+a.glideRange<a.releaseX+a.gap||ids.has('c47'+i)||ids.has('horsa'+i)))
      throw Error('Sbarco non valido: '+m.title);
  }
  if(m.objective.type==='battery_hunt'){
    const {pairs,strikeIds,scanRadius,dropRadius,limitTurn,attackerTeam}=m.objective;
    const fleet=m[attackerTeam+'Fleet'];
    if(!['player','enemy'].includes(attackerTeam)||!Array.isArray(pairs)||!pairs.length||
      pairs.some(pair=>!Array.isArray(pair)||pair.length!==2)||new Set(pairs.flat()).size!==pairs.length*2||
      pairs.flat().some(id=>!m.groundUnits.some(g=>g.id===id&&g.team!==attackerTeam&&g.range<=scanRadius))||
      !Array.isArray(strikeIds)||new Set(strikeIds).size<pairs.length||strikeIds.some(id=>!fleet.some(p=>p.id===id))||
      !(scanRadius>dropRadius&&dropRadius>0)||!Number.isInteger(limitTurn)||limitTurn<2)
      throw Error('Postazioni o carichi non validi: '+m.title);
  }
  if(m.objective.type==='crossing'){
    const {targetIds,required,attackerTeam,bomberIds,limitTurn}=m.objective;
    if(!['player','enemy'].includes(attackerTeam)||!Number.isInteger(limitTurn)||limitTurn<1||
       !Array.isArray(targetIds)||new Set(targetIds).size!==targetIds.length||
       !Number.isInteger(required)||required<1||required>targetIds.length||
       targetIds.some(id=>!m.groundUnits.some(g=>g.id===id&&g.team!==attackerTeam))||
       !Array.isArray(bomberIds)||!bomberIds.length||bomberIds.some(id=>!m[attackerTeam+'Fleet'].some(p=>p.id===id)))
      throw Error('Approdi o formazione non validi: '+m.title);
  }
  if(m.objective.type==='survive'){
    const {defenderTeam,survivorIds,limitTurn}=m.objective;
    const defenders=m[defenderTeam+'Fleet'];
    if(!['player','enemy'].includes(defenderTeam)||!Number.isInteger(limitTurn)||limitTurn<1||
       !Array.isArray(survivorIds)||!survivorIds.length||survivorIds.some(id=>!defenders.some(p=>p.id===id)))
      throw Error('Gruppo o durata non validi: '+m.title);
  }
  if(['raid','escape'].includes(m.objective.type)&&(!['player','enemy'].includes(m.objective.attackerTeam)||!Array.isArray(m.objective.bomberIds)||!m.objective.bomberIds.length||m.objective.bomberIds.some(id=>!planeIds.has(id))))throw Error(`Bombardieri obiettivo non validi: ${m.title}`);
  if(m.objective.type==='pursuit'&&(!['player','enemy'].includes(m.objective.runnerTeam)||['runnerIds','pursuerIds','reliefIds'].some(k=>!Array.isArray(m.objective[k])||!m.objective[k].length||m.objective[k].some(id=>!planeIds.has(id)))))throw Error(`Inseguimento non valido: ${m.title}`);
  if(m.objective.type==='escape'&&m.objective.required!==undefined){
    const {bomberIds,required,limitTurn,attackerTeam}=m.objective;
    const formation=[...m[attackerTeam+'Fleet'],...(m.reinforcements||[]).filter(w=>w.team===attackerTeam&&w.turn<=limitTurn).flatMap(w=>w.fleet)];
    if(!Number.isInteger(required)||required<1||required>new Set(bomberIds).size||!Number.isInteger(limitTurn)||limitTurn<1||
      bomberIds.some(id=>!formation.some(p=>p.id===id)))throw Error('Formazione di rientro non valida: '+m.title);
  }
  if(m.objective.type==='escape'&&(!Number.isFinite(m.objective.exit?.x)||!Number.isFinite(m.objective.exit?.y)||!(m.objective.exit?.radius>0)))throw Error(`Uscita non valida: ${m.title}`);
  if(m.objective.type==='convoy'&&(!['player','enemy'].includes(m.objective.attackerTeam)||!(m.groundUnits||[]).some(g=>g.id===m.objective.targetId&&g.motion&&Number.isFinite(g.motion.x)&&Number.isFinite(g.motion.y)&&g.motion.speed>0)))throw Error(`Convoglio non valido: ${m.title}`);
  if(m.axisBriefing&&(!m.axisBriefing.label||!Array.isArray(m.axisBriefing.stars)))throw Error(`Fronte Asse non valido: ${m.title}`);
  if(m.objective.type==='protect_targets'&&(!Array.isArray(m.objective.requiredIds)||!m.objective.requiredIds.length||m.objective.requiredIds.some(id=>!enemies.some(p=>p.id===id))))throw Error(`Bersagli richiesti non validi: ${m.title}`);
  if(m.objective.type==='protect_targets'&&!(m.groundUnits||[]).some(g=>g.id===m.objective.targetId&&g.team==='player'))throw Error(`Struttura protetta non valida: ${m.title}`);
  if((m.stars||[]).length>2||(m.stars||[]).some(s=>!['escaped','max_turn','max_losses','structure_health','structures_alive','structures_destroyed','recon_photos','finale_missing'].includes(s.type)||
    (s.type==='finale_missing'&&(m.objective.type!=='finale'||!Number.isInteger(s.min)||s.min<1||s.min>3))||
    (s.type==='recon_photos'&&(m.objective.type!=='recon'||!Number.isInteger(s.min)||s.min<1||s.min>2))||
    (s.type==='escaped'&&(m.objective.type!=='escape'||!Number.isInteger(s.min)||s.min<1||s.min>m.objective.bomberIds.length))||
    (['structures_alive','structures_destroyed'].includes(s.type)&&(!Array.isArray(s.ids)||!s.ids.length||s.ids.some(id=>!m.groundUnits?.some(g=>g.id===id))))||(s.type==='max_turn'&&(!Number.isInteger(s.max)||s.max<1))||(s.type==='max_losses'&&(!Number.isInteger(s.max)||s.max<0))||(s.type==='structure_health'&&(!(m.groundUnits||[]).some(g=>g.id===s.targetId)||!Number.isFinite(s.minPercent)||s.minPercent<0||s.minPercent>100))))throw Error(`Condizioni stelle non valide: ${m.title}`);
  if(m.missileSystem){const c=m.missileSystem;for(const k of ['speed','maxLifetime','maxDistance','damage','hitRadius','launchRange'])if(!Number.isFinite(c[k])||c[k]<=0)throw Error(`Parametro missile non valido: ${k}`);if(!Number.isFinite(c.maxTurnRate)||c.maxTurnRate<0||!Number.isFinite(c.launchHalfAngle)||c.launchHalfAngle<0||c.launchHalfAngle>Math.PI||!['self_destruct','straight'].includes(c.lostTarget)||!['continue','self_destruct','straight'].includes(c.unreachable||'continue'))throw Error('Comportamento missile non valido');for(const [id,count] of Object.entries(m.missileLoadout||{}))if(!allPlanes.some(p=>p.id===id)||!Number.isInteger(count)||count<0)throw Error(`Dotazione missili non valida: ${id}`);}
}
  return {runtimeClasses, missions};
}
