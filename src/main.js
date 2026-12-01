import { createPlaza, guestCount } from './plaza.js'
import { initial, normalizeFigure, palettes, parts, randomFigure } from './figurine.js'
import { createStudio } from './studio.js'
import { icon } from './icons.js'
import { contributionUrl, lookup, normalizeLogin } from './github.js'
import { messages } from './locale.js'
import { languages, makeShareUrl, readShareUrl, saveFile, xIntent } from './share.js'
import './style.css'

const base = import.meta.env.BASE_URL
const absoluteBase = new URL(base, location.href).href
const repository = __SOURCE_REPOSITORY__
const app = document.querySelector('#app')
const wordmark = `<img src="${base}brand/dify.svg" alt="Dify"><span data-text="brand"></span>`
const text = key => `<span data-text="${key}"></span>`
const button = (action, key, image, cls = 'soft') => `<button class="${cls}" data-action="${action}">${image ? icon(image, 17) : ''}${text(key)}</button>`

app.innerHTML = `
  <header class="topbar">
    <a class="brand" href="./">${wordmark}</a>
    <nav data-label="nav">
      <a href="#studio">${text('studioNav')}</a>
      <a href="#roster">${text('plazaNav')}</a>
      <a class="nav-github" href="https://github.com/${repository}">${icon('github', 17)} GitHub</a>
      <label class="languages">${icon('globe', 17)}<select id="language" data-label="language">
        <option value="en" lang="en">English</option>
        <option value="zh-CN" lang="zh-CN">简体中文</option>
        <option value="ja" lang="ja">日本語</option>
      </select></label>
    </nav>
  </header>
  <main class="page">
    <section class="hero">
      <div class="intro">
        <p class="eyebrow" data-text="heroEyebrow"></p>
        <h1><span data-text="heroLine1"></span><br><em data-text="heroLine2"></em></h1>
        <p data-text="intro"></p>
        <form id="lookup">
          <label for="handle" data-text="username"></label>
          <div><input id="handle" data-placeholder="placeholder" autocapitalize="none" spellcheck="false" autocomplete="off" required><button data-text="find"></button></div>
        </form>
        <div id="lookup-result" aria-live="polite"></div>
        <a class="studio-jump" href="#studio">${text('tryStudio')}</a>
      </div>
      <div class="hero-scene" id="hero-scene">
        <span role="img" class="sr-only" data-label="crowdImage"></span>
        <div class="scene-marker"><span></span>${text('plaza')}</div>
        <div class="scene-caption"><strong id="demo-count"></strong><span id="claim-count"></span></div>
        <div class="featured-label" id="featured-label" hidden>
          <div><span data-text="plazaFocus"></span><strong id="featured-handle"></strong></div>
          <a id="featured-profile" target="_blank" rel="noopener noreferrer" data-label="profile" data-title="profile">${icon('github', 19)}</a>
          <button id="clear-feature" type="button" data-label="clearFocus" data-title="clearFocus">${icon('close', 18)}</button>
        </div>
        <p class="scene-failure" data-text="webgl" hidden></p>
      </div>
    </section>
    <section class="studio" id="studio">
      <div class="section-heading"><p class="eyebrow" data-text="studio"></p><h2 data-text="studioTitle"></h2><p data-text="studioIntro"></p></div>
      <div class="studio-grid">
        <div id="preview" class="preview">
          <div class="stage-label"><span></span>${text('preview')}</div>
          <p class="preview-failure" data-text="webgl" hidden></p>
          <div class="preview-tools">
            <button data-action="left" data-label="left" data-title="left">${icon('left', 18)}</button>
            ${text('drag')}
            <button data-action="right" data-label="right" data-title="right">${icon('right', 18)}</button>
          </div>
        </div>
        <div class="workbench">
          <div class="workbench-header"><h3 data-text="build"></h3>${button('shuffle', 'shuffle', 'shuffle')}</div>
          <div class="part-grid" id="part-grid" role="group" data-label="figureParts"></div>
          <div class="style-box"><h4 id="style-heading"></h4><div class="style-list" id="style-list" role="group" aria-labelledby="style-heading"></div></div>
          <div id="palettes" class="palettes"></div>
          <div class="studio-actions">
            ${button('join', 'join', 'plus', 'primary')}
            ${button('reset', 'reset', 'undo')}
          </div>
          <div class="export-box">
            <h4 data-text="exportTitle"></h4>
            <div class="exports">
              <a class="soft" id="share-x" target="_blank" rel="noopener noreferrer">${icon('brandX', 15)}${text('share')}</a>
              ${button('copy', 'copy', 'link')}
              ${button('png', 'png', 'download')}
              ${button('stl', 'stl', 'download')}
            </div>
            <p data-text="exportHelp"></p>
          </div>
          <p id="studio-status" aria-live="polite"></p>
        </div>
      </div>
    </section>
    <section class="roster" id="roster">
      <div><p class="eyebrow" data-text="plaza"></p><h2 data-text="roster"></h2></div>
      <div id="roster-entries"></div>
    </section>
  </main>
  <footer><a class="brand" href="./">${wordmark}</a><a href="https://github.com/${repository}">${repository}</a></footer>`

