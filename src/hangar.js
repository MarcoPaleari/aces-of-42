/* Hangar separato dalla campagna. I dati sono incorporati durante la build. */
var Hangar=(()=>{
 const data=@@HANGAR_DATA@@;
 const key='aces-of-42-hangar-v1';
 let memory={allied:1,axis:1};
 function read(){
  try{
   if(typeof localStorage!=='undefined'){
    const saved=JSON.parse(localStorage.getItem(key)||'null');
    if(saved)for(const front of Object.keys(data.fronts)){
     const n=saved[front];if(Number.isInteger(n)&&n>=1&&n<=3)memory[front]=Math.max(memory[front],n);
    }
   }
  }catch{}
  return memory;
 }
 function unlocked(front){return data.fronts[front]?read()[front]:0;}
 function recordWin(front,stage){
  if(!data.fronts[front]||!Number.isInteger(stage)||stage<1||stage>unlocked(front))return unlocked(front);
  memory[front]=Math.max(memory[front],Math.min(3,stage+1));
  try{if(typeof localStorage!=='undefined')localStorage.setItem(key,JSON.stringify(memory));}catch{}
  return memory[front];
 }
 function available(front,stage,free=false){
  const f=data.fronts[front];
  if(!f||!Number.isInteger(stage)||stage<1||stage>f.stages.length)return [];
  return f.models.slice(0,free?f.models.length:stage);
 }
 function valid(front,stage,slots,free=false){
  const models=available(front,stage,free);
  if(!models.length||(!free&&stage>unlocked(front))||!Array.isArray(slots)||slots.length!==3)return false;
  const chosen=slots.filter(x=>x!==null&&x!==''&&x!==undefined);
  return chosen.length>0&&chosen.every(x=>models.includes(x)&&chosen.filter(y=>y===x).length<=2);
 }
 function mission(front,stage,slots,free=false){
  if(!valid(front,stage,slots,free))throw Error('Formazione Hangar non valida');
  const st=data.fronts[front].stages[stage-1],cx=1600,cy=1100;
  function plane(id,model,point,angle){
   const [x,y]=point;
   return {id,name:data.profiles[model].label+' '+id.slice(1),planeClass:model,dx:x-cx,dy:y-cy,angle};
  }
  const playerFleet=slots.flatMap((model,i)=>model?[plane('p'+(i+1),model,st.layout.allied[i],0)]:[]);
  const enemyFleet=st.opponents.map((model,i)=>plane('e'+(i+1),model,st.layout.opponent[i],Math.PI));
  const images=Object.fromEntries(Object.entries(data.profiles).map(([id,p])=>[id,p.image]));
  return {id:'hangar-'+front+'-'+stage,title:'Hangar · '+st.title,front,isHangar:true,hangarStage:stage,hangarFree:!!free,
   sectorTag:'HANGAR · PROVA '+stage,story:st.brief,history:'',visualTheme:'painted',biome:'ocean',
   mapSize:{width:3200,height:2200},aircraftImages:images,playerFleet,enemyFleet,groundUnits:[],
   terrainLayout:null,islands:[],windStreams:[],reinforcements:[],
   objective:{type:'eliminate_all',label:'Resta in volo dopo aver eliminato la formazione avversaria.'},
   tacticalTip:'Pianifica la rotta di ogni velivolo e osserva il consumo di energia.',
   stars:[],abilityLimits:Object.fromEntries(Object.keys(data.profiles).map(id=>[id,[]])),enemyAbilityLimits:Object.fromEntries(Object.keys(data.profiles).map(id=>[id,[]])),radio:[],aircraftStyle:'chart',gridRotation:15};
 }
 return {data,unlocked,recordWin,available,valid,mission};
})();
