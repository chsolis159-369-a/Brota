#!/usr/bin/env node
/**
 * Banco de preguntas del servidor (H4): copia de content/modulos.json (que no se edita) con lo que necesita
 * la Edge Function `examenes` para sortear y corregir: id, categoría, título, si es Pro y las preguntas.
 * Los módulos de cannabis quedan afuera (CANNABIS_HABILITADO = false).
 *
 * Uso: node tools/generar-banco.js            escribe supabase/functions/_shared/banco.json
 *      node tools/generar-banco.js --check    falla si quedó desactualizado
 */
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.join(__dirname, '..');
const ORIGEN = path.join(RAIZ, 'content', 'modulos.json');
const DESTINO = path.join(RAIZ, 'supabase', 'functions', '_shared', 'banco.json');

const { modulos } = JSON.parse(fs.readFileSync(ORIGEN, 'utf8'));
const banco = modulos
  .filter((m) => m.cat !== 'cannabis')
  .map((m) => ({ id: m.id, cat: m.cat, t: m.t, ...(m.pro ? { pro: true } : {}), quiz: m.quiz, banco: m.banco }));
const contenido = JSON.stringify({ origen: 'content/modulos.json', modulos: banco }, null, 1) + '\n';

if (process.argv.includes('--check')) {
  const actual = fs.existsSync(DESTINO) ? fs.readFileSync(DESTINO, 'utf8') : null;
  if (actual !== contenido) {
    console.error('Desactualizado: supabase/functions/_shared/banco.json. Corré: node tools/generar-banco.js');
    process.exit(1);
  }
  console.log('Banco al día.');
} else {
  fs.writeFileSync(DESTINO, contenido);
  console.log(`Escrito: supabase/functions/_shared/banco.json (${banco.length} módulos)`);
}
