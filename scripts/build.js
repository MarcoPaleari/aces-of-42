import {readFile,writeFile} from 'node:fs/promises';
import {integrateWeapons} from './weapons-integration.js';
import {integrateChapters} from './chapter-integration.js';
import {runInNewContext} from 'node:vm';
import {loadContent} from './content-loader.js';
import {compileVisualImages} from './visual-assets.js';

let source=(await readFile("aces_of_42_cieli_d_europa (2).html",'utf8')).replace(/\r\n/g,'\n');
const {campaign,aircraft,structures}=loadContent();
const chapterArt=(await readFile('content/capitolo1-illustrazione.png')).toString('base64');
const trials=JSON.parse(await readFile('content/scenari-prova.json','utf8')).map(m=>({...m,isTestScenario:true}));
const missions=[...campaign,...trials];
const abilityCatalog=JSON.parse(await readFile('content/abilities.json','utf8'));
const music=await readFile('src/campaign-music.js','utf8');
const planning=await readFile('src/planning.js','utf8');
const minimap=await readFile('src/minimap.js','utf8');
const abilityState=await readFile('src/ability-state.js','utf8');
const presentation=await readFile('src/presentation.js','utf8');
const briefing=await readFile('src/briefing.js','utf8');
const spriteNames=['base-aerea','contraerea'];
const sprites={...Object.fromEntries(await Promise.all(spriteNames.map(async name=>[name,'data:image/png;base64,'+(await readFile(`content/grafica/${name}.png`)).toString('base64')]))),...compileVisualImages(structures,missions,aircraft)};
const tutorial=await readFile('src/tutorial.js','utf8');
const tactics=await readFile('src/tactics.js','utf8');
const teamAI=await readFile('src/team-ai.js','utf8');
const boundary=await readFile('src/boundary.js','utf8');
const terrain=await readFile('src/terrain.js','utf8');
const reinforcements=await readFile('src/reinforcements.js','utf8');
const reinforcementRules=runInNewContext(reinforcements+'\nReinforcements');
const rules=await readFile('src/mission-rules.js','utf8');
const perspective=await readFile('src/perspective.js','utf8');
const act2world=await readFile('src/act2-world.js','utf8');
const missionRuntime=await readFile('src/mission-runtime.js','utf8');
const bombs=await readFile('src/bombs.js','utf8');
const missiles=await readFile('src/missiles.js','utf8');
const missileRuntime=await readFile('src/missile-runtime.js','utf8');
const renderTypes=new Set(['fighter','bomber','scout','thunderbolt','jet']);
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
const classStart=source.indexOf('    const PLANE_CLASSES = {');
const classEnd=source.indexOf('\n    function getPlaneStats',classStart);
if(classStart<0||classEnd<0)throw Error('Catalogo aerei originale non trovato');
source=source.slice(0,classStart)+'    const PLANE_CLASSES = '+JSON.stringify(runtimeClasses,null,2)+';\n'+source.slice(classEnd);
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
    const side=reinforcementRules.edge(wave,mapWidth,mapHeight);
    for(const unit of wave.fleet){
      const offset=side==='west'||side==='east'?wave.y+unit.dy:wave.x+unit.dx;
      const limit=side==='west'||side==='east'?mapHeight:mapWidth;
      if(!unit.id||ids.has(unit.id)||!runtimeClasses[unit.planeClass]||!Number.isFinite(unit.dx)||!Number.isFinite(unit.dy)||!Number.isFinite(unit.angle)||offset<40||offset>limit-40||!reinforcementRules.pointsInward(side,unit.angle))throw Error(`Aereo rinforzo non valido o non diretto verso l'interno: ${unit.id||m.title}`);
      ids.add(unit.id);
    }
  }
  if(!['eliminate_all','protect_ground','destroy_ground','assassinate_boss','protect_targets','engage_air','raid','pursuit','convoy','escape'].includes(m.objective.type))throw Error(`Obiettivo sconosciuto: ${m.objective.type}`);
  if(!['eliminate_all','engage_air','pursuit','escape'].includes(m.objective.type)&&!ids.has(m.objective.targetId))throw Error(`Bersaglio inesistente: ${m.objective.targetId}`);
  if(m.objective.type==='engage_air'&&(!Number.isInteger(m.objective.minTurns)||m.objective.minTurns<1))throw Error(`Turni di ingaggio non validi: ${m.title}`);
  const enemies=[...m.enemyFleet,...(m.reinforcements||[]).filter(w=>w.team==='enemy').flatMap(w=>w.fleet)];
  const allPlanes=[...m.playerFleet,...m.enemyFleet,...(m.reinforcements||[]).flatMap(w=>w.fleet)];
  const planeIds=new Set(allPlanes.map(p=>p.id));
  if(['raid','escape'].includes(m.objective.type)&&(!['player','enemy'].includes(m.objective.attackerTeam)||!Array.isArray(m.objective.bomberIds)||!m.objective.bomberIds.length||m.objective.bomberIds.some(id=>!planeIds.has(id))))throw Error(`Bombardieri obiettivo non validi: ${m.title}`);
  if(m.objective.type==='pursuit'&&(!['player','enemy'].includes(m.objective.runnerTeam)||['runnerIds','pursuerIds','reliefIds'].some(k=>!Array.isArray(m.objective[k])||!m.objective[k].length||m.objective[k].some(id=>!planeIds.has(id)))))throw Error(`Inseguimento non valido: ${m.title}`);
  if(m.objective.type==='escape'&&(!Number.isFinite(m.objective.exit?.x)||!Number.isFinite(m.objective.exit?.y)||!(m.objective.exit?.radius>0)))throw Error(`Uscita non valida: ${m.title}`);
  if(m.objective.type==='convoy'&&(!['player','enemy'].includes(m.objective.attackerTeam)||!(m.groundUnits||[]).some(g=>g.id===m.objective.targetId&&g.motion&&Number.isFinite(g.motion.x)&&Number.isFinite(g.motion.y)&&g.motion.speed>0)))throw Error(`Convoglio non valido: ${m.title}`);
  if(m.axisBriefing&&(!m.axisBriefing.label||!Array.isArray(m.axisBriefing.stars)))throw Error(`Fronte Asse non valido: ${m.title}`);
  if(m.objective.type==='protect_targets'&&(!Array.isArray(m.objective.requiredIds)||!m.objective.requiredIds.length||m.objective.requiredIds.some(id=>!enemies.some(p=>p.id===id))))throw Error(`Bersagli richiesti non validi: ${m.title}`);
  if(m.objective.type==='protect_targets'&&!(m.groundUnits||[]).some(g=>g.id===m.objective.targetId&&g.team==='player'))throw Error(`Struttura protetta non valida: ${m.title}`);
  if((m.stars||[]).length>2||(m.stars||[]).some(s=>!['max_turn','max_losses','structure_health'].includes(s.type)||(s.type==='max_turn'&&(!Number.isInteger(s.max)||s.max<1))||(s.type==='max_losses'&&(!Number.isInteger(s.max)||s.max<0))||(s.type==='structure_health'&&(!(m.groundUnits||[]).some(g=>g.id===s.targetId)||!Number.isFinite(s.minPercent)||s.minPercent<0||s.minPercent>100))))throw Error(`Condizioni stelle non valide: ${m.title}`);
  if(m.missileSystem){const c=m.missileSystem;for(const k of ['speed','maxLifetime','maxDistance','damage','hitRadius','launchRange'])if(!Number.isFinite(c[k])||c[k]<=0)throw Error(`Parametro missile non valido: ${k}`);if(!Number.isFinite(c.maxTurnRate)||c.maxTurnRate<0||!Number.isFinite(c.launchHalfAngle)||c.launchHalfAngle<0||c.launchHalfAngle>Math.PI||!['self_destruct','straight'].includes(c.lostTarget)||!['continue','self_destruct','straight'].includes(c.unreachable||'continue'))throw Error('Comportamento missile non valido');for(const [id,count] of Object.entries(m.missileLoadout||{}))if(!allPlanes.some(p=>p.id===id)||!Number.isInteger(count)||count<0)throw Error(`Dotazione missili non valida: ${id}`);}
}
const start=source.indexOf('    const CAMPAIGN_MISSIONS = [');
const end=source.indexOf('\n    /**\n     * Generatore Procedurale',start);
if(start<0||end<0)throw Error('Impossibile individuare la campagna originale');
let html=source.slice(0,start)+'    const CAMPAIGN_MISSIONS = '+JSON.stringify(missions,null,2)+';\n'+source.slice(end);
function replaceRequired(before,after){if(!html.includes(before))throw Error(`Punto di integrazione non trovato: ${before.slice(0,80)}`);html=html.replace(before,after);}
html=html.replaceAll('PLANE_CLASSES.fighter','PLANE_CLASSES.spitfire');
replaceRequired("      const stats = (plane.team === 'enemy' && base.enemyStats)\n        ? { ...base, ...base.enemyStats }\n        : { ...base };", '      const stats = { ...base };');
replaceRequired("      const stats = (team === 'enemy' && baseCls.enemyStats) ? { ...baseCls, ...baseCls.enemyStats } : baseCls;", '      const stats = baseCls;');
replaceRequired("      const classKeys = ['fighter', 'bomber', 'scout'];\n      const pickClass = () => classKeys[Math.floor(Math.random() * classKeys.length)];", "      const pickClass = team => { const keys = team === 'enemy' ? ['bf109','ju88','bf110'] : ['spitfire','b25','mosquito']; return keys[Math.floor(Math.random() * keys.length)]; };");
html=html.replaceAll("planeClass: pickClass(), dx: -", "planeClass: pickClass('player'), dx: -").replaceAll("planeClass: pickClass(), dx: ", "planeClass: pickClass('enemy'), dx: ");
html=html.replace("cls.enemyLabel || cls.label", "cls.label").replace("eCls.enemyTitle", "eCls.fullTitle").replace("eCls.enemyIntel", "eCls.intel");
replaceRequired('      <p id="briefingStory"',`      <img id="chapterOneArt" hidden alt="Illustrazione: caccia sopra il Canale e bombardieri in lontananza" src="data:image/png;base64,${chapterArt}" style="display:block;width:100%;height:100px;object-fit:cover;border-radius:10px;margin-bottom:12px" />\n      <p id="briefingStory"`);
replaceRequired("      const storyEl = document.getElementById('briefingStory');", "      const chapterArt = document.getElementById('chapterOneArt'); chapterArt.style.display = missionData.sectorTag?.startsWith('ATTO I •') ? 'block' : 'none';\n      const storyEl = document.getElementById('briefingStory');");
replaceRequired("if (storyEl) storyEl.textContent = missionData.story || '';", "if (storyEl) storyEl.textContent = missionData.tutorial ? (missionData.story || '') : '';");
const hitStart=html.indexOf('    function findTouchedHandleOrPlane(wx, wy) {');
const hitEnd=html.indexOf('    function checkRadarClick(sx, sy) {',hitStart);
if(hitStart<0||hitEnd<0)throw Error('Controlli di selezione non trovati');
html=html.slice(0,hitStart)+`    function findTouchedHandleOrPlane(wx, wy) {
      return PlanningControls.pickPlanningTarget(state.planes, wx, wy, state.camera.zoom);
    }

`+html.slice(hitEnd);
const drawStart=html.indexOf('    function drawBiplane('), drawEnd=html.indexOf('    function drawPlanningOverlays()',drawStart);
if(drawStart<0||drawEnd<0)throw Error('Disegno aereo non trovato');
const aircraftDrawing=`    function drawBiplane(plane, x, y, angle, isGhost, drawCtx = ctx) {
      const cls = PLANE_CLASSES[plane.planeClass] || PLANE_CLASSES.spitfire;
      const selected = plane.id === state.selectedPlaneId && !isGhost;
      const inspected = plane.id === state.inspectedEnemyId && !isGhost;
      const activeAb = getActiveAbilityObj(plane);
      if (!isGhost) {
        drawCtx.save(); drawCtx.translate(x + 14, y + 18); drawCtx.rotate(angle);
        drawCtx.scale(.86,.86); drawCtx.fillStyle='rgba(15,23,42,.24)';
        drawCtx.beginPath(); drawCtx.ellipse(0,0,22,26,0,0,Math.PI*2); drawCtx.fill(); drawCtx.restore();
      }
      drawCtx.save(); drawCtx.translate(x,y); drawCtx.rotate(angle);
      if (!isGhost) { const iconScale=Math.max(1,.75/state.camera.zoom); drawCtx.scale(iconScale,iconScale); }
      if (isGhost && !plane.isBriefing) drawCtx.globalAlpha=.45;
      if (selected || inspected) {
        drawCtx.strokeStyle=selected?'rgba(251,191,36,.9)':'rgba(251,113,133,.9)'; drawCtx.lineWidth=2.6;
        drawCtx.beginPath(); drawCtx.arc(0,0,33,0,Math.PI*2); drawCtx.stroke();
      }
      if (activeAb && activeAb.dmgTakenMult) {
        drawCtx.strokeStyle='rgba(196,181,253,.85)';drawCtx.lineWidth=2.5;drawCtx.setLineDash([6,4]);
        drawCtx.beginPath();drawCtx.arc(0,0,35,0,Math.PI*2);drawCtx.stroke();drawCtx.setLineDash([]);
      }
      if (activeAb && ['evade','looping'].includes(activeAb.id) && state.phase==='simulating') drawCtx.scale(1,.75+.25*Math.abs(Math.cos(state.propellerPhase*.1)));
      if (!TacticalPresentation.drawConfiguredAircraft(drawCtx,cls.image)) {
        drawCtx.strokeStyle='#eee1b6';drawCtx.lineWidth=2;drawCtx.beginPath();drawCtx.arc(0,0,9,0,Math.PI*2);drawCtx.stroke();
      } else if (!plane.isBriefing && state.phase==='simulating') {
        drawCtx.strokeStyle='rgba(232,223,191,.9)';drawCtx.lineWidth=1.5;
        for (const prop of cls.propellers || []) {
          const span=prop.radius*(.3+.7*Math.abs(Math.sin(state.propellerPhase)));
          drawCtx.beginPath();drawCtx.moveTo(prop.x,prop.y-span);drawCtx.lineTo(prop.x,prop.y+span);drawCtx.stroke();
        }
      }
      drawCtx.restore();
    }

`;
html=html.slice(0,drawStart)+aircraftDrawing+html.slice(drawEnd);
replaceRequired("      if (!plane || !plane.activeAbilityId) return null;\n      const base = PLANE_CLASSES[plane.planeClass] || PLANE_CLASSES.spitfire;\n      return (base.abilities || []).find(a => a.id === plane.activeAbilityId) || null;", "      if (!plane) return null;\n      const base = PLANE_CLASSES[plane.planeClass] || PLANE_CLASSES.spitfire;\n      return AbilityState.combined(plane,base.abilities);");
replaceRequired('        activeAbilityId: plane.activeAbilityId,', '        activeAbilityId: plane.activeAbilityId,\n        fireAbilityId: plane.fireAbilityId,');
replaceRequired('        plane.activeAbilityId = snap.activeAbilityId;', '        plane.activeAbilityId = snap.activeAbilityId;\n        plane.fireAbilityId = snap.fireAbilityId;');
replaceRequired('      plane.activeAbilityId = null;\n      plane.customPlanned = false;', '      plane.activeAbilityId = null;\n      plane.fireAbilityId = null;\n      plane.customPlanned = false;');
replaceRequired('            plane.activeAbilityId = (plane.activeAbilityId === b.ability.id) ? null : b.ability.id;', "            if(!AbilityState.toggle(plane,b.ability,PLANE_CLASSES[plane.planeClass].abilities)){showToast('Questa manovra impedisce di sparare');return true;}");
replaceRequired('            showToast(plane.activeAbilityId\n', '            showToast(plane.activeAbilityId || plane.fireAbilityId\n');
replaceRequired('        const isActive = plane.activeAbilityId === ab.id;', '        const isActive = plane.activeAbilityId === ab.id || plane.fireAbilityId === ab.id;');
replaceRequired('        // Decrementa solo i cooldown delle abilità NON usate in questo turno', "        if(p.fireAbilityId){const fire=(cls.abilities||[]).find(a=>a.id===p.fireAbilityId);if(fire)p.abilityCooldowns[fire.id]=fire.cooldown;}\n        // Decrementa solo i cooldown delle abilità NON usate in questo turno");
replaceRequired("if (p.abilityCooldowns[k] > 0 && k !== p.activeAbilityId)","if (p.abilityCooldowns[k] > 0 && k !== p.activeAbilityId && k !== p.fireAbilityId)");
// Mantieni la maniglia del velivolo selezionato sopra le sagome e le etichette.
replaceRequired('      state.particles.forEach(pt => {', `      if(state.phase==='planning'){
        const selected=state.planes.find(p=>p.alive&&p.team==='player'&&p.id===state.selectedPlaneId);
        if(selected?.plan){const p=selected.plan;ctx.save();ctx.beginPath();ctx.arc(p.endX,p.endY,15,0,Math.PI*2);ctx.fillStyle='#fbbf24';ctx.fill();ctx.strokeStyle='#1c1917';ctx.lineWidth=2;ctx.stroke();ctx.translate(p.endX,p.endY);ctx.rotate(p.endAngle);ctx.fillStyle='#1c1917';ctx.beginPath();ctx.moveTo(6,0);ctx.lineTo(-4,-4);ctx.lineTo(-2,0);ctx.lineTo(-4,4);ctx.closePath();ctx.fill();ctx.restore();}
        drawRadialAbilityMenu();
      }
      state.particles.forEach(pt => {`);
