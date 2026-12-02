import { createPlaza, guestCount } from './plaza.js'
import { counts, initial, normalizeFigure, palettes, parts, randomFigure } from './figurine.js'
import { createStudio } from './studio.js'
import { icon } from './icons.js'
import { contributionIndex, contributionUrl, contributorNumber, lookup, normalizeLogin } from './github.js'
import { messages } from './locale.js'
import { pickerGroups } from './options.js'
import { languages, makeShareUrl, readShareUrl, saveFile, xIntent } from './share.js'
import './style.css'

const base = import.meta.env.BASE_URL
const absoluteBase = new URL(base, location.href).href
const repository = __SOURCE_REPOSITORY__
const app = document.querySelector('#app')
const logoSource = `${base}brand/dify.svg`
const previewsSource = new URL('models/part-previews.webp', absoluteBase)
const previewColumns = Math.max(...Object.values(counts))
const groups = Object.keys(pickerGroups)
const wordmark = `<img src="${logoSource}" alt="Dify"><span data-text="brand"></span>`
const text = key => `<span data-text="${key}"></span>`
const button = (action, key, image, cls = 'soft') => `<button class="${cls}" data-action="${action}">${image ? icon(image, 17) : ''}${text(key)}</button>`

app.innerHTML = `
  <a class="skip-link" href="#main">${text('skip')}</a>
  <header class="topbar">
    <div class="topbar-inner">
      <a class="brand" href="./">${wordmark}</a>
      <nav data-label="nav">
        <a href="#studio">${text('studioNav')}</a>
        <a href="#roster">${text('plazaNav')}</a>
      </nav>
      <label class="languages">${icon('globe', 17)}<select id="language" data-label="language">
        <option value="en" lang="en">English</option>
        <option value="zh-CN" lang="zh-CN">简体中文</option>
        <option value="ja" lang="ja">日本語</option>
      </select><i aria-hidden="true"></i></label>
    </div>
  </header>
  <main class="page" id="main" tabindex="-1">
    <section class="hero">
      <div class="intro">
        <h1><span data-text="heroLine1"></span> <em data-text="heroLine2"></em></h1>
        <p class="hero-intro" data-text="intro"></p>
        <form id="lookup" novalidate>
          <div class="lookup-labels">
            <label for="handle" data-text="username"></label>
            <a href="https://github.com/${repository}">${icon('github', 16)}<span>${repository}</span></a>
          </div>
          <div class="lookup-controls">
            <div class="handle-field">
              <span aria-hidden="true">@</span>
              <input id="handle" data-placeholder="placeholder" aria-describedby="lookup-help" autocapitalize="none" spellcheck="false" autocomplete="off" enterkeyhint="search" required>
            </div>
            <button class="primary" type="submit" id="lookup-submit" data-text="find"></button>
          </div>
          <p class="lookup-help" id="lookup-help" data-text="lookupHelp"></p>
        </form>
        <div id="lookup-result" aria-live="polite" aria-atomic="true"></div>
        <a class="studio-jump" href="#studio">${text('tryStudio')}</a>
      </div>
      <div class="hero-scene" id="hero-scene">
        <span role="img" class="sr-only" data-label="crowdImage"></span>
        <div class="scene-marker">${text('plaza')}</div>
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
      <div class="section-heading"><h2 data-text="studioTitle"></h2><p data-text="studioIntro"></p></div>
      <div class="studio-grid">
        <div id="preview" class="preview">
          <div class="stage-label">${text('preview')}</div>
          <p class="preview-failure" data-text="webgl" hidden></p>
          <div class="preview-tools">
            <button data-action="left" data-label="left" data-title="left">${icon('left', 18)}</button>
            <span class="drag-hint" data-text="drag"></span><span class="touch-hint" data-text="swipe"></span>
            <button data-action="right" data-label="right" data-title="right">${icon('right', 18)}</button>
          </div>
        </div>
        <div class="workbench">
          <div class="workbench-header"><h3 data-text="build"></h3>${button('shuffle', 'shuffle', 'shuffle')}</div>
          <div class="picker-tabs" id="picker-tabs" role="tablist" data-label="pickerSections"></div>
          <div class="picker-panel" id="picker-panel" role="tabpanel" tabindex="0">
            <div class="part-grid" id="part-grid" role="group" data-label="figureParts"></div>
            <div class="style-box" id="style-box">
              <h4 class="sr-only" id="style-heading"></h4>
              <div class="style-list" id="style-list" role="group" aria-labelledby="style-heading"
                style="--part-previews:url('${previewsSource}');--preview-grid:${previewColumns * 100}% ${parts.length * 100}%"></div>
            </div>
            <div id="palettes" class="palettes"></div>
          </div>
        </div>
      </div>
      <div class="studio-tools">
        <div class="studio-actions">
          <div class="studio-buttons">
            <button class="primary" data-action="join" aria-describedby="join-note">${icon('plus', 17)}<span></span></button>
            ${button('reset', 'reset', 'undo')}
          </div>
          <div class="join-feedback">
            <p id="join-note" aria-live="polite"></p>
            <button class="text-button" data-action="locate" data-text="seeFigure" hidden></button>
          </div>
        </div>
        <div class="export-box">
          <div>
            <h4 data-text="shareTitle"></h4>
            <div class="exports">
              <a class="soft" id="share-x" target="_blank" rel="noopener noreferrer">${icon('brandX', 16)}${text('share')}</a>
              ${button('copy', 'copy', 'link')}
            </div>
          </div>
          <div>
            <h4 data-text="downloadTitle"></h4>
            <div class="exports">
              ${button('png', 'png', 'download')}
              ${button('stl', 'stl', 'download')}
            </div>
            <p class="export-help" data-text="exportHelp"></p>
          </div>
          <p id="studio-status" aria-live="polite"></p>
        </div>
      </div>
    </section>
    <section class="roster" id="roster">
      <div class="section-heading"><h2 data-text="roster"></h2><p id="roster-intro" data-text="rosterIntro" hidden></p></div>
      <div id="roster-entries"></div>
    </section>
  </main>
  <footer><a class="brand" href="./">${wordmark}</a><a href="https://github.com/${repository}">${repository}</a></footer>`

