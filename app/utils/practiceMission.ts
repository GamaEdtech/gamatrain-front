// The practice game's missions: a question told as a story where the robot carries one of four items to a target (a
// reactor to cool, a door to open...). Every target and item is drawn here once, in code, so a scenario row only names
// them (see the backend's PracticeRules.ScenarioTargets/ScenarioItems; the two lists must match).

export type MissionTarget = 'reactor' | 'door' | 'rocket' | 'portal' | 'bridge' | 'cauldron'
export type MissionItem = 'canister' | 'key' | 'crystal' | 'gear' | 'potion' | 'battery'
export type TargetState = 'waiting' | 'fixed' | 'failed'

/** Where things stand in the 960×540 scene. */
export const MISSION_ITEM_X = [300, 410, 520, 630]
export const MISSION_TARGET_X = 830
/** One colour per option, so the four items are told apart at a glance. */
export const MISSION_ITEM_COLORS = ['#ef5350', '#42a5f5', '#66bb6a', '#ffca28']

const ITEM_VERBS: Record<MissionItem, string> = {
  canister: 'canister',
  key: 'key',
  crystal: 'crystal',
  gear: 'gear',
  potion: 'potion',
  battery: 'battery',
}

/** "Pick the right canister": the hint under a mission. */
export const missionHint = (item: string) => `Pick the right ${ITEM_VERBS[item as MissionItem] ?? 'one'}`

function shade(hex: string, amount: number) {
  const n = Number.parseInt(hex.slice(1), 16)
  const r = Math.max(0, Math.min(255, (n >> 16) + amount))
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amount))
  const b = Math.max(0, Math.min(255, (n & 255) + amount))
  return `rgb(${r},${g},${b})`
}

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
}

function glow(c: CanvasRenderingContext2D, x: number, y: number, radius: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, radius)
  g.addColorStop(0, color)
  g.addColorStop(1, 'rgba(0,0,0,0)')
  c.fillStyle = g
  c.fillRect(x - radius, y - radius, radius * 2, radius * 2)
}

// ---- items: about 44 wide and 60 tall, standing on (x, ground) ----

