import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import fs from 'node:fs';
import path from 'node:path';

// The original Deepmaw engine is seven classic scripts that share one global scope.
// Rather than rewrite it (and risk changing the feel), we stitch the files together at
// build time into a single factory function: createDeepLegacy(env). Everything inside keeps
// its original names and behaviour; the shell talks to it through the returned API.
const LEGACY_DIR = path.resolve(__dirname, 'src/realms/deep/legacy');
const LEGACY_FILES = ['core', 'art', 'world', 'entities', 'bosses', 'night', 'facet', 'kept', 'ui', 'main'];

function deepLegacy(): Plugin {
  const VID = '\0virtual:deep-legacy';
  return {
    name: 'deep-legacy',
    resolveId(id) {
      if (id === 'virtual:deep-legacy') return VID;
      return null;
    },
    load(id) {
      if (id !== VID) return null;
      const parts = LEGACY_FILES.map((f) => {
        const file = path.join(LEGACY_DIR, f + '.js');
        this.addWatchFile(file);
        const src = fs.readFileSync(file, 'utf8').replace(/^'use strict';\s*/, '');
        return `// ---- legacy/${f}.js ----\n${src}`;
      });
      return `export function createDeepLegacy(env) {\n'use strict';\n${parts.join('\n')}\n}\n`;
    },
  };
}

// The single-file build is written as play/index.html by the plugin; rename it to the
// file the owner double-clicks.
function renameSingle(): Plugin {
  return {
    name: 'rename-single',
    closeBundle() {
      const from = path.resolve(__dirname, 'play/index.html');
      const to = path.resolve(__dirname, 'play/TheStillGrotto.html');
      if (fs.existsSync(from)) fs.renameSync(from, to);
    },
  };
}

export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  return {
    base: './',
    plugins: single ? [deepLegacy(), viteSingleFile(), renameSingle()] : [deepLegacy()],
    build: single
      ? { outDir: 'play', emptyOutDir: false, assetsInlineLimit: 100000000, chunkSizeWarningLimit: 100000 }
      : { outDir: 'dist', emptyOutDir: true, chunkSizeWarningLimit: 4000 },
    test: {
      testTimeout: 20000, // (the driving tests take 5 s when other checks run beside them)
      include: ['tests/unit/**/*.test.ts'],
      environment: 'node',
    },
  };
});
