import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadAllPokeApiEncounters } from '../src/lib/pokeapiLoader.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(__dirname, '..', 'public', 'data');
const outFile = path.join(outDir, 'pokeapi-encounters.json');

await fs.mkdir(outDir, { recursive: true });

console.log('Lade alle PokeAPI Location-Area-Encounter. Das kann je nach Verbindung einige Minuten dauern.');
const startedAt = Date.now();
const encounters = await loadAllPokeApiEncounters({
  onProgress: (progress) => {
    if (progress.message) process.stdout.write(`\r${progress.message.padEnd(90, ' ')}`);
  }
});
process.stdout.write('\n');

await fs.writeFile(outFile, JSON.stringify({
  generatedAt: new Date().toISOString(),
  source: 'https://pokeapi.co/api/v2',
  note: 'Automatisch generierte Location-Area Encounter aus PokeAPI. Koordinaten berechnet die App clientseitig.',
  encounters
}, null, 2));

console.log(`Fertig: ${encounters.length} Encounter gespeichert in ${path.relative(process.cwd(), outFile)}`);
console.log(`Dauer: ${Math.round((Date.now() - startedAt) / 1000)} Sekunden`);