export function drawItem(c: CanvasRenderingContext2D, item: string, x: number, ground: number, index: number, t: number, lit = false) {
  const color = MISSION_ITEM_COLORS[index % 4]!
  const bob = Math.sin(t * 2 + index) * 2
  const y = ground + bob
  if (lit)
    glow(c, x, y - 30, 48, 'rgba(255,255,255,.55)')
  // Shadow
  c.fillStyle = 'rgba(0,0,0,.22)'
  c.beginPath()
  c.ellipse(x, ground + 2, 20, 4, 0, 0, Math.PI * 2)
  c.fill()
  c.lineWidth = 2.5
  c.strokeStyle = 'rgba(0,0,0,.45)'
  switch (item as MissionItem) {
    case 'canister': {
      roundRect(c, x - 17, y - 56, 34, 54, 9)
      c.fillStyle = color
      c.fill()
      c.stroke()
      c.fillStyle = 'rgba(255,255,255,.85)'
      c.fillRect(x - 17, y - 38, 34, 12)
      c.fillStyle = '#90a4ae'
      roundRect(c, x - 8, y - 62, 16, 7, 2)
      c.fill()
      c.stroke()
      c.fillStyle = 'rgba(255,255,255,.35)'
      c.fillRect(x - 12, y - 52, 5, 40)
      break
    }
    case 'key': {
      c.fillStyle = shade(color, 30)
      c.beginPath()
      c.arc(x, y - 44, 13, 0, Math.PI * 2)
      c.fill()
      c.stroke()
      c.fillStyle = 'rgba(0,0,0,.35)'
      c.beginPath()
      c.arc(x, y - 44, 5, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = shade(color, 30)
      c.fillRect(x - 3.5, y - 32, 7, 30)
      c.fillRect(x + 3, y - 14, 9, 5)
      c.fillRect(x + 3, y - 6, 6, 5)
      c.strokeRect(x - 3.5, y - 32, 7, 30)
      break
    }
    case 'crystal': {
      glow(c, x, y - 30, 30, `${color}66`)
      c.fillStyle = color
      c.beginPath()
      c.moveTo(x, y - 62)
      c.lineTo(x + 18, y - 34)
      c.lineTo(x, y - 2)
      c.lineTo(x - 18, y - 34)
      c.closePath()
      c.fill()
      c.stroke()
      c.fillStyle = 'rgba(255,255,255,.5)'
      c.beginPath()
      c.moveTo(x, y - 62)
      c.lineTo(x + 6, y - 34)
      c.lineTo(x, y - 8)
      c.lineTo(x - 6, y - 34)
      c.closePath()
      c.fill()
      // a glint that travels
      const g = (t * 0.7 + index * 0.25) % 1
      c.fillStyle = `rgba(255,255,255,${Math.sin(g * Math.PI)})`
      c.fillRect(x - 12 + g * 24, y - 40, 3, 3)
      break
    }
    case 'gear': {
      const cy = y - 30
      c.save()
      c.translate(x, cy)
      c.rotate(t * 0.8 + index)
      c.fillStyle = shade(color, -10)
      c.beginPath()
      for (let i = 0; i < 16; i++) {
        const r = i % 2 ? 26 : 20
        const a = (i / 16) * Math.PI * 2
        c.lineTo(Math.cos(a) * r, Math.sin(a) * r)
      }
      c.closePath()
      c.fill()
      c.stroke()
      c.fillStyle = 'rgba(0,0,0,.35)'
      c.beginPath()
      c.arc(0, 0, 7, 0, Math.PI * 2)
      c.fill()
      c.restore()
      break
    }
    case 'potion': {
      c.fillStyle = 'rgba(255,255,255,.35)'
      c.beginPath()
      c.arc(x, y - 22, 20, 0, Math.PI * 2)
      c.fill()
      c.stroke()
      c.fillStyle = color
      c.beginPath()
      c.arc(x, y - 22, 17, 0.15 * Math.PI + Math.sin(t * 3 + index) * 0.08, 0.85 * Math.PI)
      c.fill()
      c.fillStyle = 'rgba(255,255,255,.3)'
      c.fillRect(x - 6, y - 58, 12, 18)
      c.strokeRect(x - 6, y - 58, 12, 18)
      c.fillStyle = '#8d6e63'
      c.fillRect(x - 7, y - 64, 14, 7)
      // bubbles
      c.fillStyle = 'rgba(255,255,255,.7)'
      const b = (t * 1.5 + index) % 1
      c.fillRect(x - 4 + index * 2, y - 14 - b * 16, 3, 3)
      break
    }
    case 'battery': {
      roundRect(c, x - 16, y - 56, 32, 54, 5)
      c.fillStyle = '#37474f'
      c.fill()
      c.stroke()
      c.fillStyle = '#b0bec5'
      c.fillRect(x - 6, y - 62, 12, 6)
      const bars = 1 + Math.floor((t * 2 + index) % 4)
      c.fillStyle = color
      for (let i = 0; i < bars; i++)
        c.fillRect(x - 11, y - 14 - i * 11, 22, 8)
      break
    }
  }
}

// ---- targets: centred on x, standing on ground, about 120 wide and up to 170 tall ----

export function drawTarget(c: CanvasRenderingContext2D, target: string, state: TargetState, x: number, ground: number, t: number, age: number) {
  const fixed = state === 'fixed'
  const failed = state === 'failed' && age < 1.2
  const jolt = failed ? Math.sin(age * 50) * 4 * (1.2 - age) : 0
  c.save()
  c.translate(jolt, 0)
  c.lineWidth = 3
  c.strokeStyle = 'rgba(0,0,0,.5)'
  c.fillStyle = 'rgba(0,0,0,.25)'
  c.beginPath()
  c.ellipse(x, ground + 3, 64, 8, 0, 0, Math.PI * 2)
  c.fill()

  switch (target as MissionTarget) {
    case 'reactor': {
      const top = ground - 150
      // Body: a drum with bands and a window.
      const body = c.createLinearGradient(x - 50, 0, x + 50, 0)
      body.addColorStop(0, '#546e7a')
      body.addColorStop(0.5, '#90a4ae')
      body.addColorStop(1, '#455a64')
      c.fillStyle = body
      roundRect(c, x - 50, top, 100, 150, 18)
      c.fill()
      c.stroke()
      c.fillStyle = '#37474f'
      c.fillRect(x - 50, top + 30, 100, 8)
      c.fillRect(x - 50, top + 110, 100, 8)
      const core = fixed ? '#69f0ae' : `rgba(255,${80 + Math.sin(t * 8) * 60},40,1)`
      glow(c, x, top + 74, fixed ? 70 : 54 + Math.sin(t * 8) * 10, fixed ? 'rgba(105,240,174,.55)' : 'rgba(255,80,40,.5)')
      c.fillStyle = core
      c.beginPath()
      c.arc(x, top + 74, 22, 0, Math.PI * 2)
      c.fill()
      c.stroke()
      // Warning light on top
      c.fillStyle = fixed ? '#00e676' : (Math.floor(t * 4) % 2 ? '#ff1744' : '#7f0000')
      roundRect(c, x - 10, top - 14, 20, 14, 4)
      c.fill()
      c.stroke()
      break
    }
    case 'door': {
      const h = 160
      const top = ground - h
      // Stone arch
      c.fillStyle = '#78909c'
      roundRect(c, x - 62, top - 10, 124, h + 10, 50)
      c.fill()
      c.stroke()
      // Light behind the door
      c.fillStyle = fixed ? '#fffde7' : '#263238'
      roundRect(c, x - 46, top + 6, 92, h - 6, 40)
      c.fill()
      if (fixed)
        glow(c, x, top + 80, 110, 'rgba(255,253,200,.6)')
      // The door slides up when opened.
      const lift = fixed ? Math.min(1, age * 1.4) * (h - 10) : 0
      c.save()
      c.beginPath()
      c.roundRect(x - 46, top + 6, 92, h - 6, 40)
      c.clip()
      c.fillStyle = '#8d5524'
      c.fillRect(x - 46, top + 6 - lift, 92, h - 6)
      c.fillStyle = '#6d3f17'
      for (let i = 1; i < 4; i++)
        c.fillRect(x - 46 + i * 23, top + 6 - lift, 3, h - 6)
      c.restore()
      // Lock
      if (!fixed) {
        c.fillStyle = failed ? '#ff5252' : '#ffd54f'
        roundRect(c, x - 12, ground - 80, 24, 22, 4)
        c.fill()
        c.stroke()
        c.strokeStyle = failed ? '#ff5252' : '#ffd54f'
        c.lineWidth = 5
        c.beginPath()
        c.arc(x, ground - 82, 8, Math.PI, 0)
        c.stroke()
      }
      break
    }
    case 'rocket': {
      const rise = fixed ? (age * age) * 260 : 0
      const y = ground - rise
      // Pad
      c.fillStyle = '#455a64'
      c.fillRect(x - 60, ground - 10, 120, 10)
      // Flame
      if (fixed || failed || Math.sin(t * 30) > 0.6) {
        const len = fixed ? 40 + Math.random() * 30 : 10 + Math.random() * 8
        const g = c.createLinearGradient(0, y - 30, 0, y - 30 + len + 20)
        g.addColorStop(0, '#fff59d')
        g.addColorStop(0.5, '#ff9800')
        g.addColorStop(1, 'rgba(255,61,0,0)')
        c.fillStyle = g
        c.beginPath()
        c.moveTo(x - 14, y - 30)
        c.lineTo(x, y - 10 + len)
        c.lineTo(x + 14, y - 30)
        c.fill()
      }
      // Body
      c.fillStyle = '#eceff1'
      c.beginPath()
      c.moveTo(x, y - 170)
      c.quadraticCurveTo(x + 30, y - 130, x + 26, y - 40)
      c.lineTo(x - 26, y - 40)
      c.quadraticCurveTo(x - 30, y - 130, x, y - 170)
      c.fill()
      c.stroke()
      c.fillStyle = '#e53935'
      for (const s of [-1, 1]) {
        c.beginPath()
        c.moveTo(x + s * 24, y - 80)
        c.lineTo(x + s * 44, y - 28)
        c.lineTo(x + s * 22, y - 36)
        c.fill()
        c.stroke()
      }
      c.fillStyle = '#e53935'
      c.fillRect(x - 18, y - 44, 36, 10)
      c.fillStyle = fixed ? '#40c4ff' : '#1565c0'
      c.beginPath()
      c.arc(x, y - 112, 12, 0, Math.PI * 2)
      c.fill()
      c.stroke()
      break
    }
    case 'portal': {
      const cy = ground - 90
      const open = fixed ? Math.min(1, 0.4 + age) : failed ? 0.25 : 0.45 + Math.sin(t * 3) * 0.05
      c.fillStyle = '#5d4037'
      c.fillRect(x - 64, ground - 12, 128, 12)
      // Ring
      c.lineWidth = 12
      c.strokeStyle = fixed ? '#00e5ff' : failed ? '#ff5252' : '#7c4dff'
      c.beginPath()
      c.ellipse(x, cy, 56, 82, 0, 0, Math.PI * 2)
      c.stroke()
      // Swirl
      c.save()
      c.beginPath()
      c.ellipse(x, cy, 50 * open, 76 * open, 0, 0, Math.PI * 2)
      c.clip()
      c.fillStyle = fixed ? '#e0f7fa' : '#311b92'
      c.fillRect(x - 60, cy - 90, 120, 180)
      c.lineWidth = 5
      for (let i = 0; i < 5; i++) {
        c.strokeStyle = fixed ? `rgba(0,229,255,${0.6 - i * 0.1})` : `rgba(179,136,255,${0.7 - i * 0.12})`
        c.beginPath()
        c.ellipse(x, cy, 10 + i * 10, 16 + i * 14, t * (fixed ? 6 : 2) + i, 0, Math.PI * 1.4)
        c.stroke()
      }
      c.restore()
      if (fixed)
        glow(c, x, cy, 120, 'rgba(0,229,255,.35)')
      break
    }
    case 'bridge': {
      const left = x - 70
      const right = x + 70
      c.fillStyle = '#6d4c41'
      c.fillRect(left - 16, ground - 60, 22, 60)
      c.fillRect(right - 6, ground - 60, 22, 60)
      c.strokeRect(left - 16, ground - 60, 22, 60)
      c.strokeRect(right - 6, ground - 60, 22, 60)
      // Ropes
      c.strokeStyle = '#a1887f'
      c.lineWidth = 3
      c.beginPath()
      c.moveTo(left - 5, ground - 60)
      c.quadraticCurveTo(x, ground - 30, right + 5, ground - 60)
      c.stroke()
      // Planks: three missing until fixed, then they drop in one by one.
      const planks = 7
      for (let i = 0; i < planks; i++) {
        const missing = i >= 2 && i <= 4
        const show = !missing || (fixed && age * 6 > i - 1)
        if (!show)
          continue
        const sag = Math.sin((i / (planks - 1)) * Math.PI) * 14
        c.fillStyle = i % 2 ? '#c47a2c' : '#d98b3a'
        c.fillRect(left + 6 + i * 20, ground - 50 + sag, 18, 8)
      }
      if (!fixed) {
        c.fillStyle = 'rgba(0,0,0,.35)'
        c.fillRect(left + 46, ground - 36, 60, 2)
      }
      break
    }
    case 'cauldron': {
      const cy = ground - 46
      // Fire
      for (let i = -2; i <= 2; i++) {
        c.fillStyle = i % 2 ? '#ff9800' : '#ff5722'
        const h = 14 + Math.sin(t * 12 + i) * 6
        c.beginPath()
        c.moveTo(x + i * 14 - 7, ground)
        c.lineTo(x + i * 14, ground - h)
        c.lineTo(x + i * 14 + 7, ground)
        c.fill()
      }
      // Pot
      c.fillStyle = '#263238'
      c.beginPath()
      c.ellipse(x, cy, 58, 44, 0, 0, Math.PI * 2)
      c.fill()
      c.stroke()
      c.fillStyle = '#37474f'
      c.fillRect(x - 62, cy - 46, 124, 12)
      // Brew
      const brew = fixed ? '#ffd740' : failed ? '#8e24aa' : '#76ff03'
      c.fillStyle = brew
      c.beginPath()
      c.ellipse(x, cy - 38, 54, 10, 0, 0, Math.PI * 2)
      c.fill()
      glow(c, x, cy - 50, fixed ? 90 : 50, fixed ? 'rgba(255,215,64,.5)' : 'rgba(118,255,3,.3)')
      // Bubbles
      c.fillStyle = fixed ? '#fff8e1' : '#ccff90'
      for (let i = 0; i < 4; i++) {
        const p = (t * 0.8 + i * 0.25) % 1
        c.globalAlpha = 1 - p
        c.beginPath()
        c.arc(x - 30 + i * 20, cy - 44 - p * 40, 4 + p * 3, 0, Math.PI * 2)
        c.fill()
      }
      c.globalAlpha = 1
      break
    }
  }
  c.restore()
}

const CENTERS: Record<string, number> = { reactor: 76, door: 80, rocket: 110, portal: 90, bridge: 40, cauldron: 80 }

/** The height to burst particles at when a target is fixed or fails. */
export const targetCenterY = (target: string, ground: number) => ground - (CENTERS[target] ?? 80)
