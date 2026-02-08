import ts from 'rollup-plugin-typescript2'

export default {
  input: `src/index.ts`,
  output: {
    dir: 'dist/rollup-plugin-typescript2',
    format: 'es'
  },
  plugins: [
    ts({
      tsconfigOverride: {
        compilerOptions: {
          declaration: true
        }
      }
    })
  ]
}
