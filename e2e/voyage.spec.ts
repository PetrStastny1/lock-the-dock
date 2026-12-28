// The second half of the campaign and the parts around it: bolted tiles, the places, How to play, chapter and
// campaign endings, tips in the daily puzzle, taps made during a slide, readable type in a small portal frame.
import { expect, test, type Page } from '@playwright/test'
import levels from '../src/content/levels.json' with { type: 'json' }
import { dailyLevel } from '../src/game/logic/daily.ts'
import type { Level } from '../src/game/logic/rules.ts'

const all = levels as Level[]
const allIds = all.map((l) => l.id)
const cleared = (ids: string[], stars = 3) => Object.fromEntries(ids.map((id) => [id, stars]))
const save = (extra: object = {}) =>
  JSON.stringify({ version: 3, coins: 60, stars: {}, best: {}, owned: ['ivory'], finish: 'ivory', prompted: ['slate'], themes: ['atelier'], theme: 'atelier', freeHints: [], opened: [], bankedHints: 0, daily: { last: null, streak: 0, best: 0 }, settings: { sound: false, vibration: false, lang: 'en' }, ...extra })

async function seed(page: Page, data: string): Promise<void> {
  await page.goto('/')
  await page.evaluate((d) => localStorage.setItem('lockstone.save.v1', d), data)
  await page.reload()
}

async function solve(page: Page, level: Level, from = 0): Promise<void> {
  for (let i = from; i < level.solution.length; i++) {
    await page.locator(`.play-screen .tile[data-cell="${level.solution[i]}"]`).click()
    await expect(page.locator('[data-moves]')).toHaveText(new RegExp(`^${i + 1}(/|$)`))
  }
}

const boltIndex = all.findIndex((l) => /[abc]/.test(l.rows.join('')))

test('the first bolted tile: a tip, it only shakes, and it comes free when its colour is locked', async ({ page }) => {
  const level = all[boltIndex]
  expect(level.chapter).toBe(6)
  await seed(page, save({ stars: cleared(allIds.slice(0, boltIndex)) }))
  await page.locator('.btn.play').click()
  await expect(page.locator('.banner.tip')).toContainText('bolted')
  await expect(page.locator('.play-screen')).toHaveAttribute('data-place', '6')
  await expect(page.locator('.tile.bolted')).toHaveCount(1)
  await page.locator('.tile.bolted').click()
  await expect(page.locator('[data-moves]')).toHaveText('0')
  await solve(page, level)
  await expect(page.locator('.tile.bolted')).toHaveCount(0)
  await expect(page.locator('[data-layer] .sheet')).toContainText('Locked in')
})

test('How to play opens from Settings and from Pause and lists every rule', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-action="settings"]').click()
  await page.locator('[data-action="howto"]').click()
  await expect(page.locator('.howto li')).toHaveCount(7)
  await page.locator('.sheet .close').click()
  await page.locator('.btn.play').click()
  await page.locator('[data-action="pause"]').click()
  await page.locator('[data-action="howto"]').click()
  await expect(page.locator('.howto')).toContainText('grooves')
  await page.locator('.sheet .btn.primary').click()
  await expect(page.locator('[data-layer]')).toHaveCount(0)
})

test('the last level of a chapter shows the next stop', async ({ page }) => {
  const last = all.findIndex((l) => l.chapter === 2) - 1
  await seed(page, save({ stars: cleared(allIds.slice(0, last)) }))
  await page.locator('.btn.play').click()
  await solve(page, all[last])
  await expect(page.locator('.sheet h2')).toHaveText('Chapter complete')
  await expect(page.locator('.nextstop')).toContainText('Passages')
  await expect(page.locator('.nextstop .postcard')).toHaveAttribute('data-place', '2')
  await page.locator('[data-action="next"]').click()
  await expect(page.locator('.play-screen')).toHaveAttribute('data-place', '2')
})

test('the end of the campaign: a final panel, then Play goes for the missing stars', async ({ page }) => {
  const last = all.length - 1
  await seed(page, save({ stars: { ...cleared(allIds.slice(0, last)), [allIds[6]]: 2 } }))
  await page.locator('.btn.play').click()
  await solve(page, all[last])
  await expect(page.locator('.sheet h2')).toHaveText(`All ${all.length} locked in`)
  await expect(page.locator('.nextstop')).toContainText(`${all.length * 3 - 1} of ${all.length * 3}`)
  await page.locator('.sheet [data-action="home"]').click()
  await expect(page.locator('.btn.play')).toContainText('Level 7')
  await expect(page.locator('.btn.play')).toContainText('3★')
})

