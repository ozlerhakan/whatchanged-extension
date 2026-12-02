const fs = require('fs')
const path = require('path')

const refs = (subject) => {
  const jira = [...new Set((subject.match(/SOLR[- ]\d+/gi) || []).map((id) => `SOLR-${id.match(/\d+/)[0]}`))]
  if (jira.length) return jira.map((id) => ({ id, url: `https://issues.apache.org/jira/browse/${id}` }))
  const pr = subject.match(/\(#(\d+)\)/)
  return pr ? [{ id: `#${pr[1]}`, url: `https://github.com/apache/solr/pull/${pr[1]}` }] : []
}

const files = {}
for (const row of fs.readFileSync(path.join(__dirname, 'changes.tsv'), 'utf8').trim().split('\n')) {
  const [file, kind, line, sha, subject = ''] = row.split('\t')
  const entry = (files[file] ||= { kind: 'updated', lines: [] })
  if (kind === 'page') entry.kind = 'new'
  else entry.lines.push({ kind, line: +line, sha, subject, refs: refs(subject) })
}

module.exports = files
