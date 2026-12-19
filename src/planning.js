/* Funzioni pure usate dai controlli della mappa e dai test. */
var PlanningControls = (() => {
  function pickPlanningTarget(planes, x, y, zoom, preferPlayer=false) {
    const scale = Math.max(zoom, 0.01);
    const alive = planes.filter(p => p.alive && !(p.autonomous&&p.team==='player'));
    const distance = (a, b) => Math.hypot(x - a, y - b) * scale;
    const nearest = candidates => candidates.sort((a,b) => a.distance - b.distance)[0] || null;
    const aircraft = alive.map(plane => ({type:plane.team === 'player' ? 'plane' : 'enemy',plane,distance:distance(plane.x,plane.y)}));
    // Un tocco vicino al centro dell'aereo non deve essere intercettato dalla rotta di un altro.
    const close=aircraft.filter(hit => hit.distance <= 24);
    const closeAircraft = (preferPlayer&&nearest(close.filter(hit=>hit.type==='plane')))||nearest(close);
    if (closeAircraft) return closeAircraft;
    const handles = alive.filter(p => p.team === 'player' && p.plan).map(plane => ({type:'handle',plane,distance:distance(plane.plan.endX,plane.plan.endY)}));
    return nearest([...aircraft,...handles].filter(hit => hit.distance <= 42));
  }
  function availablePlayerAbilities(planeClass, abilities, limits) {
    if (!limits || !Object.hasOwn(limits, planeClass)) return abilities;
    return abilities.filter(ability => limits[planeClass].includes(ability.id));
  }
  return {pickPlanningTarget, availablePlayerAbilities};
})();
