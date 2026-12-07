// The practice game's worlds: one look per theme (the backend's PracticeRules.Themes codes), drawn on a plain canvas with
// no image files. Each world paints the sky, the far scenery and the ground; the game draws blocks, robot and coins on top.
// A world has depth (2.5D): far layers drift slower than near ones.

export interface WorldPalette {
  /** Answer blocks: face, top/left highlight, shadow. */
  block: [string, string, string]
  /** Text color on the HUD chips and cards. */
  accent: string
  /** Card background over the scene. */
  card: string
  /** Robot body color; the rest of the robot stays the same. */
  robot: string
  music: 'numbers' | 'fractions' | 'science' | 'chemistry'
}

export interface World extends WorldPalette {
  /** Paints everything behind the blocks. `t` is seconds since start, for animation. */
  background: (ctx: CanvasRenderingContext2D, t: number, w: number, h: number, ground: number) => void
  /** Paints the ground between x `from` and `to`. */
  ground: (ctx: CanvasRenderingContext2D, from: number, to: number, ground: number, h: number) => void
  /** Water (or lava, or void) in the gap the bridge crosses. */
  gap: [string, string]
}

const rand = (seed: number) => {
  const x = Math.sin(seed * 9301 + 49297) * 233280
  return x - Math.floor(x)
}

function sky(ctx: CanvasRenderingContext2D, w: number, ground: number, stops: string[]) {
  const g = ctx.createLinearGradient(0, 0, 0, ground)
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, ground + 20)
}

/** Pixel hills: narrow at the top, `size` wide on each side at the ground. */
function hill(ctx: CanvasRenderingContext2D, x: number, size: number, ground: number, color: string, step = 10) {
  ctx.fillStyle = color
  for (let row = step; row <= size; row += step)
    ctx.fillRect(x + size - row, ground - size + row - step, row * 2, step)
}

function cloud(ctx: CanvasRenderingContext2D, x: number, y: number, color = '#ffffff', shade = '#d9ecff') {
  ctx.fillStyle = color
  ctx.fillRect(x, y + 10, 90, 20)
  ctx.fillRect(x + 15, y, 55, 15)
  ctx.fillStyle = shade
  ctx.fillRect(x, y + 26, 90, 4)
}

/** Repeating layer drifting left at `speed` px/s. */
const drift = (t: number, speed: number, base: number, w: number) => ((base - t * speed) % (w + 200) + w + 200) % (w + 200) - 100

function grassGround(top: string, edge: string, soil: string, speck: string) {
  return (ctx: CanvasRenderingContext2D, from: number, to: number, ground: number, h: number) => {
    ctx.fillStyle = top
    ctx.fillRect(from, ground, to - from, 10)
    ctx.fillStyle = edge
    ctx.fillRect(from, ground + 10, to - from, 5)
    ctx.fillStyle = soil
    ctx.fillRect(from, ground + 15, to - from, h - ground)
    ctx.fillStyle = speck
    for (let x = from - (from % 20); x < to; x += 20) {
      for (let y = ground + 25; y < h; y += 20)
        ctx.fillRect(x + ((y / 20) % 2) * 10, y, 6, 6)
    }
  }
}

function stars(ctx: CanvasRenderingContext2D, t: number, w: number, ground: number, count: number) {
  for (let i = 0; i < count; i++) {
    const x = rand(i) * w
    const y = rand(i + 99) * (ground - 40)
    const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(t * (0.5 + rand(i + 7)) + i))
    ctx.globalAlpha = twinkle
    ctx.fillStyle = '#ffffff'
    const s = rand(i + 3) > 0.85 ? 3 : 2
    ctx.fillRect(Math.round(x), Math.round(y), s, s)
  }
  ctx.globalAlpha = 1
}

