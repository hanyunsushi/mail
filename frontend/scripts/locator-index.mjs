import { parse } from 'vue/compiler-sfc'
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs'

const output = '.frontend-index'
const ids = {}, classes = {}, regions = {}, gaps = [], components = []
const routes = Array.from(readFileSync('src/router/index.js', 'utf8').matchAll(/path: '([^']+)',\s*alias: '([^']+)',\s*component: (.*)/g),
  ([, path, alias, component]) => ({ path, alias, component }))
for (const name of readdirSync('src', { recursive: true }).filter(n => n.endsWith('.vue')).sort()) {
  const file = 'src/' + name
  const source = readFileSync(file, 'utf8')
  const { descriptor, errors } = parse(source, { filename: file })
  if (errors.length) throw errors[0]
  components.push(file)
  for (const match of source.matchAll(/h\((NButton|NInput|NInputNumber|NSwitch|NRadio|MailSelect),\s*\{\s*(?:'data-testid': '([^']+)')?/g)) {
    const loc = { file, line: source.slice(0, match.index).split('\n').length, tag: match[1] }
    if (!match[2]) gaps.push(loc)
    else (ids[match[2]] ??= []).push(loc)
  }
  function visit(node) {
    if (node.tag) {
      const attrs = node.props || []
      const get = name => attrs.find(p => p.name === name)?.value?.content
      const binding = key => attrs.find(p => p.arg?.content === key)?.exp?.content
      const loc = { file, line: node.loc.start.line, tag: node.tag }
      const testId = get('data-testid') || binding('data-testid')
      if (testId) (ids[testId] ??= []).push(loc)
      const region = get('data-design-id')
      if (region) (regions[region] ??= []).push(loc)
      for (const key of (get('class') || '').split(/\s+/).filter(Boolean)) (classes[key] ??= []).push(loc)
      const interactive = /^(button|input|select|textarea|MailSelect|n-(button|input|input-number|switch|checkbox|radio|radio-button|date-picker|slider))$/.test(node.tag)
        || (node.tag === 'a' && (get('href') || binding('href'))) || get('role') === 'button' || binding('click')
      if (interactive && !testId) gaps.push(loc)
    }
    for (const child of node.children || []) visit(child)
  }
  if (descriptor.template?.ast) visit(descriptor.template.ast)
}
mkdirSync(output, { recursive: true })
for (const [name, data] of Object.entries({ 'route-map': routes, 'component-map': components,
  'locator-map': ids, 'design-regions': regions, 'locator-gaps': gaps, 'class-xref': classes })) {
  writeFileSync(output + '/' + name + '.json', JSON.stringify(data, null, 2) + '\n')
}
console.log({ routes: routes.length, components: components.length, testIds: Object.keys(ids).length, gaps: gaps.length })
if (gaps.length || routes.length !== 6) process.exitCode = 1