const form = document.querySelector('#lookup')
const handle = document.querySelector('#handle')
const lookupSubmit = document.querySelector('#lookup-submit')
const result = document.querySelector('#lookup-result')
const pickerTabs = document.querySelector('#picker-tabs')
const pickerPanel = document.querySelector('#picker-panel')
const partGrid = document.querySelector('#part-grid')
const styleBox = document.querySelector('#style-box')
const styleList = document.querySelector('#style-list')
const paletteNode = document.querySelector('#palettes')
const studioStatus = document.querySelector('#studio-status')
const joinLabel = document.querySelector('[data-action="join"] span')
const joinNote = document.querySelector('#join-note')
const locateButton = document.querySelector('[data-action="locate"]')
const rosterNode = document.querySelector('#roster-entries')
const languageField = document.querySelector('#language')
const shareLink = document.querySelector('#share-x')
const featureLabel = document.querySelector('#featured-label')
const clearFeature = document.querySelector('#clear-feature')
const shared = readShareUrl(location.hash)
let language = shared?.language || 'en'
let strings = messages[language]
let contribution
let figure = shared?.figure || { ...initial }
let activeGroup = 'head'
const activeParts = Object.fromEntries(groups.map(group => [group, pickerGroups[group].parts[0]]))
let temporary
let featuredLogin
let spotlightReturn
let publicEntries = []
let rosterStatus = 'rosterLoading'
let lookupState
let studioState
let generation
let snapshot
let preview
let updatePlaza = () => {}

