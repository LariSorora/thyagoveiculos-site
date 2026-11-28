(function () {
  'use strict';
  // menu mobile
  var btn = document.querySelector('.menu-btn'), menu = document.getElementById('menu');
  if (btn && menu) btn.addEventListener('click', function () {
    var aberto = menu.classList.toggle('aberto');
    btn.setAttribute('aria-expanded', aberto);
  });

  // mensuração: clique no WhatsApp (GA4 e Meta Pixel, se instalados)
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-wa]');
    if (!a) return;
    var dados = { local: a.getAttribute('data-wa'), ref: a.getAttribute('data-ref') || '', pagina: location.pathname };
    if (window.gtag) gtag('event', 'clique_whatsapp', dados);
    if (window.fbq) fbq('track', 'Contact', dados);
  });

  // galeria do carro
  var principal = document.getElementById('foto-principal');
  document.querySelectorAll('[data-foto]').forEach(function (b) {
    b.addEventListener('click', function () { principal.src = b.getAttribute('data-foto'); });
  });

  // filtros do catálogo
  var grade = document.getElementById('grade');
  if (!grade) return;
  var q = document.getElementById('fq'), cat = document.getElementById('fcat'), cambio = document.getElementById('fcambio'),
      preco = document.getElementById('fpreco'), ano = document.getElementById('fano'), etiq = document.getElementById('fetiq'), contagem = document.getElementById('contagem');
  var cards = [].slice.call(grade.querySelectorAll('.card-carro'));
  var norm = function (s) { return (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-'); };
  var params = new URLSearchParams(location.search);
  if (params.get('q')) q.value = params.get('q');
  if (etiq && params.get('etiqueta')) etiq.value = params.get('etiqueta');
  var vazio = document.createElement('p'); vazio.className = 'vazio';
  vazio.textContent = 'Nenhum carro disponível com esses filtros agora. Que tal eu encontrar para você?';

  function filtrar() {
    var termo = norm(q.value).replace(/^-|-$/g, ''), n = 0;
    cards.forEach(function (c) {
      var d = c.dataset, ok =
        (!termo || termo.split('-').every(function (t) { return d.marca.indexOf(t) > -1; })) &&
        (!cat.value || d.cat === cat.value) &&
        (!cambio.value || d.cambio === cambio.value) &&
        (!preco.value || (+d.preco <= +preco.value && d.status !== 'vendido')) &&
        (!ano.value || +d.ano >= +ano.value) &&
        (!etiq || !etiq.value || (d.etiq || '').split('|').indexOf(etiq.value) > -1);
      c.hidden = !ok; if (ok && d.status !== 'vendido') n++;
    });
    contagem.textContent = n === 1 ? '1 carro disponível' : n + ' carros disponíveis';
    if (n === 0 && !cards.some(function (c) { return !c.hidden; })) grade.appendChild(vazio); else if (vazio.parentNode) vazio.remove();
  }
  [q, cat, cambio, preco, ano, etiq].filter(Boolean).forEach(function (el) { el.addEventListener('input', filtrar); el.addEventListener('change', filtrar); });
  filtrar();

  // ordenação (vendidos sempre no fim)
  var ordem = document.getElementById('fordem'), original = cards.slice();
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
