import { writeFileSync } from 'node:fs'
import { snapshot } from './golden.mjs'

writeFileSync(new URL('./golden.json', import.meta.url), JSON.stringify(snapshot(), null, 2) + '\n')
console.log('tests/golden.json 갱신')