function renderResult() {
  result.replaceChildren()
  document.querySelector('.studio-jump').hidden = Boolean(contribution)
  result.classList.toggle('has-contribution', Boolean(contribution))
  const busy = lookupState?.[0] === 'looking'
  form.setAttribute('aria-busy', String(busy))
  lookupSubmit.disabled = busy
  lookupSubmit.textContent = busy ? strings.searching : strings.find
  const invalid = lookupState?.[0] === 'badLogin'
  handle.setAttribute('aria-invalid', String(invalid))
  result.classList.toggle('has-error', invalid)
  if (!contribution) {
    if (lookupState) {
      const [key, arg] = lookupState
      result.textContent = arg ? strings[key](arg) : strings[key]
    }
    return
  }
  const date = new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(contribution.date))
  const ref = contribution.kind === 'commit' ? contribution.ref.slice(0, 7) : `#${contribution.ref}`
  const identity = Object.assign(document.createElement('p'), {
    className: 'result-identity',
    textContent: `${strings.first} · @${contribution.login}`
  })
  const meta = Object.assign(document.createElement('p'), { className: 'result-meta' })
  const time = Object.assign(document.createElement('time'), { dateTime: contribution.date, textContent: date })
  meta.append(`${strings[contribution.kind]} ${ref} · `, time)
  const link = Object.assign(document.createElement('a'), {
    className: 'result-link',
    href: contributionUrl(repository, contribution),
    textContent: contribution.title,
    target: '_blank',
    rel: 'noopener noreferrer'
  })
  const next = Object.assign(document.createElement('a'), { className: 'soft next-step', href: '#studio', textContent: strings.start })
  result.append(identity, meta, link, next)
}

function renderJoin() {
  const added = contribution && temporary?.login === contribution.login
  joinLabel.textContent = strings[added ? 'updateFigure' : contribution ? 'join' : 'lookupButton']
  joinNote.textContent = strings[added ? 'joined' : contribution ? 'visitNote' : 'joinHint']
  locateButton.hidden = !added
}

function status(key) {
  studioState = key
  studioStatus.textContent = key ? strings[key] : ''
}

function figureLink() {
  return makeShareUrl(location.href, figure, contribution?.login, language)
}

function syncShare() {
  shareLink.href = xIntent(strings.shareText(contribution?.login), figureLink())
}

function loadSnapshot() {
  snapshot ??= fetch(`${base}data/contributions.json`, { signal: AbortSignal.timeout(15_000) })
    .then(response => response.ok ? response.json() : null)
    .then(data => contributionIndex(data, repository))
    .catch(() => null)
    .then(index => {
      if (!index?.complete) snapshot = undefined
      return index
    })
  return snapshot
}

async function findContribution(login) {
  generation?.abort()
  generation = new AbortController()
  const request = generation
  contribution = null
  lookupState = login ? ['looking'] : ['badLogin']
  renderResult()
  renderJoin()
  syncShare()
  if (!login) return
  try {
    const index = await loadSnapshot()
    if (request.signal.aborted) return
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(20_000)])
    const found = await lookup(login, repository, { index, signal, allowLive: import.meta.env.DEV })
    if (request.signal.aborted) return
    contribution = found && { ...found, number: contributorNumber(index, found.login) }
    lookupState = found ? null : [index?.complete ? 'notIndexed' : 'noContribution', login]
  } catch (error) {
    if (request.signal.aborted) return
    lookupState = [['notfound', 'limit', 'indexUnavailable'].includes(error.message) ? error.message : 'github']
  } finally {
    if (!request.signal.aborted) {
      renderResult()
      renderJoin()
      syncShare()
    }
  }
}

form.addEventListener('submit', event => {
  event.preventDefault()
  findContribution(normalizeLogin(handle.value))
})
handle.addEventListener('input', () => {
  if (lookupState?.[0] === 'badLogin') {
    lookupState = undefined
    renderResult()
  }
})

try {
  updatePlaza = createPlaza(document.querySelector('#hero-scene'))
} catch {
  document.querySelector('.scene-failure').hidden = false
}
try {
  preview = createStudio(document.querySelector('#preview'), logoSource)
} catch {
  document.querySelector('.preview-failure').hidden = false
  document.querySelector('[data-action="png"]').disabled = true
}

