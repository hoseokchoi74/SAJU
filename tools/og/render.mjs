import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import pngjs from 'pngjs'
const { PNG } = pngjs
import gifenc from 'gifenc'
const { GIFEncoder, quantize, applyPalette } = gifenc
const S = process.argv[2], N = +process.argv[3] || 64, SCALE = +process.argv[4] || 0.6667, OUT = process.argv[5]
const edge = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', '--remote-debugging-port=9337', `--user-data-dir=${S}/edgeprof6`, 'about:blank'])
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let target
for (let i = 0; i < 50 && !target; i++) { await sleep(200); target = await fetch('http://127.0.0.1:9337/json').then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => null) }
const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r))
let id = 0; const wait = new Map()
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) wait.get(m.id)(m.result) }
const send = (method, params = {}) => new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })) })
await send('Page.enable'); await send('Runtime.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: SCALE, mobile: false })
await send('Page.navigate', { url: 'file:///' + S.replace(/\\/g, '/') + '/ogtool/scene2.html' })
await sleep(4500)
await send('Runtime.evaluate', { expression: 'document.fonts.ready.then(()=>1)', awaitPromise: true })
const dbg = await send('Runtime.evaluate', { expression: 'Object.keys(GLYPH).join()+" "+GLYPH["福"].length', returnByValue: true })
console.log('glyphs', dbg.result.value)
if (process.argv[6] === 'jpg') {
  await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false })
  await send('Runtime.evaluate', { expression: 'frame(1.35/6.4)' })
  const j = await send('Page.captureScreenshot', { format: 'jpeg', quality: 90 })
  writeFileSync('D:/PROJECT/SAJU/public/og.jpg', Buffer.from(j.data, 'base64'))
  const p = await send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(OUT + '-still.png', Buffer.from(p.data, 'base64'))
  edge.kill(); process.exit(0)
}
const gif = GIFEncoder()
for (let i = 0; i < N; i++) {
  await send('Runtime.evaluate', { expression: `frame(${i / N})` })
  const r = await send('Page.captureScreenshot', { format: 'png' })
  const png = PNG.sync.read(Buffer.from(r.data, 'base64'))
  const palette = quantize(png.data, 256, { format: 'rgb565' })
  gif.writeFrame(applyPalette(png.data, palette, 'rgb565'), png.width, png.height, { palette, delay: Math.round(6400 / N / 10) * 10 })
  if ([6, 12, 22].includes(i)) writeFileSync(`${OUT}-f${i}.png`, Buffer.from(r.data, 'base64'))
}
gif.finish()
writeFileSync(OUT + '.gif', gif.bytes())
edge.kill(); process.exit(0)
