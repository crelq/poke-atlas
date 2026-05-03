# Dokumentation: PokéRegion Spawn Map

## 1. Beschreibung der Anwendung

Die Webanwendung **PokéRegion Spawn Map** visualisiert Pokémon-Fundorte mit räumlichem Bezug. Nutzerinnen und Nutzer können nach Pokémon, Region, Location, Fangmethode, Spiel und Generation suchen. Die Treffer werden einerseits als Liste angezeigt und andererseits auf einer interaktiven Karte dargestellt. Wird ein Listeneintrag oder ein Marker ausgewählt, springt die Karte zur passenden Position und zeigt Detailinformationen an.

Die Anwendung ist bewusst als thematische Karte umgesetzt: Pokémon-Orte wie „Route 1“, „Viridian Forest“ oder „Mt. Coronet“ haben keine offiziellen GPS-Koordinaten. Deshalb werden sie stabil und nachvollziehbar in reale Inspirationsräume projiziert. Kanto wird beispielsweise in den Raum Kantō/Tokio gelegt, Sinnoh nach Hokkaidō, Kalos nach Frankreich und Paldea auf die Iberische Halbinsel.

## 2. Verwendete APIs und Datenquellen

### PokeAPI

Die App bindet als externes REST-API **PokeAPI** ein. Über den Endpunkt `/api/v2/pokemon/:name` werden dynamisch Pokémon-Details wie Sprite, Typen, Pokédex-ID, Höhe und Gewicht geladen. Zusätzlich kann die App über den Button „Alle PokeAPI-Fundorte laden“ alle verfügbaren Location-Area-Encounter der PokeAPI abrufen, verarbeiten und lokal im Browser cachen.

Alternativ kann der Datensatz mit folgendem Befehl als JSON-Datei erzeugt werden:

```bash
npm run data:pokeapi
```

Dadurch entsteht die Datei:

```text
public/data/pokeapi-encounters.json
```

### PokémonDB

PokémonDB dient als fachliche Referenz für Fundorte, Regionen und Fangmethoden. Die Seite `https://pokemondb.net/location` listet Regionen und Locations. Einzelne Location-Seiten enthalten Pokémon, Spiele, Raritäten, Levelbereiche und Fangmethoden. PokémonDB stellt dafür jedoch keine offizielle REST-API bereit. Deshalb enthält das Projekt ein Node-Skript, das die Location-Seiten ausliest und daraus eine lokale JSON-Datei erzeugt:

```bash
npm run data:pokemondb
```

Dadurch entsteht die Datei:

```text
public/data/pokemondb-encounters.json
```

Beim Start prüft die React-App, ob diese Datei vorhanden ist. Falls ja, wird sie automatisch als primäre Datenquelle geladen. Falls nicht, nutzt die App einen kleineren Seed-Datensatz, damit die Anwendung sofort funktioniert.

## 3. Kartenbibliothek

Für die Kartenintegration wird **Leaflet** zusammen mit **react-leaflet** verwendet. Als Basiskarte dienen OpenStreetMap-Kacheln. Die Daten werden als Marker visualisiert. Jeder Marker steht für eine Location oder Area und bündelt dort fangbare Pokémon. Popups zeigen eine kurze Zusammenfassung; das Detailpanel zeigt alle Encounter an der ausgewählten Location.

Die Karte reagiert auf Nutzerinteraktionen:

- Auswahl eines Listeneintrags springt zur Location auf der Karte.
- Klick auf einen Marker öffnet die zugehörigen Location-Details.
- Filter ändern die sichtbaren Marker und Listeneinträge.
- Die Detailansicht lädt zusätzliche Pokémon-Daten aus PokeAPI.

## 4. Views und Navigation

Die App enthält vier Views:

1. **Home View**  
   Einführung in das Projekt, Datenstatus, Statistiken und Ladebutton für Live-Daten.

2. **Suche & Liste View**  
   Anzeige vieler Encounter mit Such- und Filterfunktion nach Region, Methode und Generation.

3. **Karte & Details View**  
   Interaktive Karte mit Markern, Popups, Location-Liste und Detailpanel.

4. **Doku View**  
   Kurzdokumentation direkt in der App, inklusive APIs, Kartenbibliothek, Mapping-Logik und Prompts.

Die Navigation ist oben im Header umgesetzt und bleibt klar sichtbar.

## 5. Benutzeroberfläche

Die Oberfläche ist responsiv aufgebaut und funktioniert auf Desktop und kleineren Bildschirmen. Die Filter sind kompakt, die Karte ist großflächig eingebunden und die Detailinformationen sind in Kartenform dargestellt. Die Regionen sind farblich markiert, wodurch Listen- und Karteneinträge leichter zu unterscheiden sind.

## 6. Zentrale Bedingung: Entwicklung mit KI

Der Code, die Struktur, die Dokumentation und die KI-Prompt-Liste wurden mit KI-Unterstützung erstellt. Die wesentlichen Codeabschnitte umfassen:

- React-Komponenten für Views, Navigation, Liste, Karte und Details
- Datenverarbeitung und Filterlogik
- PokeAPI-Loader
- PokémonDB-Scraper-Skript
- deterministische Koordinatenerzeugung
- responsive CSS-Gestaltung
- Projektdokumentation

Die verwendeten Prompts sind in `KI_PROMPTS.md` dokumentiert.
