import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' keeps every path relative, so the build works on any static host or in a subfolder.
// TEST_BUNDLE=1 makes a single-file build used only by the automated tests.
const test = !!process.env.TEST_BUNDLE

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: test ? 'dist-test' : 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    rollupOptions: test ? { output: { inlineDynamicImports: true } } : {},
  },
})
