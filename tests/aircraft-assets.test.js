import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {loadContent} from '../scripts/content-loader.js';
test('each model owns an independent image asset',()=>{
 const {aircraft}=loadContent();assert.equal(aircraft.mosquitopr.image.src,aircraft.mosquito.image.src);const paths=Object.values(aircraft).filter(p=>p.key!=='mosquitopr').map(p=>p.image?.src);
 assert.ok(paths.every(p=>p&&existsSync(p)));assert.equal(new Set(paths).size,paths.length);
});
test('the presentation and generated renderer do not define aircraft silhouettes',()=>{
 const source=readFileSync('src/presentation.js','utf8'),html=readFileSync('gioco.html','utf8');
 assert.doesNotMatch(source,/function drawChartAircraft/);
 const start=html.indexOf('function drawBiplane('),end=html.indexOf('function drawPlanningOverlays()',start),renderer=html.slice(start,end);
 assert.match(renderer,/drawConfiguredAircraft/);assert.doesNotMatch(renderer,/Livree storiche|drawChartAircraft/);
});
