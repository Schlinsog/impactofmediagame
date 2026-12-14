import { memo, useMemo } from 'react'
import type { ItemId } from './content'

/* ------------------------------------------------------------------ */
/* Pixel grid renderer: rows of characters → SVG rects, auto-outlined. */
/* ------------------------------------------------------------------ */

type Palette = Record<string, string>
const OUTLINE = '#120a18'

function buildRects(rows: string[], palette: Palette, outline: boolean) {
  const h = rows.length
  const w = Math.max(...rows.map((r) => r.length))
  const pad = outline ? 1 : 0
  const filled = (x: number, y: number) => {
    const ch = rows[y]?.[x]
    return !!ch && ch !== '.' && !!palette[ch]
  }
  const rects: { x: number; y: number; w: number; c: string }[] = []
  for (let y = -pad; y < h + pad; y++) {
    let run: { x: number; c: string; w: number } | null = null
    for (let x = -pad; x <= w + pad; x++) {
      let c: string | null = null
      if (x < w + pad) {
        if (filled(x, y)) c = palette[rows[y][x]]
        else if (
          outline &&
          (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1))
        )
          c = OUTLINE
      }
      if (run && run.c === c) {
        run.w++
        continue
      }
      if (run) rects.push({ x: run.x + pad, y: y + pad, w: run.w, c: run.c })
      run = c ? { x, c, w: 1 } : null
    }
  }
  return { rects, w: w + pad * 2, h: h + pad * 2 }
}

export const PixelArt = memo(function PixelArt({
  rows,
  palette,
  outline = true,
  className,
  style,
}: {
  rows: string[]
  palette: Palette
  outline?: boolean
  className?: string
  style?: React.CSSProperties
}) {
  const { rects, w, h } = useMemo(() => buildRects(rows, palette, outline), [rows, palette, outline])
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className={className}
      style={style}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.c} />
      ))}
    </svg>
  )
})

/* ------------------------------------------------------------------ */
/* Characters                                                          */
/* ------------------------------------------------------------------ */

export type HairStyle = 'short' | 'long' | 'bun' | 'cap' | 'curly'

export type CharacterLook = {
  hair: HairStyle
  glasses?: boolean
  headphones?: boolean
  apron?: boolean
  colors: { H: string; S: string; T: string; L: string; P: string; B: string; C?: string }
}

const FACE = [
  '.HSSSSSSSSH.',
  '.SSWESSWESS.',
  '.SSSSSSSSSS.',
  '..SSSMMSSS..',
  '...SSSSSS...',
  '....SSSS....',
]
const FACE_LONG = [
  'HHSSSSSSSSHH',
  'HSSWESSWESSH',
  'HSSSSSSSSSSH',
  'HHSSSMMSSSHH',
  'HHHSSSSSSHHH',
  'HH..SSSS..HH',
]

const HAIR_TOPS: Record<HairStyle, string[]> = {
  short: ['....HHHH....', '..HHHHHHHH..', '.HHHHHHHHHH.', '.HHHSSSSHHH.'],
  long: ['....HHHH....', '..HHHHHHHH..', '.HHHHHHHHHH.', 'HHHHSSSSHHHH'],
  bun: ['....HHH.....', '...HHHHH....', '....HHHH....', '..HHHHHHHH..', '.HHHHHHHHHH.', '.HHHSSSSHHH.'],
  cap: ['...CCCCCC...', '..CCCCCCCC..', '.CCCCCCCCCCC', '.HHHSSSSHHH.'],
  curly: ['..HH.HH.HH..', '.HHHHHHHHHH.', 'HHHHHHHHHHHH', 'HHHSSSSSSHHH'],
}

