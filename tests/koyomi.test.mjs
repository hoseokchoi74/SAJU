// 실행: npm test / 계산을 의도적으로 바꿨을 때만(승인 후): node tests/update-golden.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { snapshot } from './golden.mjs'

const expected = JSON.parse(readFileSync(new URL('./golden.json', import.meta.url), 'utf8'))
const actual = JSON.parse(JSON.stringify(snapshot()))

for (const key of Object.keys(expected)) test(`계산 결과 유지: ${key}`, () => assert.deepEqual(actual[key], expected[key]))
test('항목 구성 유지', () => assert.deepEqual(Object.keys(actual), Object.keys(expected)))
