const fs = require('fs')
const path = require('path')
const { parseHTML } = require('linkedom')
const WC = require('../fingerprint')
const files = require('../pipeline/changes')

const { OLD, NEW } = process.env
const root = path.join(__dirname, '../pipeline/build/export/solr')
const segment = fs.readdirSync(root)[0]
const refs = []
const refIndex = {}
const ref = (a) => {
  const id = a.textContent
  if (!(id in refIndex)) refIndex[id] = refs.push({ id, url: a.getAttribute('href'), title: a.getAttribute('title') }) - 1
  return refIndex[id]
}
const links = (note) => (note ? [...note.querySelectorAll('a')].map(ref) : [])

const pages = {}
const titles = {}
let marked = 0
let exported = 0
for (const file of fs.readdirSync(path.join(root, segment), { recursive: true }).filter((f) => f.endsWith('.html'))) {
  const { document } = parseHTML(fs.readFileSync(path.join(root, segment, file), 'utf8'))
  const doc = document.querySelector('article.doc')
  if (!doc) continue
  titles[file] = doc.querySelector('h1').textContent.trim()
  const page = { sections: {}, blocks: {} }
  const banner = doc.querySelector('.chg-page')
  if (banner) page.new = links(banner)
  for (const i of doc.querySelectorAll('i[class^="chg-m-"]')) {
    let target = i.parentElement
    if (target.tagName === 'P' && /^T[DH]$/.test(target.parentElement.tagName)) target = target.parentElement
    target.setAttribute('data-k', i.className.slice(6))
    target.setAttribute('data-r', links(target.querySelector('.chg-note')).join(','))
  }
  for (const el of doc.querySelectorAll('.chg-new, .chg-upd')) {
    const note = el.previousElementSibling
    el.setAttribute('data-k', el.classList.contains('chg-new') ? 'new' : 'upd')
    el.setAttribute('data-r', links(note && note.classList.contains('chg-note') && !note.classList.contains('chg-page') && note).join(','))
  }
  for (const sect of doc.querySelectorAll('[class*="chg-sect-"]')) page.sections[sect.firstElementChild.id] = sect.className.match(/chg-sect-(\w+)/)[1]
  doc.querySelectorAll('.chg-note, i[class^="chg-m-"]').forEach((n) => n.remove())
  marked += doc.querySelectorAll('[data-k]').length
  for (const { el, key } of WC.keys(doc)) {
    if (el.hasAttribute('data-k')) page.blocks[key] = [el.getAttribute('data-k'), ...el.getAttribute('data-r').split(',').filter(Boolean).map(Number)]
  }
  exported += Object.keys(page.blocks).length
  if (banner || Object.keys(page.sections).length || Object.keys(page.blocks).length) pages[file] = page
}

const index = Object.entries(files).flatMap(([file, change]) => {
  const m = file.match(/modules\/([^/]+)\/pages\/(.+)\.adoc$/)
  if (!m) return []
  const page = `${m[1] === 'ROOT' ? '' : `${m[1]}/`}${m[2]}.html`
  const commits = [...new Map(change.lines.filter((l) => l.subject).map((l) => [l.sha, l])).values()]
    .map((l) => ({ refs: l.refs, subject: l.subject.replace(/^(SOLR[- ]\d+[\s,:]*)+/i, '') }))
  return [{ page, title: titles[page], kind: change.kind, lines: change.lines.length, commits }]
}).sort((a, b) => b.lines - a.lines)

const data = path.join(__dirname, '../data')
fs.writeFileSync(path.join(data, `${segment}.json`), JSON.stringify({ version: NEW, base: OLD, segment, refs, index, pages }))
const versionsFile = path.join(data, 'versions.json')
const versions = fs.existsSync(versionsFile) ? JSON.parse(fs.readFileSync(versionsFile)) : []
fs.writeFileSync(versionsFile, JSON.stringify([...new Set([...versions, segment])].sort()))
console.log(`${segment}: ${Object.keys(pages).length} pages, ${exported}/${marked} marked elements exported, ${refs.length} tickets`)