// Su telefono i controlli secondari si aprono solo su richiesta.
replaceRequired('    <div class="flex items-center gap-1.5 pointer-events-auto">\n      <button id="briefingBtn"', '    <button id="mobileMenuBtn" type="button" aria-label="Apri menu comandi" aria-expanded="false" class="brass-panel mobile-menu-button">☰</button><div id="quickControls" class="flex items-center gap-1.5 pointer-events-auto">\n      <button id="briefingBtn"');
html=html.replace('</style>',`@media(max-width:600px){.mobile-menu-button{display:block;position:absolute;top:68px;left:12px;width:42px;height:42px;border-radius:12px;pointer-events:auto;color:#f5e8ca;font-size:20px}#quickControls{display:none;position:absolute;top:116px;left:12px;padding:8px;background:#1f2420;border:1px solid #ba9454;border-radius:12px;z-index:25}#quickControls.mobile-open{display:flex}}@media(min-width:601px){.mobile-menu-button{display:none}}</style>`);
replaceRequired("    document.getElementById('difficultySelect').addEventListener('change', () => {", "    document.getElementById('mobileMenuBtn').addEventListener('click',()=>{const panel=document.getElementById('quickControls'),open=panel.classList.toggle('mobile-open');document.getElementById('mobileMenuBtn').setAttribute('aria-expanded',String(open));});\n    document.getElementById('difficultySelect').addEventListener('change', () => {");
replaceRequired('      state.currentBiome = missionData.biome || \'ocean\';',"      state.abilityLimits = missionData.abilityLimits || null;\n      state.currentBiome = missionData.biome || 'ocean';");
replaceRequired('      state.abilityLimits = missionData.abilityLimits || null;', '      state.abilityLimits = missionData.abilityLimits || null;\n      state.abilityPresentation = missionData.abilityPresentation || null;');
replaceRequired('      state.abilityPresentation = missionData.abilityPresentation || null;', '      state.abilityPresentation = missionData.abilityPresentation || null;\n      state.enemyAbilityLimits = missionData.enemyAbilityLimits || (missionData.tutorial ? {bf109:[]} : null);');
replaceRequired('      showMissionBriefing(missionData);\n    }', '      TutorialCoach.startMission(missionData);\n      showMissionBriefing(missionData);\n    }');
replaceRequired('      if (!state.radialMenuPlaneId || state.radialBubbles.length === 0) return false;',"      if (state.radialBubbles.length === 0) return false;\n      state.radialMenuPlaneId = state.selectedPlaneId;");
replaceRequired("      if (!state.radialMenuPlaneId || state.phase !== 'planning') return;\n      const plane = state.planes.find(p => p.id === state.radialMenuPlaneId && p.alive);", "      if (state.phase !== 'planning') return;\n      const plane = state.planes.find(p => p.id === state.selectedPlaneId && p.alive && p.team === 'player');");
replaceRequired('      const abilities = cls.abilities || [];\n      if (abilities.length === 0) return;\n      const orbitR = 68;\n      const bubbleR = 23;\n      const startAngle = -Math.PI * 0.88;\n      const arcStep = abilities.length > 1 ? (Math.PI * 0.76) / (abilities.length - 1) : 0;', `      const abilities = PlanningControls.availablePlayerAbilities(plane.planeClass, cls.abilities || [], state.abilityLimits);
      if (abilities.length === 0 || !plane.plan) return;
      const zoom = state.camera.zoom;
      const bubbleR = 23 / zoom;
      const gap = 52 / zoom;
      const anchor = worldToScreen(plane.plan.endX, plane.plan.endY);
      const halfWidth = (abilities.length - 1) * 26;
      const centerX = clamp(anchor.x, 25 + halfWidth, canvas.width - 25 - halfWidth);
      const above = anchor.y >= 95;
      const centerY = clamp(anchor.y + (above ? -62 : 62), 25, canvas.height - 25);
      const center = screenToWorld(centerX, centerY);`);
