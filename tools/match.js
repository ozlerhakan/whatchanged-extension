const fs = require('fs')
const path = require('path')
const { parseHTML } = require('linkedom')
const WC = require('../fingerprint')

const data = JSON.parse(fs.readFileSync(path.join(__dirname, '../data', `${process.argv[2]}.json`)))

;(async () => {
  let blocks = 0
  let found = 0
  let sections = 0
  let foundSections = 0
  for (const [page, entry] of Object.entries(data.pages)) {
    const res = await fetch(`https://solr.apache.org/guide/solr/${data.segment}/${page}`)
    const { document } = parseHTML(await res.text())
    const doc = document.querySelector('article.doc')
    const keys = new Set(doc ? WC.keys(doc).map((k) => k.key) : [])
    const want = Object.keys(entry.blocks)
    const hit = want.filter((k) => keys.has(k)).length
    const sect = Object.keys(entry.sections)
    const hitSect = sect.filter((id) => document.getElementById(id)).length
    blocks += want.length
    found += hit
    sections += sect.length
    foundSections += hitSect
    if (hit < want.length || hitSect < sect.length) console.log(`${res.status} ${page}: blocks ${hit}/${want.length}, sections ${hitSect}/${sect.length}`)
  }
  console.log(`TOTAL blocks ${found}/${blocks} (${Math.round((100 * found) / blocks)}%), sections ${foundSections}/${sections}`)
})()
