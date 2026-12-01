// Headless-Balancing: node balance.js [runden]
var CONFIG = require('./config.js');
var Sim = require('./sim.js');
var ROUNDS = +process.argv[2] || 10000;
var KEYS = Sim.GENE_KEYS;
Object.keys(CONFIG.worlds).forEach(function (w) {
  var setup = {
    world: w, mutationRate: CONFIG.defaultSetup.mutationRate,
    species: CONFIG.defaultSetup.species.map(function (s) { return { count: s.count, genes: Object.assign({}, CONFIG.templates[s.template]) }; })
  };
  var sim = new Sim(CONFIG, setup), log = [], atMax = 0, carnDeath = null;
  for (var t = 1; t <= ROUNDS; t++) {
    sim.step();
    var n = sim.creatures.length;
    if (n >= CONFIG.maxCreatures - 5) atMax++;
    if (carnDeath === null && t % 50 === 0 && sim.stats().carn === 0) carnDeath = t;
    if (t % 1000 === 0) { var s = sim.stats(); log.push(s.herb + '/' + s.carn); }
    if (n === 0) { log.push('AUSGESTORBEN@' + t); break; }
  }
  var s = sim.stats();
  console.log('\n== ' + CONFIG.worlds[w].name + ' ==  (Pflanzen/Fleisch je 1000 Runden)');
  console.log('  ' + log.join(' '));
  console.log('  am Maximum: ' + (100 * atMax / ROUNDS).toFixed(1) + '%  Räuber weg ab: ' + (carnDeath || '-') + '  max. Generation: ' + s.maxGeneration);
  console.log('  Ø Gene: ' + KEYS.filter(function (k) { return k !== 'color'; }).map(function (k) { return k + '=' + s.avg[k].toFixed(2); }).join(' '));
});
