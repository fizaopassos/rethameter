#!/usr/bin/env node
// Gera ícones SVG simples para o PWA
// Execute: node gerar-icones.js
const fs = require('fs');
const path = require('path');

const svgTemplate = (size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" rx="${size*0.18}" fill="#0a0f1a"/>
  <circle cx="${size/2}" cy="${size/2}" r="${size*0.38}" stroke="#3af0c8" stroke-width="${size*0.04}" fill="none"/>
  <circle cx="${size/2}" cy="${size/2}" r="${size*0.18}" stroke="#3af0c8" stroke-width="${size*0.03}" fill="none"/>
  <circle cx="${size/2}" cy="${size/2}" r="${size*0.06}" fill="#3af0c8"/>
  <line x1="${size/2}" y1="${size*0.08}" x2="${size/2}" y2="${size*0.2}" stroke="#3af0c8" stroke-width="${size*0.04}" stroke-linecap="round"/>
  <line x1="${size/2}" y1="${size*0.8}" x2="${size/2}" y2="${size*0.92}" stroke="#3af0c8" stroke-width="${size*0.04}" stroke-linecap="round"/>
  <line x1="${size*0.08}" y1="${size/2}" x2="${size*0.2}" y2="${size/2}" stroke="#3af0c8" stroke-width="${size*0.04}" stroke-linecap="round"/>
  <line x1="${size*0.8}" y1="${size/2}" x2="${size*0.92}" y2="${size/2}" stroke="#3af0c8" stroke-width="${size*0.04}" stroke-linecap="round"/>
</svg>`;

const iconsDir = path.join(__dirname, 'public', 'icons');
if (!fs.existsSync(iconsDir)) fs.mkdirSync(iconsDir, { recursive: true });

[192, 512].forEach(size => {
  const filename = path.join(iconsDir, `icon-${size}.svg`);
  fs.writeFileSync(filename, svgTemplate(size));
  console.log(`✓ Criado: icons/icon-${size}.svg`);
});

console.log('\nNota: Para ícones PNG reais (recomendado), instale sharp:');
console.log('  npm install sharp');
console.log('e converta os SVGs gerados.');
