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
    return new Promise((resolve, reject) => {
      const timeout=setTimeout(()=>{
        pending.delete(id)
        reject(new Error('Browser timeout in '+method+' '+(params.expression||'').slice(0,90)))
      },15000)
      pending.set(id, { resolve, reject, timeout })
    })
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
        clearTimeout(request.timeout)
        pending.delete(id)
        if (error) request.reject(new Error(error.message))
        else request.resolve(result)
      }
      if (method === 'Runtime.executionContextCreated' && params.context.auxData.isDefault) {
        contexts.set(params.context.auxData.frameId, params.context.id)
      }
      if (method === 'Runtime.exceptionThrown') errors.push(params.exceptionDetails.exception?.description)
    }
    socket.onclose=()=>{
      for(const request of pending.values()){
        clearTimeout(request.timeout)
        request.reject(Error('Test browser closed'))
      }
      pending.clear()
    }
    await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject })
    await send('Page.enable')
    await send('Runtime.enable')
    // An older Demo may already have four halls. This release starts separately.
    await send('Page.addScriptToEvaluateOnNewDocument', { source:`
      if(location.protocol==='file:'){
        const personal=Array.from({length:4},(_,model)=>({name:'旧馆',model,items:[]}))
        localStorage.setItem('life-museum-campus-v1',JSON.stringify({personal}))
        localStorage.setItem('lm-garden-v1',JSON.stringify({empty:personal}))
      }
    ` })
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
        selected: [stage]
      })
    }
    const click = (selector, context) => evaluate('document.querySelector(' + JSON.stringify(selector) + ').click()', context)
    async function tap(selector,context) {
      const point=await until(()=>evaluate(`(() => {
        const el=document.querySelector(${JSON.stringify(selector)})
        const r=el.getBoundingClientRect()
        const x=r.left+r.width/2,y=r.top+r.height/2
        if(el.contains(document.elementFromPoint(x,y)))return {x,y}
      })()`,context),'tap target '+selector)
      for(const type of ['mousePressed','mouseReleased']){
        await send('Input.dispatchMouseEvent',{type,...point,button:'left',clickCount:1})
      }
    }
    async function checkTools(face) {
      await delay(360)
      const fan='#rotor .'+face+' .deco'
      for(const op of ['tape','pin']){
        await tap(fan)
        await delay(360)
        await tap('#rotor .'+face+' [data-op='+op+']')
        assert.equal(await evaluate("mode?.kind"),op)
        await tap(fan)
        assert.ok(await evaluate("!mode && !menu && !paper.classList.contains('placing') && !paper.querySelector('.toolFan.open') && palette.hidden && implement.hidden"))
        await delay(340)
      }
    }
    async function stamp(count, stage, verifyMotion = false) {
      // Check the resting button style even after tapping the stamp in the same corner.
      await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:2,y:2})
      await click('#type')
      await evaluate(`(() => {
        const input = document.activeElement
        input.value = '封套测试'
        input.dispatchEvent(new Event('input', {bubbles:true}))
      })()`)
      await click('#done')
      if (verifyMotion) {
        const positions = `(() => {
          const foil = document.querySelector('#frame .filmFront')
          if (!foil || +getComputedStyle(foil).opacity < .99) return null
          const card = document.querySelector('#folio').getBoundingClientRect()
          const sleeve = foil.getBoundingClientRect()
          return {top:card.top, bottom:card.bottom, mouth:sleeve.top, center:(sleeve.y+sleeve.height/2)/innerHeight}
        })()`
        const start = await until(() => evaluate(positions), 'open sleeve')
        assert.ok(start.center >= .48 && start.center <= .55, 'Sleeve centered on screen')
        assert.ok(start.top >= 0, 'Card remains visible above the opening')
        assert.ok(start.bottom < start.mouth + 6, 'Card starts above the sleeve')
        const middle = await until(async () => {
          const point = await evaluate(positions)
          if (point && point.top > start.top + 50) return point
        }, 'downward movement')
        assert.ok(Math.abs(start.mouth - middle.mouth) < 1, 'Sleeve stays in place')
      }
      await until(() => evaluate("document.body.dataset.stage === '" + stage + "' && !busy"), stage)
      const layout = await evaluate(`(() => {
        const slot = document.querySelector('#slot')
        const rect = slot.getBoundingClientRect()
        const buttons = [...document.querySelectorAll('#halls .hall')]
        const skip = document.querySelector('#' + (stage === 'first' ? 'later' : 'skip'))
        const shelf = document.querySelector('#' + stage + ' .shelfBoard')
        const foot = document.querySelector(stage === 'first' ? '#firstBottom' : '#archive .foot')
        return {
          shapes:buttons.map(b=>b.querySelector('use').getAttribute('href')),
          visible:rect.top>=0 && rect.top<innerHeight*.15 && rect.right>innerWidth*.85 && rect.right<=innerWidth,
          clear:buttons.every(b=>b.getBoundingClientRect().right<rect.left),
          stamped:!!slot.querySelector('.inkPrint'),
          text:skip.textContent,
          button:parseFloat(getComputedStyle(skip).borderRadius)>0 && getComputedStyle(skip).backgroundColor==='rgb(0, 0, 0)',
          plainFooter:getComputedStyle(foot).backgroundColor==='rgba(0, 0, 0, 0)' && !document.querySelector('#audioSwitch') && !document.querySelector('#tabs').offsetHeight,
          board:!buttons.length || (getComputedStyle(shelf,'::before').content!=='none' && getComputedStyle(shelf,'::after').borderRightWidth!=='0px'),
          hint:stage==='first' || foot.querySelector('.prompt').textContent==='拖动卡片或轻点档案册入藏',
          sculpture:!!document.querySelector('#case .victory')
        }
      })()`)
      assert.deepEqual(layout, {
        shapes:Array.from({length:count},(_,i)=>'#building-'+i),
        visible:true, clear:true, stamped:true, text:'暂不入藏', button:true,
        plainFooter:true, board:true, hint:true, sculpture:false
      })
    }
    async function checkRoom(index,count) {
      await until(()=>evaluate("document.body.dataset.stage==='room'"),'enter room')
      assert.ok(await evaluate("!document.querySelector('#tabs').offsetHeight && document.querySelector('#room').offsetHeight===innerHeight"))
      const room = await until(async()=>{
        const ctx=await frame('room')
        if(ctx && await evaluate("document.querySelectorAll('.slot').length===17",ctx))return ctx
      },'room ready')
      const name=['斜切入口','悬挑雨篷','圆形环廊','折板群峰'][index]
      assert.deepEqual(await evaluate(`[document.querySelector('h1').textContent,
        document.querySelectorAll('.slot.book').length,document.querySelectorAll('.slot.empty').length,
        +document.querySelector('#total').textContent,document.querySelector('header').scrollWidth<=innerWidth]`,room),
        ['0'+(index+1)+name+'·典藏室',count,17-count,count,true])
      return room
    }
    async function foldFrame() {
      await checkTabs('show')
      return until(async()=>{
        const ctx=await frame('wing')
        if(ctx && await evaluate("document.querySelector('#view')?.width>300 && document.querySelector('#toggle canvas') && cards.size>=12",ctx))return ctx
      },'fold gallery')
    }
    async function sendFirstFold(room) {
      await click('.pickCard',room)
      await click('#send',room)
      await until(()=>evaluate("sentToExhibition && !sending && document.querySelector('#send').textContent==='前往布展'",room),'send to exhibition')
      await click('#send',room)
      const gallery=await foldFrame()
      await until(()=>evaluate("picker.open && choice?.startsWith('sent-')",gallery),'sent card preselected')
      return gallery
    }
    async function backToPark(room) {
      await click('#toPark',room)
      await checkTabs('manage')
    }
    for (const [width, height] of [[390, 844], [1280, 800]]) {
      await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
      await checkTabs('write')
      assert.deepEqual(await evaluate(`(() => {
        const record = document.querySelector('[data-target=write]')
        return [getComputedStyle(record.querySelector('rect')).fill, getComputedStyle(record.querySelector('path')).stroke]
      })()`), ['rgb(255, 255, 255)', 'rgb(18, 19, 21)'])
      await click('#type')
      await until(() => evaluate("document.activeElement.matches('.words')"), 'record input focus')
      await checkTabs('write')
      if (width === 390) {
        await checkTools('obverse')
        await click('#history')
        await until(()=>evaluate("document.querySelector('#list .empty')?.textContent==='这一天还没有记录'"),'empty journal')
        await click('#journalBack')
        await stamp(0, 'first', true)
        await click('#later')
      }
      await click('[data-target=manage]')
      await checkTabs('manage')
      let park = await until(() => frame('manage'), 'campus frame')
      await until(() => evaluate("document.querySelectorAll('.plot .model').length === 4", park), 'four halls')
      assert.equal(await evaluate("document.querySelectorAll('.pin, .routes circle').length", park), 0)
      assert.equal(await evaluate("document.querySelector('header, #overview')", park), null)
      const key = 'life-museum-campus-v2'
      if (width === 1280) {
        await evaluate(`for(let i=0;i<4;i++)localStorage.removeItem(roomShelves.key(i))`)
        await evaluate("localStorage.removeItem('" + key + "');location.reload()", park)
        park = await until(async () => {
          const current = await frame('manage')
          if (current && current !== park) return current
        }, 'fresh campus')
        await until(() => evaluate("document.querySelectorAll('.empty').length === 4", park), 'empty campus')
      }
      const checkPlots = async count => {
        const plots = await evaluate(`[...document.querySelectorAll('.plot')].map(plot => {
          const model = plot.querySelector('.model')
          const plus = plot.querySelector('.build')
          if (plus) {
            const a = model.getBoundingClientRect()
            const b = plus.getBoundingClientRect()
            if (Math.abs(a.x + a.width/2 - b.x - b.width/2) > 1 ||
                Math.abs(a.y + a.height/2 - b.y - b.height/2) > 1) throw Error('Off-center plus')
          }
          return [model.firstElementChild.getAttribute('href'), getComputedStyle(model).filter !== 'none', !!plus]
        })`, park)
        assert.deepEqual(plots, [0, 1, 2, 3].map(i => ['#building-' + i, i >= count, i === count]))
      }
      await checkPlots(0)
      assert.ok(await evaluate(`[...document.querySelectorAll('linearGradient[id$="-glazing"] stop, linearGradient[id$="-pane"] stop, linearGradient[id$="-slot"] stop')].every(stop => {
        const color = stop.getAttribute('stop-color')
        return color.slice(1,3)===color.slice(3,5) && color.slice(3,5)===color.slice(5,7)
      })`, park))
      await click('.plot:nth-child(2)', park)
      await checkPlots(0)
      for (let i = 0; i < 4; i++) {
        const point = await evaluate(`(() => {
          const r = document.querySelector('.build').getBoundingClientRect()
          return {x:r.x+r.width/2, y:r.y+r.height/2}
        })()`, park)
        for (const type of ['mousePressed', 'mouseReleased']) {
          await send('Input.dispatchMouseEvent', { type, ...point, button: 'left', clickCount: 1 })
        }
        await checkPlots(i+1)
        await until(() => evaluate('landing.currentTime > 0 && !landing.paused', park), 'construction sound')
        assert.equal(await evaluate('landing.playbackRate', park), .55)
        assert.equal(await evaluate("JSON.parse(localStorage.getItem('" + key + "')).personal.length", park), i+1)
        if (i === 0) {
          await evaluate('location.reload()', park)
          park = await until(async () => {
            const current = await frame('manage')
            if (current && current !== park) return current
          }, 'campus reload')
          await until(() => evaluate("document.querySelectorAll('.empty').length === 3", park), 'saved first hall')
          await checkPlots(1)
          await click('.plot:first-child',park)
          await backToPark(await checkRoom(0,0))
          await checkPlots(1)
        }
        if (width === 390 && i < 3) {
          await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
          await click('[data-target=write]')
          await stamp(i+1, 'first')
          await click('#later')
          await click('[data-target=manage]')
          await checkTabs('manage')
          await send('Emulation.setEmulatedMedia', { features: [] })
        }
      }
      await delay(320)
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
        const room=await checkRoom(i,0)
        if(i===3) {
          await click('.slot.empty',room)
          await evaluate("document.querySelector('#titleInput').value='第四馆专册'",room)
          await click('#colors button:nth-child(5)',room)
          await click('#save',room)
          assert.equal(await evaluate("document.querySelector('.slot.book .title').textContent",room),'第四馆专册')
        }
        await backToPark(room)
      }
      await click('.entrance',park)
      await backToPark(await checkRoom(0,0))
      // Keep the previous exhibition accessible from the Fold entrance.
      await evaluate(`window.exhibitReady = false;
        window.onmessage = event => {
          if (event.source === document.querySelector('#wing').contentWindow && event.data?.hasTabs) {
            window.exhibitReady = true
          }
        }`)
      await click('[data-target=show]')
      await checkTabs('show')
      const entrance=await foldFrame()
      assert.ok(await evaluate("intro && !document.querySelector('#enter').hidden && slots.length===20",entrance))
      await evaluate('window.exhibitReady=false')
      await tap('#classic',entrance)
      await until(() => evaluate("window.exhibitReady && document.querySelector('#wing').src.startsWith('blob:')"), 'original exhibition')
      const gap = await evaluate("document.querySelector('#tabs').getBoundingClientRect().top - document.querySelector('#wing').getBoundingClientRect().bottom")
      assert.ok(Math.abs(gap) < 1, 'Navigation gap: ' + gap)
      await checkTabs('show')
      await click('[data-target=manage]')
      await checkTabs('manage')
      await click('[data-target=write]')
      await checkTabs('write')
      await stamp(4, 'first')
      await click('#halls [data-hall="3"]')
      await until(() => evaluate("document.body.dataset.stage === 'archive' && document.querySelector('#case').dataset.hall === '3'"), 'fourth hall')
      await click('#case .album')
      await until(() => evaluate("!busy && current.hall === null && items.some(item => item.id === current.id && item.hall === 3 && item.book === roomShelves.list(3)[0].id)"), 'filing in fourth hall')
      await checkTabs('write')
      await click('[data-target=manage]')
      await click('.plot:nth-child(4)',park)
      const fourth=await checkRoom(3,1)
      await click('.slot.book',fourth)
      await until(()=>evaluate("document.querySelector('#album').open && !busy && document.querySelector('.fold .caption strong')?.textContent==='封套测试'",fourth),'filed record in accordion')
      assert.ok(await evaluate(`(() => {
        const edge=document.querySelector('.caseEdge.firstEdge.lastEdge')
        return edge.offsetHeight>4 && getComputedStyle(edge).backgroundColor===getComputedStyle(source.querySelector('.spine')).backgroundColor
      })()`,fourth))
      await tap('.fold .front .face',fourth)
      await until(()=>evaluate("document.querySelector('.withdrawing .pocket') && withdrawn?.motions.length===2",fourth),'withdraw card')
      await until(()=>evaluate("document.querySelector('#focusCard').open"),'focus card')
      assert.ok(await evaluate("document.querySelector('.withdrawing .turn').getBoundingClientRect().bottom < document.querySelector('.withdrawing .pocket').getBoundingClientRect().top",fourth))
      await delay(640)
      assert.ok(await evaluate(`(() => {
        const card=document.querySelector('#focusPaper')
        const r=card.getBoundingClientRect()
        return Math.abs(r.top+r.height/2-innerHeight/2)<1 && Math.abs(r.left+r.width/2-innerWidth/2)<1 &&
          !card.querySelector('textarea,.toolFan,.hint,.dock') && !document.querySelector('#tabs').offsetHeight &&
          document.querySelector('#focusEdit').getBoundingClientRect().bottom<=r.top
      })()`))
      await tap('#focusPaper')
      await until(()=>evaluate("focusFlip.side===1 && !document.querySelector('#focusPaper .reverse').inert"),'flip in preview')
      await tap('#focusEdit')
      assert.ok(await evaluate(`['#camera','#album','#type','#mic','#done','#rotor .reverse .deco'].every(s=>document.querySelector(s).offsetWidth) && !document.querySelector('#tabs').offsetHeight`))
      await checkTools('reverse')
      await click('#type')
      await evaluate("document.activeElement.value='反面编辑';document.activeElement.dispatchEvent(new Event('input'))")
      await tap('#rotor .reverse .deco')
      await delay(360)
      await tap('#rotor .reverse [data-op=pin]')
      await tap('#folio')
      await tap('#rotor .reverse .deco')
      await tap('#done')
      await until(()=>evaluate("document.querySelector('#focusCard').open && !busy"),'updated preview')
      assert.ok(await evaluate("document.querySelector('#focusPaper .reverse .words').textContent==='反面编辑' && !!document.querySelector('#focusPaper .pinMark')"))
      await tap('#focusEdit')
      await click('#type')
      await evaluate("document.activeElement.value='不保存';document.activeElement.dispatchEvent(new Event('input'))")
      await tap('#cancelCardEdit')
      assert.equal(await evaluate("document.querySelector('#focusPaper .reverse .words').textContent"),'反面编辑')
      await click('#focusCard')
      await until(()=>evaluate("!withdrawn && cards[0].record?.back.text==='反面编辑'",fourth),'save into same fold')
      await click('#nextPage',fourth)
      await click('.face.add',fourth)
      await evaluate("document.querySelector('#cardTitle').value='旅行'+innerWidth;document.querySelector('#cardNote').value='第二件藏品'",fourth)
      await click('#saveCard',fourth)
      await until(()=>evaluate("cards.length===2 && !cardEditor.open",fourth),'second fold')
      assert.ok(await evaluate(`(() => {
        const edges=[...document.querySelectorAll('.caseEdge')]
        return edges.length===2 && edges[0].classList.contains('firstEdge') && edges[1].classList.contains('lastEdge') &&
          edges.every((e,i)=>pages[i].contains(e) && getComputedStyle(e).backgroundColor==='rgb(0, 47, 167)' &&
            e.getBoundingClientRect().bottom>pages[i].getBoundingClientRect().bottom)
      })()`,fourth))
      await click('#return',fourth)
      await until(()=>evaluate("!document.querySelector('#album').open",fourth),'close accordion')
      await backToPark(fourth)
      await click('[data-target=show]')
      const fold=await foldFrame()
      await tap('#enter',fold)
      await until(()=>evaluate("!intro && !moving && !document.querySelector('#plate').hidden",fold),'enter gallery')
      await tap('#next',fold)
      await until(()=>evaluate("!moving && current===1",fold),'next display')
      await tap('#toggle',fold)
      assert.equal(await evaluate("document.querySelectorAll('#dots .pin').length",fold),20)
      await click('#dots .pin:nth-child(8)',fold)
      await click('#jump',fold)
      assert.ok(await evaluate("current===7 && !opened && !placed(slots[7])",fold))
      await tap('#view',fold)
      await until(()=>evaluate("picker.open && editing.id===7",fold),'choose artwork')
      await tap('#archive',fold)
      await checkTabs('manage')
      await click('.plot:nth-child(4)',park)
      const fromExhibit=await checkRoom(3,1)
      await click('.slot.book',fromExhibit)
      await until(()=>evaluate("album.open && !busy",fromExhibit),'choose a fold')
      const placement=await sendFirstFold(fromExhibit)
      assert.deepEqual(await evaluate(`[editing.id,current,cards.get(choice).title,JSON.parse(localStorage.getItem(cardPrefix+choice)).text]`,placement),
        [7,7,'封套测试','封套测试\n反面编辑'])
      await click('#place',placement)
      await click('#plate',placement)
      await click('#fullTitle',placement)
      await evaluate("document.querySelector('#titleInput').value='展品'+innerWidth",placement)
      await click('#editorActions .primary',placement)
      await click('[data-target=write]')
      await click('[data-target=show]')
      const revisit=await foldFrame()
      assert.equal(await evaluate("titleOf(placed(slots[7]))",revisit),'展品'+width)
      await click('#toggle',revisit)
      await click('#dots .pin:nth-child(8)',revisit)
      await click('#jump',revisit)
      await click('#plate',revisit)
      await click('#takeDown',revisit)
      assert.ok(await evaluate("!placed(slots[7]) && !rename.open",revisit))
      await click('[data-target=write]')
      {
        await stamp(4, 'first')
        await click('#firstSpine .album')
        await evaluate("document.querySelector('#bookName').value = '测试册';document.querySelector('#bookName').dispatchEvent(new Event('input'))")
        await click('#createSubmit')
        await checkTabs('write')
      }
      await click('[data-target=manage]')
      await click('.plot:first-child',park)
      const first=await checkRoom(0,1)
      assert.equal(await evaluate("document.querySelector('.slot.book').getAttribute('aria-label')",first),'测试册，1 件藏品')
      await backToPark(first)
      await click('[data-target=write]')
      await stamp(4, 'archive')
      await until(() => evaluate("!document.querySelector('#case').classList.contains('arriving')"), 'books settled')
      assert.ok(await evaluate(`[...document.querySelectorAll('#case .album')].every(button => {
        const rect = button.getBoundingClientRect()
        return button.contains(document.elementFromPoint(rect.x+rect.width/2, rect.y+rect.height/2))
      })`))
      await click('#skip')
      await checkTabs('write')
      await send('Page.reload')
      park = await until(async () => {
        const current = await frame('manage')
        if(current && current!==park && await evaluate("document.querySelectorAll('button.plot').length===4",current))return current
      },'saved park after full reload')
      await click('[data-target=manage]')
      await checkTabs('manage')
      await checkPlots(4)
      await click('.plot:first-child',park)
      const saved=await checkRoom(0,1)
      await click('.slot.book',saved)
      await until(()=>evaluate("document.querySelector('#album').open && !busy && cards[0]?.title==='封套测试'",saved),'saved card after reload')
      const direct=await sendFirstFold(saved)
      assert.ok(await evaluate("!placed(editing) && editing.id===order.find(id=>!placed(slots[id]))",direct))
      await click('[data-target=manage]')
      await checkTabs('manage')
      await tap('#demolish',park)
      await tap('.plot:first-child',park)
      assert.ok(await evaluate("document.querySelector('#removeHall').open && document.querySelector('#removeInfo').textContent.includes('1 张')",park))
      await click('#cancelRemove',park)
      await checkPlots(4)
      await tap('.plot:first-child',park)
      const oldPending=await evaluate("items.filter(d=>d.hall==null).length")
      await click('#confirmRemove',park)
      await until(()=>evaluate("halls.length===3 && items.filter(d=>d.hall==null).length==="+(oldPending+1)),'return first hall cards')
      assert.ok(await evaluate("document.querySelector('.plot:first-child .build') && document.querySelectorAll('button.plot').length===3",park))
      await click('.plot:nth-child(4)',park)
      const untouched=await checkRoom(3,1)
      await click('.slot.book',untouched)
      await until(()=>evaluate("!busy && cards[0]?.record.back.text==='反面编辑' && cards[0]?.record.back.marks[0]?.kind==='pin'",untouched),'fourth hall intact')
      await click('#return',untouched)
      await until(()=>evaluate("!document.querySelector('#album').open",untouched),'return fourth book')
      await backToPark(untouched)
      await click('#demolish',park)
      await click('.plot:nth-child(4)',park)
      const movedIds=await evaluate("items.filter(d=>d.hall===3).map(d=>d.id)")
      assert.equal(movedIds.length,2)
      await click('#confirmRemove',park)
      await until(()=>evaluate("halls.length===2 && items.filter(d=>d.hall==null).length==="+(oldPending+3)),'return edited cards')
      await click('.build',park)
      await checkPlots(3)
      await click('.plot:first-child',park)
      await backToPark(await checkRoom(0,0))
      await send('Page.reload')
      await until(async()=>{
        const updated=await frame('manage')
        if(updated && updated!==park)return evaluate("document.body?.dataset.stage==='write'")
      },'reload after demolition')
      await click('#history')
      await until(()=>evaluate("document.body.dataset.stage==='journal'"),'show pending journal')
      const recovered=await evaluate(`items.filter(d=>${JSON.stringify(movedIds)}.includes(d.id))`)
      assert.equal(recovered.length,2)
      assert.ok(recovered.every(d=>d.hall===null && d.book===null))
      assert.ok(recovered.some(d=>d.text==='旅行'+width && d.back.text==='第二件藏品'))
      await until(()=>evaluate("items.some(d=>d.hall===null && !d.book && d.back.text==='反面编辑' && d.back.marks[0]?.kind==='pin')"),'edited pending record')
      await click('#journalBack')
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
