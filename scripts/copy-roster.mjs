import fs from 'node:fs/promises'

await fs.mkdir('public/data', { recursive: true })
await fs.copyFile('data/claimed.json', 'public/data/claimed.json')
