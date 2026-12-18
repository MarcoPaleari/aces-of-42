import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const src=readFileSync('src/game.js.in','utf8');
const classSrc=src.slice(src.indexOf('    class SteampunkAudio'),src.indexOf('    const audio = new SteampunkAudio();'));
let buffers=[];
class AudioContext{constructor(){this.sampleRate=8000;this.currentTime=0;this.state='running';this.destination={};}createBuffer(_c,n){const data=new Float32Array(n);buffers.push(data);return {getChannelData:()=>data};}createBufferSource(){return {connect(){},start(){}};}}
const AudioClass=vm.runInNewContext(classSrc+'\nSteampunkAudio',{window:{AudioContext},Math});
test('il passaggio jet è un suono autonomo e rispetta la disattivazione audio',()=>{
 buffers=[];const a=new AudioClass();a.playJet(.2);a.playFlyby(.2);assert.equal(buffers.length,2);assert.notDeepEqual([...buffers[0]],[...buffers[1]]);a.enabled=false;a.playJet(.2);assert.equal(buffers.length,2);
});