test('the daily puzzle explains a grooved or bolted tile the player has not met', async ({ page }) => {
  // The nearest day whose puzzle has a groove.
  let day = Date.UTC(2027, 0, 1)
  const key = () => new Date(day).toISOString().slice(0, 10)
  while (!/[-|]/.test(dailyLevel(key()).rows.join(''))) day += 86_400_000
  await page.clock.setFixedTime(day + 12 * 3_600_000)
  await seed(page, save({ stars: cleared(allIds.slice(0, 5)) }))
  await page.locator('[data-action="daily"]').click()
  await expect(page.locator('.banner.tip')).toContainText('grooves')
})

test('a second tap made while a tile still slides is played, not lost', async ({ page }) => {
  const level = all[3]
  await seed(page, save({ stars: cleared(allIds.slice(0, 3)) }))
  await page.locator('.btn.play').click()
  await expect(page.locator('.play-screen .tile').first()).toBeVisible()
  await page.waitForTimeout(500)
  // Both taps in one go, far quicker than a slide.
  await page.evaluate((cells) => {
    for (const cell of cells) {
      const el = document.querySelector(`.play-screen .tile[data-cell="${cell}"]`)!
      const r = el.getBoundingClientRect()
      for (const type of ['pointerdown', 'pointerup']) el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, isPrimary: true, clientX: r.x + 5, clientY: r.y + 5 }))
    }
  }, level.solution.slice(0, 2))
  await expect(page.locator('[data-moves]')).toHaveText('2')
})

test('no text under 11 px in an 800×450 frame', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 450 })
  const small = () =>
    page.evaluate(() => {
      const out: string[] = []
      for (const e of document.querySelectorAll<HTMLElement>('#app *')) {
        if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())) continue
        if (!e.getBoundingClientRect().width || e.closest('.sr') || getComputedStyle(e).display === 'none') continue
        if (parseFloat(getComputedStyle(e).fontSize) < 11) out.push(`${e.className} "${e.textContent}"`)
      }
      return out
    })
  await seed(page, save({ stars: cleared(allIds.slice(0, 45)) }))
  expect(await small()).toEqual([])
  await page.locator('.btn.play').click()
  expect(await small()).toEqual([])
  await page.locator('[data-action="pause"]').click()
  expect(await small()).toEqual([])
  await page.locator('[data-action="home"]').click()
  await page.locator('.roundbtn[data-action="levels"]').click()
  expect(await small()).toEqual([])
  await page.locator('[data-action="home"]').click()
  await page.locator('[data-action="collection"]').click()
  expect(await small()).toEqual([])
})

test('an unfinished level goes on after a reload and after the title screen', async ({ page }) => {
  const level = all[45]
  await seed(page, save({ stars: cleared(allIds.slice(0, 45)) }))
  await page.locator('.btn.play').click()
  for (const [i, cell] of level.solution.slice(0, 4).entries()) {
    await page.locator(`.play-screen .tile[data-cell="${cell}"]`).click()
    await expect(page.locator('[data-moves]')).toHaveText(new RegExp(`^${i + 1}(/|$)`))
  }
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('lockstone.save.v1')!).run?.actions.length)).toBe(4)
  await page.reload()
  await page.locator('.btn.play').click()
  await expect(page.locator('[data-moves]')).toHaveText(/^4(\/|$)/)
  await page.locator('.ctl[data-action="undo"]').click()
  await expect(page.locator('[data-moves]')).toHaveText(/^3(\/|$)/)
  await page.locator('[data-action="pause"]').click()
  await page.locator('[data-action="home"]').click()
  await page.locator('.btn.play').click()
  await expect(page.locator('[data-moves]')).toHaveText(/^3(\/|$)/)
  await solve(page, level, 3)
  await expect(page.locator('.sheet h2')).toHaveText('Locked in')
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('lockstone.save.v1')!).run)).toBeNull()
})

test('the stars in the HUD go out as moves pass each target', async ({ page }) => {
  const at = all.findIndex((l) => l.mode === 'journey' && l.solution.length === 1)
  await seed(page, save({ stars: cleared(allIds.slice(0, 3)) }))
  expect(at).toBe(0)
  await page.locator('.btn.play').click()
  const level = all[3]
  // Back and forth with the first tile, which locks nothing.
  const first = level.solution[0]
  const rows = level.rows.join('')
  const gap = rows.indexOf('_')
  for (let k = 0; k <= level.par!; k++) {
    await page.locator(`.play-screen .tile[data-cell="${k % 2 ? gap : first}"]`).click()
    await expect(page.locator('[data-moves]')).toHaveText(String(k + 1))
    await expect(page.locator('[data-goal-stars] .star.on')).toHaveCount(k + 1 <= level.par! ? 3 : 2)
  }
  await expect(page.locator('[data-goal]')).toContainText('2★ at')
})
