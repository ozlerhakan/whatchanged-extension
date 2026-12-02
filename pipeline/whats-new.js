const files = require('./changes')

module.exports.register = function () {
  const { OLD, NEW } = process.env
  const change = (page) => page.src.origin && files[`${page.src.origin.startPath}/${page.src.path}`]
  const title = `What's new in ${NEW}`
  let index

  this.once('contentClassified', ({ contentCatalog }) => {
    const { name, latest } = contentCatalog.getComponents()[0]
    latest.displayVersion = NEW
    delete latest.prerelease
    const pages = contentCatalog.getPages(change).sort((a, b) => change(b).lines.length - change(a).lines.length)
    const commits = (page) => [...new Map(change(page).lines.filter((l) => l.subject).map((l) => [l.sha, l])).values()]
      .map((l) => `** ${l.refs.map((r) => `${r.url}[${r.id}^]`).join(', ')}${l.refs.length ? ' -- ' : ''}pass:c[${l.subject.replace(/^(SOLR[- ]\d+[\s,:]*)+/i, '').replace(/\]/g, '\\]')}]`)
      .join('\n')
    const list = (kind, heading) => {
      const items = pages.filter((p) => change(p).kind === kind)
      return items.length ? `== ${heading}\n\n${items.map((p) => `* xref:${p.src.module}:${p.src.relative}[] ({plus}${change(p).lines.length} changed)\n${commits(p)}`).join('\n')}\n\n` : ''
    }
    index = contentCatalog.addFile({
      contents: Buffer.from(`= ${title}\n\nPages of the reference guide that were added or changed between Solr ${OLD} and Solr ${NEW}, with the tickets behind each change. Changed content is highlighted on each page.\n\nIMPORTANT: This is an unofficial site. It is derived from the official https://solr.apache.org/guide/solr/${latest.version}/[Apache Solr Reference Guide^], rebuilt from the Solr ${NEW} sources with change highlights added. It is not published or endorsed by the Apache Solr project.\n\n${list('new', `New pages since ${OLD}`)}${list('updated', `Updated pages since ${OLD}`)}`),
      path: 'modules/ROOT/pages/whats-new.adoc',
      src: { path: 'modules/ROOT/pages/whats-new.adoc', component: name, version: latest.version, module: 'ROOT', family: 'page', relative: 'whats-new.adoc' },
    })
    contentCatalog.registerSiteStartPage(`${name}::whats-new.adoc`)
  })

  this.once('navigationBuilt', ({ contentCatalog, navigationCatalog }) => {
    const { name, latest } = contentCatalog.getComponents()[0]
    const kinds = Object.fromEntries(contentCatalog.getPages(change).map((p) => [p.pub.url, change(p).kind]))
    const navigation = navigationCatalog.getNavigation(name, latest.version)
    const walk = (items) => items.forEach((item) => {
      if (kinds[item.url]) item.content += ` <span class="chg-badge chg-badge-${kinds[item.url]}" title="${kinds[item.url]} since ${OLD}">${kinds[item.url]}</span>`
      if (item.items) walk(item.items)
    })
    walk(navigation)
    navigation.unshift({ root: true, order: -1, content: title, url: index.pub.url, urlType: 'internal' })
  })
}
