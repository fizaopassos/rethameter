'use strict';

// ── SERVICE WORKER ────────────────────────────────────────────
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

// ── STATE ─────────────────────────────────────────────────────
let ultimoResultado = null;

// ── DOM refs ──────────────────────────────────────────────────
const fileInput      = document.getElementById('fileInput');
const previewImg     = document.getElementById('previewImg');
const captureIdle    = document.getElementById('captureIdle');
const captureOverlay = document.getElementById('captureOverlay');
const btnAnalisar    = document.getElementById('btnAnalisar');
const loadingState   = document.getElementById('loadingState');
const resultPanel    = document.getElementById('resultPanel');
const digitsBlock    = document.getElementById('digitsBlock');
const unitLabel      = document.getElementById('unitLabel');
const badgeConf      = document.getElementById('badgeConf');
const resultObs      = document.getElementById('resultObs');
const histPanel      = document.getElementById('histPanel');
const histBackdrop   = document.getElementById('histBackdrop');
const histList       = document.getElementById('histList');
const toast          = document.getElementById('toast');

// ── FILE SELECT ───────────────────────────────────────────────
fileInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const url = URL.createObjectURL(file);
  previewImg.src = url;
  previewImg.style.display = 'block';
  captureIdle.style.display = 'none';
  captureOverlay.style.display = 'flex';
  btnAnalisar.style.display   = 'flex';
  resultPanel.style.display   = 'none';
  loadingState.style.display  = 'none';
  ultimoResultado = null;
});

// ── ANALISAR ──────────────────────────────────────────────────
async function analisar() {
  const file = fileInput.files[0];
  if (!file) return;

  btnAnalisar.style.display  = 'none';
  loadingState.style.display = 'flex';
  resultPanel.style.display  = 'none';

  const form = new FormData();
  form.append('imagem', file);

  try {
    const resp = await fetch('/api/analisar', { method: 'POST', body: form });
    const data = await resp.json();

    if (!resp.ok) {
      mostrarErro(data.erro || 'Erro desconhecido.');
      return;
    }

    ultimoResultado = data;
    mostrarResultado(data);
  } catch (err) {
    mostrarErro('Sem conexão com o servidor.');
  } finally {
    loadingState.style.display = 'none';
  }
}

function mostrarResultado(r) {
  const isErro = r.leitura === 'ERRO';

  // dígitos
  if (isErro) {
    digitsBlock.innerHTML = '<span style="color:var(--danger);font-size:28px">ERRO</span>';
    unitLabel.textContent = '';
  } else {
    let html = `<span>${r.digitos_inteiros || r.leitura}</span>`;
    if (r.tem_decimais && r.digitos_decimais) {
      html += `<span class="dec">,${r.digitos_decimais}</span>`;
    }
    digitsBlock.innerHTML = html;
    unitLabel.textContent = r.unidade || 'm³';
  }

  // badge confiança
  const confMap = { alta: 'conf-alta', média: 'conf-media', baixa: 'conf-baixa' };
  badgeConf.className = 'badge-conf ' + (isErro ? 'conf-baixa' : (confMap[r.confianca] || 'conf-media'));
  badgeConf.textContent = isErro ? 'Erro' : ('Confiança ' + (r.confianca || '—'));

  // observações
  resultObs.textContent = r.observacoes || '';

  resultPanel.style.display = 'flex';
}

function mostrarErro(msg) {
  ultimoResultado = { leitura: 'ERRO', confianca: 'baixa', observacoes: msg };
  mostrarResultado(ultimoResultado);
  resultPanel.style.display = 'flex';
}

// ── SALVAR ────────────────────────────────────────────────────
async function salvar() {
  if (!ultimoResultado || ultimoResultado.leitura === 'ERRO') {
    showToast('Nenhuma leitura válida para salvar.');
    return;
  }

  try {
    await fetch('/api/historico', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(ultimoResultado)
    });
    showToast('✓ Leitura salva!');
    // desabilita botão após salvar
    document.getElementById('btnSave').disabled = true;
    document.getElementById('btnSave').style.opacity = '.4';
  } catch {
    showToast('Erro ao salvar. Tente novamente.');
  }
}

// ── NOVA MEDIÇÃO ──────────────────────────────────────────────
function novaMedicao() {
  fileInput.value = '';
  previewImg.style.display    = 'none';
  captureIdle.style.display   = 'flex';
  captureOverlay.style.display = 'none';
  btnAnalisar.style.display   = 'none';
  resultPanel.style.display   = 'none';
  loadingState.style.display  = 'none';
  ultimoResultado = null;

  const btnSave = document.getElementById('btnSave');
  btnSave.disabled = false;
  btnSave.style.opacity = '1';
}

// ── HISTÓRICO ─────────────────────────────────────────────────
document.getElementById('btnHistToggle').addEventListener('click', abrirHistorico);

async function abrirHistorico() {
  histPanel.classList.add('open');
  histBackdrop.classList.add('open');
  await carregarHistorico();
}

function fecharHistorico() {
  histPanel.classList.remove('open');
  histBackdrop.classList.remove('open');
}

async function carregarHistorico() {
  histList.innerHTML = '<p class="hist-empty">Carregando...</p>';
  try {
    const resp = await fetch('/api/historico');
    const lista = await resp.json();

    if (!lista.length) {
      histList.innerHTML = '<p class="hist-empty">Nenhuma leitura salva ainda.</p>';
      return;
    }

    histList.innerHTML = lista.map(item => {
      const data = new Date(item.ts);
      const dataStr = data.toLocaleDateString('pt-BR') + ' ' + data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

      let leituraHtml;
      if (item.leitura === 'ERRO') {
        leituraHtml = '<span style="color:var(--danger)">ERRO</span>';
      } else {
        leituraHtml = `<span>${item.digitos_inteiros || item.leitura}</span>`;
        if (item.tem_decimais && item.digitos_decimais) {
          leituraHtml += `<span class="dec">,${item.digitos_decimais}</span>`;
        }
      }

      return `
        <div class="hist-item">
          <div class="hist-item-leitura">${leituraHtml} <small style="font-size:13px;color:var(--text3)">${item.unidade || 'm³'}</small></div>
          <div class="hist-item-meta">
            <span class="hist-item-data">${dataStr}</span>
            <span class="hist-item-obs">${item.observacoes || ''}</span>
          </div>
        </div>`;
    }).join('');
  } catch {
    histList.innerHTML = '<p class="hist-empty">Erro ao carregar histórico.</p>';
  }
}

// ── TOAST ─────────────────────────────────────────────────────
let toastTimer;
function showToast(msg) {
  clearTimeout(toastTimer);
  toast.textContent = msg;
  toast.classList.add('show');
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
}

// ── EXPOR FUNÇÕES GLOBAIS (chamadas pelo HTML) ─────────────────
window.analisar      = analisar;
window.salvar        = salvar;
window.novaMedicao   = novaMedicao;
window.fecharHistorico = fecharHistorico;