const BODY = [
  '...TTTTTT...',
  '.TTTTTTTTTT.',
  'TTTTTLLTTTTT',
  'TT.TTLLTT.TT',
  'TT.TTTTTT.TT',
  'TT.TTTTTT.TT',
  'TT.TTTTTT.TT',
  'SS.TTTTTT.SS',
  '...PPPPPP...',
  '...PPPPPP...',
]
const BODY_APRON = [
  '...TTTTTT...',
  '.TTTTTTTTTT.',
  'TTTLLLLLLTTT',
  'TT.LLLLLL.TT',
  'TT.LLLLLL.TT',
  'TT.LLLLLL.TT',
  'TT.LLLLLL.TT',
  'SS.LLLLLL.SS',
  '...LLLLLL...',
  '...PPPPPP...',
]

const LEGS = [
  ['...PPPPPP...', '...PP..PP...', '...PP..PP...', '...PP..PP...', '...PP..PP...', '..BBB..BBB..'],
  ['...PPPPPP...', '..PP....PP..', '..PP....PP..', '.PP......PP.', '.PP......PP.', 'BBB......BBB'],
  ['...PPPPPP...', '....PPPP....', '....PPPP....', '....PPPP....', '....PPPP....', '...BBBBBB...'],
]

function withGlasses(row: string) {
  return '.SGWEGGWEGS.'.split('').map((c, i) => (row[i] === 'H' ? 'H' : c)).join('')
}

export function characterRows(look: CharacterLook, frame: 0 | 1 | 2) {
  const face = (look.hair === 'long' ? FACE_LONG : FACE).slice()
  if (look.glasses) face[1] = withGlasses(face[1])
  let head = [...HAIR_TOPS[look.hair], ...face]
  if (look.headphones) {
    head = head.map((r, i) =>
      i === 0 ? r : i >= 2 && i <= 6 ? 'D' + r.slice(1, 11) + 'D' : r,
    )
    head.unshift('..DDDDDDDD..')
  }
  return [...head, ...(look.apron ? BODY_APRON : BODY), ...LEGS[frame]]
}

export function characterPalette(look: CharacterLook, talking: boolean): Palette {
  const c = look.colors
  return {
    H: c.H,
    S: c.S,
    W: '#f4f0e8',
    E: '#1a1020',
    M: talking ? '#5a1a2a' : c.S,
    T: c.T,
    L: c.L,
    P: c.P,
    B: c.B,
    C: c.C ?? c.H,
    G: '#1d1d2a',
    D: '#2b2b38',
  }
}

export const Character = memo(function Character({
  look,
  frame = 0,
  talking = false,
  className,
}: {
  look: CharacterLook
  frame?: 0 | 1 | 2
  talking?: boolean
  className?: string
}) {
  const rows = useMemo(() => characterRows(look, frame), [look, frame])
  const palette = useMemo(() => characterPalette(look, talking), [look, talking])
  return <PixelArt rows={rows} palette={palette} className={className} />
})

export const LOOKS = {
  player: {
    hair: 'cap',
    colors: { H: '#5b3a22', S: '#e0a879', T: '#d9a32c', L: '#f2e3b3', P: '#2c3d6b', B: '#3a2418', C: '#c0392b' },
  },
  okafor: {
    hair: 'bun',
    glasses: true,
    colors: { H: '#1b1414', S: '#7a4a2c', T: '#2a9d8f', L: '#f1e7c9', P: '#5c2a4d', B: '#22161a' },
  },
  rosa: {
    hair: 'long',
    colors: { H: '#221420', S: '#c58a5c', T: '#e86fa6', L: '#fbd0e3', P: '#3b5b9a', B: '#efefef' },
  },
  gus: {
    hair: 'short',
    apron: true,
    colors: { H: '#9a9a9a', S: '#f0b9a0', T: '#e8e8e8', L: '#f7f2e9', P: '#55555f', B: '#2a2a2a' },
  },
  jordan: {
    hair: 'short',
    colors: { H: '#3a2312', S: '#c99068', T: '#c0392b', L: '#e74c3c', P: '#2f2f3f', B: '#e8e8e8' },
  },
  marcus: {
    hair: 'curly',
    colors: { H: '#120c0c', S: '#5e3a22', T: '#7d4cc4', L: '#c9a0ff', P: '#22223a', B: '#d8d8d8' },
  },
  priya: {
    hair: 'long',
    headphones: true,
    colors: { H: '#140c10', S: '#a8714a', T: '#2e9e55', L: '#9fe6b4', P: '#3a3a52', B: '#f2c14e' },
  },
} satisfies Record<string, CharacterLook>

