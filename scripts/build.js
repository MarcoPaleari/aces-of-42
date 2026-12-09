import {readFile,writeFile} from 'node:fs/promises';

const source=await readFile("aces_of_42_cieli_d_europa (2).html",'utf8');
const missions=JSON.parse(await readFile('content/aurora.json','utf8'));
const music=await readFile('src/campaign-music.js','utf8');
const planning=await readFile('src/planning.js','utf8');
if(!Array.isArray(missions)||!missions.length)throw Error('La campagna è vuota');
const ids=new Set();
for(const m of missions){
  if(!m.title||!m.objective?.label||!Array.isArray(m.playerFleet)||!m.playerFleet.length||!Array.isArray(m.enemyFleet)||!m.enemyFleet.length)throw Error(`Missione incompleta: ${m.title}`);
  ids.clear();for(const unit of [...m.playerFleet,...m.enemyFleet,...(m.groundUnits||[])]){if(!unit.id||ids.has(unit.id))throw Error(`ID duplicato nella missione ${m.title}: ${unit.id}`);ids.add(unit.id);}
  if(!['eliminate_all','protect_ground','destroy_ground','assassinate_boss'].includes(m.objective.type))throw Error(`Obiettivo sconosciuto: ${m.objective.type}`);
  if(m.objective.type!=='eliminate_all'&&!ids.has(m.objective.targetId))throw Error(`Bersaglio inesistente: ${m.objective.targetId}`);
}
const start=source.indexOf('    const CAMPAIGN_MISSIONS = [');
const end=source.indexOf('\n    /**\n     * Generatore Procedurale',start);
if(start<0||end<0)throw Error('Impossibile individuare la campagna originale');
let html=source.slice(0,start)+'    const CAMPAIGN_MISSIONS = '+JSON.stringify(missions,null,2)+';\n'+source.slice(end);
function replaceRequired(before,after){if(!html.includes(before))throw Error(`Punto di integrazione non trovato: ${before.slice(0,80)}`);html=html.replace(before,after);}
const hitStart=html.indexOf('    function findTouchedHandleOrPlane(wx, wy) {');
const hitEnd=html.indexOf('    function checkRadarClick(sx, sy) {',hitStart);
if(hitStart<0||hitEnd<0)throw Error('Controlli di selezione non trovati');
html=html.slice(0,hitStart)+`    function findTouchedHandleOrPlane(wx, wy) {
      return PlanningControls.pickPlanningTarget(state.planes, wx, wy, state.camera.zoom);
    }

`+html.slice(hitEnd);
replaceRequired('      state.currentBiome = missionData.biome || \'ocean\';',"      state.abilityLimits = missionData.abilityLimits || null;\n      state.currentBiome = missionData.biome || 'ocean';");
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
replaceRequired("        ctx.font = '15px Inter, sans-serif';\n        ctx.textAlign = 'center';", "        ctx.font = `${15 / zoom}px Inter, sans-serif`;\n        ctx.textAlign = 'center';");
replaceRequired("        ctx.fillText(ab.icon, bx, by + 2);\n\n        ctx.font = '700 9px Inter, sans-serif';", "        ctx.fillText(ab.icon, bx, by + 2 / zoom);\n\n        ctx.font = `700 ${9 / zoom}px Inter, sans-serif`;");
replaceRequired('        ctx.fillText(isCooling ? `${cd}t` : ab.shortLabel, bx, by + 15);', '        ctx.fillText(isCooling ? `${cd}t` : ab.shortLabel, bx, by + 15 / zoom);');
replaceRequired("      if (state.pointer.mode === 'drag-handle' && state.phase === 'planning') {\n        const sel = getSelectedPlane();", "      if (state.pointer.mode === 'drag-handle' && state.phase === 'planning') {\n        if (dist(e.clientX, e.clientY, state.pointer.startX, state.pointer.startY) < 8 && !state.pointer.dragSnapshotTaken) return;\n        const sel = getSelectedPlane();");
replaceRequired("    window.addEventListener('resize', resizeCanvas);", "    window.addEventListener('resize', () => { resizeCanvas(); if (state.planes.length) centerCameraOnAction(); });");
replaceRequired('  <script>\n    // --- AUDIO PROCEDURALE ---',`  <script>\n${planning}\n  </script>\n  <script>\n    // --- AUDIO PROCEDURALE ---`);
const oldEndCondition='if (playersAlive.length === 0 || enemiesAlive.length === 0 || bossEliminated || enemyGroundDestroyed)';
if(!html.includes(oldEndCondition))throw Error('Condizione di vittoria originale non trovata');
html=html.replace(oldEndCondition,"if (playersAlive.length === 0 || (enemiesAlive.length === 0 && state.currentObjective.type !== 'destroy_ground') || bossEliminated || enemyGroundDestroyed)");
html=html.replace('Campagna 20 Livelli','Campagna').replace('le 20 missioni della campagna','le missioni della campagna').replace('tutte le 20 missioni della campagna europea (1940-1945)','tutte le missioni della campagna');
html=html.replace("<strong class=\"text-amber-300\">1. Ordine Libero & Menu Radiale sull'Aereo:</strong> Tocca un tuo aereo per selezionarlo, poi fai <strong>doppio tap / doppio clic</strong> (o tieni premuto) sull'aereo per aprire i <strong>pallini delle azioni speciali</strong> direttamente sul velivolo!",'<strong class="text-amber-300">1. Selezione e azioni speciali:</strong> Tocca un aereo per selezionarlo; trascina la freccia di arrivo per impostare la rotta e tocca i bonus accanto alla destinazione.');
html=html.replaceAll('Doppio clic sull’aereo per aprire le azioni speciali (con pro e contro tattici).','Seleziona un aereo e usa i bonus accanto alla freccia di arrivo.');
html=html.replaceAll('Doppio clic sull’aereo per scegliere le azioni speciali indipendenti.','Le azioni speciali disponibili sono accanto alla freccia di arrivo.');
html=html.replaceAll('Doppio clic per il menu bonus.','I bonus disponibili sono accanto alla freccia di arrivo.');
html=html.replaceAll('Doppio clic sull’aereo per scegliere il bonus indipendente.','I bonus disponibili sono accanto alla freccia di arrivo.');
html=html.replaceAll('Doppio clic sull’aereo per scegliere le azioni speciali.','Le azioni speciali disponibili sono accanto alla freccia di arrivo.');
html=html.replaceAll('doppio tap su un aereo per il menu bonus','seleziona un aereo e usa i bonus accanto alla destinazione');
html=html.replace('</style>',`@media (max-width: 600px) {
      header.safe-top { flex-wrap: wrap; }
      header.safe-top > div:first-child { width: 100%; justify-content: space-between; }
      header.safe-top > div:last-child { margin-left: auto; }
    }
    footer > div { width: max-content; margin-left: auto; margin-right: auto; }
    footer > div > div:first-of-type, footer > div > div:nth-of-type(2) > div { display: none !important; }
  </style>`);
html=html.replace('<button id="startPlayingBtn"',`<div class="mt-4 border-t border-amber-800/60 pt-3"><label for="musicControl" class="text-xs font-bold text-amber-200">Colonna sonora</label><select id="musicControl" class="ml-2 bg-stone-900 text-amber-100 rounded-lg p-2 text-xs"><option value="off">Disattivata</option><option value="0">Rotta all'alba</option><option value="1">Cieli lontani</option><option value="shuffle">Shuffle</option></select><label for="musicVolume" class="text-xs ml-2">Volume</label><input id="musicVolume" aria-label="Volume musica" type="range" min="0" max="100" value="35" class="w-20 align-middle"></div><button id="startPlayingBtn"`);
html=html.replace('</body>',`<script>\n${music}\n</script>\n</body>`);
await writeFile('gioco.html',html,'utf8');
await writeFile('index.html',html,'utf8');
console.log(`Creati gioco.html e index.html con ${missions.length} missioni.`);
