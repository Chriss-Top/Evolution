// Simulation ohne DOM – läuft im Browser und in Node.
(function (root) {
  var GENE_KEYS = ['size', 'speed', 'strength', 'camo', 'hunt', 'diet', 'color'];

  function randn() {
    var u = 1 - Math.random(), v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }

  function Sim(cfg, setup) {
    this.cfg = cfg;
    this.worldKey = setup.world;
    this.world = cfg.worlds[setup.world];
    this.mutationRate = setup.mutationRate;
    this.tick = 0;
    this.nextId = 1;
    this.creatures = [];
    this.plants = [];
    this.history = [];
    this.maxGeneration = 0;
    this.cols = Math.ceil(cfg.width / cfg.cellSize);
    this.rows = Math.ceil(cfg.height / cfg.cellSize);

    // Oasen (Wüste)
    this.oases = [];
    for (var o = 0; o < (this.world.oases || 0); o++) {
      this.oases.push({ x: 80 + Math.random() * (cfg.width - 160), y: 80 + Math.random() * (cfg.height - 160) });
    }
    for (var p = 0; p < this.world.startPlants; p++) this.spawnPlant();

    var self = this;
    setup.species.forEach(function (sp) {
      for (var i = 0; i < sp.count; i++) {
        var g = {};
        GENE_KEYS.forEach(function (k) { g[k] = sp.genes[k]; });
        self.addCreature(g, Math.random() * cfg.width, Math.random() * cfg.height, null, 0);
      }
    });
    this.recordHistory();
  }

  Sim.GENE_KEYS = GENE_KEYS;

  Sim.prototype.spawnPlant = function () {
    var cfg = this.cfg, x, y;
    if (this.oases.length) {
      var o = this.oases[(Math.random() * this.oases.length) | 0];
      var a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * this.world.oasisRadius;
      x = o.x + Math.cos(a) * r; y = o.y + Math.sin(a) * r;
    } else {
      x = Math.random() * cfg.width; y = Math.random() * cfg.height;
    }
    this.plants.push({ x: clamp(x, 0, cfg.width - 1), y: clamp(y, 0, cfg.height - 1), eaten: false });
  };

  Sim.prototype.addCreature = function (genes, x, y, parent, gen, energy) {
    var cfg = this.cfg;
    var s3 = genes.size * genes.size * genes.size;
    var maxE = cfg.energyPerSize3 * s3;
    var c = {
      id: this.nextId++, genes: genes, x: x, y: y,
      dir: Math.random() * Math.PI * 2,
      maxEnergy: maxE,
      energy: energy !== undefined ? energy : maxE * 0.5,
      age: 0, maxAge: cfg.maxAge * (0.8 + Math.random() * 0.4),
      generation: gen, radius: 4 * genes.size, cooldown: 0, dead: false,
      action: 'wandern'
    };
    if (gen > this.maxGeneration) this.maxGeneration = gen;
    this.creatures.push(c);
    return c;
  };

  Sim.prototype.season = function () {
    // Liefert Wachstumsfaktor 0..1 (Tundra)
    if (!this.world.seasons) return 1;
    var t = (this.tick % this.world.seasonLength) / this.world.seasonLength;
    var s = 0.5 + 0.5 * Math.sin(t * Math.PI * 2); // 0..1
    return this.world.winterGrowth + (1 - this.world.winterGrowth) * s * 1.3;
  };
  Sim.prototype.isWinter = function () { return this.world.seasons && this.season() < 0.35; };

  Sim.prototype.power = function (c) { return (0.2 + c.genes.strength) * c.genes.size; };
  Sim.prototype.vision = function (c) {
    return this.cfg.baseVision * (0.6 + c.genes.hunt) * this.world.visionMult * (0.7 + 0.3 * c.genes.size);
  };

  Sim.prototype.buildGrid = function (items) {
    var grid = new Array(this.cols * this.rows);
    for (var i = 0; i < grid.length; i++) grid[i] = [];
    var cs = this.cfg.cellSize;
    for (var j = 0; j < items.length; j++) {
      var it = items[j];
      var cx = clamp((it.x / cs) | 0, 0, this.cols - 1), cy = clamp((it.y / cs) | 0, 0, this.rows - 1);
      grid[cy * this.cols + cx].push(it);
    }
    return grid;
  };

  Sim.prototype.query = function (grid, x, y, r, fn) {
    var cs = this.cfg.cellSize;
    var x0 = clamp(((x - r) / cs) | 0, 0, this.cols - 1), x1 = clamp(((x + r) / cs) | 0, 0, this.cols - 1);
    var y0 = clamp(((y - r) / cs) | 0, 0, this.rows - 1), y1 = clamp(((y + r) / cs) | 0, 0, this.rows - 1);
    for (var cy = y0; cy <= y1; cy++) for (var cx = x0; cx <= x1; cx++) {
      var cell = grid[cy * this.cols + cx];
      for (var i = 0; i < cell.length; i++) fn(cell[i]);
    }
  };

  Sim.prototype.mutate = function (genes) {
    var cfg = this.cfg, rate = this.mutationRate, out = {};
    GENE_KEYS.forEach(function (k) {
      var g = cfg.genes[k], range = g.max - g.min;
      var v = genes[k] + randn() * rate * range * (k === 'color' ? 0.5 : 1);
      if (k === 'color') v = ((v % 360) + 360) % 360;
      else v = clamp(v, g.min, g.max);
      out[k] = v;
    });
    return out;
  };

  Sim.prototype.fight = function (hunter, prey) {
    var cfg = this.cfg;
    var ph = this.power(hunter), pp = this.power(prey);
    if (Math.random() < ph / (ph + pp)) {
      var gain = (prey.energy + prey.maxEnergy * cfg.bodyValue + cfg.meatBonus) * cfg.meatFactor * hunter.genes.diet;
      hunter.energy = Math.min(hunter.maxEnergy, hunter.energy + gain);
      prey.dead = true;
      hunter.cooldown = cfg.digestTime;
    } else {
      var loss = hunter.energy * cfg.failedAttackLoss;
      hunter.energy -= loss;
      prey.energy = Math.min(prey.maxEnergy, prey.energy + loss * 0.5);
      hunter.cooldown = cfg.attackCooldown;
    }
  };

  Sim.prototype.step = function () {
    var cfg = this.cfg, world = this.world, self = this;
    this.tick++;

    // Pflanzen wachsen
    var growth = world.plantGrowth * this.season();
    var n = Math.floor(growth) + (Math.random() < growth % 1 ? 1 : 0);
    for (var g = 0; g < n && this.plants.length < world.maxPlants; g++) this.spawnPlant();

    var plantGrid = this.buildGrid(this.plants);
    var cGrid = this.buildGrid(this.creatures);
    var W = cfg.width, H = cfg.height;
    var canBreed = this.creatures.length < cfg.maxCreatures;
    var babies = [];

    for (var i = 0; i < this.creatures.length; i++) {
      var c = this.creatures[i];
      if (c.dead) continue;
      var gn = c.genes;
      var vis = this.vision(c);
      var myPower = this.power(c);
      var isHunter = gn.diet > 0.5;
      if (c.cooldown > 0) c.cooldown--;

      // Wahrnehmung
      var threat = null, threatD = Infinity, prey = null, preyD = Infinity;
      this.query(cGrid, c.x, c.y, vis, function (o) {
        if (o === c || o.dead) return;
        var dx = o.x - c.x, dy = o.y - c.y, d2 = dx * dx + dy * dy;
        if (d2 > vis * vis) return;
        if (o.genes.diet > 0.5 && self.power(o) > myPower && d2 < threatD) { threat = o; threatD = d2; }
        if (isHunter && c.cooldown === 0 && self.power(o) < myPower * 1.1 && d2 < preyD) {
          // Entdeckung: Tarnung gegen Jagd
          var detect = 1 - o.genes.camo * (1 - 0.7 * gn.hunt);
          if (Math.random() < detect) { prey = o; preyD = d2; }
        }
      });

      var tx = null, ty = null, flee = false, targetPlant = null;
      if (threat && !(isHunter && prey && preyD < threatD)) {
        flee = true; tx = c.x - (threat.x - c.x); ty = c.y - (threat.y - c.y); c.action = 'flieht';
      } else if (prey) {
        tx = prey.x; ty = prey.y; c.action = 'jagt';
      } else if (gn.diet < 0.95) {
        var pd = Infinity;
        this.query(plantGrid, c.x, c.y, vis, function (p) {
          if (p.eaten) return;
          var dx = p.x - c.x, dy = p.y - c.y, d2 = dx * dx + dy * dy;
          if (d2 < pd && d2 < vis * vis) { pd = d2; targetPlant = p; }
        });
        if (targetPlant) { tx = targetPlant.x; ty = targetPlant.y; c.action = 'frisst'; }
      }

      var speedMul = 1;
      if (tx !== null) {
        c.dir = Math.atan2(ty - c.y, tx - c.x);
      } else {
        c.action = 'wandert';
        c.dir += (Math.random() - 0.5) * 0.4;
        speedMul = cfg.wanderSpeed;
      }
      var sp = gn.speed * cfg.speedFactor * speedMul;
      c.x += Math.cos(c.dir) * sp; c.y += Math.sin(c.dir) * sp;
      if (c.x < 0) { c.x = 0; c.dir = Math.PI - c.dir; }
      if (c.x > W) { c.x = W; c.dir = Math.PI - c.dir; }
      if (c.y < 0) { c.y = 0; c.dir = -c.dir; }
      if (c.y > H) { c.y = H; c.dir = -c.dir; }

      // Energieverbrauch
      var s3 = gn.size * gn.size * gn.size;
      var cost = cfg.baseCost * s3 * (1 + gn.strength * cfg.strengthCost + gn.hunt * cfg.huntCost)
               + cfg.moveCost * s3 * gn.speed * gn.speed * speedMul * speedMul;
      c.energy -= cost * world.costMult;

      // Fressen
      if (targetPlant && !targetPlant.eaten) {
        var dx = targetPlant.x - c.x, dy = targetPlant.y - c.y;
        if (dx * dx + dy * dy < (c.radius + cfg.plantRadius) * (c.radius + cfg.plantRadius)) {
          targetPlant.eaten = true;
          c.energy = Math.min(c.maxEnergy, c.energy + cfg.plantEnergy * (1 - gn.diet));
        }
      }
      // Kampf
      if (prey && !prey.dead && !flee) {
        var ex = prey.x - c.x, ey = prey.y - c.y, rr = c.radius + prey.radius;
        if (ex * ex + ey * ey < rr * rr) this.fight(c, prey);
      }

      // Altern / Tod / Teilung
      c.age++;
      if (c.energy <= 0 || c.age > c.maxAge) { c.dead = true; continue; }
      if (canBreed && c.energy >= c.maxEnergy * cfg.reproduceAt) {
        c.energy -= c.maxEnergy * gn.camo * cfg.camoReproCost + cfg.birthCost;
        if (c.energy > 0) {
          var half = c.energy / 2;
          c.energy = half;
          babies.push({ genes: this.mutate(gn), x: c.x, y: c.y, gen: c.generation + 1, energy: half });
        }
      }
    }

    this.plants = this.plants.filter(function (p) { return !p.eaten; });
    this.creatures = this.creatures.filter(function (c) { return !c.dead; });
    for (var b = 0; b < babies.length && this.creatures.length < cfg.maxCreatures; b++) {
      var bb = babies[b];
      var kid = this.addCreature(bb.genes, bb.x + (Math.random() - 0.5) * 6, bb.y + (Math.random() - 0.5) * 6, null, bb.gen, 0);
      kid.energy = Math.min(bb.energy, kid.maxEnergy);
    }

    if (this.tick % cfg.historyInterval === 0) this.recordHistory();
  };

  Sim.prototype.stats = function () {
    var herb = 0, carn = 0, sums = {};
    GENE_KEYS.forEach(function (k) { sums[k] = 0; });
    this.creatures.forEach(function (c) {
      if (c.genes.diet > 0.5) carn++; else herb++;
      GENE_KEYS.forEach(function (k) { sums[k] += c.genes[k]; });
    });
    var n = this.creatures.length, avg = {};
    GENE_KEYS.forEach(function (k) { avg[k] = n ? sums[k] / n : 0; });
    return { total: n, herb: herb, carn: carn, avg: avg, maxGeneration: this.maxGeneration, plants: this.plants.length, tick: this.tick };
  };

  Sim.prototype.recordHistory = function () {
    var s = this.stats();
    this.history.push({ tick: this.tick, herb: s.herb, carn: s.carn });
    if (this.history.length > this.cfg.historyLength) this.history.shift();
  };

  Sim.prototype.findAt = function (x, y) {
    var best = null, bd = Infinity;
    this.creatures.forEach(function (c) {
      var dx = c.x - x, dy = c.y - y, d2 = dx * dx + dy * dy, r = c.radius + 6;
      if (d2 < r * r && d2 < bd) { bd = d2; best = c; }
    });
    return best;
  };

  root.Sim = Sim;
  if (typeof module !== 'undefined') module.exports = Sim;
})(typeof window !== 'undefined' ? window : this);
