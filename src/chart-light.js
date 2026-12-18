// Luce sulla carta, da disegnare dopo il terreno e prima delle pedine.
var ChartLight = (() => {
  function draw(ctx, width, height, layout, units, progress) {
    if (!ctx || !layout || layout.type !== 'coast_left' || (!layout.east && !layout.dawnTurns) || width <= 0 || height <= 0) return;
    const t = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
    const dawn = t * t * (3 - 2 * t);
    const night = 1 - dawn;

    ctx.save();
    ctx.fillStyle = `rgba(10, 29, 61, ${0.62 * night + 0.06})`;
    ctx.fillRect(0, 0, width, height);

    // Il chiarore entra dal margine orientale senza cancellare i segni della carta.
    const sky = ctx.createLinearGradient(0, 0, width, 0);
    sky.addColorStop(0, `rgba(237, 191, 111, ${0.025 * dawn})`);
    sky.addColorStop(0.55, `rgba(239, 191, 111, ${0.08 * dawn})`);
    sky.addColorStop(1, `rgba(250, 205, 127, ${0.30 * dawn})`);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    // I riflessi si estendono verso l'acqua, a sinistra della costa orientale.
    if (night > 0) for (const unit of units || []) {
      if (unit.visualType !== 'chart_port' || unit.alive === false ||
          (Number.isFinite(unit.hp) && unit.hp <= 0) ||
          !Number.isFinite(unit.x) || !Number.isFinite(unit.y)) continue;
      const x = unit.x, y = unit.y;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, 80);
      glow.addColorStop(0, `rgba(255, 215, 136, ${0.40 * night})`);
      glow.addColorStop(1, 'rgba(255, 190, 96, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 80, y - 80, 160, 160);
      ctx.fillStyle = `rgba(255, 222, 157, ${0.85 * night})`;
      for (const [dx, dy, radius] of [[0, 0, 3], [12, -13, 2], [14, 15, 2]]) {
        ctx.beginPath(); ctx.arc(x + dx, y + dy, radius, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = `rgba(255, 211, 135, ${0.36 * night})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 7; i++) {
        const rx = x - 24 - i * 18, ry = y + (i % 2 ? 8 : -8);
        ctx.moveTo(rx - 5 - i, ry); ctx.lineTo(rx + 5 + i, ry);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  return { draw };
})();
