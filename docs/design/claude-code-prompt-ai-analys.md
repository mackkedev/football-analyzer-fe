# Prompt till Claude Code – MATCHIQ: sidan "AI-analys"

Bygg sidan **AI-analys** i MATCHIQ så att den blir identisk med designen. Designens källkod ligger bifogad som `Main.dc.html`. Den är facit för all text, alla färger, mått och all logik. Läs den först. Den är skriven i ett eget mallformat (`<sc-for>`, `<sc-if>`, `{{hål}}` och en `Component`-klass med `renderVals()`). Översätt den till riktiga komponenter, kopiera den inte rakt av.

## Ramar

- Följ projektets befintliga stack och konventioner: routing, mappstruktur, stylinglösning och linting. Om projektet saknar frontend: använd React + TypeScript + Vite och CSS Modules.
- Lägg till sidan på routen `/analys` och koppla menyvalet "AI-analys" dit.
- Hårdkoda inga färger i komponenterna. Lägg dem som design tokens/CSS-variabler (se nedan).
- All data är exempeldata i ett första steg. Lägg den i `src/features/analysis/mockData.ts`, bakom ett interface, så att den senare kan bytas mot API-anrop utan att komponenterna ändras.
- Ändra inget annat i projektet än det som behövs för sidan och routen.

## Design tokens

| Token | Värde | Används till |
|---|---|---|
| `--bg` | `#0D1015` | Sidbakgrund, inre kort |
| `--surface` | `#151A21` | Paneler och kort |
| `--surface-2` | `#1B222B` | Vald match, aktiv meny, AI-ruta |
| `--border` | `#232A33` | Kanter, tabellrader |
| `--border-strong` | `#3A4350` | Streckade knappar, sekundärknappar, pill "O" |
| `--text` | `#E8ECF1` | Brödtext |
| `--text-2` | `#C9D1DB` | AI-text |
| `--muted` | `#9AA4B2` | Etiketter, hjälptext |
| `--positive` | `#C8F25A` | Positiv edge, V-form, primärknapp (text `#0D1015`) |
| `--negative` | `#FF8A5C` | Negativ edge, F-form, "Borta"/"Avstängd" |
| `--warning` | `#E8C547` | "Osäker" |

Typsnitt (Google Fonts): **Space Grotesk** 500/600/700 för rubriker och stora siffror, **Inter** 400–700 för allt annat. Bastext 15px, line-height 1.5. Radier: 16px paneler, 12px kort, 10px små rutor/knappar, 6px formpills. Max-bredd på innehållet 1360px, padding 32px, gap 28px mellan sektioner och 20px mellan kolumnerna.

## Layout uppifrån och ned

1. **Header** (kant nederst): logotypen "MATCH**IQ**" (IQ i `--positive`, Space Grotesk 22px/700, letter-spacing .04em). Menyn innehåller Matcher, AI-analys (aktiv, `--surface-2`) och Resultat (ankare till `#tracker`). Till höger finns en pill "Exempeldata" och texten "Spelbudget **[DIN BUDGET] kr**".
2. **Intro**: H1 "Dagens AI-analys" (40px) med ingressen från designen. Till höger en `<ol>` med 4 steg-chips (numrerad cirkel i `--positive`): Välj matcher · Skador · form · H2H · AI-sannolikhet vs odds · Kupong mot målodds.
3. **Tre kolumner** i en `flex-wrap`-rad:
   - **Valda matcher** (`flex: 1 1 300px`): rubrik och knappen "+ Lägg till" (streckad, gör inget ännu). Ett matchkort per match är en riktig `<button>` med liga, avspark, "Hemma – Borta", "Bästa edge ±x,x %" (grön om > 2 %, annars orange) och "I kupongen" om matchen har ett spel i kupongen. Det valda kortet har 2px kant i `--positive` och bakgrund `--surface-2`.
   - **Analys** (`flex: 999 1 560px`, panel): matchnamn (26px) med liga och avspark. Under det ett grid med 3 kort: Form · senaste 5 (pills V/O/F, 24×24), Skador & avstängda (lista med statusfärg) och Inbördes · senaste 5 (Hemmalaget, Mål/match, Båda gjorde mål). Sedan AI-bedömningsrutan med ikon och text. Därefter tabellen Marknad · AI-val · Odds · Bolagets % · AI % · Edge · knapp "Lägg till"/"I kupongen", i en `overflow-x: auto`-box med min-width 620px. Sist hjälptexten om edge.
   - **Kupong** (`flex: 1 1 320px`, `<aside>`, panel): rubrik och "Målodds 4,00". Sedan listan med valda spel (match, marknad: val, odds, ta bort-knapp 44×44 med `aria-label`) eller en tom-ruta. Därefter ett 2×2-grid: Totalodds, AI: chans att gå in, Krävs för break-even, Väntevärde. Under det en statusruta, insatsrutan "Föreslagen insats (¼-Kelly)", primärknappen "Spara kupong och följ upp" (gör inget ännu) och fotnoten om oberoende spel.
