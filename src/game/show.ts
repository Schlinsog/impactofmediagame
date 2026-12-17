/**
 * STATIC FALLS LIVE! The end-of-unit game show (summative assessment).
 *
 * Every question here is NEW: students apply the unit's ideas to new people,
 * apps and scenarios instead of repeating the lesson questions. Each run draws
 * from the pools with a seed, so a run can be resumed exactly and neighbours
 * get different questions. Edit questions freely, but keep each `id` unique.
 */
import { ESSENTIAL_QUESTIONS, JOURNAL_RULES, LESSONS, VIDEOS } from './content'
import type { GameState, ShowResult, ShowRun } from './state'

/* ------------------------------------------------------------------ */
/* Reward + rules (edit the wording here)                              */
/* ------------------------------------------------------------------ */

export const REWARD = {
  title: 'GOLDEN TICKET',
  prize: 'ONE FREE NoRedInk',
  fine: 'Awarded for the top score on Static Falls LIVE! Hand this ticket to your teacher to redeem it.',
}

/** Accuracy (rounds 1 to 4) needed for the Clear Signal badge. */
export const CLEAR_SIGNAL = 80

const STREAK_AT = 3
const STREAK_X = 1.5
const LIFELINE_BONUS = 100

export type LifelineId = 'hint' | 'pop' | 'rewind'
export const LIFELINES: Record<LifelineId, { icon: string; name: string; rule: string }> = {
  hint: { icon: '💡', name: 'Ask Kinescope', rule: 'Shows a hint. This question is worth half points.' },
  pop: { icon: '🫧', name: 'Pop the Bubble', rule: 'Removes two wrong answers. Full points.' },
  rewind: { icon: '📼', name: 'Rewind', rule: 'Shows the related recap. This question scores 0, but your streak is safe.' },
}

/* ------------------------------------------------------------------ */
/* Where each idea came from (used by the Rewind lifeline)             */
/* ------------------------------------------------------------------ */

export type Source = 'media' | 'consume' | 'pbs' | 'oneil' | 'dilemma' | 'pariser' | 'postman' | 'cases' | 'journal'

export function rewindText(src: Source): { title: string; body: string[] } {
  const info = (lesson: keyof typeof LESSONS, n = 0) => {
    const steps = LESSONS[lesson].steps.filter((s) => s.kind === 'info')
    const st = steps[n]
    return st && st.kind === 'info' ? { title: st.title, body: st.body } : { title: '', body: [] }
  }
  switch (src) {
    case 'media':
      return info('media')
    case 'consume': {
      const a = info('consume', 0)
      const p = info('consume', 1)
      return { title: 'Active vs. Passive', body: [...a.body, ...p.body] }
    }
    case 'postman':
      return info('bubbles', 1)
    case 'cases':
      return info('ava', 1)
    case 'journal':
      return { title: 'Daily Journal', body: [`${JOURNAL_RULES.quote} (${JOURNAL_RULES.quoteBy})`, ...JOURNAL_RULES.rules] }
    default:
      return { title: VIDEOS[src].title, body: VIDEOS[src].recap }
  }
}

/* ------------------------------------------------------------------ */
/* Question pools                                                      */
/* ------------------------------------------------------------------ */

type MC = { id: string; prompt: string; options: string[]; hint: string; explain: string; source: Source }
/** `options[0]` is always the right answer in the pools; options are shuffled per run. */
type TF = { id: string; prompt: string; answer: boolean; hint: string; explain: string; source: Source }

