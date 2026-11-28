// Pós-processamento do site gerado em /dist:
// 1. Marca d'água e compressão nas fotos dos carros (dist/assets/carros)
// 2. Compactação de HTML, CSS e JS (dificulta cópia e deixa o site mais leve)
// Se as dependências não estiverem instaladas, o site é publicado sem essas etapas.
'use strict';
const fs = require('fs');
const path = require('path');

const tentar = nome => { try { return require(nome); } catch { return null; } };
const listar = (dir, exts) => fs.existsSync(dir)
  ? fs.readdirSync(dir, { withFileTypes: true }).flatMap(d => d.isDirectory() ? listar(path.join(dir, d.name), exts) : exts.includes(path.extname(d.name).toLowerCase()) ? [path.join(dir, d.name)] : [])
  : [];

function marcaSvg(w, h) {
  const fs1 = Math.round(Math.max(16, w * 0.026));
  const pad = Math.round(fs1 * 0.9);
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
  <defs><filter id="s" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="1" stdDeviation="1.5" flood-color="#000" flood-opacity=".45"/></filter></defs>
  <g filter="url(#s)" fill="#fff" fill-opacity=".82" text-anchor="end" font-family="Archivo, Helvetica, Arial, sans-serif">
    <text x="${w - pad}" y="${h - pad}" font-size="${fs1}" font-weight="700" letter-spacing="${fs1 * 0.2}">THYAGO RP</text>
  </g></svg>`);
}

async function marcaDagua(out) {
  const sharp = tentar('sharp');
  const fotos = listar(path.join(out, 'assets', 'carros'), ['.jpg', '.jpeg', '.png', '.webp']);
  if (!sharp) return fotos.length ? 'sem marca d\'água (sharp ausente)' : '';
  for (const f of fotos) {
    const img = sharp(fs.readFileSync(f)).rotate().resize({ width: 1600, withoutEnlargement: true });
    const { data, info } = await img.toBuffer({ resolveWithObject: true });
    let saida = sharp(data).composite([{ input: marcaSvg(info.width, info.height), top: 0, left: 0 }]);
    const ext = path.extname(f).toLowerCase();
    saida = ext === '.png' ? saida.png({ compressionLevel: 9 }) : ext === '.webp' ? saida.webp({ quality: 80 }) : saida.jpeg({ quality: 82, mozjpeg: true });
    fs.writeFileSync(f, await saida.toBuffer());
  }
  return `${fotos.length} fotos com marca d'água`;
}

async function compactar(out) {
  const hm = tentar('html-minifier-terser');
  const terser = tentar('terser');
  const CleanCSS = tentar('clean-css');
  let n = 0;
  if (hm) for (const f of listar(out, ['.html']).filter(f => !f.includes(`${path.sep}admin${path.sep}`))) {
    fs.writeFileSync(f, await hm.minify(fs.readFileSync(f, 'utf8'), { collapseWhitespace: true, removeComments: true, minifyCSS: true, minifyJS: true, removeRedundantAttributes: true, sortAttributes: true, sortClassName: true }));
    n++;
  }
  if (CleanCSS) for (const f of listar(path.join(out, 'assets'), ['.css'])) fs.writeFileSync(f, new CleanCSS({ level: 2 }).minify(fs.readFileSync(f, 'utf8')).styles);
  if (terser) for (const f of listar(path.join(out, 'assets'), ['.js'])) fs.writeFileSync(f, (await terser.minify(fs.readFileSync(f, 'utf8'), { mangle: { toplevel: true }, compress: true, format: { comments: false } })).code);
  return hm ? `${n} páginas compactadas` : 'sem compactação (dependências ausentes)';
}

module.exports = async out => [await marcaDagua(out), await compactar(out)].filter(Boolean).join(', ');
