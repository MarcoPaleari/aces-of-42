import {readFile} from 'node:fs/promises';

/* Integrazione sul risultato della build: il prototipo originale resta immutato. */
export async function integrateWeapons(html,classes){
  for(const [id,plane] of Object.entries(classes)){
    if(plane.weapons===undefined)continue; // Compatibilità con definizioni precedenti.
    if(!Array.isArray(plane.weapons))throw Error(`Postazioni non valide: ${id}`);
    const seen=new Set();
    for(const weapon of plane.weapons){
      if(!weapon.id||seen.has(weapon.id))throw Error(`ID postazione non valido: ${id}`);
      seen.add(weapon.id);
      for(const w of [weapon,{...weapon,...(weapon.enemy||{})}]){
        if(!Number.isFinite(w.angle)||!Number.isFinite(w.halfAngle)||w.halfAngle<0||w.halfAngle>Math.PI||!Number.isFinite(w.range)||w.range<=0||
          (w.groundRange!==undefined&&(!Number.isFinite(w.groundRange)||w.groundRange<=0))||
          !Number.isFinite(w.airDamage)||w.airDamage<0||!Number.isFinite(w.groundDamage)||w.groundDamage<0||
          !Number.isFinite(w.position?.forward)||!Number.isFinite(w.position?.right)||
          !['when_invalid','never'].includes(w.retarget)||typeof w.allowFocus!=='boolean')throw Error(`Postazione non valida: ${id}.${weapon.id}`);
      }
    }
  }
  const modules=await Promise.all(['src/weapons.js','src/weapon-combat.js','src/weapon-visuals.js'].map(p=>readFile(p,'utf8')));
  const anchor='  <script>\n    // --- AUDIO PROCEDURALE ---';
  if(!html.includes(anchor))throw Error('Punto di integrazione armi non trovato');
  html=html.replace(anchor,`  <script>\n${modules.join('\n')}\n  </script>\n${anchor}`);

  const start=html.indexOf('      // 2. Combattimento aria-aria e aria-terra:');
  const end=html.indexOf('    function triggerExplosion(',start);
  if(start<0||end<0)throw Error('Combattimento aereo originale non trovato');
  html=html.slice(0,start)+'      WeaponCombat.resolve();\n    }\n\n'+html.slice(end);

  let overlays=html.indexOf('    function drawPlanningOverlays()');
  let from=html.indexOf('          drawFiringCone(',overlays);
  let to=html.indexOf('          drawBiplane(enemy,',from);
  if(overlays<0||from<0||to<0)throw Error('Archi nemici non trovati');
  html=html.slice(0,from)+'          WeaponVisuals.draw(enemy, p, false);\n\n'+html.slice(to);
  overlays=html.indexOf('    function drawPlanningOverlays()');
  const enemyPlan='        const p = enemy.plan;\n';
  from=html.indexOf(enemyPlan,overlays);
  if(from<0)throw Error('Ispezione nemica non trovata');
  html=html.slice(0,from)+html.slice(from).replace(enemyPlan,enemyPlan+`        if (state.inspectedEnemyId === enemy.id) {
          WeaponVisuals.draw({...enemy, activeAbilityId:null}, {endX:enemy.x,endY:enemy.y,endAngle:enemy.angle}, true, 'ATTUALE');
        }
`);
  overlays=html.indexOf('    function drawPlanningOverlays()');
  from=html.indexOf('        // Cono di tiro futuro alla fine della rotta',overlays);
  to=html.indexOf('        // Silhouette ghost di arrivo',from);
  if(from<0||to<0)throw Error('Archi alleati non trovati');
  html=html.slice(0,from)+'        WeaponVisuals.draw(player, p, isSelected);\n\n'+html.slice(to);

  from=html.indexOf('    function drawTurretRing(');
  to=html.indexOf('    function drawCartographicIsland(',from);
  if(from<0||to<0)throw Error('Disegno torretta non trovato');
  const ring=html.slice(from,to).replace('ctx.lineWidth = 1.2;', 'ctx.lineWidth = 2 / state.camera.zoom;').replace('ctx.setLineDash([5, 5]);','ctx.setLineDash([6 / state.camera.zoom, 4 / state.camera.zoom]);');
  html=html.slice(0,from)+ring+html.slice(to);

  // Anche il percorso di emergenza dell'IA usa postazioni e visuale reali.
  const legacy=html.indexOf('    function planEnemyTurnsLegacy()');
  from=html.indexOf('              const candidateStats = getPlaneStats(enemy);',legacy);
  to=html.indexOf("              if (difficulty === 'cadetto') {",from);
  if(legacy<0||from<0||to<0)throw Error('Valutazione IA di riserva non trovata');
  html=html.slice(0,from)+`              const candidateStats=getPlaneStats(enemy);
              const weapons=Weapons.effective(candidateStats,enemy.team,ability);
              const projected={...enemy,x:plan.endX,y:plan.endY,angle:plan.endAngle,weaponTargets:{...(enemy.weaponTargets||{})}};
              const predictedPlayers=players.map(player=>{const safe={};for(const key of Object.keys(player))if(key!=='plan')safe[key]=player[key];safe.activeAbilityId=null;const ps=getPlaneStats(safe),step=(ps.minSpeed+ps.maxSpeed)*.5;return {...safe,x:safe.x+Math.cos(safe.angle)*step,y:safe.y+Math.sin(safe.angle)*step,weaponTargets:{}};});
              let bestTargetScore=-Infinity,shot=false,threat=false;
              for(const predicted of predictedPlayers){
                const ps=getPlaneStats(predicted);
                const attacks=Weapons.select({...projected,weaponTargets:{...(enemy.weaponTargets||{})}},weapons,predictedPlayers,[],hasClearLineOfSight).filter(a=>a.target.id===predicted.id);
                const risks=Weapons.select({...predicted,weaponTargets:{}},Weapons.effective(ps,predicted.team,null),[projected],[],hasClearLineOfSight);
                const d=dist(plan.endX,plan.endY,predicted.x,predicted.y);
                bestTargetScore=Math.max(bestTargetScore,-d*.09+attacks.reduce((n,a)=>n+(a.weapon.abilityDamage?130:65),0));
                shot ||= attacks.some(a=>a.weapon.abilityDamage);threat ||= risks.length>0;
              }
              score+=bestTargetScore+TacticalAI.abilityScore(ability,enemy,{shot,threat});
              if(threat)score-=difficulty==='barone'?135:70;
              if((enemy.planeClass==='bomber'||candidateStats.renderClass==='bomber')&&['protect_ground','protect_targets'].includes(state.currentObjective?.type)){
                const target=state.groundUnits.find(g=>g.alive&&g.team==='player'&&g.id===state.currentObjective.targetId);
                if(target){const distance=dist(plan.endX,plan.endY,target.x,target.y);if(candidateStats.bombRadius>0){let closest=Infinity;for(let i=0;i<=12;i++){const p=cubicBezier(plan.p0,plan.p1,plan.p2,plan.p3,i/12);closest=Math.min(closest,dist(p.x,p.y,target.x,target.y));}score-=distance*.6;if(closest<=candidateStats.bombRadius)score+=350;}else{score-=distance*.12;if(Weapons.select({...projected,weaponTargets:{...(enemy.weaponTargets||{})}},weapons,predictedPlayers,[target],hasClearLineOfSight).some(a=>a.kind==='ground'))score+=140;}}
              }

`+html.slice(to);
  return html;
}
