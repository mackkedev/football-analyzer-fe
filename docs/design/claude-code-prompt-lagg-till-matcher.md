# Prompt till Claude Code – MATCHIQ: sidan "Lägg till matcher"

Bygg sidan **Lägg till matcher** i MATCHIQ så att den blir identisk med designen. Designens källkod ligger bifogad som `AddMatches.dc.html`. Den är facit för all text, alla färger, mått och all logik. Läs den först och översätt den till riktiga komponenter (mallformatet `<sc-for>`, `<sc-if>`, `{{hål}}` och `renderVals()` ska inte kopieras rakt av).

Sidan **AI-analys** (`/analys`) är redan byggd från `claude-code-prompt-ai-analys.md`. Bygg vidare på samma kod: återanvänd design tokens, typsnitt, header, footer och formateringsfunktioner. Duplicera dem inte. Om header och footer ligger inne i analyssidan, bryt först ut dem till delade komponenter (`AppHeader`, `AppFooter`) där aktivt menyval är en prop.

## Ramar

- Route: `/matcher`. Menyvalet "Matcher" pekar hit och "AI-analys" pekar på `/analys`.
- På analyssidan blir knappen "+ Lägg till" en länk till `/matcher`.
- All data är exempeldata i `src/features/matches/mockFixtures.ts`, bakom ett interface som senare kan bytas mot API.
- Ändra inget annat än det som behövs.

## Delat urval mellan sidorna

- Valda matcher lagras i ett delat state, till exempel en React context `SelectionProvider` eller projektets befintliga state-lösning. Lagra som en lista med fixture-id:n och spegla till `localStorage` med nyckeln `matchiq.selection`. Wrappa läsning och skrivning i try/catch.
- Startläge om inget sparat finns: `['f1','f2','f3','f4']`.
- Knappen "Analysera N matcher" navigerar till `/analys`. Analyssidan visar då i vänsterkolumnen bara de valda matcherna, i den ordning de valdes. Matcher som saknar analysdata i mocken (allt utom f1–f4) visas med texten "Analys hämtas…" i stället för edge. Analysmocken från förra steget kopplas via id: `m1↔f1`, `m2↔f2`, `m3↔f3`, `m4↔f4`. Byt gärna analysmockens id:n till f1–f4.
- Om kupongen innehåller ett spel från en match som avmarkeras, ta bort spelet ur kupongen.

## Datamodell

```ts
type Weekday = 'lör' | 'sön';
type Signal = 'Intressant' | 'Neutral';
interface Fixture {
  id: string; league: string; day: Weekday; kickoff: string;
  home: string; away: string;
  odds: [number, number, number];          // 1, X, 2
  data: { form: boolean; injuries: boolean; h2h: boolean };
  signal: Signal;                            // AI:ns förhandssignal
}
```

Kopiera de 10 matcherna exakt från `FIX` i designfilen (f1–f10, Premier League, Championship och Bundesliga). Listans ordning inom en liga är samma som i `FIX`. Ligornas ordning: Premier League, Championship, Bundesliga.

## Layout uppifrån och ned

1. **Header**: delad komponent, "Matcher" aktiv.
2. **Intro**: H1 "Lägg till matcher" (40px) och ingressen från designen. Till höger knappen "Välj alla intressanta" (kant och text i `--positive`).
3. **Filterpanel** (`--surface`, radie 16px, padding 16px, `flex-wrap`):
   - Dag: chips "Hela helgen", "Lördag 21/11", "Söndag 22/11". Gör datumen dynamiska från dagens datum: kommande lördag och söndag, format `Lördag D/M`.
   - Liga: chips "Alla", "Premier League", "Championship", "Bundesliga".
   - Ett aktivt chip har bakgrund `--text` och text `--bg`. Ett inaktivt är transparent med kant `--border-strong`. Chips är pill-formade, 40px höga och har `aria-pressed`.
   - "Sök lag": `<label>` och `<input type="search">` med placeholder "t.ex. Arsenal". Matchar case-insensitivt på hemma- och bortalag.
   - Toggle "Bara full data": knapp med `aria-pressed` och en 20×20-checkruta (fylld `--positive` med mörk bock när den är på).
