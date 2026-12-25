// The practice game's worlds: one look per theme (the backend's PracticeRules.Themes codes), drawn on a canvas with no
// image files. A world is a stack of parallax layers (far mountains move slower than near trees) so the scene has depth,
// plus a few animated touches (clouds, waves, aurora, twinkling stars) and drifting ambient particles.
//
// Performance: every static layer is painted ONCE onto an offscreen canvas (`build`) and then only copied each frame
// with drawImage, sliding by the camera. A frame costs a dozen image copies and a few dozen shapes, not thousands of
// rectangles, so it stays smooth on low-end phones.

export const W = 960
export const H = 540
export const GROUND = 440

export interface WorldPalette {
  /** Answer blocks: face, top/edge highlight, shadow side. */
  block: [string, string, string]
  /** Accent for borders and highlights over this world. */
  accent: string
  /** Card background over the scene. */
  card: string
  /** Robot body color. */
  robot: string
  music: 'numbers' | 'fractions' | 'science' | 'chemistry'
  /** Water (or void) in the gap the bridge crosses, and its ripple color. */
  gap: [string, string]
}

type Ctx = CanvasRenderingContext2D

/** A tileable strip painted once. `top`/`bottom` are scene y bounds; `factor` is how fast it moves with the camera. */
interface LayerDef { factor: number, span: number, top: number, bottom: number, paint: (ctx: Ctx, span: number) => void }

interface WorldDef extends WorldPalette {
  name: string
  /** Static sky, painted once at full size. */
  sky: (ctx: Ctx) => void
  /** Animated touches in front of the sky (clouds, aurora, shooting stars). */
  skyAnim?: (ctx: Ctx, t: number, cam: number) => void
  back: LayerDef[]
  /** Animated touches between the back layers and the ground (waves, boats, birds). */
  midAnim?: (ctx: Ctx, t: number, cam: number) => void
  ground: LayerDef
  groundAnim?: (ctx: Ctx, t: number, cam: number) => void
  front: LayerDef[]
  /** Drifting particles; stateless (a function of time), so nothing is stored between frames. */
  ambient: (ctx: Ctx, t: number, cam: number, density: number) => void
  /** Vignette color at the edges. */
  tint: string
}

// ---------- helpers ----------

/** Deterministic noise in [0, 1): placement that looks random but never changes between frames. */
export const rand = (seed: number) => {
  const x = Math.sin(seed * 9301.7 + 49297.3) * 233280.1
  return x - Math.floor(x)
}

const wrap = (value: number, span: number) => ((value % span) + span) % span

function gradient(ctx: Ctx, y0: number, y1: number, stops: string[]) {
  const g = ctx.createLinearGradient(0, y0, 0, y1)
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c))
  return g
}

function glow(ctx: Ctx, x: number, y: number, r: number, color: string, alpha = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.globalAlpha = alpha
  ctx.fillStyle = g
  ctx.fillRect(x - r, y - r, r * 2, r * 2)
  ctx.globalAlpha = 1
}

/** Stepped pixel hill, `size` wide on each side at `base`. */
function hill(ctx: Ctx, x: number, size: number, base: number, color: string, step = 10) {
  ctx.fillStyle = color
  for (let row = step; row <= size; row += step)
    ctx.fillRect(Math.round(x + size - row), Math.round(base - size + row - step), row * 2, step)
}

/** A hill with a lighter sunlit left edge, for a bit of volume. */
function litHill(ctx: Ctx, x: number, size: number, base: number, color: string, light: string, step = 10) {
  hill(ctx, x, size, base, color, step)
  ctx.fillStyle = light
  for (let row = step; row <= size; row += step)
    ctx.fillRect(Math.round(x + size - row), Math.round(base - size + row - step), Math.max(step, row * 0.45), step)
}

function cloud(ctx: Ctx, x: number, y: number, s: number, color: string, shade: string) {
  ctx.fillStyle = color
  ctx.fillRect(x, y + 10 * s, 90 * s, 20 * s)
  ctx.fillRect(x + 15 * s, y, 55 * s, 15 * s)
  ctx.fillRect(x + 50 * s, y + 4 * s, 30 * s, 10 * s)
  ctx.fillStyle = shade
  ctx.fillRect(x, y + 26 * s, 90 * s, 4 * s)
}

function clouds(ctx: Ctx, t: number, cam: number, color: string, shade: string, count = 4, speed = 6) {
  for (let i = 0; i < count; i++) {
    const s = 0.7 + rand(i + 3) * 0.7
    const x = wrap(rand(i) * (W + 300) - t * speed * s - cam * 0.04 * s, W + 300) - 150
    cloud(ctx, x, 30 + rand(i + 9) * 140, s, color, shade)
  }
}

function pixelTree(ctx: Ctx, x: number, base: number, size: number, leaf: string, light: string, trunk: string) {
  ctx.fillStyle = trunk
  ctx.fillRect(x - 4, base - size * 0.5, 8, size * 0.5)
  ctx.fillStyle = leaf
  ctx.fillRect(x - size * 0.45, base - size * 1.1, size * 0.9, size * 0.55)
  ctx.fillRect(x - size * 0.32, base - size * 1.32, size * 0.64, size * 0.25)
  ctx.fillStyle = light
  ctx.fillRect(x - size * 0.4, base - size * 1.05, size * 0.3, size * 0.22)
}

function pine(ctx: Ctx, x: number, base: number, size: number, leaf: string, snow?: string) {
  ctx.fillStyle = '#3e2723'
  ctx.fillRect(x - 3, base - size * 0.2, 6, size * 0.2)
  for (let r = 0; r < 4; r++) {
    const w = size * (0.25 + r * 0.17)
    const y = base - size + r * size * 0.2
    ctx.fillStyle = leaf
    ctx.fillRect(x - w / 2, y, w, size * 0.22)
    if (snow) {
      ctx.fillStyle = snow
      ctx.fillRect(x - w / 2, y, w, 4)
    }
  }
}

