/**
 * Scripts de PowerShell de tools/ (D-57). Llaman a npx.cmd y nunca a npx: en esta PC npx resuelve a npx.ps1, que
 * arma el comando con el texto literal de la línea que lo llama. Ahí no se expanden @args ni las variables, y la CLI
 * recibe otra cosa: eas-cli mostraba la ayuda y terminaba con código 0, así que «init» y «env:set» daban OK sin
 * hacer nada.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const DIR = join(__dirname, '..', 'tools');
const SCRIPTS = readdirSync(DIR).filter((f) => f.endsWith('.ps1'));

/** Líneas de código (sin comentarios) que ejecutan npx sin .cmd. */
const llamadasANpx = (texto: string): string[] =>
  texto
    .split(/\r?\n/)
    .filter((l) => !l.trim().startsWith('#'))
    .filter((l) => /(^|[&;|(]\s*)npx(?!\.cmd)\b/.test(l.trim()));

describe('scripts de PowerShell (D-57)', () => {
  it('están los scripts de claves', () => {
    expect(SCRIPTS).toEqual(expect.arrayContaining(['cargar-claves.ps1', 'cargar-claves-eas.ps1']));
  });

  it('detecta una llamada a npx sin .cmd', () => {
    expect(llamadasANpx('  & npx --yes eas-cli@latest @args')).toHaveLength(1);
    expect(llamadasANpx('  & npx.cmd --yes eas-cli@latest @args\n  # & npx en un comentario')).toEqual([]);
  });

  it.each(SCRIPTS)('%s llama a npx.cmd, nunca a npx (npx.ps1)', (f) => {
    expect(llamadasANpx(readFileSync(join(DIR, f), 'utf8'))).toEqual([]);
  });

  it('cargar-claves-eas.ps1 comprueba la sesión, el proyecto y las variables en vez de confiar en el código de salida', () => {
    const s = readFileSync(join(DIR, 'cargar-claves-eas.ps1'), 'utf8');
    expect(s).toContain('function Sesion');
    expect(s).toContain('function ProyectoVinculado');
    expect(s).toContain('Comprobando en EAS');
  });
});