const ringStart=html.indexOf('      // Anello di collegamento',html.indexOf('    function drawRadialAbilityMenu()'));
const loopStart=html.indexOf('      abilities.forEach((ab, idx) => {',ringStart);
if(ringStart<0||loopStart<0)throw Error('Menu bonus non trovato');
html=html.slice(0,ringStart)+html.slice(loopStart);
replaceRequired('        const ang = startAngle + idx * arcStep;\n        const bx = plane.x + Math.cos(ang) * orbitR;\n        const by = plane.y + Math.sin(ang) * orbitR;', '        const bx = center.x + (idx - (abilities.length - 1) / 2) * gap;\n        const by = center.y;');
replaceRequired('        const by = center.y;\n        const isActive', '        const by = center.y;\n        const display = TacticalPresentation.abilityDisplay(ab, state.abilityPresentation);\n        const isActive');
replaceRequired("        ctx.font = '15px Inter, sans-serif';\n        ctx.textAlign = 'center';", "        ctx.font = `${15 / zoom}px Inter, sans-serif`;\n        ctx.textAlign = 'center';");
replaceRequired("        ctx.fillText(ab.icon, bx, by + 2);\n\n        ctx.font = '700 9px Inter, sans-serif';", "        ctx.fillText(ab.icon, bx, by + 2 / zoom);\n\n        ctx.font = `700 ${9 / zoom}px Inter, sans-serif`;");
replaceRequired('        ctx.fillText(ab.icon, bx, by + 2 / zoom);', '        ctx.fillText(display.symbol, bx, by + 2 / zoom);');
replaceRequired('        ctx.fillText(isCooling ? `${cd}t` : ab.shortLabel, bx, by + 15);', '        ctx.fillText(isCooling ? `${cd}t` : display.label, bx, by + 15 / zoom);');
replaceRequired("      if (state.pointer.mode === 'drag-handle' && state.phase === 'planning') {\n        const sel = getSelectedPlane();", "      if (state.pointer.mode === 'drag-handle' && state.phase === 'planning') {\n        if (dist(e.clientX, e.clientY, state.pointer.startX, state.pointer.startY) < 8 && !state.pointer.dragSnapshotTaken) return;\n        const sel = getSelectedPlane();");
replaceRequired("    window.addEventListener('resize', resizeCanvas);", "    window.addEventListener('resize', () => { resizeCanvas(); if (state.planes.length) centerCameraOnAction(); });");
replaceRequired('  <script>\n    // --- AUDIO PROCEDURALE ---',`  <script>\n${planning}\n${minimap}\n${abilityState}\n${presentation}\n${briefing}\nTacticalPresentation.loadSprites(${JSON.stringify(sprites)});\n${tutorial}\n${tactics}\n${boundary}\n${terrain}\n${reinforcements}\n${rules}\n${perspective}\n${act2world}\n${missionRuntime}\n${bombs}\n${missiles}\n${missileRuntime}\n  </script>\n  <script>\n    // --- AUDIO PROCEDURALE ---`);
replaceRequired('  <!-- Modale Briefing Pre-Missione -->', `  <section id="radioModal" hidden role="dialog" aria-modal="true" aria-labelledby="radioTitle" aria-describedby="radioMessage">
    <div class="radio-card"><div class="radio-signal" aria-hidden="true">◉ · · ·</div><p class="radio-eyebrow">COMUNICAZIONE RADIO</p><h2 id="radioTitle"></h2><p id="radioMessage"></p><button id="radioContinue" class="brass-btn">RICEVUTO</button></div>
  </section>
  <!-- Modale Briefing Pre-Missione -->`);
