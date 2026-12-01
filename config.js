// Alle Parameter an einer Stelle.
var CONFIG = {
  width: 1000,
  height: 700,
  maxCreatures: 600,
  cellSize: 50,
  historyInterval: 20,   // alle N Runden ein Diagrammpunkt
  historyLength: 600,

  // Wertebereiche der Gene
  genes: {
    size:     { min: 0.5, max: 2.0, label: 'Größe' },
    speed:    { min: 0.2, max: 2.0, label: 'Geschwindigkeit' },
    strength: { min: 0.0, max: 1.0, label: 'Kraft' },
    camo:     { min: 0.0, max: 1.0, label: 'Tarnung' },
    hunt:     { min: 0.0, max: 1.0, label: 'Jagd' },
    diet:     { min: 0.0, max: 1.0, label: 'Ernährung' },
    color:    { min: 0,   max: 360, label: 'Farbe' }
  },

  // Kreaturen
  energyPerSize3: 60,      // Energiespeicher = 60 * Größe³
  baseCost: 0.03,          // Grundverbrauch pro Runde * Größe³
  strengthCost: 0.6,       // Grundverbrauch * (1 + Kraft*0.6 + Jagd*huntCost)
  huntCost: 0.5,
  moveCost: 0.035,         // Bewegung: * Größe³ * Geschwindigkeit²
  speedFactor: 1.6,        // Pixel pro Runde bei Geschwindigkeit 1
  wanderSpeed: 0.4,        // Anteil der Geschwindigkeit beim Umherwandern
  baseVision: 70,          // Sichtweite = baseVision * (0.6 + Jagd)
  reproduceAt: 0.8,        // Teilung ab 80% der maximalen Energie
  camoReproCost: 0.35,     // Teilung kostet zusätzlich Tarnung*35% der max. Energie
  maxAge: 3000,            // Runden (± 20% Zufall)
  meatFactor: 0.9,         // Anteil der Beute-Energie (Energie + Körper), der übergeht
  bodyValue: 0.8,          // Körperwert = 0.8 * maximale Energie
  meatBonus: 15,           // feste Energie pro Beute (Knochen, Fell ...)
  failedAttackLoss: 0.25,  // Jäger verliert diesen Anteil seiner Energie bei verlorenem Kampf
  attackCooldown: 60,
  digestTime: 80,          // Pause nach erfolgreicher Jagd (verhindert Überjagung)
  plantEnergy: 12,
  birthCost: 4,            // feste Energiekosten pro Teilung
  plantRadius: 2.5,

  worlds: {
    grassland: {
      name: 'Grasland', bg: '#2f4a25', plantColor: '#8fd16a',
      maxPlants: 400, plantGrowth: 0.7, costMult: 1.0, visionMult: 1.0,
      startPlants: 350, oases: 0, seasons: false
    },
    jungle: {
      name: 'Dschungel', bg: '#163322', plantColor: '#4fe08a',
      maxPlants: 700, plantGrowth: 1.1, costMult: 1.0, visionMult: 0.55,
      startPlants: 700, oases: 0, seasons: false
    },
    desert: {
      name: 'Wüste', bg: '#8a7448', plantColor: '#c9e07a',
      maxPlants: 200, plantGrowth: 0.6, costMult: 1.3, visionMult: 1.1,
      startPlants: 150, oases: 5, oasisRadius: 70, seasons: false
    },
    tundra: {
      name: 'Tundra', bg: '#55697a', plantColor: '#d8f0c0',
      maxPlants: 450, plantGrowth: 1.0, costMult: 1.1, visionMult: 1.0,
      startPlants: 300, oases: 0, seasons: true, seasonLength: 2000, winterGrowth: 0.05
    }
  },

  templates: {
    'Grasfresser': { size: 1.0, speed: 1.0, strength: 0.2, camo: 0.2, hunt: 0.1, diet: 0.05, color: 110 },
    'Räuber':      { size: 1.2, speed: 1.35, strength: 0.7, camo: 0.1, hunt: 0.6, diet: 0.9, color: 0 },
    'Allesfresser':{ size: 1.1, speed: 1.1, strength: 0.5, camo: 0.2, hunt: 0.35, diet: 0.55, color: 40 },
    'Lauerjäger':  { size: 1.0, speed: 0.6, strength: 0.6, camo: 0.8, hunt: 0.7, diet: 0.9, color: 280 }
  },

  defaultSetup: {
    world: 'grassland',
    mutationRate: 0.05,
    species: [
      { template: 'Grasfresser', count: 60 },
      { template: 'Räuber', count: 8 }
    ]
  }
};

if (typeof module !== 'undefined') module.exports = CONFIG;
