import type { ItemId, LessonId, Line, SpeakerId } from './content'
import { ESSENTIAL_QUESTIONS, TUBES } from './content'
import type { GameState, SceneId } from './state'
import type { CharacterLook } from './sprites'
import { LOOKS } from './sprites'

export type Verb = 'walk' | 'look' | 'talk' | 'pickup' | 'use' | 'open'

export const VERBS: { id: Verb; label: string }[] = [
  { id: 'open', label: 'Open' },
  { id: 'pickup', label: 'Pick up' },
  { id: 'use', label: 'Use' },
  { id: 'look', label: 'Look at' },
  { id: 'talk', label: 'Talk to' },
  { id: 'walk', label: 'Walk to' },
]

export type Panel = 'map' | 'notes' | 'journal' | 'show'

export type Ctx = {
  s: GameState
  /** The inventory item the player is using on this hotspot, if any. */
  item?: ItemId
  say: (lines: Line[], after?: () => void) => void
  lesson: (id: LessonId) => void
  give: (item: ItemId) => void
  take: (item: ItemId) => void
  has: (item: ItemId) => boolean
  flag: (key: string) => boolean
  setFlag: (key: string) => void
  done: (id: LessonId) => boolean
  goto: (scene: SceneId) => void
  open: (panel: Panel) => void
}

type Handler = (ctx: Ctx) => void

export type Npc = { look: CharacterLook; x: number; y: number; who: SpeakerId }

export type Hotspot = {
  id: string
  name: string
  /** x, y, width, height in % of the stage. Ignored for NPCs (computed from sprite). */
  rect?: [number, number, number, number]
  walkTo?: [number, number]
  /** Clicking with Walk to (or double-clicking) leaves through here. */
  exit?: SceneId | 'map'
  npc?: Npc
  show?: (s: GameState) => boolean
  look?: Handler
  talk?: Handler
  pickup?: Handler
  use?: Handler
  open?: Handler
}

export type Scene = {
  id: SceneId
  name: string
  bg: string
  walk: { xMin: number; xMax: number; yMin: number; yMax: number }
  /** Sprite height (% of stage) at the back and front of the walk area. */
  scale: [number, number]
  start: [number, number]
  hotspots: Hotspot[]
  onEnter?: Handler
}

const n = (who: SpeakerId, text: string): Line => ({ who, text })
const me = (text: string) => n('player', text)
const nar = (text: string) => n('narrator', text)

export const SPEAKERS: Record<SpeakerId, { name: string; color: string }> = {
  player: { name: 'You', color: '#ffffff' },
  kinescope: { name: 'Prof. Kinescope', color: '#8dff8d' },
  okafor: { name: 'Ms. Okafor', color: '#7fe8d6' },
  rosa: { name: 'Rosa', color: '#ffa6d4' },
  gus: { name: 'Gus', color: '#ffd27f' },
  jordan: { name: 'Jordan', color: '#ff8a7a' },
  marcus: { name: 'Marcus', color: '#cfa8ff' },
  priya: { name: 'Priya', color: '#9dffb0' },
  feed: { name: 'THE FEED', color: '#ff5fe0' },
  narrator: { name: '', color: '#ffe9a8' },
}

/**
 * Whether the player has earned a Signal Tube. Tubes leave the inventory when they go into the
 * tower console, so after that the `tubes-in` flag counts as having all five.
 */
export const hasTube = (s: GameState, t: ItemId) => !!s.flags['tubes-in'] || s.inventory.includes(t)

export const tubeCount = (s: GameState) => TUBES.filter((t) => hasTube(s, t)).length

export const CASE_STUDIES: LessonId[] = ['ava', 'jordan', 'marcus', 'priya']
const CASE_NAMES: Partial<Record<LessonId, string>> = {
  jordan: 'Jordan (red)',
  marcus: 'Marcus (magenta)',
  priya: 'Priya (green)',
  ava: 'Ava',
}

/* ------------------------------------------------------------------ */
/* Town map: where you can go, and why you can't (yet).               */
/* ------------------------------------------------------------------ */

