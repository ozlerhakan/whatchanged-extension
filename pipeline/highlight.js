const files = require('./changes')

const META = /^(\s*|\[.*\]|\.\S.*|\/\/.*|\+)$/
const SKIP = ['document', 'ulist', 'olist', 'dlist', 'colist']
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;').replace(/\]/g, '&#93;')
const note = (label, lines) => {
  const links = new Map(lines.flatMap((c) => c.refs.map((r) => [r.id, `<a href="${r.url}" target="_blank" rel="noopener" title="${esc(c.subject)}">${r.id}</a>`])))
  return `${label} since ${process.env.OLD}${links.size ? ` · ${[...links.values()].join(', ')}` : ''}`
}

module.exports.register = (registry) => {
  registry.treeProcessor(function () {
    this.process((doc) => {
      const startPath = doc.getAttribute('page-origin-start-path')
      const pageFile = `modules/${doc.getAttribute('page-module')}/pages/${doc.getAttribute('page-relative-src-path')}`
      const csvLine = new Map()
      for (const table of doc.findBy({ context: 'table' })) {
        if (!/sv$/.test(table.getAttribute('format') || '')) continue
        for (const row of [...table.getHeadRows(), ...table.getBodyRows(), ...table.getFootRows()]) {
          const line = Math.max(...row.map((c) => c.getLineNumber()))
          row.forEach((c) => csvLine.set(c, line))
        }
      }
      const lineOf = (b) => csvLine.get(b) ?? b.getLineNumber()
      const byFile = {}
      for (const block of doc.findBy()) {
        const loc = block.getSourceLocation()
        if (loc && !SKIP.includes(block.getContext())) (byFile[loc.getFile()] ||= []).push(block)
      }
      for (const [file, blocks] of Object.entries(byFile)) {
        const change = files[`${startPath}/${file}`]
        if (!change) continue
        const changed = change.lines
        if (file === pageFile && change.kind === 'new') {
          doc.getBlocks().unshift(this.createBlock(doc, 'pass', `<div class="chg-note chg-page">${note('New page', changed)}</div>`))
          continue
        }
        const lines = file === pageFile ? doc.getSourceLines() : []
        blocks.sort((a, b) => lineOf(a) - lineOf(b))
        let last
        blocks.forEach((block, i) => {
          const start = lineOf(block)
          const next = blocks.slice(i + 1).find((b) => lineOf(b) > start)
          let end = next ? lineOf(next) - 1 : Infinity
          while (end > start && end <= lines.length && META.test(lines[end - 1])) end--
          const hit = changed.filter((c) => c.line >= start && c.line <= end)
          if (!hit.length) return
          const kind = hit.some((c) => c.kind === 'new' && c.line === start) ? 'new' : 'upd'
          const context = block.getContext()
          if (context === 'section') block.addRole(`chg-sect-${kind}`)
          else {
            const text = note(kind === 'new' ? 'New' : 'Updated', hit)
            const repeat = !process.env.WN_EXPORT && last && last.i === i - 1 && last.text === text
            last = { i, text }
            if (context === 'table_cell' && block.style === 'asciidoc') {
              block.getInnerDocument().getBlocks().forEach((b) => b.addRole(`chg-${kind}`))
            } else if (context === 'list_item' || context === 'table_cell') {
              if (typeof block.text === 'string' && block.style !== 'literal') block.text = `pass:[<i class="chg-m-${kind}"></i>]${block.text}${repeat ? '' : ` pass:[<span class="chg-note">${text}</span>]`}`
            } else {
              block.addRole(`chg-${kind}`)
              const siblings = block.getParent().getBlocks()
              if (!repeat) siblings.splice(siblings.indexOf(block), 0, this.createBlock(block.getParent(), 'pass', `<div class="chg-note">${text}</div>`))
            }
          }
          for (let p = block.getParent(); p && p !== doc; p = p.getParent()) {
            if (p.getContext() === 'section' && !/chg-sect/.test(p.getRole() || '')) p.addRole('chg-sect-upd')
          }
        })
      }
    })
  })
}
