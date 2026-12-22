/* Valida i dati dell'Hangar senza modificare il catalogo della campagna. */
export function compileHangarData(raw,aircraft,sets){
 const required=['allied','axis'],profiles=raw?.profiles,fronts=raw?.fronts;
 if(!profiles||!fronts||!required.every(f=>fronts[f]))throw Error('Hangar incompleto');
 const images=sets.painted||{},actions=new Set();
 const positive=n=>Number.isFinite(n)&&n>0;
 for(const [id,p] of Object.entries(profiles)){
  const e=p.hangarEnergy,a=p.action;
  if(!aircraft[id]||!images[id]||!['label','role','advantage','limitation'].every(k=>typeof p[k]==='string'&&p[k].length)||
    !a?.id||actions.has(a.id)||!a.label||!a.description||!positive(a.cost)||
    !e||!['initial','max','recover','turnCost','acceleration','inertia'].every(k=>positive(e[k]))||e.initial>e.max||a.cost>e.max)
   throw Error('Profilo Hangar non valido: '+id);
  actions.add(a.id);
 }
 for(const name of required){
  const f=fronts[name];
  if(!Array.isArray(f.models)||f.models.length!==3||new Set(f.models).size!==3||f.models.some(id=>!profiles[id])||
     !Array.isArray(f.stages)||f.stages.length!==3)throw Error('Fronte Hangar non valido: '+name);
  f.stages.forEach((s,i)=>{
   const available=f.models.slice(0,i+1),validPoint=p=>Array.isArray(p)&&p.length===2&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&p[0]>=40&&p[0]<=3160&&p[1]>=40&&p[1]<=2160;
   if(s.id!==i+1||!s.title||!s.brief||!Array.isArray(s.preset)||s.preset.length!==3||
     !s.preset.some(Boolean)||s.preset.some(id=>id!==null&&(!available.includes(id)||s.preset.filter(x=>x===id).length>2))||
     !Array.isArray(s.opponents)||!s.opponents.length||s.opponents.length>3||s.opponents.some(id=>!profiles[id])||
     !Array.isArray(s.layout?.allied)||s.layout.allied.length!==3||s.layout.allied.some(p=>!validPoint(p))||
     !Array.isArray(s.layout?.opponent)||s.layout.opponent.length!==3||s.layout.opponent.some(p=>!validPoint(p)))
    throw Error('Tappa Hangar non valida: '+name+' '+(i+1));
  });
 }
 return {...raw,profiles:Object.fromEntries(Object.entries(profiles).map(([id,p])=>[id,{...p,image:images[id]}]))};
}
