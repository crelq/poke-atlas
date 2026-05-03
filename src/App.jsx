import React, { useEffect, useMemo, useState } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import {
  BookOpen,
  Database,
  ExternalLink,
  Filter,
  Home,
  Loader2,
  MapPin,
  Navigation,
  RefreshCcw,
  Search,
  Sparkles,
  Trash2
} from 'lucide-react';
import { seedEncounters } from './data/seedEncounters.js';
import {
  REGION_META,
  REGION_ORDER,
  groupByLocation,
  titleCase,
  withCoordinates
} from './lib/geo.js';
import {
  clearEncounterCache,
  fetchPokemonDetails,
  loadAllPokeApiEncounters,
  readEncounterCache,
  writeEncounterCache
} from './lib/pokeapiLoader.js';

const defaultIcon = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const selectedIcon = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [34, 55],
  iconAnchor: [17, 55],
  popupAnchor: [1, -45],
  shadowSize: [41, 41]
});

const NAV_ITEMS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'search', label: 'Suche & Liste', icon: Search },
  { id: 'map', label: 'Karte & Details', icon: MapPin },
  { id: 'docs', label: 'Doku', icon: BookOpen }
];

const paletteClass = {
  red: 'tag-red',
  amber: 'tag-amber',
  green: 'tag-green',
  sky: 'tag-sky',
  slate: 'tag-slate',
  violet: 'tag-violet',
  orange: 'tag-orange',
  indigo: 'tag-indigo',
  stone: 'tag-stone',
  rose: 'tag-rose',
  gray: 'tag-gray'
};

function formatCount(number) {
  return new Intl.NumberFormat('de-DE').format(number || 0);
}

function uniqueSorted(values) {
  return [...new Set(values.filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b)));
}

