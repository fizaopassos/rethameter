require('dotenv').config();
const express = require('express');
const multer  = require('multer');
const path    = require('path');

const app    = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });
const PORT   = process.env.PORT || 3000;
const API_KEY = process.env.ANTHROPIC_API_KEY;

if (!API_KEY) {
  console.error('⚠️  ANTHROPIC_API_KEY não definida. Crie um arquivo .env com a chave.');
  process.exit(1);
}

app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/analisar', upload.single('imagem'), async (req, res) => {
  if (!req.file) return res.status(400).json({ erro: 'Nenhuma imagem enviada.' });

  const base64 = req.file.buffer.toString('base64');
  const mime   = req.file.mimetype || 'image/jpeg';

  const prompt = `Você é um sistema especialista em leitura de hidrômetros (medidores de água).

Analise esta imagem e extraia a leitura do hidrômetro. Responda SOMENTE com JSON válido, sem markdown, sem comentários, no formato exato abaixo:
{
  "leitura": "12345",
  "digitos_inteiros": "12345",
  "digitos_decimais": "678",
  "tem_decimais": true,
  "unidade": "m³",
  "confianca": "alta",
  "observacoes": "Leitura clara. Marcador em 12345,678 m³."
}

Regras:
- "leitura": apenas dígitos inteiros principais, sem pontos ou vírgulas
- "digitos_inteiros": parte preta/branca do mostrador
- "digitos_decimais": parte vermelha/decimal (se existir)
- "tem_decimais": true se houver dígitos decimais
- "confianca": "alta", "média" ou "baixa"
- "observacoes": descreva o que viu na imagem (máx 120 chars)
- Se a imagem não for um hidrômetro ou não conseguir ler, retorne "leitura": "ERRO" e explique em observacoes`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 512,
        messages: [{
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: mime, data: base64 } },
            { type: 'text', text: prompt }
          ]
        }]
      })
    });

    if (!response.ok) {
      const err = await response.text();
      return res.status(502).json({ erro: 'Erro na API Anthropic', detalhe: err });
    }

    const data = await response.json();
    const text = (data.content || []).map(b => b.text || '').join('');
    const clean = text.replace(/```json|```/g, '').trim();
    const resultado = JSON.parse(clean);
    res.json(resultado);
  } catch (err) {
    console.error('Erro ao analisar imagem:', err);
    res.status(500).json({ erro: 'Falha ao processar imagem.', detalhe: err.message });
  }
});

// Histórico simples em memória (para demo; em produção use um banco de dados)
const historico = [];

app.use(express.json());

app.post('/api/historico', (req, res) => {
  const entrada = { ...req.body, ts: new Date().toISOString() };
  historico.unshift(entrada);
  if (historico.length > 200) historico.pop();
  res.json({ ok: true });
});

app.get('/api/historico', (req, res) => {
  res.json(historico.slice(0, 50));
});

// SPA fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`✅ Servidor rodando em http://localhost:${PORT}`);
});
