// The ten harbours of the voyage: one place per campaign chapter. Each has its own sky, sea and tray wood
// (tokens.css, [data-place]) and a silhouette on the horizon, drawn here as plain shapes (own drawings, no images).

const rect = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}z`
const poly = (...points: number[]) => `M${points.join(' ')}z`
const crane = (x: number) => rect(x, 14, 4, 46) + rect(x + 14, 17, 3, 43) + rect(x - 14, 14, 62, 3) + poly(x + 3, 14, x + 6, 4, x + 34, 14) + rect(x + 38, 17, 1.5, 14) + rect(x + 32, 31, 14, 7)
const boxes = (x: number, rows: readonly number[]) => rows.map((n, y) => Array.from({ length: n }, (_, k) => rect(x + k * 19 + y * 5, 53 - y * 8, 18, 7)).join('')).join('')
const palm = (x: number, y: number) => poly(x, 56, x + 4, y, x + 7, y, x + 6, 56) + [[-22, 8], [-15, -5], [2, -10], [18, -6], [26, 7]].map(([dx, dy]) => `M${x + 5} ${y}Q${x + 5 + dx / 2} ${y + dy - 6} ${x + 5 + dx} ${y + dy}Q${x + 5 + dx / 2} ${y + dy + 1} ${x + 5} ${y + 3}z`).join('')
const pine = (x: number, h: number) => poly(x - h * 0.26, 60, x, 60 - h, x + h * 0.26, 60)
const tower = (x: number, y: number, w: number) => rect(x, y, w, 60 - y) + rect(x - 2, y - 5, w / 4, 6) + rect(x + w * 0.38, y - 5, w / 4, 6) + rect(x + w * 0.75 + 2, y - 5, w / 4, 6)

const SHAPES: readonly string[] = [
  // 1 Container harbour
  crane(96) + crane(500) + boxes(8, [4, 3, 1]) + boxes(166, [2, 1]) + boxes(404, [4, 2]),
  // 2 Lighthouse bay
  `M0 60Q90 28 214 60z` + poly(104, 44, 108, 14, 118, 14, 122, 44) + rect(105, 10, 16, 3) + poly(107, 10, 113, 2, 119, 10) + `M392 60Q492 30 600 52V60z` + rect(470, 34, 14, 12) + poly(467, 35, 477, 27, 487, 35),
  // 3 Railway viaduct
  rect(0, 38, 600, 4) + Array.from({ length: 19 }, (_, k) => rect(k * 33, 42, 5, 18)).join('') + rect(60, 24, 30, 12) + rect(94, 24, 30, 12) + rect(128, 24, 30, 12) + rect(162, 28, 26, 8) + rect(162, 20, 11, 9) + rect(180, 20, 4, 9) + rect(450, 24, 30, 12) + rect(484, 24, 30, 12),
  // 4 Palm island
  `M24 60Q120 42 222 60z` + palm(92, 16) + palm(134, 26) + `M408 60Q492 46 580 60z` + palm(480, 20),
  // 5 City by night
  [22, 36, 18, 46, 30, 54, 26, 40, 20, 14, 0, 0, 0, 0, 0, 0, 0, 16, 34, 24, 50, 32, 44, 20, 38, 28, 12].map((h, k) => (h ? rect(k * 22.4, 60 - h, 20, h) : '')).join('') + rect(120, 0, 2, 8),
  // 6 Shipyard
  poly(66, 60, 40, 36, 226, 36, 208, 60) + rect(150, 24, 46, 12) + rect(164, 12, 8, 12) + rect(180, 12, 8, 12) + crane(470) + rect(540, 46, 46, 14) + poly(540, 46, 563, 36, 586, 46),
  // 7 Fjord
  poly(0, 60, 0, 34, 52, 8, 118, 60) + poly(72, 60, 142, 18, 216, 60) + poly(384, 60, 456, 14, 530, 60) + poly(478, 60, 566, 2, 600, 24, 600, 60) + pine(210, 16) + pine(224, 20) + pine(238, 13) + pine(372, 18) + pine(386, 14),
  // 8 Mesa coast
  poly(0, 60, 14, 26, 104, 26, 122, 60) + poly(140, 60, 150, 40, 196, 40, 208, 60) + poly(404, 60, 418, 34, 468, 34, 480, 60) + poly(490, 60, 506, 16, 582, 16, 600, 60),
  // 9 Open sea
  poly(76, 48, 88, 60, 172, 60, 186, 48) + rect(126, 6, 3, 42) + poly(124, 10, 124, 42, 92, 42) + poly(131, 14, 131, 42, 168, 42) + rect(440, 30, 84, 6) + rect(448, 36, 4, 24) + rect(512, 36, 4, 24) + poly(466, 30, 477, 4, 481, 4, 492, 30) + rect(498, 20, 18, 10),
  // 10 Sea gate
  tower(70, 22, 26) + rect(96, 38, 84, 22) + tower(178, 14, 26) + tower(396, 14, 26) + rect(422, 38, 84, 22) + tower(504, 22, 26) + poly(190, 9, 190, -4, 208, 1, 192, 5) + poly(408, 9, 408, -4, 426, 1, 410, 5),
]

export const PLACES = SHAPES.length

/** The silhouette of a chapter's place; chapter 0 (the daily puzzle) sails in the first harbour. */
export const land = (chapter: number): string =>
  `<svg class="land" viewBox="0 -6 600 66" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><path d="${SHAPES[(Math.max(1, chapter) - 1) % PLACES]}" /></svg>`
