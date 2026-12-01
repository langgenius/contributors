import { printableSTL } from './print.js'

self.onmessage = async ({ data }) => {
  try {
    const manifest = await fetch(new URL('models/meshy-parts.json', data.base)).then(response => response.json()).catch(() => [])
    if (Array.isArray(manifest) && manifest.length) {
      const { loadParts } = await import('./meshy.js')
      await loadParts(data.base, data.figure).catch(() => 0)
    }
    const bytes = printableSTL(data.figure)
    self.postMessage(bytes, [bytes])
  } catch {
    self.postMessage(null)
  }
}
