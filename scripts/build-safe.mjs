import path from 'path';
import { fileURLToPath } from 'url';

// Cap ALL native Rust (Rolldown Tokio + Rayon, Tailwind Oxide Rayon), Go, OpenMP,
// and libuv thread pools BEFORE dynamically importing Vite or loading any native
// `.node` bindings. This prevents `Os { code: 11, kind: WouldBlock }` panics on
// CloudLinux / cPanel / low-nproc hosting containers where host CPU count exceeds
// the container's allowed thread limit.
process.env.ROLLDOWN_WORKER_THREADS = process.env.ROLLDOWN_WORKER_THREADS || '1';
process.env.ROLLDOWN_MAX_BLOCKING_THREADS = process.env.ROLLDOWN_MAX_BLOCKING_THREADS || '2';
process.env.RAYON_NUM_THREADS = process.env.RAYON_NUM_THREADS || '1';
process.env.RAYON_RS_NUM_CPUS = process.env.RAYON_RS_NUM_CPUS || '1';
process.env.TOKIO_WORKER_THREADS = process.env.TOKIO_WORKER_THREADS || '1';
process.env.UV_THREADPOOL_SIZE = process.env.UV_THREADPOOL_SIZE || '1';
process.env.GOMAXPROCS = process.env.GOMAXPROCS || '1';
process.env.OMP_NUM_THREADS = process.env.OMP_NUM_THREADS || '1';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

async function main() {
  // Run Vite build directly in-process (avoiding extra child Node.js processes and threads)
  const { build } = await import('vite');
  await build({
    root: rootDir,
    mode: 'production',
  });

  // Run post-build verification in-process as well
  await import('./verify-build.mjs');
}

main().catch((err) => {
  console.error('Production build failed:', err);
  process.exit(1);
});
