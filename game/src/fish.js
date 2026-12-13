// Species table: look, value, where they bite, and how hard they fight.
// zones = bite weight in [shallows, mid-water, deep] landing spots.
export const RARITY = {
  Common:    { color: '#b8c7d9', mult: 1 },
  Rare:      { color: '#4fc3f7', mult: 1.35 },
  Epic:      { color: '#c792ff', mult: 1.9 },
  Legendary: { color: '#ffd54f', mult: 3.2 },
};

export const SPECIES = [
  { id: 'perch',    name: 'Sun Perch',      rarity: 'Common',    zones: [10, 4, 1],  kg: [0.2, 1.1],  perKg: 7, len: [18, 30],
    body: '#f2a541', belly: '#ffe3ae', fin: '#d97b2f', pattern: 'stripes', shape: 0.52,
    fight: { strength: 0.55, surgeEvery: 3.4, stamina: 0.7 } },
  { id: 'carp',     name: 'Reed Carp',      rarity: 'Common',    zones: [9, 6, 2],   kg: [0.5, 2.6],  perKg: 6, len: [28, 48],
    body: '#8a9a5b', belly: '#e6e3b8', fin: '#67743f', pattern: 'scales', shape: 0.46,
    fight: { strength: 0.8, surgeEvery: 3.8, stamina: 1.1 } },
  { id: 'dace',     name: 'Silver Dace',    rarity: 'Common',    zones: [8, 7, 3],   kg: [0.15, 0.8], perKg: 8, len: [16, 27],
    body: '#cfd8dc', belly: '#ffffff', fin: '#90a4ae', pattern: 'plain', shape: 0.4,
    fight: { strength: 0.45, surgeEvery: 2.6, stamina: 0.55 } },
  { id: 'trout',    name: 'Moon Trout',     rarity: 'Rare',      zones: [2, 8, 5],   kg: [0.6, 2.4],  perKg: 12, len: [30, 52],
    body: '#5b7fa6', belly: '#dbe9f5', fin: '#3d5a7a', pattern: 'spots', shape: 0.42,
    fight: { strength: 1.0, surgeEvery: 2.8, stamina: 1.0 } },
  { id: 'koi',      name: 'Ember Koi',      rarity: 'Rare',      zones: [3, 7, 4],   kg: [0.8, 3.2],  perKg: 14, len: [34, 58],
    body: '#f6f0e6', belly: '#ffffff', fin: '#e4572e', pattern: 'blotch', shape: 0.48,
    fight: { strength: 0.9, surgeEvery: 3.2, stamina: 1.25 } },
  { id: 'pike',     name: 'Glass Pike',     rarity: 'Epic',      zones: [0, 4, 8],   kg: [1.2, 4.6],  perKg: 17, len: [48, 82],
    body: '#7fd1c0', belly: '#e0f5ef', fin: '#3f9c86', pattern: 'spots', shape: 0.3,
    fight: { strength: 1.35, surgeEvery: 2.4, stamina: 1.2 } },
  { id: 'eel',      name: 'Lantern Eel',    rarity: 'Epic',      zones: [0, 3, 8],   kg: [0.7, 2.8],  perKg: 21, len: [55, 95],
    body: '#3d348b', belly: '#9d8cff', fin: '#ffd54f', pattern: 'glow', shape: 0.24,
    fight: { strength: 1.15, surgeEvery: 2.1, stamina: 1.35 } },
  { id: 'sturgeon', name: 'Crown Sturgeon', rarity: 'Epic',      zones: [0, 2, 7],   kg: [2.5, 8.5],  perKg: 15, len: [70, 120],
    body: '#6d6875', belly: '#d8d3dc', fin: '#4a4552', pattern: 'scales', shape: 0.38,
    fight: { strength: 1.6, surgeEvery: 3.6, stamina: 1.8 } },
  { id: 'arowana',  name: 'Golden Arowana', rarity: 'Legendary', zones: [0, 1, 3],   kg: [1.8, 5.5],  perKg: 44, len: [55, 90],
    body: '#f4c542', belly: '#fff3c4', fin: '#d99a16', pattern: 'scales', shape: 0.36,
    fight: { strength: 1.5, surgeEvery: 2.2, stamina: 1.5 } },
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id);

// Roll one fish for a landing zone (0 shallows, 1 mid, 2 deep).
// lucky = Lucky Lure levels, nudging the roll toward rarer species.
export function rollFish(rng, zone, lucky = 0) {
  let total = 0;
  const weights = SPECIES.map((s) => {
    const rareBoost = s.rarity === 'Common' ? 1 : 1 + lucky * 0.45;
    const w = s.zones[zone] * rareBoost;
    total += w;
    return w;
  });
  let r = rng.next() * total;
  let sp = SPECIES[0];
  for (let i = 0; i < SPECIES.length; i++) {
    r -= weights[i];
    if (r <= 0) { sp = SPECIES[i]; break; }
  }
  return makeFish(rng, sp);
}

// Build a concrete fish: size rolls skew small, value follows weight + rarity.
export function makeFish(rng, sp, fixedKg = null) {
  const t = fixedKg != null
    ? (fixedKg - sp.kg[0]) / (sp.kg[1] - sp.kg[0])
    : Math.pow(rng.next(), 1.35);
  const kg = fixedKg != null ? fixedKg : sp.kg[0] + t * (sp.kg[1] - sp.kg[0]);
  const cm = Math.round(sp.len[0] + Math.max(0, Math.min(1, t)) * (sp.len[1] - sp.len[0]));
  const value = Math.max(3, Math.round(4 + kg * sp.perKg * RARITY[sp.rarity].mult * rng.range(0.9, 1.15)));
  return {
    speciesId: sp.id, name: sp.name, rarity: sp.rarity,
    kg: Math.round(kg * 100) / 100, cm, value,
    sizeT: Math.max(0, Math.min(1, t)),
    fight: { ...sp.fight },
  };
}

export const zoneOfX = (x) => (x < 560 ? 0 : x < 780 ? 1 : 2);
export const ZONE_NAMES = ['Shallows', 'Mid-water', 'Deep water'];
