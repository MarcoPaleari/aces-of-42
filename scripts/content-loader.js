import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';

const read=path=>JSON.parse(readFileSync(path,'utf8'));
function namedFiles(directory){
  const result={};
  for(const file of readdirSync(directory).filter(name=>name.endsWith('.json')).sort()){
    const key=file.slice(0,-5);result[key]=read(join(directory,file));
  }
  return result;
}
export function loadContent(){
  const structures=namedFiles('content/structures');
  const aircraft=namedFiles('content/aircraft');
  const sets=read('content/aircraft-sets.json');
  const order=read('content/missions/index.json');
  if(!Array.isArray(order)||new Set(order).size!==order.length||order.some(name=>typeof name!=='string'||!/^[a-z0-9-]+$/.test(name)))throw Error('Indice missioni non valido');
  const campaign=order.map(name=>{
    const mission=read(`content/missions/${name}.json`);
    if(mission.aircraftSet!==undefined){
      if(!Object.hasOwn(sets,mission.aircraftSet))throw Error('Set di miniature sconosciuto in '+name);
      mission.aircraftImages={...sets[mission.aircraftSet],...mission.aircraftImages};
    }
    mission.groundUnits=(mission.groundUnits||[]).map(unit=>{
      const template=structures[unit.structure];
      if(!template)throw Error(`Struttura sconosciuta: ${unit.structure} nella missione ${name}`);
      return {...template,...unit};
    });
    return mission;
  });
  return {campaign,aircraft,structures};
}