const ROUND1: (MC | TF)[] = [
  { id: 'r1-grandparent', prompt: 'A grandparent telling a family story at dinner counts as media.', answer: true, hint: 'Not every form of media has a screen.', explain: 'Signal! Storytelling is ORAL media.', source: 'media' },
  { id: 'r1-plural', prompt: '“Medium” is the plural of “media.”', answer: false, hint: 'One TV show uses a…?', explain: 'Static! It’s the other way around: one medium, many media.', source: 'media' },
  { id: 'r1-person', prompt: 'A recommendation algorithm is a person at the company who hand-picks your videos.', answer: false, hint: 'Think “computer instructions.”', explain: 'Static! It’s a set of computer instructions that decides what to show you.', source: 'pbs' },
  { id: 'r1-oneil', prompt: 'Cathy O’Neil says every algorithm is built from data plus someone’s definition of success.', answer: true, hint: 'Remember her family dinner example.', explain: 'Signal! Data + a definition of success.', source: 'oneil' },
  { id: 'r1-dessert', prompt: 'Eli Pariser says algorithms tend to serve us “information dessert” instead of a balanced information diet.', answer: true, hint: 'He compared information to food.', explain: 'Signal! Impulse clicks crowd out the important, challenging stuff.', source: 'pariser' },
  { id: 'r1-hours', prompt: 'Passive consumption just means using media for fewer hours a day.', answer: false, hint: 'It’s not about how much. It’s about how you think.', explain: 'Static! Passive means accepting what you see without questioning it.', source: 'consume' },
  { id: 'r1-bubble-choose', prompt: 'Inside a filter bubble, you choose what gets in and you can see what was left out.', answer: false, hint: 'The scary part is what you CAN’T see.', explain: 'Static! You don’t choose what gets in, and you can’t see what gets edited out.', source: 'pariser' },
  { id: 'r1-scroll', prompt: 'Infinite scroll is a persuasive design technique that removes natural stopping points.', answer: true, hint: 'When does an endless feed end?', explain: 'Signal! No bottom of the page means no natural moment to stop.', source: 'dilemma' },
  { id: 'r1-teens', prompt: 'Researchers in The Social Dilemma clip point to teen anxiety and depression rising around the time social media moved onto smartphones in the early 2010s.', answer: true, hint: 'Think about when phones and social apps merged.', explain: 'Signal! That timing is what researchers in the clip point to.', source: 'dilemma' },
  { id: 'r1-broadcast', prompt: 'Which of these is BROADCAST media?', options: ['A radio station', 'A comic book', 'A video game app', 'A speech at a pep rally'], hint: 'Broadcast = TV and radio.', explain: 'Radio is broadcast. Comics are print, apps are digital, speeches are oral.', source: 'media' },
  { id: 'r1-digital', prompt: 'Which of these is DIGITAL media?', options: ['A streaming service', 'A printed newspaper', 'A campfire story', 'A paper poster'], hint: 'Apps, websites, games, streaming…', explain: 'Streaming is digital. The others are print or oral.', source: 'media' },
  { id: 'r1-attention', prompt: 'According to the PBS video, what is really being sold when you use a free social app?', options: ['Your attention', 'Your phone', 'The videos themselves', 'Your passwords'], hint: 'More time in the app means more ads.', explain: 'Your attention is the product. More time = more ads.', source: 'pbs' },
  { id: 'r1-pause', prompt: 'Which of these can an algorithm use to learn what you like?', options: ['How long you pause on a post before scrolling', 'The colour of your phone case', 'What you dreamed last night', 'Your shoe size'], hint: 'It watches what you DO in the app.', explain: 'Even a pause is a signal, along with likes, shares, comments and searches.', source: 'pbs' },
  { id: 'r1-opinions', prompt: 'Cathy O’Neil describes algorithms as…', options: ['“opinions embedded in code”', '“perfectly neutral math”', '“random number generators”', '“digital newspapers”'], hint: 'She says they are NOT neutral.', explain: 'Opinions embedded in code: someone decided what success means.', source: 'oneil' },
  { id: 'r1-egypt', prompt: 'In Pariser’s “Egypt” example, what happened when two friends searched the same word?', options: ['One saw news about protests; the other saw travel information', 'They got exactly the same results', 'Both saw only ads', 'The search engine refused to answer'], hint: 'Personalization changes search results too.', explain: 'Same search, different worlds. One friend never saw the protests.', source: 'pariser' },
  { id: 'r1-gatekeepers', prompt: 'According to Pariser, who used to be the main “gatekeepers” of news?', options: ['Human newspaper editors', 'Algorithms', 'Advertisers', 'Teachers'], hint: 'Before feeds, who decided what made the front page?', explain: 'Human editors. Now algorithms are the gatekeepers, without built-in ethics.', source: 'pariser' },
  { id: 'r1-postman', prompt: 'Neil Postman argued that the TYPE of media we use…', options: ['changes how we think and what we consider important', 'only delivers information and nothing more', 'doesn’t matter as long as the facts are true', 'matters less than how many hours we use it'], hint: 'The medium is not just a delivery truck.', explain: 'The medium changes the way we think, not just what we know.', source: 'postman' },
]

