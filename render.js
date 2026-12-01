// Canvas-Darstellung der Welt und des Diagramms.
var Render = {
  world: function (ctx, sim, selected) {
    var cfg = sim.cfg, w = sim.world;
    ctx.fillStyle = w.bg;
    ctx.fillRect(0, 0, cfg.width, cfg.height);
    // Winter-Schleier in der Tundra
    if (sim.isWinter()) { ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(0, 0, cfg.width, cfg.height); }
    // Oasen
    sim.oases.forEach(function (o) {
      ctx.fillStyle = 'rgba(70,120,90,0.35)';
      ctx.beginPath(); ctx.arc(o.x, o.y, w.oasisRadius, 0, Math.PI * 2); ctx.fill();
    });
    // Pflanzen
    ctx.fillStyle = w.plantColor;
    for (var i = 0; i < sim.plants.length; i++) {
      var p = sim.plants[i];
      ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
    }
    // Kreaturen
    for (var j = 0; j < sim.creatures.length; j++) {
      var c = sim.creatures[j], g = c.genes;
      ctx.globalAlpha = 1 - g.camo * 0.7;
      ctx.fillStyle = 'hsl(' + g.color.toFixed(0) + ',70%,55%)';
      ctx.beginPath(); ctx.arc(c.x, c.y, c.radius, 0, Math.PI * 2); ctx.fill();
      if (g.diet > 0.5) { ctx.strokeStyle = '#ff2b2b'; ctx.lineWidth = 2; ctx.stroke(); }
    }
    ctx.globalAlpha = 1;
    if (selected && !selected.dead) {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(selected.x, selected.y, selected.radius + 5, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(selected.x, selected.y, sim.vision(selected), 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
  },

  chart: function (ctx, w, h, history, maxPop) {
    ctx.clearRect(0, 0, w, h);
    if (history.length < 2) return;
    var max = 10;
    history.forEach(function (p) { max = Math.max(max, p.herb, p.carn); });
    var pad = 20;
    ctx.fillStyle = '#8b939c'; ctx.font = '11px sans-serif';
    ctx.fillText(max, 2, 12); ctx.fillText('0', 2, h - 4);
    ctx.fillText('Runde ' + history[0].tick + ' – ' + history[history.length - 1].tick, w - 140, h - 4);
    ctx.fillStyle = '#7ed957'; ctx.fillRect(w - 230, 4, 10, 10); ctx.fillText('Pflanzenfresser', w - 216, 13);
    ctx.fillStyle = '#ff5555'; ctx.fillRect(w - 120, 4, 10, 10); ctx.fillText('Fleischfresser', w - 106, 13);
    function line(key, color) {
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath();
      history.forEach(function (p, i) {
        var x = pad + (w - pad - 4) * i / (history.length - 1);
        var y = h - 14 - (h - 30) * p[key] / max;
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      });
      ctx.stroke();
    }
    line('herb', '#7ed957'); line('carn', '#ff5555');
  }
};
