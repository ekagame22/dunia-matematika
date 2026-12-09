// Render terisolasi layar guru AnalisaButir (pola verifikasi v4.9):
// renderToStaticMarkup + CSS chunk produksi → HTML → screenshot browser.
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import fs from 'node:fs';
import AnalisaButir from '../../src/screens/guru/AnalisaButir';

const html = renderToStaticMarkup(createElement(AnalisaButir));

// ambil CSS produksi (chunk utama)
const cssDir = '.next/static/css';
const css = fs.existsSync(cssDir) ? fs.readdirSync(cssDir).filter((f) => f.endsWith('.css')).map((f) => fs.readFileSync(`${cssDir}/${f}`, 'utf8')).join('\n') : '';

const dok = `<!DOCTYPE html>
<html lang="id" class="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Uji AnalisaButir v4.11</title>
<style>${css}</style>
</head>
<body>
<div style="max-width:1366px;margin:0 auto;padding:16px">
${html}
</div>
</body>
</html>`;

fs.mkdirSync('/tmp/render', { recursive: true });
fs.writeFileSync('/tmp/render/guru-analisa-v411.html', dok);
console.log('OK — /tmp/render/guru-analisa-v411.html', dok.length, 'byte');
