// Run with Node 22+ and Chrome or Edge. BROWSER can override the executable.
const assert = require('node:assert/strict')
const { spawn } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { setTimeout: delay } = require('node:timers/promises')

const browser = process.env.BROWSER || [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/chromium', '/usr/bin/google-chrome'
].find(file => fs.existsSync(file))
assert.ok(browser, 'Set BROWSER to a Chromium executable')
const demo = pathToFileURL(path.resolve(__dirname, '../LifeMuseum-Demo.html')).href

async function until(check, label) {
  const end = Date.now() + 12000
  while (Date.now() < end) {
    const value = await check()
    if (value) return value
    await delay(50)
  }
  throw new Error('Timed out waiting for ' + label)
}

async function run() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'lm-demo-'))
  const child = spawn(browser, [
    '--headless=new', '--no-first-run', '--no-default-browser-check',
    '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank'
  ], { stdio: 'ignore' })
  const exited = new Promise(resolve => child.once('exit', resolve))
  const pending = new Map()
  const contexts = new Map()
  const errors = []
  let socket, sequence = 0
  function send(method, params = {}) {
    const id = ++sequence
    socket.send(JSON.stringify({ id, method, params }))
    return new Promise((resolve, reject) => pending.set(id, { resolve, reject }))
  }
  async function evaluate(expression, contextId) {
    const result = await send('Runtime.evaluate', { expression, contextId, returnByValue: true })
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception.description)
    return result.result.value
  }
  try {
    const portFile = path.join(profile, 'DevToolsActivePort')
    await until(() => fs.existsSync(portFile), 'browser startup')
    const port = fs.readFileSync(portFile, 'utf8').split('\n')[0].trim()
    const pages = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json()
    socket = new WebSocket(pages.find(page => page.type === 'page').webSocketDebuggerUrl)
    socket.onmessage = event => {
      const { id, method, params, result, error } = JSON.parse(event.data)
      if (pending.has(id)) {
        const request = pending.get(id)
        pending.delete(id)
        if (error) request.reject(new Error(error.message))
        else request.resolve(result)
      }
      if (method === 'Runtime.executionContextCreated' && params.context.auxData.isDefault) {
        contexts.set(params.context.auxData.frameId, params.context.id)
      }
      if (method === 'Runtime.exceptionThrown') errors.push(params.exceptionDetails.exception?.description)
    }
    await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject })
    await send('Page.enable')
    await send('Runtime.enable')
    await send('Page.navigate', { url: demo })
    await until(() => evaluate("document.body?.dataset.stage === 'write'"), 'record page')
    async function frame(name) {
      const { frameTree } = await send('Page.getFrameTree')
      const match = frameTree.childFrames?.find(({ frame }) => frame.name === name)
      return contexts.get(match?.frame.id)
    }
    async function checkTabs(stage) {
      await until(() => evaluate("document.body.dataset.stage === '" + stage + "'"), stage)
      const state = await evaluate(`(() => {
        const nav = document.querySelector('#tabs')
        const rect = nav.getBoundingClientRect()
        const buttons = [...nav.children]
        return {
          fixed: getComputedStyle(nav).position === 'fixed' && rect.bottom === innerHeight,
          labels: buttons.map(b => b.textContent),
          visible: buttons.every(b => {
            const r = b.getBoundingClientRect()
            return b.contains(document.elementFromPoint(r.x+r.width/2, r.y+r.height/2))
          }),
          selected: buttons.filter(b => getComputedStyle(b).fontWeight === '700').map(b => b.dataset.target)
        }
      })()`)
      assert.deepEqual(state, {
        fixed: true, visible: true, labels: ['记录', '馆藏', '展览'],
        selected: [stage === 'books' ? 'manage' : stage]
      })
    }
    const click = (selector, context) => evaluate('document.querySelector(' + JSON.stringify(selector) + ').click()', context)
    for (const [width, height] of [[390, 844], [1280, 800]]) {
      await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
      await checkTabs('write')
      await click('#type')
      await until(() => evaluate("document.activeElement.matches('.words')"), 'record input focus')
      await checkTabs('write')
      await click('[data-target=manage]')
      await checkTabs('manage')
      const park = await until(() => frame('manage'), 'campus frame')
      await until(() => evaluate("document.querySelectorAll('.plot .model').length === 4", park), 'four halls')
      assert.equal(await evaluate("document.querySelectorAll('.pin, .routes circle').length", park), 0)
      for (let i = 0; i < 4; i++) {
        const point = await evaluate(`(() => {
          const r = document.querySelectorAll('.plot')[${i}].getBoundingClientRect()
          return { x:r.x+r.width/2, y:r.y+r.height/2 }
        })()`, park)
        await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...point })
        await until(() => evaluate("document.querySelector('.plot:hover .pavilion')?.getBoundingClientRect().width > document.querySelector('.plot:hover').offsetWidth * 1.09", park), 'hover enlargement')
        for (const type of ['mousePressed', 'mouseReleased']) {
          await send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 })
        }
      }
      await delay(300)
      assert.ok(await evaluate("!document.querySelector('#park').hidden && !document.querySelector('dialog').open", park))
      await click('#overview', park)
      await click('#books', park)
      await checkTabs('books')
      await click('#booksBack')
      await checkTabs('manage')
      // The blob exhibition can run in a separate renderer. Check its ready message.
      await evaluate(`window.exhibitReady = false;
        window.onmessage = event => {
          if (event.source === document.querySelector('#wing').contentWindow && event.data?.hasTabs) {
            window.exhibitReady = true
          }
        }`)
      await click('[data-target=show]')
      await checkTabs('show')
      await until(() => evaluate('window.exhibitReady'), 'exhibition')
      const gap = await evaluate("document.querySelector('#tabs').getBoundingClientRect().top - document.querySelector('#wing').getBoundingClientRect().bottom")
      assert.ok(Math.abs(gap) < 1, 'Navigation gap: ' + gap)
      await checkTabs('show')
      await click('[data-target=manage]')
      await checkTabs('manage')
      await click('[data-target=write]')
      await checkTabs('write')
      console.log('PASS', width, height)
    }
    assert.deepEqual(errors, [])
  } finally {
    if (socket?.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ id: ++sequence, method: 'Browser.close' }))
      socket.close()
    } else child.kill()
    await Promise.race([exited, delay(3000)])
    if (child.exitCode === null) child.kill()
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5 })
  }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
