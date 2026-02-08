import ts from '@rollup/plugin-typescript'

export default {
  input: `src/index.ts`,
  output: {
    dir: 'dist/rollup-plugin-typescript',
    format: 'es'
  },
  plugins: [
    ts({
      compilerOptions: {
        declaration: true,
        outDir: 'dist/rollup-plugin-typescript'
      }
    })
  ]
}