/** Points scattered over a tile, for ground speckles and flowers. */
function scatter(span: number, count: number, seed: number, fn: (x: number, r: number, i: number) => void) {
  for (let i = 0; i < count; i++)
    fn(Math.floor(rand(seed + i) * span), rand(seed + i * 7 + 1), i)
}

function soilGround(top: string, edge: string, soil: string, speck: string, deco?: (ctx: Ctx, span: number) => void): LayerDef {
  return {
    factor: 1,
    span: 480,
    top: GROUND,
    bottom: H,
    paint(ctx, span) {
      ctx.fillStyle = soil
      ctx.fillRect(0, GROUND, span, H - GROUND)
      ctx.fillStyle = gradient(ctx, GROUND + 15, H, ['rgba(0,0,0,0)', 'rgba(0,0,0,.28)'])
      ctx.fillRect(0, GROUND + 15, span, H - GROUND)
      ctx.fillStyle = speck
      for (let x = 0; x < span; x += 20) {
        for (let y = GROUND + 26; y < H; y += 20)
          ctx.fillRect(x + ((y / 20) % 2) * 10, y, 6, 6)
      }
      ctx.fillStyle = top
      ctx.fillRect(0, GROUND, span, 11)
      ctx.fillStyle = edge
      ctx.fillRect(0, GROUND + 11, span, 5)
      for (let x = 0; x < span; x += 12)
        ctx.fillRect(x, GROUND + 16, 6, 3 + (x % 36 === 0 ? 4 : 0))
      deco?.(ctx, span)
    },
  }
}

/** Stateless drifting particles: each one's place is a function of time. */
function motes(ctx: Ctx, t: number, cam: number, count: number, opts: { color: string | string[], size: number, rise: number, sway: number, top: number, bottom: number, depth: number, glowR?: number, blink?: boolean }) {
  const colors = Array.isArray(opts.color) ? opts.color : [opts.color]
  for (let i = 0; i < count; i++) {
    const span = opts.bottom - opts.top
    const x = wrap(rand(i) * W - cam * opts.depth * (0.6 + rand(i + 5) * 0.8) + Math.sin(t * (0.5 + rand(i + 2)) + i) * opts.sway, W)
    const y = opts.top + wrap(rand(i + 40) * span - t * opts.rise * (0.6 + rand(i + 6)), span)
    const alpha = opts.blink ? 0.35 + 0.65 * Math.abs(Math.sin(t * (1 + rand(i + 8) * 2) + i)) : 0.85
    const color = colors[i % colors.length]!
    if (opts.glowR)
      glow(ctx, x, y, opts.glowR, color, alpha * 0.35)
    ctx.globalAlpha = alpha
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x), Math.round(y), opts.size, opts.size)
  }
  ctx.globalAlpha = 1
}

function starField(ctx: Ctx, count: number, maxY: number, seed = 0) {
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = 0.35 + rand(seed + i + 11) * 0.65
    ctx.fillStyle = rand(seed + i + 4) > 0.9 ? '#ffe9a8' : '#ffffff'
    const s = rand(seed + i + 3) > 0.85 ? 3 : 2
    ctx.fillRect(Math.round(rand(seed + i) * W), Math.round(rand(seed + i + 99) * maxY), s, s)
  }
  ctx.globalAlpha = 1
}

// ---------- the worlds ----------

const meadow: WorldDef = {
  name: 'Meadow',
  block: ['#3f51b5', '#8c9eff', '#1a237e'],
  accent: '#ffca28',
  card: '#13204a',
  robot: '#f5c518',
  music: 'numbers',
  gap: ['#1e88e5', '#bbdefb'],
  tint: 'rgba(10,30,70,.38)',
  sky(ctx) {
    ctx.fillStyle = gradient(ctx, 0, GROUND, ['#2f7fe0', '#6fb6ff', '#cfe9ff'])
    ctx.fillRect(0, 0, W, GROUND + 20)
    glow(ctx, 800, 90, 220, 'rgba(255,244,190,.85)')
    ctx.fillStyle = '#fff6c9'
    ctx.beginPath()
    ctx.arc(800, 90, 38, 0, Math.PI * 2)
    ctx.fill()
  },
  skyAnim(ctx, t, cam) {
    // Slow sun rays.
    ctx.save()
    ctx.translate(800, 90)
    ctx.rotate(t * 0.05)
    ctx.fillStyle = 'rgba(255,250,220,.10)'
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4)
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(260, -26)
      ctx.lineTo(260, 26)
      ctx.fill()
    }
    ctx.restore()
    clouds(ctx, t, cam, '#ffffff', '#d6eaff', 5)
  },
  back: [
    { factor: 0.08, span: 720, top: 220, bottom: GROUND, paint(ctx) {
      litHill(ctx, 20, 170, GROUND, '#86a9dc', '#a3c2ec', 12)
      litHill(ctx, 360, 210, GROUND, '#7c9fd6', '#9dbbe8', 12)
    } },
    { factor: 0.22, span: 560, top: 280, bottom: GROUND, paint(ctx) {
      litHill(ctx, 10, 120, GROUND, '#4f8f5a', '#64a86e')
      litHill(ctx, 300, 140, GROUND, '#478752', '#5ea068')
    } },
    { factor: 0.45, span: 420, top: 300, bottom: GROUND, paint(ctx) {
      litHill(ctx, 120, 70, GROUND, '#3b7f44', '#4f9958')
      pixelTree(ctx, 60, GROUND, 90, '#2e7d32', '#43a047', '#5d4037')
      pixelTree(ctx, 300, GROUND, 70, '#33873a', '#4caf50', '#5d4037')
      pixelTree(ctx, 360, GROUND, 110, '#2b7530', '#409944', '#4e342e')
    } },
  ],
  ground: soilGround('#5cc663', '#2e7d32', '#8d5a2b', '#a86b35', (ctx, span) => {
    scatter(span, 14, 3, (x, r) => {
      ctx.fillStyle = r > 0.5 ? '#ffeb3b' : r > 0.25 ? '#ff80ab' : '#ffffff'
      ctx.fillRect(x, GROUND - 4, 4, 4)
      ctx.fillStyle = '#2e7d32'
      ctx.fillRect(x + 1, GROUND, 2, 4)
    })
  }),
  front: [
    { factor: 1.35, span: 520, top: H - 46, bottom: H, paint(ctx, span) {
      scatter(span, 6, 21, (x, r) => {
        ctx.fillStyle = '#2e7d32'
        for (let b = 0; b < 5; b++)
          ctx.fillRect(x + b * 5, H - 18 - (b % 2 ? 22 : 30) * (0.6 + r * 0.6), 4, 40)
        ctx.fillStyle = '#43a047'
        ctx.fillRect(x + 7, H - 30, 4, 30)
      })
    } },
  ],
  ambient(ctx, t, cam, d) {
    motes(ctx, t, cam, Math.round(26 * d), { color: ['#fff59d', '#ffffff'], size: 3, rise: 6, sway: 18, top: 120, bottom: GROUND, depth: 0.7, glowR: 7, blink: true })
  },
}

