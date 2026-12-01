// Bedienelemente: Startbildschirm, Spielsteuerung, Seitenleiste.
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var GENES = ['size', 'speed', 'strength', 'camo', 'hunt', 'diet', 'color'];
  var WORLD_DESC = {
    grassland: 'viele Pflanzen, ausgewogen',
    jungle: 'sehr viel Futter, kurze Sicht',
    desert: 'wenig Futter, nur Oasen',
    tundra: 'Jahreszeiten, harte Winter'
  };

  var setup = {
    world: CONFIG.defaultSetup.world,
    mutationRate: CONFIG.defaultSetup.mutationRate,
    species: CONFIG.defaultSetup.species.map(function (s) {
      return { name: s.template, count: s.count, genes: Object.assign({}, CONFIG.templates[s.template]) };
    })
  };

  var sim = null, running = false, paused = false, speed = 1, selected = null;
  var worldCanvas = $('world'), wctx = worldCanvas.getContext('2d');
  var chartCanvas = $('chart'), cctx = chartCanvas.getContext('2d');

  // ---------- Startbildschirm ----------
  function renderWorlds() {
    var box = $('worlds'); box.innerHTML = '';
    Object.keys(CONFIG.worlds).forEach(function (k) {
      var w = CONFIG.worlds[k], b = document.createElement('button');
      b.innerHTML = w.name + '<small>' + WORLD_DESC[k] + '</small>';
      b.style.background = w.bg;
      if (k === setup.world) b.className = 'sel';
      b.onclick = function () { setup.world = k; renderWorlds(); };
      box.appendChild(b);
    });
  }

  function fmt(k, v) { return k === 'color' ? Math.round(v) + '°' : v.toFixed(2); }

  function renderSpecies() {
    var box = $('species'); box.innerHTML = '';
    setup.species.forEach(function (sp, idx) {
      var d = document.createElement('div'); d.className = 'sp';
      var head = '<div class="head"><b style="color:hsl(' + sp.genes.color + ',70%,60%)">Art ' + (idx + 1) + ': ' + sp.name + '</b>' +
        (setup.species.length > 1 ? '<button class="secondary" data-del>✕</button>' : '') + '</div>';
      var tpl = '<div class="tpl">' + Object.keys(CONFIG.templates).map(function (t) {
        return '<button data-tpl="' + t + '">' + t + '</button>'; }).join('') + '</div>';
      var rows = '<div class="row"><span>Anzahl</span><input type="range" min="1" max="200" step="1" value="' + sp.count + '" data-count><span>' + sp.count + '</span></div>';
      GENES.forEach(function (k) {
        var g = CONFIG.genes[k], step = k === 'color' ? 1 : 0.01;
        rows += '<div class="row"><span>' + g.label + '</span><input type="range" min="' + g.min + '" max="' + g.max +
          '" step="' + step + '" value="' + sp.genes[k] + '" data-gene="' + k + '"><span>' + fmt(k, sp.genes[k]) + '</span></div>';
      });
      d.innerHTML = head + tpl + rows;
      d.querySelectorAll('[data-tpl]').forEach(function (b) {
        b.onclick = function () { var t = b.getAttribute('data-tpl'); sp.name = t; sp.genes = Object.assign({}, CONFIG.templates[t]); renderSpecies(); };
      });
      var del = d.querySelector('[data-del]');
      if (del) del.onclick = function () { setup.species.splice(idx, 1); renderSpecies(); };
      d.querySelector('[data-count]').oninput = function (e) { sp.count = +e.target.value; e.target.nextSibling.textContent = sp.count; };
      d.querySelectorAll('[data-gene]').forEach(function (inp) {
        inp.oninput = function () {
          var k = inp.getAttribute('data-gene'); sp.genes[k] = +inp.value; sp.name = 'Eigene';
          inp.nextSibling.textContent = fmt(k, sp.genes[k]);
          if (k === 'color') d.querySelector('b').style.color = 'hsl(' + sp.genes.color + ',70%,60%)';
        };
      });
      box.appendChild(d);
    });
    $('addSpecies').style.display = setup.species.length >= 3 ? 'none' : '';
  }

  $('addSpecies').onclick = function () {
    if (setup.species.length >= 3) return;
    setup.species.push({ name: 'Allesfresser', count: 20, genes: Object.assign({}, CONFIG.templates['Allesfresser']) });
    renderSpecies();
  };
  $('mutation').value = setup.mutationRate;
  $('mutVal').textContent = setup.mutationRate.toFixed(3);
  $('mutation').oninput = function (e) { setup.mutationRate = +e.target.value; $('mutVal').textContent = setup.mutationRate.toFixed(3); };

  // ---------- Spiel ----------
  function startSim() {
    sim = new Sim(CONFIG, JSON.parse(JSON.stringify(setup)));
    selected = null; paused = false;
    $('pauseBtn').textContent = 'Pause';
    $('extinct').classList.add('hidden');
    $('worldInfo').textContent = 'Welt: ' + sim.world.name;
    worldCanvas.width = CONFIG.width; worldCanvas.height = CONFIG.height;
    $('start').classList.add('hidden'); $('game').classList.remove('hidden');
    resizeChart();
    if (!running) { running = true; requestAnimationFrame(loop); }
  }
  function resizeChart() { chartCanvas.width = chartCanvas.clientWidth || 800; chartCanvas.height = 120; }
  window.addEventListener('resize', resizeChart);

  $('startBtn').onclick = startSim;
  $('restartBtn').onclick = startSim;
  $('extinctRestart').onclick = startSim;
  function back() { running = false; $('game').classList.add('hidden'); $('start').classList.remove('hidden'); renderSpecies(); }
  $('backBtn').onclick = back;
  $('extinctBack').onclick = back;
  $('pauseBtn').onclick = function () { paused = !paused; this.textContent = paused ? 'Weiter' : 'Pause'; };
  $('speedSel').onchange = function (e) { speed = +e.target.value; };

  worldCanvas.addEventListener('click', function (e) {
    if (!sim) return;
    var r = worldCanvas.getBoundingClientRect();
    var x = (e.clientX - r.left) * CONFIG.width / r.width, y = (e.clientY - r.top) * CONFIG.height / r.height;
    selected = sim.findAt(x, y);
    updateInspect();
  });

  function bar(label, value, min, max, color) {
    var pct = Math.max(0, Math.min(100, (value - min) / (max - min) * 100));
    return '<div class="bar"><div class="lbl"><span>' + label + '</span><span>' + value.toFixed(2) + '</span></div>' +
      '<div class="track"><div class="fill" style="width:' + pct + '%;background:' + (color || '#5fb3ff') + '"></div></div></div>';
  }

  function updateSide() {
    var s = sim.stats();
    var season = sim.world.seasons ? '<div class="kv"><span>Jahreszeit</span><b>' + (sim.isWinter() ? 'Winter' : 'Sommer') + '</b></div>' : '';
    $('popStats').innerHTML =
      '<div class="kv"><span>Runde</span><b>' + s.tick + '</b></div>' +
      '<div class="kv"><span>Kreaturen gesamt</span><b>' + s.total + '</b></div>' +
      '<div class="kv"><span style="color:#7ed957">Pflanzenfresser</span><b>' + s.herb + '</b></div>' +
      '<div class="kv"><span style="color:#ff5555">Fleischfresser</span><b>' + s.carn + '</b></div>' +
      '<div class="kv"><span>Höchste Generation</span><b>' + s.maxGeneration + '</b></div>' +
      '<div class="kv"><span>Pflanzen</span><b>' + s.plants + '</b></div>' + season;
    var html = '';
    GENES.forEach(function (k) {
      if (k === 'color') return;
      var g = CONFIG.genes[k];
      html += bar(g.label, s.avg[k], g.min, g.max, k === 'diet' ? '#ff7b5f' : null);
    });
    $('geneBars').innerHTML = s.total ? html : '<span class="muted">–</span>';
  }

  function updateInspect() {
    if (!selected) { $('inspect').innerHTML = '<span class="muted">Klicke auf eine Kreatur.</span>'; return; }
    var c = selected;
    if (c.dead) { $('inspect').innerHTML = '<span class="muted">Diese Kreatur ist gestorben (Alter ' + c.age + ', Generation ' + c.generation + ').</span>'; return; }
    var html = '<div class="kv"><span>ID</span><b>#' + c.id + '</b></div>' +
      '<div class="kv"><span>Typ</span><b>' + (c.genes.diet > 0.5 ? 'Fleischfresser' : 'Pflanzenfresser') + '</b></div>' +
      '<div class="kv"><span>Tätigkeit</span><b>' + c.action + '</b></div>' +
      '<div class="kv"><span>Generation</span><b>' + c.generation + '</b></div>' +
      '<div class="kv"><span>Alter</span><b>' + c.age + ' / ' + Math.round(c.maxAge) + '</b></div>' +
      bar('Energie (' + c.energy.toFixed(0) + '/' + c.maxEnergy.toFixed(0) + ')', c.energy / c.maxEnergy, 0, 1, '#ffd54a');
    GENES.forEach(function (k) {
      var g = CONFIG.genes[k];
      if (k === 'color') html += '<div class="kv"><span>Farbe</span><b style="color:hsl(' + c.genes.color + ',70%,60%)">■ ' + Math.round(c.genes.color) + '°</b></div>';
      else html += bar(g.label, c.genes[k], g.min, g.max);
    });
    $('inspect').innerHTML = html;
  }

  var frame = 0;
  function loop() {
    if (!running) return;
    if (!paused && sim.creatures.length > 0) {
      for (var i = 0; i < speed; i++) { sim.step(); if (!sim.creatures.length) break; }
    }
    Render.world(wctx, sim, selected);
    if (frame++ % 6 === 0) {
      Render.chart(cctx, chartCanvas.width, chartCanvas.height, sim.history);
      updateSide(); updateInspect();
    }
    if (sim.creatures.length === 0 && $('extinct').classList.contains('hidden')) {
      $('extinctInfo').textContent = 'Nach ' + sim.tick + ' Runden, höchste Generation: ' + sim.maxGeneration + '.';
      $('extinct').classList.remove('hidden');
      updateSide();
    }
    requestAnimationFrame(loop);
  }

  renderWorlds();
  renderSpecies();
})();