export const MAP_LOCATIONS: {
  scene: SceneId
  label: string
  blurb: string
  x: number
  y: number
  locked: (s: GameState) => string | null
}[] = [
  {
    scene: 'street',
    label: 'Main Street',
    blurb: 'Frank’s TV Repair & the bulletin board',
    x: 46,
    y: 58,
    locked: () => null,
  },
  {
    scene: 'classroom',
    label: 'Room 101',
    blurb: 'Static Falls High · Ms. Okafor',
    x: 18,
    y: 30,
    locked: (s) => (s.flags['met-kinescope'] ? null : 'Talk to Professor Kinescope first.'),
  },
  {
    scene: 'diner',
    label: 'Night Owl Diner',
    blurb: 'Rosa & Gus · media diaries',
    x: 78,
    y: 62,
    locked: (s) => (s.lessons.media ? null : 'Earn the Red Tube in Room 101 first.'),
  },
  {
    scene: 'tvshop',
    label: 'Frank’s TV Repair',
    blurb: 'Professor Kinescope’s workshop',
    x: 34,
    y: 72,
    locked: () => null,
  },
  {
    scene: 'arcade',
    label: 'Feedback Loop Arcade',
    blurb: 'Your classmates are stuck here',
    x: 66,
    y: 30,
    locked: (s) => (s.lessons['more-algorithms'] ? null : 'Earn the Yellow Tube at Frank’s TV Repair first.'),
  },
  {
    scene: 'tower',
    label: 'Broadcast Tower',
    blurb: 'Where THE FEED is hiding',
    x: 86,
    y: 14,
    locked: (s) => (hasTube(s, 'tube-green') ? null : 'Collect the first four Signal Tubes.'),
  },
]

/** What the player should do next. Shown by the Hint button. */
export function objective(s: GameState): string {
  const L = s.lessons
  if (!s.flags['met-kinescope']) return 'Head into Frank’s TV Repair on Main Street and talk to whoever is inside that TV.'
  if (!s.inventory.includes('journal')) return 'Go to Room 101 (use your Town Map) and pick up a composition notebook from Ms. Okafor’s desk.'
  if (!L.media) return 'Talk to Ms. Okafor in Room 101 about what MEDIA means and how journals work.'
  if (!L.diary) return 'Travel to the Night Owl Diner and talk to Rosa about her media diary.'
  if (!L.consume) return 'Talk to Gus at the Night Owl Diner. He can’t tell active from passive anymore.'
  if (!L.algorithms) return 'Return to Frank’s TV Repair and talk to me about ALGORITHMS.'
  if (!L['more-algorithms']) return 'Use the TV Remote on the dusty set to the right of my workbench.'
  const left = CASE_STUDIES.filter((c) => !L[c])
  if (left.length) {
    if (!L.ava) return 'At the Feedback Loop Arcade, start with the BLUE cabinet: Ava’s worked example.'
    return `Free your classmates at the arcade: talk to ${left
      .map((c) => CASE_NAMES[c] ?? c)
      .join(', ')}.`
  }
  if (!hasTube(s, 'tube-green')) return 'Check the change machine at the arcade.'
  if (!L.bubbles) return 'Climb the Broadcast Tower and confront THE FEED.'
  if (!s.flags['tubes-in']) return 'Use the tube console in the Broadcast Tower to insert all five Signal Tubes.'
  if (!L.essential) return 'Answer the Essential Questions at the tower console.'
  if (s.show?.official) return 'You finished Static Falls LIVE! Print or download your scorecard from the tower console and turn it in.'
  return 'You did it! Turn in your Field Notes. When your teacher gives you a Show Pass, use the tower console to go on air for Static Falls LIVE!'
}

/* ------------------------------------------------------------------ */
/* Scenes                                                              */
/* ------------------------------------------------------------------ */

const toMap: Hotspot['use'] = (c) => c.open('map')