4. **Håller modellen?** (`id="tracker"`): 4 kort (Avgjorda kuponger, ROI, Träff vs AI-förväntat, Slår stängningsoddset (CLV)) som alla visar "—", plus förklarande text.
5. **Footer**: "Spel kan leda till förluster…" och länken Spelpaus.se · Stödlinjen 020-81 91 00 · 18 år.

All text ska vara exakt som i `Main.dc.html`, på svenska.

## Datamodell

```ts
type FormResult = 'V' | 'O' | 'F';
type InjuryStatus = 'Borta' | 'Osäker' | 'Avstängd';
interface Market { label: '1X2' | 'BTTS' | 'Över/Under 2,5'; pick: string; odds: number; p: number } // p = AI-sannolikhet 0–1
interface Match {
  id: string; home: string; away: string; league: string; kickoff: string;
  homeForm: FormResult[]; awayForm: FormResult[];
  injuries: { who: string; status: InjuryStatus }[];
  h2h: string; h2hGoals: string; h2hBtts: string; ai: string;
  markets: Market[];
}
```

Kopiera de 4 exempelmatcherna (Arsenal–Brentford, Aston Villa–Newcastle, Fulham–Everton, Leeds–Wolves) exakt från `MATCHES` i designfilen.

## Logik (lägg som rena funktioner i `analysisMath.ts` med enhetstester)

- `implied = 1 / odds`
- `edge = p * odds - 1`
- Bästa edge per match = max edge bland marknaderna.
- Kupong: högst **ett spel per match**. Klick på ett spel som redan ligger i kupongen tar bort det, och klick på ett annat byter spel.
- `totalOdds = ∏ odds`, `prob = ∏ p` (antar oberoende), `breakEven = 1 / totalOdds`, `ev = prob * totalOdds - 1`
- `stake = ev > 0 ? (ev / (totalOdds - 1)) / 4 : 0` (¼-Kelly, i % av budget)
- Status, i denna ordning:
  1. inga spel → "Ingen kupong ännu." (orange)
  2. `ev <= 0` → "Negativt väntevärde – AI:n avråder från kupongen." (orange)
  3. `|totalOdds - target| / target <= 0.15` → "Value och nära målodds – kupongen är spelbar." (grön)
  4. `totalOdds < target` → "Value, men under målodds. Lägg till ett spel med positiv edge – eller spela den som den är." (grön)
  5. annars → "Value, men över målodds. Ta bort ett spel för att höja träffchansen." (grön)
- Grön statusruta: bakgrund `rgba(200,242,90,.12)`. Orange: `rgba(255,138,92,.12)`.
- `targetOdds` är en konstant/prop med default `4`.
- Startläge: vald match `m1`, kupong `{ m1: 0, m2: 1, m3: 2 }`. Det ger totalodds 4,35, chans 26,5 %, break-even 23,0 %, EV +15,4 % och insats 1,2 %. Skriv ett test som verifierar exakt dessa värden.

**Formatering (sv-SE):** decimalkomma. Odds med 2 decimaler, procent i tabellen med 0 decimaler, edge/EV med tecken och 1 decimal ("+5,4 %", "−2,8 %" med riktigt minustecken), chans och break-even med 1 decimal. Tomt värde visas som "—".

## Tillgänglighet och responsivitet

- Riktiga `<button>`, `<a>`, `<table>` med `<th scope="col">`. Den sista kolumnrubriken har en visuellt dold text "Åtgärd". Ikoner har `aria-hidden`, och ikonknappar har `aria-label`. Klickytor ska vara minst 44px.
- Sektionerna har `aria-labelledby` mot sina rubriker.
- På mobil (< 768px) staplas kolumnerna. De 3 info-korten och de 4 tracker-korten går till 1 kolumn (2 kolumner för tracker-korten mellan 768 och 1100px). Tabellen scrollar horisontellt i sin box och menyn wrappar.

## Klart när

- Sidan på `/analys` ser ut som designen vid 1440px och fungerar vid 390px.
- Klick på ett matchkort byter analys. Lägg till, byt och ta bort uppdaterar kupongen och alla siffror direkt.
- Enhetstesterna för `analysisMath.ts` är gröna, och lint/typecheck passerar.
- Avsluta med en kort sammanfattning av filerna du skapat och vad som är mock och ska kopplas till API senare (matchlista, skador, form, H2H, odds, AI-sannolikheter, spara kupong, resultatstatistik).
