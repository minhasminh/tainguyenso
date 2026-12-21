import { spawnSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// Cap native Rust (Rayon / Tokio), Go, and libuv thread pools so `npm run build`
// succeeds reliably on shared hosting / CloudLinux / cPanel / low-nproc containers
// where spawning host-CPU-count threads hits EAGAIN (Os { code: 11, WouldBlock }).
const buildEnv = {
  ...process.env,
  RAYON_NUM_THREADS: process.env.RAYON_NUM_THREADS || '1',
  TOKIO_WORKER_THREADS: process.env.TOKIO_WORKER_THREADS || '1',
  UV_THREADPOOL_SIZE: process.env.UV_THREADPOOL_SIZE || '2',
  GOMAXPROCS: process.env.GOMAXPROCS || '1',
  OMP_NUM_THREADS: process.env.OMP_NUM_THREADS || '1',
};

const viteBin = path.resolve(rootDir, 'node_modules', 'vite', 'bin', 'vite.js');
const verifyScript = path.resolve(__dirname, 'verify-build.mjs');

const viteResult = spawnSync(
  process.execPath,
  ['--v8-pool-size=1', viteBin, 'build'],
  {
    cwd: rootDir,
    env: buildEnv,
    stdio: 'inherit',
  }
);

if (viteResult.error) {
  console.error('Failed to run vite build:', viteResult.error);
  process.exit(1);
}

if (typeof viteResult.status === 'number' && viteResult.status !== 0) {
  process.exit(viteResult.status);
}

if (viteResult.signal) {
  console.error(`vite build terminated by signal ${viteResult.signal}`);
  process.exit(1);
}

const verifyResult = spawnSync(
  process.execPath,
  ['--v8-pool-size=1', verifyScript],
  {
    cwd: rootDir,
    env: buildEnv,
    stdio: 'inherit',
  }
);

if (verifyResult.error) {
  console.error('Failed to run verify-build:', verifyResult.error);
  process.exit(1);
}

process.exit(verifyResult.status ?? 0);
