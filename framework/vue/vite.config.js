import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'

export default defineConfig(({ mode }) => {
  // Library build (default)
  if (!mode || mode === 'lib') {
    return {
      plugins: [vue()],
      build: {
        lib: {
          entry: path.resolve(__dirname, 'src/index.js'),
          name: 'CalxVue',
          formats: ['es', 'umd'],
          fileName: (format) => `index.${format === 'es' ? 'esm' : format}.js`,
          // Vite 6 would name it after the package
          cssFileName: 'style'
        },
        rollupOptions: {
          external: ['vue', '@xsanisty/calxjs'],
          output: {
            globals: {
              vue: 'Vue',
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
      plugins: [vue()],
      root: './examples',
      build: {
        outDir: '../examples-dist',
        emptyOutDir: true,
        rollupOptions: {
          input: {
            main: path.resolve(__dirname, 'examples/main.js')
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
