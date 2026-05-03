export const REGION_META = {
  Kanto: {
    center: [35.68, 139.76],
    bounds: { north: 36.45, south: 34.9, east: 140.45, west: 138.65 },
    zoom: 8,
    palette: 'red',
    inspiration: 'Kantō/Tokio, Japan',
    note: 'Frühe Pokémon-Region mit starkem Japan-Bezug.'
  },
  Johto: {
    center: [34.86, 135.55],
    bounds: { north: 35.72, south: 34.05, east: 137.15, west: 134.45 },
    zoom: 7,
    palette: 'amber',
    inspiration: 'Kansai/Chūbu, Japan',
    note: 'Thematisch westlich an Kanto anschließende Japan-Kulisse.'
  },
  Hoenn: {
    center: [32.8, 130.75],
    bounds: { north: 33.95, south: 31.2, east: 132.15, west: 129.3 },
    zoom: 7,
    palette: 'green',
    inspiration: 'Kyūshū, Japan',
    note: 'Viele Wasser- und Inselorte; hier über Kyūshū verteilt.'
  },
  Sinnoh: {
    center: [43.23, 142.0],
    bounds: { north: 45.55, south: 41.6, east: 145.75, west: 140.1 },
    zoom: 6,
    palette: 'sky',
    inspiration: 'Hokkaidō, Japan',
    note: 'Nördliche, kühlere Region mit Hokkaidō-Bezug.'
  },
  Unova: {
    center: [40.72, -74.0],
    bounds: { north: 41.25, south: 40.25, east: -73.35, west: -74.55 },
    zoom: 9,
    palette: 'slate',
    inspiration: 'New York City / Umgebung',
    note: 'Erste Hauptregion mit starkem nicht-japanischem Vorbild.'
  },
  Kalos: {
    center: [46.8, 2.35],
    bounds: { north: 51.1, south: 42.4, east: 7.6, west: -4.9 },
    zoom: 6,
    palette: 'violet',
    inspiration: 'Frankreich',
    note: 'Thematisch Frankreich; Lumiose orientiert sich an Paris.'
  },
  Alola: {
    center: [20.95, -157.55],
    bounds: { north: 22.25, south: 18.85, east: -154.65, west: -160.35 },
    zoom: 7,
    palette: 'orange',
    inspiration: 'Hawaii',
    note: 'Inselregion; Marker werden über Hawaii verteilt.'
  },
  Galar: {
    center: [54.2, -2.6],
    bounds: { north: 58.6, south: 50.0, east: 1.2, west: -6.6 },
    zoom: 6,
    palette: 'indigo',
    inspiration: 'Großbritannien',
    note: 'Thematisch Großbritannien/UK.'
  },
  Hisui: {
    center: [43.45, 142.1],
    bounds: { north: 45.55, south: 41.6, east: 145.75, west: 140.1 },
    zoom: 6,
    palette: 'stone',
    inspiration: 'historisches Sinnoh / Hokkaidō',
    note: 'Historische Sinnoh-Variante, deshalb ebenfalls Hokkaidō.'
  },
  Paldea: {
    center: [40.42, -3.7],
    bounds: { north: 43.8, south: 36.0, east: 3.4, west: -9.6 },
    zoom: 6,
    palette: 'rose',
    inspiration: 'Iberische Halbinsel',
    note: 'Spanien/Portugal als reale Geokulisse.'
  },
  Unknown: {
    center: [35.0, 135.0],
    bounds: { north: 45, south: 30, east: 145, west: 125 },
    zoom: 5,
    palette: 'gray',
    inspiration: 'nicht eindeutig zugeordnet',
    note: 'Fallback für Orte ohne klare Region.'
  }
};

export const REGION_ORDER = Object.keys(REGION_META).filter((r) => r !== 'Unknown');

export const POKEAPI_REGION_MAP = {
  kanto: 'Kanto',
  johto: 'Johto',
  hoenn: 'Hoenn',
  sinnoh: 'Sinnoh',
  unova: 'Unova',
  kalos: 'Kalos',
  alola: 'Alola',
  galar: 'Galar',
  hisui: 'Hisui',
  paldea: 'Paldea'
};

export function titleCase(input = '') {
  return String(input)
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
    .replace(/\b(?:Of|And|The|De|La)\b/g, (part) => part.toLowerCase())
    .replace(/\bPokémon\b/i, 'Pokémon')
    .trim();
}

