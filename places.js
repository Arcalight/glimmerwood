// What makes each zone its own place: one strong colour, its ground, what grows there and how its valley is laid out.
// Only looks and layout live here. How a zone plays (cold, slow growth, costly sap, strength) is in rules/sim.js.
//  sky: low to high. cloud: lit, body, shadow. fog: the banks of mist where you have not been. flora: grass from foot to tip.
import { PLACE as BASIN, LAY } from './basin.js';
import { PLACE as SHORE, LAY as SHORE_LAY } from './shore.js';
import { PLACE as UNDER, LAY as DEEP } from './under.js';
export const PLACES = {
  basin: BASIN,
  shore: SHORE,
  under: UNDER,
  glimmer: {
    amb: [[0.035, 0.03, 0.1], [0.15, 0.12, 0.36]], moon: [0.8, 0.42, 0.86], disc: [1, 0.72, 0.95], mist: [[0.03, 0.018, 0.11], [0.22, 0.07, 0.29]], rim: [0.55, 0.28, 0.95], fog: [[0.09, 0.04, 0.25], [0.3, 0.13, 0.5]], tint: [0.9, 0.95, 1.15],
    sky: [[0.8, 0.2, 0.34], [0.3, 0.04, 0.38], [0.06, 0.018, 0.22], [0.006, 0.008, 0.06]], cloud: [[0.95, 0.34, 0.42], [0.26, 0.07, 0.42], [0.03, 0.015, 0.13]],
    soil: ['.02,.075,.075', '.05,.17,.12', '.1,.05,.14'], hill: 1, map: ['#120a2a', '#2c6068'], far: ['#140a30', '#1a0d38', '#240c3c', '#c9a8ff'],
    grass: { foot: [0.012, 0.05, 0.055], tip: [0.06, 0.3, 0.2], tall: 1, many: 1, patch: 0.6 }, rock: ['#1b1c33', '#34325a']
  },
  rime: { // blue ice under a green-white aurora
    amb: [[0.018, 0.034, 0.08], [0.08, 0.15, 0.29]], moon: [0.32, 0.52, 0.8], disc: [0.8, 0.95, 1], mist: [[0.008, 0.026, 0.08], [0.045, 0.135, 0.265]], rim: [0.3, 0.62, 1], fog: [[0.04, 0.12, 0.28], [0.2, 0.42, 0.62]], tint: [0.86, 0.98, 1.16],
    sky: [[0.2, 0.52, 0.7], [0.045, 0.18, 0.42], [0.015, 0.06, 0.23], [0.004, 0.012, 0.06]], cloud: [[0.42, 0.98, 0.84], [0.06, 0.3, 0.48], [0.01, 0.035, 0.12]],
    soil: ['.045,.09,.17', '.2,.31,.44', '.03,.07,.17'], hill: 1.15, map: ['#071628', '#3a7396'], far: ['#0a1c38', '#0c2444', '#12345c', '#a8e8ff'],
    grass: { foot: [0.03, 0.06, 0.11], tip: [0.24, 0.42, 0.56], tall: 0.6, many: 0.5, patch: 0 }, rock: ['#16283f', '#5f86a8']
  },
  mire: { // green water and a sickly low sun
    amb: [[0.018, 0.045, 0.035], [0.09, 0.22, 0.14]], moon: [0.5, 0.8, 0.36], disc: [0.95, 1, 0.6], mist: [[0.008, 0.04, 0.03], [0.075, 0.2, 0.105]], rim: [0.3, 0.8, 0.4], fog: [[0.03, 0.13, 0.09], [0.16, 0.36, 0.2]], tint: [0.9, 1.08, 0.98],
    sky: [[0.5, 0.64, 0.18], [0.1, 0.32, 0.15], [0.018, 0.1, 0.075], [0.004, 0.022, 0.026]], cloud: [[0.6, 0.76, 0.28], [0.07, 0.25, 0.14], [0.008, 0.045, 0.035]],
    soil: ['.018,.05,.028', '.06,.13,.045', '.05,.06,.022'], hill: 0.3, map: ['#04140f', '#35704a'], far: ['#07201a', '#0a2a20', '#0f3a26', '#c8f088'],
    grass: { foot: [0.012, 0.045, 0.02], tip: [0.17, 0.31, 0.06], tall: 1.35, many: 0.85, patch: 0 }, rock: ['#14221a', '#35502c']
  },
  crag: { // black slate against a storm lit gold
    amb: [[0.045, 0.032, 0.045], [0.21, 0.15, 0.14]], moon: [0.95, 0.6, 0.24], disc: [1, 0.86, 0.55], mist: [[0.045, 0.024, 0.032], [0.27, 0.14, 0.06]], rim: [0.95, 0.56, 0.24], fog: [[0.13, 0.07, 0.07], [0.42, 0.24, 0.12]], tint: [1, 0.96, 1.04],
    sky: [[1, 0.56, 0.14], [0.4, 0.16, 0.07], [0.1, 0.045, 0.075], [0.014, 0.01, 0.03]], cloud: [[1, 0.62, 0.2], [0.24, 0.1, 0.08], [0.028, 0.015, 0.03]],
    soil: ['.034,.03,.042', '.12,.092,.088', '.07,.04,.036'], hill: 1.9, map: ['#170d0e', '#84603a'], far: ['#1c1014', '#2a171a', '#3a2020', '#ffd890'],
    grass: { foot: [0.04, 0.026, 0.02], tip: [0.36, 0.24, 0.075], tall: 0.62, many: 0.42, patch: 0 }, rock: ['#17131c', '#5a4a4a']
  },
  // two skies over Glimmerwood that belong to the ending: the last stand, and every day after it
  dusk: {
    amb: [[0.05, 0.02, 0.06], [0.2, 0.09, 0.22]], moon: [0.95, 0.26, 0.4], disc: [1, 0.2, 0.26], mist: [[0.04, 0.008, 0.05], [0.25, 0.035, 0.12]], rim: [0.9, 0.25, 0.55], fog: [[0.1, 0.02, 0.12], [0.34, 0.07, 0.2]], tint: [1.06, 0.9, 1.06],
    sky: [[0.75, 0.1, 0.12], [0.26, 0.015, 0.13], [0.06, 0.006, 0.09], [0.008, 0.002, 0.03]], cloud: [[0.95, 0.2, 0.16], [0.2, 0.02, 0.13], [0.02, 0.004, 0.04]]
  },
  dawn: {
    amb: [[0.05, 0.05, 0.12], [0.24, 0.19, 0.42]], moon: [1, 0.62, 0.66], disc: [1, 0.9, 0.78], mist: [[0.05, 0.035, 0.15], [0.42, 0.17, 0.4]], rim: [0.75, 0.42, 0.95], fog: [[0.1, 0.06, 0.26], [0.42, 0.22, 0.5]], tint: [0.98, 0.97, 1.08],
    sky: [[1.05, 0.42, 0.42], [0.62, 0.1, 0.5], [0.13, 0.05, 0.42], [0.012, 0.018, 0.13]], cloud: [[1.1, 0.5, 0.42], [0.45, 0.13, 0.55], [0.07, 0.03, 0.24]]
  }
};