const form = document.querySelector('#lookup')
const handle = document.querySelector('#handle')
const result = document.querySelector('#lookup-result')
const partGrid = document.querySelector('#part-grid')
const styleList = document.querySelector('#style-list')
const paletteNode = document.querySelector('#palettes')
const studioStatus = document.querySelector('#studio-status')
const languageField = document.querySelector('#language')
const shareLink = document.querySelector('#share-x')
const featureLabel = document.querySelector('#featured-label')
const clearFeature = document.querySelector('#clear-feature')
const snapshot = fetch(`${base}data/contributions.json`)
  .then(response => response.ok ? response.json() : null).catch(() => null)
const shared = readShareUrl(location.hash)
let language = shared?.language || 'en'
let strings = messages[language]
let contribution
let figure = shared?.figure || { ...initial }
let activePart = 'hair'
let temporary
let featuredLogin
let publicEntries = []
let lookupState
let studioState
let generation
let preview
let updatePlaza = () => {}

function renderResult() {
  result.replaceChildren()
  document.querySelector('.studio-jump').hidden = Boolean(contribution)
  result.classList.toggle('has-contribution', Boolean(contribution))
  if (!contribution) {
    if (lookupState) {
      const [key, arg] = lookupState
      result.textContent = arg ? strings[key](arg) : strings[key]
    }
    return
  }
  const date = new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(contribution.date))
  const label = Object.assign(document.createElement('p'), { textContent: `${strings.first} · ${strings[contribution.kind]} · ${date}` })
  const link = Object.assign(document.createElement('a'), {
    href: contributionUrl(repository, contribution),
    textContent: contribution.title,
    target: '_blank',
    rel: 'noopener noreferrer'
  })
  const next = Object.assign(document.createElement('a'), { className: 'next-step', href: '#studio', textContent: strings.start })
  result.append(label, link, next)
}

function status(key) {
  studioState = key
  studioStatus.textContent = key ? strings[key] : ''
  if (key === 'joined') {
    const button = Object.assign(document.createElement('button'), { textContent: strings.seeFigure, className: 'see-figure' })
    button.addEventListener('click', () => focusFigure(temporary?.login))
    studioStatus.append(' ', button)
  }
}

function figureLink() {
  return makeShareUrl(location.href, figure, contribution?.login, language)
}

function syncShare() {
  shareLink.href = xIntent(strings.shareText(contribution?.login), figureLink())
}

