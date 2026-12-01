import * as THREE from 'three'
import { contributionUrl, lookup, normalizeLogin } from './github.js'
import './style.css'

const base = import.meta.env.BASE_URL
const repository = __SOURCE_REPOSITORY__
const app = document.querySelector('#app')

app.innerHTML = `
  <header class="topbar"><a class="brand" href="./"><img src="${base}brand/dify.svg" alt="Dify"><span>Contributors</span></a><a href="https://github.com/${repository}">GitHub</a></header>
  <main class="page">
    <section class="hero">
      <div class="intro">
        <p class="eyebrow">THE DIFY CONTRIBUTOR PLAZA</p>
        <h1>Open source.<br><em>Many faces.</em></h1>
        <p>Find your first contribution to Dify. Make a little figure to mark the occasion.</p>
        <form id="lookup"><label for="handle">Your GitHub username</label><div><input id="handle" placeholder="e.g. octocat" autocomplete="off" required><button>Find my first</button></div></form>
        <div id="lookup-result" aria-live="polite"></div>
      </div>
      <div class="hero-scene" id="hero-scene"></div>
    </section>
  </main>`

const form = document.querySelector('#lookup')
const handle = document.querySelector('#handle')
const result = document.querySelector('#lookup-result')
const snapshot = fetch(`${base}data/contributions.json`).then(response => response.ok ? response.json() : null).catch(() => null)

form.addEventListener('submit', async event => {
  event.preventDefault()
  const login = normalizeLogin(handle.value)
  if (!login) {
    result.textContent = 'Enter a GitHub username.'
    return
  }
  form.querySelector('button').disabled = true
  result.textContent = 'Looking up your first contribution…'
  try {
    const index = await snapshot
    const contribution = await lookup(login, repository, index?.repository === repository ? index : null, AbortSignal.timeout(20_000))
    if (!contribution) {
      result.textContent = `No public contributions in ${repository} for @${login}.`
      return
    }
    const date = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(contribution.date))
    const label = document.createElement('p')
    label.textContent = `@${contribution.login} · ${date} · ${{ issue: 'Issue', pull: 'Pull request', commit: 'Commit' }[contribution.kind]}`
    const link = document.createElement('a')
    link.href = contributionUrl(repository, contribution)
    link.textContent = contribution.title
    result.replaceChildren(label, link)
  } catch (error) {
    result.textContent = {
      notfound: 'That GitHub account could not be found.',
      limit: 'GitHub is limiting requests. Try again in a few minutes.'
    }[error.message] || 'GitHub could not be reached. Try again shortly.'
  } finally {
    form.querySelector('button').disabled = false
  }
})

function showPreview(node) {
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100)
  camera.position.set(3, 2.1, 8)
  camera.lookAt(0, 1.2, 0)
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  node.append(renderer.domElement)
  const doll = new THREE.Group()
  const ball = new THREE.SphereGeometry(1, 32, 24)
  function piece(color, x, y, z, sx, sy, sz) {
    const mesh = new THREE.Mesh(ball, new THREE.MeshStandardMaterial({ color, roughness: 0.72 }))
    mesh.position.set(x, y, z)
    mesh.scale.set(sx, sy, sz)
    doll.add(mesh)
  }
  piece(0xedaa7f, 0, 2.03, 0, 0.62, 0.61, 0.52)
  piece(0x182149, 0, 2.35, -0.09, 0.64, 0.37, 0.54)
  piece(0x0033ff, 0, 1.03, 0, 0.47, 0.56, 0.32)
  for (const side of [-1, 1]) {
    piece(0x161b37, side * 0.22, 2.04, 0.47, 0.05, 0.085, 0.05)
    piece(0x0033ff, side * 0.43, 1.11, 0, 0.18, 0.36, 0.2)
    piece(0xf8f9ff, side * 0.25, 0.47, 0.08, 0.22, 0.17, 0.32)
  }
  scene.add(doll, new THREE.HemisphereLight(0xfff7f1, 0x767fcc, 2.4))
  const key = new THREE.DirectionalLight(0xffffff, 3)
  key.position.set(-3, 6, 5)
  scene.add(key)
  new ResizeObserver(() => {
    camera.aspect = node.clientWidth / node.clientHeight
    camera.updateProjectionMatrix()
    renderer.setSize(node.clientWidth, node.clientHeight, false)
    renderer.render(scene, camera)
  }).observe(node)
}

try {
  showPreview(document.querySelector('#hero-scene'))
} catch {
  document.querySelector('#hero-scene').textContent = 'The 3D preview needs WebGL.'
}