replaceRequired("      document.getElementById('briefingModal').classList.remove('flex');\n    });", "      document.getElementById('briefingModal').classList.remove('flex');\n      MissionRuntime.announce();\n    });");
html=html.replace('</style>',`#radioModal[hidden]{display:none!important}#radioModal{position:fixed;inset:0;z-index:75;display:grid;place-items:center;padding:24px;background:rgba(9,17,17,.75)}.radio-card{width:min(100%,430px);padding:26px;text-align:center;background:linear-gradient(145deg,#34453d,#1b2622);border:2px solid #c5aa6f;border-radius:16px;box-shadow:0 12px 40px #000b;color:#f5e8ca}.radio-signal{color:#e4c57f;font-size:26px;letter-spacing:5px}.radio-eyebrow{font:700 11px system-ui;letter-spacing:.18em;color:#d9bd80}.radio-card h2{font:700 24px Georgia,serif;color:#f2d89e;margin:12px 0}.radio-card #radioMessage{font:18px/1.5 Georgia,serif}.radio-card button{margin-top:22px;padding:12px 28px;min-height:48px;font-weight:700}</style>`);
replaceRequired('  <!-- Modale Briefing Pre-Missione -->', `  <section id="campaignFrontModal" role="dialog" aria-modal="true" aria-labelledby="campaignFrontTitle"><div class="radio-card"><p class="radio-eyebrow">ACES OF ’42 · CAMPAGNA</p><h2 id="campaignFrontTitle">SCEGLI IL TUO FRONTE</h2><p>Guiderai questo schieramento per tutta la campagna.</p><p id="campaignStartError" role="alert"></p><div class="front-choices"><button id="chooseAllied" class="brass-btn">ALLEATI</button><button id="chooseAxis" class="brass-btn">ASSE</button></div></div></section>
  <!-- Modale Briefing Pre-Missione -->`);
html=html.replace('</style>',`#campaignFrontModal[hidden]{display:none!important}#campaignFrontModal{position:fixed;inset:0;z-index:90;display:grid;place-items:center;padding:24px;background:rgba(9,17,17,.83)}.front-choices{display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin-top:24px}.front-choices button{padding:14px 24px;min-width:135px}</style>`);
replaceRequired(`    window.onload = function () {
      populateMissionDropdown();
      initGame();
      requestAnimationFrame(gameLoop);
    };`, `    let campaignStarted = false;
    for (const [id,front] of [['chooseAllied','allied'],['chooseAxis','axis']]) {
      document.getElementById(id).addEventListener('click', () => {
        if(campaignStarted)return;
        document.getElementById('frontSelect').value=front;
        try {
          populateMissionDropdown();initGame();
          campaignStarted=true;document.getElementById('campaignFrontModal').hidden=true;
          requestAnimationFrame(gameLoop);
        } catch(error) {
          document.getElementById('campaignStartError').textContent='Impossibile avviare: '+(error?.message||'errore inatteso');
        }
      });
    }`);
replaceRequired('      <!-- Selettore Difficoltà -->', `      <select id="frontSelect" hidden aria-label="Fronte" class="bg-stone-900/90 text-amber-200 border border-amber-700/70 rounded-xl px-2 py-1 text-xs"><option value="allied">Alleati</option><option value="axis">Asse</option></select>
      <!-- Selettore Difficoltà -->`);
html=html.replace('</style>',`#frontSelect[hidden]{display:none!important}</style>`);
replaceRequired("      const missionData = state.currentMissionKey === 'procedural'\n        ? generateProceduralMission()\n        : (CAMPAIGN_MISSIONS[parseInt(state.currentMissionKey, 10)] || CAMPAIGN_MISSIONS[0]);", "      const rawMission = state.currentMissionKey === 'procedural' ? (MAP_WIDTH=2560,MAP_HEIGHT=1920,generateProceduralMission()) : (CAMPAIGN_MISSIONS[parseInt(state.currentMissionKey, 10)] || CAMPAIGN_MISSIONS[0]);\n      const frontSelect=document.getElementById('frontSelect');\n      const missionData=MissionPerspective.apply(rawMission,frontSelect.value);");
replaceRequired('    const MAP_WIDTH = 2560;', '    let MAP_WIDTH = 2560;');
replaceRequired('    const MAP_HEIGHT = 1920;', '    let MAP_HEIGHT = 1920;');
replaceRequired('      const missionData=MissionPerspective.apply(rawMission,frontSelect.value);', '      const missionData=MissionPerspective.apply(rawMission,frontSelect.value);\n      MAP_WIDTH=missionData.mapSize?.width??2560;MAP_HEIGHT=missionData.mapSize?.height??1920;');
replaceRequired("      showMissionBriefing(missionData);\n    });\n    document.getElementById('closeHelpBtn')", "      showMissionBriefing(state.currentMissionData || missionData);\n    });\n    document.getElementById('closeHelpBtn')");
replaceRequired('      initCartographicWorld(missionData);', '      initCartographicWorld(missionData);\n      state.pendingReinforcements = (missionData.reinforcements || []).map(w => ({...w, fleet:w.fleet.map(p=>({...p}))}));');
replaceRequired('      initCartographicWorld(missionData);', '      initCartographicWorld(missionData);\n      MissionRuntime.init(missionData);\n      MissileRuntime.init(missionData);');
replaceRequired('      plane.plan = computeFlightPlan(plane, tx, ty);\n      return plane;', '      plane.plan = computeFlightPlan(plane, tx, ty);\n      MissileRuntime.equip(plane);\n      return plane;');
replaceRequired("      document.getElementById('briefingTacticalTip').textContent = missionData.tacticalTip || '';", "      document.getElementById('briefingTacticalTip').textContent = missionData.tacticalTip || '';\n");
replaceRequired('        const worldPos = screenToWorld(e.clientX, e.clientY);', "        const worldPos = screenToWorld(e.clientX, e.clientY);\n        if (MissileRuntime.selectAt(worldPos.x, worldPos.y)) { state.pointer.mode = 'missile-pick'; return; }");
replaceRequired("            spawnFloatingText(p.x, p.y - 28, `BARREL ROLL 🌀`, '#c4b5fd');", "            spawnFloatingText(p.x, p.y - 28, `${abObj?.shortLabel || 'DIFESA'} ATTIVA`, '#c4b5fd');");
replaceRequired('      state.tracers = [];\n\n      state.planes.forEach(p => {', '      state.tracers = [];\n      MissileRuntime.launch();\n\n      state.planes.forEach(p => {');
replaceRequired('        if (s % 3 === 0) {\n          resolveCombatStep();', '        Act2World.step(TURN_DURATION / SUBSTEPS, 1 / SUBSTEPS);\n        MissileRuntime.step(TURN_DURATION / SUBSTEPS);\n        Bombs.step();\n        if (s % 3 === 0) {\n          resolveCombatStep();');
replaceRequired('      drawCartographicMap();\n      drawPlanningOverlays();', '      drawCartographicMap();\n      Act2World.draw();\n      MissionRuntime.markers();\n      drawPlanningOverlays();\n      MissileRuntime.draw();\n      Bombs.draw();');
const radarIslandsStart=html.indexOf('      state.islands.forEach(isl => {',html.indexOf('    function drawMiniRadar()'));
const radarPlanesStart=html.indexOf('      state.planes.forEach(p => {',radarIslandsStart);
if(radarIslandsStart<0||radarPlanesStart<0)throw Error('Carta della minimappa non trovata');
html=html.slice(0,radarIslandsStart)+`      MiniMap.draw(ctx,{x,y,w,h},{width:MAP_WIDTH,height:MAP_HEIGHT,layout:state.terrainLayout,islands:state.islands,objective:state.currentObjective,groundUnits:state.groundUnits},TacticalPresentation.shoreX);\n\n`+html.slice(radarPlanesStart);
replaceRequired(`      const vx = x + clamp(topLeft.x / MAP_WIDTH, 0, 1) * w;
      const vy = y + clamp(topLeft.y / MAP_HEIGHT, 0, 1) * h;
      const vw = clamp((botRight.x - topLeft.x) / MAP_WIDTH, 0.08, 1) * w;
      const vh = clamp((botRight.y - topLeft.y) / MAP_HEIGHT, 0.08, 1) * h;`, `      const visible=MiniMap.viewport(topLeft.x,topLeft.y,botRight.x,botRight.y,MAP_WIDTH,MAP_HEIGHT);
      const vx=x+visible.x*w,vy=y+visible.y*h,vw=visible.w*w,vh=visible.h*h;`);