async function findContribution(login) {
  generation?.abort()
  generation = new AbortController()
  const request = generation
  contribution = null
  lookupState = login ? ['looking'] : ['badLogin']
  renderResult()
  syncShare()
  form.querySelector('button').disabled = Boolean(login)
  if (!login) return
  try {
    const index = await snapshot
    const found = await lookup(login, repository, index?.repository === repository ? index : null, AbortSignal.any([request.signal, AbortSignal.timeout(20_000)]))
    if (request.signal.aborted) return
    contribution = found
    lookupState = found ? null : ['noContribution', login]
  } catch (error) {
    if (request.signal.aborted) return
    lookupState = [[ 'notfound', 'limit' ].includes(error.message) ? error.message : 'github']
  } finally {
    if (!request.signal.aborted) {
      form.querySelector('button').disabled = false
      renderResult()
      syncShare()
    }
  }
}

form.addEventListener('submit', event => {
  event.preventDefault()
  findContribution(normalizeLogin(handle.value))
})

try {
  updatePlaza = createPlaza(document.querySelector('#hero-scene'))
} catch {
  document.querySelector('.scene-failure').hidden = false
}
try {
  preview = createStudio(document.querySelector('#preview'))
} catch {
  document.querySelector('.preview-failure').hidden = false
  document.querySelector('[data-action="png"]').disabled = true
}

function paintEditor() {
  partGrid.innerHTML = parts.map(part => `<button data-part="${part}" class="part" aria-pressed="${part === activePart}">${icon(part, 21)} <span>${strings.partLabels[part]}</span></button>`).join('')
  document.querySelector('#style-heading').textContent = strings.stylesHeading(strings.partLabels[activePart])
  styleList.innerHTML = strings.styles[activePart].map((name, index) => `<button class="chip" data-style="${index}" aria-pressed="${figure[activePart] === index}">${name}</button>`).join('')
  paletteNode.innerHTML = Object.entries(palettes).map(([key, options]) => `<div class="palette"><h4 id="palette-${key}">${strings.paletteLabels[key]}</h4><div role="group" aria-labelledby="palette-${key}">${options.map((color, index) => `<button class="swatch" data-palette="${key}" data-color="${index}" style="--swatch:${color}" title="${strings.colors[key][index]}" aria-label="${strings.colors[key][index]}" aria-pressed="${figure[key] === index}"></button>`).join('')}</div></div>`).join('')
}

function setFigure(next) {
  figure = next
  preview?.setFigure(figure)
  paintEditor()
  syncShare()
}

function rosterEntries() {
  return [...(temporary ? [temporary] : []), ...publicEntries.filter(entry => entry.login.toLowerCase() !== temporary?.login.toLowerCase())]
}

function focusFigure(login, move = true) {
  const entries = rosterEntries()
  const focused = login ? entries.find(entry => entry.login.toLowerCase() === login.toLowerCase()) : null
  featuredLogin = focused?.login
  featureLabel.hidden = !focused
  if (focused) {
    document.querySelector('#featured-handle').textContent = `@${focused.login}`
    document.querySelector('#featured-profile').href = `https://github.com/${focused.login}`
  }
  refreshRoster()
  updatePlaza(entries, featuredLogin)
  if (move && focused) {
    document.querySelector('#hero-scene').scrollIntoView({ block: 'center' })
    clearFeature.focus({ preventScroll: true })
  }
}

clearFeature.addEventListener('click', () => {
  focusFigure(null, false)
  document.querySelector('.studio-jump:not([hidden]), .next-step')?.focus({ preventScroll: true })
})

function refreshRoster() {
  const section = document.querySelector('#roster-entries')
  section.replaceChildren()
  if (!publicEntries.length) {
    section.append(Object.assign(document.createElement('p'), { textContent: strings.emptyRoster }))
  }
  for (const entry of rosterEntries()) {
    const item = Object.assign(document.createElement('button'), {
      type: 'button',
      textContent: `@${entry.login}${entry === temporary ? ` · ${strings.thisVisit}` : ''}`
    })
    item.setAttribute('aria-pressed', String(entry.login === featuredLogin))
    item.addEventListener('click', () => focusFigure(entry.login))
    section.append(item)
  }
  document.querySelector('#demo-count').textContent = strings.demoCount(guestCount)
  document.querySelector('#claim-count').textContent = strings.claims(publicEntries.length)
}

