import { dts } from 'rollup-plugin-dts'

export default [
  {
    input: 'dist/typescript/index.d.ts',
    output: [{ file: 'dist/rollup-plugin-dts/index.d.ts', format: 'es' }],
    plugins: [dts()]
  }
]