// The first friend waits just past your first branch. pair: what grows on the two sides of the valley.
// dens: gnawers lie anywhere, the others by the crystals they guard; the order is the order waves bring them in.
export const LAYOUT = {
  basin: LAY,
  shore: SHORE_LAY,
  under: DEEP,
  glimmer: { friend: ['hop', 455], other: 'shell', dens: { gnaw: 4, cinder: 3, snap: 3 }, pair: ['ember', 'tide'], side: { cinder: 0, snap: 1 }, more: { ember: 6, tide: 6, amber: 9, honey: 7, sap: 5 }, ring: ['amber', 'honey', 'amber', 'sap', 'honey'] },
  rime: { friend: ['moth', 470], other: 'kit', dens: { gnaw: 3, wolf: 4, elk: 4 }, pair: ['frost', 'storm'], side: { wolf: 0, elk: 1 }, more: { frost: 6, storm: 6, amber: 9, honey: 5, sap: 7 }, ring: ['amber', 'sap', 'amber', 'honey', 'sap'] },
  mire: { friend: ['mud', 460], other: null, dens: { gnaw: 3, leech: 4, heron: 4 }, pair: ['tide', 'frost'], side: { leech: 0, heron: 1 }, more: { tide: 6, frost: 6, amber: 8, honey: 9, sap: 5 }, ring: ['honey', 'amber', 'honey', 'sap', 'honey'] },
  crag: { friend: ['crag', 440], other: null, dens: { gnaw: 3, ram: 4, drake: 4 }, pair: ['storm', 'ember'], side: { ram: 0, drake: 1 }, more: { storm: 6, ember: 6, amber: 10, honey: 5, sap: 7 }, ring: ['amber', 'sap', 'amber', 'honey', 'amber'] }
};
