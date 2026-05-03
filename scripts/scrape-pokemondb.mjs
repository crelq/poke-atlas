import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';
import { inferRegionFromText, titleCase, dbLocationUrl } from '../src/lib/geo.js';

const BASE = 'https://pokemondb.net';
const START = `${BASE}/location`;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(__dirname, '..', 'public', 'data');
const outFile = path.join(outDir, 'pokemondb-encounters.json');

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchHtml(url, retries = 2) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: {
          'user-agent': 'Mozilla/5.0 (educational React project; contact: student project)'
        }
      });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      return response.text();
    } catch (error) {
      lastError = error;
      await wait(500 * (attempt + 1));
    }
  }
  throw lastError;
}

function extractLocationLinks(html) {
  const $ = cheerio.load(html);
  const links = [];
  const seen = new Set();
  $('main a[href^="/location/"]').each((_, element) => {
    const href = $(element).attr('href');
    const label = $(element).text().trim();
    if (!href || href === '/location' || href.includes('#')) return;
    const url = `${BASE}${href}`;
    if (seen.has(url)) return;
    seen.add(url);
    links.push({ url, label, slug: href.split('/').pop(), regionHint: inferRegionFromText(`${href} ${label}`) });
  });
  return links;
}

function textWithoutImages($, element) {
  const clone = $(element).clone();
  clone.find('img').each((_, img) => {
    const alt = $(img).attr('alt') || '';
    $(img).replaceWith(` ${alt.replace(/^Image:\s*/i, '')} `);
  });
  return clone.text().replace(/\s+/g, ' ').trim();
}

function extractRarity(text) {
  const percent = text.match(/\b\d{1,3}%\b/);
  if (percent) return percent[0];
  const words = ['Common', 'Uncommon', 'Rare', 'Very rare', 'Limited', 'Only one', 'Special', 'Legendary', 'Mythical'];
  return words.find((word) => new RegExp(`\\b${word}\\b`, 'i').test(text)) || 'n/a';
}

function extractLevel(text) {
  const ranges = [...text.matchAll(/\b(?:Lv\.?\s*)?(\d{1,3})(?:\s*-\s*(\d{1,3}))?\b/g)]
    .map((match) => match[2] ? `${match[1]}-${match[2]}` : match[1])
    .filter((value) => Number(value.split('-')[0]) <= 100);
  return ranges.at(-1) || 'n/a';
}

function generationLabel(heading = '') {
  const number = heading.match(/Generation\s+(\d+)/i)?.[1];
  return number ? `Gen ${number}` : heading || 'n/a';
}

function scrapeLocationPage(html, fallback) {
  const $ = cheerio.load(html);
  const h1 = $('main h1').first().text().trim();
  const titleMatch = h1.match(/^(.+?),\s*([A-Za-z]+)\s*\(location\)/);
  const location = titleMatch ? titleCase(titleMatch[1]) : titleCase(fallback.label || fallback.slug);
  const region = titleMatch ? titleCase(titleMatch[2]) : fallback.regionHint;
  const encounters = [];
  let currentGeneration = 'n/a';
  let currentMethod = 'Unknown';

  $('main').find('h2, h3, table').each((_, element) => {
    const tag = element.tagName?.toLowerCase();
    if (tag === 'h2') {
      currentGeneration = generationLabel($(element).text().trim());
      return;
    }
    if (tag === 'h3') {
      currentMethod = titleCase($(element).text().trim() || 'Unknown');
      return;
    }
    if (tag !== 'table') return;

    $(element).find('tbody tr, tr').each((__, row) => {
      const pokemonLink = $(row).find('a[href^="/pokedex/"]').first();
      if (!pokemonLink.length) return;
      const pokemon = pokemonLink.attr('href').split('/').pop();
      const rowText = textWithoutImages($, row);
      const cells = $(row).find('td').map((___, cell) => textWithoutImages($, cell)).get().filter(Boolean);
      encounters.push({
        source: 'PokémonDB scrape',
        pokemon,
        region,
        location,
        area: '',
        method: currentMethod,
        rarity: extractRarity(rowText),
        level: extractLevel(rowText),
        games: cells.slice(1, 3).join(' · ') || 'n/a',
        generation: currentGeneration,
        details: rowText,
        dbUrl: dbLocationUrl(location, region)
      });
    });
  });

  return encounters;
}

await fs.mkdir(outDir, { recursive: true });
console.log(`Lade PokémonDB Location-Index: ${START}`);
const indexHtml = await fetchHtml(START);
const links = extractLocationLinks(indexHtml);
console.log(`${links.length} Location-Seiten gefunden.`);
console.log('Hinweis: Bitte PokémonDB fair nutzen; das Skript wartet kurz zwischen Requests.');

const encounters = [];
let done = 0;
for (const link of links) {
  try {
    const html = await fetchHtml(link.url);
    const pageEncounters = scrapeLocationPage(html, link);
    encounters.push(...pageEncounters);
    done += 1;
    process.stdout.write(`\r${done}/${links.length} Seiten · ${encounters.length} Encounter`.padEnd(90, ' '));
    await wait(260);
  } catch (error) {
    console.warn(`\nÜbersprungen: ${link.url} (${error.message})`);
  }
}
process.stdout.write('\n');

await fs.writeFile(outFile, JSON.stringify({
  generatedAt: new Date().toISOString(),
  source: START,
  note: 'Automatisch generierte Daten aus PokémonDB Location-Seiten. Koordinaten berechnet die App clientseitig.',
  encounters
}, null, 2));

console.log(`Fertig: ${encounters.length} Encounter gespeichert in ${path.relative(process.cwd(), outFile)}`);
