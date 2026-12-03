import { join } from 'node:path'

const base = '/Jyi_Website'
const build = Bun.spawnSync(['node', 'node_modules/astro/bin/astro.mjs', 'build'], {
  env: { ...process.env, GITHUB_PAGES_BASE: base },
  stdout: 'inherit',
  stderr: 'inherit'
})
if (build.exitCode !== 0) process.exit(build.exitCode)

const rewriteUrl = (url) =>
  url.startsWith('/') && !url.startsWith('//') && url !== base && !url.startsWith(base + '/')
    ? base + url
    : url

// The theme and its sample Markdown emit root-relative URLs. Rewrite the
// generated HTML so navigation and public assets stay inside this Pages site.
const urlAttributes = ['href', 'src', 'poster', 'action', 'xlink:href']
const rewriter = new HTMLRewriter().on('*', {
  element(element) {
    for (const attribute of urlAttributes) {
      const url = element.getAttribute(attribute)
      if (url === null) continue
      const rewritten = rewriteUrl(url)
      if (rewritten !== url) element.setAttribute(attribute, rewritten)
    }
  }
})

for await (const path of new Bun.Glob('**/*.html').scan('dist')) {
  const file = Bun.file(join('dist', path))
  await Bun.write(file, rewriter.transform(await file.text()))
}
