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

  // Contexto gráfico perdido (troca de app, memória): recarrega sozinho, no
  // máximo 3 vezes seguidas; se o jogo se recuperar em 2,5s, cancela.
  let recarregar = null;
  document.addEventListener('webglcontextlost', () => {
    let n = 0;
    try { n = parseInt(sessionStorage.getItem('small-magic.lost') || '0', 10) || 0; } catch {}
    if (n >= 3) return; // deixa o próprio jogo tentar se recuperar
    try { sessionStorage.setItem('small-magic.lost', String(n + 1)); } catch {}
    clearTimeout(recarregar);
    recarregar = setTimeout(() => location.reload(), 2500);
  }, true);
  document.addEventListener('webglcontextrestored', () => {
    clearTimeout(recarregar);
    try { sessionStorage.setItem('small-magic.lost', '0'); } catch {}
  }, true);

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
    const rotulo = () => {
      b.textContent = full() ? '✕ sair da tela cheia' : '⛶ tela cheia';
    };
    rotulo();
    Object.assign(b.style, {
      position: 'fixed', top: 'calc(8px + env(safe-area-inset-top, 0px))', right: 'calc(8px + env(safe-area-inset-right, 0px))', zIndex: 100000,
      minHeight: '48px', padding: '10px 16px', borderRadius: '10px', border: '1px solid #f1d9a4cc',
      background: '#150f29f2', color: '#f1d9a4', font: '600 14px system-ui, sans-serif',
      letterSpacing: '.08em', textTransform: 'uppercase', opacity: '1',
      cursor: 'pointer', touchAction: 'manipulation', pointerEvents: 'auto'
    });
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
