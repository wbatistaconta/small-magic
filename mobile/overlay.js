// Ajustes de celular por cima do jogo (não altera a lógica do jogo).
// - Um único botão: tela cheia (funciona no Chrome do Android).
// - Vigia de tela branca: se o jogo abrir mas a imagem não aparecer, cai para o modo leve sozinho.
// - Mensagens de erro em português, no lugar do "reload the page" em inglês.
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

  // O padrão é "low": é o mais leve e pula o MSAA, que em vários celulares deixa a
  // tela branca com o som funcionando. Dá para subir a qualidade no menu do jogo.
  if (touch) {
    const s = read();
    if ((s.v || 1) < VER) {
      if (!s.quality || s.quality === 'auto') s.quality = 'low';
      s.v = VER;
      write(s);
    }
  }

  // ---------- aviso em vez de tela branca ----------
  let avisoAberto = false;
  const limparCaches = () => {
    const ps = [];
    if ('caches' in window) ps.push(caches.keys().then((ks) => Promise.all(ks.map((k) => caches.delete(k)))));
    if (navigator.serviceWorker?.getRegistrations) {
      ps.push(navigator.serviceWorker.getRegistrations().then((rs) => Promise.all(rs.map((r) => r.unregister()))));
    }
    return Promise.all(ps).catch(() => {});
  };
  const modoLeve = () => {
    const st = read();
    st.quality = 'low';
    st.v = VER;
    write(st);
    try { sessionStorage.setItem('small-magic.safe-tried', '1'); } catch {}
    limparCaches().finally(() => location.reload());
  };
  const nomeGpu = () => {
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl2') || c.getContext('webgl');
      if (!gl) return 'sem WebGL';
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      return String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).slice(0, 90);
    } catch { return '?'; }
  };
  const mostrarAviso = (motivo) => {
    if (avisoAberto) return;
    avisoAberto = true;
    const d = document.createElement('div');
    d.id = 'sm-aviso';
    d.style.cssText = 'position:fixed;inset:0;z-index:200000;display:flex;align-items:center;justify-content:center;padding:18px;background:#0d0919f2;color:#f6ead0;font:15px/1.55 system-ui,sans-serif';
    const c = document.createElement('div');
    c.style.cssText = 'max-width:420px;width:100%;background:#150f29;border:1px solid #f1d9a480;border-radius:14px;padding:18px 16px';
    c.innerHTML = '<b style="color:#f1d9a4;font-size:16px">O jogo não conseguiu desenhar a tela</b>' +
      '<p style="margin:10px 0 6px">O som pode até tocar, mas a imagem não aparece. Isso quase sempre é o WebGL, a parte gráfica do navegador, ou um navegador embutido de outro app.</p>' +
      '<p style="margin:6px 0 12px;opacity:.85;font-size:13px">Motivo: ' + motivo + '<br>Gráficos: ' + nomeGpu() + '</p>' +
      '<p style="margin:0 0 12px">O que resolve:</p>' +
      '<ol style="margin:0 0 14px 18px;padding:0">' +
      '<li>Abra este link no Chrome (não dentro do app do OpenBot nem de outro app)</li>' +
      '<li>Atualize o Chrome e o "Android System WebView" na Play Store</li>' +
      '<li>Feche apps pesados abertos e tente de novo</li>' +
      '</ol>';
    const b1 = document.createElement('button');
    b1.textContent = 'recarregar o jogo';
    b1.style.cssText = 'width:100%;min-height:48px;margin-bottom:8px;border-radius:10px;border:1px solid #f1d9a4;background:#f1d9a4;color:#150f29;font:600 14px system-ui;letter-spacing:.06em;text-transform:uppercase';
    b1.addEventListener('click', () => location.reload());
    const b1b = document.createElement('button');
    b1b.textContent = 'tentar modo leve';
    b1b.style.cssText = 'width:100%;min-height:48px;margin-bottom:8px;border-radius:10px;border:1px solid #f1d9a480;background:transparent;color:#f1d9a4;font:600 14px system-ui;letter-spacing:.06em;text-transform:uppercase';
    b1b.addEventListener('click', modoLeve);
    const b2 = document.createElement('button');
    b2.textContent = 'copiar o link';
    b2.style.cssText = 'width:100%;min-height:44px;border-radius:10px;border:1px solid #f1d9a480;background:transparent;color:#f1d9a4;font:13px system-ui;text-transform:uppercase;letter-spacing:.06em';
    b2.addEventListener('click', () => {
      navigator.clipboard?.writeText(location.href).then(() => { b2.textContent = 'link copiado'; }, () => {});
    });
    c.append(b1, b1b, b2);
    d.appendChild(c);
    document.body.appendChild(d);
  };

  // erros que indicam tela quebrada
  const pareceGrave = (txt) => /webgl|shader|context|three\./i.test(txt);
  addEventListener('error', (ev) => {
    const msg = String(ev.message || ev.error?.message || '');
    if (pareceGrave(msg)) mostrarAviso(msg.slice(0, 140));
  });
  addEventListener('unhandledrejection', (ev) => {
    const msg = String(ev.reason?.message || ev.reason || '');
    if (pareceGrave(msg)) mostrarAviso(msg.slice(0, 140));
  });
  // contexto gráfico perdido: o Android derruba o desenho do jogo quando você troca
  // de app ou aperta o celular demais. Tenta recarregar sozinho (até 2 vezes); se o
  // jogo se recuperar sozinho em 2,5s, cancela.
  let recarregarTimer = null;
  document.addEventListener('webglcontextlost', () => {
    let n = 0;
    try { n = parseInt(sessionStorage.getItem('small-magic.lost') || '0', 10) || 0; } catch {}
    if (n < 2) {
      try { sessionStorage.setItem('small-magic.lost', String(n + 1)); } catch {}
      clearTimeout(recarregarTimer);
      recarregarTimer = setTimeout(() => location.reload(), 2500);
    } else {
      mostrarAviso('o navegador perdeu o contexto gráfico várias vezes');
    }
  }, true);
  document.addEventListener('webglcontextrestored', () => {
    clearTimeout(recarregarTimer);
    try { sessionStorage.setItem('small-magic.lost', '0'); } catch {}
  }, true);
  const erroOriginal = console.error.bind(console);
  console.error = (...a) => {
    const txt = a.map((x) => String(x?.message ?? x)).join(' ');
    if (/shader error|webglprogram|context could not be created|error creating webgl/i.test(txt)) {
      mostrarAviso('erro gráfico do WebGL');
    }
    erroOriginal(...a);
  };

  // troca o texto em inglês de falha pelo aviso em português
  const traduzir = () => {
    const alvo = document.getElementById('said') || document.body;
    if (!alvo) return;
    const txt = alvo.innerText || '';
    if (/reload the page|turn on hardware acceleration/i.test(txt)) {
      mostrarAviso(/hardware acceleration/i.test(txt) ? 'aceleração de hardware desligada no navegador' : 'o navegador não conseguiu iniciar os gráficos (WebGL)');
    }
  };
  new MutationObserver(traduzir).observe(document.documentElement, { subtree: true, childList: true, characterData: true });

  // vigia de tela branca: amostra a imagem do jogo de vez em quando
  const amostrar = () => {
    const cv = document.querySelector('#view canvas');
    if (!cv || !cv.width) return null;
    try {
      const c = document.createElement('canvas');
      c.width = c.height = 32;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(cv, 0, 0, 32, 32);
      const d = g.getImageData(0, 0, 32, 32).data;
      let branco = 0, preto = 0;
      const total = d.length / 4;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], gg = d[i + 1], b = d[i + 2], a = d[i + 3];
        if (a === 0 || (r < 8 && gg < 8 && b < 8)) preto++;
        else if (r > 244 && gg > 244 && b > 244) branco++;
      }
      return { branco: branco / total, preto: preto / total };
    } catch { return null; }
  };
  addEventListener('load', () => {
    let seguidas = 0;
    const inicio = performance.now();
    const tick = () => {
      if (performance.now() - inicio > 7000 && !avisoAberto) {
        const a = amostrar();
        if (a && (a.branco > 0.97 || a.preto > 0.97)) seguidas++; else seguidas = 0;
        if (seguidas >= 3) {
          seguidas = 0;
          let tentou = false;
          try { tentou = sessionStorage.getItem('small-magic.safe-tried') === '1'; } catch {}
          const q = read().quality || 'low';
          if (!tentou && q !== 'low') modoLeve();
          else mostrarAviso(q === 'low' ? 'a tela ficou em branco mesmo no modo leve' : 'a tela ficou em branco');
        }
      }
      setTimeout(tick, 1600);
    };
    setTimeout(tick, 1600);
  });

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