4. **Två kolumner** (`flex-wrap`, gap 20px):
   - **Matcher** (`flex: 999 1 640px`): rubrik och texten "N av 10 visas". Ett kort per liga med ligans namn och "N match/matcher". Varje kort innehåller en tabell (i `overflow-x: auto`, min-width 760px) med kolumnerna Avspark · Match · 1 · X · 2 · Data · Förhandssignal · knapp.
     - Data: tre etiketter, Form, Skador och H2H. Finns datan: bakgrund `--surface-2` och text `--positive`. Saknas den: bakgrund `rgba(255,138,92,.12)`, text `--negative` och överstruken text.
     - Förhandssignal: pill. "Intressant" har kant och text i `--positive`, "Neutral" har kant `--border-strong` och text `--muted`.
     - Knapp: "Välj", "Vald" (fylld `--positive`) eller "Max nått" (muted, `not-allowed`). Den har `aria-pressed`. En vald rad får bakgrund `--surface-2`.
     - Tomt filter visar en streckad ruta: "Inga matcher matchar filtret. Prova en annan dag eller liga."
     - Under listan: förklaringen av Intressant/Neutral från designen.
   - **Valda matcher** (`flex: 1 1 320px`, `<aside>`, panel): rubrik och "N av 10" (gul `--warning` när max är nått). Sedan listan med valda matcher (liga · avspark, Hemma – Borta, ta bort-knapp 44×44 med `aria-label="Ta bort matchen"`) eller en tom-ruta. Har någon vald match ofullständig data visas en gul ruta (bakgrund `rgba(232,197,71,.12)`): "1 vald match saknar …" eller "N valda matcher saknar delar av datan. AI:n analyserar dem med lägre säkerhet." Sedan CTA:n "Analysera N match/matcher", som är inaktiv grå "Analysera" när inget är valt. Sist hjälptexten.
5. **Footer**: delad komponent.

All text ska vara exakt som i designen, på svenska.

## Logik (rena funktioner i `matchSelection.ts`, med enhetstester)

- `MAX_MATCHES = 10` (konstant, exporterad).
- `isFullData(f) = form && injuries && h2h`
- `filterFixtures(fixtures, { day: 'helg'|'lör'|'sön', league: 'Alla'|string, query, onlyFull })`
- `toggleSelection(selected, id, max)`: tar bort om id finns, lägger annars till sist om `length < max`, annars oförändrat.
- `pickInteresting(selected, fixtures, max)`: lägger till alla med `signal === 'Intressant'` och full data som inte redan är valda, i `FIX`-ordning, upp till max. Med startläget blir resultatet `['f1','f2','f3','f4','f7']`. f10 räknas inte eftersom skadedata saknas. Testa exakt det.
- Fler tester: filtret "Bundesliga" + "Söndag 22/11" ger bara f10, "Bara full data" döljer f8 och f10, sökningen "wolv" ger f4, och toggle på den elfte matchen när 10 är valda ändrar ingenting.
- Odds visas med 2 decimaler och decimalkomma (återanvänd formateraren från analyssidan).

## Tillgänglighet och responsivitet

- Riktiga `<button>`, `<a>`, `<label>` + `<input>`, och tabeller med `<th scope="col">`. Den sista kolumnen har en visuellt dold rubrik "Välj". Ikoner har `aria-hidden`. Klickytor ska vara minst 44px (chips 40px är ok).
- Under 768px: kolumnerna staplas med Valda matcher under listan, filterpanelen wrappar och tabellerna scrollar horisontellt i sitt kort.

## Klart när

- `/matcher` ser ut som designen vid 1440px och fungerar vid 390px.
- Alla filter fungerar tillsammans. Välj/avmarkera, "Välj alla intressanta", maxgränsen och varningen för ofullständig data beter sig som beskrivet.
- Urvalet överlever en sidladdning och styr vilka matcher som syns på `/analys`.
- Enhetstesterna för `matchSelection.ts` och de befintliga för `analysisMath.ts` är gröna, och lint/typecheck passerar.
- Avsluta med en sammanfattning av nya och ändrade filer och vad som är mock och ska kopplas till API senare (fixtures och odds, datatillgänglighet, förhandssignal).