/* ------------------------------------------------------------------ */
/* Professor Kinescope: the floating head living inside an old CRT.   */
/* ------------------------------------------------------------------ */

const KINESCOPE_FACE = [
  '......SSSS......',
  '....SSSSSSSS....',
  '...SSSSSSSSSS...',
  '..HSSSSSSSSSSH..',
  '..HGGGGSSGGGGH..',
  '..SGWEGSSGWEGS..',
  '..SGGGGSSGGGGS..',
  '..SSSSSNNSSSSS..',
  '.HSSSSSNNSSSSSH.',
  '..SSUUUUUUUUSS..',
  '..SSUMMMMMMUSS..',
  '...SSUUUUUUSS...',
  '....SSSSSSSS....',
  '......SSSS......',
]

export const KinescopeHead = memo(function KinescopeHead({
  talking = false,
  className,
}: {
  talking?: boolean
  className?: string
}) {
  const palette = useMemo<Palette>(
    () => ({
      S: '#9be89b',
      H: '#cfe9cf',
      G: '#2a4a2a',
      W: '#eaffea',
      E: '#0d200d',
      N: '#7acf7a',
      U: '#e9f6e9',
      M: talking ? '#0d200d' : '#e9f6e9',
    }),
    [talking],
  )
  return <PixelArt rows={KINESCOPE_FACE} palette={palette} className={className} />
})