function paintEditor() {
  pickerTabs.innerHTML = groups.map(key => {
    const selected = key === activeGroup
    return `<button class="picker-tab" id="picker-${key}" data-group="${key}" role="tab"
      aria-selected="${selected}" aria-controls="picker-panel" tabindex="${selected ? 0 : -1}">
      ${icon(pickerGroups[key].icon, 18)}<span>${strings.pickerGroups[key]}</span>
    </button>`
  }).join('')
  pickerPanel.setAttribute('aria-labelledby', `picker-${activeGroup}`)

  const group = pickerGroups[activeGroup]
  const part = activeParts[activeGroup]
  partGrid.dataset.category = activeGroup
  partGrid.hidden = group.parts.length === 1
  partGrid.innerHTML = group.parts.map(key => `
    <button data-part="${key}" class="part" aria-pressed="${key === part}">
      ${icon(key, 18)}<span>${strings.partLabels[key] || strings.paletteLabels[key]}</span>
    </button>`).join('')

  styleBox.hidden = part === 'skin'
  if (!styleBox.hidden) {
    styleList.dataset.count = counts[part]
    document.querySelector('#style-heading').textContent = strings.stylesHeading(strings.partLabels[part])
    const row = parts.indexOf(part) * 100 / (parts.length - 1)
    styleList.innerHTML = strings.styles[part].map((name, index) => `
      <button class="style-option" data-style="${index}" aria-pressed="${figure[part] === index}">
        <span class="style-art" aria-hidden="true">
          <span class="style-thumb" style="--preview-x:${index * 100 / (previewColumns - 1)}%;--preview-y:${row}%"></span>
          <span class="style-check">${icon('check', 12)}</span>
        </span>
        <span class="style-name">${name}</span>
      </button>`).join('')
  }

  const palette = group.palette || { hair: 'dye', skin: 'skin' }[part]
  paletteNode.hidden = !palette
  if (palette) {
    paletteNode.innerHTML = `
      <div class="palette-heading">
        <h4 id="palette-label">${strings.paletteLabels[palette]}</h4>
        <span>${strings.colors[palette][figure[palette]]}</span>
      </div>
      <div class="swatches" role="group" aria-labelledby="palette-label">
        ${palettes[palette].map((color, index) => `<button class="swatch" data-palette="${palette}" data-color="${index}"
          style="--swatch:${color}" title="${strings.colors[palette][index]}" aria-label="${strings.colors[palette][index]}"
          aria-pressed="${figure[palette] === index}"></button>`).join('')}
      </div>`
  }
}

function selectGroup(group) {
  activeGroup = group
  paintEditor()
  pickerTabs.querySelector(`[data-group="${group}"]`).focus({ preventScroll: true })
}

pickerTabs.addEventListener('keydown', event => {
  const index = groups.indexOf(event.target.dataset.group)
  if (index === -1) return
  const target = {
    ArrowLeft: (index + groups.length - 1) % groups.length,
    ArrowRight: (index + 1) % groups.length,
    Home: 0,
    End: groups.length - 1
  }[event.key]
  if (target === undefined) return
  event.preventDefault()
  selectGroup(groups[target])
})

function setFigure(next) {
  figure = next
  preview?.setFigure(figure)
  paintEditor()
  syncShare()
}

function rosterEntries() {
  return [...(temporary ? [temporary] : []), ...publicEntries.filter(entry => entry.login.toLowerCase() !== temporary?.login.toLowerCase())]
}

function focusFigure(login, returnFocus) {
  const entries = rosterEntries()
  const focused = login ? entries.find(entry => entry.login.toLowerCase() === login.toLowerCase()) : null
  if (featuredLogin !== focused?.login) spotlightReturn = undefined
  featuredLogin = focused?.login
  featureLabel.hidden = !focused
  if (focused) {
    document.querySelector('#featured-handle').textContent = `@${focused.login}`
    document.querySelector('#featured-profile').href = `https://github.com/${focused.login}`
  }
  refreshRoster()
  updatePlaza(entries, featuredLogin)
  if (returnFocus && focused) {
    spotlightReturn = returnFocus
    document.querySelector('#hero-scene').scrollIntoView({ block: 'center' })
    clearFeature.focus({ preventScroll: true })
  }
}

