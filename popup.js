;(async () => {
  const main = document.querySelector('main')
  const tabs = document.querySelector('nav')
  const el = (tag, props, ...children) => {
    const node = Object.assign(document.createElement(tag), props)
    node.append(...children)
    return node
  }
  const link = (href, text) => el('a', { href, target: '_blank', rel: 'noopener' }, text)
  const versions = (await (await fetch('data/versions.json')).json()).sort((a, b) => parseFloat(b.replace('_', '.')) - parseFloat(a.replace('_', '.')))
  const all = await Promise.all(versions.map(async (segment) => (await fetch(`data/${segment}.json`)).json()))

  const show = (data) => {
    localStorage.version = data.segment
    tabs.replaceChildren(...all.map((d) => el('button', { className: d === data ? 'active' : '', onclick: () => show(d) }, d.version)))
    main.replaceChildren(
      el('h1', {}, `What changed in Solr ${data.version}`),
      el('p', {}, `Reference guide pages added or changed since ${data.base}. Open a page to see the changes highlighted.`)
    )
    for (const [kind, heading] of [['new', 'New pages'], ['updated', 'Updated pages']]) {
      const pages = data.index.filter((p) => p.kind === kind)
      if (!pages.length) continue
      main.append(el('h2', {}, `${heading} (${pages.length})`), el('ul', {}, ...pages.map((p) =>
        el('li', { className: `page ${kind === 'new' ? 'new' : ''}` },
          link(`https://solr.apache.org/guide/solr/${data.segment}/${p.page}`, p.title),
          el('span', { className: 'lines' }, ` +${p.lines}`),
          el('ul', {}, ...p.commits.map((c) => el('li', { className: 'commit' },
            ...c.refs.flatMap((r, i) => [i ? ', ' : '', link(r.url, r.id)]), c.refs.length ? ' — ' : '', c.subject)))))))
    }
  }
  show(all.find((d) => d.segment === localStorage.version) || all[0])
})()
