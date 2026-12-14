/**
 * All of the Unit 1 "Self Reflection" learning content lives here.
 * Scenes (src/game/scenes.ts) decide *where* a lesson is triggered;
 * this file decides *what* a student reads, watches and answers.
 */

export type ItemId =
  | 'map'
  | 'notes'
  | 'journal'
  | 'diary'
  | 'remote'
  | 'tube-red'
  | 'tube-orange'
  | 'tube-yellow'
  | 'tube-green'
  | 'tube-blue'

export type SpeakerId =
  | 'player'
  | 'kinescope'
  | 'okafor'
  | 'rosa'
  | 'gus'
  | 'jordan'
  | 'marcus'
  | 'priya'
  | 'feed'
  | 'narrator'

export type Line = { who: SpeakerId; text: string }

export type VideoId = 'pbs' | 'oneil' | 'dilemma' | 'pariser'

export type Video = {
  title: string
  source: string
  embed: string
  url: string
  /** Professor Kinescope's recap: a plain-language summary, not a verbatim transcript. */
  recap: string[]
}

export const VIDEOS: Record<VideoId, Video> = {
  pbs: {
    title: 'Who (or What) Controls What You See on Social Media?',
    source: 'Above The Noise · KQED / PBS',
    embed: 'https://player.pbs.org/viralplayer/3066373480/',
    url: 'https://www.pbs.org/video/who-or-what-controls-what-you-see-on-social-media-9nyoa1/',
    recap: [
      'Ever wonder why your feed shows you THIS video and not THAT one? It is not random. Social apps and search engines use recommendation algorithms: sets of computer instructions that decide what lands in front of you.',
      'Those algorithms watch what you do. What you like, comment on, share, search for and follow, and even how long you pause on a post before you keep scrolling.',
      'They use those signals to predict what will keep you engaged, because more time in the app means more ads the company can show you. Your attention is what is being sold.',
      'That can be great! You discover creators, music and communities you love. But it can also mean you mostly see things that match what you already think, like or feel.',
      'When a feed keeps serving more of the same, it can shape your ideas, your mood, and even what you believe "everyone" thinks.',
      'The good news: you are not powerless. Searching on purpose, following different kinds of voices, checking other sources, and asking "why was this recommended to me?" all put you back in the driver\'s seat.',
    ],
  },
  oneil: {
    title: "The Truth About Algorithms | Cathy O'Neil",
    source: 'RSA (Royal Society of Arts)',
    embed: 'https://www.youtube-nocookie.com/embed/heQzqX35c9A',
    url: 'https://www.youtube.com/watch?v=heQzqX35c9A',
    recap: [
      "Data scientist Cathy O'Neil says algorithms are not magic, and they are not neutral.",
      'Her example: cooking dinner for her family is an algorithm. She uses data (the ingredients in her kitchen) and her own definition of success (her kids eat their vegetables). Her kids might define success very differently!',
      'So every algorithm has two key ingredients: the data it learns from, and somebody\'s definition of success. As she puts it, algorithms are opinions embedded in code.',
      'When a company builds a social app, "success" is often engagement: clicks, watch time and shares. Not your well-being, and not a balanced view of the world.',
      'She warns about algorithms that are widespread, secret and destructive, used to make big decisions about people without anyone being able to question them.',
      'Her takeaway: always ask who built the algorithm, what it is optimizing for, and who gets hurt when it is wrong.',
    ],
  },
  dilemma: {
    title: 'The Social Dilemma: Bonus Clip, The Mental Health Dilemma',
    source: 'Exposure Labs',
    embed: 'https://www.youtube-nocookie.com/embed/PEOm7u8Cysg',
    url: 'https://www.youtube.com/watch?v=PEOm7u8Cysg',
    recap: [
      'In this clip, former tech insiders and researchers look at how social media connects to teen mental health.',
      'Researchers point to rising rates of anxiety and depression among teens, especially girls, beginning around the time social media moved onto smartphones in the early 2010s.',
      'Apps are built with persuasive design. Push notifications pull you back in. Infinite scroll removes natural stopping points. Likes give quick bursts of social approval.',
      'Together these create a feedback loop: the app learns what hooks you, shows you more of it, and you keep coming back, sometimes without ever deciding to.',
      'Constantly comparing yourself to filtered, edited images can make people feel worse about how they look and how their lives measure up.',
      'The big idea: these tools were designed to capture attention. Noticing the design is the first step to using the tools on your own terms.',
    ],
  },
  pariser: {
    title: 'Beware online "filter bubbles" | Eli Pariser',
    source: 'TED',
    embed: 'https://www.youtube-nocookie.com/embed/B8ofWFx525s',
    url: 'https://www.youtube.com/watch?v=B8ofWFx525s',
    recap: [
      'Eli Pariser noticed something strange: his conservative friends had quietly disappeared from his Facebook feed. Facebook saw he clicked more on his liberal friends\' links and edited the others out, without asking him.',
      'Google personalizes too. He asked two friends to search "Egypt" at the same time. One got news about the protests happening there. The other got travel information and nothing about the protests at all.',
      'He calls this a "filter bubble": your own personal, unique universe of information that you live in online. You do not choose what gets in, and you cannot see what gets edited out.',
      'He compares it to food. Algorithms tend to serve "information dessert" (what we click on impulsively) instead of a balanced information diet that includes important, challenging, or different points of view.',
      'Human newspaper editors used to be the gatekeepers. Now algorithms are the gatekeepers, but they do not have built-in ethics or a sense of civic responsibility.',
      'His request: algorithms should show us not only what is relevant, but also what is uncomfortable, challenging and important, and they should be transparent enough that we can see and control what gets filtered.',
    ],
  },
}

