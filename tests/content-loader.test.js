import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loadContent} from '../scripts/content-loader.js';
test('loads individual missions, aircraft and reusable structures',()=>{
 const {campaign,aircraft,structures}=loadContent();
 assert.equal(campaign.length,5);assert.ok(aircraft.fighter&&aircraft.bomber);
 const blitz=campaign.find(m=>m.id==='capitolo1-blitz');
 assert.ok(blitz.terrainLayout.nightMap.river.length);
 const flak=blitz.groundUnits.filter(g=>g.unitType==='flak');
 assert.ok(flak.length>=3);assert.ok(flak.every(g=>g.visualType==='chart_flak'&&g.range>0));
 assert.ok(structures.flak);
});