function applyLanguage(next) {
  if (!languages.includes(next)) return
  language = next
  strings = messages[language]
  document.documentElement.lang = language
  document.title = `Dify · ${strings.brand}`
  languageField.value = language
  document.querySelectorAll('[data-text]').forEach(node => { node.textContent = strings[node.dataset.text] })
  document.querySelectorAll('[data-label]').forEach(node => node.setAttribute('aria-label', strings[node.dataset.label]))
  document.querySelectorAll('[data-title]').forEach(node => { node.title = strings[node.dataset.title] })
  document.querySelectorAll('[data-placeholder]').forEach(node => { node.placeholder = strings[node.dataset.placeholder] })
  paintEditor()
  renderResult()
  refreshRoster()
  status(studioState)
  syncShare()
}

function downloadSTL(model) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./print-worker.js', import.meta.url), { type: 'module' })
    const finish = () => {
      clearTimeout(timer)
      worker.terminate()
    }
    const timer = setTimeout(() => {
      finish()
      reject(new Error('STL export timed out'))
    }, 30_000)
    worker.onmessage = ({ data }) => {
      finish()
      if (data) resolve(new Blob([data], { type: 'model/stl' }))
      else reject(new Error('STL export failed'))
    }
    worker.onerror = error => {
      finish()
      reject(error)
    }
    worker.postMessage({ figure: model, base: absoluteBase })
  })
}

languageField.addEventListener('change', () => applyLanguage(languageField.value))

document.querySelector('#studio').addEventListener('click', async event => {
  const clicked = event.target.closest('button')
  if (!clicked) return
  const { part, style, palette, color, action } = clicked.dataset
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
      status('lookupToJoin')
      handle.focus()
      return
    }
    temporary = { login: contribution.login, figure: { ...figure } }
    focusFigure(contribution.login, false)
    status('joined')
  }
  if (action === 'copy') {
    const url = figureLink().toString()
    try {
      await navigator.clipboard.writeText(url)
      status('copied')
    } catch {
      window.prompt(strings.copyFailed, url)
    }
  }
  if (action === 'png' || action === 'stl') {
    const name = `dify-${contribution?.login || 'figure'}${action === 'stl' ? '-80mm' : ''}.${action}`
    clicked.disabled = true
    if (action === 'stl') status('exporting')
    try {
      const file = action === 'stl' ? await downloadSTL(figure) : await preview.png()
      saveFile(file, name)
      if (action === 'stl') status('exported')
    } catch {
      status('exportError')
    } finally {
      clicked.disabled = false
    }
  }
})

applyLanguage(language)
setFigure(figure)
if (shared?.login) {
  handle.value = shared.login
  findContribution(shared.login)
}
if (shared) requestAnimationFrame(() => document.querySelector('#studio').scrollIntoView({ behavior: 'instant' }))

fetch(`${base}data/claimed.json`).then(async response => {
  if (!response.ok) return []
  const list = await response.json()
  if (!Array.isArray(list)) return []
  const seen = new Set()
  return list.filter(entry => {
    if (!entry || typeof entry.login !== 'string' || normalizeLogin(entry.login) !== entry.login) return false
    const key = entry.login.toLowerCase()
    if (seen.has(key)) return false
    seen.add(key)
    return true
  }).map(entry => ({ login: entry.login, figure: normalizeFigure(entry.figure) }))
}).then(entries => {
  publicEntries = entries
  focusFigure(featuredLogin, false)
}).catch(() => {})

import('./meshy.js').then(module => module.loadParts(base)).then(count => {
  if (count) {
    preview?.setFigure(figure)
    updatePlaza(rosterEntries(), featuredLogin)
  }
}).catch(() => {})