export type JournalId = 'j1' | 'j2' | 'j3'

export const JOURNAL_RULES = {
  quote: '“Quantity produces quality. If you only write a few things, you’re doomed.”',
  quoteBy: 'Ray Bradbury',
  rules: [
    'Write at least 250 words unless noted otherwise. You can always go beyond the minimum!',
    'Stuck? You may deviate slightly from the exact prompt. Just make a note that you did and keep writing. This is not an excuse to ignore the prompt completely.',
    'Label every entry with the date and the general prompt title.',
    'Journals are handwritten and completed during provided class time.',
    'Need extra time? Finish it and have it ready to turn in the next day. Entries are usually collected in sets of five.',
  ],
}

export const JOURNALS: Record<JournalId, { number: number; title: string; prompt: string[] }> = {
  j1: {
    number: 1,
    title: 'Biggest Impact',
    prompt: [
      'Look at your class media list/map and the Zones of Information. Then answer:',
      'Which medium do you spend the most time with, and why?',
      'Which type of information zone has the biggest impact on you, and why?',
    ],
  },
  j2: {
    number: 2,
    title: 'Algorithms and your view of the world',
    prompt: [
      'Think about the apps or platforms you use most (YouTube, Instagram, TikTok, Spotify, Netflix…) and how algorithms decide what appears in your feeds. Explore questions like:',
      'Does your feed mostly match what you already believe, or does it show you different perspectives?',
      'When has your feed seemed to “know” you really well?',
      'Do algorithms make people more open-minded, or more stuck in their views?',
      'How does this affect how you understand current events and other groups of people?',
      'How much control do you actually have over the information you consume?',
      'Respond to or include at least one specific idea from the videos.',
    ],
  },
  j3: {
    number: 3,
    title: 'The way we think',
    prompt: [
      'After watching Eli Pariser’s talk on filter bubbles and reading about Neil Postman’s idea that the type of media we use changes the way we think, reflect on how these two ideas connect:',
      'How do Pariser’s filter bubbles illustrate Postman’s idea?',
      'How do the algorithms of apps you use (Instagram, TikTok, YouTube, Snapchat…) act like a medium that teaches you how to see the world?',
      'Where do you notice a “filter bubble” in your own life, and how does it affect your beliefs about other people or issues?',
      'Use examples from the talk and the reading, but focus mostly on your own online experiences and habits.',
    ],
  },
}

export const ESSENTIAL_QUESTIONS = [
  'How does the constant change of media impact you?',
  'How do our personal identities and backgrounds influence how we consume, interpret, and create media?',
  'How can we become more mindful consumers and creators of media?',
]

export type Step =
  | { kind: 'info'; title: string; body: string[]; quote?: { text: string; by: string } }
  | { kind: 'video'; video: VideoId }
  | {
      kind: 'mc'
      id: string
      prompt: string
      options: string[]
      answer: number
      hint: string
      explain: string
    }
  | {
      kind: 'multi'
      id: string
      prompt: string
      options: string[]
      answers: number[]
      hint: string
      explain: string
    }
  | {
      kind: 'classify'
      id: string
      prompt: string
      categories: string[]
      items: { text: string; answer?: string; note: string }[]
      requireWhy?: boolean
    }
  | { kind: 'text'; id: string; prompt: string; minWords: number; helper?: string }
  | { kind: 'journal'; journal: JournalId }

export type LessonId =
  | 'media'
  | 'diary'
  | 'consume'
  | 'algorithms'
  | 'more-algorithms'
  | 'ava'
  | 'jordan'
  | 'marcus'
  | 'priya'
  | 'bubbles'
  | 'essential'

export type Lesson = {
  id: LessonId
  title: string
  slideRef: string
  steps: Step[]
  reward?: ItemId
  outro: Line[]
}

