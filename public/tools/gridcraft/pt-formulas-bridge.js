(() => {
  'use strict';

  const PT_TO_EN = {
    SOMA: 'SUM',
    'MÉDIA': 'AVERAGE',
    MEDIA: 'AVERAGE',
    'MÉDIA.SE': 'AVERAGEIF',
    'MEDIA.SE': 'AVERAGEIF',
    'MÉDIA.SES': 'AVERAGEIFS',
    'MEDIA.SES': 'AVERAGEIFS',
    'MÍNIMO': 'MIN',
    MINIMO: 'MIN',
    'MÍN': 'MIN',
    'MÁXIMO': 'MAX',
    MAXIMO: 'MAX',
    'MÁX': 'MAX',
    'CONT.NÚM': 'COUNT',
    'CONT.NUM': 'COUNT',
    'CONT.VALORES': 'COUNTA',
    'CONTAR.VAZIO': 'COUNTBLANK',
    'CONT.SE': 'COUNTIF',
    'CONT.SES': 'COUNTIFS',
    SOMASE: 'SUMIF',
    SOMASES: 'SUMIFS',
    SOMARPRODUTO: 'SUMPRODUCT',
    SUBTOTAL: 'SUBTOTAL',
    ARRED: 'ROUND',
    'ARREDONDAR.PARA.CIMA': 'ROUNDUP',
    'ARREDONDAR.PARA.BAIXO': 'ROUNDDOWN',
    TRUNCAR: 'TRUNC',
    RAIZ: 'SQRT',
    'POTÊNCIA': 'POWER',
    POTENCIA: 'POWER',
    MULT: 'PRODUCT',
    MED: 'MEDIAN',
    MODO: 'MODE',
    MAIOR: 'LARGE',
    MENOR: 'SMALL',
    'ALEATÓRIO': 'RAND',
    ALEATORIO: 'RAND',
    'ALEATÓRIOENTRE': 'RANDBETWEEN',
    ALEATORIOENTRE: 'RANDBETWEEN',
    DESVPAD: 'STDEV',
    'DESVPAD.A': 'STDEV.S',
    'DESVPAD.P': 'STDEV.P',
    SE: 'IF',
    SES: 'IFS',
    SEERRO: 'IFERROR',
    SENÃODISP: 'IFNA',
    'SE.NÃO.DISP': 'IFNA',
    E: 'AND',
    OU: 'OR',
    'NÃO': 'NOT',
    NAO: 'NOT',
    CONCATENAR: 'CONCATENATE',
    ARRUMAR: 'TRIM',
    'MAIÚSCULA': 'UPPER',
    MAIUSCULA: 'UPPER',
    'MINÚSCULA': 'LOWER',
    MINUSCULA: 'LOWER',
    'PRI.MAIÚSCULA': 'PROPER',
    'PRI.MAIUSCULA': 'PROPER',
    'NÚM.CARACT': 'LEN',
    'NUM.CARACT': 'LEN',
    ESQUERDA: 'LEFT',
    DIREITA: 'RIGHT',
    'EXT.TEXTO': 'MID',
    LOCALIZAR: 'FIND',
    PROCURAR: 'SEARCH',
    SUBSTITUIR: 'SUBSTITUTE',
    MUDAR: 'REPLACE',
    VALOR: 'VALUE',
    TEXTO: 'TEXT',
    HOJE: 'TODAY',
    AGORA: 'NOW',
    DATA: 'DATE',
    ANO: 'YEAR',
    'MÊS': 'MONTH',
    MES: 'MONTH',
    DIA: 'DAY',
    'DIA.DA.SEMANA': 'WEEKDAY',
    HORA: 'HOUR',
    MINUTO: 'MINUTE',
    SEGUNDO: 'SECOND',
    DATADIF: 'DATEDIF',
    'DIATRABALHOTOTAL': 'NETWORKDAYS',
    PROCV: 'VLOOKUP',
    PROCH: 'HLOOKUP',
    PROCX: 'XLOOKUP',
    CORRESP: 'MATCH',
    'ÍNDICE': 'INDEX',
    INDICE: 'INDEX',
    ESCOLHER: 'CHOOSE',
    DESLOC: 'OFFSET',
    INDIRETO: 'INDIRECT',
    LIN: 'ROW',
    COL: 'COLUMN',
    LINS: 'ROWS',
    COLS: 'COLUMNS',
    'ÉCÉL.VAZIA': 'ISBLANK',
    'ECEL.VAZIA': 'ISBLANK',
    'ÉNÚM': 'ISNUMBER',
    ENUM: 'ISNUMBER',
    'ÉTEXTO': 'ISTEXT',
    ETEXTO: 'ISTEXT',
    'ÉERROS': 'ISERROR',
    EERROS: 'ISERROR',
    'ÉNÃO.DISP': 'ISNA',
    'ENAO.DISP': 'ISNA',
    PGTO: 'PMT',
    VP: 'PV',
    VF: 'FV',
    TAXA: 'RATE',
    NPER: 'NPER',
    TIR: 'IRR',
    VPL: 'NPV'
  };

  function translateFormula(raw) {
    if (typeof raw !== 'string') return raw;
    const trimmed = raw.trimStart();
    if (!trimmed.startsWith('=')) return raw;

    let out = '';
    let i = 0;
    while (i < raw.length) {
      const ch = raw[i];
      if (ch === '"') {
        let j = i + 1;
        while (j < raw.length) {
          if (raw[j] === '"' && raw[j + 1] === '"') { j += 2; continue; }
          if (raw[j] === '"') { j++; break; }
          j++;
        }
        out += raw.slice(i, j);
        i = j;
        continue;
      }
      if (ch === ';') {
        out += ',';
        i++;
        continue;
      }
      if (/[A-Za-zÀ-ÿ_]/.test(ch)) {
        let j = i + 1;
        while (j < raw.length && /[A-Za-zÀ-ÿ_.0-9]/.test(raw[j])) j++;
        const word = raw.slice(i, j);
        const upper = word.toUpperCase();
        let k = j;
        while (k < raw.length && raw[k] === ' ') k++;
        if (raw[k] === '(' && PT_TO_EN[upper]) {
          out += PT_TO_EN[upper];
        } else if (upper === 'VERDADEIRO') {
          out += 'TRUE';
        } else if (upper === 'FALSO') {
          out += 'FALSE';
        } else {
          out += word;
        }
        i = j;
        continue;
      }
      out += ch;
      i++;
    }
    return out;
  }

  // Live keystroke translation when typing formulas directly in Nolvya Sheets cells
  let inFormula = false;
  let formulaBuf = '';
  let dispatchingKey = false;

  function isInsideQuotes(s) {
    let q = 0;
    for (let i = 0; i < s.length; i++) if (s[i] === '"') q++;
    return q % 2 === 1;
  }

  function sendKey(target, key, code, keyCode) {
    dispatchingKey = true;
    try {
      const opts = { key, code: code || key, keyCode: keyCode || key.charCodeAt(0), which: keyCode || key.charCodeAt(0), bubbles: true, cancelable: true };
      target.dispatchEvent(new KeyboardEvent('keydown', opts));
      target.dispatchEvent(new KeyboardEvent('keyup', opts));
    } finally {
      dispatchingKey = false;
    }
  }

  function sendPaste(target, text) {
    try {
      const dt = new DataTransfer();
      dt.setData('text/plain', text);
      dispatchingSynthetic = true;
      target.dispatchEvent(new ClipboardEvent('paste', {
        bubbles: true,
        cancelable: true,
        clipboardData: dt
      }));
    } catch (_) {
      for (const ch of text) {
        sendKey(target, ch, ch === '(' ? 'Digit9' : ch === ',' ? 'Comma' : '', ch.charCodeAt(0));
      }
    } finally {
      dispatchingSynthetic = false;
    }
  }

  function replaceTrailing(target, removeLen, replacement) {
    for (let i = 0; i < removeLen; i++) sendKey(target, 'Backspace', 'Backspace', 8);
    sendPaste(target, replacement);
  }

  function updateLiveHint() {
    const el = document.getElementById('nolvyaPtLiveHint');
    if (!el) return;
    if (!inFormula || isInsideQuotes(formulaBuf)) { el.hidden = true; return; }
    const m = /([A-Za-zÀ-ÿ_][A-Za-zÀ-ÿ_.0-9]*)$/.exec(formulaBuf);
    if (!m) { el.hidden = true; return; }
    const typed = m[1].toUpperCase();
    if (PT_TO_EN[typed]) {
      el.textContent = `${typed} → ${PT_TO_EN[typed]}(  · pressione ( ou Tab`;
      el.hidden = false;
      return;
    }
    const matches = Object.keys(PT_TO_EN).filter(k => k.startsWith(typed)).slice(0, 4);
    if (matches.length && typed.length >= 2) {
      el.textContent = matches.map(k => `${k}→${PT_TO_EN[k]}`).join(' · ');
      el.hidden = false;
    } else {
      el.hidden = true;
    }
  }

  window.addEventListener('pointerdown', () => { inFormula = false; formulaBuf = ''; updateLiveHint(); }, true);

  window.addEventListener('keydown', (e) => {
    if (dispatchingKey || dispatchingSynthetic) return;
    if (e.target && e.target.closest && e.target.closest('#nolvyaPtFormulaBridge')) return;
    if (e.ctrlKey || e.metaKey || e.altKey) {
      if (e.key.toLowerCase() === 'v') { inFormula = false; formulaBuf = ''; updateLiveHint(); }
      return;
    }

    const target = e.target || document.body;

    if (e.key === 'Escape') {
      inFormula = false;
      formulaBuf = '';
      updateLiveHint();
      return;
    }

    if (e.key === 'Tab') {
      if (inFormula && !isInsideQuotes(formulaBuf)) {
        const m = /([A-Za-zÀ-ÿ_][A-Za-zÀ-ÿ_.0-9]*)$/.exec(formulaBuf);
        if (m && PT_TO_EN[m[1].toUpperCase()]) {
          const en = PT_TO_EN[m[1].toUpperCase()];
          e.preventDefault();
          e.stopImmediatePropagation();
          replaceTrailing(target, m[1].length, en + '(');
          formulaBuf = formulaBuf.slice(0, -m[1].length) + en + '(';
          updateLiveHint();
          return;
        }
      }
      inFormula = false;
      formulaBuf = '';
      updateLiveHint();
      return;
    }

    if (e.key === 'Enter') {
      if (inFormula && !isInsideQuotes(formulaBuf)) {
        const m = /([A-Za-zÀ-ÿ_][A-Za-zÀ-ÿ_.0-9]*)$/.exec(formulaBuf);
        if (m) {
          const u = m[1].toUpperCase();
          if (u === 'VERDADEIRO' || u === 'FALSO') {
            e.preventDefault();
            e.stopImmediatePropagation();
            replaceTrailing(target, m[1].length, u === 'VERDADEIRO' ? 'TRUE' : 'FALSE');
            sendKey(target, 'Enter', 'Enter', 13);
          }
        }
      }
      inFormula = false;
      formulaBuf = '';
      updateLiveHint();
      return;
    }

    if (e.key === 'Backspace') {
      if (inFormula) {
        formulaBuf = formulaBuf.slice(0, -1);
        if (!formulaBuf.startsWith('=')) { inFormula = false; formulaBuf = ''; }
        updateLiveHint();
      }
      return;
    }

    if (e.key.length !== 1) return;

    if (!inFormula) {
      if (e.key === '=') {
        inFormula = true;
        formulaBuf = '=';
        updateLiveHint();
      }
      return;
    }

    const inQuotes = isInsideQuotes(formulaBuf);
    if (!inQuotes) {
      if (e.key === '(') {
        const m = /([A-Za-zÀ-ÿ_][A-Za-zÀ-ÿ_.0-9]*)$/.exec(formulaBuf);
        if (m) {
          const en = PT_TO_EN[m[1].toUpperCase()];
          if (en) {
            e.preventDefault();
            e.stopImmediatePropagation();
            replaceTrailing(target, m[1].length, en + '(');
            formulaBuf = formulaBuf.slice(0, -m[1].length) + en + '(';
            updateLiveHint();
            return;
          }
        }
      } else if (e.key === ';') {
        e.preventDefault();
        e.stopImmediatePropagation();
        const m = /([A-Za-zÀ-ÿ_][A-Za-zÀ-ÿ_.0-9]*)$/.exec(formulaBuf);
        if (m && (m[1].toUpperCase() === 'VERDADEIRO' || m[1].toUpperCase() === 'FALSO')) {
          const b = m[1].toUpperCase() === 'VERDADEIRO' ? 'TRUE' : 'FALSE';
          replaceTrailing(target, m[1].length, b + ',');
          formulaBuf = formulaBuf.slice(0, -m[1].length) + b + ',';
        } else {
          sendPaste(target, ',');
          formulaBuf += ',';
        }
        updateLiveHint();
        return;
      } else if (e.key === ')') {
        const m = /([A-Za-zÀ-ÿ_][A-Za-zÀ-ÿ_.0-9]*)$/.exec(formulaBuf);
        if (m && (m[1].toUpperCase() === 'VERDADEIRO' || m[1].toUpperCase() === 'FALSO')) {
          e.preventDefault();
          e.stopImmediatePropagation();
          const b = m[1].toUpperCase() === 'VERDADEIRO' ? 'TRUE' : 'FALSE';
          replaceTrailing(target, m[1].length, b + ')');
          formulaBuf = formulaBuf.slice(0, -m[1].length) + b + ')';
          updateLiveHint();
          return;
        }
      }
    }

    formulaBuf += e.key;
    updateLiveHint();
  }, true);

  // Intercept paste events so Portuguese formulas pasted into Nolvya Sheets are automatically converted to EN
  let dispatchingSynthetic = false;
  window.addEventListener('paste', (e) => {
    if (dispatchingSynthetic) return;
    const text = e.clipboardData?.getData('text/plain');
    if (!text || !text.trimStart().startsWith('=')) return;
    const translated = translateFormula(text);
    if (translated === text) return;
    try {
      const dt = new DataTransfer();
      dt.setData('text/plain', translated);
      const target = e.target || document.body;
      e.preventDefault();
      e.stopImmediatePropagation();
      dispatchingSynthetic = true;
      target.dispatchEvent(new ClipboardEvent('paste', {
        bubbles: true,
        cancelable: true,
        clipboardData: dt
      }));
    } catch (_) {
      // Fallback: let original paste proceed
    } finally {
      dispatchingSynthetic = false;
    }
  }, true);

  // Compact floating PT -> EN formula helper for typing/converting formulas
  function mountHelper() {
    if (document.getElementById('nolvyaPtFormulaBridge')) return;
    const wrap = document.createElement('div');
    wrap.id = 'nolvyaPtFormulaBridge';
    wrap.innerHTML = `
      <style>
        #nolvyaPtFormulaBridge{position:fixed;left:12px;bottom:12px;z-index:9998;font:12px/1.4 system-ui,-apple-system,Segoe UI,sans-serif;color:#171b18}
        #nolvyaPtFormulaBridge .pt-toggle{height:30px;padding:0 11px;border:1px solid #d5dbd0;border-radius:7px;background:#fff;color:#171b18;font:600 11px/1 inherit;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.08)}
        #nolvyaPtFormulaBridge .pt-toggle:hover{background:#f5f7f2}
        #nolvyaPtFormulaBridge .pt-box{display:none;width:min(380px,calc(100vw - 24px));padding:12px;border:1px solid #d5dbd0;border-radius:9px;background:#fff;box-shadow:0 8px 24px rgba(0,0,0,.14);gap:8px}
        #nolvyaPtFormulaBridge.is-open .pt-box{display:grid}
        #nolvyaPtFormulaBridge.is-open .pt-toggle{display:none}
        #nolvyaPtFormulaBridge .pt-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
        #nolvyaPtFormulaBridge .pt-head strong{font-size:12px}
        #nolvyaPtFormulaBridge .pt-close{border:0;background:none;color:#626c63;font:600 11px inherit;cursor:pointer}
        #nolvyaPtFormulaBridge input{width:100%;box-sizing:border-box;height:32px;padding:0 9px;border:1px solid #d5dbd0;border-radius:6px;font:12px ui-monospace,monospace;outline:none}
        #nolvyaPtFormulaBridge input:focus{border-color:#5b8c2a}
        #nolvyaPtFormulaBridge .pt-out{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 9px;border:1px solid #e5e9e0;border-radius:6px;background:#f7f8f4;font:11px ui-monospace,monospace;word-break:break-all}
        #nolvyaPtFormulaBridge .pt-copy{height:26px;padding:0 10px;border:1px solid #b4df53;border-radius:5px;background:#c8f169;color:#182016;font:600 11px/1 system-ui,sans-serif;cursor:pointer;flex:none}
        #nolvyaPtFormulaBridge .pt-hint{font-size:10px;color:#687269}
      </style>
      <div id="nolvyaPtLiveHint" hidden style="margin-bottom:6px;padding:5px 9px;border:1px solid #b4df53;border-radius:6px;background:#f5f9ed;color:#182016;font:600 11px ui-monospace,monospace;box-shadow:0 2px 8px rgba(0,0,0,.08)"></div>
      <button type="button" class="pt-toggle" title="Tradutor de fórmulas PT → EN">Fórmulas PT</button>
      <div class="pt-box" role="dialog" aria-label="Tradutor de fórmulas PT para EN">
        <div class="pt-head">
          <strong>Fórmulas em Português (PT → EN)</strong>
          <button type="button" class="pt-close">Fechar</button>
        </div>
        <input type="text" placeholder="Ex: =SOMA(A1:A10) ou =SE(A1>5; &quot;Sim&quot;; &quot;Não&quot;)" aria-label="Digite sua fórmula em português">
        <div class="pt-out">
          <span class="pt-res">=SUM(A1:A10)</span>
          <button type="button" class="pt-copy">Copiar</button>
        </div>
        <div class="pt-hint">Dica: colar (Ctrl+V) uma fórmula em português direto na célula também traduz automaticamente.</div>
      </div>
    `;
    document.body.appendChild(wrap);
    const input = wrap.querySelector('input');
    const res = wrap.querySelector('.pt-res');
    const copyBtn = wrap.querySelector('.pt-copy');
    const sync = () => { res.textContent = translateFormula(input.value || '=SOMA(A1:A10)'); };
    wrap.querySelector('.pt-toggle').addEventListener('click', () => { wrap.classList.add('is-open'); input.focus(); });
    wrap.querySelector('.pt-close').addEventListener('click', () => wrap.classList.remove('is-open'));
    input.addEventListener('input', sync);
    const copyNow = async () => {
      const val = translateFormula(input.value || '=SOMA(A1:A10)');
      try { await navigator.clipboard.writeText(val); copyBtn.textContent = 'Copiado!'; setTimeout(() => { copyBtn.textContent = 'Copiar'; }, 1400); } catch (_) {}
    };
    copyBtn.addEventListener('click', copyNow);
    input.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') { ev.preventDefault(); copyNow(); }
      if (ev.key === 'Escape') { wrap.classList.remove('is-open'); }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountHelper);
  else mountHelper();

  window.NolvyaSheetsPtBridge = Object.freeze({ translateFormula, PT_TO_EN });
})();
