import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { resolve } from 'path';

export default defineConfig(({ mode }) => {
  // Library build (default)
  if (!mode || mode === 'lib') {
    return {
      plugins: [svelte()],
      build: {
        lib: {
          entry: 'src/index.js',
          name: 'CalxSvelte',
          fileName: 'index',
          // Vite 6 would name it after the package
          cssFileName: 'style'
        },
        rollupOptions: {
          external: ['svelte', 'svelte/internal', '@xsanisty/calxjs'],
          output: {
            globals: {
              // The Calx.js script tag puts its exports on window
              '@xsanisty/calxjs': 'window'
            }
          }
        }
      }
    };
  }

  // Example app build
  if (mode === 'example') {
    return {
      plugins: [svelte()],
      root: './examples',
      build: {
        outDir: '../examples-dist',
        emptyOutDir: true,
        rollupOptions: {
          input: {
            app: resolve(process.cwd(), 'examples/app.js')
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
