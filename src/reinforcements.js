/* Eventi di ingresso: il turno indica l'inizio della fase di pianificazione. */
var Reinforcements = (() => {
  const optional=(w,s)=>!!(w.entryCondition&&s?.currentMissionData?.front==='allied'&&w.team==='enemy');
  function eligible(w,waves,turn,s){
    if(!optional(w,s))return w.turn<=turn;
    if(turn<2||s.victoryLocked||!s.planes.some(p=>p.alive&&p.team==='player'))return false;
    if(!(s.lastAirEngagementTurn>0)&&!s.planes.some(p=>p.team==='enemy'&&!p.alive&&!p.escaped))return false;
    if(s.currentObjective?.limitTurn&&turn>s.currentObjective.limitTurn-2)return false;
    const enemies=s.planes.filter(p=>p.alive&&p.team==='enemy');
    if(enemies.length>w.entryCondition.maxOtherEnemies)return false;
    if(enemies.some(p=>Math.hypot(p.x-w.x,p.y-w.y)<350))return false;
    return !waves.some(other=>other!==w&&!optional(other,s)&&other.turn<=turn+1);
  }
  function takeDue(waves,turn,s){
    const due=waves.filter(w=>eligible(w,waves,turn,s));
    return {due,pending:waves.filter(w=>!due.includes(w))};
  }
  function hasEnemyWave(waves){return waves.some(w=>w.team==='enemy'&&w.fleet?.length!==0);}
  function preview(waves,turn,s){return waves.filter(w=>!optional(w,s)&&w.turn===turn+1);}
  function edge(w,width,height){
    if(w.edge)return w.edge;
    return [['west',w.x],['east',width-w.x],['north',w.y],['south',height-w.y]].sort((a,b)=>a[1]-b[1])[0][0];
  }
  function entry(w,plane,width,height){
    const side=edge(w,width,height),margin=40,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
    if(side==='west'||side==='east')return {x:side==='west'?margin:width-margin,y:clamp(w.y+(plane.dy||0),margin,height-margin)};
    return {x:clamp(w.x+(plane.dx||0),margin,width-margin),y:side==='north'?margin:height-margin};
  }
  function pointsInward(side,angle){
    return ({west:Math.cos(angle),east:-Math.cos(angle),north:Math.sin(angle),south:-Math.sin(angle)})[side]>1e-6;
  }
  return {takeDue,hasEnemyWave,preview,edge,entry,pointsInward,optional};
})();