replaceRequired('      const topLeft = screenToWorld(0, 0);', '      MissionRuntime.radar(x, y, w, h);\n      const topLeft = screenToWorld(0, 0);');
replaceRequired('      const inspectedEnemy = state.planes.find(p => p.id === state.inspectedEnemyId && p.alive);', '      MissileRuntime.update();\n      const inspectedEnemy = state.planes.find(p => p.id === state.inspectedEnemyId && p.alive);');
replaceRequired('    function finishTurnSimulation() {', `    function deployReinforcements() {
      const {due,pending}=Reinforcements.takeDue(state.pendingReinforcements || [],state.turn);
      state.pendingReinforcements=pending;
      for (const wave of due) {
        for(const p of wave.fleet) {
          if(wave.team==='enemy')state.seenEnemyClasses.add(p.planeClass);
          const point=Reinforcements.entry(wave,p,MAP_WIDTH,MAP_HEIGHT);
          state.planes.push(createPlane(p.id,p.name || p.id,wave.team,p.planeClass,point.x,point.y,p.angle,!!p.isBoss));
        }
      }
      if(due.length){
        const wave=due[due.length-1];
        const point=Reinforcements.entry(wave,{},MAP_WIDTH,MAP_HEIGHT);
        state.camera.x=point.x;state.camera.y=point.y;
        showToast(due.map(w=>w.message || (w.team==='player'?'Rinforzi alleati in arrivo!':'Rinforzi nemici in arrivo!')).join(' · '));
      }
      return due.length>0;
    }

    function finishTurnSimulation() {`);
replaceRequired('      state.turn++;\n      state.phase = \'planning\';', "      state.turn++;\n      const arrivals = deployReinforcements();\n      state.phase = 'planning';");
replaceRequired("        !enemiesAlive.some(e => e.id === state.currentObjective.targetId);", "        !enemiesAlive.some(e => e.id === state.currentObjective.targetId) && !(state.pendingReinforcements || []).some(w => w.team === 'enemy' && w.fleet.some(p => p.id === state.currentObjective.targetId));");
replaceRequired('      showToast(`Turno ${state.turn}: doppio tap su un aereo per il menu bonus`);', "      if (!arrivals) showToast(`Turno ${state.turn}: pianifica le rotte`);");
replaceRequired('    function computeFlightPlan(plane, rawTargetX, rawTargetY) {', '    function computeRawFlightPlan(plane, rawTargetX, rawTargetY) {');
// Non comprimere la rotta contro il bordo: il contatto è un incidente.
for (const expression of [
  'plane.x + Math.cos(plane.angle) * advance', 'plane.y + Math.sin(plane.angle) * advance',
  'plane.x + Math.cos(plane.angle) * drift', 'plane.y + Math.sin(plane.angle) * drift',
  'plane.x + Math.cos(plane.angle + angleDiff * 0.55) * travelDist + wind.wx',
  'plane.y + Math.sin(plane.angle + angleDiff * 0.55) * travelDist + wind.wy'
]) {
  const limit=expression.startsWith('plane.x')?'MAP_WIDTH':'MAP_HEIGHT';
  replaceRequired(`clamp(${expression}, 90, ${limit} - 90)`, expression);
}
replaceRequired('    // --- STATO GLOBALE DEL GIOCO ---', `    function computeFlightPlan(plane, rawTargetX, rawTargetY) {
      const requested = computeRawFlightPlan(plane, rawTargetX, rawTargetY);
      requested.boundaryHit = FlightBoundary.contact(requested, MAP_WIDTH, MAP_HEIGHT);
      requested.terrainHit = TerrainCollision.contact(requested, state.islands);
      return requested;
    }

    // --- STATO GLOBALE DEL GIOCO ---`);
