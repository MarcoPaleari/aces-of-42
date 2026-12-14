import {readFile} from 'node:fs/promises';

export async function loadChapters(missions){
  const chapters=JSON.parse(await readFile('content/capitoli.json','utf8'));
  const known=new Set(missions.map(m=>m.id)),assigned=new Set();
  for(const chapter of chapters){
    if(!chapter.id||!chapter.title||!chapter.period||!chapter.story||!Array.isArray(chapter.missions)||!chapter.missions.includes(chapter.firstMission))throw Error('Capitolo non valido');
    for(const id of chapter.missions){if(!known.has(id)||assigned.has(id))throw Error(`Missione capitolo non valida: ${id}`);assigned.add(id);}
  }
  return chapters;
}
