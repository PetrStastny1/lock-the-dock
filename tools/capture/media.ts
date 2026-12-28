// Store media from the real game on the dev server: three covers and two silent 1080p videos that open on the cover
// and cut straight between trays (no menus).
// Usage: npx vite --port 5190 (another shell), then node tools/capture/media.ts http://127.0.0.1:5190 submission
import { chromium, type Page } from '@playwright/test'
import { execFileSync, spawn } from 'node:child_process'
import { mkdirSync, readFileSync, rmSync } from 'node:fs'
import { once } from 'node:events'
import levels from '../../src/content/levels.json' with { type: 'json' }

type L = { id: string; solution: number[] }
const [base = 'http://127.0.0.1:5190', outDir = 'submission'] = process.argv.slice(2)
const covers = `${outDir}/covers`
const videos = `${outDir}/video`
mkdirSync(covers, { recursive: true })
mkdirSync(videos, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome' })

// The shipped cover variant (see docs/decisions/LOG.md and tools/capture/covers-compare.ts).
const COVER = 'docks-atelier'
for (const [name, w, h] of [
  ['cover-1920x1080', 1920, 1080],
  ['cover-800x1200', 800, 1200],
  ['cover-800x800', 800, 800],
  ['frame-1080x1620', 1080, 1620],
] as const) {
  const page = await browser.newPage({ viewport: { width: w, height: h } })
  await page.goto(`${base}/tools/capture/cover.html?w=${w}&h=${h}&v=${COVER}`)
  await page.waitForSelector('body[data-ready]')
  await page.waitForTimeout(120)
  await page.screenshot({ path: `${covers}/${name}.png` })
  if (!name.startsWith('frame')) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${covers}/${name}.png`, '-q:v', '2', `${covers}/${name}.jpg`])
  await page.close()
}

type Full = L & { mode: string; opt: number; targets?: number[]; lanes?: number[][]; rows: string[]; w: number }
const full = levels as unknown as Full[]
const byId = (id: string) => full.find((l) => l.id === id)!
const campaignIds = full.map((l) => l.id)

// Each segment is recorded alone and cut from the moment its tray is on screen, so no menu is ever shown:
// a dock yard (a lock within the first second), a three-cargo Journey tray, and the first bolted tile ending on the
// stars: three places of the voyage in the look a new player has.
/** skip: moves played before the cut; take: moves shown (the rest of the level when absent, ending on the stars). */
interface Segment { id: string; theme: 'atelier' | 'noir'; skip: number; take?: number; hold: number }
const SEGMENTS: Segment[] = [
  { id: 'd20', theme: 'atelier', skip: 0, take: 7, hold: 400 },
  { id: 'j18', theme: 'atelier', skip: 5, hold: 1300 },
  { id: 'j76', theme: 'atelier', skip: 4, hold: 2200 },
]
const FPS = 30
const STEP = 1000 / FPS
/** Milliseconds between two taps; a chain of moves the player already sees. */
const PACE = Number(process.env.PACE ?? 330)

/** Moves the page's timers and every CSS animation on by one frame, so a slow machine still records a smooth video. */
async function advance(page: Page, ms = STEP): Promise<void> {
  await page.clock.runFor(ms)
  await page.evaluate((dt) => {
    for (const a of document.getAnimations()) {
      const end = Number(a.effect?.getComputedTiming().endTime ?? 0)
      if (a.playState === 'finished') continue
      a.pause()
      const next = Number(a.currentTime ?? 0) + dt
      if (next >= end && Number.isFinite(end)) a.finish()
      else a.currentTime = next
    }
  }, ms)
}

const moves = (page: Page) => page.evaluate(() => Number((document.querySelector('[data-moves]')?.textContent ?? '0').split('/')[0]))

async function tap(page: Page, cell: number): Promise<void> {
  const at = await page.evaluate((c) => {
    const r = document.querySelector(`.play-screen .tile[data-cell="${c}"]`)?.getBoundingClientRect()
    return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null
  }, cell)
  if (at) await page.mouse.click(at.x, at.y)
}

type Sink = (frame: Buffer) => Promise<void>

/** Plays one segment frame by frame and hands every frame to the encoder. Returns the number of frames. */
async function record(seg: Segment, viewport: { width: number; height: number }, touch: boolean, write: Sink): Promise<number> {
  const level = byId(seg.id)
  // Everything before the segment's level in the campaign is cleared, so Continue opens it.
  const cleared = campaignIds.slice(0, campaignIds.indexOf(seg.id))
  const data = JSON.stringify({ version: 2, coins: 140, stars: Object.fromEntries(cleared.map((id) => [id, 3])), best: {}, owned: ['ivory', 'slate'], finish: 'ivory', prompted: ['slate'], themes: ['atelier', 'noir'], theme: seg.theme, freeHints: [], daily: { last: null, streak: 3, best: 3 }, settings: { sound: false, vibration: false, lang: 'en' } })
  const context = await browser.newContext({ viewport, hasTouch: touch, isMobile: false })
  const page = await context.newPage()
  page.on('pageerror', (e) => console.error('pageerror', String(e)))
  page.on('console', (m) => m.type() === 'error' && console.error('console', m.text()))
  await page.addInitScript((d) => localStorage.setItem('lockstone.save.v1', d), data)
  await page.clock.install()
  await page.goto(base)
  await page.locator('[data-action="continue"]').click()
  await page.waitForSelector('.play-screen .tray .tile')
  await page.waitForTimeout(700)
  await page.clock.pauseAt(Date.now() + 60_000)
  const cdp = await context.newCDPSession(page)
  let frames = 0
  const shoot = async (on: boolean) => {
    await advance(page)
    if (!on) return
    const { data: jpeg } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 })
    await write(Buffer.from(jpeg, 'base64'))
    frames++
  }
  const last = seg.take === undefined ? level.solution.length : seg.skip + seg.take
  let sinceMove = 1e9
  let sinceTap = 1e9
  let done = await moves(page)
  for (let guard = 0; done < last; guard++) {
    if (guard > 4000) throw new Error(`${seg.id}: stuck at move ${done}`)
    const shown = done >= seg.skip
    // One tap per move: a tap made during a slide is queued by the board, so it is repeated only when nothing happens.
    if (sinceMove >= (shown ? PACE : 0) && sinceTap >= 24 * STEP) {
      await tap(page, level.solution[done])
      sinceTap = 0
    }
    await shoot(shown)
    sinceMove += STEP
    sinceTap += STEP
    const now = await moves(page)
    if (now !== done) {
      done = now
      sinceMove = 0
      sinceTap = 1e9
    }
  }
  if (last === level.solution.length) for (let k = 0; k < 90 && !(await page.locator('[data-layer] .bigstars').count()); k++) await shoot(true)
  for (let t = 0; t < seg.hold; t += STEP) await shoot(true)
  await context.close()
  return frames
}

for (const [name, viewport, touch, cover] of [
  ['lock-the-dock-landscape-1920x1080', { width: 1920, height: 1080 }, false, `${covers}/cover-1920x1080.png`],
  ['lock-the-dock-portrait-1080x1620', { width: 1080, height: 1620 }, true, `${covers}/frame-1080x1620.png`],
] as const) {
  // The cover for 1.5 s, then the cut segments, straight into one H.264 file: no audio, 30 fps.
  const still = `/tmp/lockstone-${name}.jpg`
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', cover, '-q:v', '2', '-pix_fmt', 'yuvj420p', still])
  const encoder = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-vf', 'scale=out_range=tv,format=yuv420p', '-an', '-t', '19.8', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-movflags', '+faststart', `${videos}/${name}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] })
  const write: Sink = async (frame) => { if (!encoder.stdin.write(frame)) await once(encoder.stdin, 'drain') }
  const first = readFileSync(still)
  for (let k = 0; k < 1.5 * FPS; k++) await write(first)
  const parts: number[] = []
  for (const seg of SEGMENTS) parts.push(await record(seg, viewport, touch, write))
  encoder.stdin.end()
  await once(encoder, 'close')
  rmSync(still, { force: true })
  console.log(name, parts.map((n) => (n / FPS).toFixed(1)).join(' + '), 's after the cover')
}
rmSync(`${covers}/frame-1080x1620.png`, { force: true })
await browser.close()
