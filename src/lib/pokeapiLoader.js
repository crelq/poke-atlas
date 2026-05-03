import { POKEAPI_REGION_MAP, titleCase, inferRegionFromText, dbLocationUrl } from './geo.js';

const API_BASE = 'https://pokeapi.co/api/v2';

const VERSION_GENERATION = {
  red: 'Gen 1', blue: 'Gen 1', yellow: 'Gen 1',
  gold: 'Gen 2', silver: 'Gen 2', crystal: 'Gen 2',
  ruby: 'Gen 3', sapphire: 'Gen 3', emerald: 'Gen 3', firered: 'Gen 3', leafgreen: 'Gen 3',
  diamond: 'Gen 4', pearl: 'Gen 4', platinum: 'Gen 4', heartgold: 'Gen 4', soulsilver: 'Gen 4',
  black: 'Gen 5', white: 'Gen 5', 'black-2': 'Gen 5', 'white-2': 'Gen 5',
  x: 'Gen 6', y: 'Gen 6', 'omega-ruby': 'Gen 6', 'alpha-sapphire': 'Gen 6',
  sun: 'Gen 7', moon: 'Gen 7', 'ultra-sun': 'Gen 7', 'ultra-moon': 'Gen 7', 'lets-go-pikachu': 'Gen 7', 'lets-go-eevee': 'Gen 7',
  sword: 'Gen 8', shield: 'Gen 8', 'brilliant-diamond': 'Gen 8', 'shining-pearl': 'Gen 8', 'legends-arceus': 'Gen 8',
  scarlet: 'Gen 9', violet: 'Gen 9'
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchJson(url, retries = 2) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      return response.json();
    } catch (error) {
      lastError = error;
      await sleep(350 * (attempt + 1));
    }
  }
  throw lastError;
}

async function asyncPool(items, limit, worker) {
  const results = [];
  const executing = new Set();
  for (const item of items) {
    const promise = Promise.resolve().then(() => worker(item));
    results.push(promise);
    executing.add(promise);
    const clean = () => executing.delete(promise);
    promise.then(clean).catch(clean);
    if (executing.size >= limit) await Promise.race(executing);
  }
  return Promise.allSettled(results);
}

function compactText(values) {
  return [...new Set(values.filter(Boolean))].join(', ');
}

function levelText(details = []) {
  const levels = details
    .map((detail) => {
      if (Number.isFinite(detail.min_level) && Number.isFinite(detail.max_level)) {
        return detail.min_level === detail.max_level ? `${detail.min_level}` : `${detail.min_level}-${detail.max_level}`;
      }
      return '';
    })
    .filter(Boolean);
  return compactText(levels) || 'n/a';
}

function methodText(details = []) {
  return compactText(details.map((detail) => titleCase(detail.method?.name || '')) || []) || 'Unknown';
}

function conditionText(details = []) {
  const conditions = details.flatMap((detail) => detail.condition_values || []).map((entry) => titleCase(entry.name));
  return compactText(conditions);
}

function chanceText(versionDetail, details = []) {
  if (Number.isFinite(versionDetail.max_chance)) return `${versionDetail.max_chance}%`;
  const chances = details.map((detail) => detail.chance).filter(Number.isFinite);
  if (chances.length) return `${Math.max(...chances)}%`;
  return 'n/a';
}

export async function loadAllPokeApiEncounters({ onProgress } = {}) {
  onProgress?.({ phase: 'locations', message: 'Lade Location-Liste von PokeAPI...', done: 0, total: 0 });
  const list = await fetchJson(`${API_BASE}/location?limit=10000&offset=0`);
  const locations = list.results || [];
  const encounters = [];
  let finishedLocations = 0;
  let finishedAreas = 0;
  let totalAreas = 0;

  await asyncPool(locations, 6, async (locationResource) => {
    const locationData = await fetchJson(locationResource.url);
    const region = POKEAPI_REGION_MAP[locationData.region?.name] || inferRegionFromText(`${locationData.name} ${locationData.region?.name || ''}`);
    const locationLabel = titleCase(locationData.name.replace(new RegExp(`^${locationData.region?.name || ''}-`), ''));
    const areaResources = locationData.areas || [];
    totalAreas += areaResources.length;
    finishedLocations += 1;
    onProgress?.({
      phase: 'areas',
      message: `Locations: ${finishedLocations}/${locations.length} · Areas: ${finishedAreas}/${Math.max(totalAreas, 1)}`,
      done: finishedLocations,
      total: locations.length
    });

    for (const areaResource of areaResources) {
      try {
        const areaData = await fetchJson(areaResource.url);
        finishedAreas += 1;
        for (const pokemonEncounter of areaData.pokemon_encounters || []) {
          const pokemonName = pokemonEncounter.pokemon?.name;
          for (const versionDetail of pokemonEncounter.version_details || []) {
            const details = versionDetail.encounter_details || [];
            encounters.push({
              source: 'PokeAPI live',
              pokemon: pokemonName,
              region,
              location: locationLabel,
              area: titleCase(areaData.name.replace(`${locationData.name}-`, '')),
              method: methodText(details),
              rarity: chanceText(versionDetail, details),
              level: levelText(details),
              games: titleCase(versionDetail.version?.name || 'unknown'),
              generation: VERSION_GENERATION[versionDetail.version?.name] || 'n/a',
              details: conditionText(details),
              apiUrl: areaResource.url,
              dbUrl: dbLocationUrl(locationLabel, region)
            });
          }
        }
        if (finishedAreas % 25 === 0) {
          onProgress?.({
            phase: 'areas',
            message: `Areas: ${finishedAreas}/${Math.max(totalAreas, finishedAreas)} · Begegnungen: ${encounters.length}`,
            done: finishedAreas,
            total: Math.max(totalAreas, finishedAreas)
          });
        }
      } catch (error) {
        console.warn('Area konnte nicht geladen werden:', areaResource.url, error);
      }
    }
  });

  const usable = encounters.filter((item) => item.pokemon && item.region !== 'Unknown');
  onProgress?.({ phase: 'done', message: `${usable.length} Encounter geladen.`, done: usable.length, total: usable.length });
  return usable;
}

export async function fetchPokemonDetails(name) {
  return fetchJson(`${API_BASE}/pokemon/${String(name).toLowerCase()}`);
}

export const cacheKey = 'poke-region-map:v2:encounters';

export function readEncounterCache() {
  try {
    const raw = localStorage.getItem(cacheKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed?.encounters)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeEncounterCache(encounters) {
  try {
    localStorage.setItem(cacheKey, JSON.stringify({ savedAt: new Date().toISOString(), encounters }));
  } catch (error) {
    console.warn('Cache konnte nicht gespeichert werden:', error);
  }
}

export function clearEncounterCache() {
  localStorage.removeItem(cacheKey);
}
