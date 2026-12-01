import { createPlaza, guestCount } from './plaza.js'
import { normalizeFigure } from './figurine.js'
import { contributionUrl, lookup, normalizeLogin } from './github.js'
import './style.css'

const base = import.meta.env.BASE_URL
const repository = __SOURCE_REPOSITORY__
const app = document.querySelector('#app')

app.innerHTML = `
  <header class="topbar"><a class="brand" href="./"><img src="${base}brand/dify.svg" alt="Dify"><span>Contributor Plaza</span></a><nav aria-label="Main"><a href="#roster">The plaza</a><a class="nav-github" href="https://github.com/${repository}">GitHub</a></nav></header>
  <main class="page">
    <section class="hero">
      <div class="intro">
        <p class="eyebrow">THE DIFY CONTRIBUTOR PLAZA</p>
        <h1>Open source.<br><em>Many faces.</em></h1>
        <p>Find your first contribution to Dify. Make a little figure to mark the occasion.</p>
        <form id="lookup"><label for="handle">Your GitHub username</label><div><input id="handle" placeholder="e.g. octocat" autocomplete="off" required><button>Find my first</button></div></form>
        <div id="lookup-result" aria-live="polite"></div>
      </div>
      <div class="hero-scene" id="hero-scene" role="img" aria-label="A plaza filled with colorful 3D figures">
        <div class="scene-marker"><span></span> THE PLAZA</div>
        <div class="scene-caption"><strong>${guestCount} guests in the demo crowd</strong><span id="claim-count">0 public claims</span></div>
        <p class="scene-failure" hidden>The 3D preview needs WebGL.</p>
      </div>
    </section>
    <section class="roster" id="roster">
      <div><p class="eyebrow">THE PLAZA</p><h2>Who’s here?</h2></div>
      <div id="roster-entries"><p>${guestCount} sample figures are keeping the plaza company. No public claims yet.</p></div>
    </section>
  </main>
  <footer><a class="brand" href="./"><img src="${base}brand/dify.svg" alt="Dify"><span>Contributor Plaza</span></a><a href="https://github.com/${repository}">${repository}</a></footer>`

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

let updatePlaza = () => {}
try {
  updatePlaza = createPlaza(document.querySelector('#hero-scene'))
} catch {
  document.querySelector('.scene-failure').hidden = false
}

const roster = fetch(`${base}data/claimed.json`).then(async response => {
  if (!response.ok) return []
  const list = await response.json()
  if (!Array.isArray(list)) return []
  return list.filter(entry => entry && typeof entry.login === 'string' && normalizeLogin(entry.login) === entry.login)
    .map(entry => ({ login: entry.login, figure: normalizeFigure(entry.figure) }))
}).catch(() => [])

roster.then(entries => {
  const section = document.querySelector('#roster-entries')
  if (entries.length) {
    section.replaceChildren(...entries.map(entry => {
      const link = document.createElement('a')
      link.textContent = `@${entry.login}`
      link.href = `https://github.com/${entry.login}`
      return link
    }))
  }
  document.querySelector('#claim-count').textContent = `${entries.length} public ${entries.length === 1 ? 'claim' : 'claims'}`
  updatePlaza(entries)
})
