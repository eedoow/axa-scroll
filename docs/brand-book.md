# Brand Book & Design System — AXA Trasporti & Logistica

> **Nota per la generazione del sito web:** Questo documento contiene le specifiche ufficiali del brand AXA. Utilizza queste regole per definire colori, tipografia, componenti UI, testi (copy) e struttura delle pagine. Tutti i file del logo (in vari formati `.svg`, `.png` e varianti cromatiche) si trovano nella cartella `/docs/assets`.

---

## 1. Identità del Brand e Posizionamento
* **Nome Azienda:** AXA (AXA Trasporti & Logistica)
* **Settore:** Trasporto merci su gomma e logistica integrata.
* **Target Principale:** B2B (aziende manifatturiere, distribuzione, filiere industriali, GDO).
* **Payoff Primario:** *"AXA ti porta avanti"* (da usare nell'Hero section, nelle campagne e nelle call-to-action principali).
* **Payoff Secondario / Descrittore:** *"Logistica in movimento"* (da usare nei sottotitoli istituzionali, nel footer e nella documentazione tecnica).

---

## 2. Tone of Voice (Stile di Comunicazione)
Il linguaggio di AXA unisce **innovazione e dinamismo** all'**esperienza concreta di chi lavora sul campo**.
* **Pragmatico e sicuro:** Parliamo come un partner affidabile che conosce la strada. Evitiamo giri di parole o promesse astratte.
* **Competente ma chiaro:** Usiamo terminologia di settore (es. *carico completo FTL, groupage LTL, tracciamento GPS, puntualità certificata*) in modo comprensibile sia al responsabile logistico B2B sia al cliente privato B2C.
* **Orientato all'azione:** Frasi asciutte, verbi attivi e focus sulla risoluzione dei problemi di trasporto.

---

## 3. Sistema Marchio e Asset Grafici
Tutti gli asset grafici ufficiali del brand sono archiviati nella directory `/docs/assets` in diversi formati (`.svg` vettoriale per il web, `.png` ad alta risoluzione) e varianti colore (Bordeaux su trasparente, Giallo Crema su trasparente, Bianco monocromatico).

### Varianti del Logo disponibili in `/docs/assets`:
1. **Logo Principale (Monogramma Stencil):** Le lettere `A-X-A` costruite con tagli netti stile stencil industriali che formano un rombo centrale (simbolo dello snodo logistico).
2. **Logo Badge Illustrato (Monogramma + TIR Europeo):** Versione ad alto impatto visivo in cui il muso stilizzato di un autoarticolato europeo si fonde con la `X` centrale del monogramma stencil. Ideale per l'Hero section, le presentazioni aziendali e le pagine dedicate alla flotta.
3. **Logo Esteso (Lockup Orizzontale):** Monogramma affiancato dal lettering `AXA TRASPORTI` e dal payoff. Ideale per la navbar e il footer del sito.
4. **Pittogramma / Favicon:** Estratto della `X` centrale con rombo, ottimizzato per icona browser (`favicon.ico` / `.svg`) e avatar social.

### Regole d'uso sul sito:
* Mantenere sempre un'area di rispetto intorno al logo pari almeno all'altezza della barra centrale della lettera `A`.
* Non deformare le proporzioni e non alterare i colori ufficiali.
* Usare il logo **Bordeaux** su sfondi chiari (`#FFFFFF`) e il logo **Giallo Crema** o **Bianco** su sfondi scuri (`#6B1426`).

---

## 4. Palette Colori (CSS Variables / Tailwind Config)
La palette distingue AXA dai classici competitor della logistica, trasmettendo autorevolezza (Bordeaux) e alta visibilità su strada (Giallo Crema).

| Ruolo | Nome Colore | HEX | RGB | Utilizzo nell'Interfaccia Web (UI) |
| :--- | :--- | :--- | :--- | :--- |
| **Primario** | Bordeaux AXA | `#6B1426` | `rgb(107, 20, 38)` | Navbar, titoli principali (`H1`, `H2`), footer, sfondi sezioni istituzionali, icone primarie. |
| **Contrasto / CTA** | Giallo Crema | `#F7E396` | `rgb(247, 227, 150)` | Pulsanti Call-to-Action, badge in evidenza, accenti su sfondo Bordeaux. |
| **Secondario** | Porpora Chiaro | `#9E3B50` | `rgb(158, 59, 80)` | Stati `:hover` dei pulsanti Bordeaux, bordi delle card, elementi grafici secondari, sottotitoli. |
| **Sfondo Base** | Bianco Puro | `#FFFFFF` | `rgb(255, 255, 255)` | Sfondo principale delle pagine per garantire pulizia e leggibilità. |
| **Sfondo Alternato** | Grigio Caldo Chiaro | `#FAF8F8` | `rgb(250, 248, 248)` | Sfondo per sezioni alternate per staccare dal bianco puro. |
| **Testo Principale** | Antracite Scuro | `#1E1B1C` | `rgb(30, 27, 28)` | Testo dei paragrafi, tabelle tecniche e moduli di contatto. |

---

## 5. Tipografia
* **Font Titoli (Display / Headings):** `Montserrat` o `Barlow Condensed` (Pesi: `700 Bold`, `800 ExtraBold`).
  * *Stile:* Maiuscolo o Sentence case deciso, tracking leggermente aperto (`+0.03em`), line-height compatto (`1.15`). Richiama la solidità geometrica del logo stencil.
* **Font Testi & UI (Body):** `Inter` o `Plus Jakarta Sans` (Pesi: `400 Regular`, `500 Medium`, `600 SemiBold`).
  * *Stile:* Line-height `1.6`, ottimizzato per la lettura rapida di tabelle, specifiche di carico e form di preventivo.
