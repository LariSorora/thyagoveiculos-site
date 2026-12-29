(function () {
  'use strict';
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return [].slice.call((el || document).querySelectorAll(s)); };

  // menu mobile
  var btn = $('.menu-btn'), menu = $('#menu');
  if (btn && menu) btn.addEventListener('click', function () {
    var aberto = menu.classList.toggle('aberto');
    btn.setAttribute('aria-expanded', aberto);
  });

  // origem da visita: último canal conhecido, guardado por 30 dias, vira a sigla [Site-XX] na mensagem do WhatsApp
  var ler = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var gravar = function (k, v) { try { localStorage.setItem(k, v); } catch (e) { } };
  var descobrirOrigem = function () {
    var q = new URLSearchParams(location.search), h = '';
    try { h = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''; } catch (e) { }
    if (h === location.hostname.replace(/^www\./, '')) h = '';
    var fonte = (q.get('utm_source') || '').toLowerCase(), meio = (q.get('utm_medium') || '').toLowerCase();
    if (q.get('gclid') || q.get('gbraid') || q.get('wbraid') || /^(cpc|ppc|paid.*|ads?|anuncio)$/.test(meio)) return 'AD';
    if ((q.get('utm_campaign') || '').toLowerCase() === 'perfil') return 'PG';
    var f = fonte || h;
    if (!f) return q.get('fbclid') ? 'FB' : '';
    if (/instagram|^ig$/.test(f)) return 'IG';
    if (/facebook|^fb$|^m\.me$/.test(f)) return 'FB';
    if (/chatgpt|openai|perplexity|claude|gemini|copilot/.test(f)) return 'IA';
    if (/(^|\.)google\.|^google$|googlequicksearchbox/.test(f)) return 'GO';
    return 'OU';
  };
  var origem = descobrirOrigem(), guardada = (ler('origem') || '').split('|');
  if (origem) gravar('origem', origem + '|' + Date.now());
  else origem = guardada[0] && Date.now() - Number(guardada[1]) < 2592e6 ? guardada[0] : 'DI';
  $$('a[data-wa]').forEach(function (a) {
    try {
      var u = new URL(a.href), t = u.searchParams.get('text') || '', sigla = '[Site-' + origem + ']';
      // mensagens que terminam em "Procuro: " ficam com o final livre para o cliente completar
      var novo = /: ?$/.test(t) ? t.replace(/([.!] )([^.!]*: ?)$/, '$1' + sigla + ' $2') : t + '\n' + sigla;
      a.href = u.origin + u.pathname + '?text=' + encodeURIComponent(novo);
    } catch (e) { }
  });

  // confirmação do link que tira as visitas internas das métricas (?interno=1 liga, ?interno=0 desliga)
  var interno = new URLSearchParams(location.search).get('interno');
  if (interno === '1' || interno === '0') {
    var av = document.createElement('div');
    av.setAttribute('role', 'status');
    av.style.cssText = 'position:fixed;left:16px;right:16px;top:80px;z-index:999;max-width:420px;margin:auto;padding:16px 18px;border-radius:10px;background:#0f1f33;color:#fff;font-size:15px;line-height:1.45;box-shadow:0 8px 30px rgba(0,0,0,.35)';
    av.textContent = interno === '1' ? 'Pronto! As visitas deste navegador não entram mais nas métricas do site.' : 'As visitas deste navegador voltaram a entrar nas métricas do site.';
    if (interno === '1' && ler('interno') !== '1') av.textContent = 'Não foi possível salvar. Abra este link fora da janela anônima.';
    document.body.appendChild(av);
    setTimeout(function () { av.remove(); }, 9000);
    history.replaceState(null, '', location.pathname);
  }

  // mensuração: clique no WhatsApp (GA4 e Meta Pixel, se instalados)
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-wa]');
    if (!a) return;
    var dados = { local: a.getAttribute('data-wa'), ref: a.getAttribute('data-ref') || '', pagina: location.pathname, origem: origem };
    if (window.gtag) gtag('event', 'clique_whatsapp', dados);
    if (window.fbq) fbq('track', 'Contact', dados);
  });

  // ---------- galeria do carro ----------
  var gal = $('[data-galeria]');
  if (gal) {
    var trilho = $('.g-trilho', gal), fotos = $$('img', trilho), cont = $('.g-contador b', gal), minis = $$('.g-miniaturas button', gal);
    var atual = 0;
    var ir = function (i, suave) {
      i = Math.max(0, Math.min(fotos.length - 1, i));
      trilho.scrollTo({ left: i * trilho.clientWidth, behavior: suave === false ? 'auto' : 'smooth' });
    };
    var marcar = function (i) {
      atual = i;
      if (cont) cont.textContent = i + 1;
      minis.forEach(function (m, j) { if (j === i) { m.setAttribute('aria-current', 'true'); var c = m.parentNode; c.scrollLeft = m.offsetLeft - c.offsetLeft - (c.clientWidth - m.clientWidth) / 2; } else m.removeAttribute('aria-current'); });
    };
    var t;
    trilho.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(function () { marcar(Math.round(trilho.scrollLeft / trilho.clientWidth)); }, 60); }, { passive: true });
    minis.forEach(function (m) { m.addEventListener('click', function () { ir(+m.dataset.i); }); });
    var ant = $('.g-ant', gal), prox = $('.g-prox', gal);
    if (ant) ant.addEventListener('click', function () { ir(atual - 1); });
    if (prox) prox.addEventListener('click', function () { ir(atual + 1); });
    trilho.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') ir(atual - 1); if (e.key === 'ArrowRight') ir(atual + 1); });

    // tela cheia
    var lb = null;
    var abrir = function (i) {
      if (!lb) {
        lb = document.createElement('div');
        lb.className = 'lightbox';
        lb.setAttribute('role', 'dialog');
        lb.setAttribute('aria-modal', 'true');
        lb.setAttribute('aria-label', 'Fotos em tela cheia');
        lb.innerHTML = '<div class="lb-topo"><span class="lb-contador"><b>1</b> / ' + fotos.length + '</span><button type="button" class="lb-fechar" aria-label="Fechar">&times;</button></div><div class="lb-trilho"></div><button type="button" class="lb-seta lb-ant" aria-label="Foto anterior">&#8249;</button><button type="button" class="lb-seta lb-prox" aria-label="Próxima foto">&#8250;</button>';
        var lt = $('.lb-trilho', lb);
        fotos.forEach(function (f) { var d = document.createElement('div'); d.className = 'lb-item'; var im = document.createElement('img'); im.src = f.currentSrc || f.src; im.alt = f.alt; im.loading = 'lazy'; d.appendChild(im); lt.appendChild(d); });
        var lc = $('.lb-contador b', lb), tt;
        lt.addEventListener('scroll', function () { clearTimeout(tt); tt = setTimeout(function () { lc.textContent = Math.round(lt.scrollLeft / lt.clientWidth) + 1; }, 60); }, { passive: true });
        var lir = function (d) { lt.scrollBy({ left: d * lt.clientWidth, behavior: 'smooth' }); };
        $('.lb-ant', lb).addEventListener('click', function () { lir(-1); });
        $('.lb-prox', lb).addEventListener('click', function () { lir(1); });
        $('.lb-fechar', lb).addEventListener('click', fechar);
        document.addEventListener('keydown', function (e) {
          if (lb.hidden) return;
          if (e.key === 'Escape') fechar();
          if (e.key === 'ArrowLeft') lir(-1);
          if (e.key === 'ArrowRight') lir(1);
        });
        document.body.appendChild(lb);
      }
      lb.hidden = false;
      document.documentElement.classList.add('sem-rolagem');
      var lt2 = $('.lb-trilho', lb);
      lt2.scrollTo({ left: i * lt2.clientWidth, behavior: 'auto' });
      $('.lb-contador b', lb).textContent = i + 1;
      $('.lb-fechar', lb).focus();
    };
    var fechar = function () {
      var lt = $('.lb-trilho', lb), i = Math.round(lt.scrollLeft / lt.clientWidth);
      lb.hidden = true;
      document.documentElement.classList.remove('sem-rolagem');
      ir(i, false);
    };
    fotos.forEach(function (f, i) { f.addEventListener('click', function () { abrir(i); }); });
    var amp = $('.g-ampliar', gal);
    if (amp) amp.addEventListener('click', function () { abrir(atual); });
  }

  // ---------- filtros do catálogo ----------
  var grade = $('#grade');
  if (!grade) return;
  var q = $('#fq'), cat = $('#fcat'), cambio = $('#fcambio'), preco = $('#fpreco'), ano = $('#fano'), etiq = $('#fetiq'),
      contagem = $('#contagem'), mais = $('#filtros-mais'), nFiltros = $('#filtros-n'), limpar = $('#filtros-limpar');
  var selects = [cat, cambio, preco, ano, etiq].filter(Boolean);
  var cards = $$('.card-carro', grade);
  var norm = function (s) { return (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-'); };
  var params = new URLSearchParams(location.search);
  if (params.get('q')) q.value = params.get('q');
  if (etiq && params.get('etiqueta')) etiq.value = params.get('etiqueta');
  if (mais && window.matchMedia('(min-width: 861px)').matches) mais.open = true;
  var vazio = document.createElement('p'); vazio.className = 'vazio';
  vazio.textContent = 'Nenhum carro disponível com esses filtros agora. Que tal eu encontrar para você?';

  function filtrar() {
    var termo = norm(q.value).replace(/^-|-$/g, ''), n = 0;
    cards.forEach(function (c) {
      var d = c.dataset, ok =
        (!termo || termo.split('-').every(function (t) { return d.marca.indexOf(t) > -1; })) &&
        (!cat || !cat.value || d.cat === cat.value) &&
        (!cambio || !cambio.value || d.cambio === cambio.value) &&
        (!preco || !preco.value || (+d.preco <= +preco.value && d.status !== 'vendido')) &&
        (!ano || !ano.value || +d.ano >= +ano.value) &&
        (!etiq || !etiq.value || (d.etiq || '').split('|').indexOf(etiq.value) > -1);
      c.hidden = !ok; if (ok && d.status !== 'vendido') n++;
    });
    contagem.textContent = n === 1 ? '1 carro disponível' : n + ' carros disponíveis';
    var ativos = selects.filter(function (s) { return s.value; }).length;
    if (nFiltros) nFiltros.textContent = ativos ? ativos : '';
    if (n === 0 && !cards.some(function (c) { return !c.hidden; })) grade.appendChild(vazio); else if (vazio.parentNode) vazio.remove();
  }
  [q].concat(selects).forEach(function (el) { el.addEventListener('input', filtrar); el.addEventListener('change', filtrar); });
  if (limpar) limpar.addEventListener('click', function () { selects.forEach(function (s) { s.value = ''; }); q.value = ''; filtrar(); });
  filtrar();

  // ordenação (vendidos sempre no fim)
  var ordem = $('#fordem'), original = cards.slice();
  if (ordem) ordem.addEventListener('change', function () {
    var v = ordem.value, lista = original.slice();
    if (v) {
      var campo = v.split('-')[0], dir = v.split('-')[1] === 'asc' ? 1 : -1;
      lista.sort(function (a, b) {
        var va = a.dataset.status === 'vendido', vb = b.dataset.status === 'vendido';
        if (va !== vb) return va ? 1 : -1;
        return (+a.dataset[campo] - +b.dataset[campo]) * dir;
      });
    }
    lista.forEach(function (c) { grade.appendChild(c); });
    if (vazio.parentNode) grade.appendChild(vazio);
  });
})();