replaceRequired('      enemies.forEach(enemy => {\n        const cls = getPlaneStats(enemy);', '      const plannedCompanions = [];\n      enemies.forEach(enemy => {\n        const cls = getPlaneStats(enemy);');
replaceRequired('        const cls = getPlaneStats(enemy);\n        enemy.activeAbilityId = null;', '        enemy.activeAbilityId = null;\n        const cls = getPlaneStats(enemy);');
replaceRequired('        const speedMults = [0.78, 1.0];', '        const speedMults = [0, 0.5, 0.78, 1.0];');
const optionsStart=html.indexOf('        const abilityOptions = [null];',html.indexOf('    function planEnemyTurns()'));
const optionsEnd=html.indexOf('        for (const abId of abilityOptions)',optionsStart);
if(optionsStart<0||optionsEnd<0)throw Error('Opzioni IA non trovate');
html=html.slice(0,optionsStart)+`        const abilityOptions = TacticalAI.abilityOptions(cls.abilities || [], enemy.abilityCooldowns, state.enemyAbilityLimits, enemy.planeClass);

`+html.slice(optionsEnd);
replaceRequired('              const candAngle = enemy.angle + tStep * cls.maxTurnAngle;', "              const ability = (cls.abilities || []).find(a => a.id === abId) || null;\n              const candAngle = enemy.angle + tStep * cls.maxTurnAngle * (ability?.turnMult || 1);");
replaceRequired('              let score = 0;\n\n              const margin = 240;', '              let score = TacticalAI.formationScore(plan, plannedCompanions, MAP_WIDTH, MAP_HEIGHT);\n\n              const margin = 240;');
replaceRequired('              let score = TacticalAI.formationScore(plan, plannedCompanions, MAP_WIDTH, MAP_HEIGHT);', '              let score = TacticalAI.formationScore(plan, plannedCompanions, MAP_WIDTH, MAP_HEIGHT);\n              if (plan.boundaryHit !== null || plan.terrainHit !== null) score -= 1000000;');
const scoreStart=html.indexOf('              if (abId) {',html.indexOf('    function planEnemyTurns()'));
const scoreEnd=html.indexOf("              if (difficulty === 'cadetto') {",scoreStart);
if(scoreStart<0||scoreEnd<0)throw Error('Valutazione IA non trovata');
html=html.slice(0,scoreStart)+`              const candidateStats = getPlaneStats(enemy);
              let bestTargetScore = -Infinity, shot = false, threat = false;
              for (const player of players) {
                // L'IA stima la posizione dal moto corrente, senza leggere la rotta scelta dal giocatore.
                const playerStats = getPlaneStats({...player, activeAbilityId:null});
                const px = player.x + Math.cos(player.angle) * (playerStats.minSpeed + playerStats.maxSpeed) * 0.5;
                const py = player.y + Math.sin(player.angle) * (playerStats.minSpeed + playerStats.maxSpeed) * 0.5;
                const distance = dist(plan.endX, plan.endY, px, py);
                const aim = Math.abs(normalizeAngle(Math.atan2(py-plan.endY, px-plan.endX)-plan.endAngle));
                const los = hasClearLineOfSight(plan.endX, plan.endY, px, py);
                const hasShot = !ability?.noFire && los && distance < candidateStats.gunRange && aim < candidateStats.gunHalfAngle;
                const threatened = los && distance < playerStats.gunRange * 1.1 && Math.abs(normalizeAngle(Math.atan2(plan.endY-py, plan.endX-px)-player.angle)) < playerStats.gunHalfAngle * 1.25;
                let targetScore = -distance * 0.09;
                if (hasShot) targetScore += 130 - aim * 90;
                if (candidateStats.turretRange > 0 && distance < candidateStats.turretRange && los) targetScore += 65;
                if (!los && enemy.hp < enemy.maxHp * 0.55) targetScore += 38;
                bestTargetScore = Math.max(bestTargetScore,targetScore);
                shot ||= hasShot;
                threat ||= threatened;
              }
              score += bestTargetScore + TacticalAI.abilityScore(ability, enemy, {shot,threat});
              if (threat) score -= difficulty === 'barone' ? 135 : 70;
              // I bombardieri attaccano il bersaglio della missione, non solo i caccia.
              if (enemy.planeClass === 'bomber' && ['protect_ground','protect_targets'].includes(state.currentObjective?.type)) {
                const target = state.groundUnits.find(g => g.alive && g.team === 'player' && g.id === state.currentObjective.targetId);
                if (target) {
                  const d = dist(plan.endX, plan.endY, target.x, target.y);
                  const aim = Math.abs(normalizeAngle(Math.atan2(target.y-plan.endY,target.x-plan.endX)-plan.endAngle));
                  score -= d * 0.12;
                  if (!ability?.noFire && d < candidateStats.gunRange && aim < candidateStats.gunHalfAngle && hasClearLineOfSight(plan.endX,plan.endY,target.x,target.y)) score += 140;
                }
              }

`+html.slice(scoreEnd);
replaceRequired('    function planEnemyTurns() {', '    function planEnemyTurnsLegacy() {');
replaceRequired('    // --- RISOLUZIONE SIMULTANEA DEL TURNO ---', `${teamAI}\n    function planEnemyTurns() { planEnemyTurnsTeam(); }\n    // --- RISOLUZIONE SIMULTANEA DEL TURNO ---`);
replaceRequired('          const pos = cubicBezier(p.plan.p0, p.plan.p1, p.plan.p2, p.plan.p3, t);', `          const terrainT = p.plan.terrainHit?.t ?? null;
          const hit = p.plan.boundaryHit === null ? terrainT : (terrainT === null ? p.plan.boundaryHit : Math.min(p.plan.boundaryHit, terrainT));
          const pos = cubicBezier(p.plan.p0, p.plan.p1, p.plan.p2, p.plan.p3, hit !== null && t >= hit ? hit : t);
          if (hit !== null && t >= hit) {
            p.x = pos.x; p.y = pos.y; p.hp = 0; p.alive = false;
            triggerExplosion(p.x, p.y);
            const label = terrainT !== null && terrainT <= hit ? ' · IMPATTO SUL RILIEVO' : ' · FUORI MAPPA';
            spawnFloatingText(p.x, p.y - 24, p.name + label, '#f87171');
            return;
          }`);
replaceRequired('        enemy.plan = bestPlan;\n      });', '        enemy.plan = bestPlan;\n        plannedCompanions.push(enemy);\n      });');
// La carta conserva le coordinate e i livelli di terreno del prototipo.
replaceRequired('    function drawCartographicMap() {', '    function drawCartographicMap() {\n      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, MAP_WIDTH, MAP_HEIGHT); ctx.clip();');
replaceRequired("        seaGrad.addColorStop(0, '#6c9cb3');\n        seaGrad.addColorStop(0.6, '#4f7f96');\n        seaGrad.addColorStop(1, '#386175');", "        seaGrad.addColorStop(0, '#85a5a3');\n        seaGrad.addColorStop(0.6, '#668d92');\n        seaGrad.addColorStop(1, '#456c76');");
replaceRequired("ctx.strokeStyle = c % 2 === 0 ? 'rgba(255, 250, 235, 0.16)' : 'rgba(255, 250, 235, 0.08)';", "ctx.strokeStyle = 'transparent';");
replaceRequired("ctx.strokeStyle = r % 2 === 0 ? 'rgba(255, 250, 235, 0.16)' : 'rgba(255, 250, 235, 0.08)';", "ctx.strokeStyle = 'transparent';");
replaceRequired('      // Rosa dei venti centrale in ottone\n      ctx.save();', "      // La rosa dei venti viene disegnata sulla carta.\n      if (false) {\n      ctx.save();");
replaceRequired('      drawTerrainLayout();', "      }\n      drawTerrainLayout();\n      TacticalPresentation.coastalContours(ctx, MAP_WIDTH, MAP_HEIGHT, state.terrainLayout, state.islands);\n      TacticalPresentation.trainingChart(ctx, MAP_WIDTH, MAP_HEIGHT, state.currentMissionData?.gridRotation || 0);");
replaceRequired('      TacticalPresentation.trainingChart(ctx, MAP_WIDTH, MAP_HEIGHT, state.currentMissionData?.gridRotation || 0);', "      if (state.currentMissionData?.visualTheme === 'night') TacticalPresentation.nightCity(ctx, MAP_WIDTH, MAP_HEIGHT, state.terrainLayout?.nightMap);\n      TacticalPresentation.trainingChart(ctx, MAP_WIDTH, MAP_HEIGHT, state.currentMissionData?.gridRotation || 0);");
replaceRequired('      drawTerrainLayout();\n      TacticalPresentation.coastalContours(ctx, MAP_WIDTH, MAP_HEIGHT, state.terrainLayout, state.islands);\n      if (state.currentMissionData?.visualTheme === \'night\') TacticalPresentation.nightCity(ctx, MAP_WIDTH, MAP_HEIGHT, state.terrainLayout?.nightMap);\n      TacticalPresentation.trainingChart(ctx, MAP_WIDTH, MAP_HEIGHT, state.currentMissionData?.gridRotation || 0);', `      const customMap = TacticalPresentation.drawMapImage(ctx, state.currentMissionData?.mapImage, MAP_WIDTH, MAP_HEIGHT);
      if (!customMap) {
        drawTerrainLayout();
        TacticalPresentation.coastalContours(ctx, MAP_WIDTH, MAP_HEIGHT, state.terrainLayout, state.islands);
        if (state.currentMissionData?.visualTheme === 'night') TacticalPresentation.nightCity(ctx, MAP_WIDTH, MAP_HEIGHT, state.terrainLayout?.nightMap);
      }
      if (!customMap || state.currentMissionData?.mapImage?.showGrid !== false) TacticalPresentation.trainingChart(ctx, MAP_WIDTH, MAP_HEIGHT, state.currentMissionData?.gridRotation || 0);`);
