/**
 * Copia o domínio (src/domain) para supabase/functions/_shared/domain, para que as
 * Edge Functions (Deno) usem EXATAMENTE as mesmas regras e o mesmo motor de partida do app.
 *
 *   npm run sync:edge           copia
 *   npm run sync:edge -- --check  só confere (falha se a cópia estiver desatualizada)
 */
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const src = join(root, 'src/domain');
const dst = join(root, 'supabase/functions/_shared/domain');

function files(base) {
  const out = [];
  const walk = (d) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (p.endsWith('.ts')) out.push(relative(base, p));
    }
  };
  if (existsSync(base)) walk(base);
  return out.sort();
}

export function checkEdgeShared() {
  const a = files(src);
  const b = files(dst);
  const problems = [];
  for (const f of a) if (!b.includes(f) || readFileSync(join(src, f), 'utf8') !== readFileSync(join(dst, f), 'utf8')) problems.push(f);
  for (const f of b) if (!a.includes(f)) problems.push(`${f} (sobrando)`);
  return problems;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (process.argv.includes('--check')) {
    const p = checkEdgeShared();
    if (p.length) {
      console.error(`Cópia do domínio nas Edge Functions desatualizada: ${p.join(', ')}\nRode: npm run sync:edge`);
      process.exit(1);
    }
    console.log('domínio das Edge Functions em dia');
  } else {
    rmSync(dst, { recursive: true, force: true });
    cpSync(src, dst, { recursive: true, filter: (p) => statSync(p).isDirectory() || p.endsWith('.ts') });
    console.log(`domínio copiado para ${relative(root, dst)}`);
  }
}
