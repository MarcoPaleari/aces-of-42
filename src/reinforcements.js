/* Eventi di ingresso: il turno indica l'inizio della fase di pianificazione. */
var Reinforcements = (() => {
  function takeDue(waves,turn){
    return {due:waves.filter(w=>w.turn<=turn),pending:waves.filter(w=>w.turn>turn)};
  }
  function hasEnemyWave(waves){return waves.some(w=>w.team==='enemy'&&w.fleet?.length!==0);}
  return {takeDue,hasEnemyWave};
})();