replaceRequired('for (let y = 0; y <= MAP_HEIGHT; y += 60) {\n          const wave = Math.sin(y * 0.006) * 48 + Math.cos(y * 0.015) * 22;\n          ctx.lineTo(cx + wave, y);', 'for (let y = 0; y <= MAP_HEIGHT; y += 20) {\n          ctx.lineTo(TacticalPresentation.shoreX(y, layout), y);');
replaceRequired('      state.islands.forEach(drawCartographicIsland);', "      TacticalPresentation.harborChart(ctx, state.groundUnits.find(g => g.visualType === 'chart_port' && g.alive), state.terrainLayout);\n      state.islands.forEach(drawCartographicIsland);");
replaceRequired('ctx.fillText(`🗺️ ${layout.landName.toUpperCase()}`, 55, 68);', 'ctx.fillText(layout.landName.toUpperCase(), 55, 68);');
replaceRequired('      state.clouds.forEach(c => {\n        ctx.fillStyle', "      state.clouds.forEach(c => {\n        if (state.currentMissionData?.visualTheme === 'night') { TacticalPresentation.nightCloud(ctx, c, MAP_WIDTH, MAP_HEIGHT); return; }\n        ctx.fillStyle");
replaceRequired('      state.islands.forEach(drawCartographicIsland);', '      state.islands.forEach(island => island.landRidge ? TacticalPresentation.landRidge(ctx, island, state.currentMissionData?.gridRotation || 0) : drawCartographicIsland(island));');
replaceRequired('ctx.fillText(layout.landName.toUpperCase(), 55, 72);', "TacticalPresentation.chartLabel(ctx, layout.landName.toUpperCase(), 55, 72, state.currentMissionData?.gridRotation || 0);");
replaceRequired('ctx.fillText(island.name.toUpperCase(), island.x, island.y + island.baseR + 22);', "TacticalPresentation.chartLabel(ctx, island.name.toUpperCase(), island.x, island.y + island.baseR + 22, state.currentMissionData?.gridRotation || 0);");
replaceRequired('      for (let i = 0; i < 16; i++) {\n        state.clouds.push({', "      for (let i = 0; i < 5; i++) {\n        state.clouds.push({");
replaceRequired("alpha: state.currentBiome === 'desert' ? 0.05 : 0.10", "alpha: state.currentBiome === 'desert' ? 0.035 : 0.045");
replaceRequired('      drawGroundUnits();\n\n      // Cornice cartografica perimetrale', "      if (!customMap) TacticalPresentation.chartDeskDetails(ctx, MAP_WIDTH, MAP_HEIGHT, state.currentMissionKey, state.currentMissionData?.gridRotation || 0);\n      drawGroundUnits();\n\n      // Cornice cartografica perimetrale");
replaceRequired("ctx.strokeStyle = 'rgba(245, 215, 145, 0.16)';", "ctx.strokeStyle = 'rgba(222, 209, 171, 0.07)';");
replaceRequired('      // Cornice cartografica perimetrale', '      ctx.restore(); // fine ritaglio carta\n      // Cornice cartografica perimetrale');
// Le sagome effettive rimangono leggibili anche quando la mappa è molto ridotta.
replaceRequired('        const barW = 46;\n        const barH = 5.5;\n        const bx = plane.x - barW * 0.5;\n        const by = plane.y - 36;', '        const markerScale = Math.max(1, 0.75 / state.camera.zoom);\n        const barW = 46 * markerScale;\n        const barH = 5.5 * markerScale;\n        const bx = plane.x - barW * 0.5;\n        const by = plane.y - 42 * markerScale;');
replaceRequired("        ctx.font = '700 11px Inter, sans-serif';\n        ctx.textAlign = 'center';\n        ctx.fillStyle = plane.team", "        ctx.font = `700 ${11 * markerScale}px Inter, sans-serif`;\n        ctx.textAlign = 'center';\n        ctx.fillStyle = plane.team");
replaceRequired("        ctx.strokeStyle = isSelected\n          ? (p.windBoost ? '#38bdf8' : '#fbbf24')", "        ctx.strokeStyle = isSelected\n          ? ((p.terrainHit !== null || p.boundaryHit !== null) ? '#ef4444' : (p.windBoost ? '#38bdf8' : '#fbbf24'))");
replaceRequired('        // Badge tattici sulla silhouette (Copertura orografica o Imboscata)', `        if (isSelected && (p.boundaryHit !== null || p.terrainHit !== null)) {
          ctx.save(); ctx.font = '700 12px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff1be';
          const danger = p.terrainHit !== null && (p.boundaryHit === null || p.terrainHit.t < p.boundaryHit) ? 'RILIEVO' : 'BORDO';
          ctx.fillText('PERICOLO: IMPATTO · ' + danger, player.x, player.y + 55); ctx.restore();
        }
        // Badge tattici sulla silhouette (Copertura orografica o Imboscata)`);
const groundStart=html.indexOf('        ctx.translate(g.x, g.y);',html.indexOf('    function drawGroundUnits()'));
const groundEnd=html.indexOf('        const barW = 42;',groundStart);
if(groundStart<0||groundEnd<0)throw Error('Grafica delle strutture non trovata');
html=html.slice(0,groundStart)+`        TacticalPresentation.groundSymbol(ctx, g);\n        ctx.translate(g.x, g.y);\n`+html.slice(groundEnd);
replaceRequired('        ctx.fillRect(-barW * 0.5, -24, barW, 5);', "        const groundLabelY = g.unitType === 'flak' ? -24 : (g.visualType === 'harbor' ? -145 : (g.visualType === 'chart_airfield' ? -78 : (g.visualType === 'city' ? -140 : -62)));\n        ctx.fillRect(-barW * 0.5, groundLabelY, barW, 5);");
replaceRequired('        ctx.fillRect(-barW * 0.5, -24, barW * hpRatio, 5);', '        ctx.fillRect(-barW * 0.5, groundLabelY, barW * hpRatio, 5);');
replaceRequired('        ctx.fillText(g.name, 0, 26);', "        TacticalPresentation.chartLabel(ctx, g.name, 0, g.unitType === 'flak' ? 32 : (g.visualType === 'harbor' ? 145 : (g.visualType === 'chart_airfield' ? 90 : (g.visualType === 'city' ? 140 : 62))), state.currentMissionData?.gridRotation || 0);");
replaceRequired("        ctx.font = '700 10px Inter, sans-serif';\n        ctx.textAlign = 'center';\n        ctx.fillStyle = isAlly", "        ctx.font = '700 14px Inter, sans-serif';\n        ctx.textAlign = 'center';\n        ctx.fillStyle = isAlly");
// I badge delle abilità usano colori e sigle da plancia, non emoji.
replaceRequired("          : (isActive ? 'rgba(217, 119, 6, 0.96)' : 'rgba(15, 23, 42, 0.94)');", "          : (isActive ? 'rgba(151, 117, 61, 0.98)' : 'rgba(42, 52, 45, 0.97)');");
replaceRequired("        ctx.strokeStyle = isCooling ? '#57534e' : (isActive ? '#fef08a' : '#38bdf8');", "        ctx.strokeStyle = isCooling ? '#706d60' : (isActive ? '#f1dda6' : '#cbb98a');");
const oldEndCondition='if (playersAlive.length === 0 || enemiesAlive.length === 0 || bossEliminated || enemyGroundDestroyed)';
if(!html.includes(oldEndCondition))throw Error('Condizione di vittoria originale non trovata');
html=html.replace(oldEndCondition,"if (playersAlive.length === 0 || (enemiesAlive.length === 0 && state.currentObjective.type !== 'destroy_ground' && !Reinforcements.hasEnemyWave(state.pendingReinforcements || [])) || bossEliminated || enemyGroundDestroyed)");
const finishStart=html.indexOf('    function finishTurnSimulation() {');
const finishEnd=html.indexOf('    // --- GESTIONE TELECAMERA',finishStart);
if(finishStart<0||finishEnd<0)throw Error('Ciclo fine turno non trovato');
html=html.slice(0,finishStart)+'    function finishTurnSimulation() { MissionRuntime.finish(); }\n\n'+html.slice(finishEnd);
replaceRequired('        opt.textContent = m.title;', "        const best = MissionRuntime.best(m);\n        opt.textContent = m.title + (best ? ' · ' + '★'.repeat(best) : '');");
replaceRequired('      const hasNextMission = !isNaN(currentIdx) && currentIdx < CAMPAIGN_MISSIONS.length - 1;', '      const hasNextMission = !isNaN(currentIdx) && currentIdx < CAMPAIGN_MISSIONS.length - 1 && (CAMPAIGN_MISSIONS[currentIdx].isTestScenario || !CAMPAIGN_MISSIONS[currentIdx + 1].isTestScenario);');
replaceRequired('      <div class="flex items-center gap-2">\n        <button id="restartGameBtn"', `      <div id="victoryChoice" hidden style="margin-bottom:12px;display:flex;gap:8px">
        <button id="continueVictory" class="flex-1 py-3 rounded-xl bg-stone-800 border border-amber-700 font-bold text-xs">CONTINUA A COMBATTERE</button>
      </div>
      <div class="flex items-center gap-2">
        <button id="restartGameBtn"`);
