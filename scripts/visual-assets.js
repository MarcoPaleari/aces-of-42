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
    if(plane.images!==undefined){
      if(!plane.images||typeof plane.images!=='object'||Array.isArray(plane.images)||Object.keys(plane.images).some(k=>!['player','enemy'].includes(k)))throw Error(`Immagini aereo non valide: ${name}`);
      for(const image of Object.values(plane.images)){if(!image||typeof image!=='object')throw Error(`Immagine aereo non valida: ${name}`);extra.push({image});}
    }
  }
  for(const mission of missions){
    if(mission.mapImage!=null){
      const image=mission.mapImage;
      if(typeof image!=='object'||Array.isArray(image)||(image.showGrid!==undefined&&typeof image.showGrid!=='boolean'))throw Error(`Immagine mappa non valida: ${mission.title}`);
      extra.push({image:{src:image.src,width:1,height:1}});
    }
  }
  return compileStructureImages(structures,[...missions,{groundUnits:extra}]);
}
