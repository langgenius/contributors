import { createPlaza, guestCount } from './plaza.js'
import { initial, normalizeFigure, palettes, parts, randomFigure } from './figurine.js'
import { createStudio } from './studio.js'
import { colors, paletteLabels, partLabels, styles } from './options.js'
import { icon } from './icons.js'
import { contributionUrl, lookup, normalizeLogin } from './github.js'
import './style.css'

const base = import.meta.env.BASE_URL
const repository = __SOURCE_REPOSITORY__
const app = document.querySelector('#app')

app.innerHTML = `
  <header class="topbar"><a class="brand" href="./"><img src="${base}brand/dify.svg" alt="Dify"><span>Contributor Plaza</span></a><nav aria-label="Main"><a href="#studio">The studio</a><a href="#roster">The plaza</a><a class="nav-github" href="https://github.com/${repository}">${icon("github", 17)} GitHub</a></nav></header>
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
    <section class="studio" id="studio">
      <div class="section-heading"><p class="eyebrow">THE STUDIO</p><h2>Make it yours.</h2><p>Pick a look, give it a spin, and take your place in the plaza.</p></div>
      <div class="studio-grid">
        <div id="preview" class="preview">
          <div class="stage-label"><span></span> FIGURINE PREVIEW</div>
          <p class="preview-failure" hidden>The 3D preview needs WebGL.</p>
          <div class="preview-tools">
            <button data-action="left" aria-label="Turn left" title="Turn left">${icon('left', 18)}</button>
            <span>Drag to spin</span>
            <button data-action="right" aria-label="Turn right" title="Turn right">${icon('right', 18)}</button>
          </div>
        </div>
        <div class="workbench">
          <div class="workbench-header"><h3>Build your figure</h3><button class="soft" data-action="shuffle">${icon('shuffle', 16)} Shuffle</button></div>
          <div class="part-grid" id="part-grid" aria-label="Figure parts"></div>
          <div class="style-box"><h4 id="style-heading">Hair style</h4><div class="style-list" id="style-list" aria-labelledby="style-heading"></div></div>
          <div id="palettes" class="palettes"></div>
          <div class="studio-actions">
            <button id="join" data-action="join">${icon('plus', 18)} Join the plaza</button>
            <button class="soft reset" data-action="reset">${icon('undo', 17)} Reset</button>
          </div>
          <p id="studio-status" aria-live="polite"></p>
        </div>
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
let contribution
let figure = { ...initial }
let activePart = 'hair'
let temporary
let publicEntries = []
const snapshot = fetch(`${base}data/contributions.json`).then(response => response.ok ? response.json() : null).catch(() => null)

form.addEventListener('submit', async event => {
  event.preventDefault()
  const login = normalizeLogin(handle.value)
  if (!login) {
    result.textContent = 'Enter a GitHub username.'
    return
  }
  contribution = null
  form.querySelector('button').disabled = true
  result.textContent = 'Looking up your first contribution…'
  try {
    const index = await snapshot
    contribution = await lookup(login, repository, index?.repository === repository ? index : null, AbortSignal.timeout(20_000))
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
    const next = document.createElement('a')
    next.className = 'next-step'
    next.href = '#studio'
    next.textContent = 'Make my figure'
    result.replaceChildren(label, link, next)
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

const partGrid = document.querySelector('#part-grid')
const styleList = document.querySelector('#style-list')
const paletteNode = document.querySelector('#palettes')
const studioStatus = document.querySelector('#studio-status')
let preview
try {
  preview = createStudio(document.querySelector('#preview'))
} catch {
  document.querySelector('.preview-failure').hidden = false
}

function paintEditor() {
  partGrid.innerHTML = parts.map(part => `<button data-part="${part}" class="part" aria-pressed="${part === activePart}">${icon(part, 21)} <span>${partLabels[part]}</span></button>`).join('')
  document.querySelector('#style-heading').textContent = `${partLabels[activePart]} styles`
  styleList.innerHTML = styles[activePart].map((name, index) => `<button class="chip" data-style="${index}" aria-pressed="${figure[activePart] === index}">${name}</button>`).join('')
  paletteNode.innerHTML = Object.entries(palettes).map(([key, options]) => `<div class="palette"><h4>${paletteLabels[key]}</h4><div>${options.map((color, index) => `<button class="swatch" data-palette="${key}" data-color="${index}" style="--swatch:${color}" title="${colors[key][index]}" aria-label="${colors[key][index]}" aria-pressed="${figure[key] === index}"></button>`).join('')}</div></div>`).join('')
}

function setFigure(next) {
  figure = next
  preview?.setFigure(figure)
  paintEditor()
}

function refreshRoster() {
  const section = document.querySelector('#roster-entries')
  const entries = [...(temporary ? [temporary] : []), ...publicEntries.filter(entry => entry.login.toLowerCase() !== temporary?.login.toLowerCase())]
  section.replaceChildren()
  if (!publicEntries.length) {
    const text = document.createElement('p')
    text.textContent = `${guestCount} sample figures are keeping the plaza company. No public claims yet.`
    section.append(text)
  }
  for (const entry of entries) {
    const link = document.createElement('a')
    link.textContent = `@${entry.login}${entry === temporary ? ' · this visit' : ''}`
    link.href = `https://github.com/${entry.login}`
    section.append(link)
  }
  document.querySelector('#claim-count').textContent = `${publicEntries.length} public ${publicEntries.length === 1 ? 'claim' : 'claims'}`
  updatePlaza(entries)
}

document.querySelector('#studio').addEventListener('click', event => {
  const button = event.target.closest('button')
  if (!button) return
  const { part, style, palette, color, action } = button.dataset
  if (part) {
    activePart = part
    paintEditor()
    partGrid.querySelector(`[data-part="${part}"]`).focus()
  }
  if (style !== undefined) {
    setFigure({ ...figure, [activePart]: Number(style) })
    styleList.querySelector(`[data-style="${style}"]`).focus()
  }
  if (palette) {
    setFigure({ ...figure, [palette]: Number(color) })
    paletteNode.querySelector(`[data-palette="${palette}"][data-color="${color}"]`).focus()
  }
  if (action === 'left') preview?.rotate(-Math.PI / 6)
  if (action === 'right') preview?.rotate(Math.PI / 6)
  if (action === 'shuffle') setFigure(randomFigure())
  if (action === 'reset') {
    setFigure({ ...initial })
    preview?.reset()
  }
  if (action === 'join') {
    if (!contribution) {
      studioStatus.textContent = 'Find your first contribution to join the plaza.'
      handle.focus()
      return
    }
    temporary = { login: contribution.login, figure: { ...figure } }
    refreshRoster()
    studioStatus.textContent = 'Your figure is in the plaza for this visit.'
  }
})

setFigure(figure)
roster.then(entries => {
  publicEntries = entries
  refreshRoster()
})
import('./meshy.js').then(module => module.loadParts(base)).then(count => {
  if (count) {
    preview?.setFigure(figure)
    refreshRoster()
  }
}).catch(() => {})
