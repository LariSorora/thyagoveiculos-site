// Gera o site estático em /dist a partir de /content.
// Uso: node build.js   ("indexar": true em content/site.json libera o Google; versões de teste ficam sempre noindex)
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const OUT = path.join(ROOT, 'dist');
const HOJE = new Date();
const HOJE_ISO = HOJE.toISOString().slice(0, 10);
const site = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/site.json'), 'utf8'));
// Só a versão oficial (branch main no Cloudflare) entra no Google. Prévias de outros branches e o Netlify ficam fora.
const VERSAO_TESTE = Boolean(process.env.NETLIFY) || Boolean(process.env.CF_PAGES_BRANCH && process.env.CF_PAGES_BRANCH !== 'main');
const INDEXAR = site.indexar === true && !VERSAO_TESTE;
// Nota e total do Google, gravados por src/atualiza-avaliacoes.js
const resumoArq = path.join(ROOT, 'content/google-resumo.json');
if (fs.existsSync(resumoArq)) {
  const g = JSON.parse(fs.readFileSync(resumoArq, 'utf8'));
  if (g.nota && g.total) {
    site.google_nota = g.nota;
    site.google_avaliacoes = g.total;
    site.numeros = site.numeros.map(n => /estrelas no Google/.test(n.rotulo) ? { valor: g.nota, rotulo: `estrelas no Google, com ${g.total} avaliações` } : n);
  }
}
const sitemap = [];
const ETIQUETAS = ['Laudo cautelar 100%', 'Laudo cautelar aprovado', 'Baixa quilometragem', 'Único dono', 'Abaixo da FIPE'];
const CH = site.car_hunter_valor;
// Versão dos arquivos CSS/JS: muda sempre que o conteúdo muda, para o celular não usar versão antiga guardada em cache
const versao = f => require('crypto').createHash('md5').update(fs.readFileSync(path.join(ROOT, 'static/assets', f))).digest('hex').slice(0, 8);
const V_CSS = versao('site.css');
const V_JS = versao('site.js');

// ---------- utilidades ----------
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slugify = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const brl = v => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const km = v => Number(v).toLocaleString('pt-BR') + ' km';
const wa = msg => `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(msg)}`;
const write = (rel, html) => { const f = path.join(OUT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html); };
const abs = p => site.url.replace(/\/$/, '') + p;
const avisos = [];
const lerPasta = dir => {
  const d = path.join(ROOT, dir);
  if (!fs.existsSync(d)) return [];
  return fs.readdirSync(d).filter(f => f.endsWith('.json')).map(f => {
    try { const o = JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')); o._arquivo = f; return o; }
    catch (e) { avisos.push(`${dir}/${f} ignorado: JSON inválido (${e.message})`); return null; }
  }).filter(Boolean);
};
// "79.900", "R$ 79.900,00" ou 79900 viram 79900
const numero = v => typeof v === 'number' ? v : Number(String(v ?? '').replace(/[^\d,]/g, '').replace(/,\d{1,2}$/, '').replace(/,/g, '')) || 0;
const EXT_FOTO = /\.(jpe?g|png|webp)$/i;
// Fotos da pasta static/assets/carros/<REF>/, em ordem de nome (a primeira é a capa)
const fotosDaPasta = ref => {
  const d = path.join(ROOT, 'static/assets/carros', String(ref));
  if (!fs.existsSync(d) || !fs.statSync(d).isDirectory()) return [];
  return fs.readdirSync(d).filter(f => EXT_FOTO.test(f)).sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true })).map(f => `/assets/carros/${encodeURIComponent(String(ref))}/${encodeURIComponent(f)}`);
};
const plural = (n, s, p) => `${n} ${n === 1 ? s : p}`;
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');

// ---------- dados ----------
const carros = lerPasta('content/carros')
  .filter(c => {
    const falta = ['ref', 'marca', 'modelo', 'ano_modelo', 'preco', 'km'].filter(k => !c[k]);
    if (falta.length) { avisos.push(`content/carros/${c._arquivo} ignorado: faltam ${falta.join(', ')}`); return false; }
    return true;
  })
  .map(c => {
    c.ref = String(c.ref).trim();
    c.status = ['disponivel', 'reservado', 'vendido'].includes(c.status) ? c.status : 'disponivel';
    for (const k of ['ano_fabricacao', 'ano_modelo', 'km', 'preco', 'preco_anterior', 'fipe']) if (c[k] !== undefined && c[k] !== '') c[k] = numero(c[k]);
    c.ano_fabricacao = c.ano_fabricacao || c.ano_modelo;
    c.versao = c.versao || '';
    for (const k of ['cambio', 'combustivel', 'categoria', 'cor']) c[k] = c[k] || '';
    c.fotos = [...(c.fotos || []), ...fotosDaPasta(c.ref)].filter((f, i, a) => f && a.indexOf(f) === i);
    return c;
  })
  .filter(c => {
    if (c.fotos.length || c.exemplo) return true;
    avisos.push(`Carro ${c.ref} (${c.marca} ${c.modelo}) fora do site: ainda sem fotos`);
    return false;
  })
  .map(c => {
    c.titulo = `${c.marca} ${c.modelo} ${c.versao}`.trim();
    c.ano = `${c.ano_fabricacao}/${c.ano_modelo}`;
    c.slug = slugify(`${c.marca} ${c.modelo} ${c.versao} ${c.ano_modelo} rio preto ${c.ref}`);
    c.url = `/carros/${c.slug}/`;
    c.capa = c.fotos[0] || '/assets/carro-placeholder.svg';
    c.vendido = c.status === 'vendido';
    c.curadoria = (c.curadoria || []).filter(Boolean);
    c.origem = c.origem === 'Particular' ? 'Particular' : 'Loja parceira';
    c.dias = c.data_entrada ? Math.floor((HOJE - new Date(c.data_entrada)) / 864e5) : 999;
    c.novo = !c.vendido && c.dias <= 10;
    c.baixou = !c.vendido && c.preco_anterior && Number(c.preco_anterior) > Number(c.preco);
    c.abaixoFipe = c.fipe && Number(c.fipe) > Number(c.preco) ? Number(c.fipe) - Number(c.preco) : 0;
    const et = new Set((c.etiquetas || []).map(e => e === 'Laudo cautelar' ? 'Laudo cautelar aprovado' : e).filter(e => ETIQUETAS.includes(e)));
    if (c.abaixoFipe) et.add('Abaixo da FIPE');
    if (et.has('Laudo cautelar 100%')) et.delete('Laudo cautelar aprovado');
    c.etiquetas = ETIQUETAS.filter(e => et.has(e));
    c.premium = c.etiquetas.length > 0;
    c.marcaSlug = slugify(c.marca);
    c.catSlug = slugify(c.categoria);
    return c;
  })
  .sort((a, b) => (a.vendido - b.vendido) || (b.destaque - a.destaque) || (a.dias - b.dias) || String(b.ref).localeCompare(String(a.ref)));
const disponiveis = carros.filter(c => !c.vendido);
const premium = disponiveis.filter(c => c.premium);
const entregas = lerPasta('content/entregas').sort((a, b) => String(b.data || '').localeCompare(String(a.data || '')));
const temExemplo = carros.some(c => c.exemplo);
const avaliacoesArq = path.join(ROOT, 'content/avaliacoes.json');
const reviews = fs.existsSync(avaliacoesArq) ? JSON.parse(fs.readFileSync(avaliacoesArq, 'utf8')).filter(r => r.texto && Number(r.nota) >= 4).sort((a, b) => String(b.data || '').localeCompare(String(a.data || ''))) : [];

const MSG = {
  geral: 'Olá, Thyago! Vim pelo site e quero ajuda para encontrar um carro.',
  hunter: 'Olá, Thyago! Vim pelo site e quero o serviço de Car Hunter. Procuro: ',
  vender: 'Olá, Thyago! Vim pelo site e quero vender meu carro. Modelo e ano: ',
  carro: c => `Olá, Thyago! Vim pelo site e quero o ${c.marca} ${c.modelo} ${c.ano_modelo} (REF ${c.ref}).\n${abs(c.url)}`,
  troca: c => `Olá, Thyago! Tenho interesse no ${c.marca} ${c.modelo} ${c.ano_modelo} (REF ${c.ref}) e quero dar meu carro na troca. Meu carro: `,
  parecido: c => `Olá, Thyago! Vi que o ${c.marca} ${c.modelo} ${c.ano_modelo} (REF ${c.ref}) foi vendido. Quero um parecido.`,
  lista: nome => `Olá, Thyago! Vim pelo site, vi a página "${nome}" e quero ajuda para escolher.`,
};

// ---------- agrupamentos ----------
const grupo = (lista, chave) => lista.reduce((m, c) => ((m[c[chave]] = m[c[chave]] || []).push(c), m), {});
const porMarca = grupo(carros, 'marcaSlug');
const porCat = grupo(carros, 'catSlug');
const marcas = Object.keys(porMarca).map(s => ({ slug: s, nome: porMarca[s][0].marca, n: porMarca[s].filter(c => !c.vendido).length })).filter(m => m.n).sort((a, b) => b.n - a.n || a.nome.localeCompare(b.nome));
const CAT_PLURAL = { hatch: 'Hatches', seda: 'Sedãs', suv: 'SUVs', picape: 'Picapes', minivan: 'Minivans', utilitario: 'Utilitários' };
const categorias = Object.keys(porCat).map(s => ({ slug: s, nome: porCat[s][0].categoria, plural: CAT_PLURAL[s] || porCat[s][0].categoria, n: porCat[s].filter(c => !c.vendido).length })).filter(c => c.n).sort((a, b) => b.n - a.n);
const faixas = [50, 70, 100, 150].map(v => ({ v, slug: `ate-${v}-mil`, nome: `Carros até ${v} mil`, lista: disponiveis.filter(c => c.preco <= v * 1000) })).filter(f => f.lista.length);
const automaticos = disponiveis.filter(c => c.cambio !== 'Manual');
const cidades = site.regiao.filter(c => c !== site.cidade).map(c => ({ nome: c, slug: slugify(c) }));

