# PokéRegion Spawn Map

React-Webanwendung mit räumlichem Bezug: Pokémon-Fundorte werden als Marker auf einer interaktiven Karte visualisiert. Die App ist für eine KI-basierte Abgabe vorbereitet und erfüllt die Kernanforderungen der Aufgabenstellung: API-Integration, Kartenintegration, Such-/Filterfunktion, Navigation und mindestens drei Views.

## Features

- **Home View** mit Projektbeschreibung und Datenstatus
- **Listen-/Suchseite** mit Suche nach Pokémon, Ort, Region, Generation, Spiel und Methode
- **Karten-/Detailseite** mit Leaflet-Karte, Markern, Popups, Fly-to-Auswahl und Detailpanel
- **Doku View** mit Kurzbeschreibung, APIs, Kartenbibliothek und Prompts
- **REST-API-Integration** über PokeAPI
- **PokémonDB-Ansatz** über Generator-Skript für Location-Seiten
- **Realweltliches Mapping** der Pokémon-Regionen auf ihre Inspirationsräume
- **Responsives Design** ohne Tailwind-Abhängigkeit

## Installation

```bash
npm install
npm run dev
```

Danach im Browser die lokale Vite-URL öffnen, meistens `http://localhost:5173`.

## Datenquellen

### PokeAPI live laden

In der App gibt es auf der Home-Seite den Button **„Alle PokeAPI-Fundorte laden“**. Dadurch werden PokeAPI-Location- und Location-Area-Daten dynamisch geladen, verarbeitet und in `localStorage` gecacht.

Alternativ kann eine JSON-Datei lokal erzeugt werden:

```bash
npm run data:pokeapi
```

Das erzeugt:

```text
public/data/pokeapi-encounters.json
```

### PokémonDB auslesen

PokémonDB stellt keine offizielle REST-API bereit, sondern Location-Seiten. Für die Abgabe ist deshalb ein Node-Skript enthalten, das die Location-Seiten ausliest und eine lokale JSON-Datei erzeugt:

```bash
npm run data:pokemondb
```

Das erzeugt:

```text
public/data/pokemondb-encounters.json
```

Beim nächsten Start lädt die App diese Datei automatisch, falls sie vorhanden ist.

> Hinweis: Bitte PokémonDB fair nutzen. Das Skript wartet zwischen Requests kurz und ist für ein Lern-/Abgabeprojekt gedacht.

## Projektstruktur

```text
poke-region-map-complete/
├── public/data/
│   └── .gitkeep
├── scripts/
│   ├── generate-pokeapi-cache.mjs
│   └── scrape-pokemondb.mjs
├── src/
│   ├── data/seedEncounters.js
│   ├── lib/geo.js
│   ├── lib/pokeapiLoader.js
│   ├── App.jsx
│   ├── main.jsx
│   └── styles.css
├── DOCUMENTATION.md
├── KI_PROMPTS.md
├── index.html
├── package.json
└── README.md
```

## Warum sind die Koordinaten thematisch?

Weder PokémonDB noch PokeAPI liefern offizielle GPS-Koordinaten zu Pokémon-Orten. Die App erzeugt deshalb stabile, deterministische Koordinaten innerhalb realer Inspirationsräume:

| Pokémon-Region | reale Geokulisse |
|---|---|
| Kanto | Kantō/Tokio, Japan |
| Johto | Kansai/Chūbu, Japan |
| Hoenn | Kyūshū, Japan |
| Sinnoh | Hokkaidō, Japan |
| Hisui | historisches Sinnoh/Hokkaidō |
| Unova | New York City / Umgebung |
| Kalos | Frankreich |
| Alola | Hawaii |
| Galar | Großbritannien |
| Paldea | Iberische Halbinsel |

Diese Koordinaten sind **nicht offiziell**, sondern eine thematische räumliche Visualisierung für die Aufgabenstellung.

## Build

```bash
npm run build
npm run preview
```

## Abgabe-Hinweis

Für die Abgabe kannst du Screenshots der Views, die `DOCUMENTATION.md` und die Datei `KI_PROMPTS.md` nutzen. Falls du eine große Datenbasis zeigen willst, führe vor der Präsentation `npm run data:pokemondb` oder `npm run data:pokeapi` aus.