const ocean: WorldDef = {
  name: 'Ocean',
  block: ['#00838f', '#6ff0ff', '#004d55'],
  accent: '#80deea',
  card: '#062a40',
  robot: '#ffd54f',
  music: 'fractions',
  gap: ['#0277bd', '#b3e5fc'],
  tint: 'rgba(0,40,70,.38)',
  sky(ctx) {
    ctx.fillStyle = gradient(ctx, 0, GROUND - 110, ['#1e9be0', '#7fd0fb', '#e3f6ff'])
    ctx.fillRect(0, 0, W, GROUND)
    glow(ctx, 760, 140, 200, 'rgba(255,248,200,.9)')
    ctx.fillStyle = '#fffbe0'
    ctx.beginPath()
    ctx.arc(760, 140, 34, 0, Math.PI * 2)
    ctx.fill()
    // The sea, fixed: only its sparkles and waves move.
    ctx.fillStyle = gradient(ctx, GROUND - 120, GROUND, ['#0a7fc4', '#0569a8', '#03507f'])
    ctx.fillRect(0, GROUND - 120, W, 120)
  },
  skyAnim(ctx, t, cam) {
    clouds(ctx, t, cam, '#ffffff', '#cbeefe', 4, 5)
    // Gulls
    ctx.fillStyle = '#37474f'
    for (let i = 0; i < 3; i++) {
      const x = wrap(300 + i * 140 - t * (22 + i * 5), W + 100) - 50
      const y = 70 + i * 22 + Math.sin(t * 2 + i) * 6
      const flap = Math.floor(t * 5 + i) % 2 ? 3 : 0
      ctx.fillRect(x, y, 9, 3)
      ctx.fillRect(x + 9, y - flap, 9, 3)
    }
  },
  back: [
    { factor: 0.06, span: 900, top: GROUND - 160, bottom: GROUND - 110, paint(ctx) {
      hill(ctx, 120, 40, GROUND - 118, '#5c8fb0', 8)
      hill(ctx, 560, 55, GROUND - 118, '#4f82a5', 8)
    } },
  ],
  midAnim(ctx, t, cam) {
    // Sun glitter and wave lines, each row a little faster (nearer).
    for (let row = 0; row < 6; row++) {
      const y = GROUND - 112 + row * 18
      ctx.fillStyle = row < 2 ? 'rgba(255,255,255,.55)' : 'rgba(129,212,250,.7)'
      const speed = 10 + row * 6
      for (let x = -60; x < W + 60; x += 70)
        ctx.fillRect(wrap(x + row * 23 - t * speed - cam * (0.1 + row * 0.04), W + 120) - 60, y, 18 + row * 3, 3)
    }
    for (let i = 0; i < 14; i++) {
      const a = Math.abs(Math.sin(t * 2.4 + i * 1.7))
      ctx.globalAlpha = a
      ctx.fillStyle = '#fffde7'
      ctx.fillRect(700 + rand(i) * 140 - 70, GROUND - 108 + rand(i + 5) * 40, 4, 2)
    }
    ctx.globalAlpha = 1
    // Boat bobbing
    const bx = wrap(640 - t * 9 - cam * 0.12, W + 200) - 100
    const by = GROUND - 128 + Math.sin(t * 1.8) * 3
    ctx.fillStyle = '#6d4c41'
    ctx.fillRect(bx, by + 20, 64, 10)
    ctx.fillRect(bx + 6, by + 30, 52, 5)
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.moveTo(bx + 32, by - 24)
    ctx.lineTo(bx + 32, by + 18)
    ctx.lineTo(bx + 60, by + 18)
    ctx.fill()
    ctx.fillStyle = '#ff7043'
    ctx.fillRect(bx + 30, by - 28, 10, 6)
  },
  ground: soilGround('#ffe7a3', '#f6c66a', '#e0b27a', '#ecc898', (ctx, span) => {
    scatter(span, 6, 7, (x, r) => {
      ctx.fillStyle = r > 0.5 ? '#ff8a80' : '#fff3e0'
      ctx.fillRect(x, GROUND + 30 + r * 50, 8, 6)
      ctx.fillRect(x + 2, GROUND + 26 + r * 50, 4, 4)
    })
  }),
  front: [
    { factor: 0.35, span: 760, top: GROUND - 230, bottom: GROUND - 90, paint(ctx) {
      // Palm island on the water.
      hill(ctx, 80, 40, GROUND - 92, '#f2d38b', 8)
      ctx.fillStyle = '#795548'
      for (let i = 0; i < 9; i++)
        ctx.fillRect(116 + i * 1.5, GROUND - 98 - i * 12, 7, 13)
      ctx.fillStyle = '#2e9e48'
      ctx.fillRect(92, GROUND - 212, 60, 12)
      ctx.fillRect(84, GROUND - 202, 18, 10)
      ctx.fillRect(142, GROUND - 202, 22, 10)
      ctx.fillRect(108, GROUND - 222, 30, 10)
    } },
    { factor: 1.3, span: 600, top: H - 40, bottom: H, paint(ctx, span) {
      scatter(span, 3, 33, (x) => {
        ctx.fillStyle = '#ff7043'
        ctx.fillRect(x, H - 22, 18, 6)
        ctx.fillRect(x + 6, H - 30, 6, 22)
      })
    } },
  ],
  ambient(ctx, t, cam, d) {
    motes(ctx, t, cam, Math.round(12 * d), { color: '#ffffff', size: 2, rise: 4, sway: 30, top: 60, bottom: GROUND - 130, depth: 0.2, blink: true })
  },
}