replaceRequired('      <p id="gameOverDesc"', '      <div id="victoryStars" class="victory-stars" hidden aria-label="Stelle ottenute"></div>\n      <p id="gameOverDesc"');
html=html.replace('</style>',`#victoryStars[hidden]{display:none!important}.victory-stars{display:flex;justify-content:center;align-items:center;gap:5px;margin:12px 0;color:#e8bc54;font-size:clamp(48px,12vw,76px);line-height:1;text-shadow:0 3px 0 #7b4e17,0 5px 16px #db9f4590}.victory-stars .empty{color:#55504b;text-shadow:0 2px 0 #201b17}.victory-stars span:nth-child(2){transform:translateY(-8px) scale(1.12)}</style>`);
replaceRequired('>Velivoli Rientrati</div>', '>Velivoli Rimasti</div>');
replaceRequired('  <footer class="fixed bottom-0', `  <button id="missileButton" hidden style="position:fixed;top:150px;left:12px;z-index:25;max-width:210px;padding:10px;background:#28352d;color:#ffe7a7;border:1px solid #bea36d;border-radius:10px;font-weight:bold"></button>
  <button id="finishAfterVictory" hidden style="position:fixed;top:235px;left:12px;z-index:25;padding:10px;background:#28352d;color:#ffe7a7;border:1px solid #bea36d;border-radius:10px;font-weight:bold">CONCLUDI VITTORIA</button>
  <footer class="fixed bottom-0`);
html=html.replace('Campagna 20 Livelli','Campagna').replace('le 20 missioni della campagna','le missioni della campagna').replace('tutte le 20 missioni della campagna europea (1940-1945)','tutte le missioni della campagna');
html=html.replace("<strong class=\"text-amber-300\">1. Ordine Libero & Menu Radiale sull'Aereo:</strong> Tocca un tuo aereo per selezionarlo, poi fai <strong>doppio tap / doppio clic</strong> (o tieni premuto) sull'aereo per aprire i <strong>pallini delle azioni speciali</strong> direttamente sul velivolo!",'<strong class="text-amber-300">1. Selezione e azioni speciali:</strong> Tocca un aereo per selezionarlo; trascina la freccia di arrivo per impostare la rotta e tocca i bonus accanto alla destinazione.');
html=html.replaceAll('Doppio clic sull’aereo per aprire le azioni speciali (con pro e contro tattici).','Seleziona un aereo e usa i bonus accanto alla freccia di arrivo.');
html=html.replaceAll('Doppio clic sull’aereo per scegliere le azioni speciali indipendenti.','Le azioni speciali disponibili sono accanto alla freccia di arrivo.');
html=html.replaceAll('Doppio clic per il menu bonus.','I bonus disponibili sono accanto alla freccia di arrivo.');
html=html.replaceAll('Doppio clic sull’aereo per scegliere il bonus indipendente.','I bonus disponibili sono accanto alla freccia di arrivo.');
html=html.replaceAll('Doppio clic sull’aereo per scegliere le azioni speciali.','Le azioni speciali disponibili sono accanto alla freccia di arrivo.');
html=html.replaceAll('doppio tap su un aereo per il menu bonus','seleziona un aereo e usa i bonus accanto alla destinazione');
html=html.replace("roleHint: 'Intercettore agile • Virata stretta • Immelmann'", "roleHint: 'Intercettore agile • Virata stretta'");
replaceRequired('${cls.briefingDesc}</p>', "${missionData.tutorial ? 'Inizia dai comandi di base: le abilità saranno introdotte nella missione successiva.' : cls.briefingDesc}</p>");
const briefingStart=html.indexOf('      const uniqueClasses =',html.indexOf('    function showMissionBriefing('));
const briefingEnd=html.indexOf("      modal.classList.remove('hidden');",briefingStart);
if(briefingStart<0||briefingEnd<0)throw Error('Scheda operativa non trovata');
html=html.slice(0,briefingStart)+"      MissionBriefing.render(missionData, PLANE_CLASSES, document.getElementById('briefingAircraftList'), document.getElementById('briefingAircraftHeader'), drawBiplane);\n\n"+html.slice(briefingEnd);
html=html.replace('</style>',` .briefing-guide{margin:14px 0;padding:12px;border:1px solid #827657;border-radius:10px;background:#1a2622;color:#f6edda}.briefing-guide h3{font-weight:bold;font-size:13px;color:#edcf83;margin-bottom:8px}.briefing-guide p{font-size:14px;line-height:1.45;margin-top:8px}.briefing-guide-canvas{display:block;width:100%;height:auto;border-radius:6px}.briefing-force{margin:8px 0;padding:10px;border:1px solid #7e795e;border-radius:10px;background:#1a2622}.briefing-force.enemy{background:#2a2420}.briefing-force h3{font-size:12px;letter-spacing:.08em;color:#e8d9ae;margin-bottom:8px}.briefing-force-row{display:flex;gap:10px;align-items:center;margin:4px 0;color:#f6edda;font-size:14px}.briefing-force-row p{font-size:13px;line-height:1.4;color:#d8d0bb}.briefing-quantity{color:#e5c985}.briefing-force-icon{width:110px;flex:none;color:#b9c9a8}.briefing-plane{display:block;width:110px;height:102px}.briefing-force.enemy .briefing-force-icon{color:#d8a996} </style>`);
html=html.replace('</style>',`@media (max-width: 600px) {
      header.safe-top { flex-wrap: wrap; }
      header.safe-top > div:first-child { width: 100%; justify-content: space-between; }
      header.safe-top > div:last-child { margin-left: auto; }
    }
    footer > div { width: max-content; margin-left: auto; margin-right: auto; }
    footer > div > div:first-of-type, footer > div > div:nth-of-type(2) > div { display: none !important; }
    #tutorialCoach { position:fixed; z-index:25; left:12px; bottom:max(88px,env(safe-area-inset-bottom)); max-width:min(360px,calc(100vw - 24px)); display:flex; gap:12px; align-items:start; padding:12px 14px; background:rgba(35,47,40,.96); color:#f0e2bd; border:1px solid #bca879; border-radius:12px; font:600 13px/1.45 Inter,sans-serif; box-shadow:0 6px 24px #0006; }
    #tutorialCoach[hidden], [data-lesson][hidden], #victoryChoice[hidden], #missileButton[hidden], #finishAfterVictory[hidden] { display:none !important; }
    #tutorialCoach button { border:0; color:#e4d1a5; background:transparent; font-size:20px; line-height:1; cursor:pointer; }
  </style>`);
html=html.replace('<button id="startPlayingBtn"',`<div class="mt-4 border-t border-amber-800/60 pt-3"><label for="musicControl" class="text-xs font-bold text-amber-200">Colonna sonora</label><select id="musicControl" class="ml-2 bg-stone-900 text-amber-100 rounded-lg p-2 text-xs"><option value="shuffle">Alterna i brani</option><option value="0">Heroic Age</option><option value="1">Evil March</option><option value="off">Disattivata</option></select><label for="musicVolume" class="text-xs ml-2">Volume</label><input id="musicVolume" aria-label="Volume musica" type="range" min="0" max="100" value="35" class="w-20 align-middle"><p class="text-xs mt-2">Musiche: Kevin MacLeod · <a href="https://incompetech.com" target="_blank" rel="noopener">incompetech.com</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></p></div><button id="startPlayingBtn"`);
html=html.replace('</body>',`<script>\n${music}\nTutorialCoach.connect(document.getElementById('gameCanvas'), document.getElementById('executeTurnBtn'));\nMissionRuntime.connect();\nMissileRuntime.connect();\n</script>\n</body>`);
html=await integrateWeapons(html,runtimeClasses);
html=await integrateChapters(html,missions);
await writeFile('gioco.html',html,'utf8');
await writeFile('index.html',html,'utf8');
console.log(`Creati gioco.html e index.html con ${missions.length} missioni.`);
