import {readFile, writeFile, readdir} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {loadContent} from './content-loader.js';
import {compileVisualImages} from './visual-assets.js';
import {compileGameData} from './compile-game-data.js';
import {validateWeapons} from './weapons-integration.js';
import {loadChapters} from './chapter-integration.js';
import {compileHangarData} from './hangar-integration.js';

const readText = async path => (await readFile(path,'utf8')).replace(/\r\n/g,'\n');
const {campaign,aircraft,structures}=loadContent();
const trials=JSON.parse(await readText('content/scenari-prova.json')).map(m=>({...m,isTestScenario:true}));
const missions=[...campaign,...trials];
const abilityCatalog=JSON.parse(await readText('content/abilities.json'));
const hangar=compileHangarData(JSON.parse(await readText('content/hangar.json')),aircraft,JSON.parse(await readText('content/aircraft-sets.json')));
const reinforcementRules=runInNewContext(await readText('src/reinforcements.js')+'\nReinforcements');
const {runtimeClasses}=compileGameData({aircraft,abilityCatalog,missions,reinforcementRules});
validateWeapons(runtimeClasses);
const chapters=await loadChapters(missions);
const sprites={...Object.fromEntries(await Promise.all(['base-aerea','contraerea'].map(async name=>[name,'data:image/png;base64,'+(await readFile(`content/grafica/${name}.png`)).toString('base64')]))),...compileVisualImages(structures,[...missions,{aircraftImages:Object.fromEntries(Object.entries(hangar.profiles).map(([id,p])=>[id,p.image]))}],aircraft)};
let fonts=await readText('src/fonts/fonts.css');
const notices=await Promise.all(['src/TAILWIND-LICENSE.txt','src/fonts/CINZEL-OFL.txt','src/fonts/INTER-OFL.txt'].map(readText));
fonts='/*!\n'+notices.join('\n')+'\n*/\n'+fonts;
for(const name of new Set([...fonts.matchAll(/@@FONT:([\w.-]+\.woff2)@@/g)].map(match=>match[1]))){
  const data=(await readFile(`src/fonts/${name}`)).toString('base64');
  fonts=fonts.replaceAll(`@@FONT:${name}@@`,`data:font/woff2;base64,${data}`);
}
if(fonts.includes('@@FONT:')) throw Error('Punto di inclusione font non valido');
const inclusions={MAIN:await readText('src/game.js.in'),CLASSES:JSON.stringify(runtimeClasses,null,2),MISSIONS:JSON.stringify(missions,null,2),SPRITES:JSON.stringify(sprites),CHAPTERS:JSON.stringify(chapters),CHAPTER_ART:(await readFile('content/capitolo1-illustrazione.png')).toString('base64'),TAILWIND:await readText('src/tailwind.css'),FONTS:fonts};
for(const file of await readdir('src')) if(file.endsWith('.js')) inclusions[`MODULE:${file}`]=await readText(`src/${file}`);
let html=await readText('src/game-template.html');
// Expand only declared inclusion points; every source must appear exactly once.
for(const [name,value] of Object.entries(inclusions)){
  const marker=`@@${name}@@`;
  if(html.split(marker).length!==2) throw Error(`Punto di inclusione assente o duplicato: ${name}`);
  html=html.replace(marker,()=>value);
}
if(html.split('@@HANGAR_DATA@@').length!==2)throw Error('Punto di inclusione Hangar assente o duplicato');
html=html.replace('@@HANGAR_DATA@@',()=>JSON.stringify(hangar));
if(/@@(?:MAIN|CLASSES|MISSIONS|SPRITES|CHAPTERS|CHAPTER_ART|TAILWIND|FONTS|MODULE:[^@]+)@@/.test(html)) throw Error('Punto di inclusione sconosciuto');
await writeFile('gioco.html',html,'utf8');
await writeFile('index.html',html,'utf8');
console.log(`Creati gioco.html e index.html con ${missions.length} missioni.`);