export function slugify(input = '') {
  return String(input)
    .trim()
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function inferRegionFromText(input = '') {
  const lower = String(input).toLowerCase();
  for (const [key, value] of Object.entries(POKEAPI_REGION_MAP)) {
    if (lower.includes(key)) return value;
  }
  if (/route-(?:[1-9]|1\d|2[0-8])\b/.test(lower)) return 'Kanto';
  if (/route-(?:29|3\d|4[0-8])\b/.test(lower)) return 'Johto';
  if (/route-(?:10[1-9]|1[1-2]\d|13[0-4])\b/.test(lower)) return 'Hoenn';
  if (/route-(?:20[1-9]|21\d|22\d|230)\b/.test(lower)) return 'Sinnoh';
  return 'Unknown';
}

export function dbLocationUrl(locationName = '', region = '') {
  const slug = slugify(locationName);
  const regionPrefix = region ? `${slugify(region)}-` : '';
  if (/^route-/.test(slug) && region && !slug.startsWith(regionPrefix)) {
    return `https://pokemondb.net/location/${regionPrefix}${slug}`;
  }
  return `https://pokemondb.net/location/${slug}`;
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function halton(index, base) {
  let result = 0;
  let f = 1 / base;
  let i = index;
  while (i > 0) {
    result += f * (i % base);
    i = Math.floor(i / base);
    f /= base;
  }
  return result;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function coordinatesForLocation(locationName, region = 'Unknown', stableIndex = 1) {
  const meta = REGION_META[region] || REGION_META.Unknown;
  const bounds = meta.bounds;
  const key = `${region}|${locationName}`;
  const hash = hashString(key);
  const routeNumber = String(locationName).match(/route\s*(\d+)/i)?.[1] || String(locationName).match(/route-(\d+)/i)?.[1];

  let x;
  let y;

  if (routeNumber) {
    const route = Number(routeNumber);
    const normalized = (route % 31) / 31;
    x = normalized;
    y = ((Math.floor(route / 31) % 7) + 0.5) / 7;
  } else {
    const idx = stableIndex + (hash % 997);
    x = halton(idx, 2);
    y = halton(idx, 3);
  }

  const jitterLat = (((hash >>> 8) % 1000) / 1000 - 0.5) * 0.08;
  const jitterLng = (((hash >>> 16) % 1000) / 1000 - 0.5) * 0.08;
  const lat = bounds.south + (bounds.north - bounds.south) * y + jitterLat;
  const lng = bounds.west + (bounds.east - bounds.west) * x + jitterLng;
  return [
    Number(clamp(lat, bounds.south, bounds.north).toFixed(5)),
    Number(clamp(lng, bounds.west, bounds.east).toFixed(5))
  ];
}

export function normalizeEncounter(raw, index = 0) {
  const region = raw.region && REGION_META[raw.region] ? raw.region : inferRegionFromText(`${raw.region || ''} ${raw.location || ''} ${raw.area || ''}`);
  const location = titleCase(raw.location || raw.place || raw.area || 'Unknown Location');
  const area = raw.area ? titleCase(raw.area) : '';
  const pokemon = String(raw.pokemon || '').toLowerCase();
  const method = titleCase(raw.method || 'Unknown');
  const keyBase = `${region}|${location}|${area || '-'}|${pokemon}|${method}|${raw.games || raw.game || ''}|${raw.level || ''}|${index}`;
  return {
    id: raw.id || `enc-${hashString(keyBase)}`,
    source: raw.source || 'Seed',
    pokemon,
    pokemonLabel: titleCase(pokemon),
    region,
    location,
    area,
    locationKey: `${region}|${location}|${area || location}`,
    method,
    rarity: raw.rarity || raw.chance || 'n/a',
    level: raw.level || raw.levels || 'n/a',
    games: raw.games || raw.game || 'n/a',
    generation: raw.generation || 'n/a',
    details: raw.details || '',
    dbUrl: raw.dbUrl || raw.db || dbLocationUrl(location, region),
    apiUrl: raw.apiUrl || '',
    sprite: raw.sprite || '',
    lat: raw.lat,
    lng: raw.lng,
    raw
  };
}

export function withCoordinates(encounters = []) {
  const locationIndex = new Map();
  return encounters.map((item, idx) => {
    const encounter = normalizeEncounter(item, idx);
    if (!locationIndex.has(encounter.locationKey)) {
      locationIndex.set(encounter.locationKey, locationIndex.size + 1);
    }
    const [lat, lng] = Number.isFinite(encounter.lat) && Number.isFinite(encounter.lng)
      ? [encounter.lat, encounter.lng]
      : coordinatesForLocation(`${encounter.location} ${encounter.area}`, encounter.region, locationIndex.get(encounter.locationKey));
    return { ...encounter, lat, lng };
  });
}

export function groupByLocation(encounters = []) {
  const map = new Map();
  encounters.forEach((encounter) => {
    const key = encounter.locationKey;
    if (!map.has(key)) {
      map.set(key, {
        key,
        region: encounter.region,
        location: encounter.location,
        area: encounter.area,
        lat: encounter.lat,
        lng: encounter.lng,
        dbUrl: encounter.dbUrl,
        encounters: [],
        pokemonNames: new Set(),
        methods: new Set(),
        games: new Set(),
        generations: new Set()
      });
    }
    const group = map.get(key);
    group.encounters.push(encounter);
    if (encounter.pokemon) group.pokemonNames.add(encounter.pokemonLabel || titleCase(encounter.pokemon));
    if (encounter.method) group.methods.add(encounter.method);
    if (encounter.games) group.games.add(encounter.games);
    if (encounter.generation) group.generations.add(encounter.generation);
  });
  return [...map.values()].map((group) => ({
    ...group,
    pokemonNames: [...group.pokemonNames].sort(),
    methods: [...group.methods].sort(),
    games: [...group.games].sort(),
    generations: [...group.generations].sort(),
    encounterCount: group.encounters.length
  }));
}