// ---------- ícones ----------
const ico = {
  wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.7a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.2-.2-.5-.3Z"/></svg>',
  seta: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  relogio: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  escudo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 5 6v5.5c0 4.3 3 8 7 9.5 4-1.5 7-5.2 7-9.5V6l-7-3Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="m9 12 2 2 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  lupa: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="m16 16 4.5 4.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  estrela: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9L12 3.5Z" fill="currentColor"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="m10 8.5 5.5 3.5-5.5 3.5Z" fill="currentColor"/></svg>',
  troca: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h13l-3-3M20 16H7l3 3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  premium: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5 8 12l4-6 4 6 4-3.5-1.6 9.5H5.6Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>',
};

// ---------- layout ----------
const logo = (cls = '') => `<a class="logo ${cls}" href="/" aria-label="${esc(site.nome)}, página inicial"><span class="logo-nome">THYAGO<span class="logo-v">VEÍCULOS</span></span><span class="logo-sub">Consultor automotivo · Rio Preto</span></a>`;

function analytics() {
  let s = '';
  if (site.ga4_id) s += `<script>try{var i=new URLSearchParams(location.search).get('interno');if(i==='1')localStorage.setItem('interno','1');if(i==='0')localStorage.removeItem('interno');if(localStorage.getItem('interno')==='1')window['ga-disable-${esc(site.ga4_id)}']=true}catch(e){}</script>`;
  if (site.ga4_id) s += `<script async src="https://www.googletagmanager.com/gtag/js?id=${esc(site.ga4_id)}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${esc(site.ga4_id)}');</script>`;
  if (site.meta_pixel_id) s += `<script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${esc(site.meta_pixel_id)}');fbq('track','PageView');</script>`;
  return s;
}

const migalhasLd = itens => ({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: itens.map(([nome, url], i) => ({ '@type': 'ListItem', position: i + 1, name: nome, item: abs(url) })) });
const migalhasHtml = itens => `<nav class="trilha" aria-label="Você está em">${itens.map(([n, u], i) => i < itens.length - 1 ? `<a href="${u}">${esc(n)}</a><span>/</span>` : `<span>${esc(n)}</span>`).join('')}</nav>`;

function page({ title, desc, path: p, body, og, jsonld = [], ativo = '', noindex = false, barra = '' }) {
  if (!noindex) sitemap.push(p);
  const nav = [['/carros/', 'Carros'], ['/carros/premium/', 'Premium'], ['/car-hunter/', 'Car Hunter'], ['/vender-meu-carro/', 'Vender meu carro'], ['/#como-funciona', 'Como funciona'], ['/#avaliacoes', 'Avaliações']];
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${!INDEXAR || noindex ? '<meta name="robots" content="noindex,nofollow">' : '<meta name="robots" content="index,follow,max-image-preview:large">'}
${site.google_verificacao ? `<meta name="google-site-verification" content="${esc(site.google_verificacao)}">` : ''}
${site.bing_verificacao ? `<meta name="msvalidate.01" content="${esc(site.bing_verificacao)}">` : ''}
<meta name="author" content="${esc(site.nome)}">
<meta name="copyright" content="© ${HOJE.getFullYear()} ${esc(site.nome)}">
<link rel="canonical" href="${abs(p)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_BR">
<meta property="og:site_name" content="${esc(site.nome)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${abs(p)}">
<meta property="og:image" content="${abs(og || '/assets/og-padrao.png')}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0f1f33">
<meta name="color-scheme" content="light only">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="alternate" type="application/json" href="/carros.json" title="Catálogo de carros">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,400..700&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/site.css?v=${V_CSS}">
${jsonld.map(j => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n')}
${analytics()}
</head>
<body${barra ? ' class="com-barra"' : ''}>
${temExemplo && !INDEXAR ? '<div class="aviso-prototipo">Protótipo para aprovação. Os carros e as entregas exibidos são exemplos.</div>' : ''}
<header class="topo">
  <div class="wrap topo-in">
    ${logo()}
    <nav class="menu" id="menu" aria-label="Principal">
      ${nav.map(([h, t]) => `<a href="${h}"${ativo === h ? ' aria-current="page"' : ''}>${t}</a>`).join('')}
    </nav>
    <a class="btn btn-wa btn-sm topo-cta" href="${wa(MSG.geral)}" data-wa="topo">${ico.wa}<span>WhatsApp</span></a>
    <button class="menu-btn" aria-label="Abrir menu" aria-expanded="false" aria-controls="menu"><span></span><span></span></button>
  </div>
</header>
<main>
${body}
</main>
<footer class="rodape">
  <div class="wrap rodape-in">
    <div>
      ${logo('logo-claro')}
      <p class="rodape-txt">Consultor automotivo e car hunter em ${esc(site.cidade)} e região. Os melhores seminovos de lojas parceiras e particulares, num só lugar.</p>
      <p class="rodape-txt"><a href="${wa(MSG.geral)}" data-wa="rodape">WhatsApp ${esc(site.whatsapp_exibicao)}</a>${esc(site.horario)}</p>
      <p class="rodape-redes"><a href="${esc(site.instagram)}" target="_blank" rel="noopener">Instagram</a><a href="${esc(site.facebook)}" target="_blank" rel="noopener">Facebook</a><a href="${esc(site.marketplace)}" target="_blank" rel="noopener">Marketplace</a><a href="${esc(site.google_perfil)}" target="_blank" rel="noopener">Google</a></p>
    </div>
    <div>
      <h3>Por marca</h3>
      ${marcas.map(m => `<a href="/carros/${m.slug}/">${esc(m.nome)} seminovos</a>`).join('')}
    </div>
    <div>
      <h3>Por tipo e preço</h3>
      ${premium.length ? '<a href="/carros/premium/">Seleção Premium</a>' : ''}
      ${categorias.map(c => `<a href="/carros/${c.slug}/">${esc(c.plural)}</a>`).join('')}
      ${automaticos.length ? '<a href="/carros/automaticos/">Automáticos</a>' : ''}
      ${faixas.map(f => `<a href="/carros/${f.slug}/">${f.nome}</a>`).join('')}
    </div>
    <div>
      <h3>Atendemos</h3>
      <a href="/carros/">${esc(site.cidade)}</a>
      ${cidades.map(c => `<a href="/carros-seminovos/${c.slug}/">${esc(c.nome)}</a>`).join('')}
    </div>
  </div>
  <div class="wrap rodape-legal">
    <nav aria-label="Informações legais"><a href="/garantias-e-intermediacao/">Garantias e intermediação</a><a href="/termos-de-uso/">Termos de uso</a><a href="/privacidade/">Política de privacidade</a><a href="/cookies/">Política de cookies</a></nav>
  </div>
  <div class="wrap rodape-fim">
    <p>Os veículos anunciados pertencem a lojas parceiras ou a proprietários particulares. A ${esc(site.nome)} atua na consultoria e intermediação. Preços e disponibilidade sujeitos a confirmação. Simulações de financiamento são estimativas sujeitas à análise de crédito.</p>
    <p>© ${HOJE.getFullYear()} ${esc(site.identificacao)}${site.cnpj ? ' · CNPJ ' + esc(site.cnpj) : ''}. Textos, fotos e marca protegidos pela Lei 9.610/98. Reprodução proibida sem autorização.</p>
  </div>
</footer>
${barra || `<a class="wa-flutuante" href="${wa(MSG.geral)}" data-wa="flutuante" aria-label="Conversar no WhatsApp">${ico.wa}</a>`}
<script src="/assets/site.js?v=${V_JS}" defer></script>
</body>
</html>`;
}

// ---------- componentes ----------
function selos(c) {
  const s = [];
  if (c.premium && !c.vendido) s.push(`<span class="selo selo-premium">${ico.premium}Premium</span>`);
  if (c.vendido) s.push('<span class="selo selo-vendido">Vendido</span>');
  else if (c.status === 'reservado') s.push('<span class="selo">Reservado</span>');
  else if (c.baixou) s.push('<span class="selo selo-preco">Baixou o preço</span>');
  else if (c.novo) s.push('<span class="selo selo-novo">Novo no catálogo</span>');
  return `<div class="selos">${s.join('')}</div>${c.exemplo ? '<span class="selo selo-exemplo">Exemplo</span>' : ''}`;
}

const listaEtiquetas = (c, cls = '') => c.etiquetas.length ? `<ul class="etiquetas ${cls}">${c.etiquetas.map(e => `<li>${esc(e)}</li>`).join('')}</ul>` : '';

function cardCarro(c) {
  const attrs = `data-marca="${esc(slugify(c.marca + ' ' + c.modelo + ' ' + c.versao))}" data-cat="${esc(c.categoria)}" data-cambio="${esc(c.cambio)}" data-preco="${c.preco}" data-km="${c.km}" data-ano="${c.ano_modelo}" data-status="${esc(c.status)}" data-etiq="${esc(c.etiquetas.join('|'))}"`;
  return `<article class="card-carro${c.vendido ? ' is-vendido' : ''}${c.premium && !c.vendido ? ' is-premium' : ''}" ${attrs}>
  <a href="${c.url}" class="card-link">
    <div class="card-foto"><img src="${esc(c.capa)}" alt="${esc(c.titulo)} ${c.ano_modelo} à venda em ${esc(site.cidade)}" loading="lazy" width="640" height="440">
      ${selos(c)}
      ${c.fotos.length > 1 ? `<span class="card-nfotos">${c.fotos.length} fotos</span>` : ''}
    </div>
    <div class="card-corpo">
      <p class="card-marca">${esc(c.marca)} · REF ${esc(c.ref)} · ${esc(c.origem)}</p>
      <h3>${esc(c.modelo)} <span>${esc(c.versao)}</span></h3>
      <ul class="card-specs"><li>${esc(c.ano)}</li><li>${km(c.km)}</li><li>${esc(c.cambio)}</li><li>${esc(c.combustivel)}</li></ul>
      ${listaEtiquetas(c)}
      <p class="card-preco">${c.vendido ? 'Quer um parecido?' : brl(c.preco)}</p>
    </div>
  </a>
  <a class="card-wa" href="${wa(c.vendido ? MSG.parecido(c) : MSG.carro(c))}" data-wa="card" data-ref="${esc(c.ref)}">${ico.wa}<span>${c.vendido ? 'Quero um parecido' : 'Quero este carro'}</span></a>
</article>`;
}

const chipsMarcas = (atual = '') => `<nav class="chips" aria-label="Marcas">${premium.length ? `<a class="chip-premium" href="/carros/premium/">Premium <span>${premium.length}</span></a>` : ''}${marcas.map(m => `<a href="/carros/${m.slug}/"${m.slug === atual ? ' aria-current="page"' : ''}>${esc(m.nome)} <span>${m.n}</span></a>`).join('')}</nav>`;

const ctaFinal = (titulo, texto, msg, rotulo, origem) => `<section class="cta-final">
  <div class="wrap cta-in">
    <div><h2>${titulo}</h2><p>${texto}</p></div>
    <a class="btn btn-wa btn-lg" href="${wa(msg)}" data-wa="${origem}">${ico.wa}<span>${rotulo}</span></a>
  </div>
</section>`;

const faq = itens => `<div class="faq">${itens.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${a}</p></details>`).join('')}</div>`;
const faqLd = itens => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: itens.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a.replace(/<[^>]+>/g, '') } })) });

