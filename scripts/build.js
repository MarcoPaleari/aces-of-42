import {readFile,writeFile} from 'node:fs/promises';

const source=await readFile("aces_of_42_cieli_d_europa (2).html",'utf8');
const missions=JSON.parse(await readFile('content/aurora.json','utf8'));
const music=await readFile('src/campaign-music.js','utf8');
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
const oldEndCondition='if (playersAlive.length === 0 || enemiesAlive.length === 0 || bossEliminated || enemyGroundDestroyed)';
if(!html.includes(oldEndCondition))throw Error('Condizione di vittoria originale non trovata');
html=html.replace(oldEndCondition,"if (playersAlive.length === 0 || (enemiesAlive.length === 0 && state.currentObjective.type !== 'destroy_ground') || bossEliminated || enemyGroundDestroyed)");
html=html.replace('Campagna 20 Livelli','Campagna').replace('le 20 missioni della campagna','le missioni della campagna').replace('tutte le 20 missioni della campagna europea (1940-1945)','tutte le missioni della campagna');
html=html.replace('</style>',`@media (max-width: 600px) {
      header.safe-top { flex-wrap: wrap; }
      header.safe-top > div:first-child { width: 100%; justify-content: space-between; }
      header.safe-top > div:last-child { margin-left: auto; }
    }
  </style>`);
html=html.replace('<button id="startPlayingBtn"',`<div class="mt-4 border-t border-amber-800/60 pt-3"><label for="musicControl" class="text-xs font-bold text-amber-200">Colonna sonora</label><select id="musicControl" class="ml-2 bg-stone-900 text-amber-100 rounded-lg p-2 text-xs"><option value="off">Disattivata</option><option value="0">Rotta all'alba</option><option value="1">Cieli lontani</option><option value="shuffle">Shuffle</option></select><label for="musicVolume" class="text-xs ml-2">Volume</label><input id="musicVolume" aria-label="Volume musica" type="range" min="0" max="100" value="35" class="w-20 align-middle"></div><button id="startPlayingBtn"`);
html=html.replace('</body>',`<script>\n${music}\n</script>\n</body>`);
await writeFile('gioco.html',html,'utf8');
await writeFile('index.html',html,'utf8');
console.log(`Creati gioco.html e index.html con ${missions.length} missioni.`);