/** A free-standing CRT television with Kinescope's head floating in the screen. */
export function KinescopeTV({ talking, className }: { talking?: boolean; className?: string }) {
  return (
    <div className={`kinescope-tv ${talking ? 'is-talking' : ''} ${className ?? ''}`}>
      <div className="kinescope-tv__antenna" />
      <div className="kinescope-tv__body">
        <div className="kinescope-tv__screen">
          <KinescopeHead talking={talking} className="kinescope-tv__head" />
          <div className="crt-scanlines" />
        </div>
        <div className="kinescope-tv__knobs">
          <span />
          <span />
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* THE FEED: a glitchy floating eye-screen.                           */
/* ------------------------------------------------------------------ */

const FEED_ROWS = [
  '....MMMMMMMM....',
  '..MMPPPPPPPPMM..',
  '.MPPPPWWWWPPPPM.',
  'MPPPWWWWWWWWPPPM',
  'MPPWWWIIIIWWWPPM',
  'MPPWWIIKKIIWWPPM',
  'MPPWWIIKKIIWWPPM',
  'MPPWWWIIIIWWWPPM',
  'MPPPWWWWWWWWPPPM',
  '.MPPPPWWWWPPPPM.',
  '..MMPPPPPPPPMM..',
  '....MMMMMMMM....',
]

export function FeedEye({ className }: { className?: string }) {
  return (
    <PixelArt
      rows={FEED_ROWS}
      palette={{ M: '#ff4fd8', P: '#5a1a6a', W: '#ffd6f6', I: '#ff4fd8', K: '#1a0620' }}
      className={className}
    />
  )
}

/* ------------------------------------------------------------------ */
/* Inventory icons                                                     */
/* ------------------------------------------------------------------ */

const TUBE = [
  '.....GGGG.....',
  '....GxxxxG....',
  '...GxCCCCxG...',
  '...GxCyyCxG...',
  '...GxCyyCxG...',
  '...GxCCCCxG...',
  '...GxxCCxxG...',
  '...GxxxxxxG...',
  '...GxxxxxxG...',
  '..KKKKKKKKKK..',
  '..KkkkkkkkkK..',
  '...K.K..K.K...',
]

const ICONS: Record<string, { rows: string[]; palette: Palette }> = {
  map: {
    rows: [
      'PPPPPPPPPPPPPP',
      'PppRpppppgppPP',
      'PppRRRpppgggpP',
      'PpppppRppppgpP',
      'PpbbppRRRppppP',
      'PpbbbppppRpppP',
      'PppbppppXRpppP',
      'PpppppppppRRpP',
      'PggpppppppppRP',
      'PPPPPPPPPPPPPP',
    ],
    palette: { P: '#c9a46a', p: '#efdcb0', R: '#c0392b', g: '#4f8a4f', b: '#3b6ea5', X: '#111' },
  },
  notes: {
    rows: [
      '....KKKK....',
      'BBBBKyyKBBBB',
      'BwwwwwwwwwwB',
      'BwllllllllwB',
      'BwwwwwwwwwwB',
      'BwllllllwwwB',
      'BwwwwwwwwwwB',
      'BwllllllllwB',
      'BwwwwwwwwwwB',
      'BwlllllwwwwB',
      'BwwwwwwwwwwB',
      'BBBBBBBBBBBB',
    ],
    palette: { B: '#8a5a2b', w: '#f4f0e0', l: '#6b7fa8', K: '#777', y: '#bbb' },
  },
  journal: {
    rows: [
      'KKKKKKKKKKKK',
      'KwkwkwkwkwkK',
      'KkwkwkwkwkwK',
      'KwkwWWWWkwkK',
      'KkwkWWWWwkwK',
      'KwkwkwkwkwkK',
      'KkwkwkwkwkwK',
      'KwkwkwkwkwkK',
      'KkwkwkwkwkwK',
      'KKKKKKKKKKKK',
    ],
    palette: { K: '#1c1c1c', w: '#e8e8e8', k: '#2c2c2c', W: '#f4f0e0' },
  },
  diary: {
    rows: [
      'RRRRRRRRRRRw',
      'RrrrrrrrrrRw',
      'RrYYYYYYrrRw',
      'RrrrrrrrrrRw',
      'RrrYYYYrrrRw',
      'RrrrrrrrrrRw',
      'RrrrrrrrrrRw',
      'RrrrrrhhrrRw',
      'RrrrrrhhrrRw',
      'RRRRRRRRRRRw',
    ],
    palette: { R: '#8e2a5e', r: '#c0457f', Y: '#ffd166', h: '#ff8fb8', w: '#f4f0e0' },
  },
  remote: {
    rows: [
      '...KKKKK...',
      '...KrKgK...',
      '...KKKKK...',
      '...KwKwK...',
      '...KKKKK...',
      '...KwKwK...',
      '...KKKKK...',
      '...KwKwK...',
      '...KKKKK...',
      '...KyyyK...',
      '...KKKKK...',
    ],
    palette: { K: '#2a2a33', r: '#e74c3c', g: '#2ecc71', w: '#bfbfcf', y: '#d9c27a' },
  },
}

const TUBE_COLORS: Record<string, [string, string]> = {
  'tube-red': ['#ff5a4f', '#ffd0c8'],
  'tube-orange': ['#ff9a2f', '#ffe3b8'],
  'tube-yellow': ['#ffe14f', '#fff7c8'],
  'tube-green': ['#4fff7a', '#d0ffd8'],
  'tube-blue': ['#4fb4ff', '#d0ecff'],
}

export function ItemIcon({ id, className }: { id: ItemId; className?: string }) {
  if (id.startsWith('tube-')) {
    const [c, y] = TUBE_COLORS[id]
    return (
      <PixelArt
        rows={TUBE}
        palette={{ G: '#c8d6e0', x: '#3a4a5a', C: c, y, K: '#555', k: '#888' }}
        className={className}
      />
    )
  }
  const icon = ICONS[id]
  return <PixelArt rows={icon.rows} palette={icon.palette} className={className} />
}

export function TubeGlow({ color }: { color: ItemId }) {
  const [c, y] = TUBE_COLORS[color]
  return (
    <PixelArt
      rows={TUBE.slice(0, 9)}
      palette={{ G: '#c8d6e0', x: c, C: y, y: '#ffffff' }}
      outline={false}
      className="tube-glow"
    />
  )
}
