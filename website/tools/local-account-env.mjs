// Points the development server at the LOCAL account service (supabase start). Reads the local address and the
// local publishable key from `supabase status` and writes them to website/.env.development.local, which Git ignores
// and which `vite build` never reads (development mode only), so a production build can never point at this PC.
// The local service-role key is never written anywhere. Run from website/: node tools/local-account-env.mjs
// To switch accounts off again for development: node tools/local-account-env.mjs --off
import { execFileSync } from 'node:child_process';
import { existsSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const target = resolve('.env.development.local');
if (process.argv.includes('--off')) {
  if (existsSync(target)) rmSync(target);
  console.log('Local accounts switched off for the development server (restart npm run dev).');
  process.exit(0);
}
let out;
try {
  out = execFileSync('supabase', ['status', '-o', 'env'], { cwd: resolve('..'), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
} catch {
  console.error('The local account service is not running. Start Docker Desktop, then run: supabase start (in the project folder).');
  process.exit(1);
}
const env = Object.fromEntries(out.split('\n').map((l) => l.match(/^([A-Z_]+)="?(.*?)"?$/)).filter(Boolean).map((m) => [m[1], m[2]]));
const url = env.API_URL;
const key = env.PUBLISHABLE_KEY || env.ANON_KEY;
if (!url || !key || !/^http:\/\/(127\.0\.0\.1|localhost):/.test(url)) {
  console.error('Could not read a local API address and publishable key from `supabase status`.');
  process.exit(1);
}
writeFileSync(target, `# Written by tools/local-account-env.mjs: LOCAL account service only (development server).\n# Not committed (.env.*.local) and not read by production builds.\nVITE_SUPABASE_URL=${url}\nVITE_SUPABASE_PUBLISHABLE_KEY=${key}\n`);
console.log(`Development server will use the local account service at ${url}. Restart npm run dev.`);
