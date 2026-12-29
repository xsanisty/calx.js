import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  root: './examples',
  build: {
    outDir: '../examples-dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(process.cwd(), 'examples/main.ts')
      },
      // Fixed names, basic.html loads these files
      output: {
        entryFileNames: 'assets/[name].js',
        assetFileNames: 'assets/[name][extname]'
      }
    }
  },
  resolve: {
    alias: {
      '@angular/compiler': 'https://cdn.jsdelivr.net/npm/@angular/compiler@19/fesm2022/compiler.mjs'
    }
  },
  esbuild: {
    target: 'es2022'
  },
  optimizeDeps: {
    include: ['@angular/core', '@angular/common', '@angular/platform-browser', '@angular/platform-browser-dynamic', '@angular/compiler', 'zone.js']
  }
});
