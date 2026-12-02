import { versionLabel } from './graduation-data.js'
import { houseMessages } from './graduation-house-messages.js'
import { isGraduationTag } from './graduation-releases.js'
import { repositoryPattern } from './github.js'
import { icon } from './icons.js'
import './graduation-house.css'

function recordRow(record, strings, mergedTime) {
  const row = document.createElement('li')
  const link = document.createElement('a')
  link.className = 'result-link'
  link.href = record.url
  link.target = '_blank'
  link.rel = 'noopener noreferrer'
  link.dataset.number = String(record.number)
  const number = document.createElement('span')
  number.className = 'result-identity'
  number.textContent = '#' + record.number
  link.append(number, ' ', record.title)
  const meta = document.createElement('div')
  meta.className = 'share-help'
  const time = document.createElement('time')
  time.dateTime = record.mergedAt
  time.textContent = mergedTime.format(new Date(record.mergedAt)) + ' UTC'
  meta.append(record.author ? '@' + record.author + ' · ' : '', strings.mergedAt, time)
  row.append(link, meta)
  return row
}

export function createGraduationHouse(trigger, language = 'zh-CN') {
  const strings = houseMessages[language]
  const mergedTime = new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' })
  const dialog = document.createElement('dialog')
  dialog.id = 'graduation-house'
  dialog.className = 'share-dialog graduation-house'
  dialog.setAttribute('aria-labelledby', 'house-title')
  dialog.innerHTML = `
    <div class="share-dialog-heading">
      <div><h2 id="house-title">${strings.title}</h2><p class="lookup-help" id="house-release"></p></div>
      <form method="dialog"><button type="submit" class="soft share-close" aria-label="${strings.close}" autofocus>${icon('close')}</button></form>
    </div>
    <label class="handle-field" hidden>
      <span aria-hidden="true">#</span>
      <input type="search" aria-label="${strings.search}" placeholder="${strings.placeholder}" autocomplete="off">
    </label>
    <p class="lookup-help" role="status" aria-live="polite"></p>
    <button type="button" class="text-button" hidden>${strings.retry}</button>
    <p class="lookup-help"><a class="text-link" id="house-notes" target="_blank" rel="noopener noreferrer" hidden>${strings.notes}</a></p>
    <ol class="house-records" aria-label="${strings.list}"></ol>
    <p class="lookup-help house-source">${strings.source}</p>`
  document.body.append(dialog)
  const caption = dialog.querySelector('#house-release')
  const field = dialog.querySelector('label')
  const search = field.querySelector('input')
  const status = dialog.querySelector('[role="status"]')
  const retry = dialog.querySelector('.text-button')
  const notes = dialog.querySelector('#house-notes')
  const list = dialog.querySelector('ol')
  let release
  let job
  let timer
  let records = []
  let message = ''

  function render() {
    const query = search.value.trim().toLowerCase()
    const matches = records.filter(record =>
      (`#${record.number} ${record.title} @${record.author || ''}`).toLowerCase().includes(query))
    const focused = list.contains(document.activeElement) ? document.activeElement.dataset.number : null
    list.replaceChildren(...matches.map(record => recordRow(record, strings, mergedTime)))
    if (focused) list.querySelector(`a[data-number="${focused}"]`)?.focus({ preventScroll: true })
    field.hidden = !records.length
    const count = query ? strings.matches(matches.length, records.length) : strings.total(records.length)
    status.textContent = records.length ? [count, message].filter(Boolean).join(' · ') : message || strings.empty
  }

  function stop() {
    clearTimeout(timer)
    job?.abort()
    job = null
  }

  async function load() {
    stop()
    if (!release || !dialog.open) return
    const request = new AbortController()
    job = request
    retry.hidden = true
    if (!records.length) status.textContent = strings.loading
    try {
      const response = await fetch('/api/graduation/releases/' + encodeURIComponent(release.tag) + '/merges', {
        cache: 'no-store', signal: AbortSignal.any([request.signal, AbortSignal.timeout(75000)])
      })
      if (request.signal.aborted) return
      const wait = Number(response.headers.get('Retry-After'))
      let pending = response.status === 503 && Number.isFinite(wait) && wait > 0
      if (!pending) {
        if (!response.ok) throw new Error('Missing merge records')
        const data = await response.json()
        if (request.signal.aborted) return
        if (!['pending', 'ready'].includes(data?.status) || !Array.isArray(data.records) ||
            data.records.some(item => !Number.isSafeInteger(item?.number) || item.number <= 0 ||
              item.url !== `https://github.com/${release.repository}/pull/${item.number}` ||
              typeof item.title !== 'string' || !Number.isFinite(Date.parse(item.mergedAt)))) {
          throw new Error('Invalid merge records')
        }
        pending = data.status === 'pending'
        const verified = new Map((pending ? records : []).map(record => [record.number, record]))
        for (const record of data.records) verified.set(record.number, record)
        records = [...verified.values()].sort((a, b) => Date.parse(b.mergedAt) - Date.parse(a.mergedAt) || b.number - a.number)
      }
      message = pending ? (records.length ? strings.preparingMore : strings.preparing) : ''
      render()
      if (pending) {
        const delay = Number.isFinite(wait) && wait > 0 ? wait : 3
        timer = setTimeout(load, Math.max(1, Math.min(3600, delay)) * 1000)
      }
    } catch {
      if (request.signal.aborted) return
      message = records.length ? strings.refreshFailed : strings.unavailable
      retry.hidden = false
      render()
    }
  }

  function open() {
    if (!release || dialog.open) return
    caption.textContent = strings.release(versionLabel(release.tag))
    dialog.showModal()
    load()
  }

  function close() {
    stop()
    if (dialog.open) dialog.close()
  }

  function setRelease(next) {
    if (release?.tag === next?.tag && release?.repository === next?.repository &&
        release?.baseSha === next?.baseSha && release?.headSha === next?.headSha) return
    close()
    release = next
    trigger.disabled = !next
    notes.hidden = !(isGraduationTag(next?.tag) && repositoryPattern.test(next?.repository))
    if (notes.hidden) notes.removeAttribute('href')
    else notes.href = `https://github.com/${next.repository}/releases/tag/${encodeURIComponent(next.tag)}`
    records = []
    message = ''
    search.value = ''
    render()
  }

  trigger.disabled = true
  trigger.setAttribute('aria-haspopup', 'dialog')
  trigger.setAttribute('aria-controls', dialog.id)
  trigger.addEventListener('click', open)
  search.addEventListener('input', render)
  retry.addEventListener('click', load)
  dialog.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault()
      close()
    }
    if (event.key !== 'Tab') return
    const controls = [...dialog.querySelectorAll('button:enabled, input:enabled, a[href]')]
      .filter(control => control.getClientRects().length)
    const first = controls[0]
    const last = controls.at(-1)
    if (event.shiftKey ? document.activeElement === first : document.activeElement === last) {
      event.preventDefault()
      const next = event.shiftKey ? last : first
      next.focus()
    }
  })
  dialog.addEventListener('close', () => {
    if (dialog.open) return
    stop()
    if (!trigger.disabled) trigger.focus({ preventScroll: true })
  })
  return { open, setRelease, close }
}
