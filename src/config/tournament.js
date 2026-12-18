// Centralized configuration for Community Centre handover.
// Future volunteers can update branding, URLs, rewards, and credits here without hunting through components.

export const TOURNAMENT_CONFIG = {
  appName: 'Uno Tracker',
  organisation: 'Care Community Services Society',
  tagline: 'Youth UNO Team Tournament',
  liveUrl: 'https://uno-tracker-f0143.web.app',
  liveUrlDisplay: 'uno-tracker-f0143.web.app',
  qrCodeSrc: '/qr-code.png',
  roundSeconds: 900, // 15 minutes
  rewards: {
    title: "This Week's Winner Reward",
    subtitle: 'A bubble tea of their choice!',
    items: [
      { name: 'Chagee', src: '/chagee-1.svg' },
      { name: 'iTea', src: '/itea.jpeg' },
      { name: 'KOI', src: '/koilogo.jpg' },
    ],
  },
  credits: {
    group: 'Built by NTU CSL Students (Group 2 Tuesday) for CCSS',
    members: [
      { name: 'Lim Chin Neng', email: 'clim229@e.ntu.edu.sg' },
      { name: 'Gia Bianca Napay Castillo', email: 'giabianc001@e.ntu.edu.sg' },
      { name: 'Ong Si Qi', email: 'ongs0158@e.ntu.edu.sg' },
      { name: 'Sun Mohan', email: 'msun007@e.ntu.edu.sg' },
      { name: 'Moh Wen Jun Dominic', email: 'dmoh003@e.ntu.edu.sg' },
      { name: 'Muhammad Izzan Bin Razak', email: 'muha0325@e.ntu.edu.sg' },
    ],
  },
  partners: [
    {
      id: 'ccss',
      label: 'Care Community Services Society (CCSS)',
      logoSrc: '/partners/ccss-logo-white.png',
      logoClass: 'h-7 sm:h-8',
      href: 'https://www.ccsscares.sg/about-us/',
    },
    {
      id: 'ntu',
      label: 'Nanyang Technological University (NTU)',
      logoSrc: '/partners/ntu-logo-white.png',
      logoClass: 'h-8 sm:h-9',
      href: 'https://www.ntu.edu.sg/',
    },
    {
      id: 'ntu-csl',
      label: 'NTU Community Service Learning (CSL)',
      wordmark: 'NTU',
      badge: 'CSL',
      sub: 'Care, Serve, Learn',
      href: 'https://www.ntu.edu.sg/',
    },
    {
      id: 'github',
      label: 'GitHub Repository — uno-tracker-ccss',
      wordmark: 'GitHub',
      sub: 'uno-tracker-ccss',
      href: 'https://github.com/zanceballos/uno-tracker-ccss',
      icon: 'github',
    },
  ],
}

export const STATUS_META = {
  upcoming: {
    label: 'Upcoming',
    short: 'Setup',
    headline: 'Coming Soon',
    summary: 'Registration opens shortly. Get ready to pick your team!',
    tone: 'blue',
  },
  registration: {
    label: 'Registration Open',
    short: 'Register',
    headline: 'Registration Is Open',
    summary: 'Pick a team or join the mix before the tables lock.',
    tone: 'green',
  },
  closed: {
    label: 'Teams Locked',
    short: 'Teams Set',
    headline: 'Teams Are Locked',
    summary: 'Check your roster — Round 1 table assignments are up next.',
    tone: 'yellow',
  },
  round1: {
    label: 'Round 1',
    short: 'R1',
    headline: 'Round 1 Live',
    summary: 'Find your table, deal 7 cards, and score points!',
    tone: 'green',
  },
  round2: {
    label: 'Round 2',
    short: 'R2',
    headline: 'Round 2 Live',
    summary: 'New tables, new rivals — every point counts toward the Top 3.',
    tone: 'green',
  },
  round3: {
    label: 'Round 3',
    short: 'R3',
    headline: 'Round 3 Live',
    summary: 'Final league round before the Top 3 advance to the Final.',
    tone: 'green',
  },
  playoff: {
    label: 'Tie-Break Play-Off',
    short: 'Play-Off',
    headline: 'Tie-Break Play-Off',
    summary: 'Tied teams face off in one decisive game for the final spot.',
    tone: 'yellow',
  },
  final: {
    label: 'Grand Final',
    short: 'Final',
    headline: 'Grand Final Live',
    summary: 'Top 3 teams battle for the tournament title!',
    tone: 'red',
  },
  done: {
    label: 'Finished',
    short: 'Done',
    headline: 'Tournament Complete',
    summary: 'Final standings are in — celebrate the champions!',
    tone: 'yellow',
  },
}
