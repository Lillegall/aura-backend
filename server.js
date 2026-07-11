Server · JS
/**
 * AURA — Backend minimale
 * Fa da ponte tra il frontend (browser) e l'API di Claude.
 * La chiave API vive SOLO qui, mai nel browser.
 *
 * Avvio:
 *   1. npm install
 *   2. crea un file .env con dentro: ANTHROPIC_API_KEY=sk-ant-xxxxx
 *   3. npm start
 *   4. il server gira su http://localhost:3001
 */
 
require('dotenv').config();
const express = require('express');
const cors = require('cors');
 
const app = express();
const PORT = process.env.PORT || 3001;
const API_KEY = process.env.ANTHROPIC_API_KEY;
 
if (!API_KEY) {
  console.error('\n❌ ERRORE: manca ANTHROPIC_API_KEY nel file .env\n');
  process.exit(1);
}
 
app.use(cors());
app.use(express.json({ limit: '2mb' }));
 
/**
 * Chiamata generica a Claude, usata da tutti gli endpoint sotto.
 * Forza una risposta JSON pulita secondo lo schema passato.
 */
async function askClaude(systemPrompt, userPrompt, schemaHint) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 1000,
      system:
        systemPrompt +
        '\n\nRispondi SOLO con un oggetto JSON valido, senza markdown, senza backtick, senza testo prima o dopo. Schema atteso:\n' +
        schemaHint,
      messages: [{ role: 'user', content: userPrompt }]
    })
  });
 
  if (!res.ok) {
    const bodyText = await res.text().catch(() => '(nessun corpo)');
    throw new Error(`Claude API HTTP ${res.status}: ${bodyText.slice(0, 300)}`);
  }
 
  const data = await res.json();
  const text = data.content.map(b => b.text || '').join('\n').trim();
  const clean = text.replace(/^```json/i, '').replace(/^```/, '').replace(/```$/i, '').trim();
 
  try {
    return JSON.parse(clean);
  } catch (e) {
    throw new Error('Risposta di Claude non era JSON valido: ' + text.slice(0, 300));
  }
}
 
/* ---------------------------------------------------------
   ENDPOINT: analisi situazione (schermata Home -> Analizza)
   --------------------------------------------------------- */
app.post('/api/analyze-situation', async (req, res) => {
  const { text, knownSign } = req.body;
  if (!text || !text.trim()) {
    return res.status(400).json({ error: 'Campo "text" mancante o vuoto' });
  }
  try {
    const signHint = knownSign
      ? `Il segno zodiacale della persona coinvolta è già noto: ${knownSign}. Usalo come base dell'interpretazione.`
      : `Se il testo menziona o lascia intuire un segno zodiacale, identificalo e usalo come base dell'interpretazione. Se non è rilevabile, usa un'interpretazione basata sulla dinamica descritta senza inventare un segno.`;
    const result = await askClaude(
      `Sei Aura, un coach relazionale che usa segno zodiacale e ascendente come modello interpretativo per aiutare le persone a comunicare meglio, senza mai sembrare un'app di oroscopi generica. Tono empatico, concreto, mai new-age. Il segno zodiacale è spesso l'unica informazione caratterizzante che l'utente conosce della persona coinvolta: quando è noto o rilevabile, nominalo ESPLICITAMENTE per nome nel campo "whatsHappening" (es. "Con un segno di Leone..." oppure "Trattandosi di un/una Leone..."), non lasciarlo implicito.`,
      `${signHint}\n\nAnalizza questa situazione descritta dall'utente e produci un'analisi utile:\n\n"${text}"`,
      `{"summary": "riassunto empatico breve", "whatsHappening": "cosa probabilmente sta succedendo, DEVE nominare esplicitamente il segno zodiacale se noto o rilevabile, 2-3 frasi", "strategy": "strategia consigliata concreta, 2-3 frasi", "avoid": "cosa evitare, 2-3 frasi", "message": "un messaggio pronto da inviare via WhatsApp, tono naturale", "detectedSign": "segno zodiacale usato nell'analisi, altrimenti stringa vuota"}`
    );
    res.json(result);
  } catch (err) {
    console.error('analyze-situation error:', err.message);
    res.status(500).json({ error: err.message });
  }
});
 
/* ---------------------------------------------------------
   ENDPOINT: migliora messaggio (schermata Analisi)
   --------------------------------------------------------- */
