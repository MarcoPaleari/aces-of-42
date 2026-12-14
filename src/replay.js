/* Fotogrammi visivi dell'ultimo turno: nessuna risorsa o stato di pianificazione. */
const TurnReplay = (() => {
  const keys = ['planes','groundUnits','gasClouds','missiles','tracers','particles','floatingTexts','clouds','screenShake','propellerPhase'];
  function capture(state) {
    const frame = {};
    for (const key of keys) {
      let value = state[key];
      if (key === 'planes') value = value.map(({plan, abilityCooldowns, ...visual}) => visual);
      frame[key] = value === undefined ? undefined : JSON.parse(JSON.stringify(value));
    }
    return frame;
  }
  function render(state, frame, draw) {
    const original = {};
    for (const key of keys) { original[key] = state[key]; state[key] = frame[key]; }
    original.phase = state.phase; state.phase = 'simulating';
    try { draw(); } finally { for (const key of keys) state[key] = original[key]; state.phase = original.phase; }
  }
  return {capture, render};
})();