const negocioLd = {
  '@context': 'https://schema.org',
  '@type': 'AutomotiveBusiness',
  '@id': abs('/#negocio'),
  name: site.nome,
  description: `Consultor automotivo e car hunter em ${site.cidade}. Reúne seminovos e usados de lojas parceiras e de particulares, prepara a compra com simulação de financiamento e avaliação da troca, intermedeia vendas de particulares e busca carros sob encomenda. Não é loja.`,
  url: abs('/'),
  telephone: '+' + site.whatsapp,
  image: abs('/assets/og-padrao.png'),
  address: { '@type': 'PostalAddress', addressLocality: site.cidade, addressRegion: site.estado, addressCountry: 'BR' },
  areaServed: site.regiao.map(c => ({ '@type': 'City', name: c })),
  sameAs: [site.instagram, site.facebook, site.google_perfil].filter(Boolean),
  founder: { '@type': 'Person', name: 'Thyago', jobTitle: 'Consultor automotivo e car hunter', image: abs('/assets/thyago.jpg') },
  aggregateRating: site.google_avaliacoes ? { '@type': 'AggregateRating', ratingValue: String(site.google_nota).replace(',', '.'), reviewCount: site.google_avaliacoes, bestRating: '5' } : undefined,
  openingHoursSpecification: { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], opens: '08:00', closes: '23:00' },
  makesOffer: [
    { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Consultoria na compra de seminovos do catálogo' }, price: 0, priceCurrency: 'BRL', description: 'Sem cobrança ao comprador. A remuneração é paga pelo vendedor.' },
    { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Car Hunter: busca de carro sob encomenda' }, price: 1000, priceCurrency: 'BRL', description: 'Cobrado somente se a compra de um veículo encontrado pelo serviço for concluída.' },
    { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Intermediação de venda de carro particular' }, description: 'Valores e comissão acertados antes do anúncio.' },
  ],
};

const numeros = () => `<ul class="numeros">${site.numeros.map(n => `<li><strong>${esc(n.valor)}</strong><span>${esc(n.rotulo)}</span></li>`).join('')}</ul>`;

const mesAno = d => { const x = new Date(String(d).slice(0, 10) + 'T12:00:00'); return isNaN(x) ? '' : x.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }); };
const avaliacoes = () => `<section class="secao secao-clara" id="avaliacoes">
  <div class="wrap">
    <div class="cab-secao cab-linha">
      <div><p class="sobretitulo">Avaliações no Google</p><h2>O que dizem os clientes</h2></div>
      <div class="nota-resumo"><strong>${esc(site.google_nota)}</strong><span class="estrelas">${ico.estrela.repeat(5)}</span><span>${site.google_avaliacoes} avaliações no Google</span></div>
    </div>
    ${reviews.length ? `<div class="grade-reviews carrossel">${reviews.slice(0, 6).map(r => `<figure class="review">
      <span class="estrelas" aria-label="${Number(r.nota)} de 5 estrelas">${ico.estrela.repeat(Math.round(Number(r.nota)))}</span>
      <blockquote>${esc(r.texto.length > 320 ? r.texto.slice(0, 317).replace(/\s+\S*$/, '') + '...' : r.texto)}</blockquote>
      <figcaption><b>${esc(r.autor)}</b>${r.data ? `<span>${mesAno(r.data)}</span>` : ''}</figcaption>
    </figure>`).join('')}</div>` : ''}
    <p class="centro"><a class="btn btn-linha" href="${esc(site.google_perfil)}" target="_blank" rel="noopener">Ver todas as ${site.google_avaliacoes} avaliações no Google ${ico.seta}</a></p>
  </div>
</section>`;

function secaoEntregas() {
  const itens = entregas.length
    ? entregas.slice(0, 6).map(e => `<figure class="entrega"><img src="${esc(e.foto)}" alt="Entrega do ${esc(e.carro)} para ${esc(e.cliente)}${e.cidade ? ' em ' + esc(e.cidade) : ''}" loading="lazy"><figcaption><b>${esc(e.cliente)}</b><span>${esc(e.carro)}${e.cidade ? ' · ' + esc(e.cidade) : ''}</span>${e.depoimento ? `<q>${esc(e.depoimento)}</q>` : ''}</figcaption></figure>`).join('')
    : Array.from({ length: 6 }, () => `<figure class="entrega entrega-vazia"><div>Foto de entrega</div><figcaption><b>Nome do cliente</b><span>Carro · Cidade</span></figcaption></figure>`).join('');
  return `<section class="secao" id="entregas">
  <div class="wrap">
    <div class="cab-secao"><p class="sobretitulo">Entregas</p><h2>Clientes que já estão de carro novo</h2><p class="lead">Alguns dos clientes que compraram com o meu atendimento.</p></div>
    <div class="grade-entregas carrossel">${itens}</div>
  </div>
</section>`;
}