export const SCENES: Record<SceneId, Scene> = {
  street: {
    id: 'street',
    name: 'Main Street, Static Falls',
    bg: '/img/street.png',
    walk: { xMin: 3, xMax: 97, yMin: 77, yMax: 95 },
    scale: [27, 34],
    start: [40, 82],
    onEnter: (c) => {
      if (c.flag('intro')) return
      c.setFlag('intro')
      c.say([
        nar('Static Falls. 9:47 PM. Every screen in town just went fuzzy at the same time.'),
        me('Weird. My phone, the TVs in that window… even the diner sign is flickering.'),
        me('And everyone I passed was still staring at their screens. Like they couldn’t look away.'),
        n('kinescope', 'Psst! YOU! The one who actually looked UP! In here! Frank’s TV Repair!'),
        nar('Tip: pick a verb at the bottom, then click something. Right-click is a quick “Look at”.'),
      ])
    },
    hotspots: [
      {
        id: 'shop-door',
        name: 'door to Frank’s TV Repair',
        rect: [25, 47, 7.5, 26],
        walkTo: [28.5, 80],
        exit: 'tvshop',
        look: (c) => c.say([me('The OPEN sign is flickering. Someone in there is yelling at me.')]),
        open: (c) => c.goto('tvshop'),
        use: (c) => c.goto('tvshop'),
      },
      {
        id: 'shop-window',
        name: 'TV shop window',
        rect: [6.5, 42, 16.8, 23],
        walkTo: [15, 80],
        look: (c) =>
          c.say([
            me('A wall of old TVs. Every one is showing static…'),
            me('…except for a second there, I swear one had a FACE in it.'),
          ]),
        pickup: (c) => c.say([me('I’m not stealing a TV. Especially not one that might be watching me.')]),
      },
      {
        id: 'shop-sign',
        name: 'Frank’s TV Repair sign',
        rect: [5.8, 31, 26.6, 8],
        walkTo: [18, 80],
        look: (c) => c.say([me('“Frank’s TV Repair.” Been here longer than the internet.')]),
      },
      {
        id: 'board',
        name: 'community bulletin board',
        rect: [45.6, 45.5, 17.4, 19],
        walkTo: [54, 80],
        look: (c) =>
          c.say([
            me('A flyer for my Media Literacy class is pinned right in the middle.'),
            nar('UNIT 1: SELF REFLECTION'),
            nar(`Essential Question 1: ${ESSENTIAL_QUESTIONS[0]}`),
            nar(`Essential Question 2: ${ESSENTIAL_QUESTIONS[1]}`),
            nar(`Essential Question 3: ${ESSENTIAL_QUESTIONS[2]}`),
            me('Big questions. I’ll keep them in mind.'),
          ]),
        pickup: (c) => c.say([me('Other people need to read these too.')]),
        talk: (c) => c.say([me('Hello, bulletin board. Tell me everything.'), me('…It’s more of a listener.')]),
      },
      {
        id: 'lamp',
        name: 'street lamp',
        rect: [42, 26, 7, 46],
        walkTo: [44, 80],
        look: (c) => c.say([me('The only light in town that isn’t a screen.')]),
      },
      {
        id: 'tower',
        name: 'Broadcast Tower',
        rect: [70.5, 4, 6, 34],
        walkTo: [74, 80],
        look: (c) =>
          c.say([
            me('The Broadcast Tower on the hill. Its red light blinks, but nothing’s broadcasting.'),
            ...(tubeCount(c.s) < 4 ? [me('Something tells me I’m not ready to go up there yet.')] : []),
          ]),
        use: toMap,
        open: toMap,
      },
      {
        id: 'diner-sign',
        name: 'Night Owl Diner',
        rect: [84.5, 50, 8, 13],
        walkTo: [86, 80],
        look: (c) => c.say([me('The Night Owl Diner. Open all night, like everyone’s eyes.')]),
        use: toMap,
        open: toMap,
      },
      {
        id: 'street-exit',
        name: 'the rest of town (Town Map)',
        rect: [94, 66, 6, 34],
        walkTo: [96, 85],
        exit: 'map',
        show: (s) => s.inventory.includes('map'),
        look: (c) => c.say([me('The rest of Static Falls. My map will get me around.')]),
      },
    ],
  },

  tvshop: {
    id: 'tvshop',
    name: 'Frank’s TV Repair',
    bg: '/img/tvshop.png',
    walk: { xMin: 10, xMax: 88, yMin: 82, yMax: 96 },
    scale: [30, 35],
    start: [18, 88],
    onEnter: (c) => {
      if (!c.flag('met-kinescope')) {
        c.say([n('kinescope', 'Over here! On the workbench! The big set! Come TALK to me!')])
      }
    },
    hotspots: [
      {
        id: 'kinescope',
        name: 'Professor Kinescope',
        rect: [44, 37.8, 15.6, 19.5],
        walkTo: [52, 86],
        look: (c) =>
          c.say([
            me('A floating head inside a 1970s TV. He’s wearing goggles. Of course he is.'),
            n('kinescope', 'I can see you looking, you know. That’s what a TV is for!'),
          ]),
        talk: (c) => kinescopeTalk(c),
        pickup: (c) => c.say([n('kinescope', 'Put me DOWN! I mean… don’t pick me up!')]),
      },
      {
        id: 'dusty-tv',
        name: 'dusty TV set',
        rect: [76.5, 45.5, 8.7, 11.5],
        walkTo: [80, 86],
        look: (c) =>
          c.say([
            me('A dusty little TV. The power knob is missing.'),
            ...(c.done('algorithms') ? [me('Maybe that remote would work on it.')] : []),
          ]),
        use: (c) => {
          if (!c.done('algorithms'))
            return c.say([n('kinescope', 'Not yet! That set is for AFTER you understand algorithms. Talk to me first.')])
          if (!c.has('remote')) return c.say([me('There’s no knob. I need some way to turn it on.')])
          if (c.done('more-algorithms')) return c.say([me('It’s done talking. Even TVs need a break.')])
          c.say([nar('*click* The dusty set warms up with a low hum…')], () => c.lesson('more-algorithms'))
        },
        open: (c) => c.say([me('Opening an old TV is how you get electrocuted.')]),
      },
      {
        id: 'tubes-shelf',
        name: 'shelf of vacuum tubes',
        rect: [37.5, 22, 15, 11],
        walkTo: [44, 86],
        look: (c) =>
          c.say([
            me('Old vacuum tubes. None of them glow like the ones the tower needs.'),
            n('kinescope', 'Ordinary tubes. The Signal Tubes are special. They run on UNDERSTANDING.'),
          ]),
        pickup: (c) => c.say([me('These are dead. I need the glowing ones.')]),
      },
      {
        id: 'shop-tvs',
        name: 'wall of TVs',
        rect: [17.5, 20, 16, 55],
        walkTo: [25, 86],
        look: (c) => c.say([me('Dozens of TVs. Each one waiting for someone to choose what to watch.')]),
      },
      {
        id: 'shop-exit',
        name: 'door to Main Street',
        rect: [5.5, 15, 9, 68],
        walkTo: [11, 88],
        exit: 'street',
        look: (c) => c.say([me('Back out to Main Street.')]),
        open: (c) => c.goto('street'),
      },
    ],
  },

  classroom: {
    id: 'classroom',
    name: 'Room 101, Static Falls High',
    bg: '/img/classroom.png',
    walk: { xMin: 6, xMax: 88, yMin: 74, yMax: 95 },
    scale: [29, 35],
    start: [30, 86],
    hotspots: [
      {
        id: 'okafor',
        name: 'Ms. Okafor',
        npc: { look: LOOKS.okafor, x: 64, y: 80, who: 'okafor' },
        walkTo: [56, 84],
        look: (c) => c.say([me('Ms. Okafor, my Media Literacy teacher. She’s grading journals by lamplight.')]),
        talk: (c) => {
          if (c.done('media'))
            return c.say([
              n('okafor', 'Remember: 250 words, date and prompt title, handwritten. Collected in sets of five!'),
              n('okafor', 'Now go. The diner needs you.'),
            ])
          if (!c.has('journal'))
            return c.say([
              n('okafor', 'Oh good, a student who isn’t staring at a screen!'),
              n('okafor', 'The power went weird, but class never stops. Grab a composition notebook from my desk first.'),
            ])
          c.say(
            [
              n('okafor', 'Notebook in hand. Excellent. Let’s start where every media detective starts.'),
              n('okafor', 'With one word: MEDIA.'),
            ],
            () => c.lesson('media'),
          )
        },
      },
      {
        id: 'notebooks',
        name: 'stack of composition notebooks',
        rect: [75.5, 55.5, 7.5, 7],
        walkTo: [76, 80],
        show: (s) => !s.inventory.includes('journal'),
        look: (c) => c.say([me('A stack of fresh composition notebooks. For handwritten journals.')]),
        pickup: (c) => {
          c.give('journal')
          c.say([nar('You got a COMPOSITION NOTEBOOK.'), me('Handwritten journals. Old school. I kind of like it.')])
        },
        use: (c) => c.say([me('I should pick one up first.')]),
      },
      {
        id: 'desk',
        name: 'teacher’s desk',
        rect: [69, 62, 21, 22],
        walkTo: [76, 82],
        look: (c) => c.say([me('Ms. Okafor’s desk. A globe, a lamp, and a mug that says “QUANTITY PRODUCES QUALITY.”')]),
        open: (c) => c.say([me('Snooping in a teacher’s desk is a bold move. Not today.')]),
      },
      {
        id: 'chalkboard',
        name: 'chalkboard',
        rect: [31, 27, 29, 28],
        walkTo: [45, 80],
        look: (c) =>
          c.say([
            nar('MEDIA = any channel or tool humans use to communicate, share information, or tell stories.'),
            nar('Print · Broadcast · Digital · Oral'),
            nar('FUN FACT: “media” is the plural of “medium.”'),
            nar('← ← ZONES OF INFORMATION'),
            me('All those arrows point to our class media map on the desks.'),
          ]),
        pickup: (c) => c.say([me('It’s bolted to the wall. Also, it’s a chalkboard.')]),
      },
      {
        id: 'student-desks',
        name: 'class media list/map',
        rect: [8, 52, 28, 14],
        walkTo: [22, 80],
        look: (c) =>
          c.say([
            me('Our class media list/map. Everything we use, sorted into the Zones of Information.'),
            me('Phones, TV, podcasts, books, games, group chats, the morning announcements…'),
            me('I’ll need this for Journal #1.'),
          ]),
        pickup: (c) => c.say([me('Everybody worked on that map. It stays here.')]),
      },
      {
        id: 'art-poster',
        name: 'poster with a sticky note',
        rect: [14.8, 28, 6.5, 24],
        walkTo: [18, 80],
        look: (c) =>
          c.say([
            me('A sticky note on the poster:'),
            nar('“Quantity produces quality. If you only write a few things, you’re doomed.” Ray Bradbury'),
          ]),
      },
      {
        id: 'science-poster',
        name: 'science poster',
        rect: [3, 23, 9.7, 32],
        walkTo: [10, 80],
        look: (c) => c.say([me('Planets. Each one is a different medium if you squint. I’m squinting very hard.')]),
      },
      {
        id: 'bookshelf',
        name: 'bookshelf',
        rect: [91, 27, 9, 63],
        walkTo: [86, 86],
        look: (c) => c.say([me('Print media! A worn copy of a Ray Bradbury novel is sticking out.')]),
        pickup: (c) => c.say([me('I’ll check it out from the library instead.')]),
      },
      {
        id: 'class-exit',
        name: 'hallway (Town Map)',
        rect: [0, 70, 5, 30],
        walkTo: [6, 88],
        exit: 'map',
        look: (c) => c.say([me('The hallway out. I can use my map from here.')]),
      },
    ],
  },

  diner: {
    id: 'diner',
    name: 'The Night Owl Diner',
    bg: '/img/diner.png',
    walk: { xMin: 20, xMax: 94, yMin: 77, yMax: 96 },
    scale: [28, 35],
    start: [88, 88],
    hotspots: [
      {
        id: 'rosa',
        name: 'Rosa',
        npc: { look: LOOKS.rosa, x: 54, y: 80, who: 'rosa' },
        walkTo: [62, 85],
        look: (c) => c.say([me('Rosa from my class. She has a diary AND a pen. Very analog.')]),
        talk: (c) => {
          if (c.done('diary'))
            return c.say([n('rosa', 'Wednesday through Friday, plus a weekend day. Quick entries, grouped. You got this.')])
          c.say(
            [
              n('rosa', 'Hey! I’m on day 3 of my media tracking. It’s wild how much I don’t notice.'),
              n('rosa', 'Want me to show you how it works?'),
              me('Show me everything.'),
            ],
            () => c.lesson('diary'),
          )
        },
      },
      {
        id: 'gus',
        name: 'Gus',
        npc: { look: LOOKS.gus, x: 32, y: 79, who: 'gus' },
        walkTo: [40, 85],
        look: (c) => c.say([me('Gus, the cook. He hasn’t blinked since I walked in.')]),
        talk: (c) => {
          if (c.done('consume'))
            return c.say([n('gus', 'I turned off autoplay. Now I watch on PURPOSE. Feels weird. Feels good.')])
          if (!c.done('diary'))
            return c.say([n('gus', 'Mm-hm. Yep. One more episode.'), me('He’s zoned out. Maybe Rosa knows what’s going on.')])
          c.say(
            [
              me('Gus? GUS!'),
              n('gus', 'Huh? Oh. Hey, kid. Was I… was I watching that the whole time?'),
              n('gus', 'I can’t tell anymore if I’m CHOOSING this stuff or it’s choosing me.'),
              me('Let’s figure that out together.'),
            ],
            () => c.lesson('consume'),
          )
        },
      },
      {
        id: 'diner-tv',
        name: 'TV above the counter',
        rect: [18, 26, 10.7, 12.5],
        walkTo: [28, 84],
        look: (c) =>
          c.say([
            me('A cooking show. The “Up Next” countdown says 4 seconds.'),
            me('It ALWAYS says 4 seconds.'),
          ]),
        use: (c) => c.say([me('There’s no off switch. Of course there isn’t.')]),
      },
      {
        id: 'calendar',
        name: 'calendar',
        rect: [29.8, 38, 3.6, 10],
        walkTo: [33, 84],
        look: (c) => c.say([me('Someone circled Wednesday, Thursday, Friday… and Saturday.'), me('Rosa’s tracking days!')]),
      },
      {
        id: 'jukebox',
        name: 'jukebox',
        rect: [74.5, 42, 11.3, 33],
        walkTo: [78, 84],
        look: (c) => c.say([me('The jukebox plays whatever the last person picked. Over. And over. And over.')]),
        use: (c) => c.say([me('I pick… something I’ve never heard before.'), nar('♪ Polka. Huh. Not bad.')]),
      },
      {
        id: 'booth',
        name: 'booth',
        rect: [50, 54, 24, 20],
        walkTo: [62, 84],
        look: (c) => c.say([me('A red booth. Rosa’s milkshake is melting while she writes.')]),
      },
      {
        id: 'diner-exit',
        name: 'exit (Town Map)',
        rect: [95, 15, 5, 85],
        walkTo: [94, 88],
        exit: 'map',
        look: (c) => c.say([me('The way out. My map will get me around town.')]),
      },
    ],
  },

  arcade: {
    id: 'arcade',
    name: 'Feedback Loop Arcade',
    bg: '/img/arcade.png',
    walk: { xMin: 12, xMax: 92, yMin: 76, yMax: 96 },
    scale: [28, 35],
    start: [16, 86],
    onEnter: (c) => {
      if (c.flag('arcade-intro')) return
      c.setFlag('arcade-intro')
      c.say([
        me('Jordan, Marcus and Priya. They haven’t moved. Their feeds have them completely locked in.'),
        n('kinescope', '(from your pocket radio) Start with the BLUE cabinet. Ava’s story is a worked example!'),
      ])
    },
    hotspots: [
      {
        id: 'cab-blue',
        name: 'blue cabinet: Ava’s Story',
        rect: [24.3, 28.6, 11.3, 40.4],
        walkTo: [30, 82],
        look: (c) => c.say([me('The screen says: “CASE STUDY EXAMPLE: FITNESS TO BODY IMAGE PRESSURE.”')]),
        use: (c) => (c.done('ava') ? c.say([me('Already beat this one.')]) : c.lesson('ava')),
        talk: (c) => c.say([me('Hi, Ava’s story.'), me('…I should probably just USE it.')]),
      },
      {
        id: 'jordan',
        name: 'Jordan',
        npc: { look: LOOKS.jordan, x: 43.5, y: 79, who: 'jordan' },
        walkTo: [43.5, 88],
        look: (c) => c.say([me(c.done('jordan') ? 'Jordan looks like they just woke up from a long nap.' : 'Jordan is glued to the red cabinet. It’s all moon hoaxes and chemtrails.')]),
        talk: (c) =>
          c.done('jordan')
            ? c.say([n('jordan', 'Do you know any GOOD science documentaries? Asking for me.')])
            : c.say(
                [
                  me('Jordan? You okay?'),
                  n('jordan', 'Did you know the moon is… wait, what was I watching? Why is EVERYTHING a conspiracy now?'),
                ],
                () => c.lesson('jordan'),
              ),
      },
      {
        id: 'marcus',
        name: 'Marcus',
        npc: { look: LOOKS.marcus, x: 58, y: 79, who: 'marcus' },
        walkTo: [58, 88],
        look: (c) => c.say([me(c.done('marcus') ? 'Marcus is actually looking around the room now.' : 'Marcus is laughing at the magenta screen. Same viewpoint, video after video.')]),
        talk: (c) =>
          c.done('marcus')
            ? c.say([n('marcus', 'I followed three people I disagree with. My blood pressure is fine. Mostly.')])
            : c.say(
                [me('Marcus?'), n('marcus', 'Everyone agrees with me. EVERYONE. The comments say so.')],
                () => c.lesson('marcus'),
              ),
      },
      {
        id: 'priya',
        name: 'Priya',
        npc: { look: LOOKS.priya, x: 71.5, y: 79, who: 'priya' },
        walkTo: [71.5, 88],
        look: (c) => c.say([me(c.done('priya') ? 'Priya is building a playlist by hand.' : 'Priya is swaying to the green cabinet. Sad indie, rainy day, forever.')]),
        talk: (c) =>
          c.done('priya')
            ? c.say([n('priya', 'Track one: a pop song. Track two: polka. Don’t ask.')])
            : c.say([me('Priya?'), n('priya', 'Shh. This is my sound now. It’s who I am. I think?')], () => c.lesson('priya')),
      },
      {
        id: 'cab-red',
        name: 'red cabinet',
        rect: [38.5, 28.6, 9.8, 22],
        walkTo: [43.5, 88],
        look: (c) => c.say([me('“UP NEXT: 5G TOWERS AND THE GOVERNMENT’S SECRETS.” Jordan’s screen.')]),
        use: (c) => c.say([me('Jordan’s using it. I should TALK to Jordan.')]),
      },
      {
        id: 'cab-magenta',
        name: 'magenta cabinet',
        rect: [53, 28.6, 9.5, 22],
        walkTo: [58, 88],
        look: (c) => c.say([me('An endless For You Page. One viewpoint, catchy sounds, mean comments.')]),
        use: (c) => c.say([me('Marcus is on it. I should TALK to him.')]),
      },
      {
        id: 'cab-green',
        name: 'green cabinet',
        rect: [65.8, 28.6, 11.2, 22],
        walkTo: [71.5, 88],
        look: (c) => c.say([me('“DISCOVER WEEKLY: MORE OF WHAT YOU ALREADY LIKE.”')]),
        use: (c) => c.say([me('Priya’s on it. I should TALK to her.')]),
      },
      {
        id: 'change',
        name: 'change machine',
        rect: [79, 37, 9, 30],
        walkTo: [83, 84],
        look: (c) =>
          c.say([
            me('The change machine. The slot says “INSERT PERSPECTIVE.”'),
            ...(hasTube(c.s, 'tube-green') ? [me('It already gave me the Green Tube.')] : []),
          ]),
        use: (c) => {
          if (c.flag('tubes-in')) return c.say([me('It’s empty now. The Green Tube is already glowing in the tower console.')])
          if (c.has('tube-green')) return c.say([me('It’s empty now.')])
          const left = CASE_STUDIES.filter((l) => !c.done(l)).length
          if (left === 0) {
            /* every feed is unlocked but the tube never arrived (for example, the game closed at the wrong moment) */
            c.give('tube-green')
            return c.say([
              nar('The change machine rattles and spits out something glowing…'),
              nar('You got the GREEN SIGNAL TUBE! (4 of 5)'),
            ])
          }
          c.say([nar(`The display reads: ${left} FEED${left === 1 ? '' : 'S'} STILL LOCKED.`)])
        },
      },
      {
        id: 'arcade-exit',
        name: 'door (Town Map)',
        rect: [4.7, 17.5, 10.3, 59.5],
        walkTo: [14, 86],
        exit: 'map',
        look: (c) => c.say([me('The door back out to town.')]),
      },
    ],
  },

  tower: {
    id: 'tower',
    name: 'Broadcast Tower Control Room',
    bg: '/img/tower.png',
    walk: { xMin: 8, xMax: 76, yMin: 78, yMax: 96 },
    scale: [29, 35],
    start: [12, 88],
    onEnter: (c) => {
      if (c.flag('tower-intro')) return
      c.setFlag('tower-intro')
      c.say([
        n('feed', 'Welcome, user. I am THE FEED. I give everyone exactly what they want. Forever.'),
        me('You took the Signal Tubes. Nobody in town can see anything but YOU.'),
        n('feed', 'Why would they want to? I am comfortable. I am personalized. I am… a bubble.'),
      ])
    },
    hotspots: [
      {
        id: 'feed',
        name: 'THE FEED',
        rect: [43, 8, 14, 22],
        walkTo: [50, 84],
        show: (s) => !s.flags['tubes-in'],
        look: (c) => c.say([me('A giant glitchy eye made of recommendations. It knows what I clicked in 7th grade.')]),
        talk: (c) => {
          if (c.done('bubbles')) return c.say([n('feed', 'Leave me alone. I’m… reconsidering my definition of success.')])
          c.say(
            [
              n('feed', 'You want the last tube? Prove you can see OUTSIDE the bubble.'),
              n('kinescope', '(from your pocket radio) Watch Pariser’s talk! I’ll read you the recap if you need it!'),
            ],
            () => c.lesson('bubbles'),
          )
        },
      },
      {
        id: 'console',
        name: 'tube console',
        rect: [41.4, 41, 17.1, 14.3],
        walkTo: [50, 84],
        look: (c) =>
          c.say([
            c.flag('tubes-in')
              ? me('All five Signal Tubes, glowing. The town is back on the air.')
              : me(`Five empty sockets. I have ${tubeCount(c.s)} of 5 Signal Tubes.`),
          ]),
        use: (c) => {
          if (c.flag('tubes-in')) {
            if (!c.done('essential')) return c.lesson('essential')
            return c.say(
              [
                nar('Above the console, a red ON AIR light blinks. Studio cameras swing toward you.'),
                n('kinescope', c.s.show?.official ? 'Back for a practice run? The studio is always open!' : 'STATIC FALLS LIVE! is ready to broadcast. Bring the Show Pass your teacher gave you!'),
              ],
              () => c.open('show'),
            )
          }
          if (tubeCount(c.s) < 5) return c.say([me(`I need all five tubes. I only have ${tubeCount(c.s)}.`)])
          c.setFlag('tubes-in')
          TUBES.forEach((t) => c.take(t))
          c.say(
            [
              nar('Red… orange… yellow… green… blue. *CLUNK* *HUMMMMMMMM*'),
              n('feed', 'NOOOooo… they’re… looking up…'),
              n('kinescope', 'YOU DID IT! The signal is back, and this time people are CHOOSING what to watch!'),
              n('kinescope', 'One last thing, detective. Every good investigation ends with reflection.'),
            ],
            () => c.lesson('essential'),
          )
        },
      },
      {
        id: 'transmitter',
        name: 'transmitter',
        rect: [79, 42, 20, 55],
        walkTo: [74, 86],
        look: (c) => c.say([me('The transmitter. Its tubes are warm, waiting for the Signal Tubes to send something worth watching.')]),
      },
      {
        id: 'reels',
        name: 'reel-to-reel recorder',
        rect: [72.7, 45, 8, 9],
        walkTo: [72, 84],
        look: (c) => c.say([me('An old tape recorder. Media from before algorithms. Someone still had to CHOOSE what to record.')]),
      },
      {
        id: 'toolbox',
        name: 'toolbox',
        rect: [14, 62, 9, 12],
        walkTo: [20, 84],
        look: (c) => c.say([me('Frank’s old toolbox. Everything in here is analog.')]),
        open: (c) => c.say([me('Screwdrivers, a soldering iron, and a note: “Ask WHY before you fix.”')]),
      },
      {
        id: 'window',
        name: 'windows',
        rect: [0, 5, 16, 45],
        walkTo: [10, 84],
        look: (c) =>
          c.say([
            me(
              c.flag('tubes-in')
                ? 'Down below, people are on their porches. Talking. Some are still on phones, but they look like they chose to be.'
                : 'Static Falls, far below. Every window glows the same screen-blue.',
            ),
          ]),
      },
      {
        id: 'tower-exit',
        name: 'stairs down (Town Map)',
        rect: [0, 72, 6, 28],
        walkTo: [8, 90],
        exit: 'map',
        look: (c) => c.say([me('A lot of stairs. My map knows the way.')]),
      },
    ],
  },
}

