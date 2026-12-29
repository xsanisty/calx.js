import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    lib: {
      entry: 'src/index.ts',
      name: 'CalxLit',
      formats: ['es', 'umd'],
      fileName: (format) => `index.${format === 'es' ? 'js' : 'umd.js'}`
    },
    rollupOptions: {
      external: ['lit', 'lit/decorators.js', '@xsanisty/calxjs'],
      output: {
        globals: {
          lit: 'Lit',
          'lit/decorators.js': 'Lit.decorators',
          // The Calx.js script tag puts its exports on window
          '@xsanisty/calxjs': 'window'
        }
      }
    }
  }
});