type Cat = 'Active' | 'Passive' | 'It Depends'
export const CATEGORIES: Cat[] = ['Active', 'Passive', 'It Depends']
type SortItem = { id: string; text: string; answer: Cat; reasons: string[]; explain: string }

const ROUND2: SortItem[] = [
  { id: 'r2-mute', text: 'Muting a creator whose posts make you feel bad about your body.', answer: 'Active', reasons: ['You noticed how the content affected you and chose to change your feed', 'You will spend less time on the app', 'The app did the work, so it doesn’t count'], explain: 'Reflecting on your reaction and acting on it is active.' },
  { id: 'r2-radio', text: 'Letting Spotify Radio pick songs for two hours while you do homework, never checking what’s playing.', answer: 'Passive', reasons: ['The algorithm chooses everything and you never question it', 'Music can never be active media', 'Doing homework makes any media passive'], explain: 'Letting the algorithm drive without thinking about it is passive.' },
  { id: 'r2-comments', text: 'Reading the comments on a news post instead of the article, then sharing it.', answer: 'Passive', reasons: ['You took other people’s reactions as the story without checking it yourself', 'Reading comments always counts as research', 'Sharing a post makes it active'], explain: 'Accepting secondhand reactions without verifying is passive.' },
  { id: 'r2-quote', text: 'Searching for the original source of a viral quote before reposting it.', answer: 'Active', reasons: ['You verified the information before passing it on', 'It took longer than just reposting', 'Searching means the algorithm is in charge'], explain: 'Verifying before sharing is active.' },
  { id: 'r2-essay', text: 'Watching a video essay you chose, then looking up the creator’s sources.', answer: 'Active', reasons: ['You chose it on purpose and checked the claims', 'Video essays are long', 'Any video you pick yourself is automatically active'], explain: 'Choosing on purpose and checking sources is active.' },
  { id: 'r2-1am', text: 'Scrolling short videos until you suddenly notice it’s 1 a.m.', answer: 'Passive', reasons: ['Infinite scroll and autoplay made the choices; you never decided to keep going', 'Short videos are always passive no matter what', 'It happened late at night'], explain: 'Persuasive design made the decisions for you. That’s passive.' },
  { id: 'r2-follow', text: 'Following creators who disagree with you so your feed shows more than one side.', answer: 'Active', reasons: ['You deliberately widened your own filter bubble', 'Following more people means more screen time', 'Disagreeing with people is always passive'], explain: 'Deliberately seeking other perspectives is active.' },
  { id: 'r2-notint', text: 'Tapping “Not interested” on a recommended video, then searching for what you actually wanted.', answer: 'Active', reasons: ['You questioned the recommendation and took control of what you watch', 'You watched fewer videos that day', 'The button does everything, so it’s passive'], explain: 'Questioning a recommendation and steering your feed is active.' },
  { id: 'r2-push', text: 'Reading a news app’s push notifications and repeating them to friends as facts.', answer: 'Passive', reasons: ['You accepted short alerts at face value without reading the full story', 'Notifications are always accurate', 'Talking to friends makes it active'], explain: 'Absorbing alerts without the full story is passive.' },
  { id: 'r2-movie', text: 'Watching a movie with friends on a Friday night.', answer: 'It Depends', reasons: ['It depends on whether you think about and discuss it, or just let it wash over you', 'Movies are always passive', 'Watching with friends is always active'], explain: 'Same movie, either way. It’s about how you engage.' },
  { id: 'r2-google', text: 'Using a search engine to research a topic for class.', answer: 'It Depends', reasons: ['It depends on whether you compare sources and ask why certain results came first', 'Searching is always active because you typed it', 'Research online is always passive'], explain: 'It’s active if you compare and question the results, passive if you trust the first link.' },
  { id: 'r2-podcast', text: 'Listening to a podcast while you go for a run.', answer: 'It Depends', reasons: ['It depends on whether you’re thinking about what the host says or using it as background noise', 'Podcasts are always active because they are long', 'Exercise makes all media passive'], explain: 'Background noise is passive; listening critically is active.' },
]