function kinescopeTalk(c: Ctx) {
  if (!c.flag('met-kinescope')) {
    c.setFlag('met-kinescope')
    c.give('map')
    c.give('notes')
    c.say([
      n('kinescope', 'At LAST! Someone who looks UP from their screen! I am Professor Frank Kinescope.'),
      me('You’re… a head. In a TV.'),
      n('kinescope', 'Long story involving a power surge and a very ambitious experiment. Not important!'),
      n('kinescope', 'What IS important: something called THE FEED has climbed the Broadcast Tower and stolen its five Signal Tubes.'),
      n('kinescope', 'Now every screen in Static Falls shows only what keeps people scrolling. Nobody can look away!'),
      me('How do I get the tubes back?'),
      n('kinescope', 'The tubes run on UNDERSTANDING. Learn how media works, and they’ll light up for you.'),
      n('kinescope', 'Whenever there’s a video to watch, I’ll pop up. Watch it, or I’ll read you the recap myself!'),
      n('kinescope', 'Take this TOWN MAP and these FIELD NOTES. Every answer you write gets saved in your notes.'),
      nar('You got a TOWN MAP and FIELD NOTES.'),
      n('kinescope', 'First stop: Room 101 at the high school. Ms. Okafor will start you with the basics.'),
      n('kinescope', 'Stuck? Press the HINT button and I’ll remind you what to do next.'),
    ])
    return
  }
  if (!c.done('consume'))
    return c.say([
      n('kinescope', 'Basics first! Ms. Okafor in Room 101, then the Night Owl Diner. Then come back for ALGORITHMS.'),
    ])
  if (!c.done('algorithms'))
    return c.say(
      [
        n('kinescope', 'You’re back, and with two tubes! You know what media is, and active versus passive.'),
        n('kinescope', 'Now for the BIG one. Why does your feed show you what it shows you?'),
        n('kinescope', 'ALGORITHMS!'),
      ],
      () => c.lesson('algorithms'),
    )
  if (!c.done('more-algorithms'))
    return c.say([n('kinescope', 'Point that remote at the dusty set to the right of my bench. USE the remote on it!')])
  c.say([n('kinescope', objective(c.s))])
}