const sunset: WorldDef = {
  name: 'Sunset Desert',
  block: ['#d84315', '#ffab91', '#7f2704'],
  accent: '#ffcc80',
  card: '#3a1a12',
  robot: '#ffe082',
  music: 'science',
  gap: ['#e64a19', '#ffccbc'],
  tint: 'rgba(60,10,30,.42)',
  sky(ctx) {
    ctx.fillStyle = gradient(ctx, 0, GROUND, ['#2b0f54', '#8e1f6b', '#ff5e57', '#ffb26b'])
    ctx.fillRect(0, 0, W, GROUND)
    starField(ctx, 40, 110, 5)
    glow(ctx, 480, GROUND - 90, 320, 'rgba(255,214,120,.75)')
    ctx.fillStyle = gradient(ctx, GROUND - 210, GROUND - 60, ['#fff59d', '#ffb74d'])
    ctx.beginPath()
    ctx.arc(480, GROUND - 70, 130, Math.PI, 0)
    ctx.fill()
    ctx.fillStyle = '#ff7a5c'
    for (let i = 0; i < 6; i++)
      ctx.fillRect(340, GROUND - 120 + i * 11, 280, 2 + i)
  },
  skyAnim(ctx, t) {
    ctx.fillStyle = '#2a0b3d'
    for (let i = 0; i < 4; i++) {
      const x = wrap(250 + i * 110 - t * (16 + i * 4), W + 100) - 50
      const y = 90 + i * 24 + Math.sin(t * 3 + i) * 5
      const flap = Math.floor(t * 4 + i) % 2 ? 3 : 0
      ctx.fillRect(x, y, 8, 3)
      ctx.fillRect(x + 8, y - flap, 8, 3)
    }
  },
  back: [
    { factor: 0.06, span: 820, top: GROUND - 170, bottom: GROUND, paint(ctx) {
      ctx.fillStyle = '#7a2e48'
      ctx.fillRect(60, GROUND - 150, 140, 150)
      ctx.fillRect(40, GROUND - 120, 180, 120)
      ctx.fillRect(520, GROUND - 110, 110, 110)
      ctx.fillRect(500, GROUND - 90, 160, 90)
      ctx.fillStyle = '#93405a'
      ctx.fillRect(60, GROUND - 150, 40, 150)
      ctx.fillRect(520, GROUND - 110, 30, 110)
    } },
    { factor: 0.2, span: 640, top: GROUND - 130, bottom: GROUND, paint(ctx) {
      litHill(ctx, 0, 120, GROUND, '#b45a2c', '#cf6f3a', 12)
      litHill(ctx, 330, 140, GROUND, '#a9532a', '#c86a36', 12)
    } },
    { factor: 0.42, span: 520, top: GROUND - 100, bottom: GROUND, paint(ctx) {
      litHill(ctx, 150, 80, GROUND, '#d9893f', '#eba158')
      for (const x of [60, 420]) {
        ctx.fillStyle = '#2e7d32'
        ctx.fillRect(x, GROUND - 74, 14, 74)
        ctx.fillRect(x - 16, GROUND - 54, 10, 24)
        ctx.fillRect(x - 16, GROUND - 34, 22, 8)
        ctx.fillRect(x + 20, GROUND - 62, 10, 26)
        ctx.fillRect(x + 8, GROUND - 40, 22, 8)
        ctx.fillStyle = '#43a047'
        ctx.fillRect(x + 2, GROUND - 74, 4, 70)
      }
    } },
  ],
  ground: soilGround('#f0b26a', '#cf8a45', '#a8642c', '#bd7a3e', (ctx, span) => {
    ctx.fillStyle = 'rgba(255,255,255,.12)'
    for (let x = 0; x < span; x += 48)
      ctx.fillRect(x, GROUND + 4, 28, 2)
  }),
  front: [
    { factor: 1.3, span: 620, top: H - 50, bottom: H, paint(ctx, span) {
      scatter(span, 3, 51, (x, r) => {
        ctx.fillStyle = '#6d3b22'
        ctx.fillRect(x, H - 26 - r * 10, 46, 30)
        ctx.fillStyle = '#8a4d2c'
        ctx.fillRect(x + 6, H - 32 - r * 10, 30, 8)
      })
    } },
  ],
  ambient(ctx, t, cam, d) {
    motes(ctx, t, cam, Math.round(22 * d), { color: ['#ffd180', '#ffab91'], size: 2, rise: -3, sway: 40, top: 200, bottom: GROUND + 60, depth: 1, blink: false })
  },
}

