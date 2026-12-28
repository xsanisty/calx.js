import { defineConfig } from 'vite';
import solidPlugin from 'vite-plugin-solid';
import { resolve } from 'path';

export default defineConfig(({ mode }) => {
  // Library build (default)
  if (!mode || mode === 'lib') {
    return {
      plugins: [solidPlugin()],
      build: {
        lib: {
          entry: resolve(__dirname, 'src/index.tsx'),
          name: 'CalxSolid',
          formats: ['es'],
          fileName: 'index'
        },
        rollupOptions: {
          external: ['solid-js', 'solid-js/web', 'solid-js/store', '@xsanisty/calxjs']
        }
      }
    };
  }

  // Example app build
  if (mode === 'example') {
    return {
      plugins: [solidPlugin()],
      root: './examples',
      build: {
        outDir: '../examples-dist',
        emptyOutDir: true,
        rollupOptions: {
          input: {
            main: resolve(__dirname, 'examples/index.tsx')
          },
          // Fixed names, basic.html loads these files
          output: {
            entryFileNames: 'assets/[name].js',
            assetFileNames: 'assets/[name][extname]'
          }
        }
      }
    };
  }
});
