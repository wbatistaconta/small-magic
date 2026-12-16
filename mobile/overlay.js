// Ajustes de celular por cima do jogo (não altera a lógica do jogo).
// - Um único botão: tela cheia (funciona no Chrome do Android).
// - Se o navegador perder o desenho (WebGL), recarrega sozinho, sem travar a tela.
// - Registra o service worker (PWA) para abrir mais rápido depois.
(() => {
  const KEY = 'small-magic.settings';
  const VER = 2;
  const touch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

  const read = () => {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; }
    catch { return {}; }
  };
  const write = (s) => {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
  };

  // Na primeira visita no celular, começa no modo leve (o mais rápido e o que
  // evita tela branca). Depois vale o que for escolhido no menu do jogo.
  if (touch) {
    const s = read();
    if ((s.v || 1) < VER) {
      if (!s.quality || s.quality === 'auto') s.quality = 'low';
      s.v = VER;
      write(s);
    }
  }

  // Contexto gráfico perdido (troca de app, memória): primeiro deixa o próprio
  // jogo tentar se recuperar sozinho (o Android muitas vezes devolve o desenho).
  // Recarregar sozinho era o que prendia a tela no "Waking the meadow": só
  // oferecemos o botão depois de 6s, nunca por conta própria.
  let espera = null, avisoPerda = null;
  const aviso = () => {
    if (avisoPerda) return;
    avisoPerda = document.createElement('div');
    avisoPerda.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:100001;background:#150f29f2;color:#f1d9a4;font:13px/1.5 system-ui,sans-serif;padding:12px 14px;border-radius:12px;max-width:88vw;text-align:center;box-shadow:0 4px 20px #0008';
    const txt = document.createElement('div');
    txt.textContent = 'O celular pausou o desenho do jogo. Se a imagem não voltar, recarregue:';
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = 'recarregar o jogo';
    b.style.cssText = 'margin-top:10px;min-height:44px;padding:10px 16px;border-radius:10px;border:1px solid #f1d9a4;background:#f1d9a4;color:#150f29;font:600 13px system-ui;letter-spacing:.06em;text-transform:uppercase';
    b.addEventListener('click', () => location.reload());
    avisoPerda.append(txt, b);
    document.body.appendChild(avisoPerda);
    setTimeout(() => { avisoPerda?.remove(); avisoPerda = null; }, 20000);
  };
  document.addEventListener('webglcontextlost', () => {
    clearTimeout(espera);
    espera = setTimeout(aviso, 6000);
  }, true);
  document.addEventListener('webglcontextrestored', () => {
    clearTimeout(espera);
    avisoPerda?.remove();
    avisoPerda = null;
  }, true);

  // Se o jogo não conseguir iniciar ("Could not start"), explica em português numa
  // linha, sem tapar a tela, com o motivo que o jogo registrou.
  const motivos = [];
  const erroOriginal = console.error.bind(console);
  console.error = (...a) => {
    try {
      const t = a.map((x) => String(x?.message ?? x)).join(' ');
      if (/loading failed/i.test(t)) motivos.push(t);
    } catch {}
    erroOriginal(...a);
  };
  const explicar = () => {
    try {
      const l = document.getElementById('loading');
      if (!l || !l.classList.contains('failed')) return;
      let p = document.getElementById('sm-explica');
      if (!p) {
        p = document.createElement('div');
        p.id = 'sm-explica';
        p.style.cssText = 'position:relative;z-index:7;margin:10px auto 0;max-width:34em;padding:0 16px;color:#f1d9a4;font:13px/1.5 system-ui,sans-serif;opacity:.9;text-align:center';
        l.insertAdjacentElement('afterend', p);
      }
      const r = motivos.join(' ').replace(/^loading failed:\s*/i, '').slice(0, 160);
      const detalhe = r ? ' [' + r + ']' : '';
      p.textContent = /webgl|context|graphics|gpu|shader/i.test(r)
        ? 'O gráfico do navegador falhou. Feche outras abas e apps, feche o Chrome por completo e abra de novo (ou reinicie o celular).' + detalhe
        : /memory|alloc/i.test(r)
          ? 'Faltou memória. Feche outros apps e recarregue a página.' + detalhe
          : r ? 'Motivo: ' + r : 'Não deu para iniciar o jogo. Recarregue a página.';
      if (!r && !p.dataset.tentou) { p.dataset.tentou = '1'; setTimeout(explicar, 800); }
    } catch {}
  };
  new MutationObserver(explicar).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });

  // ---------- tela cheia: o único botão ----------
  const full = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  let dica, tempoDica;
  const avisar = (txt) => {
    if (!dica) {
      dica = document.createElement('div');
      dica.style.cssText = 'position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:100001;background:#150f29e6;color:#f1d9a4;font:13px system-ui;padding:10px 14px;border-radius:10px;max-width:86vw;text-align:center;line-height:1.4';
      document.body.appendChild(dica);
    }
    dica.textContent = txt;
    clearTimeout(tempoDica);
    tempoDica = setTimeout(() => dica.remove(), 6000);
  };
  addEventListener('DOMContentLoaded', () => {
    const el = document.documentElement;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req) return; // sem enfeite: se o navegador não permite, o botão nem aparece
    const b = document.createElement('button');
    b.type = 'button';
    // (durante o jogo, em tela cheia, o botão vira um ✕ quase invisível: não tapa a visão)
    const rotulo = () => {
      if (full()) {
        b.textContent = '✕';
        b.style.minHeight = '34px';
        b.style.padding = '4px 10px';
        b.style.borderColor = 'transparent';
        b.style.background = 'transparent';
        b.style.color = 'rgba(241,217,164,.3)';
      } else {
        b.textContent = '⛶ tela cheia';
        b.style.minHeight = '48px';
        b.style.padding = '10px 16px';
        b.style.borderColor = '#f1d9a4cc';
        b.style.background = '#150f29f2';
        b.style.color = '#f1d9a4';
      }
    };
    Object.assign(b.style, {
      position: 'fixed', top: 'calc(8px + env(safe-area-inset-top, 0px))', right: 'calc(8px + env(safe-area-inset-right, 0px))', zIndex: 100000,
      borderRadius: '10px', border: '1px solid #f1d9a4cc',
      font: '600 14px system-ui, sans-serif',
      letterSpacing: '.08em', textTransform: 'uppercase', opacity: '1',
      cursor: 'pointer', touchAction: 'manipulation', pointerEvents: 'auto'
    });
    rotulo();
    b.addEventListener('click', (ev) => {
      ev.preventDefault(); ev.stopPropagation();
      if (full()) {
        const fn = document.exitFullscreen || document.webkitExitFullscreen;
        if (fn) { const p = fn.call(document); if (p && p.catch) p.catch(() => {}); }
        return;
      }
      let p;
      try { p = req.call(el); } // sem opções: é o que funciona no Chrome do Android
      catch {
        try { p = req.call(el, { navigationUI: 'hide' }); }
        catch { avisar('Este navegador não deixou entrar em tela cheia.'); return; }
      }
      if (p && p.catch) p.catch(() => avisar('Este navegador não deixou entrar em tela cheia.'));
    });
    document.body.appendChild(b);
    document.addEventListener('fullscreenchange', rotulo);
    document.addEventListener('webkitfullscreenchange', rotulo);
  });

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
})();
