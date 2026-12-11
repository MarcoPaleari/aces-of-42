import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync('src/chapter-intro.js','utf8');
function setup(){
 const nodes={};for(const id of ['chapterIntro','chapterFrontControl','chapterFrontSelect','frontSelect','chapterTitle','chapterPeriod','chapterStory','chapterContinue','chapterReplay','briefingModal','briefingStory','missionContext','missionIntro','missionIntroTitle','missionIntroStory','missionIntroContinue','lessonIntro','lessonTitle','lessonStory','lessonContinue','lessonDiagram','turnDiagram'])nodes[id]={hidden:true,textContent:'',classList:{add(){},remove(){}},appendChild(){},addEventListener(_,fn){this.click=fn}};
 const c={document:{getElementById:id=>nodes[id]},CHAPTERS:[{id:'one',firstMission:'m1',missions:['m1','m2'],title:'Cieli',period:'1940',story:'Testo'}]};vm.runInNewContext(source,c);c.ChapterIntro.connect();return {c,nodes};
}
test('first mission opens introduction before technical briefing',()=>{const {c,nodes}=setup();c.ChapterIntro.start({id:'m1'});assert.equal(nodes.chapterIntro.hidden,false);assert.equal(nodes.chapterTitle.textContent,'Cieli');nodes.chapterContinue.click();assert.equal(nodes.chapterIntro.hidden,true);assert.equal(nodes.briefingModal.hidden,false)});
test('starting the first mission always presents the act introduction',()=>{const {c,nodes}=setup();c.ChapterIntro.start({id:'m1'});nodes.chapterContinue.click();c.ChapterIntro.start({id:'m1'});assert.equal(nodes.chapterIntro.hidden,false)});
test('later missions have a replay link but do not interrupt briefing',()=>{const {c,nodes}=setup();nodes.chapterIntro.hidden=true;c.ChapterIntro.start({id:'m2'});assert.equal(nodes.chapterIntro.hidden,true);assert.equal(nodes.chapterReplay.hidden,false);nodes.chapterReplay.click();assert.equal(nodes.chapterIntro.hidden,false)});
test('unrelated missions have no chapter introduction or replay',()=>{const {c,nodes}=setup();nodes.chapterIntro.hidden=true;c.ChapterIntro.start({id:'test'});assert.equal(nodes.chapterIntro.hidden,true);assert.equal(nodes.chapterReplay.hidden,true)});
test('later mission opens its own narrative before the briefing',()=>{
 const {c,nodes}=setup();c.ChapterIntro.start({id:'m2',title:'Pattuglia',story:'Un ordine urgente.',lesson:'turn'});
 assert.equal(nodes.chapterIntro.hidden,false);assert.equal(nodes.chapterStory.textContent,'Un ordine urgente.');nodes.chapterContinue.click();assert.equal(nodes.briefingModal.hidden,false);
});
test('first chapter narrative continues straight to the operational sheet',()=>{
 const {c,nodes}=setup();c.ChapterIntro.start({id:'m1',title:'Canale',story:'Intercettazione.',lesson:'turn'});
 assert.equal(nodes.chapterIntro.hidden,false);nodes.chapterContinue.click();assert.equal(nodes.missionIntro.hidden,true);assert.equal(nodes.lessonIntro.hidden,true);assert.equal(nodes.briefingModal.hidden,false);
});
test('multiple configured lessons do not interrupt the briefing',()=>{
 const {c,nodes}=setup();c.ChapterIntro.start({id:'m2',title:'Costa',story:'Attacco.',lessons:[{title:'Torretta',body:'Attenzione.'},{title:'Bombe',body:'Sotto il velivolo.'}]});
 assert.equal(nodes.lessonIntro.hidden,true);assert.equal(nodes.chapterIntro.hidden,false);nodes.chapterContinue.click();assert.equal(nodes.briefingModal.hidden,false);
});

test('act introduction offers front choice and shows the selected perspective',()=>{
 const {c,nodes}=setup();c.CHAPTERS[0].axisStory='Prospettiva Asse';
 c.ChapterIntro.start({id:'m1',front:'axis',axisBriefing:{label:'Attacca'}});
 assert.equal(nodes.chapterFrontControl.hidden,false);assert.equal(nodes.chapterFrontSelect.value,'axis');assert.equal(nodes.chapterStory.textContent,'Prospettiva Asse');
});