function Header({ view, setView }) {
  return (
    <header className="app-header">
      <button className="brand" onClick={() => setView('home')}>
        <span className="brand-icon"><Sparkles size={22} /></span>
        <span>
          <strong>PokéRegion Spawn Map</strong>
          <small>Pokémon-Fundorte auf realer Geokulisse</small>
        </span>
      </button>
      <nav className="nav-tabs" aria-label="Hauptnavigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              className={view === item.id ? 'nav-tab active' : 'nav-tab'}
              onClick={() => setView(item.id)}
            >
              <Icon size={16} />
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}

function StatCard({ label, value, helper }) {
  return (
    <article className="stat-card">
      <p>{label}</p>
      <strong>{value}</strong>
      {helper && <small>{helper}</small>}
    </article>
  );
}

function DataToolbar({ dataState, onLoadLive, onClearCache, liveLoading, liveProgress }) {
  return (
    <section className="data-toolbar">
      <div>
        <p className="eyebrow"><Database size={14} /> Datenquelle</p>
        <h2>{dataState.label}</h2>
        <p>{dataState.description}</p>
        {liveProgress?.message && <p className="progress-text">{liveProgress.message}</p>}
      </div>
      <div className="toolbar-actions">
        <button className="button primary" onClick={onLoadLive} disabled={liveLoading}>
          {liveLoading ? <Loader2 className="spin" size={18} /> : <RefreshCcw size={18} />}
          Alle PokeAPI-Fundorte laden
        </button>
        <button className="button ghost" onClick={onClearCache} disabled={liveLoading}>
          <Trash2 size={18} /> Cache löschen
        </button>
      </div>
    </section>
  );
}

function HomeView({ setView, stats, dataState, onLoadLive, onClearCache, liveLoading, liveProgress }) {
  return (
    <main className="page-grid home-grid">
      <section className="hero-card">
        <span className="pill">React · REST API · Leaflet · OpenStreetMap</span>
        <h1>Mappe fangbare Pokémon nach Region, Ort und Methode.</h1>
        <p>
          Die App verbindet Pokémon-Fundorte mit einer interaktiven Karte. PokémonDB dient als
          Location-Referenz, PokeAPI liefert die dynamisch ladbaren REST-Daten. Da weder PokémonDB
          noch PokeAPI echte GPS-Koordinaten für die Spielwelt liefern, werden die Orte thematisch
          auf die realen Inspirationsräume der Regionen gemappt.
        </p>
        <div className="hero-actions">
          <button className="button light" onClick={() => setView('search')}>Zur Suche</button>
          <button className="button dark" onClick={() => setView('map')}>Karte öffnen</button>
        </div>
      </section>

      <section className="stat-grid">
        <StatCard label="Encounter" value={formatCount(stats.encounters)} helper="Pokémon × Ort × Spiel/Methode" />
        <StatCard label="Locations" value={formatCount(stats.locations)} helper="aggregierte Marker" />
        <StatCard label="Regionen" value={formatCount(stats.regions)} helper="thematische Kartenräume" />
        <StatCard label="Pokémon" value={formatCount(stats.pokemon)} helper="eindeutige Namen" />
      </section>

      <DataToolbar
        dataState={dataState}
        onLoadLive={onLoadLive}
        onClearCache={onClearCache}
        liveLoading={liveLoading}
        liveProgress={liveProgress}
      />

      <section className="info-grid">
        {REGION_ORDER.map((region) => {
          const meta = REGION_META[region];
          return (
            <article className="region-card" key={region}>
              <span className={`tag ${paletteClass[meta.palette]}`}>{region}</span>
              <h3>{meta.inspiration}</h3>
              <p>{meta.note}</p>
            </article>
          );
        })}
      </section>
    </main>
  );
}

function FilterPanel({ filters, setFilters, options }) {
  return (
    <section className="filter-panel">
      <label className="search-field">
        <Search size={18} />
        <input
          value={filters.query}
          onChange={(event) => setFilters((prev) => ({ ...prev, query: event.target.value }))}
          placeholder="Pokémon, Ort, Area, Spiel oder Methode suchen..."
        />
      </label>

      <label>
        <span>Region</span>
        <select value={filters.region} onChange={(event) => setFilters((prev) => ({ ...prev, region: event.target.value }))}>
          <option value="all">Alle Regionen</option>
          {REGION_ORDER.map((region) => <option key={region} value={region}>{region}</option>)}
        </select>
      </label>

      <label>
        <span>Methode</span>
        <select value={filters.method} onChange={(event) => setFilters((prev) => ({ ...prev, method: event.target.value }))}>
          <option value="all">Alle Methoden</option>
          {options.methods.map((method) => <option key={method} value={method}>{method}</option>)}
        </select>
      </label>

      <label>
        <span>Generation</span>
        <select value={filters.generation} onChange={(event) => setFilters((prev) => ({ ...prev, generation: event.target.value }))}>
          <option value="all">Alle Generationen</option>
          {options.generations.map((generation) => <option key={generation} value={generation}>{generation}</option>)}
        </select>
      </label>
    </section>
  );
}

function EncounterRow({ encounter, selected, onSelect }) {
  const meta = REGION_META[encounter.region] || REGION_META.Unknown;
  return (
    <button className={selected ? 'encounter-row selected' : 'encounter-row'} onClick={() => onSelect(encounter)}>
      <span className={`tag ${paletteClass[meta.palette]}`}>{encounter.region}</span>
      <span className="enc-main">
        <strong>{encounter.pokemonLabel}</strong>
        <small>{encounter.location}{encounter.area ? ` · ${encounter.area}` : ''}</small>
      </span>
      <span className="enc-meta">
        <strong>{encounter.method}</strong>
        <small>{encounter.games} · {encounter.level}</small>
      </span>
    </button>
  );
}

function SearchView({ filteredEncounters, filters, setFilters, options, selectedEncounter, onSelectEncounter, setView, stats }) {
  const visible = filteredEncounters.slice(0, 450);
  return (
    <main className="page-grid">
      <section className="page-title">
        <p className="eyebrow"><Filter size={14} /> Listen- und Suchseite</p>
        <h1>Fangbare Pokémon suchen</h1>
        <p>
          Wähle ein Pokémon oder einen Ort aus. Danach springt die Kartenansicht zum passenden Marker
          und zeigt alle Begegnungen an dieser Location.
        </p>
      </section>

      <FilterPanel filters={filters} setFilters={setFilters} options={options} />

      <section className="result-header">
        <div>
          <strong>{formatCount(filteredEncounters.length)} Encounter</strong>
          <span> · {formatCount(stats.filteredLocations)} Locations</span>
        </div>
        {filteredEncounters.length > visible.length && (
          <span>Aus Performance-Gründen werden die ersten {visible.length} Treffer angezeigt.</span>
        )}
      </section>

      <section className="encounter-list">
        {visible.map((encounter) => (
          <EncounterRow
            key={encounter.id}
            encounter={encounter}
            selected={selectedEncounter?.id === encounter.id}
            onSelect={(item) => {
              onSelectEncounter(item);
              setView('map');
            }}
          />
        ))}
        {!visible.length && <p className="empty-state">Keine Treffer für diese Filter.</p>}
      </section>
    </main>
  );
}

function MapAutoFocus({ selectedGroup, activeRegion }) {
  const map = useMap();
  useEffect(() => {
    if (selectedGroup) {
      map.flyTo([selectedGroup.lat, selectedGroup.lng], 10, { duration: 0.8 });
      return;
    }
    const meta = REGION_META[activeRegion] || REGION_META.Kanto;
    map.flyTo(meta.center, meta.zoom, { duration: 0.8 });
  }, [selectedGroup, activeRegion, map]);
  return null;
}

function PokemonDetailCard({ selectedEncounter }) {
  const [detail, setDetail] = useState(null);
  const [status, setStatus] = useState('idle');

  useEffect(() => {
    if (!selectedEncounter?.pokemon) {
      setDetail(null);
      setStatus('idle');
      return;
    }
    let alive = true;
    async function run() {
      setStatus('loading');
      setDetail(null);
      try {
        const data = await fetchPokemonDetails(selectedEncounter.pokemon);
        if (!alive) return;
        setDetail(data);
        setStatus('success');
      } catch (error) {
        if (!alive) return;
        setStatus('error');
      }
    }
    run();
    return () => {
      alive = false;
    };
  }, [selectedEncounter?.pokemon]);

  if (!selectedEncounter) {
    return (
      <article className="detail-card muted">
        <h3>Kein einzelnes Pokémon ausgewählt</h3>
        <p>Klicke in der Liste oder in einer Location auf einen Pokémon-Eintrag.</p>
      </article>
    );
  }

  return (
    <article className="detail-card pokemon-card">
      <div>
        <p className="eyebrow">PokeAPI Detaildaten</p>
        <h3>{selectedEncounter.pokemonLabel}</h3>
        <p>{selectedEncounter.location}{selectedEncounter.area ? ` · ${selectedEncounter.area}` : ''}</p>
      </div>
      {status === 'loading' && <Loader2 className="spin" />}
      {status === 'error' && <p className="error-text">PokeAPI-Details konnten nicht geladen werden.</p>}
      {status === 'success' && detail && (
        <div className="pokemon-detail-grid">
          <img src={detail.sprites?.front_default} alt={selectedEncounter.pokemonLabel} />
          <div>
            <p><strong>Pokédex-ID:</strong> #{detail.id}</p>
            <p><strong>Typ:</strong> {detail.types?.map((item) => titleCase(item.type.name)).join(', ')}</p>
            <p><strong>Größe:</strong> {detail.height / 10} m</p>
            <p><strong>Gewicht:</strong> {detail.weight / 10} kg</p>
          </div>
        </div>
      )}
    </article>
  );
}

function LocationDetails({ selectedGroup, selectedEncounter, onSelectEncounter }) {
  if (!selectedGroup) {
    return (
      <section className="detail-panel">
        <h2>Keine Location ausgewählt</h2>
        <p>Wähle einen Marker oder einen Listeneintrag aus.</p>
      </section>
    );
  }

  const sample = selectedGroup.encounters.slice(0, 120);
  const uniquePokemon = selectedGroup.pokemonNames.length;

  return (
    <section className="detail-panel">
      <div className="detail-head">
        <div>
          <p className="eyebrow"><MapPin size={14} /> {selectedGroup.region}</p>
          <h2>{selectedGroup.location}</h2>
          {selectedGroup.area && <p>{selectedGroup.area}</p>}
        </div>
        <a className="button ghost compact" href={selectedGroup.dbUrl} target="_blank" rel="noreferrer">
          PokémonDB <ExternalLink size={15} />
        </a>
      </div>

      <div className="mini-stat-row">
        <StatCard label="Pokémon" value={formatCount(uniquePokemon)} />
        <StatCard label="Encounter" value={formatCount(selectedGroup.encounterCount)} />
        <StatCard label="Methoden" value={formatCount(selectedGroup.methods.length)} />
      </div>

      <PokemonDetailCard selectedEncounter={selectedEncounter} />

      <div className="location-encounters">
        <h3>Begegnungen an dieser Location</h3>
        {sample.map((encounter) => (
          <button
            key={encounter.id}
            className={selectedEncounter?.id === encounter.id ? 'mini-enc selected' : 'mini-enc'}
            onClick={() => onSelectEncounter(encounter)}
          >
            <strong>{encounter.pokemonLabel}</strong>
            <span>{encounter.method} · {encounter.rarity} · Lv. {encounter.level}</span>
            <small>{encounter.games} {encounter.details ? `· ${encounter.details}` : ''}</small>
          </button>
        ))}
        {selectedGroup.encounters.length > sample.length && (
          <p className="muted-text">Weitere {formatCount(selectedGroup.encounters.length - sample.length)} Einträge sind über die Suche auffindbar.</p>
        )}
      </div>
    </section>
  );
}

function MapView({ filteredGroups, filteredEncounters, selectedGroup, selectedEncounter, onSelectGroup, onSelectEncounter, filters, setFilters, options }) {
  const activeRegion = filters.region !== 'all' ? filters.region : selectedGroup?.region || 'Kanto';
  const center = selectedGroup ? [selectedGroup.lat, selectedGroup.lng] : (REGION_META[activeRegion] || REGION_META.Kanto).center;
  const zoom = selectedGroup ? 10 : (REGION_META[activeRegion] || REGION_META.Kanto).zoom;

  return (
    <main className="map-page">
      <section className="page-title padded">
        <p className="eyebrow"><Navigation size={14} /> Karten- und Detailseite</p>
        <h1>Interaktive Spawn Map</h1>
        <p>Jeder Marker steht für eine Location/Area und bündelt die dort fangbaren Pokémon.</p>
      </section>

      <div className="map-layout">
        <aside className="map-sidebar">
          <FilterPanel filters={filters} setFilters={setFilters} options={options} />
          <div className="result-header stacked">
            <strong>{formatCount(filteredGroups.length)} Marker</strong>
            <span>{formatCount(filteredEncounters.length)} Encounter im aktuellen Filter</span>
          </div>
          <div className="location-list">
            {filteredGroups.slice(0, 120).map((group) => (
              <button
                key={group.key}
                className={selectedGroup?.key === group.key ? 'location-row selected' : 'location-row'}
                onClick={() => {
                  onSelectGroup(group);
                  onSelectEncounter(group.encounters[0]);
                }}
              >
                <span className={`tag ${paletteClass[(REGION_META[group.region] || REGION_META.Unknown).palette]}`}>{group.region}</span>
                <strong>{group.location}</strong>
                {group.area && <small>{group.area}</small>}
                <span>{formatCount(group.pokemonNames.length)} Pokémon · {formatCount(group.encounterCount)} Encounter</span>
              </button>
            ))}
          </div>
        </aside>

        <section className="map-and-detail">
          <div className="map-shell">
            <MapContainer center={center} zoom={zoom} scrollWheelZoom className="leaflet-map">
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <MapAutoFocus selectedGroup={selectedGroup} activeRegion={activeRegion} />
              {filteredGroups.map((group) => (
                <Marker
                  key={group.key}
                  position={[group.lat, group.lng]}
                  icon={selectedGroup?.key === group.key ? selectedIcon : defaultIcon}
                  eventHandlers={{ click: () => {
                    onSelectGroup(group);
                    onSelectEncounter(group.encounters[0]);
                  } }}
                >
                  <Popup>
                    <strong>{group.location}</strong><br />
                    {group.area ? <>{group.area}<br /></> : null}
                    {group.region}<br />
                    {formatCount(group.pokemonNames.length)} Pokémon · {formatCount(group.encounterCount)} Encounter
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
          <LocationDetails selectedGroup={selectedGroup} selectedEncounter={selectedEncounter} onSelectEncounter={onSelectEncounter} />
        </section>
      </div>
    </main>
  );
}

function DocsView({ dataState, stats }) {
  return (
    <main className="docs-page">
      <article className="doc-card">
        <p className="eyebrow"><BookOpen size={14} /> Dokumentation</p>
        <h1>PokéRegion Spawn Map</h1>

        <h2>1. Beschreibung der Anwendung</h2>
        <p>
          Die Anwendung visualisiert Pokémon-Fundorte auf einer interaktiven Karte. Nutzer*innen können
          Pokémon nach Name, Region, Ort, Fangmethode, Spiel und Generation suchen. Wird ein Eintrag
          ausgewählt, springt die Karte zum zugehörigen Marker und zeigt Details zur Location sowie
          zusätzliche Pokémon-Daten an.
        </p>

        <h2>2. Verwendete APIs und Datenquellen</h2>
        <p>
          Als externes REST-API wird PokeAPI genutzt. Die App ruft Pokémon-Details über
          <code>/api/v2/pokemon/:name</code> ab und kann über den Button „Alle PokeAPI-Fundorte laden“
          zusätzlich Location- und Location-Area-Daten dynamisch laden. PokémonDB dient als fachliche
          Referenz für Location-Seiten, Fangmethoden und die Struktur der Regionen. Für PokémonDB liegt
          zusätzlich ein Node-Skript bei, das daraus eine lokale JSON-Datei erzeugen kann.
        </p>

        <h2>3. Kartenbibliothek</h2>
        <p>
          Die Karte ist mit Leaflet und react-leaflet umgesetzt. Als Kartenkacheln werden OpenStreetMap
          Tiles genutzt. Da die Pokémon-Quellen keine offiziellen GPS-Koordinaten für Spielorte liefern,
          werden die Locations deterministisch in reale Inspirationsräume projiziert: Kanto nach Kantō,
          Johto nach Kansai/Chūbu, Hoenn nach Kyūshū, Sinnoh/Hisui nach Hokkaidō, Unova nach New York,
          Kalos nach Frankreich, Alola nach Hawaii, Galar nach Großbritannien und Paldea auf die
          Iberische Halbinsel.
        </p>

        <h2>4. Views und Navigation</h2>
        <p>
          Die App enthält Home, Suche & Liste, Karte & Details sowie diese Dokumentationsseite. Die
          Navigation ist oben als klarer Header umgesetzt. Die Suchseite und Kartenansicht teilen sich
          dieselben Filter, damit Auswahl und Marker logisch miteinander verbunden sind.
        </p>

        <h2>5. Aktueller Datenstand</h2>
        <ul>
          <li>Datenquelle: {dataState.label}</li>
          <li>Encounter: {formatCount(stats.encounters)}</li>
          <li>Locations/Marker: {formatCount(stats.locations)}</li>
          <li>Eindeutige Pokémon: {formatCount(stats.pokemon)}</li>
        </ul>

        <h2>6. Dokumentierte KI-Prompts</h2>
        <ol>
          <li>„Erstelle eine React-Webanwendung über Pokémon-Spawn-Locations mit räumlichem Bezug.“</li>
          <li>„Nutze PokémonDB als Location-Referenz und PokeAPI als externes REST-API.“</li>
          <li>„Baue mindestens drei Views: Home, Such-/Listenansicht, Karten-/Detailansicht.“</li>
          <li>„Mappe Pokémon-Regionen thematisch auf reale Geokulissen wie Japan, Hawaii, Frankreich und UK.“</li>
          <li>„Ergänze ein Skript, das PokémonDB-Location-Seiten in eine lokale JSON-Datei umwandeln kann.“</li>
          <li>„Erstelle eine responsive Benutzeroberfläche mit Filter, Markern, Popups und API-Details.“</li>
        </ol>
      </article>
    </main>
  );
}

function useEncounterData() {
  const [rawEncounters, setRawEncounters] = useState(seedEncounters);
  const [dataState, setDataState] = useState({
    label: 'Seed-Datensatz',
    description: 'Kleiner kuratierter Startdatensatz, damit die App sofort funktioniert.'
  });
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveProgress, setLiveProgress] = useState(null);

  useEffect(() => {
    const cached = readEncounterCache();
    if (cached?.encounters?.length) {
      setRawEncounters(cached.encounters);
      setDataState({
        label: 'Lokaler PokeAPI-Cache',
        description: `Geladen aus localStorage, gespeichert am ${new Date(cached.savedAt).toLocaleString('de-DE')}.`
      });
      return;
    }

    async function tryGeneratedFile() {
      const candidates = [
        {
          url: '/data/pokemondb-encounters.json',
          label: 'Generierte PokémonDB-JSON',
          description: 'Geladen aus public/data/pokemondb-encounters.json. Diese Datei entsteht mit npm run data:pokemondb.'
        },
        {
          url: '/data/pokeapi-encounters.json',
          label: 'Generierte PokeAPI-JSON',
          description: 'Geladen aus public/data/pokeapi-encounters.json. Diese Datei entsteht mit npm run data:pokeapi.'
        }
      ];

      for (const candidate of candidates) {
        try {
          const response = await fetch(candidate.url, { cache: 'no-store' });
          if (!response.ok) continue;
          const json = await response.json();
          const data = Array.isArray(json) ? json : json.encounters;
          if (Array.isArray(data) && data.length) {
            setRawEncounters(data);
            setDataState({ label: candidate.label, description: candidate.description });
            return;
          }
        } catch {
          // Nächsten Kandidaten versuchen.
        }
      }
    }

    tryGeneratedFile();
  }, []);

  async function loadLive() {
    setLiveLoading(true);
    setLiveProgress({ phase: 'start', message: 'Starte Live-Ladevorgang...', done: 0, total: 0 });
    try {
      const live = await loadAllPokeApiEncounters({ onProgress: setLiveProgress });
      if (live.length) {
        setRawEncounters(live);
        writeEncounterCache(live);
        setDataState({
          label: 'PokeAPI Live-Daten',
          description: 'Alle geladenen PokeAPI Location-Area-Encounter wurden gecacht und in der App verarbeitet.'
        });
      }
    } catch (error) {
      setLiveProgress({ phase: 'error', message: `Fehler beim Laden: ${error.message}`, done: 0, total: 0 });
    } finally {
      setLiveLoading(false);
    }
  }

  function clearCacheAndReset() {
    clearEncounterCache();
    setRawEncounters(seedEncounters);
    setDataState({
      label: 'Seed-Datensatz',
      description: 'Cache gelöscht. Die App nutzt wieder den kuratierten Startdatensatz.'
    });
    setLiveProgress(null);
  }

  return { rawEncounters, dataState, liveLoading, liveProgress, loadLive, clearCacheAndReset };
}

export default function App() {
  const [view, setView] = useState('home');
  const [filters, setFilters] = useState({ query: '', region: 'all', method: 'all', generation: 'all' });
  const [selectedLocationKey, setSelectedLocationKey] = useState('');
  const [selectedEncounterId, setSelectedEncounterId] = useState('');
  const { rawEncounters, dataState, liveLoading, liveProgress, loadLive, clearCacheAndReset } = useEncounterData();

  const encounters = useMemo(() => withCoordinates(rawEncounters), [rawEncounters]);

  const options = useMemo(() => ({
    methods: uniqueSorted(encounters.flatMap((item) => String(item.method || '').split(',').map((part) => part.trim()))).filter((item) => item && item !== 'Unknown'),
    generations: uniqueSorted(encounters.map((item) => item.generation)).filter((item) => item !== 'n/a')
  }), [encounters]);

  const filteredEncounters = useMemo(() => {
    const query = filters.query.trim().toLowerCase();
    return encounters.filter((item) => {
      const haystack = `${item.pokemon} ${item.pokemonLabel} ${item.location} ${item.area} ${item.region} ${item.method} ${item.games} ${item.generation} ${item.details}`.toLowerCase();
      const matchesQuery = !query || haystack.includes(query);
      const matchesRegion = filters.region === 'all' || item.region === filters.region;
      const matchesMethod = filters.method === 'all' || String(item.method).includes(filters.method);
      const matchesGeneration = filters.generation === 'all' || item.generation === filters.generation;
      return matchesQuery && matchesRegion && matchesMethod && matchesGeneration;
    });
  }, [encounters, filters]);

  const filteredGroups = useMemo(() => groupByLocation(filteredEncounters), [filteredEncounters]);
  const allGroups = useMemo(() => groupByLocation(encounters), [encounters]);

  const selectedGroup = useMemo(() => {
    if (!filteredGroups.length) return null;
    return filteredGroups.find((group) => group.key === selectedLocationKey) || filteredGroups[0];
  }, [filteredGroups, selectedLocationKey]);

  const selectedEncounter = useMemo(() => {
    if (!selectedGroup) return null;
    return selectedGroup.encounters.find((item) => item.id === selectedEncounterId) || selectedGroup.encounters[0];
  }, [selectedGroup, selectedEncounterId]);

  useEffect(() => {
    if (filteredGroups.length && !filteredGroups.some((group) => group.key === selectedLocationKey)) {
      setSelectedLocationKey(filteredGroups[0].key);
    }
  }, [filteredGroups, selectedLocationKey]);

  function selectEncounter(encounter) {
    setSelectedEncounterId(encounter.id);
    setSelectedLocationKey(encounter.locationKey);
  }

  function selectGroup(group) {
    setSelectedLocationKey(group.key);
    if (group.encounters[0]) setSelectedEncounterId(group.encounters[0].id);
  }

  const stats = useMemo(() => ({
    encounters: encounters.length,
    locations: allGroups.length,
    filteredLocations: filteredGroups.length,
    regions: uniqueSorted(encounters.map((item) => item.region)).length,
    pokemon: uniqueSorted(encounters.map((item) => item.pokemon)).length
  }), [encounters, allGroups.length, filteredGroups.length]);

  return (
    <div className="app-shell">
      <Header view={view} setView={setView} />
      {view === 'home' && (
        <HomeView
          setView={setView}
          stats={stats}
          dataState={dataState}
          onLoadLive={loadLive}
          onClearCache={clearCacheAndReset}
          liveLoading={liveLoading}
          liveProgress={liveProgress}
        />
      )}
      {view === 'search' && (
        <SearchView
          filteredEncounters={filteredEncounters}
          filters={filters}
          setFilters={setFilters}
          options={options}
          selectedEncounter={selectedEncounter}
          onSelectEncounter={selectEncounter}
          setView={setView}
          stats={stats}
        />
      )}
      {view === 'map' && (
        <MapView
          filteredGroups={filteredGroups}
          filteredEncounters={filteredEncounters}
          selectedGroup={selectedGroup}
          selectedEncounter={selectedEncounter}
          onSelectGroup={selectGroup}
          onSelectEncounter={selectEncounter}
          filters={filters}
          setFilters={setFilters}
          options={options}
        />
      )}
      {view === 'docs' && <DocsView dataState={dataState} stats={stats} />}
    </div>
  );
}
