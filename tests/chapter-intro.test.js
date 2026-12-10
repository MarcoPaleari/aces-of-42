import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync('src/chapter-intro.js','utf8');
function setup(){
 const nodes={};for(const id of ['chapterIntro','chapterTitle','chapterPeriod','chapterStory','chapterContinue','chapterReplay','briefingModal','briefingStory'])nodes[id]={hidden:false,textContent:'',classList:{add(){},remove(){}},addEventListener(_,fn){this.click=fn}};
 const c={document:{getElementById:id=>nodes[id]},CHAPTERS:[{id:'one',firstMission:'m1',missions:['m1','m2'],title:'Cieli',period:'1940',story:'Testo'}]};vm.runInNewContext(source,c);c.ChapterIntro.connect();return {c,nodes};
}
test('first mission opens introduction before technical briefing',()=>{const {c,nodes}=setup();c.ChapterIntro.start({id:'m1'});assert.equal(nodes.chapterIntro.hidden,false);assert.equal(nodes.chapterTitle.textContent,'Cieli');nodes.chapterContinue.click();assert.equal(nodes.chapterIntro.hidden,true);assert.equal(nodes.briefingModal.hidden,false)});
test('later missions have a replay link but do not interrupt briefing',()=>{const {c,nodes}=setup();nodes.chapterIntro.hidden=true;c.ChapterIntro.start({id:'m2'});assert.equal(nodes.chapterIntro.hidden,true);assert.equal(nodes.chapterReplay.hidden,false);nodes.chapterReplay.click();assert.equal(nodes.chapterIntro.hidden,false)});
test('unrelated missions have no chapter introduction or replay',()=>{const {c,nodes}=setup();nodes.chapterIntro.hidden=true;c.ChapterIntro.start({id:'test'});assert.equal(nodes.chapterIntro.hidden,true);assert.equal(nodes.chapterReplay.hidden,true)});