app.post('/api/improve-message', async (req, res) => {
  const { message, context } = req.body;
  if (!message) return res.status(400).json({ error: 'Campo "message" mancante' });
  try {
    const result = await askClaude(
      `Sei Aura, un coach relazionale. Migliora il messaggio dato rendendolo più caldo, chiaro e meno rischioso di essere frainteso, mantenendo lo stesso significato.`,
      `Messaggio originale: "${message}"\nContesto: "${context || ''}"`,
      `{"improved": "il messaggio migliorato"}`
    );
    res.json(result);
  } catch (err) {
    console.error('improve-message error:', err.message);
    res.status(500).json({ error: err.message });
  }
});
 
/* ---------------------------------------------------------
   ENDPOINT: analisi messaggio (schermata Messaggi)
   --------------------------------------------------------- */
app.post('/api/analyze-message', async (req, res) => {
  const { text } = req.body;
  if (!text || !text.trim()) return res.status(400).json({ error: 'Campo "text" mancante o vuoto' });
  try {
    const result = await askClaude(
      `Sei Aura, un coach relazionale che valuta come un messaggio potrebbe essere percepito dal destinatario e ne propone una versione migliorata.`,
      `Valuta questo messaggio: "${text}"`,
      `{"perceived": "come potrebbe essere percepito, 1-2 frasi", "risk": "basso|medio|alto", "improved": "versione migliorata del messaggio"}`
    );
    res.json(result);
  } catch (err) {
    console.error('analyze-message error:', err.message);
    res.status(500).json({ error: err.message });
  }
});
 
/* ---------------------------------------------------------
   ENDPOINT: cambia tono (schermata Messaggi)
   --------------------------------------------------------- */
app.post('/api/change-tone', async (req, res) => {
  const { message, tone } = req.body;
  if (!message || !tone) return res.status(400).json({ error: 'Campi "message" e "tone" richiesti' });
  try {
    const result = await askClaude(
      `Sei Aura, un coach relazionale. Riscrivi il messaggio nel tono richiesto, mantenendo lo stesso significato.`,
      `Messaggio: "${message}"\nTono richiesto: ${tone} (più dolce / più diretto / più breve / più sicuro)`,
      `{"rewritten": "il messaggio riscritto nel tono richiesto"}`
    );
    res.json(result);
  } catch (err) {
    console.error('change-tone error:', err.message);
    res.status(500).json({ error: err.message });
  }
});
 
/* ---------------------------------------------------------
   ENDPOINT: analisi chat (schermata Chat)
   --------------------------------------------------------- */
app.post('/api/analyze-chat', async (req, res) => {
  const { text } = req.body;
  if (!text || !text.trim()) return res.status(400).json({ error: 'Campo "text" mancante o vuoto' });
  try {
    const result = await askClaude(
      `Sei Aura, un coach relazionale che analizza una conversazione per capire dinamiche di interesse e distanza tra le persone coinvolte.`,
      `Analizza questa chat:\n\n${text}`,
      `{"invest": "chi sembra investire di più nella conversazione, 1-2 frasi", "positive": "segnali positivi rilevati, 1-2 frasi", "distance": "segnali di distanza rilevati, 1-2 frasi", "nextstep": "cosa fare ora, 1-2 frasi concrete"}`
    );
    res.json(result);
  } catch (err) {
    console.error('analyze-chat error:', err.message);
    res.status(500).json({ error: err.message });
  }
});
 
/* ---------------------------------------------------------
   ENDPOINT: strategia coach (schermata Coach)
   --------------------------------------------------------- */
app.post('/api/coach-strategy', async (req, res) => {
  const { followupType, context } = req.body;
  if (!followupType) return res.status(400).json({ error: 'Campo "followupType" mancante' });
  const labels = {
    risposto: 'Ha risposto',
    visualizzato: 'Ha visualizzato',
    nonletto: 'Non ha letto',
    chiamato: 'Mi ha chiamato'
  };
  try {
    const result = await askClaude(
      `Sei Aura, un coach relazionale che consiglia la prossima mossa in base a come sta evolvendo una conversazione in attesa di risposta.`,
      `L'utente aveva inviato un messaggio importante ed è in attesa. Evento: "${labels[followupType] || followupType}". Contesto eventuale: "${context || 'nessuno specificato'}"`,
      `{"strategy": "strategia consigliata concreta, 2-3 frasi"}`
    );
    res.json(result);
  } catch (err) {
    console.error('coach-strategy error:', err.message);
    res.status(500).json({ error: err.message });
  }
});
 
/* ---------------------------------------------------------
   Health check — utile per verificare che il server sia su
   --------------------------------------------------------- */
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Aura backend è attivo' });
});
 
app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n✅ Aura backend in ascolto sulla porta ${PORT}`);
  console.log(`   Prova: /api/health\n`);
});
 


