import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(rootDir, 'dist');
const require = createRequire(import.meta.url);
const tscBin = require.resolve('typescript/bin/tsc');

function runTsc(tsconfig) {
  execFileSync(process.execPath, [tscBin, '-p', tsconfig], {
    cwd: rootDir,
    stdio: 'inherit',
  });
}

rmSync(distDir, { recursive: true, force: true });

runTsc('tsconfig.esm.json');
runTsc('tsconfig.cjs.json');

mkdirSync(path.join(distDir, 'esm'), { recursive: true });
mkdirSync(path.join(distDir, 'cjs'), { recursive: true });

writeFileSync(path.join(distDir, 'esm', 'package.json'), JSON.stringify({ type: 'module' }, null, 2) + '\n');
writeFileSync(path.join(distDir, 'cjs', 'package.json'), JSON.stringify({ type: 'commonjs' }, null, 2) + '\n');