const listaLd = lista => ({ '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: lista.map((c, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(c.url), name: `${c.titulo} ${c.ano_modelo}` })) });

const barraPremium = () => premium.length ? `<a class="faixa-aviso" href="/carros/premium/">${ico.premium}<span>Procura carro com laudo 100%, baixa km ou abaixo da FIPE? <b>Veja a Seleção Premium</b></span>${ico.seta}</a>` : '';

const naoAchou = (titulo, texto, msg, origem, rotulo = 'Quero que você encontre') => `<div class="nao-achou">
      <div><h2>${titulo}</h2><p>${texto}</p></div>
      <a class="btn btn-wa" href="${wa(msg)}" data-wa="${origem}">${ico.wa}<span>${rotulo}</span></a>
    </div>`;
const textoHunter = `Me diga o modelo e eu busco nas lojas parceiras e no mercado da região. ${esc(CH)}, só se você concluir a compra.`;

function filtrosHtml(lista) {
  const cats = [...new Set(lista.map(c => c.categoria))].sort();
  const cambios = [...new Set(lista.map(c => c.cambio))].sort();
  const etqs = ETIQUETAS.filter(e => lista.some(c => c.etiquetas.includes(e)));
  return `<form class="filtros" id="filtros" role="search" onsubmit="return false">
      <div class="campo-busca">${ico.lupa}<label for="fq" class="sr">Marca ou modelo</label><input id="fq" name="q" placeholder="Buscar marca ou modelo" enterkeyhint="search"></div>
      <details class="filtros-mais" id="filtros-mais">
        <summary><span>Filtros</span><b class="filtros-n" id="filtros-n"></b></summary>
        <div class="filtros-campos">
          <label><span>Categoria</span><select id="fcat"><option value="">Todas</option>${cats.map(c => `<option>${esc(c)}</option>`).join('')}</select></label>
          <label><span>Câmbio</span><select id="fcambio"><option value="">Todos</option>${cambios.map(c => `<option>${esc(c)}</option>`).join('')}</select></label>
          <label><span>Preço até</span><select id="fpreco"><option value="">Qualquer</option>${[50000, 70000, 90000, 120000, 150000, 200000].map(v => `<option value="${v}">${brl(v)}</option>`).join('')}</select></label>
          ${etqs.length ? `<label><span>Etiqueta</span><select id="fetiq"><option value="">Todas</option>${etqs.map(e => `<option>${esc(e)}</option>`).join('')}</select></label>` : ''}
          <label><span>Ano a partir de</span><select id="fano"><option value="">Qualquer</option>${[2024, 2022, 2020, 2018, 2015].map(v => `<option value="${v}">${v}</option>`).join('')}</select></label>
          <button type="button" class="btn btn-linha btn-sm filtros-limpar" id="filtros-limpar">Limpar filtros</button>
        </div>
      </details>
    </form>
    <div class="barra-lista">
      <p class="contagem" id="contagem" aria-live="polite"></p>
      <label class="ordenar"><span>Ordenar</span><select id="fordem"><option value="">Mais recentes</option><option value="preco-asc">Menor preço</option><option value="preco-desc">Maior preço</option><option value="km-asc">Menor km</option><option value="ano-desc">Mais novo</option></select></label>
    </div>`;
}

function paginaLista({ p, title, desc, h1, sobretitulo, intro, lista, crumbs, chipsAtual = '' }) {
  const disp = lista.filter(c => !c.vendido), vend = lista.filter(c => c.vendido).slice(0, 3);
  write(p.slice(1) + 'index.html', page({
    title, desc, path: p, ativo: '/carros/',
    jsonld: [listaLd(disp), migalhasLd(crumbs)],
    body: `
<section class="cab-pagina cab-compacta">
  <div class="wrap">
    ${migalhasHtml(crumbs)}
    <p class="sobretitulo">${sobretitulo}</p>
    <h1>${h1}</h1>
    <p class="lead">${intro}</p>
  </div>
</section>
<section class="secao secao-clara secao-catalogo">
  <div class="wrap">
    ${chipsMarcas(chipsAtual)}
    <p class="contagem">${plural(disp.length, 'carro disponível', 'carros disponíveis')}</p>
    <div class="grade-carros">${disp.map(cardCarro).join('')}</div>
    ${vend.length ? `<h2 class="titulo-vendidos">Vendidos recentemente</h2><div class="grade-carros">${vend.map(cardCarro).join('')}</div>` : ''}
    ${naoAchou('Não encontrou o que procura?', textoHunter, MSG.lista(h1.replace(/<[^>]+>/g, '')), 'lista', 'Falar com o Thyago')}
  </div>
</section>`,
  }));
}

// ---------- textos compartilhados ----------
const passosCompra = [
  ['Você escolhe ou me conta o que procura.', 'Viu um carro aqui? Me chame pelo botão do anúncio. Não achou? Me diga modelo, ano e quanto quer investir.'],
  ['Eu entendo o seu momento.', 'Entrada, carro na troca, valor de parcela: alinhamos o que cabe para você.'],
  ['Simulo e avalio antes da visita.', 'Faço a simulação do financiamento nas instituições financeiras disponíveis e uma prévia da avaliação do seu usado.'],
  ['Você vai ver o carro com as condições alinhadas.', 'Te passo o endereço e aviso a loja ou o proprietário. Você é recebido por quem já conhece as condições combinadas. Quando a negociação pede, eu vou junto.'],
  ['Você fecha a compra com orientação e suporte.', 'A compra é formalizada diretamente com a loja parceira ou com o proprietário, respeitando os direitos e as garantias previstos em lei. Meu trabalho não termina na entrega das chaves: se surgir algum problema, eu também ajudo na comunicação e nas tratativas com o vendedor.'],
];

const FAQ_GARANTIA = [
  ['Os veículos anunciados têm garantia?', 'Os direitos e as garantias variam conforme a natureza da venda. Na compra de lojas e vendedores profissionais, aplica-se o Código de Defesa do Consumidor. Nas vendas eventuais entre particulares, aplicam-se, em regra, as disposições do Código Civil. Eventuais garantias adicionais são informadas durante a negociação. <a href="/garantias-e-intermediacao/">Saiba mais</a>.'],
  ['Qual é o papel do Thyago na compra do veículo?', 'Atuo como consultor automotivo e intermediador: ajudo na busca, na seleção, na simulação de financiamento e na negociação. A compra é formalizada diretamente entre o comprador e o vendedor do veículo. Meu compromisso é um atendimento transparente, diligente e responsável durante todo o processo.'],
  ['Se eu tiver algum problema com o carro depois da compra, posso falar com o Thyago?', 'Sim. O meu atendimento não termina quando você recebe as chaves. Se surgir algum problema, eu ajudo na comunicação com o vendedor, oriento sobre os próximos passos e acompanho as tratativas. Esse suporte não substitui nem limita os direitos e as garantias previstos em lei.'],
];

// ---------- geração ----------
fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(path.join(ROOT, 'static'), OUT, { recursive: true });
const naVitrine = new Set(premium.slice(0, 3).map(c => c.ref));
const semRepetir = disponiveis.filter(c => !naVitrine.has(c.ref));
const baseDestaques = semRepetir.length >= 3 ? semRepetir : disponiveis;
const destaques = (baseDestaques.filter(c => c.destaque).length >= 3 ? baseDestaques.filter(c => c.destaque) : baseDestaques).slice(0, 6);

// HOME
const faqHome = [
  ['Você é uma loja de carros?', 'Não. Sou consultor automotivo. Reúno carros das minhas lojas parceiras e de particulares de Rio Preto e região e preparo a sua compra: simulação, avaliação da troca e visita marcada.'],
  ['Quanto custa o seu atendimento?', `Para comprar um carro do catálogo, nada. Quem remunera o meu trabalho é quem vende. O Car Hunter custa ${esc(CH)} e só é cobrado se você concluir a compra de um carro encontrado pelo serviço.`],
  ['Dá para comprar carro de particular com você?', 'Dá. Além das lojas parceiras, eu atendo proprietários que querem vender o carro. Eu faço a intermediação entre você e o dono.'],
  ['Posso vender meu carro com você em vez de vender para uma loja?', 'Pode. Eu anuncio, ofereço para os clientes que procuram aquele perfil e atendo os interessados. Valores e comissão são acertados antes do anúncio.'],
  ['Todos os carros têm laudo cautelar?', 'Não. Os carros com laudo cautelar, laudo 100%, baixa quilometragem, único dono ou preço abaixo da FIPE têm etiqueta no anúncio e ficam também na <a href="/carros/premium/">Seleção Premium</a>.'],
  ['Como você escolhe as lojas parceiras?', 'Trabalho com lojistas de confiança, que já venderam para clientes meus. Se um carro não serve para você, tenho outras opções para buscar a certa.'],
  ['Como funciona o financiamento?', 'Assim que você me manda os dados, eu faço a simulação nas instituições financeiras disponíveis. É uma prévia: o financiamento é contratado na loja e depende da análise de crédito.'],
  ['Posso dar meu carro na troca?', 'Pode. Eu faço uma prévia da avaliação antes da visita. O valor final é confirmado quando o carro é avaliado pessoalmente.'],
  ...FAQ_GARANTIA,
  ['Você atende fora de Rio Preto?', `Sim. Atendo ${esc(site.regiao.join(', '))} e região, pelo WhatsApp, todos os dias até 23h.`],
];
write('index.html', page({
  title: 'Consultor Automotivo e Car Hunter em Rio Preto | Thyago Veículos RP',
  desc: `Os melhores seminovos de Rio Preto e região num só lugar, com simulação de financiamento e visita marcada. Mais de 270 vendas, sem custo para quem compra.`,
  path: '/',
  jsonld: [negocioLd, faqLd(faqHome)],
  body: `
<section class="hero">
  <div class="wrap hero-in">
    <div class="hero-txt">
      <p class="sobretitulo">Consultor automotivo e car hunter · ${esc(site.cidade)} e região</p>
      <h1>Os melhores seminovos de Rio Preto e região, <em>num só lugar.</em></h1>
      <p class="lead">Eu reúno as melhores opções das lojas parceiras e de particulares da região, encontro a que combina com o seu perfil e deixo a compra encaminhada antes de você sair de casa.</p>
      <div class="acoes">
        <a class="btn btn-ouro btn-lg" href="/carros/">Ver carros disponíveis</a>
        <a class="btn btn-wa btn-lg" href="${wa(MSG.geral)}" data-wa="hero">${ico.wa}<span>Falar com o Thyago</span></a>
      </div>
      <ul class="hero-provas">
        <li>${ico.check}4 anos no mercado</li>
        <li>${ico.check}Mais de 270 vendas concluídas</li>
        <li>${ico.estrela}${esc(site.google_nota)} no Google</li>
        <li>${ico.relogio}Atendimento online até 23h</li>
      </ul>
    </div>
    <aside class="hero-busca" aria-label="Buscar carro">
      <p class="hero-busca-tit">Qual carro você procura?</p>
      <form action="/carros/" method="get" class="busca-rapida">
        <label for="hq" class="sr">Marca ou modelo</label>
        <div class="campo-busca">${ico.lupa}<input id="hq" name="q" placeholder="Ex.: Onix, Corolla, Compass"></div>
        <button class="btn btn-ouro" type="submit">Buscar</button>
      </form>
      <div class="chips chips-mini">${marcas.slice(0, 6).map(m => `<a href="/carros/${m.slug}/">${esc(m.nome)}</a>`).join('')}</div>
      <p class="hero-busca-nota">Não achou? <a href="/car-hunter/">Eu encontro para você.</a></p>
      <div class="hero-contador"><strong>${disponiveis.length}</strong><span>carros disponíveis agora em Rio Preto e região</span></div>
    </aside>
  </div>
</section>

<section class="faixa-numeros"><div class="wrap">${numeros()}</div></section>

<section class="secao" id="por-que">
  <div class="wrap">
    <div class="cab-secao"><p class="sobretitulo">Por que comprar com um consultor</p><h2>Procurar carro sozinho custa tempo. E às vezes custa caro.</h2></div>
    <div class="comparativo">
      <div class="comp-col comp-sozinho">
        <p class="comp-tit">Sozinho</p>
        <ul>
          <li>${ico.x}<span><b>Vendedor de uma loja só.</b> Se o carro do pátio não serve, a conversa acaba ali.</span></li>
          <li>${ico.x}<span><b>Classificados abertos.</b> Qualquer pessoa anuncia qualquer carro, e o risco de golpe é seu.</span></li>
          <li>${ico.x}<span><b>Simulação banco por banco</b> e avaliação da troca só quando você chega na loja.</span></li>
          <li>${ico.x}<span><b>Você negocia sozinho</b> com quem quer vender.</span></li>
        </ul>
      </div>
      <div class="comp-col comp-thyago">
        <p class="comp-tit">Com o Thyago</p>
        <ul>
          <li>${ico.check}<span><b>Lojas parceiras e particulares.</b> Se uma opção não dá certo, eu tenho outras para mostrar.</span></li>
          <li>${ico.check}<span><b>Lojas de confiança.</b> Só trabalho com lojistas que já venderam para clientes meus.</span></li>
          <li>${ico.check}<span><b>Simulação antes da visita:</b> financiamento nas instituições disponíveis e prévia da sua troca.</span></li>
          <li>${ico.check}<span><b>Condições previamente alinhadas.</b> Quem vende já sabe quem você é e o que foi combinado.</span></li>
        </ul>
      </div>
    </div>
    <p class="comp-fecho">E você não paga nada por isso. <b>Quem remunera o meu trabalho é quem vende.</b></p>
  </div>
</section>

${premium.length ? `<section class="secao secao-premium" id="premium">
  <div class="wrap">
    <div class="cab-secao cab-linha">
      <div><p class="sobretitulo">${ico.premium}Seleção Premium</p><h2>Os carros que se destacam no catálogo</h2><p class="lead">Cada carro desta seleção tem pelo menos um diferencial comprovado: laudo cautelar, laudo 100%, baixa quilometragem, único dono ou preço abaixo da FIPE. As etiquetas de cada anúncio mostram quais ele tem.</p></div>
      <a class="link-seta" href="/carros/premium/">Ver toda a Seleção Premium ${ico.seta}</a>
    </div>
    <div class="grade-carros carrossel">${premium.slice(0, 3).map(cardCarro).join('')}</div>
  </div>
</section>` : ''}

<section class="secao secao-clara">
  <div class="wrap">
    <div class="cab-secao cab-linha">
      <div><p class="sobretitulo">Catálogo</p><h2>Carros disponíveis agora</h2><p class="lead">Seminovos e usados das minhas lojas parceiras e de particulares que eu atendo. Use os atalhos para filtrar por marca, tipo ou faixa de preço.</p></div>
      <a class="link-seta" href="/carros/">Ver todos os carros ${ico.seta}</a>
    </div>
    ${chipsMarcas()}
    <div class="grade-carros carrossel">${destaques.map(cardCarro).join('')}</div>
    <div class="atalhos">
      ${premium.length ? `<a href="/carros/premium/" class="atalho-premium"><b>Seleção Premium</b><span>${plural(premium.length, 'carro', 'carros')}</span></a>` : ''}
      ${categorias.map(c => `<a href="/carros/${c.slug}/"><b>${esc(c.plural)}</b><span>${plural(c.n, 'carro', 'carros')}</span></a>`).join('')}
      ${automaticos.length ? `<a href="/carros/automaticos/"><b>Automáticos</b><span>${plural(automaticos.length, 'carro', 'carros')}</span></a>` : ''}
      ${faixas.slice(0, 2).map(f => `<a href="/carros/${f.slug}/"><b>${f.nome.replace('Carros a', 'A')}</b><span>${plural(f.lista.length, 'carro', 'carros')}</span></a>`).join('')}
    </div>
  </div>
</section>

<section class="secao" id="como-funciona">
  <div class="wrap">
    <div class="cab-secao"><p class="sobretitulo">Como funciona</p><h2>Do primeiro contato à chave na mão</h2></div>
    <ol class="linha-tempo">${passosCompra.map(([t, d]) => `<li><h3>${t}</h3><p>${d}</p></li>`).join('')}</ol>
    <p class="centro"><a class="btn btn-wa btn-lg" href="${wa(MSG.geral)}" data-wa="como-funciona">${ico.wa}<span>Começar meu atendimento</span></a></p>
  </div>
</section>

<section class="secao secao-clara" id="servicos">
  <div class="wrap">
    <div class="cab-secao"><p class="sobretitulo">Serviços</p><h2>Comprar, encontrar ou vender: eu cuido da negociação.</h2></div>
    <div class="tres">
      <article class="servico">
        <span class="servico-num">01</span>
        <h3>Está no catálogo</h3>
        <p>Escolha entre os carros das lojas parceiras e dos particulares que eu atendo. Eu preparo a compra para você.</p>
        <p class="servico-preco"><strong>Sem custo para quem compra.</strong></p>
        <a class="link-seta" href="/carros/">Ver carros ${ico.seta}</a>
      </article>
      <article class="servico servico-destaque">
        <span class="servico-num">02</span>
        <h3>Car Hunter</h3>
        <p>Quer um modelo, versão ou cor específica que não está aqui? Eu busco nas lojas parceiras e no mercado da região.</p>
        <p class="servico-preco"><strong>${esc(CH)}, só se você concluir a compra.</strong></p>
        <a class="link-seta" href="/car-hunter/">Como funciona o Car Hunter ${ico.seta}</a>
      </article>
      <article class="servico">
        <span class="servico-num">03</span>
        <h3>Vender ou trocar o seu carro</h3>
        <p>Prefere vender no particular em vez de entregar para a loja? Eu anuncio, ofereço para os meus clientes e cuido do atendimento aos interessados.</p>
        <p class="servico-preco"><strong>Valores e comissão acertados antes do anúncio.</strong></p>
        <a class="link-seta" href="/vender-meu-carro/">Quero vender meu carro ${ico.seta}</a>
      </article>
    </div>
  </div>
</section>

<section class="secao secao-escura" id="sobre">
  <div class="wrap sobre">
    <div class="sobre-foto"><img src="/assets/thyago.jpg" alt="Thyago, consultor automotivo e car hunter da ${esc(site.nome)} em ${esc(site.cidade)}" width="900" height="900" loading="lazy"></div>
    <div class="sobre-txt">
      <p class="sobretitulo">Quem cuida da sua compra</p>
      <h2>Prazer, eu sou o Thyago.</h2>
      <p>Há 4 anos eu ajudo pessoas de Rio Preto e região a comprar e vender carro com mais informação e segurança. São mais de 270 vendas concluídas.</p>
      <p>Não tenho loja, e isso trabalha a seu favor. Como não dependo de um único estoque, posso te mostrar a opção certa para o seu perfil e o seu bolso, nas minhas lojas parceiras ou entre os carros de particulares que eu atendo.</p>
      <ul class="lista-check">
        <li>${ico.check}Atendimento personalizado do primeiro contato ao fechamento</li>
        <li>${ico.check}Lojas parceiras de confiança</li>
        <li>${ico.check}Suporte no pós-venda</li>
        <li>${ico.check}Transparência sobre quem paga pelo meu trabalho</li>
      </ul>
    </div>
  </div>
</section>

${secaoEntregas()}
${avaliacoes()}

<section class="secao">
  <div class="wrap estreito">
    <div class="cab-secao"><p class="sobretitulo">Perguntas frequentes</p><h2>Antes de chamar no WhatsApp</h2></div>
    ${faq(faqHome)}
  </div>
</section>

${ctaFinal('Me diga o que você procura. Eu cuido do resto.', 'Atendimento online todos os dias até 23h.', MSG.geral, 'Falar com o Thyago no WhatsApp', 'cta-home')}
`,
}));

// CATÁLOGO COMPLETO
write('carros/index.html', page({
  title: 'Seminovos e Usados em São José do Rio Preto | Thyago Veículos',
  desc: `${disponiveis.length} carros de lojas parceiras e de particulares de Rio Preto e região, reunidos por um consultor. Simulação de financiamento e avaliação da troca antes da visita.`,
  path: '/carros/', ativo: '/carros/',
  jsonld: [negocioLd, listaLd(disponiveis), migalhasLd([['Início', '/'], ['Carros', '/carros/']])],
  body: `
<section class="cab-pagina cab-compacta">
  <div class="wrap">
    <p class="sobretitulo">Catálogo</p>
    <h1>Seminovos e usados em São José do Rio Preto e região</h1>
    <p class="lead">Os carros das minhas lojas parceiras e de particulares que eu atendo, reunidos num só lugar. Escolha um e me chame: eu simulo o financiamento, avalio a sua troca e deixo a visita marcada.</p>
  </div>
</section>
<section class="secao secao-clara secao-catalogo">
  <div class="wrap">
    ${barraPremium()}
    ${chipsMarcas()}
    ${filtrosHtml(carros)}
    <div class="grade-carros" id="grade">${carros.map(cardCarro).join('')}</div>
    ${naoAchou('Não achou o que procura?', textoHunter, MSG.hunter, 'catalogo-hunter')}
  </div>
</section>`,
}));

// SELEÇÃO PREMIUM
const legenda = [
  ['Laudo cautelar 100%', 'Laudo cautelar aprovado, sem apontamentos nos itens avaliados, conforme o relatório da empresa responsável pela vistoria.'],
  ['Laudo cautelar aprovado', 'Aprovado pelos critérios da empresa de vistoria. Pode ter observações, como retoque de pintura em alguma peça. Consulte o relatório para conhecer o escopo da avaliação.'],
  ['Baixa quilometragem', 'Rodou até 18 mil km por ano de uso, cerca de 1.500 km por mês.'],
  ['Único dono', 'Teve um único proprietário desde novo, conforme a documentação.'],
  ['Abaixo da FIPE', 'Anunciado por um valor menor que o da tabela FIPE de referência.'],
];
if (premium.length) {
  const crumbs = [['Início', '/'], ['Carros', '/carros/'], ['Seleção Premium', '/carros/premium/']];
  write('carros/premium/index.html', page({
    title: 'Seminovos com Laudo Cautelar e Abaixo da FIPE em Rio Preto | Thyago Veículos',
    desc: 'Carros com laudo cautelar, laudo 100%, baixa quilometragem, único dono ou preço abaixo da FIPE, selecionados por consultor automotivo em Rio Preto.',
    path: '/carros/premium/', ativo: '/carros/premium/',
    jsonld: [listaLd(premium), migalhasLd(crumbs)],
    body: `
<section class="cab-pagina cab-escuro cab-premium">
  <div class="wrap">
    ${migalhasHtml(crumbs)}
    <p class="sobretitulo">${ico.premium}Seleção Premium</p>
    <h1>Carros com diferencial comprovado</h1>
    <p class="lead">Nem todo carro é igual. Aqui ficam os que têm pelo menos um diferencial comprovado: um laudo sem apontamentos, poucos quilômetros rodados, um único dono ou um preço abaixo da tabela. Cada anúncio mostra exatamente quais diferenciais aquele carro tem.</p>
    <h2 class="legenda-tit">O que cada etiqueta significa</h2>
    <dl class="legenda-etiquetas">${legenda.map(([e, d]) => `<div><dt>${esc(e)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl>
    <p class="nota-laudo"><b>Sobre o laudo cautelar:</b> é uma avaliação técnica feita por empresa especializada, que pode abranger estrutura, identificação veicular, histórico e documentação, conforme o serviço contratado. Não substitui uma inspeção mecânica completa nem representa garantia contra defeitos.</p>
  </div>
</section>
<section class="secao secao-clara secao-catalogo">
  <div class="wrap">
    ${filtrosHtml(premium)}
    <div class="grade-carros" id="grade">${premium.map(cardCarro).join('')}</div>
    ${naoAchou('Quer um carro com esse padrão e não achou o modelo?', `Me diga qual você procura. Com o Car Hunter eu busco para você, e você só paga ${esc(CH)} se concluir a compra.`, MSG.hunter, 'premium-hunter')}
  </div>
</section>`,
  }));
}

// PÁGINAS POR MARCA, TIPO, PREÇO, CÂMBIO E CIDADE
for (const m of marcas) {
  const lista = porMarca[m.slug];
  const modelos = [...new Set(lista.filter(c => !c.vendido).map(c => c.modelo))];
  paginaLista({
    p: `/carros/${m.slug}/`, chipsAtual: m.slug,
    title: `${m.nome} Seminovos em ${site.cidade} | Thyago Veículos`,
    desc: `${plural(m.n, `${m.nome} seminovo`, `${m.nome} seminovos`)} em ${site.cidade}: ${modelos.join(', ')}. Lojas parceiras e particulares, com simulação de financiamento e avaliação da troca.`,
    sobretitulo: `${m.nome} · ${site.cidade}`,
    h1: `${m.nome} seminovos em ${site.cidade}`,
    intro: `${plural(m.n, 'carro', 'carros')} ${esc(m.nome)} disponíveis${modelos.length ? ` (${esc(modelos.join(', '))})` : ''}. Procura outro modelo ${esc(m.nome)}? Eu busco nas lojas parceiras para você.`,
    lista, crumbs: [['Início', '/'], ['Carros', '/carros/'], [m.nome, `/carros/${m.slug}/`]],
  });
}
for (const c of categorias) paginaLista({
  p: `/carros/${c.slug}/`,
  title: `${c.plural} Seminovos em ${site.cidade} | Thyago Veículos`,
  desc: `${plural(c.n, 'opção', 'opções')} de ${c.plural.toLowerCase()} seminovos em ${site.cidade} e região, de lojas parceiras e particulares, com atendimento de consultor.`,
  sobretitulo: `${c.plural} · ${site.cidade}`,
  h1: `${c.plural} seminovos em ${site.cidade}`,
  intro: `Os ${c.plural.toLowerCase()} disponíveis nas minhas lojas parceiras e com particulares. Me diga como você usa o carro e eu te ajudo a escolher.`,
  lista: porCat[c.slug], crumbs: [['Início', '/'], ['Carros', '/carros/'], [c.plural, `/carros/${c.slug}/`]],
});
if (automaticos.length) paginaLista({
  p: '/carros/automaticos/',
  title: `Carros Automáticos Seminovos em ${site.cidade} | Thyago Veículos`,
  desc: `${plural(automaticos.length, 'carro automático', 'carros automáticos')} seminovos em ${site.cidade}: câmbio automático e CVT, com atendimento de consultor automotivo.`,
  sobretitulo: `Automáticos · ${site.cidade}`, h1: `Carros automáticos seminovos em ${site.cidade}`,
  intro: 'Câmbio automático, CVT e automatizado, para quem quer conforto no trânsito da cidade.',
  lista: automaticos, crumbs: [['Início', '/'], ['Carros', '/carros/'], ['Automáticos', '/carros/automaticos/']],
});
for (const f of faixas) paginaLista({
  p: `/carros/${f.slug}/`,
  title: `${f.nome} em ${site.cidade} | Seminovos | Thyago Veículos`,
  desc: `${plural(f.lista.length, 'carro seminovo', 'carros seminovos')} até R$ ${f.v} mil em ${site.cidade} e região, com simulação de financiamento e avaliação da troca.`,
  sobretitulo: `Até R$ ${f.v} mil · ${site.cidade}`, h1: `${f.nome} em ${site.cidade}`,
  intro: `Seminovos de até R$ ${f.v} mil. Posso fazer a prévia da avaliação do seu usado e a simulação do financiamento antes da visita.`,
  lista: f.lista, crumbs: [['Início', '/'], ['Carros', '/carros/'], [f.nome, `/carros/${f.slug}/`]],
});
for (const c of cidades) paginaLista({
  p: `/carros-seminovos/${c.slug}/`,
  title: `Carros Seminovos em ${c.nome} | Thyago Veículos RP`,
  desc: `Mora em ${c.nome}? Seminovos de lojas parceiras e particulares da região de ${site.cidade}, com atendimento pelo WhatsApp e compra preparada por consultor.`,
  sobretitulo: `${c.nome} · região de ${site.cidade}`, h1: `Carros seminovos para quem mora em ${esc(c.nome)}`,
  intro: `Atendo ${esc(c.nome)} pelo WhatsApp: você vê as opções aqui, tira dúvidas comigo e combinamos a visita no melhor horário para você. ${esc(site.horario)}.`,
  lista: carros, crumbs: [['Início', '/'], ['Atendemos', '/carros/'], [c.nome, `/carros-seminovos/${c.slug}/`]],
});

// PÁGINA DE CADA CARRO
const ytId = u => { const m = String(u || '').match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/); return m ? m[1] : null; };
const avisoCarro = `<div class="aviso-legal">
  <p>Os veículos anunciados pertencem a lojas parceiras ou a proprietários particulares. A ${esc(site.nome)} atua na consultoria e intermediação da negociação.</p>
  <p>As informações, condições comerciais e disponibilidade devem ser confirmadas antes da conclusão da compra, respeitadas as ofertas realizadas e os direitos previstos na legislação. As garantias e condições seguem a legislação aplicável à natureza da venda; eventuais garantias adicionais são informadas pelo vendedor ou fabricante.</p>
  <p>As simulações de financiamento são estimativas sujeitas à análise de crédito e às condições da instituição financeira. <a href="/garantias-e-intermediacao/">Garantias e intermediação</a></p>
</div>`;
for (const c of carros) {
  const outros = disponiveis.filter(o => o.ref !== c.ref && o.categoria === c.categoria).concat(disponiveis.filter(o => o.ref !== c.ref && o.categoria !== c.categoria)).slice(0, 3);
  const fotos = c.fotos.length ? c.fotos : [c.capa];
  const crumbs = [['Início', '/'], ['Carros', '/carros/'], [c.marca, `/carros/${c.marcaSlug}/`], [`${c.modelo} ${c.ano_modelo}`, c.url]];
  const carLd = {
    '@context': 'https://schema.org', '@type': 'Car', name: `${c.titulo} ${c.ano_modelo}`, brand: { '@type': 'Brand', name: c.marca }, model: c.modelo,
    vehicleModelDate: String(c.ano_modelo), productionDate: String(c.ano_fabricacao), mileageFromOdometer: { '@type': 'QuantitativeValue', value: c.km, unitCode: 'KMT' },
    vehicleTransmission: c.cambio, fuelType: c.combustivel, color: c.cor, bodyType: c.categoria, itemCondition: 'https://schema.org/UsedCondition',
    image: fotos.map(f => abs(f)), url: abs(c.url), sku: c.ref, description: [c.parecer, c.descricao].filter(Boolean).join(' '),
    offers: { '@type': 'Offer', price: c.preco, priceCurrency: 'BRL', availability: c.vendido ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock', url: abs(c.url), areaServed: site.cidade, offeredBy: { '@id': abs('/#negocio') } },
  };
  const specs = [['Ano', c.ano], ['Quilometragem', km(c.km)], ['Câmbio', c.cambio], ['Combustível', c.combustivel], ['Cor', c.cor], ['Categoria', c.categoria], ['Vendedor', c.origem === 'Particular' ? 'Proprietário particular' : 'Loja parceira'], ['Referência', 'REF ' + c.ref]];
  const yt = ytId(c.video);
  write(`carros/${c.slug}/index.html`, page({
    title: `${c.titulo} ${c.ano_modelo}${c.vendido ? ' (vendido)' : ''} em ${site.cidade} | ${c.vendido ? 'Thyago Veículos' : brl(c.preco)}`,
    desc: c.vendido
      ? `${c.titulo} ${c.ano_modelo} já foi vendido. Procura um parecido em ${site.cidade}? O Thyago procura nas lojas parceiras para você.`
      : `${c.titulo} ${c.ano}, ${km(c.km)}, ${c.cambio.toLowerCase()}, por ${brl(c.preco)} em ${site.cidade}.${c.etiquetas.length ? ' ' + c.etiquetas.join(', ') + '.' : ''} Simulação de financiamento e avaliação da troca com consultor.`,
    path: c.url, og: c.capa.endsWith('.svg') ? null : c.capa, ativo: '/carros/', jsonld: [carLd, migalhasLd(crumbs)],
    barra: `<div class="barra-carro"><div class="barra-info"><span>${esc(c.modelo)} ${c.ano_modelo}</span><strong>${c.vendido ? 'Vendido' : brl(c.preco)}</strong></div><a class="btn btn-wa" href="${wa(c.vendido ? MSG.parecido(c) : MSG.carro(c))}" data-wa="barra" data-ref="${esc(c.ref)}">${ico.wa}<span>${c.vendido ? 'Quero um parecido' : 'Quero este carro'}</span></a></div>`,
    body: `
<section class="carro">
  <div class="wrap">
    ${migalhasHtml(crumbs)}
    <div class="carro-grid">
      <div class="galeria" data-galeria>
        <div class="g-palco">
          <div class="g-trilho" tabindex="0" aria-label="Fotos do ${esc(c.titulo)}">${fotos.map((f, i) => `<img src="${esc(f)}" alt="${esc(c.titulo)} ${c.ano_modelo} ${esc(c.cor)} à venda em ${esc(site.cidade)}, foto ${i + 1}" width="1600" height="1067" data-i="${i}"${i ? ' loading="lazy"' : ' fetchpriority="high"'}>`).join('')}</div>
          ${selos(c)}
          ${fotos.length > 1 ? `<span class="g-contador"><b>1</b> / ${fotos.length}</span>
          <button class="g-seta g-ant" type="button" aria-label="Foto anterior">${ico.seta}</button>
          <button class="g-seta g-prox" type="button" aria-label="Próxima foto">${ico.seta}</button>` : ''}
          ${!c.capa.endsWith('.svg') ? `<button class="g-ampliar" type="button">${ico.lupa}<span>Ver ${fotos.length > 1 ? `as ${fotos.length} fotos` : 'foto'} em tela cheia</span></button>` : ''}
        </div>
        ${fotos.length > 1 ? `<div class="g-miniaturas">${fotos.map((f, i) => `<button type="button" data-i="${i}" aria-label="Ver foto ${i + 1}"${i ? '' : ' aria-current="true"'}><img src="${esc(f)}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}
        ${yt ? `<div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${yt}" title="Vídeo do ${esc(c.titulo)}" loading="lazy" allowfullscreen></iframe></div>` : c.video ? `<a class="btn btn-linha btn-video" href="${esc(c.video)}" target="_blank" rel="noopener">${ico.play}<span>Assistir vídeo do carro</span></a>` : ''}
      </div>
      <div class="carro-info">
        <p class="card-marca">${esc(c.marca)} · REF ${esc(c.ref)} · ${esc(c.origem)}</p>
        <h1>${esc(c.modelo)} <span>${esc(c.versao)} ${c.ano_modelo}</span></h1>
        ${listaEtiquetas(c, 'etiquetas-grandes')}
        ${c.premium && !c.vendido ? `<a class="faixa-premium" href="/carros/premium/">${ico.premium}Faz parte da Seleção Premium</a>` : ''}
        ${c.vendido ? `
        <div class="caixa-vendido">
          <h2>Este carro já foi vendido</h2>
          <p>Quer um parecido? Me diga ano, versão e quanto quer investir. Eu procuro nas minhas lojas parceiras.</p>
          <a class="btn btn-wa btn-lg btn-bloco" href="${wa(MSG.parecido(c))}" data-wa="vendido" data-ref="${esc(c.ref)}">${ico.wa}<span>Quero um parecido</span></a>
          <a class="link-seta" href="/car-hunter/">Como funciona o Car Hunter ${ico.seta}</a>
        </div>` : `
        <div class="carro-precos">
          <p class="carro-preco">${brl(c.preco)}</p>
          ${c.baixou ? `<p class="preco-antigo">de <s>${brl(c.preco_anterior)}</s></p>` : ''}
          ${c.fipe ? `<p class="carro-fipe">Tabela FIPE de referência: ${brl(c.fipe)}${c.abaixoFipe ? ` <b>· ${brl(c.abaixoFipe)} abaixo</b>` : ''}</p>` : ''}
        </div>
        <a class="btn btn-wa btn-lg btn-bloco" href="${wa(MSG.carro(c))}" data-wa="carro" data-ref="${esc(c.ref)}">${ico.wa}<span>Quero este carro</span></a>
        <a class="btn btn-linha btn-bloco btn-troca" href="${wa(MSG.troca(c))}" data-wa="troca" data-ref="${esc(c.ref)}">${ico.troca}<span>Tenho um carro para dar na troca</span></a>
        <p class="carro-nota">Atendimento direto comigo. Sem custo para quem compra.</p>`}
        ${c.curadoria.length ? `<div class="caixa-curadoria"><p class="curadoria-tit">${ico.escudo}Informações verificadas deste carro</p><ul class="lista-check">${c.curadoria.map(i => `<li>${ico.check}${esc(i)}</li>`).join('')}</ul></div>` : ''}
        <dl class="specs">${specs.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      </div>
    </div>
    ${c.parecer ? `<blockquote class="parecer"><p class="sobretitulo">Por que eu indico este carro</p><p>${esc(c.parecer)}</p><footer>Thyago, consultor automotivo</footer></blockquote>` : ''}
    <div class="carro-detalhes">
      ${c.itens?.length ? `<div><h2>Itens de destaque</h2><ul class="lista-check">${c.itens.map(i => `<li>${ico.check}${esc(i)}</li>`).join('')}</ul></div>` : ''}
      ${c.descricao ? `<div><h2>Sobre este carro</h2><p>${esc(c.descricao)}</p></div>` : ''}
      <div class="caixa-confianca">
        <h2>Como funciona a compra deste carro</h2>
        <ol class="lista-num">
          <li>Simulação do financiamento nas instituições financeiras disponíveis</li>
          <li>Prévia da avaliação do seu carro na troca</li>
          <li>Visita agendada: a loja ou o proprietário te recebe já sabendo as condições combinadas</li>
          <li>Garantias e direitos previstos em lei, com o meu suporte no pós-venda</li>
        </ol>
      </div>
    </div>
    ${avisoCarro}
  </div>
</section>
${outros.length ? `<section class="secao secao-clara"><div class="wrap"><div class="cab-secao cab-linha"><div><h2>Outras opções</h2></div><a class="link-seta" href="/carros/">Ver todos os carros ${ico.seta}</a></div><div class="grade-carros carrossel">${outros.map(cardCarro).join('')}</div></div></section>` : ''}
`,
  }));
}

// CAR HUNTER
const faqHunter = [
  ['Quanto custa o Car Hunter?', `${esc(CH)}, cobrados somente se você concluir a compra de um veículo encontrado pelo serviço. Os critérios da busca, o prazo e as condições são alinhados antes de começar.`],
  ['E se você não encontrar, ou se eu desistir?', 'Sem compra concluída, você não paga nada pelo Car Hunter.'],
  ['Quanto tempo demora?', 'Depende do carro e da sua urgência. Tem gente que precisa em uma semana, tem gente sem pressa. Combinamos o prazo juntos.'],
  ['Quem mais remunera o seu trabalho nessa negociação?', 'O vendedor também remunera o meu trabalho quando a venda acontece. Eu falo isso desde o primeiro contato.'],
  ['Posso dar meu carro na troca?', 'Pode. Faço uma prévia da avaliação do seu usado e incluo a troca na negociação.'],
];
write('car-hunter/index.html', page({
  title: 'Car Hunter em Rio Preto: Eu Encontro o Carro que Você Procura',
  desc: `Busca do carro que você quer nas lojas parceiras e no mercado de Rio Preto e região. ${CH}, só se você concluir a compra.`,
  path: '/car-hunter/', ativo: '/car-hunter/',
  jsonld: [negocioLd, faqLd(faqHunter), migalhasLd([['Início', '/'], ['Car Hunter', '/car-hunter/']]), { '@context': 'https://schema.org', '@type': 'Service', name: 'Car Hunter', serviceType: 'Busca personalizada de veículos', provider: { '@id': abs('/#negocio') }, areaServed: site.regiao, offers: { '@type': 'Offer', price: 1000, priceCurrency: 'BRL', description: 'Cobrado somente se a compra de um veículo encontrado pelo serviço for concluída.' } }],
  body: `
<section class="cab-pagina cab-escuro">
  <div class="wrap cab-hunter">
    <div>
      <p class="sobretitulo">Car Hunter · ${esc(site.cidade)} e região</p>
      <h1>Você diz o carro. Eu encontro.</h1>
      <p class="lead">Quando o modelo, a versão ou a cor que você quer não está no catálogo, eu vou atrás: busco nas minhas lojas parceiras e no mercado da região e te apresento só as opções que fazem sentido para você.</p>
      <a class="btn btn-wa btn-lg" href="${wa(MSG.hunter)}" data-wa="hunter-topo">${ico.wa}<span>Quero que você encontre</span></a>
    </div>
    <div class="preco-hunter"><span>Investimento</span><strong>${esc(CH)}</strong><p>Você só paga se concluir a compra de um carro encontrado pelo Car Hunter.</p></div>
  </div>
</section>
<section class="secao">
  <div class="wrap">
    <div class="cab-secao"><p class="sobretitulo">Passo a passo</p><h2>Como funciona</h2></div>
    <ol class="passos">
      <li><h3>Você me diz o que procura</h3><p>Modelo, versão, ano, cor, quilometragem e quanto quer investir. Se tiver carro para a troca, me conta também.</p></li>
      <li><h3>Combinamos o prazo</h3><p>Critérios, prazo e condições ficam alinhados antes de eu começar a busca.</p></li>
      <li><h3>Eu busco</h3><p>Pesquiso nas lojas parceiras e no mercado da região e filtro o que atende ao que combinamos.</p></li>
      <li><h3>Você escolhe e eu preparo a compra</h3><p>Simulação de financiamento, prévia da troca e visita marcada com a loja ou o proprietário já avisado.</p></li>
    </ol>
    <p class="transparencia"><b>Transparência:</b> o vendedor também remunera o meu trabalho quando a venda acontece. Eu falo isso desde o primeiro contato.</p>
  </div>
</section>
<section class="secao secao-clara">
  <div class="wrap estreito">
    <div class="cab-secao"><p class="sobretitulo">Dúvidas</p><h2>Perguntas sobre o Car Hunter</h2></div>
    ${faq(faqHunter)}
  </div>
</section>
${ctaFinal('Qual carro você está procurando?', 'Me manda o modelo e o que é importante para você.', MSG.hunter, 'Começar minha busca', 'hunter-fim')}
`,
}));

// VENDER
const faqVender = [
  ['Quanto custa para vender com você?', 'Valores e comissão são combinados antes de qualquer anúncio, de acordo com o seu carro e as suas condições.'],
  ['Preciso deixar o carro com você?', 'Não. O carro fica com você. Eu agendo as visitas com os interessados que passaram pelo primeiro atendimento.'],
  ['Você avalia o preço?', 'Sim. Analiso o mercado e a tabela FIPE e te passo um valor realista para vender no prazo que você precisa.'],
];
write('vender-meu-carro/index.html', page({
  title: 'Vender Carro em Rio Preto sem Perder Tempo | Thyago Veículos',
  desc: 'Anúncio, atendimento aos interessados e negociação do seu carro no particular. Valores e comissão acertados antes do anúncio.',
  path: '/vender-meu-carro/', ativo: '/vender-meu-carro/',
  jsonld: [negocioLd, faqLd(faqVender), migalhasLd([['Início', '/'], ['Vender meu carro', '/vender-meu-carro/']])],
  body: `
<section class="cab-pagina">
  <div class="wrap">
    <p class="sobretitulo">Venda intermediada</p>
    <h1>Venda seu carro sem perder tempo com curiosos</h1>
    <p class="lead">Quer vender no particular, sem precisar entregar o carro para uma loja? Eu anuncio o seu carro, ofereço para os clientes que procuram aquele perfil e faço o primeiro atendimento dos interessados. Valores e condições são acertados antes de qualquer anúncio.</p>
    <a class="btn btn-wa btn-lg" href="${wa(MSG.vender)}" data-wa="vender-topo">${ico.wa}<span>Quero vender meu carro</span></a>
  </div>
</section>
<section class="secao">
  <div class="wrap">
    <ol class="passos">
      <li><h3>Avaliação</h3><p>Me manda modelo, ano, quilometragem e fotos pelo WhatsApp. Eu te passo um valor realista de mercado.</p></li>
      <li><h3>Acordo antes do anúncio</h3><p>Combinamos o preço de venda, a comissão e as condições. Nada é anunciado sem o seu ok.</p></li>
      <li><h3>Anúncio e divulgação</h3><p>Seu carro entra no site, no Marketplace e na minha lista de clientes que procuram aquele perfil.</p></li>
      <li><h3>Filtragem dos interessados</h3><p>Eu faço o primeiro atendimento e a filtragem prévia antes de levar qualquer interessado até você.</p></li>
    </ol>
  </div>
</section>
<section class="secao secao-clara">
  <div class="wrap estreito">
    <div class="cab-secao"><h2>Dúvidas sobre a venda</h2></div>
    ${faq(faqVender)}
  </div>
</section>
${ctaFinal('Vamos vender o seu carro?', 'Me manda modelo e ano pelo WhatsApp e eu te respondo com os próximos passos.', MSG.vender, 'Quero vender', 'vender-fim')}
`,
}));

// PÁGINAS LEGAIS
const legal = require('./content/legal.js')({ site, esc, md });
for (const pg of legal) {
  write(pg.path.slice(1) + 'index.html', page({
    title: `${pg.titulo} | ${site.nome}`, desc: pg.desc, path: pg.path,
    jsonld: [migalhasLd([['Início', '/'], [pg.titulo, pg.path]]), ...(pg.faq ? [faqLd(pg.faq)] : [])],
    body: `
<section class="cab-pagina">
  <div class="wrap estreito">
    ${migalhasHtml([['Início', '/'], [pg.titulo, pg.path]])}
    <h1>${esc(pg.titulo)}</h1>
    <p class="lead">${pg.lead}</p>
    <p class="atualizado">Atualizado em ${HOJE.toLocaleDateString('pt-BR')}</p>
  </div>
</section>
<section class="secao">
  <div class="wrap estreito texto-legal">${pg.html}</div>
</section>`,
  }));
}

// 404
write('404.html', page({
  title: 'Página não encontrada | Thyago Veículos RP', desc: 'Página não encontrada.', path: '/404.html', noindex: true,
  body: `<section class="cab-pagina"><div class="wrap"><h1>Essa página não existe mais.</h1><p class="lead">Talvez o carro já tenha sido vendido. Veja os carros disponíveis ou me peça para encontrar um parecido.</p><div class="acoes"><a class="btn btn-ouro" href="/carros/">Ver carros disponíveis</a><a class="btn btn-wa" href="${wa(MSG.hunter)}" data-wa="404">${ico.wa}<span>Me ajuda a encontrar</span></a></div></div></section>`,
}));

// ---------- camada para buscadores e IAs ----------
write('carros.json', JSON.stringify({
  vendedor: { nome: site.nome, tipo: 'Consultor automotivo e car hunter (não é loja)', cidade: site.cidade, estado: site.estado, regiao: site.regiao, whatsapp: '+' + site.whatsapp, horario: site.horario, site: abs('/'), google: { nota: site.google_nota, avaliacoes: site.google_avaliacoes } },
  regras: {
    compra_do_catalogo: 'Sem cobrança ao comprador. A remuneração do consultor é paga pelo vendedor.',
    car_hunter: `${CH}, cobrado somente se a compra de um veículo encontrado pelo serviço for concluída.`,
    venda_particular: 'Valores e comissão acertados antes do anúncio.',
    garantias: 'A compra é formalizada entre comprador e vendedor (loja parceira ou proprietário particular). Garantias seguem a legislação aplicável: CDC para lojas, Código Civil para vendas entre particulares. O consultor oferece suporte no pós-venda.',
  },
  atualizado_em: HOJE_ISO,
  carros: carros.map(c => ({
    ref: c.ref, status: c.status, marca: c.marca, modelo: c.modelo, versao: c.versao, ano_fabricacao: c.ano_fabricacao, ano_modelo: c.ano_modelo,
    km: c.km, cambio: c.cambio, combustivel: c.combustivel, cor: c.cor, categoria: c.categoria, preco: c.preco, fipe: c.fipe || null,
    tipo_vendedor: c.origem, etiquetas: c.etiquetas, premium: c.premium, informacoes_verificadas: c.curadoria, parecer_do_consultor: c.parecer || null,
    itens: c.itens || [], url: abs(c.url), foto: abs(c.capa), contato_whatsapp: wa(c.vendido ? MSG.parecido(c) : MSG.carro(c)), exemplo: !!c.exemplo,
  })),
}, null, 2));

write('llms.txt', `# ${site.nome}

> Consultor automotivo e car hunter em ${site.cidade} (${site.estado}). Não é loja: reúne seminovos e usados de lojas parceiras e de proprietários particulares, prepara a compra (simulação de financiamento, prévia da avaliação da troca, visita com condições alinhadas), intermedeia vendas de particulares e busca carros sob encomenda. 4 anos no mercado, mais de 270 vendas concluídas, nota ${site.google_nota} no Google com ${site.google_avaliacoes} avaliações.

## Como funciona
- Compra de carro do catálogo: sem cobrança ao comprador. Quem vende remunera o consultor.
- Car Hunter (carro fora do catálogo): ${CH}, cobrado somente se a compra de um veículo encontrado pelo serviço for concluída. Critérios e prazo alinhados antes.
- Venda de carro particular: anúncio, oferta aos clientes do consultor e primeiro atendimento dos interessados. Valores e comissão acertados antes do anúncio.
- Lojas parceiras: lojistas que já venderam para clientes do consultor.
- Seleção Premium: carros com pelo menos um diferencial (laudo cautelar 100%, laudo cautelar aprovado, baixa quilometragem até 18 mil km por ano, único dono ou preço abaixo da FIPE). Nem todo carro do catálogo tem laudo.
- Garantias: a compra é formalizada entre comprador e vendedor. CDC para lojas; Código Civil para vendas entre particulares. O consultor dá suporte no pós-venda.
- Financiamento: simulação prévia nas instituições disponíveis; contratação na loja, sujeita à análise de crédito.

## Atendimento
- Região: ${site.regiao.join(', ')}.
- ${site.horario}.
- WhatsApp: +${site.whatsapp}

## Links
- [Carros disponíveis](${abs('/carros/')}): ${plural(disponiveis.length, 'carro', 'carros')}
- [Seleção Premium](${abs('/carros/premium/')})
- [Catálogo em JSON](${abs('/carros.json')})
- [Car Hunter](${abs('/car-hunter/')})
- [Vender meu carro](${abs('/vender-meu-carro/')})
- [Garantias e intermediação](${abs('/garantias-e-intermediacao/')})
- [Avaliações no Google](${site.google_perfil})
- [Instagram](${site.instagram})
- [Facebook](${site.facebook})
`);

write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.map(u => `  <url><loc>${abs(u)}</loc><lastmod>${HOJE_ISO}</lastmod></url>`).join('\n')}\n</urlset>\n`);
const robosIA = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'ClaudeBot', 'Claude-SearchBot', 'Google-Extended', 'Applebot-Extended'];
write('robots.txt', INDEXAR
  ? `User-agent: *\nAllow: /\nDisallow: /admin/\n\n${robosIA.map(b => `User-agent: ${b}\n${site.permitir_robos_ia ? 'Allow: /\nDisallow: /admin/' : 'Disallow: /'}`).join('\n\n')}\n\nSitemap: ${abs('/sitemap.xml')}\n`
  : 'User-agent: *\nDisallow: /\n');

// ---------- proteção: compactação e marca d'água ----------
require('./src/pos-build.js')(OUT).then(r => {
  avisos.forEach(a => console.warn('AVISO: ' + a));
  console.log(`OK: ${carros.length} carros, ${sitemap.length} páginas no sitemap, ${premium.length} premium, indexação ${INDEXAR ? 'LIBERADA' : 'bloqueada'}. ${r}`);
}).catch(e => { console.error(e); process.exit(1); });
