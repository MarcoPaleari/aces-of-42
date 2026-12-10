import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const code=readFileSync('src/campaign-music.js','utf8');
function setup(saved={}){
  const handlers={}, changes={}, volumeHandlers={};
  const control={value:'off',addEventListener:(event,fn)=>changes[event]=fn};
  const volume={value:'35',addEventListener:(event,fn)=>volumeHandlers[event]=fn};
  const doc={getElementById:id=>id==='musicControl'?control:volume,addEventListener:(event,fn)=>handlers[event]=fn};
  const store={getItem:k=>saved[k]??null,setItem:(k,v)=>saved[k]=v};
  let audio;
  class AudioMock {constructor(){audio=this;this.listeners={};this.plays=0;this.pauses=0;}addEventListener(k,f){this.listeners[k]=f;}play(){this.plays++;return Promise.resolve();}pause(){this.pauses++;}}
  vm.runInNewContext(code,{document:doc,localStorage:store,Audio:AudioMock,Math});
  return {control,volume,handlers,changes,audio,saved};
}
test('starts a local MP3 after first interaction, not before',()=>{
  const x=setup(); assert.equal(x.audio.plays,0); assert.equal(x.control.value,'shuffle');
  x.handlers.pointerdown({target:{closest:()=>false}});assert.equal(x.audio.plays,1);assert.match(x.audio.src,/assets\/music\/.*\.mp3$/);
});
test('remembers the mute preference and does not play when off',()=>{
  const x=setup({'aces.music':'off'});x.handlers.pointerdown({target:{closest:()=>false}});
  assert.equal(x.audio.plays,0);assert.equal(x.audio.pauses,1);
});
