# Aura Backend

Piccolo server che fa da ponte sicuro tra l'app Aura e l'API di Claude.
La chiave API resta solo qui, sul server — non finisce mai nel browser.

## Requisiti

- Node.js versione 18 o superiore installato sul computer
  (verifica con `node --version` nel terminale)

## Come avviarlo (prima volta)

1. Apri il terminale nella cartella `aura-backend`

2. Installa le dipendenze:
   ```
   npm install
   ```

3. Crea il file `.env` copiando il template:
   ```
   cp .env.example .env
   ```

4. Apri `.env` con un editor di testo e incolla la tua chiave API Anthropic
   (si ottiene su https://console.anthropic.com/settings/keys):
   ```
   ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxx
   ```

5. Avvia il server:
   ```
   npm start
   ```

6. Se tutto va bene, vedrai:
   ```
   ✅ Aura backend in ascolto su http://localhost:3001
   ```

7. Verifica che funzioni aprendo nel browser:
   ```
   http://localhost:3001/api/health
   ```
   Dovresti vedere: `{"status":"ok","message":"Aura backend è attivo"}`

## Endpoint disponibili

| Endpoint | Metodo | Cosa fa |
|---|---|---|
| `/api/analyze-situation` | POST | Analizza una situazione (schermata Home) |
| `/api/improve-message` | POST | Migliora un messaggio |
| `/api/analyze-message` | POST | Analizza un messaggio da inviare |
| `/api/change-tone` | POST | Riscrive un messaggio con un tono diverso |
| `/api/analyze-chat` | POST | Analizza una conversazione |
| `/api/coach-strategy` | POST | Suggerisce la prossima mossa nel Coach |

## Prossimo passo

Una volta che questo backend gira in locale, il frontend (l'app Aura)
deve essere modificato per chiamare `http://localhost:3001/api/...`
invece di `window.claude.complete()`. Questo è il passo successivo
che faremo insieme.

## Sicurezza

- Non condividere mai il file `.env` (è già escluso da eventuali `.gitignore`)
- Non caricare mai la chiave API in un repository pubblico
- Per la produzione (app pubblicata), questa chiave andrà su un server
  vero (Render, Railway, Vercel, ecc.), mai lasciata sul computer locale