export const WORLDS: Record<string, World> = {
  meadow: {
    block: ['#3949ab', '#7986cb', '#1a237e'],
    accent: '#ffca28',
    card: '#0f1b3d',
    robot: '#f5c518',
    music: 'numbers',
    gap: ['#1e88e5', '#90caf9'],
    background(ctx, t, w, h, ground) {
      sky(ctx, w, ground, ['#3b8eea', '#8cc8ff'])
      cloud(ctx, drift(t, 6, 120, w), 70)
      cloud(ctx, drift(t, 4, 520, w), 130)
      cloud(ctx, drift(t, 3, 820, w), 40)
      hill(ctx, 40, 90, ground, '#2f6fb5')
      hill(ctx, 380, 120, ground, '#2a64a6')
      hill(ctx, 700, 80, ground, '#2f6fb5')
      hill(ctx, 180, 60, ground, '#3f8f4a')
      hill(ctx, 560, 50, ground, '#3f8f4a')
    },
    ground: grassGround('#4caf50', '#2e7d32', '#8d5a2b', '#a86b35'),
  },

  ocean: {
    block: ['#00838f', '#4dd0e1', '#004d55'],
    accent: '#80deea',
    card: '#06283d',
    robot: '#ffd54f',
    music: 'fractions',
    gap: ['#0277bd', '#81d4fa'],
    background(ctx, t, w, h, ground) {
      sky(ctx, w, ground, ['#4fc3f7', '#b3e5fc', '#e1f5fe'])
      // Sun
      ctx.fillStyle = '#fff59d'
      ctx.fillRect(780, 60, 60, 60)
      ctx.fillStyle = '#fff176'
      ctx.fillRect(790, 70, 40, 40)
      cloud(ctx, drift(t, 5, 200, w), 60)
      cloud(ctx, drift(t, 3, 600, w), 110)
      // Sea with moving wave lines, an island, a sailing boat.
      ctx.fillStyle = '#0288d1'
      ctx.fillRect(0, ground - 110, w, 110)
      ctx.fillStyle = '#4fc3f7'
      for (let row = 0; row < 5; row++) {
        const y = ground - 100 + row * 20
        for (let x = -40; x < w + 40; x += 60)
          ctx.fillRect(x + ((t * (12 + row * 4)) % 60), y, 24, 3)
      }
      hill(ctx, 120, 50, ground - 60, '#ffe082')
      ctx.fillStyle = '#6d4c41'
      ctx.fillRect(165, ground - 150, 8, 50)
      ctx.fillStyle = '#43a047'
      ctx.fillRect(145, ground - 160, 48, 12)
      const bx = drift(t, 14, 700, w)
      const by = ground - 120 + Math.sin(t * 2) * 3
      ctx.fillStyle = '#5d4037'
      ctx.fillRect(bx, by + 20, 60, 10)
      ctx.fillStyle = '#ffffff'
      ctx.beginPath()
      ctx.moveTo(bx + 30, by - 20)
      ctx.lineTo(bx + 30, by + 18)
      ctx.lineTo(bx + 56, by + 18)
      ctx.fill()
    },
    ground: grassGround('#ffe082', '#ffca28', '#d7a86e', '#e8c08a'),
  },

  sunset: {
    block: ['#d84315', '#ffab91', '#7f2704'],
    accent: '#ffcc80',
    card: '#3e1f0d',
    robot: '#ffe082',
    music: 'science',
    gap: ['#ff7043', '#ffccbc'],
    background(ctx, t, w, h, ground) {
      sky(ctx, w, ground, ['#4a148c', '#d81b60', '#ff7043', '#ffcc80'])
      // A big setting sun with stripes.
      ctx.fillStyle = '#ffeb3b'
      ctx.beginPath()
      ctx.arc(480, ground - 70, 110, Math.PI, 0)
      ctx.fill()
      ctx.fillStyle = '#ff8a65'
      for (let i = 0; i < 5; i++)
        ctx.fillRect(360, ground - 60 + i * 12 - 50, 240, 4)
      // Dunes, far to near.
      hill(ctx, -40, 120, ground, '#bf6b2f', 12)
      hill(ctx, 520, 140, ground, '#bf6b2f', 12)
      hill(ctx, 200, 90, ground, '#d9893f', 10)
      hill(ctx, 720, 70, ground, '#d9893f', 10)
      // Cacti
      for (const x of [110, 640, 900]) {
        ctx.fillStyle = '#2e7d32'
        ctx.fillRect(x, ground - 70, 14, 70)
        ctx.fillRect(x - 16, ground - 50, 10, 24)
        ctx.fillRect(x - 16, ground - 30, 22, 8)
        ctx.fillRect(x + 20, ground - 58, 10, 26)
        ctx.fillRect(x + 8, ground - 36, 22, 8)
      }
      // Birds
      ctx.fillStyle = '#311b92'
      for (let i = 0; i < 3; i++) {
        const x = drift(t, 18 + i * 4, 300 + i * 90, w)
        const y = 80 + i * 25 + Math.sin(t * 3 + i) * 4
        ctx.fillRect(x, y, 8, 3)
        ctx.fillRect(x + 8, y - 3 + (Math.floor(t * 4 + i) % 2) * 3, 8, 3)
      }
    },
    ground: grassGround('#e6a15c', '#c97f3a', '#a0602a', '#b8743a'),
  },

  snow: {
    block: ['#5c6bc0', '#c5cae9', '#283593'],
    accent: '#e3f2fd',
    card: '#1a2340',
    robot: '#ff7043',
    music: 'fractions',
    gap: ['#81d4fa', '#e1f5fe'],
    background(ctx, t, w, h, ground) {
      sky(ctx, w, ground, ['#90a4ae', '#cfd8dc', '#eceff1'])
      // Peaks with snow caps.
      const peak = (x: number, size: number, rock: string) => {
        hill(ctx, x, size, ground, rock, 10)
        hill(ctx, x + size * 0.65, size * 0.35, ground - size * 0.65, '#ffffff', 10)
      }
      peak(-60, 200, '#78909c')
      peak(300, 260, '#607d8b')
      peak(640, 210, '#78909c')
      // Pines
      for (const x of [80, 230, 560, 820]) {
        ctx.fillStyle = '#1b5e20'
        for (let r = 0; r < 4; r++)
          ctx.fillRect(x - 6 - r * 6, ground - 80 + r * 16, 12 + r * 12, 16)
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(x - 6, ground - 80, 12, 4)
        ctx.fillStyle = '#4e342e'
        ctx.fillRect(x - 3, ground - 16, 6, 16)
      }
      // Falling snow
      ctx.fillStyle = '#ffffff'
      for (let i = 0; i < 70; i++) {
        const x = (rand(i) * w + Math.sin(t + i) * 12 + t * 8) % w
        const y = (rand(i + 50) * ground + t * (25 + rand(i + 9) * 25)) % ground
        ctx.fillRect(x, y, 3, 3)
      }
    },
    ground: grassGround('#ffffff', '#cfd8dc', '#90a4ae', '#b0bec5'),
  },

  space: {
    block: ['#6a1b9a', '#ce93d8', '#2a0a3d'],
    accent: '#b388ff',
    card: '#120a24',
    robot: '#e0e0e0',
    music: 'science',
    gap: ['#1a0033', '#7c4dff'],
    background(ctx, t, w, h, ground) {
      sky(ctx, w, ground, ['#05010f', '#1a0b3d', '#311b62'])
      stars(ctx, t, w, ground, 120)
      // Ringed planet
      ctx.fillStyle = '#ff8a65'
      ctx.beginPath()
      ctx.arc(760, 120, 52, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#ffab91'
      ctx.fillRect(712, 104, 96, 8)
      ctx.fillRect(716, 128, 88, 6)
      ctx.strokeStyle = '#ffe0b2'
      ctx.lineWidth = 5
      ctx.beginPath()
      ctx.ellipse(760, 120, 92, 18, -0.25, 0, Math.PI * 2)
      ctx.stroke()
      // Small moon
      ctx.fillStyle = '#b0bec5'
      ctx.beginPath()
      ctx.arc(170, 90, 22, 0, Math.PI * 2)
      ctx.fill()
      // Shooting star every few seconds
      const phase = (t % 6) / 1.2
      if (phase < 1) {
        const x = 900 - phase * 500
        const y = 40 + phase * 160
        const g = ctx.createLinearGradient(x, y, x + 80, y - 30)
        g.addColorStop(0, '#ffffff')
        g.addColorStop(1, 'rgba(255,255,255,0)')
        ctx.strokeStyle = g
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x + 80, y - 30)
        ctx.stroke()
      }
      // Craters on the horizon
      hill(ctx, 60, 70, ground, '#4527a0')
      hill(ctx, 420, 100, ground, '#3b1f8a')
      hill(ctx, 760, 60, ground, '#4527a0')
    },
    ground(ctx, from, to, ground, h) {
      ctx.fillStyle = '#9575cd'
      ctx.fillRect(from, ground, to - from, 8)
      ctx.fillStyle = '#5e35b1'
      ctx.fillRect(from, ground + 8, to - from, h - ground)
      ctx.fillStyle = '#4527a0'
      for (let x = from - (from % 70); x < to; x += 70) {
        ctx.beginPath()
        ctx.ellipse(x + 30, ground + 40 + ((x / 70) % 2) * 30, 18, 7, 0, 0, Math.PI * 2)
        ctx.fill()
      }
    },
  },

  neon: {
    block: ['#0d0d2b', '#00e5ff', '#ff00e5'],
    accent: '#00e5ff',
    card: '#0a0a1f',
    robot: '#00e5ff',
    music: 'chemistry',
    gap: ['#120033', '#ff00e5'],
    background(ctx, t, w, h, ground) {
      sky(ctx, w, ground, ['#0a0019', '#2a0845', '#6a0f5c'])
      stars(ctx, t, w, ground - 160, 40)
      // A retro sun with scan lines
      ctx.fillStyle = '#ff4081'
      ctx.beginPath()
      ctx.arc(480, ground - 150, 90, Math.PI, 0)
      ctx.fill()
      ctx.fillStyle = '#2a0845'
      for (let i = 0; i < 6; i++)
        ctx.fillRect(390, ground - 230 + i * 14 + ((t * 10) % 14), 180, 3 + i)
      // Skyline with lit windows
      const buildings: [number, number, number][] = [[0, 80, 150], [90, 70, 220], [170, 90, 120], [270, 60, 260], [340, 100, 160], [600, 80, 210], [690, 70, 140], [770, 110, 240], [890, 70, 170]]
      for (const [x, bw, bh] of buildings) {
        ctx.fillStyle = '#12082b'
        ctx.fillRect(x, ground - bh, bw, bh)
        ctx.fillStyle = '#ff00e5'
        ctx.fillRect(x, ground - bh, bw, 2)
        for (let wy = ground - bh + 12; wy < ground - 10; wy += 18) {
          for (let wx = x + 8; wx < x + bw - 8; wx += 16) {
            const on = (rand(wx * 7 + wy) > 0.45) !== (Math.floor(t / 3 + rand(wx + wy) * 4) % 7 === 0)
            ctx.fillStyle = on ? (rand(wx + wy * 3) > 0.5 ? '#00e5ff' : '#ffea00') : '#1f0f40'
            ctx.fillRect(wx, wy, 6, 8)
          }
        }
      }
    },
    ground(ctx, from, to, ground, h) {
      ctx.fillStyle = '#0a0019'
      ctx.fillRect(from, ground, to - from, h - ground)
      // Glowing perspective grid
      ctx.strokeStyle = '#ff00e5'
      ctx.lineWidth = 2
      for (let y = ground; y < h; y += 14 + (y - ground) / 3) {
        ctx.beginPath()
        ctx.moveTo(from, y)
        ctx.lineTo(to, y)
        ctx.stroke()
      }
      ctx.strokeStyle = '#00e5ff'
      for (let x = -400; x < 1400; x += 60) {
        const x1 = Math.max(from, Math.min(to, 480 + (x - 480) * 0.35))
        const x2 = Math.max(from, Math.min(to, x))
        ctx.beginPath()
        ctx.moveTo(x1, ground)
        ctx.lineTo(x2, h)
        ctx.stroke()
      }
    },
  },

  candy: {
    block: ['#ec407a', '#f8bbd0', '#880e4f'],
    accent: '#f48fb1',
    card: '#4a1030',
    robot: '#81d4fa',
    music: 'numbers',
    gap: ['#ce93d8', '#f3e5f5'],
    background(ctx, t, w, h, ground) {
      sky(ctx, w, ground, ['#f8bbd0', '#fce4ec', '#fff3e0'])
      cloud(ctx, drift(t, 5, 150, w), 60, '#ffffff', '#f8bbd0')
      cloud(ctx, drift(t, 3, 560, w), 120, '#ffffff', '#f8bbd0')
      // Ice-cream hills
      hill(ctx, 20, 110, ground, '#ffccbc')
      hill(ctx, 380, 140, ground, '#b2ebf2')
      hill(ctx, 720, 100, ground, '#dcedc8')
      // Lollipops
      for (const [x, c] of [[130, '#e91e63'], [520, '#7e57c2'], [860, '#ff9800']] as [number, string][]) {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(x - 3, ground - 110, 6, 110)
        ctx.fillStyle = c
        ctx.beginPath()
        ctx.arc(x, ground - 130, 30, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#ffffff'
        ctx.lineWidth = 4
        ctx.beginPath()
        ctx.arc(x, ground - 130, 18, t, t + Math.PI * 1.4)
        ctx.stroke()
      }
      // Floating sprinkles
      const colors = ['#e91e63', '#03a9f4', '#ffeb3b', '#8bc34a']
      for (let i = 0; i < 26; i++) {
        ctx.fillStyle = colors[i % 4]!
        ctx.fillRect(rand(i) * w, (rand(i + 40) * (ground - 60) + Math.sin(t + i) * 6), 8, 3)
      }
    },
    ground(ctx, from, to, ground, h) {
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(from, ground, to - from, 12)
      // Dripping icing
      for (let x = from - (from % 24); x < to; x += 24)
        ctx.fillRect(x, ground + 12, 10, 6 + (Math.floor(x / 24) % 3) * 4)
      ctx.fillStyle = '#8d6e63'
      ctx.fillRect(from, ground + 22, to - from, h - ground)
      ctx.fillStyle = '#6d4c41'
      for (let x = from - (from % 40); x < to; x += 40) {
        for (let y = ground + 36; y < h; y += 30)
          ctx.fillRect(x + ((y / 30) % 2) * 20, y, 16, 4)
      }
    },
  },
}

export const worldFor = (code: string | null | undefined): World => WORLDS[code ?? ''] ?? WORLDS.meadow!
