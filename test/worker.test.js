import assert from 'node:assert/strict'
import test from 'node:test'
import worker from '../src/worker.js'

const request = (path, method = 'GET') => new Request('https://plaza.example' + path, { method })

test('the public roster returns D1 claims and rejects writes', async () => {
  let reads = 0
  const env = {
    DB: { prepare: () => ({ all: async () => {
      reads++
      return { results: [{ login: 'contributor', figure: '{"hair":2}' }] }
    } }) }
  }
  const roster = await worker.fetch(request('/api/claims'), env)
  assert.deepEqual(await roster.json(), [{ login: 'contributor', figure: { hair: 2 } }])
  const write = await worker.fetch(request('/api/claims', 'POST'), env)
  assert.equal(write.status, 405)
  assert.equal(write.headers.get('Allow'), 'GET, HEAD')
  assert.equal(reads, 1)
  const head = await worker.fetch(request('/api/claims', 'HEAD'), env)
  assert.equal(head.status, 200)
  assert.equal(await head.text(), '')
})

test('static assets and missing API paths are handled separately', async () => {
  const env = { ASSETS: { fetch: request => new Response(new URL(request.url).pathname) } }
  assert.equal(await (await worker.fetch(request('/brand/mark.svg'), env)).text(), '/brand/mark.svg')
  assert.equal((await worker.fetch(request('/api/unknown'), env)).status, 404)
})