const snow: WorldDef = {
  name: 'Snow Peaks',
  block: ['#3949ab', '#c5cae9', '#1a237e'],
  accent: '#b2ebf2',
  card: '#0f1c3a',
  robot: '#ff7043',
  music: 'fractions',
  gap: ['#4fc3f7', '#e1f5fe'],
  tint: 'rgba(0,10,40,.5)',
  sky(ctx) {
    ctx.fillStyle = gradient(ctx, 0, GROUND, ['#061430', '#14305e', '#3a6797', '#8fb4d6'])
    ctx.fillRect(0, 0, W, GROUND)
    starField(ctx, 90, 220, 17)
    ctx.fillStyle = '#eef6ff'
    ctx.beginPath()
    ctx.arc(150, 80, 26, 0, Math.PI * 2)
    ctx.fill()
    glow(ctx, 150, 80, 90, 'rgba(220,235,255,.45)')
  },
  skyAnim(ctx, t) {
    // Aurora: three ribbons that sway.
    const ribbons: [string, number, number][] = [['rgba(102,255,178,', 70, 0], ['rgba(64,224,208,', 110, 1.7], ['rgba(186,104,255,', 50, 3.1]]
    for (const [color, y0, phase] of ribbons) {
      const g = ctx.createLinearGradient(0, y0 - 30, 0, y0 + 90)
      g.addColorStop(0, `${color}0)`)
      g.addColorStop(0.4, `${color}.35)`)
      g.addColorStop(1, `${color}0)`)
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(0, y0 + 90)
      for (let x = 0; x <= W; x += 32)
        ctx.lineTo(x, y0 + Math.sin(x * 0.008 + t * 0.6 + phase) * 26 + Math.sin(x * 0.02 + t * 1.1) * 8)
      ctx.lineTo(W, y0 + 90)
      ctx.fill()
    }
  },
  back: [
    { factor: 0.06, span: 840, top: GROUND - 280, bottom: GROUND, paint(ctx) {
      for (const [x, s] of [[-40, 240], [380, 280]] as [number, number][]) {
        litHill(ctx, x, s, GROUND, '#4b6a92', '#6d8fb8', 12)
        hill(ctx, x + s * 0.68, s * 0.32, GROUND - s * 0.68, '#f3f8ff', 12)
      }
    } },
    { factor: 0.2, span: 600, top: GROUND - 200, bottom: GROUND, paint(ctx) {
      for (const [x, s] of [[30, 170], [330, 140]] as [number, number][]) {
        litHill(ctx, x, s, GROUND, '#5d7f9f', '#86a7c4', 10)
        hill(ctx, x + s * 0.7, s * 0.3, GROUND - s * 0.7, '#ffffff', 10)
      }
    } },
    { factor: 0.45, span: 440, top: GROUND - 120, bottom: GROUND, paint(ctx) {
      for (const [x, s] of [[40, 100], [110, 80], [260, 115], [370, 90]] as [number, number][])
        pine(ctx, x, GROUND, s, '#1b4d3e', '#ffffff')
    } },
  ],
  ground: soilGround('#ffffff', '#cfe0f2', '#9fb6cf', '#b8cbe0', (ctx, span) => {
    ctx.fillStyle = 'rgba(120,160,210,.35)'
    for (let x = 0; x < span; x += 60)
      ctx.fillRect(x + 10, GROUND + 3, 30, 3)
  }),
  front: [
    { factor: 1.3, span: 580, top: H - 44, bottom: H, paint(ctx, span) {
      scatter(span, 3, 61, (x) => {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(x, H - 28, 60, 28)
        ctx.fillRect(x + 10, H - 38, 40, 12)
        ctx.fillStyle = '#d8e6f5'
        ctx.fillRect(x, H - 10, 60, 10)
      })
    } },
  ],
  ambient(ctx, t, cam, d) {
    motes(ctx, t, cam, Math.round(60 * d), { color: '#ffffff', size: 3, rise: -30, sway: 14, top: 0, bottom: H, depth: 0.9 })
  },
}