clearFeature.addEventListener('click', () => {
  const restoreFocus = spotlightReturn
  focusFigure(null)
  const returnTarget = restoreFocus?.() || document.querySelector('.studio-jump:not([hidden]), .next-step')
  returnTarget?.focus()
})

function refreshRoster() {
  const entries = rosterEntries()
  rosterNode.replaceChildren()
  document.querySelector('#roster-intro').hidden = !entries.length
  const notice = rosterStatus || (!publicEntries.length ? 'emptyRoster' : '')
  if (notice) {
    const panel = Object.assign(document.createElement('div'), { className: 'roster-notice' })
    panel.append(Object.assign(document.createElement('p'), { textContent: strings[notice] }))
    if (notice === 'emptyRoster' && !temporary) {
      panel.append(Object.assign(document.createElement('a'), { className: 'text-link', href: '#studio', textContent: strings.studioNav }))
    }
    rosterNode.append(panel)
  }
  for (const entry of entries) {
    const item = Object.assign(document.createElement('button'), { type: 'button', className: 'roster-figure' })
    item.dataset.login = entry.login
    item.setAttribute('aria-pressed', String(entry.login === featuredLogin))
    item.append(
      Object.assign(document.createElement('strong'), { textContent: `@${entry.login}` }),
      Object.assign(document.createElement('span'), { textContent: strings[entry === temporary ? 'thisVisit' : 'published'] })
    )
    item.addEventListener('click', () => focusFigure(entry.login, () => rosterNode.querySelector(`[data-login="${CSS.escape(entry.login)}"]`)))
    rosterNode.append(item)
  }
  document.querySelector('#demo-count').textContent = strings.demoCount(guestCount)
  document.querySelector('#claim-count').textContent = rosterStatus ? '' : strings.claims(publicEntries.length)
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
  renderJoin()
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
  const { group, part, style, palette, color, action } = clicked.dataset
  if (group) {
    selectGroup(group)
    return
  }
  if (part) {
    activeParts[activeGroup] = part
    paintEditor()
    partGrid.querySelector(`[data-part="${part}"]`).focus({ preventScroll: true })
  }
  if (style !== undefined) {
    setFigure({ ...figure, [activeParts[activeGroup]]: Number(style) })
    styleList.querySelector(`[data-style="${style}"]`).focus({ preventScroll: true })
  }
  if (palette) {
    setFigure({ ...figure, [palette]: Number(color) })
    paletteNode.querySelector(`[data-palette="${palette}"][data-color="${color}"]`).focus({ preventScroll: true })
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
      if (lookupState?.[0] !== 'looking') {
        lookupState = ['lookupToJoin']
        renderResult()
      }
      handle.focus()
      return
    }
    temporary = { login: contribution.login, figure: { ...figure } }
    focusFigure(contribution.login)
    renderJoin()
  }
  if (action === 'locate') focusFigure(temporary?.login, () => locateButton)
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
    status(action === 'stl' ? 'exporting' : 'savingPng')
    try {
      const number = contribution?.number
      const badge = action === 'png' && number ? {
        label: strings.contributorLabel,
        number: new Intl.NumberFormat(language).format(number)
      } : undefined
      const pngStatus = number ? 'savedPng' : contribution ? 'savedPngIndex' : 'savedPngLookup'
      const file = action === 'stl' ? await downloadSTL(figure) : await preview.png(badge)
      saveFile(file, name)
      status(action === 'stl' ? 'exported' : pngStatus)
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

async function loadRoster() {
  try {
    const response = await fetch(new URL('api/claims', absoluteBase))
    if (!response.ok) throw new Error('Public roster unavailable')
    const entries = await response.json()
    publicEntries = entries.map(({ login, figure }) => ({ login, figure: normalizeFigure(figure) }))
    rosterStatus = ''
    focusFigure(featuredLogin)
  } catch {
    rosterStatus = 'rosterUnavailable'
    refreshRoster()
  }
}

loadRoster()

import('./meshy.js').then(module => module.loadParts(base)).then(count => {
  if (count) {
    preview?.setFigure(figure)
    updatePlaza(rosterEntries(), featuredLogin)
  }
}).catch(() => {})