export const LESSONS: Record<LessonId, Lesson> = {
  media: {
    id: 'media',
    title: 'Room 101: What Is Media?',
    slideRef: 'Media · Daily Journal · Journal #1',
    reward: 'tube-red',
    steps: [
      {
        kind: 'info',
        title: 'MEDIA',
        body: [
          'Media is any channel or tool humans use to communicate, share information, or tell stories.',
          'It includes PRINT (books, newspapers, posters), BROADCAST (TV, radio), DIGITAL (apps, websites, games, streaming) and ORAL forms (speeches, storytelling, conversation).',
          'Fun fact: “media” is the plural of “medium.” One TV show uses a medium. All the channels together are media.',
          '← ← Zones of Information: your class sorted media into zones on your media list/map. Keep those zones in mind!',
        ],
      },
      {
        kind: 'mc',
        id: 'media-def',
        prompt: 'Which statement best defines MEDIA?',
        options: [
          'Only news outlets, like newspapers and TV news',
          'Any channel or tool humans use to communicate, share information, or tell stories',
          'Anything you look at on a screen',
          'Social media apps',
        ],
        answer: 1,
        hint: 'Think bigger. Media includes things with no screen at all.',
        explain: 'Right! Media is any channel or tool used to communicate, share info, or tell stories.',
      },
      {
        kind: 'multi',
        id: 'media-forms',
        prompt: 'Which of these count as forms of media? Select ALL that apply.',
        options: ['Print', 'Broadcast', 'Digital', 'Oral', 'Only things with a screen'],
        answers: [0, 1, 2, 3],
        hint: 'Four of these are forms named on the chalkboard. One is a trap.',
        explain: 'Exactly. Print, broadcast, digital AND oral. Grandpa telling a story at dinner is media too!',
      },
      {
        kind: 'mc',
        id: 'media-plural',
        prompt: '“Media” is the plural of which word?',
        options: ['Mediate', 'Medium', 'Median', 'Meteor'],
        answer: 1,
        hint: 'Check the fun fact on the chalkboard.',
        explain: 'Yep: one medium, many media.',
      },
      {
        kind: 'info',
        title: 'Daily Journal: Instructions & Expectations',
        quote: { text: JOURNAL_RULES.quote, by: JOURNAL_RULES.quoteBy },
        body: JOURNAL_RULES.rules,
      },
      {
        kind: 'mc',
        id: 'journal-min',
        prompt: 'Unless noted otherwise, what is the minimum length of a journal entry?',
        options: ['100 words', '150 words', '250 words', 'One page, any length'],
        answer: 2,
        hint: 'Remember Bradbury: quantity produces quality.',
        explain: 'Right: 250 words minimum, and you can always write more.',
      },
      {
        kind: 'mc',
        id: 'journal-stuck',
        prompt: 'You are stuck on a journal prompt. What is allowed?',
        options: [
          'Skip the prompt and write about anything you want',
          'Deviate slightly from the prompt, make a note that you did, and keep going',
          'Leave the entry blank and do it next week',
          'Type it on your phone instead',
        ],
        answer: 1,
        hint: 'You can bend the prompt, but not ignore it.',
        explain: 'Correct. A small detour is fine if you note it. Ignoring the prompt is not.',
      },
      {
        kind: 'multi',
        id: 'journal-label',
        prompt: 'What must every journal entry be labeled with? Select ALL that apply.',
        options: ['The date', 'The general prompt title', 'Your word count', 'Your favorite app'],
        answers: [0, 1],
        hint: 'Two labels help your teacher find each entry in a set.',
        explain: 'Date + prompt title. That is it!',
      },
      {
        kind: 'mc',
        id: 'journal-time',
        prompt: 'You run out of class time on a journal. What happens?',
        options: [
          'It is due at the end of the unit',
          'Finish it and have it ready to turn in the next day (entries are collected in sets of five)',
          'You get a zero',
          'You can email it whenever',
        ],
        answer: 1,
        hint: 'Journals are handwritten in class, and collected in sets.',
        explain: 'Right: finish it and bring it the next day. Entries are usually collected in sets of five.',
      },
      { kind: 'journal', journal: 'j1' },
      {
        kind: 'text',
        id: 'j1-medium',
        prompt: 'Field note (warm-up for Journal #1): Which medium do you spend the most time with, and why?',
        minWords: 15,
        helper: 'Just a few sentences here. Your full 250+ word entry goes in your handwritten journal.',
      },
      {
        kind: 'text',
        id: 'j1-zone',
        prompt: 'Field note: Which type of information zone has the biggest impact on you, and why?',
        minWords: 15,
      },
    ],
    outro: [
      { who: 'okafor', text: 'Excellent work. You clearly know your media from your medium.' },
      { who: 'okafor', text: 'Oh! This glowing thing fell out of the projector when the signal died. Take it.' },
      { who: 'narrator', text: 'You got the RED SIGNAL TUBE! (1 of 5)' },
      { who: 'okafor', text: 'Gus and Rosa at the Night Owl Diner have been tracking their media all week. Go see them.' },
    ],
  },

  diary: {
    id: 'diary',
    title: 'The Night Owl Diner: My Media Diary',
    slideRef: '4-Day Media Tracking · Media Diary example',
    reward: 'diary',
    steps: [
      {
        kind: 'info',
        title: '4-Day Media Tracking',
        body: [
          'Track your media for 4 days: ideally Wednesday through Friday PLUS one weekend day. Missed a weekday? Add an extra weekend day.',
          'Once or twice a day, jot down quick entries. Group similar activities together. Do NOT log every single song or scroll, and you don’t need to write it down at the exact moment you use it.',
          'At the end of each day, write a short reflection answering the three Daily Reflection Questions:',
          '1) Which type of media did you spend the most time with today?',
          '2) How did your media use make you feel overall? (energized, distracted, informed, anxious…)',
          '3) Was your media use mostly intentional or automatic today?',
        ],
      },
      {
        kind: 'mc',
        id: 'diary-days',
        prompt: 'Which days should you ideally track?',
        options: [
          'Monday through Thursday',
          'Wednesday through Friday, plus one weekend day',
          'Only the weekend',
          'Any single day',
        ],
        answer: 1,
        hint: 'Three weekdays and a bit of weekend.',
        explain: 'Right: Wed–Fri plus one weekend day. Missed a weekday? Add an extra weekend day.',
      },
      {
        kind: 'mc',
        id: 'diary-log',
        prompt: 'Rosa listened to 40 songs on the bus. How should she log it?',
        options: [
          'Write down all 40 song titles the moment each one plays',
          'Group it: “Music on the bus, about 1.5 hours”',
          'Skip it. Music doesn’t count as media',
          'Take 40 screenshots',
        ],
        answer: 1,
        hint: 'Quick entries, once or twice a day. Group similar activities.',
        explain: 'Exactly. Group similar activities and keep entries quick.',
      },
      {
        kind: 'multi',
        id: 'diary-questions',
        prompt: 'Select the THREE Daily Reflection Questions.',
        options: [
          'Which type of media did I spend the most time with today?',
          'How many followers did I gain today?',
          'How did my media use make me feel overall?',
          'Was my media use mostly intentional or automatic today?',
          'What was the funniest video I saw?',
        ],
        answers: [0, 2, 3],
        hint: 'Most time · how it felt · intentional vs. automatic.',
        explain: 'Those are the three. They turn a list into a reflection.',
      },
      {
        kind: 'info',
        title: 'Partial “My Media Diary” (Day 1 of 4)',
        body: [
          '“Today I spent the most time on entertainment media. It made me feel relaxed, but also distracted me from starting homework. Most of my media use felt automatic.”',
          'Notice how ONE short paragraph answers all three questions.',
        ],
      },
      {
        kind: 'mc',
        id: 'diary-example',
        prompt: 'In the example, how did the writer describe their media use?',
        options: ['Mostly intentional', 'Mostly automatic', 'They didn’t say', 'Totally balanced'],
        answer: 1,
        hint: 'Read the last sentence of the sample.',
        explain: 'Right: “Most of my media use felt automatic.”',
      },
      {
        kind: 'text',
        id: 'diary-mine',
        prompt:
          'Your turn: write a Day-1 style reflection about YESTERDAY. Answer all three Daily Reflection Questions.',
        minWords: 25,
        helper: 'Model it on the example: most time · how it felt · intentional or automatic.',
      },
    ],
    outro: [
      { who: 'rosa', text: 'That’s a real reflection. Here, take a blank Media Diary for your 4 days.' },
      { who: 'narrator', text: 'You got a MEDIA DIARY.' },
      { who: 'rosa', text: 'Gus has been staring at that TV for hours. Maybe you can snap him out of it?' },
    ],
  },

  consume: {
    id: 'consume',
    title: 'The Night Owl Diner: Active vs. Passive',
    slideRef: 'Active Consumption · Passive Consumption',
    reward: 'tube-orange',
    steps: [
      {
        kind: 'info',
        title: 'Active Consumption',
        body: [
          'Engaging thoughtfully and critically with content: questioning it, analyzing its purpose, considering its reliability, and reflecting on how it affects your beliefs or decisions.',
          'Key features: asking questions about source, intent, or perspective · comparing with other sources · reflecting on your own reactions and biases · making conscious choices about what to watch, read, or listen to.',
          'Examples: watching a political video and checking multiple news sources to verify facts · noticing WHY a social media post triggered a certain feeling · discussing a documentary with friends to understand different viewpoints.',
        ],
      },
      {
        kind: 'info',
        title: 'Passive Consumption',
        body: [
          'Absorbing content without much thought or reflection: accepting what you see, hear or read at face value, and rarely questioning intent, accuracy, or effect.',
          'Key features: scrolling, watching, or listening without critical thinking · accepting information as true without verification · letting algorithms or recommendations dictate what you see · being influenced emotionally or behaviorally without awareness.',
          'Examples: watching recommended YouTube videos for hours without thinking about why they were suggested · sharing posts without checking accuracy · absorbing headlines without reading the full article.',
        ],
      },
      {
        kind: 'classify',
        id: 'consume-sort',
        prompt: 'Help Gus sort what the diner regulars did today: ACTIVE or PASSIVE?',
        categories: ['Active', 'Passive'],
        items: [
          {
            text: 'Watched a political video, then checked three news sources to verify its facts',
            answer: 'Active',
            note: 'Comparing with other sources = active.',
          },
          {
            text: 'Shared a shocking post without checking if it was true',
            answer: 'Passive',
            note: 'Accepting info without verification = passive.',
          },
          {
            text: 'Watched recommended videos for three hours without wondering why they were suggested',
            answer: 'Passive',
            note: 'Letting the algorithm drive = passive.',
          },
          {
            text: 'Noticed a post made them angry and asked themselves why',
            answer: 'Active',
            note: 'Reflecting on your own reactions = active.',
          },
          {
            text: 'Read only the headlines and decided they knew the story',
            answer: 'Passive',
            note: 'Absorbing headlines without the full article = passive.',
          },
          {
            text: 'Talked about a documentary with friends to hear different viewpoints',
            answer: 'Active',
            note: 'Discussing to understand other perspectives = active.',
          },
        ],
      },
      {
        kind: 'mc',
        id: 'consume-key',
        prompt: 'What is the BIGGEST difference between active and passive consumption?',
        options: [
          'Active means using media more hours per day',
          'Active means questioning and reflecting; passive means accepting at face value',
          'Passive only happens on TV',
          'Active means posting your own content',
        ],
        answer: 1,
        hint: 'It’s not about how much. It’s about how you think while you consume.',
        explain: 'Yes! The same video can be active or passive depending on how you engage with it.',
      },
    ],
    outro: [
      { who: 'gus', text: 'Huh. I’ve been watching the same cooking channel since breakfast. Didn’t even pick it.' },
      { who: 'gus', text: 'Found this rattling around in the TV. Kinescope will know what it is.' },
      { who: 'narrator', text: 'You got the ORANGE SIGNAL TUBE! (2 of 5)' },
    ],
  },

  algorithms: {
    id: 'algorithms',
    title: 'Kinescope TV Repair: ALGORITHMS',
    slideRef: 'Algorithms (PBS video)',
    reward: 'remote',
    steps: [
      {
        kind: 'info',
        title: 'ALGORITHMS',
        body: [
          'The content you see on social apps and search engines isn’t random. It is super curated by recommendation algorithms: the computer instructions that decide what to show you.',
          'Watch the video (or read my recap), then you will judge three scenarios.',
        ],
      },
      { kind: 'video', video: 'pbs' },
      {
        kind: 'classify',
        id: 'algo-scenarios',
        prompt: 'Active, Passive, or It Depends? Choose one for each scenario AND explain why.',
        categories: ['Active', 'Passive', 'It Depends'],
        requireWhy: true,
        items: [
          {
            text: 'Binge-watching 3 episodes of a show because Netflix autoplays them',
            note: 'Many people say Passive: autoplay made the choice. It could be Active if you decided ahead of time to watch three.',
          },
          {
            text: 'Searching “best workout playlist” and listening while exercising',
            note: 'Often It Depends: the search was intentional, but are you questioning WHY those results came up first?',
          },
          {
            text: 'Researching for an essay by checking 3 different news sites',
            note: 'Usually Active: comparing multiple sources is a key feature of active consumption.',
          },
        ],
      },
      {
        kind: 'mc',
        id: 'algo-def',
        prompt: 'What is a recommendation algorithm?',
        options: [
          'A random shuffle of every video online',
          'Computer instructions that decide what content to show you',
          'A person at the company who picks your videos',
          'A setting you turn on to see only your friends',
        ],
        answer: 1,
        hint: 'Check the slide on the workbench.',
        explain: 'Right. And they mostly decide based on what keeps you engaged.',
      },
    ],
    outro: [
      { who: 'kinescope', text: 'Splendid! You can judge a scenario AND defend it. Take this old remote. It will come in handy.' },
      { who: 'narrator', text: 'You got a TV REMOTE.' },
      { who: 'kinescope', text: 'Now USE it on that dusty set to the right of my workbench. There is MORE to learn about algorithms.' },
    ],
  },

  'more-algorithms': {
    id: 'more-algorithms',
    title: 'Kinescope TV Repair: More About Algorithms',
    slideRef: "More About Algorithms (Cathy O'Neil · The Social Dilemma) · Journal #2",
    reward: 'tube-yellow',
    steps: [
      { kind: 'video', video: 'oneil' },
      {
        kind: 'mc',
        id: 'oneil-key',
        prompt: 'According to Cathy O’Neil, what are the two key ingredients of every algorithm?',
        options: [
          'Speed and electricity',
          'The data it uses and someone’s definition of success',
          'Likes and comments',
          'A computer and the internet',
        ],
        answer: 1,
        hint: 'Remember her dinner example: ingredients… and what counts as a “good” dinner.',
        explain: 'Yes: data + a definition of success. That is why she calls algorithms “opinions embedded in code.”',
      },
      { kind: 'video', video: 'dilemma' },
      {
        kind: 'mc',
        id: 'dilemma-loop',
        prompt: 'What has created a feedback loop that keeps users hooked?',
        options: [
          'Persuasive design techniques like push notifications and infinite scroll',
          'Slow internet speeds',
          'Teachers assigning homework online',
          'Phones getting bigger screens',
        ],
        answer: 0,
        hint: 'Think about the design tricks that pull you back and remove stopping points.',
        explain: 'Right. Persuasive design (notifications, infinite scroll) creates a loop that keeps us coming back.',
      },
      { kind: 'journal', journal: 'j2' },
      {
        kind: 'text',
        id: 'j2-idea',
        prompt:
          'Field note for Journal #2: Name ONE specific idea from these videos and connect it to an app you use.',
        minWords: 20,
      },
    ],
    outro: [
      { who: 'kinescope', text: 'Opinions embedded in code… and code embedded in your pocket. Good thinking.' },
      { who: 'narrator', text: 'The old set coughs out a glowing tube. You got the YELLOW SIGNAL TUBE! (3 of 5)' },
      { who: 'kinescope', text: 'Next stop: the Feedback Loop Arcade. Some of your classmates have been there for DAYS.' },
    ],
  },

  ava: {
    id: 'ava',
    title: 'Case Study Example: Fitness to Body Image Pressure',
    slideRef: 'Case Study Example (Ava)',
    steps: [
      {
        kind: 'info',
        title: 'Ava’s Story',
        body: [
          'Ava wants to get in shape for soccer season. She searches YouTube for “10-Minute Ab Workout” and watches a few fitness influencer videos.',
          'Within days her feed fills with thumbnails like “How I Lost 20 Pounds in 2 Weeks!”, “What I Eat in a Day (1200 Calories Edition)” and “Summer Body Transformation: No Excuses!”',
          'At first she is motivated. Soon she starts comparing herself to influencers, sees constant ads for protein powders, diet pills and gym clothes, checks her body in the mirror more often, and worries about eating “the wrong foods.”',
        ],
      },
      {
        kind: 'text',
        id: 'ava-assume',
        prompt: 'Large group discussion: What does the algorithm assume about Ava?',
        minWords: 8,
      },
      {
        kind: 'text',
        id: 'ava-good-bad',
        prompt: 'How could this be positive? How could it be harmful?',
        minWords: 12,
      },
      {
        kind: 'info',
        title: 'Analysis',
        body: [
          'WHY: The algorithm tracks watch time and clusters Ava with other viewers who clicked workout content.',
          'BENEFITS: feeling motivated to exercise · discovering reliable routines or nutrition info · a sense of belonging in an online fitness community.',
          'HARMS: exposure to extreme or dangerous diet advice · body image anxiety from idealized influencers · a narrowed feed lacking balanced health information.',
          'LONG-TERM: Ava could become more health-conscious, but she risks tying her self-worth to media-constructed body standards. One neutral choice can shift an entire media diet, fast.',
        ],
      },
      {
        kind: 'mc',
        id: 'ava-why',
        prompt: 'Why did Ava’s feed change so quickly?',
        options: [
          'Ava asked YouTube for diet content',
          'The algorithm tracked her watch time and grouped her with viewers who clicked workout content',
          'Her friends sent her those videos',
          'It was random',
        ],
        answer: 1,
        hint: 'Look at the WHY in the analysis.',
        explain: 'Right. Watch time + clustering with similar viewers. One search shifted everything.',
      },
    ],
    outro: [{ who: 'narrator', text: 'The blue cabinet flashes: EXAMPLE COMPLETE. Now help your classmates!' }],
  },

  jordan: {
    id: 'jordan',
    title: 'Case Study #1: YouTube Spiral',
    slideRef: 'Case Study #1 (Jordan)',
    steps: [
      {
        kind: 'info',
        title: 'Jordan’s Story',
        body: [
          'Jordan, a high school junior who likes documentaries, clicks on a dramatic, funny 45-minute video: “The Earth Isn’t Round? A Flat-Earth Investigation.” Jordan doesn’t fully believe it, but watches almost the whole thing.',
          'Over the next week, Jordan’s recommendations fill up: “Moon Landing Hoax: What NASA Doesn’t Want You to Know,” “Chemtrails: Are We Being Poisoned from Above?” and “5G Towers and the Government’s Secrets.”',
          'Out of curiosity Jordan clicks a few. Soon the homepage is almost entirely conspiracy content.',
        ],
      },
      {
        kind: 'mc',
        id: 'jordan-why',
        prompt: 'Why did the algorithm recommend this content to Jordan?',
        options: [
          'Jordan searched for conspiracy theories',
          'Jordan watched almost all of a 45-minute video, so the algorithm read that as strong interest',
          'Jordan’s teacher assigned it',
          'YouTube shows everyone conspiracy videos',
        ],
        answer: 1,
        hint: 'What does watch time tell an algorithm?',
        explain: 'Right. Long watch time is a powerful signal, even if you don’t believe what you’re watching.',
      },
      { kind: 'text', id: 'jordan-benefits', prompt: 'What are the potential benefits?', minWords: 8 },
      { kind: 'text', id: 'jordan-harms', prompt: 'What are the potential harms?', minWords: 8 },
      {
        kind: 'text',
        id: 'jordan-worldview',
        prompt: 'How might this change Jordan’s worldview over time?',
        minWords: 12,
      },
    ],
    outro: [
      { who: 'jordan', text: 'Whoa… I just wanted a funny documentary. I should probably search for some actual science.' },
      { who: 'jordan', text: 'Thanks for pulling me out of the spiral.' },
    ],
  },

  marcus: {
    id: 'marcus',
    title: 'Case Study #2: TikTok Echo',
    slideRef: 'Case Study #2 (Marcus)',
    steps: [
      {
        kind: 'info',
        title: 'Marcus’s Story',
        body: [
          'Marcus, 17, follows political TikTok creators who make funny videos about current events. He likes, comments on and shares their posts.',
          'His “For You Page” becomes dominated by that single political viewpoint, using humor, sarcasm and catchy sounds. Opposing opinions rarely appear.',
          'The comments are often aggressive and mock anyone who disagrees. Marcus starts believing that “everyone” thinks his way, and that the other side is clueless or dangerous.',
        ],
      },
      {
        kind: 'text',
        id: 'marcus-politics',
        prompt: 'What effect might this have on Marcus’s understanding of politics?',
        minWords: 10,
      },
      {
        kind: 'text',
        id: 'marcus-civic',
        prompt: 'How does this impact civic discourse and empathy?',
        minWords: 10,
      },
      {
        kind: 'mc',
        id: 'marcus-whole',
        prompt: 'Is it possible Marcus believes he is seeing “the whole picture”?',
        options: [
          'No. Everyone can tell when their feed is one-sided',
          'Yes. When nearly everything in your feed agrees, it can feel like everyone agrees',
          'No. TikTok shows every viewpoint equally',
          'Only if he has the app open all day',
        ],
        answer: 1,
        hint: 'What does an echo sound like from the inside?',
        explain: 'Yes. An echo chamber feels like the whole world from the inside. That is what makes it powerful.',
      },
    ],
    outro: [
      { who: 'marcus', text: 'I guess my feed isn’t the whole country… I should follow some people I disagree with.' },
      { who: 'marcus', text: 'Not to fight with them. Just to actually understand.' },
    ],
  },

  priya: {
    id: 'priya',
    title: 'Case Study #3: Spotify Discover Weekly',
    slideRef: 'Case Study #3 (Priya)',
    steps: [
      {
        kind: 'info',
        title: 'Priya’s Story',
        body: [
          'Priya is a pop music fan. A friend recommends an indie folk song and Priya listens three times.',
          'Spotify notices. Her Discover Weekly fills with similar artists like Phoebe Bridgers, Hozier and The Lumineers.',
          'She loves the vibe, explores concerts and merch, and follows playlists like “Sad Indie Rainy Day” and “Coffeehouse Acoustic.” She starts identifying as someone with “indie taste” and feels proud to have moved beyond mainstream pop.',
          'But she realizes she rarely listens to the other genres she used to love.',
        ],
      },
      {
        kind: 'text',
        id: 'priya-positive',
        prompt: 'What is positive about this recommendation system?',
        minWords: 8,
      },
      {
        kind: 'text',
        id: 'priya-downsides',
        prompt: 'Are there any downsides (like narrowing her to a single genre)?',
        minWords: 8,
      },
      {
        kind: 'text',
        id: 'priya-identity',
        prompt: 'How might Priya’s identity as a “music person” be shaped by algorithmic discovery?',
        minWords: 12,
      },
    ],
    outro: [
      { who: 'priya', text: 'I DO still love pop. And K-pop. And my dad’s old salsa records. Why did I stop?' },
      { who: 'priya', text: 'Making a playlist myself tonight. No algorithm allowed.' },
    ],
  },

  bubbles: {
    id: 'bubbles',
    title: 'Broadcast Tower: Filter Bubbles',
    slideRef: 'Filter Bubbles (Eli Pariser) · Journal #3',
    reward: 'tube-blue',
    steps: [
      {
        kind: 'info',
        title: 'Filter Bubbles',
        body: [
          'THE FEED: “Why would you leave? Inside my bubble you only see what you LIKE.”',
          'Watch Eli Pariser’s talk (or have Professor Kinescope read you the recap), then answer the three questions to break the bubble.',
        ],
      },
      { kind: 'video', video: 'pariser' },
      {
        kind: 'text',
        id: 'bubble-where',
        prompt:
          'Where do you think algorithms most influence the media you see? (TikTok, Instagram, YouTube, Spotify, Google search…)',
        minWords: 12,
      },
      {
        kind: 'text',
        id: 'bubble-shown',
        prompt: 'What kinds of content do you think you’re shown more often because of your interests?',
        minWords: 12,
      },
      {
        kind: 'text',
        id: 'bubble-missing',
        prompt: 'What types of perspectives, voices, or information might be MISSING from your feed?',
        minWords: 12,
      },
      {
        kind: 'mc',
        id: 'bubble-def',
        prompt: 'According to Pariser, what is a filter bubble?',
        options: [
          'A setting that blocks inappropriate content',
          'Your personal, unique universe of information online, where you don’t choose what gets in or see what gets left out',
          'A group chat with close friends',
          'A pop-up ad',
        ],
        answer: 1,
        hint: 'The scary part is what you CAN’T see.',
        explain: 'Exactly. The bubble is invisible from the inside.',
      },
      {
        kind: 'info',
        title: 'Neil Postman: The Medium Changes the Way We Think',
        body: [
          'Media critic Neil Postman argued that the TYPE of media we use doesn’t just deliver information. It changes HOW we think, what we pay attention to, and what we consider important.',
          'Now connect it: if an algorithmic feed is a medium, what is it teaching you about how to see the world?',
        ],
      },
      { kind: 'journal', journal: 'j3' },
    ],
    outro: [
      { who: 'feed', text: 'N-n-no… you can SEE the edges of the bubble? Fine. FINE. Take your “perspective.”' },
      { who: 'narrator', text: 'You got the BLUE SIGNAL TUBE! (5 of 5)' },
      { who: 'kinescope', text: 'All five tubes! Put them in the console and bring the signal back!' },
    ],
  },

  essential: {
    id: 'essential',
    title: 'Signal Restored: Self Reflection',
    slideRef: 'Unit 1 Essential Questions',
    steps: [
      {
        kind: 'info',
        title: 'Unit 1: Self Reflection',
        body: [
          'The tower hums back to life. Every screen in Static Falls flickers, and this time, people look up.',
          'Before you go, answer the Essential Questions for this unit in your own words.',
        ],
      },
      { kind: 'text', id: 'eq-1', prompt: ESSENTIAL_QUESTIONS[0], minWords: 15 },
      { kind: 'text', id: 'eq-2', prompt: ESSENTIAL_QUESTIONS[1], minWords: 15 },
      { kind: 'text', id: 'eq-3', prompt: ESSENTIAL_QUESTIONS[2], minWords: 15 },
    ],
    outro: [],
  },
}