const space: WorldDef = {
  name: 'Deep Space',
  block: ['#6a1b9a', '#e1bee7', '#2a0a3d'],
  accent: '#b388ff',
  card: '#140b2b',
  robot: '#e0e0e0',
  music: 'science',
  gap: ['#12002b', '#7c4dff'],
  tint: 'rgba(0,0,10,.55)',
  sky(ctx) {
    ctx.fillStyle = gradient(ctx, 0, GROUND, ['#04010d', '#120a35', '#2a1559'])
    ctx.fillRect(0, 0, W, GROUND)
    glow(ctx, 260, 160, 260, 'rgba(156,39,176,.35)')
    glow(ctx, 620, 90, 220, 'rgba(0,188,212,.22)')
    glow(ctx, 450, 260, 200, 'rgba(255,64,129,.15)')
    starField(ctx, 160, GROUND - 40, 31)
    // Ringed planet
    ctx.fillStyle = gradient(ctx, 70, 170, ['#ffb08a', '#e0684b'])
    ctx.beginPath()
    ctx.arc(770, 120, 54, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,.18)'
    ctx.fillRect(720, 104, 100, 7)
    ctx.fillRect(724, 128, 92, 5)
    ctx.strokeStyle = 'rgba(255,224,178,.9)'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.ellipse(770, 120, 96, 18, -0.25, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#b0bec5'
    ctx.beginPath()
    ctx.arc(150, 80, 20, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#90a4ae'
    ctx.fillRect(140, 72, 8, 6)
    ctx.fillRect(156, 88, 6, 5)
  },
  skyAnim(ctx, t) {
    // Twinkles over the cached stars
    for (let i = 0; i < 24; i++) {
      ctx.globalAlpha = Math.abs(Math.sin(t * (1 + rand(i) * 2) + i))
      ctx.fillStyle = '#ffffff'
      const x = rand(i + 300) * W
      const y = rand(i + 400) * (GROUND - 60)
      ctx.fillRect(x - 1, y, 3, 1)
      ctx.fillRect(x, y - 1, 1, 3)
    }
    ctx.globalAlpha = 1
    const phase = (t % 7) / 1.1
    if (phase < 1) {
      const x = 900 - phase * 520
      const y = 40 + phase * 170
      const g = ctx.createLinearGradient(x, y, x + 90, y - 34)
      g.addColorStop(0, '#ffffff')
      g.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.strokeStyle = g
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + 90, y - 34)
      ctx.stroke()
    }
  },
  back: [
    { factor: 0.08, span: 760, top: GROUND - 120, bottom: GROUND, paint(ctx) {
      litHill(ctx, 40, 90, GROUND, '#3b1f7a', '#4a2a92')
      litHill(ctx, 400, 120, GROUND, '#33196c', '#432483')
    } },
    { factor: 0.4, span: 520, top: GROUND - 110, bottom: GROUND, paint(ctx) {
      for (const [x, s, c] of [[80, 70, '#00e5ff'], [300, 50, '#ea80fc'], [430, 90, '#00e5ff']] as [number, number, string][]) {
        glow(ctx, x, GROUND - s * 0.5, s, c, 0.35)
        ctx.fillStyle = c
        ctx.beginPath()
        ctx.moveTo(x, GROUND - s)
        ctx.lineTo(x + s * 0.22, GROUND)
        ctx.lineTo(x - s * 0.22, GROUND)
        ctx.fill()
        ctx.fillStyle = 'rgba(255,255,255,.55)'
        ctx.fillRect(x - 2, GROUND - s * 0.8, 3, s * 0.5)
      }
    } },
  ],
  ground: {
    factor: 1,
    span: 420,
    top: GROUND,
    bottom: H,
    paint(ctx, span) {
      ctx.fillStyle = gradient(ctx, GROUND, H, ['#7e57c2', '#4527a0', '#2a1563'])
      ctx.fillRect(0, GROUND, span, H - GROUND)
      ctx.fillStyle = '#b39ddb'
      ctx.fillRect(0, GROUND, span, 5)
      ctx.fillStyle = 'rgba(20,0,60,.6)'
      for (const [x, y, r] of [[60, 40, 22], [210, 70, 14], [330, 36, 18], [140, 86, 10]] as [number, number, number][]) {
        ctx.beginPath()
        ctx.ellipse(x, GROUND + y, r, r * 0.38, 0, 0, Math.PI * 2)
        ctx.fill()
      }
    },
  },
  front: [
    { factor: 1.35, span: 640, top: H - 70, bottom: H, paint(ctx, span) {
      scatter(span, 2, 71, (x) => {
        glow(ctx, x + 12, H - 30, 40, '#00e5ff', 0.4)
        ctx.fillStyle = '#18ffff'
        ctx.beginPath()
        ctx.moveTo(x + 12, H - 66)
        ctx.lineTo(x + 26, H)
        ctx.lineTo(x - 2, H)
        ctx.fill()
      })
    } },
  ],
  ambient(ctx, t, cam, d) {
    motes(ctx, t, cam, Math.round(18 * d), { color: ['#80d8ff', '#ea80fc'], size: 2, rise: 8, sway: 20, top: 140, bottom: H, depth: 0.8, glowR: 6, blink: true })
  },
}

const neon: WorldDef = {
  name: 'Neon City',
  block: ['#1a0f3d', '#00e5ff', '#ff00e5'],
  accent: '#00e5ff',
  card: '#0b0a20',
  robot: '#00e5ff',
  music: 'chemistry',
  gap: ['#12002e', '#ff00e5'],
  tint: 'rgba(10,0,30,.55)',
  sky(ctx) {
    ctx.fillStyle = gradient(ctx, 0, GROUND, ['#07001a', '#2a0845', '#7b1162', '#c2185b'])
    ctx.fillRect(0, 0, W, GROUND)
    starField(ctx, 50, 160, 41)
    glow(ctx, 480, GROUND - 170, 260, 'rgba(255,64,129,.5)')
    ctx.fillStyle = gradient(ctx, GROUND - 280, GROUND - 160, ['#ffee58', '#ff4081'])
    ctx.beginPath()
    ctx.arc(480, GROUND - 170, 110, Math.PI, 0)
    ctx.fill()
    ctx.fillStyle = '#4a0b4f'
    for (let i = 0; i < 7; i++)
      ctx.fillRect(360, GROUND - 250 + i * 13, 240, 2 + i)
  },
  back: [
    { factor: 0.08, span: 960, top: GROUND - 240, bottom: GROUND, paint(ctx, span) {
      let x = 0
      let i = 0
      while (x < span) {
        const bw = 50 + rand(i) * 60
        const bh = 90 + rand(i + 1) * 150
        ctx.fillStyle = '#1a0636'
        ctx.fillRect(x, GROUND - bh, bw - 4, bh)
        x += bw
        i++
      }
    } },
    { factor: 0.28, span: 760, top: GROUND - 280, bottom: GROUND, paint(ctx, span) {
      let x = 0
      let i = 50
      while (x < span - 40) {
        const bw = 60 + rand(i) * 70
        const bh = 120 + rand(i + 1) * 150
        ctx.fillStyle = '#100524'
        ctx.fillRect(x, GROUND - bh, bw - 8, bh)
        ctx.fillStyle = rand(i + 2) > 0.5 ? '#ff00e5' : '#00e5ff'
        ctx.fillRect(x, GROUND - bh, bw - 8, 2)
        for (let wy = GROUND - bh + 12; wy < GROUND - 10; wy += 16) {
          for (let wx = x + 7; wx < x + bw - 15; wx += 13) {
            const r = rand(wx * 3.1 + wy)
            ctx.fillStyle = r > 0.55 ? (r > 0.8 ? '#ffea00' : '#00e5ff') : '#24104a'
            ctx.fillRect(wx, wy, 6, 8)
          }
        }
        x += bw
        i += 3
      }
    } },
  ],
  midAnim(ctx, t, cam) {
    // Blinking antenna lights on the near skyline.
    for (let i = 0; i < 6; i++) {
      if (Math.floor(t * 1.5 + i) % 2)
        continue
      const x = wrap(i * 150 + 40 - cam * 0.28, W)
      glow(ctx, x, 120 + (i % 3) * 30, 10, '#ff1744', 0.9)
    }
  },
  ground: {
    factor: 1,
    span: 480,
    top: GROUND,
    bottom: H,
    paint(ctx, span) {
      ctx.fillStyle = gradient(ctx, GROUND, H, ['#2a0845', '#07001a'])
      ctx.fillRect(0, GROUND, span, H - GROUND)
    },
  },
  groundAnim(ctx, t, cam) {
    // Synthwave grid rushing toward the viewer as the camera moves.
    ctx.strokeStyle = 'rgba(255,0,229,.8)'
    ctx.lineWidth = 2
    const depth = (cam * 0.02 + t * 0.15) % 1
    for (let i = 0; i < 9; i++) {
      const p = (i + depth) / 9
      const y = GROUND + (H - GROUND) * p * p
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(W, y)
      ctx.stroke()
    }
    ctx.strokeStyle = 'rgba(0,229,255,.7)'
    const shift = wrap(cam, 80)
    for (let x = -800; x < W + 800; x += 80) {
      ctx.beginPath()
      ctx.moveTo(480 + (x - shift - 480) * 0.25, GROUND)
      ctx.lineTo(x - shift, H)
      ctx.stroke()
    }
    ctx.fillStyle = '#ff00e5'
    ctx.fillRect(0, GROUND, W, 3)
  },
  front: [],
  ambient(ctx, t, cam, d) {
    ctx.fillStyle = 'rgba(0,229,255,.35)'
    const n = Math.round(40 * d)
    for (let i = 0; i < n; i++) {
      const x = wrap(rand(i) * W - cam * 0.9, W)
      const y = wrap(rand(i + 7) * H + t * (420 + rand(i + 3) * 200), H)
      ctx.fillRect(x, y, 1, 14)
    }
  },
}

const candy: WorldDef = {
  name: 'Candy Land',
  block: ['#ec407a', '#ffc1e3', '#880e4f'],
  accent: '#f48fb1',
  card: '#4a1030',
  robot: '#81d4fa',
  music: 'numbers',
  gap: ['#ce93d8', '#f3e5f5'],
  tint: 'rgba(80,10,60,.3)',
  sky(ctx) {
    ctx.fillStyle = gradient(ctx, 0, GROUND, ['#ffb3d9', '#ffd6ec', '#fff3e0'])
    ctx.fillRect(0, 0, W, GROUND)
    glow(ctx, 160, 90, 180, 'rgba(255,255,255,.8)')
    // Rainbow
    const bands = ['#ff8a80', '#ffd180', '#ffff8d', '#b9f6ca', '#80d8ff', '#ea80fc']
    bands.forEach((c, i) => {
      ctx.strokeStyle = c
      ctx.globalAlpha = 0.55
      ctx.lineWidth = 9
      ctx.beginPath()
      ctx.arc(620, GROUND, 300 - i * 9, Math.PI, 0)
      ctx.stroke()
    })
    ctx.globalAlpha = 1
  },
  skyAnim(ctx, t, cam) {
    clouds(ctx, t, cam, '#ffffff', '#ffc1e3', 4, 5)
  },
  back: [
    { factor: 0.14, span: 700, top: GROUND - 160, bottom: GROUND, paint(ctx) {
      litHill(ctx, 20, 120, GROUND, '#ffccbc', '#ffe0d6')
      litHill(ctx, 360, 150, GROUND, '#b2ebf2', '#d6f7fb')
    } },
    { factor: 0.32, span: 560, top: GROUND - 130, bottom: GROUND, paint(ctx) {
      litHill(ctx, 80, 100, GROUND, '#dcedc8', '#eef7e4')
      // Drips of icing on its top
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(150, GROUND - 100, 60, 10)
      ctx.fillRect(160, GROUND - 90, 8, 14)
      ctx.fillRect(190, GROUND - 90, 8, 10)
      litHill(ctx, 340, 80, GROUND, '#f8bbd0', '#ffd9e6')
    } },
    { factor: 0.55, span: 480, top: GROUND - 180, bottom: GROUND, paint(ctx) {
      for (const [x, c] of [[90, '#e91e63'], [330, '#7e57c2']] as [number, string][]) {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(x - 3, GROUND - 120, 6, 120)
        ctx.fillStyle = c
        ctx.beginPath()
        ctx.arc(x, GROUND - 140, 32, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#ffffff'
        ctx.lineWidth = 5
        ctx.beginPath()
        for (let a = 0; a < Math.PI * 5; a += 0.3)
          ctx.lineTo(x + Math.cos(a) * a * 1.9, GROUND - 140 + Math.sin(a) * a * 1.9)
        ctx.stroke()
      }
    } },
  ],
  ground: {
    factor: 1,
    span: 480,
    top: GROUND,
    bottom: H,
    paint(ctx, span) {
      ctx.fillStyle = gradient(ctx, GROUND, H, ['#a1887f', '#6d4c41'])
      ctx.fillRect(0, GROUND, span, H - GROUND)
      ctx.fillStyle = '#5d4037'
      for (let x = 0; x < span; x += 40) {
        for (let y = GROUND + 36; y < H; y += 30)
          ctx.fillRect(x + ((y / 30) % 2) * 20, y, 18, 4)
      }
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, GROUND, span, 12)
      for (let x = 0; x < span; x += 24)
        ctx.fillRect(x, GROUND + 12, 10, 6 + (Math.floor(x / 24) % 3) * 5)
      const sprinkle = ['#e91e63', '#03a9f4', '#ffeb3b', '#8bc34a']
      scatter(span, 20, 81, (x, r, i) => {
        ctx.fillStyle = sprinkle[i % 4]!
        ctx.fillRect(x, GROUND + 2 + r * 6, 7, 3)
      })
    },
  },
  front: [
    { factor: 1.3, span: 560, top: H - 50, bottom: H, paint(ctx, span) {
      const colors = ['#ff5252', '#69f0ae', '#ffd740']
      scatter(span, 3, 91, (x, _r, i) => {
        ctx.fillStyle = colors[i % 3]!
        ctx.beginPath()
        ctx.arc(x + 20, H - 8, 26, Math.PI, 0)
        ctx.fill()
        ctx.fillStyle = 'rgba(255,255,255,.5)'
        ctx.fillRect(x + 8, H - 26, 8, 6)
      })
    } },
  ],
  ambient(ctx, t, cam, d) {
    motes(ctx, t, cam, Math.round(26 * d), { color: ['#e91e63', '#03a9f4', '#ffeb3b', '#8bc34a'], size: 4, rise: -22, sway: 16, top: 0, bottom: GROUND, depth: 0.6 })
  },
}

const WORLDS: Record<string, WorldDef> = { meadow, ocean, sunset, snow, space, neon, candy }

export const worldFor = (code: string | null | undefined): WorldPalette & { name: string } => WORLDS[code ?? ''] ?? meadow

// ---------- the renderer ----------

interface BuiltLayer { def: LayerDef, canvas: HTMLCanvasElement }
interface Built { def: WorldDef, sky: HTMLCanvasElement, back: BuiltLayer[], ground: BuiltLayer, front: BuiltLayer[], vignette: HTMLCanvasElement }

const built = new Map<string, Built>()

function offscreen(width: number, height: number, paint: (ctx: Ctx) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.ceil(width))
  canvas.height = Math.max(1, Math.ceil(height))
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingEnabled = false
  paint(ctx)
  return canvas
}