type Profile = {
  id: string
  name: string
  who: string
  history: string[]
  predict: string[]
  assume: string[]
  pop: string[]
}

const ROUND3: Profile[] = [
  {
    id: 'deshawn', name: 'Deshawn', who: 'Deshawn, 14',
    history: ['Watched two Minecraft speedrun videos all the way through', 'Liked one of them', 'Searched “fastest world record ever”'],
    predict: ['More speedruns and gaming world-record videos', 'Cooking tutorials', 'Local news', 'Classical music concerts'],
    assume: ['That speedrun content is what keeps him watching, so he should get as much as possible', 'That he wants a balanced mix of everything', 'That he is starting to dislike video games', 'Nothing: algorithms don’t make assumptions'],
    pop: ['A short documentary about how game designers around the world build games', 'Another speedrun of the same game', 'A compilation of gaming fails', 'A top-10 list of the fastest speedruns'],
  },
  {
    id: 'patel', name: 'Ms. Patel', who: 'Ms. Patel, a parent',
    history: ['Searched one vegan pasta recipe', 'Watched a 30-second clip about factory farming twice', 'Saved the recipe'],
    predict: ['More vegan recipes and animal-rights videos, some more intense', 'Car reviews', 'Football highlights', 'Nothing changes after one search'],
    assume: ['That she has decided to go vegan and wants stronger content about it', 'That she dislikes cooking', 'That she wants recipes from every kind of diet equally', 'That she is a professional chef'],
    pop: ['A dietitian comparing several healthy ways of eating, with sources', 'An even more graphic factory-farming video', 'A vegan influencer’s “what I eat in a day”', 'A meme making fun of vegans'],
  },
  {
    id: 'leo', name: 'Leo', who: 'Leo, 16',
    history: ['Watched a video claiming a celebrity is secretly a robot', 'Rewatched it', 'Commented “wait what??”'],
    predict: ['More conspiracy-style videos, each a little more extreme', 'Fact-check articles about the claim', 'Videos of puppies', 'Math tutorials'],
    assume: ['That shocking, surprising content keeps him engaged', 'That he wants to fact-check things', 'That he is about to quit the app', 'That he works in the music industry'],
    pop: ['A fact-check from a reliable news source explaining where the rumour started', 'A reaction video to the same rumour', 'A new rumour about a different celebrity', 'A poll asking “robot or not?”'],
  },
  {
    id: 'sofia', name: 'Sofia', who: 'Sofia, 13',
    history: ['Liked three “get ready with me” makeup videos', 'Paused for 20 seconds on a “perfect skin” filter post', 'Followed a beauty influencer'],
    predict: ['More beauty, skincare and filtered “perfect” looks', 'Woodworking videos', 'Science experiments', 'Basketball highlights'],
    assume: ['That appearance-focused content is what keeps her engaged', 'That she wants to stop wearing makeup', 'That she is a dermatologist', 'Nothing, because a pause isn’t a signal'],
    pop: ['A creator showing what filters and editing change in photos, and talking about real skin', 'A new “perfect skin in 3 days” challenge', 'A celebrity’s airbrushed photo shoot', 'An ad for a beauty-filter app'],
  },
  {
    id: 'kim', name: 'Mr. Kim', who: 'Mr. Kim, a grandfather',
    history: ['Watched two videos from one political commentator', 'Shared one to the family group chat', 'Subscribed to the channel'],
    predict: ['More videos from that commentator and others with the same views', 'Videos from commentators with the opposite views', 'Knitting tutorials', 'Nothing: politics is never recommended'],
    assume: ['That he agrees with that viewpoint and wants more of it', 'That he wants to hear every side equally', 'That he dislikes politics', 'That he is the commentator'],
    pop: ['A news story that explains the issue with experts from different sides', 'Another clip from the same commentator', 'A meme mocking people who disagree', 'A video titled “Why everyone who disagrees is wrong”'],
  },
  {
    id: 'aaliyah', name: 'Aaliyah', who: 'Aaliyah, 15',
    history: ['Streamed one K-pop song 14 times', 'Added it to her playlist called “hype”', 'Skipped two slow songs'],
    predict: ['More K-pop and high-energy “hype” songs', 'Audiobooks', 'White-noise sleep tracks', 'Old radio dramas'],
    assume: ['That she wants more of the same genre and energy', 'That she dislikes music', 'That she wants random songs from every genre', 'That she is a music producer'],
    pop: ['A playlist of songs from many countries and genres, picked by people instead of an algorithm', 'Another K-pop hype playlist', 'The same song, slowed down', 'The top 10 most-streamed K-pop songs'],
  },
]

