// Busca as avaliações do Google (via Featurable) e grava em content/.
// Roda todo dia pelo GitHub Actions. Se algo falhar, os arquivos atuais ficam como estão.
'use strict';
const fs = require('fs');
const path = require('path');

const C = path.join(__dirname, '..', 'content');
const site = JSON.parse(fs.readFileSync(path.join(C, 'site.json'), 'utf8'));
const API = process.env.FEATURABLE_API || 'https://api.featurable.com/v2/widgets/';

// "Maria Souza Lima" vira "Maria L.", por privacidade
const nomeCurto = n => {
  const p = String(n || '').trim().split(/\s+/).filter(Boolean);
  if (!p.length) return 'Cliente do Google';
  return p.length === 1 ? p[0] : `${p[0]} ${p[p.length - 1][0].toUpperCase()}.`;
};
const gravar = (arq, dados) => {
  const f = path.join(C, arq);
  const novo = JSON.stringify(dados, null, 2) + '\n';
  if (fs.existsSync(f) && fs.readFileSync(f, 'utf8') === novo) return false;
  fs.writeFileSync(f, novo);
  return true;
};

async function main() {
  if (!site.featurable_id) return console.log('featurable_id vazio em content/site.json: nada a fazer.');
  const r = await fetch(API + encodeURIComponent(site.featurable_id), { headers: { accept: 'application/json' } });
  if (!r.ok) throw new Error(`Featurable respondeu ${r.status}`);
  const { success, widget } = await r.json();
  if (!success || !widget) throw new Error('Resposta sem widget');
  if (widget.isExampleReviews) throw new Error('O widget ainda está com avaliações de exemplo: conecte o Perfil do Google');

  const itens = (widget.reviews || [])
    .map(a => ({
      autor: nomeCurto(a.author && a.author.name),
      nota: Number(a.rating && a.rating.value),
      texto: String(a.originalText || a.text || '').trim(),
      data: String(a.publishedAt || a.createdAt || '').slice(0, 10),
    }))
    .filter(a => a.texto && a.nota)
    .sort((x, y) => y.data.localeCompare(x.data));
  if (!itens.length) throw new Error('Nenhuma avaliação com texto recebida');

  const g = widget.gbpLocationSummary || {};
  const mudou = [gravar('avaliacoes.json', itens)];
  if (g.rating && g.reviewsCount) mudou.push(gravar('google-resumo.json', { nota: Number(g.rating).toFixed(1).replace('.', ','), total: Number(g.reviewsCount) }));
  console.log(`${itens.length} avaliações com texto, mais recente em ${itens[0].data}. ${mudou.some(Boolean) ? 'Site será atualizado.' : 'Sem novidade.'}`);
}
main().catch(e => { console.error('ERRO: ' + e.message); process.exit(1); });
