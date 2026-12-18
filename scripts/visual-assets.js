import {readFileSync} from 'node:fs';
import {resolve,relative,isAbsolute,extname} from 'node:path';

const formats={'.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml'};
export function compileStructureImages(structures,missions){
  const configs=[...Object.values(structures),...missions.flatMap(m=>m.groundUnits||[])];
  const images={};
  for(const item of configs){
    const image=item.image;if(image==null)continue;
    if(typeof image!=='object'||Array.isArray(image)||typeof image.src!=='string'||!Number.isFinite(image.width)||image.width<=0||!Number.isFinite(image.height)||image.height<=0||(image.rotation!==undefined&&!Number.isFinite(image.rotation)))throw Error('Immagine struttura non valida');
    const root=resolve('content'),path=resolve(image.src),rel=relative(root,path),type=formats[extname(path).toLowerCase()];
    if(!rel||rel.startsWith('..')||isAbsolute(rel)||!type)throw Error(`Percorso immagine struttura non valido: ${image.src}`);
    const data=readFileSync(path);if(!data.length)throw Error(`Immagine struttura vuota: ${image.src}`);
    images['structure:'+image.src]=`data:${type};base64,${data.toString('base64')}`;
  }
  return images;
}

// Tutti gli elementi condividono validazione e incorporamento offline.
export function compileVisualImages(structures,missions,aircraft){
  const extra=[];
  for(const [name,plane] of Object.entries(aircraft)) {
    if(plane.image!==undefined){if(!plane.image||typeof plane.image!=='object'||Array.isArray(plane.image))throw Error(`Immagine aereo non valida: ${name}`);extra.push({image:plane.image});}
  }
  for(const mission of missions){
    const units=[...mission.playerFleet||[],...mission.enemyFleet||[],...(mission.reinforcements||[]).flatMap(w=>w.fleet)];
    for(const pilot of units){
      if(pilot.livery!=null)extra.push({image:pilot.livery});
      const ace=pilot.enemyAce;
      if(ace===undefined)continue;
      if(!ace?.name||!Object.hasOwn(aircraft,ace.planeClass)||!ace.livery)throw Error('Asso non valido in '+mission.title);
      extra.push({image:ace.livery});
    }
    if(mission.aircraftImages!==undefined){
      const images=mission.aircraftImages;
      if(!images||typeof images!=='object'||Array.isArray(images))throw Error(`Immagini aerei missione non valide: ${mission.title}`);
      for(const [name,image] of Object.entries(images)){
        if(!Object.hasOwn(aircraft,name))throw Error(`Modello aereo sconosciuto: ${name}`);
        if(!image||typeof image!=='object'||Array.isArray(image))throw Error(`Immagine aereo non valida: ${name}`);
        extra.push({image});
      }
    }
    if(mission.mapImage!=null){
      const image=mission.mapImage;
      if(typeof image!=='object'||Array.isArray(image)||(image.showGrid!==undefined&&typeof image.showGrid!=='boolean'))throw Error(`Immagine mappa non valida: ${mission.title}`);
      if(image.bounds!==undefined){
        const b=image.bounds;
        if(!b||typeof b!=='object'||Array.isArray(b)||!Number.isFinite(b.x)||!Number.isFinite(b.y)||!Number.isFinite(b.width)||b.width<=0||!Number.isFinite(b.height)||b.height<=0)throw Error(`Limiti immagine mappa non validi: ${mission.title}`);
      }
      extra.push({image:{src:image.src,width:1,height:1}});
    }
  }
  return compileStructureImages(structures,[...missions,{groundUnits:extra}]);
}