export const ITEMS: Record<ItemId, { name: string; description: string }> = {
  map: { name: 'Town Map', description: 'A hand-drawn map of Static Falls. Use it to travel.' },
  notes: {
    name: 'Field Notes',
    description: 'Every answer you write is saved here. You can copy, download or print them for your teacher.',
  },
  journal: {
    name: 'Composition Notebook',
    description: 'Your journal assignments and the Daily Journal rules. Remember: these get HANDWRITTEN.',
  },
  diary: {
    name: 'Media Diary',
    description: 'Track 4 days (Wed–Fri + 1 weekend day). Quick grouped entries + 3 reflection questions daily.',
  },
  remote: { name: 'TV Remote', description: 'A chunky old remote. The battery cover is held on with tape.' },
  'tube-red': { name: 'Red Signal Tube', description: 'Signal tube 1 of 5. It hums: “print · broadcast · digital · oral.”' },
  'tube-orange': { name: 'Orange Signal Tube', description: 'Signal tube 2 of 5. It flickers between ACTIVE and PASSIVE.' },
  'tube-yellow': { name: 'Yellow Signal Tube', description: 'Signal tube 3 of 5. Faintly smells like opinions embedded in code.' },
  'tube-green': { name: 'Green Signal Tube', description: 'Signal tube 4 of 5. Won from the Feedback Loop Arcade.' },
  'tube-blue': { name: 'Blue Signal Tube', description: 'Signal tube 5 of 5. Pried from inside a filter bubble.' },
}

export const TUBES: ItemId[] = ['tube-red', 'tube-orange', 'tube-yellow', 'tube-green', 'tube-blue']
