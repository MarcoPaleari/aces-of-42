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
