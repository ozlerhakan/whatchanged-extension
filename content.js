;(async () => {
  const m = location.pathname.match(/^\/guide\/solr\/([^/]+)\/(.*)$/)
  const doc = document.querySelector('article.doc')
  if (!m || !doc) return
  const segment = m[1] === "latest" ? document.querySelector(".version").textContent.trim().replace(/\./g, "_") : m[1]
  const res = await fetch(chrome.runtime.getURL(`data/${segment}.json`)).catch(() => null)
  if (!res || !res.ok) return
  const data = await res.json()
  const page = data.pages[m[2] || 'index.html']
  if (!page) return

  document.documentElement.style.setProperty('--chg-base', `"${data.base}"`)
  const note = (tag, label, refs) => {
    const el = document.createElement(tag)
    el.className = 'chg-note'
    el.append(`${label} since ${data.base}`)
    refs.forEach((i, n) => {
      const a = document.createElement('a')
      Object.assign(a, { href: data.refs[i].url, textContent: data.refs[i].id, title: data.refs[i].title, target: '_blank', rel: 'noopener' })
      el.append(n ? ', ' : ' · ', a)
    })
    return el
  }

  if (page.new) {
    const banner = note('div', 'New page', page.new)
    banner.classList.add('chg-page')
    doc.querySelector('h1').after(banner)
  }
  for (const [id, kind] of Object.entries(page.sections)) document.getElementById(id)?.parentElement.classList.add(`chg-sect-${kind}`)

  let last
  for (const { el, key } of WC.keys(doc)) {
    const block = page.blocks[key]
    if (!block) {
      last = null
      continue
    }
    const [kind, ...refs] = block
    const inline = /^(P|DT|TD|TH)$/.test(el.tagName)
    const caption = note(inline ? 'span' : 'div', kind === 'new' ? 'New' : 'Updated', refs)
    el.classList.add(`chg-${kind}`)
    if (caption.textContent !== last) inline ? el.append(' ', caption) : el.before(caption)
    last = caption.textContent
  }
})()
