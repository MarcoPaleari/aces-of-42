/* Eventi di ingresso: il turno indica l'inizio della fase di pianificazione. */
var Reinforcements = (() => {
  function takeDue(waves,turn){
    return {due:waves.filter(w=>w.turn<=turn),pending:waves.filter(w=>w.turn>turn)};
  }
  function hasEnemyWave(waves){return waves.some(w=>w.team==='enemy'&&w.fleet?.length!==0);}
  function preview(waves,turn){return waves.filter(w=>w.turn===turn+1);}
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
  return {takeDue,hasEnemyWave,preview,edge,entry,pointsInward};
})();
