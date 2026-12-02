const WC = {
  SELECTOR: '.paragraph, .listingblock, .literalblock, .admonitionblock, .imageblock, .exampleblock, .sidebarblock, .quoteblock, table.tableblock, li > p, dd > p, dt, td, th',
  hash(text) {
    let h = 2166136261
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
    return (h >>> 0).toString(36)
  },
  text(el) {
    let node = el
    if (el.querySelector('.source-toolbox')) {
      node = el.cloneNode(true)
      node.querySelectorAll('.source-toolbox').forEach((n) => n.remove())
    }
    return node.textContent.replace(/\s+/g, ' ').trim()
  },
  keys(root) {
    const seen = {}
    return [...root.querySelectorAll(WC.SELECTOR)].map((el) => {
      const sect = el.closest('.sect1, .sect2, .sect3, .sect4, .sect5')
      const base = `${(sect && sect.firstElementChild.id) || ''}|${WC.hash(WC.text(el))}`
      seen[base] = (seen[base] || 0) + 1
      return { el, key: `${base}|${seen[base]}` }
    })
  },
}

if (typeof module !== 'undefined') module.exports = WC
