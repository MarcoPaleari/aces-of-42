import {readFile} from 'node:fs/promises';

export async function integrateChapters(html,missions){
  const chapters=JSON.parse(await readFile('content/capitoli.json','utf8'));
  const known=new Set(missions.map(m=>m.id)),assigned=new Set();
  for(const chapter of chapters){
    if(!chapter.id||!chapter.title||!chapter.period||!chapter.story||!Array.isArray(chapter.missions)||!chapter.missions.includes(chapter.firstMission))throw Error('Capitolo non valido');
    for(const id of chapter.missions){if(!known.has(id)||assigned.has(id))throw Error(`Missione capitolo non valida: ${id}`);assigned.add(id);}
  }
  const replace=(before,after)=>{if(!html.includes(before))throw Error(`Integrazione capitoli: ${before.slice(0,60)}`);html=html.replace(before,after);};
  replace('  <!-- Modale Briefing Pre-Missione -->',`  <section id="chapterIntro" hidden role="dialog" aria-modal="true" aria-labelledby="chapterTitle">
    <div class="chapter-card"><label id="chapterFrontControl" hidden>Fronte <select id="chapterFrontSelect" aria-label="Scegli il fronte"><option value="allied">Alleati</option><option value="axis">Asse</option></select></label><p id="chapterPeriod" class="chapter-period"></p><h1 id="chapterTitle"></h1><div class="chapter-rule" aria-hidden="true">◆</div><p id="chapterStory" class="chapter-story"></p><button id="chapterContinue" class="brass-btn">CONTINUA →</button></div>
  </section>
  <!-- Modale Briefing Pre-Missione -->`);
  replace('      <button id="launchMissionBtn"', '      <button id="chapterReplay" type="button" hidden>Rivedi introduzione dell’Atto</button>\n      <button id="launchMissionBtn"');
  replace('      TutorialCoach.startMission(missionData);\n      showMissionBriefing(missionData);', '      TutorialCoach.startMission(missionData);\n      showMissionBriefing(missionData);\n      ChapterIntro.start(missionData);');
  const code=await readFile('src/chapter-intro.js','utf8');
  replace('</body>',`<script>var CHAPTERS=${JSON.stringify(chapters)};\n${code}\nChapterIntro.connect();</script>\n</body>`);
  replace('</style>',`#chapterIntro[hidden],#chapterReplay[hidden],#chapterFrontControl[hidden]{display:none!important}
    #chapterIntro{position:fixed;inset:0;z-index:60;display:grid;place-items:center;overflow:auto;touch-action:pan-y;padding:max(24px,env(safe-area-inset-top)) 24px max(24px,env(safe-area-inset-bottom));background:rgba(24,30,26,.74)}
    .chapter-card{width:min(100%,520px);padding:16px 0;text-align:center;color:#fff4d8;text-shadow:0 2px 4px #17201c,0 0 12px #17201c;font-family:Georgia,serif}
    #chapterFrontControl{display:block;color:#f2d89e;font:700 13px system-ui,sans-serif;margin-bottom:16px}#chapterFrontSelect{background:#26372e;border:1px solid #c5aa6f;border-radius:8px;color:#f5e8ca;padding:8px;margin-left:8px}.chapter-card h1{font-size:clamp(32px,8vw,52px);line-height:1.04;font-weight:bold;color:#fff0c8;margin:16px 0}
    .chapter-period{font:700 11px/1.5 system-ui,sans-serif;letter-spacing:.13em;color:#f8e5b3}.chapter-rule{color:#f3dcaa;border-bottom:1px solid #eed9ad;line-height:0;margin:24px 0 26px}
    .chapter-story{font-size:clamp(16px,4.4vw,19px);line-height:1.55}.chapter-card button{margin-top:24px;padding:14px 18px;font:700 12px system-ui,sans-serif;letter-spacing:.06em;min-height:48px}
    #chapterReplay{display:block;color:#d9c99f;text-decoration:underline;font-size:12px;padding:10px 0;min-height:44px}.chapter-context{font-size:12px;color:#d9c99f;margin-bottom:12px}.chapter-context summary{cursor:pointer;min-height:32px}#chapterOneArt{display:none!important}#briefingModal>div{touch-action:pan-y}
  </style>`);
  return html;
}