function buildLayer(def: LayerDef): BuiltLayer {
  return {
    def,
    canvas: offscreen(def.span, def.bottom - def.top, (ctx) => {
      ctx.translate(0, -def.top)
      def.paint(ctx, def.span)
    }),
  }
}

/** Paints a world's static layers once; later calls reuse them. */
function build(code: string): Built {
  const key = WORLDS[code] ? code : 'meadow'
  let world = built.get(key)
  if (!world) {
    const def = WORLDS[key]!
    world = {
      def,
      sky: offscreen(W, GROUND + 20, def.sky),
      back: def.back.map(buildLayer),
      ground: buildLayer(def.ground),
      front: def.front.map(buildLayer),
      vignette: offscreen(W, H, (ctx) => {
        const g = ctx.createRadialGradient(W / 2, H * 0.45, H * 0.35, W / 2, H * 0.45, W * 0.7)
        g.addColorStop(0, 'rgba(0,0,0,0)')
        g.addColorStop(1, def.tint)
        ctx.fillStyle = g
        ctx.fillRect(0, 0, W, H)
      }),
    }
    built.set(key, world)
  }
  return world
}

function drawLayer(ctx: Ctx, layer: BuiltLayer, cam: number) {
  const span = layer.def.span
  for (let x = -wrap(cam * layer.def.factor, span); x < W; x += span)
    ctx.drawImage(layer.canvas, Math.round(x), layer.def.top)
}

/** Sky, far scenery and ground: everything behind the robot. */
export function drawWorldBack(ctx: Ctx, code: string, t: number, cam: number) {
  const world = build(code)
  ctx.drawImage(world.sky, 0, 0)
  world.def.skyAnim?.(ctx, t, cam)
  for (const layer of world.back)
    drawLayer(ctx, layer, cam)
  world.def.midAnim?.(ctx, t, cam)
  drawLayer(ctx, world.ground, cam)
  world.def.groundAnim?.(ctx, t, cam)
}

/** Near scenery, drifting particles and the vignette: everything in front of the robot. */
export function drawWorldFront(ctx: Ctx, code: string, t: number, cam: number, density = 1) {
  const world = build(code)
  for (const layer of world.front)
    drawLayer(ctx, layer, cam)
  if (density > 0)
    world.def.ambient(ctx, t, cam, density)
  ctx.drawImage(world.vignette, 0, 0)
}

/** Drops cached layers (e.g. when leaving the game), freeing their memory. */
export function releaseWorlds() {
  built.clear()
}
