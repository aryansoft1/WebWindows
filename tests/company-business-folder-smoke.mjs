import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const handlers = new Map()
const attributes = new Map()
const panel = {
  hidden: true,
  style: {},
  attributes,
  setAttribute(name, value) { attributes.set(name, value) },
  contains() { return false }
}
const tile = {
  attributes: new Map(),
  setAttribute(name, value) { this.attributes.set(name, value) },
  contains() { return false },
  getBoundingClientRect() { return { left: 24, top: 20, bottom: 110 } }
}

globalThis.document = {
  getElementById(id) {
    if (id === 'company-business-folder-panel') return panel
    if (id === 'web') return tile
    return null
  },
  addEventListener(name, handler) { handlers.set(name, handler) }
}
globalThis.window = { innerWidth: 1280, innerHeight: 800 }

const index = await readFile(new URL('../index.html', import.meta.url), 'utf8')
assert.match(index, /<div class="icon" id="web" title="公司业务"/)
assert.match(index, /assets\/icons\/folder\.png/)
for (const label of ['Web 开发', '云服务', '云秘书', '软件开发', '对日外包']) {
  assert.ok(index.includes(`<span>${label}</span>`), `folder should contain ${label}`)
}
for (const oldId of ['cloud', 'yunmishu', 'software', 'japan']) {
  assert.ok(!index.includes(`class="icon" id="${oldId}"`), `${oldId} should no longer be a desktop icon`)
}

await import('../assets/js/company-business-folder.js')
window.WebWindowsCompanyFolder.toggle({ stopPropagation() {} })
assert.equal(panel.hidden, false)
assert.equal(panel.attributes.get('aria-hidden'), 'false')
assert.equal(tile.attributes.get('aria-expanded'), 'true')
assert.ok(panel.style.left.endsWith('px') && panel.style.top.endsWith('px'))

handlers.get('pointerdown')({ target: {} })
assert.equal(panel.hidden, true, 'outside click closes the folder')
window.WebWindowsCompanyFolder.toggle()
handlers.get('keydown')({ key: 'Escape' })
assert.equal(panel.hidden, true, 'Escape closes the folder')

console.log('PASS company business desktop folder and launch entries')