const SOURCES = ['Cathy O’Neil', 'Eli Pariser', 'Neil Postman', 'The Social Dilemma', 'PBS: Above the Noise', 'Ray Bradbury']

const ROUND4: { id: string; quote: string; answer: number; source: Source; explain: string }[] = [
  { id: 'r4-code', quote: 'Algorithms are opinions embedded in code.', answer: 0, source: 'oneil', explain: 'Cathy O’Neil: every algorithm has someone’s definition of success built in.' },
  { id: 'r4-bubble', quote: 'Your own personal, unique universe of information online, where you don’t decide what gets in.', answer: 1, source: 'pariser', explain: 'Eli Pariser, describing the filter bubble.' },
  { id: 'r4-think', quote: 'The type of media we use changes the way we think and what we consider important.', answer: 2, source: 'postman', explain: 'Neil Postman: the medium shapes the thinking.' },
  { id: 'r4-loop', quote: 'Push notifications, infinite scroll and likes create a feedback loop that keeps users coming back.', answer: 3, source: 'dilemma', explain: 'The Social Dilemma: persuasive design captures attention.' },
  { id: 'r4-attention', quote: 'Recommendation algorithms decide what lands in front of you, and your attention is what’s being sold.', answer: 4, source: 'pbs', explain: 'The PBS / Above the Noise video on who controls your feed.' },
  { id: 'r4-quantity', quote: 'Quantity produces quality. If you only write a few things, you’re doomed.', answer: 5, source: 'journal', explain: 'Ray Bradbury, from the front of your journal. Bonus points for paying attention!' },
]

const ROUND5: MC[] = [
  { id: 'r5-cases', prompt: 'Ava, Jordan, Marcus and Priya all went through the same process. Which statement explains it best?', options: ['A small amount of engagement taught the algorithm what kept them watching, and their feeds narrowed into more of the same', 'Each of them decided to see only one kind of content', 'Their phones were broken', 'Their friends secretly controlled their feeds'], hint: 'Small signal → big change → narrower feed.', explain: 'Tiny signals fed a loop that narrowed every one of their feeds.', source: 'cases' },
  { id: 'r5-success', prompt: 'Why does Cathy O’Neil’s idea of “a definition of success” matter so much for social media feeds?', options: ['Apps usually define success as engagement (clicks and watch time), not your well-being or a balanced view', 'Algorithms have no goals at all', 'Users get to define success for the app', 'Success means showing every post equally'], hint: 'What does the company want more of?', explain: 'If success = engagement, the feed optimizes for attention, not for you.', source: 'oneil' },
  { id: 'r5-postman', prompt: 'How do Pariser’s filter bubbles illustrate Postman’s idea that a medium changes how we think?', options: ['A personalized feed quietly teaches us that the world looks like what we already like, shaping what feels normal or important', 'They prove media has no effect on how people think', 'Filter bubbles only change which ads we see', 'Postman invented the filter bubble'], hint: 'What does a feed “teach” you about the world without saying it?', explain: 'The feed is a medium: by filtering, it shapes what we think is normal and important.', source: 'postman' },
]

/* ------------------------------------------------------------------ */
/* Show plan                                                           */
/* ------------------------------------------------------------------ */

export const ROUND_INFO = [
  { name: 'Signal or Static?', blurb: 'Lightning round! True-or-false and quick picks on the big ideas of the unit.', each: '100 points each' },
  { name: 'Sort the Feed', blurb: 'New scenarios: ACTIVE, PASSIVE or IT DEPENDS? Then pick the reason that proves it.', each: '100 points for the category + 50 for the reason' },
  { name: 'Guess the Algorithm', blurb: 'Read a new resident’s watch history. Predict the feed, name the assumption, then pop the bubble.', each: '50 + 50 + 100 points per resident' },
  { name: 'Who Said It?', blurb: 'Match each idea to the thinker or video it came from.', each: '150 points each' },
  { name: 'THE FEED’s Challenge', blurb: 'THE FEED dares you to bet up to half your score on one hard question.', each: 'Win or lose your bet' },
]

export type PlanQ = {
  t: 'q'
  round: 0 | 1 | 2 | 3 | 4
  id: string
  prompt: string
  options: string[]
  answer: number
  points: number
  hint: string
  explain: string
  source: Source
  /** Extra card shown above the question (a scenario or a watch history). */
  context?: { title: string; lines: string[] }
  /** True/false, category and source questions keep their option order. */
  fixed?: boolean
  wager?: boolean
}
export type PlanItem = { t: 'round'; round: 0 | 1 | 2 | 3 | 4 } | PlanQ | { t: 'wager' } | { t: 'broadcast' }

/** Small seeded random number generator so a run can be rebuilt exactly. */
function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffle<T>(arr: T[], r: () => number): T[] {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Shuffles options whose first entry is the right answer. */
function mixed(options: string[], r: () => number) {
  const order = shuffle(options.map((_, i) => i), r)
  return { options: order.map((i) => options[i]), answer: order.indexOf(0) }
}

export function buildPlan(seed: number): PlanItem[] {
  const r = rng(seed)
  const plan: PlanItem[] = []

  plan.push({ t: 'round', round: 0 })
  for (const q of shuffle(ROUND1, r).slice(0, 10)) {
    if ('answer' in q)
      plan.push({ t: 'q', round: 0, id: q.id, prompt: q.prompt, options: ['SIGNAL (true)', 'STATIC (false)'], answer: q.answer ? 0 : 1, points: 100, hint: q.hint, explain: q.explain, source: q.source, fixed: true })
    else plan.push({ t: 'q', round: 0, id: q.id, prompt: q.prompt, ...mixed(q.options, r), points: 100, hint: q.hint, explain: q.explain, source: q.source })
  }

  plan.push({ t: 'round', round: 1 })
  for (const it of shuffle(ROUND2, r).slice(0, 8)) {
    const context = { title: 'ON SCREEN NOW', lines: [it.text] }
    plan.push({ t: 'q', round: 1, id: `${it.id}:cat`, prompt: 'ACTIVE, PASSIVE, or IT DEPENDS?', options: CATEGORIES.slice(), answer: CATEGORIES.indexOf(it.answer), points: 100, hint: 'Ask: is this person questioning and choosing, or letting the feed choose? Could it go either way?', explain: it.explain, source: 'consume', context, fixed: true })
    plan.push({ t: 'q', round: 1, id: `${it.id}:why`, prompt: `Why is it ${it.answer.toUpperCase()}?`, ...mixed(it.reasons, r), points: 50, hint: 'The right reason is about HOW the person thinks, not how long they use it.', explain: it.explain, source: 'consume', context })
  }

  plan.push({ t: 'round', round: 2 })
  for (const p of shuffle(ROUND3, r).slice(0, 4)) {
    const context = { title: `${p.who.toUpperCase()}: WATCH HISTORY`, lines: p.history }
    plan.push({ t: 'q', round: 2, id: `${p.id}:predict`, prompt: `What will ${p.name}’s feed most likely recommend next?`, ...mixed(p.predict, r), points: 50, hint: 'Algorithms serve more of whatever got clicks, likes and watch time.', explain: 'More of the same, because that’s what got engagement.', source: 'pbs', context })
    plan.push({ t: 'q', round: 2, id: `${p.id}:assume`, prompt: `What is the algorithm ASSUMING about ${p.name}?`, ...mixed(p.assume, r), points: 50, hint: 'Remember Ava: a few signals and the feed decides who you are.', explain: 'A few signals, and the feed decides who they are and what they want.', source: 'cases', context })
    plan.push({ t: 'q', round: 2, id: `${p.id}:pop`, prompt: `POP THE BUBBLE: which post would most WIDEN ${p.name}’s feed?`, ...mixed(p.pop, r), points: 100, hint: 'Pariser asked for content that is challenging, different and important, not just more of the same.', explain: 'A different, well-sourced perspective widens the bubble. More of the same narrows it.', source: 'pariser', context })
  }

  plan.push({ t: 'round', round: 3 })
  for (const it of shuffle(ROUND4, r))
    plan.push({ t: 'q', round: 3, id: it.id, prompt: `Who said it? “${it.quote}”`, options: SOURCES, answer: it.answer, points: 150, hint: 'Video, talk, reading… or the front of your journal?', explain: it.explain, source: it.source, fixed: true })

  plan.push({ t: 'round', round: 4 })
  plan.push({ t: 'wager' })
  const w = ROUND5[Math.floor(r() * ROUND5.length)]
  plan.push({ t: 'q', round: 4, id: w.id, prompt: w.prompt, ...mixed(w.options, r), points: 0, hint: w.hint, explain: w.explain, source: w.source, wager: true })

  plan.push({ t: 'broadcast' })
  return plan
}

/* ------------------------------------------------------------------ */
/* Scoring                                                             */
/* ------------------------------------------------------------------ */

export type Outcome = { idx: number; correct: boolean; earned: number; base: number; onAir: boolean }

export type Tally = {
  score: number
  /** Points from rounds 1 to 4 without streaks or bonuses, and what was possible. */
  base: number
  possible: number
  accuracy: number
  streak: number
  bestStreak: number
  onAir: boolean
  rounds: { name: string; earned: number; possible: number }[]
  outcomes: Record<number, Outcome>
  wagerMax: number
  bonus: number
}

/** Pop the Bubble needs at least four options to remove two wrong ones. */
export const canPop = (q: PlanQ) => !q.wager && q.options.length >= 4

/** The two wrong options Pop the Bubble removes from a question (stable for a run). */
export function popped(q: PlanQ, seed: number, idx: number) {
  const r = rng(seed + idx * 7919)
  return shuffle(q.options.map((_, i) => i).filter((i) => i !== q.answer), r).slice(0, 2)
}

const lifelineOn = (run: ShowRun, idx: number) =>
  run.life.rewind === idx ? 'rewind' : run.life.hint === idx ? 'hint' : null

export function tally(plan: PlanItem[], run: ShowRun, final = false): Tally {
  let score = 0
  let base = 0
  let possible = 0
  let streak = 0
  let bestStreak = 0
  const rounds = ROUND_INFO.slice(0, 4).map((r) => ({ name: r.name, earned: 0, possible: 0 }))
  const outcomes: Record<number, Outcome> = {}
  let wagerMax = 0

  plan.forEach((it, idx) => {
    if (it.t === 'wager') wagerMax = Math.floor(score / 2 / 50) * 50
    if (it.t !== 'q') return
    if (!it.wager) {
      possible += it.points
      rounds[it.round].possible += it.points
    }
    const pick = run.picks[idx]
    if (pick === undefined) return
    const correct = pick === it.answer
    if (it.wager) {
      const bet = run.wager ?? 0
      score = Math.max(0, score + (correct ? bet : -bet))
      outcomes[idx] = { idx, correct, earned: correct ? bet : -bet, base: 0, onAir: false }
      return
    }
    const life = lifelineOn(run, idx)
    const worth = life === 'rewind' ? 0 : life === 'hint' ? it.points / 2 : it.points
    const onAir = streak >= STREAK_AT
    const got = correct ? worth : 0
    const earned = Math.round(got * (onAir ? STREAK_X : 1))
    score += earned
    base += got
    rounds[it.round].earned += got
    if (life !== 'rewind') streak = correct ? streak + 1 : 0
    bestStreak = Math.max(bestStreak, streak)
    outcomes[idx] = { idx, correct, earned, base: got, onAir }
  })

  const unused = (['hint', 'pop', 'rewind'] as LifelineId[]).filter((l) => run.life[l] === undefined).length
  const bonus = final ? unused * LIFELINE_BONUS : 0
  score += bonus
  return {
    score,
    base,
    possible,
    accuracy: possible ? Math.round((base / possible) * 100) : 0,
    streak,
    bestStreak,
    onAir: streak >= STREAK_AT,
    rounds,
    outcomes,
    wagerMax,
    bonus,
  }
}

export function finishRun(s: GameState, plan: PlanItem[], run: ShowRun): ShowResult {
  const t = tally(plan, run, true)
  const wq = plan.findIndex((p) => p.t === 'q' && p.wager)
  const missed: ShowResult['missed'] = []
  plan.forEach((it, idx) => {
    if (it.t !== 'q' || it.wager) return
    const o = t.outcomes[idx]
    if (o && !o.correct)
      missed.push({
        prompt: it.context ? `${it.context.lines.join(' / ')} → ${it.prompt}` : it.prompt,
        yours: it.options[run.picks[idx]] ?? '',
        correct: it.options[it.answer],
      })
  })
  const used = (['hint', 'pop', 'rewind'] as LifelineId[]).filter((l) => run.life[l] !== undefined).map((l) => LIFELINES[l].name)
  return {
    score: t.score,
    accuracy: t.accuracy,
    rounds: t.rounds,
    lifelinesUsed: used,
    bestStreak: t.bestStreak,
    wager: wq >= 0 && t.outcomes[wq] ? { bet: run.wager ?? 0, won: t.outcomes[wq].correct } : null,
    eq: ESSENTIAL_QUESTIONS[run.eq ?? 0],
    text: (run.text ?? '').trim(),
    missed,
    verify: verifyCode(s.name, t.score, t.accuracy),
    finishedAt: new Date().toISOString(),
  }
}

/* ------------------------------------------------------------------ */
/* Show Passes and verification codes                                  */
/* ------------------------------------------------------------------ */

/*
 * Everything runs in the browser (the GitHub Pages build has no server), so
 * these codes are a classroom checkpoint, not real security: someone who
 * reads this source could make their own. Passes are tied to a student's
 * name, so a pass copied from a friend doesn't work.
 */
const KEY = 'static-falls-live:2026:kinescope'
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

function hash(str: string) {
  let h1 = 0xdeadbeef
  let h2 = 0x41c6ce57
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return 4294967296 * (2097151 & h2) + (h1 >>> 0)
}

function code(str: string, len = 6) {
  let n = hash(str)
  let out = ''
  for (let i = 0; i < len; i++) {
    out += ALPHABET[n % ALPHABET.length]
    n = Math.floor(n / ALPHABET.length)
  }
  return out
}

/** Names match however they are capitalised, spaced or punctuated. */
export function nameKey(name: string) {
  return name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
}

export const cleanPass = (raw: string) => raw.toUpperCase().replace(/[^A-Z0-9]/g, '')

export const formatPass = (c: string) => (c.length === 6 ? `${c.slice(0, 3)}-${c.slice(3)}` : c)

export function passFor(name: string) {
  return code(`pass|${nameKey(name)}|${KEY}`)
}

export function checkPass(name: string, raw: string) {
  return !!nameKey(name) && cleanPass(raw) === passFor(name)
}

export function verifyCode(name: string, score: number, accuracy: number) {
  return code(`score|${nameKey(name)}|${score}|${accuracy}|${KEY}`)
}

/* ------------------------------------------------------------------ */
/* Scorecard text                                                      */
/* ------------------------------------------------------------------ */

export function scorecardLines(name: string, r: ShowResult): string[] {
  const out = [
    'STATIC FALLS LIVE! OFFICIAL SCORECARD',
    `Student: ${name || '(no name)'}`,
    `Finished: ${new Date(r.finishedAt).toLocaleString()}`,
    `SHOW SCORE: ${r.score}`,
    `Accuracy (rounds 1–4, no bonuses): ${r.accuracy}%${r.accuracy >= CLEAR_SIGNAL ? '  ★ CLEAR SIGNAL' : ''}`,
    `Verification code: ${formatPass(r.verify)}`,
    '',
    ...r.rounds.map((x, i) => `Round ${i + 1}, ${x.name}: ${x.earned} / ${x.possible}`),
    r.wager ? `Round 5, THE FEED’s Challenge: bet ${r.wager.bet}, ${r.wager.won ? 'WON' : 'lost'}` : 'Round 5, THE FEED’s Challenge: no bet',
    `Best streak: ${r.bestStreak} in a row`,
    `Lifelines used: ${r.lifelinesUsed.length ? r.lifelinesUsed.join(', ') : 'none'}`,
    '',
    'FINAL BROADCAST (teacher-scored)',
    `Essential Question: ${r.eq}`,
    r.text || '(blank)',
  ]
  return out
}
