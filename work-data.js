// Edit door colours and projects here. No build step needed.
// ─── DEFAULT DATA ──────────────────────────────────────────────
// Each project supports:
//   device: 'laptop' | 'mobile' | 'media'
//   mediaType: 'video' | 'image'
//   mediaUrl: URL or 'idb:<id>' (legacy videoUrl is auto-supported)
//   side: 'left' | 'right'
const DOOR_PALETTE = [
  { hex: '#162E93', name: 'Royal Blue' },
  { hex: '#670D2F', name: 'Burgundy' },
  { hex: '#27391C', name: 'Forest Green' },
  { hex: '#830000', name: 'Crimson' },
  { hex: '#412D15', name: 'Dark Walnut' },
  { hex: '#2D3F0E', name: 'Moss Olive' },
  { hex: '#57595B', name: 'Slate Gray' }
];

const DEFAULT_DATA = {
  categories: [
    {
      id: 'web',
      title: 'Web Developer',
      doorLabel: 'WEB\nDEVELOPER',
      color: '#162E93',
      hoverTitle: 'Web Development',
      tagline: 'END TO END, FROM SKETCH TO LIVE SITE',
      checklist: ['Discovery & planning', 'UX & visual design', 'Front-end & back-end development', 'Technical SEO & performance', 'Analytics, launch & ongoing support'],
      projects: [
        { id: 'w1', title: 'Aura Studio', subtitle: 'Portfolio platform for a design agency', desc: 'A minimal portfolio system with case-study layouts, smooth transitions, and a custom CMS.', tags: ['React', 'Node', 'CMS'], side: 'left', device: 'laptop', mediaType: 'video', mediaUrl: 'https://assets.mixkit.co/videos/preview/mixkit-abstract-technology-background-with-digital-elements-32570-large.mp4', poster: '' },
        { id: 'w2', title: 'FinTrack', subtitle: 'Personal finance dashboard', desc: 'Real-time expense tracking with budget insights, charts, and bank sync.', tags: ['Next.js', 'D3', 'Auth'], side: 'right', device: 'laptop', mediaType: 'video', mediaUrl: 'https://assets.mixkit.co/videos/preview/mixkit-digital-animation-of-futuristic-devices-99786-large.mp4', poster: '' },
        { id: 'w3', title: 'Kroma Store', subtitle: 'E-commerce for independent artists', desc: 'A curated marketplace with Stripe checkout, inventory management, and editorial product pages.', tags: ['Shopify', 'Hydrogen', 'Stripe'], side: 'left', device: 'laptop', mediaType: 'video', mediaUrl: 'https://assets.mixkit.co/videos/preview/mixkit-set-of-plateaus-seen-from-the-heights-in-a-sunset-26070-large.mp4', poster: '' }
      ]
    },
    {
      id: 'app',
      title: 'App Developer',
      doorLabel: 'APP\nDEVELOPER',
      color: '#670D2F',
      hoverTitle: 'App Development',
      tagline: 'iOS APPS BUILT END TO END',
      checklist: ['Product strategy & scoping', 'UX flows & wireframes', 'SwiftUI & SwiftData', 'Interaction & motion design', 'App Store launch & iteration'],
      projects: [
        { id: 'a1', title: 'Secret Vault', subtitle: 'A photo vault disguised as a calculator', desc: 'Looks like a calculator. Type your secret equation and double-tap % to open a private photo vault.', tags: ['iOS', 'Privacy', 'SwiftUI'], side: 'right', device: 'mobile', mediaType: 'video', mediaUrl: 'https://assets.mixkit.co/videos/preview/mixkit-hand-holding-a-smartphone-with-a-dark-screen-32284-large.mp4', poster: '' },
        { id: 'a2', title: 'Expense Tracker', subtitle: 'Personal finance, organised into books', desc: 'Spending grouped into expense books with budgets, income tracking, and search across every entry.', tags: ['iOS', 'Finance', 'Charts'], side: 'left', device: 'mobile', mediaType: 'video', mediaUrl: 'https://assets.mixkit.co/videos/preview/mixkit-typing-on-a-laptop-keyboard-2294-large.mp4', poster: '' },
        { id: 'a3', title: 'Brick Breaker', subtitle: 'Arcade game with pixel-art levels', desc: 'A fast arcade brick breaker with pixel-art levels, power-ups, and a pause menu.', tags: ['iOS', 'Game', 'SpriteKit'], side: 'right', device: 'mobile', mediaType: 'video', mediaUrl: 'https://assets.mixkit.co/videos/preview/mixkit-playing-a-video-game-on-a-tv-3094-large.mp4', poster: '' }
      ]
    },
    {
      id: 'uiux',
      title: 'UI/UX Designer',
      doorLabel: 'UI/UX\nDESIGNER',
      color: '#27391C',
      hoverTitle: 'UI/UX Design',
      tagline: 'RESEARCH FIRST, PIXELS SECOND',
      checklist: ['Brand & business needs analysis', 'User & competitor research', 'Information architecture & flows', 'Wireframes & high-fidelity UI', 'Interactive prototypes & testing'],
      projects: [
        { id: 'u1', title: 'Pulse Health', subtitle: 'Patient dashboard redesign', desc: 'Simplifying complex medical data into clear, calm interfaces for clinicians and patients.', tags: ['Figma', 'Research', 'Design System'], side: 'left', device: 'media', mediaType: 'image', mediaUrl: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1600&q=80', poster: '' },
        { id: 'u2', title: 'Nimbus Bank', subtitle: 'Mobile banking experience', desc: 'A reimagined banking app with instant transfers, smart budgeting, and transparent fees.', tags: ['Prototyping', 'Motion', 'iOS'], side: 'right', device: 'mobile', mediaType: 'video', mediaUrl: 'https://assets.mixkit.co/videos/preview/mixkit-close-up-of-a-person-using-a-tablet-4252-large.mp4', poster: '' },
        { id: 'u3', title: 'Orbit Learn', subtitle: 'EdTech platform for students', desc: 'An adaptive learning platform with progress tracking, peer study rooms, and bite-size lessons.', tags: ['UX', 'Web', 'Accessibility'], side: 'left', device: 'laptop', mediaType: 'video', mediaUrl: 'https://assets.mixkit.co/videos/preview/mixkit-student-working-on-a-laptop-in-a-library-4222-large.mp4', poster: '' }
      ]
    },
    {
      id: 'graphic',
      title: 'Graphic Designer',
      doorLabel: 'GRAPHIC\nDESIGNER',
      color: '#830000',
      hoverTitle: 'Graphic Design',
      tagline: 'VISUAL STORIES THAT SPEAK',
      checklist: ['Brand identity & logo systems', 'Social media creatives', 'Typography & layout design', 'Print & packaging', 'Campaign art direction'],
      projects: [
        { id: 'g1', title: 'Himsprint Rebrand', subtitle: 'Identity for a wellness brand', desc: 'A full rebrand with a warm, organic palette, custom typography, and flexible social templates.', tags: ['Branding', 'Identity', 'Illustrator'], side: 'right', device: 'media', mediaType: 'image', mediaUrl: 'https://images.unsplash.com/photo-1561070791-2526d30994b5?w=1600&q=80', poster: '' },
        { id: 'g2', title: 'Lux Water', subtitle: 'Packaging & campaign visuals', desc: 'Luxury water bottle packaging with metallic finishes and editorial campaign imagery.', tags: ['Packaging', 'Print', 'Campaign'], side: 'left', device: 'media', mediaType: 'image', mediaUrl: 'https://images.unsplash.com/photo-1541643600914-78b084683601?w=1600&q=80', poster: '' },
        { id: 'g3', title: 'Festival Identity', subtitle: 'Art direction for a music festival', desc: 'Bold, vibrant visual identity spanning posters, socials, and on-site signage.', tags: ['Art Direction', 'Poster', 'Social'], side: 'right', device: 'media', mediaType: 'video', mediaUrl: 'https://assets.mixkit.co/videos/preview/mixkit-crowd-at-a-music-festival-4216-large.mp4', poster: '' }
      ]
    }
  ]
};


// Journey timeline on the home page (editable in Admin > Story)
const DEFAULT_STORY = [
  {
    "id": "s1",
    "year": "2026",
    "date": "2026 – present",
    "title": "Next Chapter",
    "subtitle": "Engineer, editor, teacher",
    "bullets": [
      "Building with AI every day.",
      "Still walking, still learning."
    ]
  },
  {
    "id": "s2",
    "year": "2025",
    "date": "2025",
    "title": "Opportunities",
    "subtitle": "AI research, editing and teaching",
    "bullets": [
      "Started AI research on predicting malignancy.",
      "Took on real editing clients and kept teaching more classrooms."
    ]
  },
  {
    "id": "s3",
    "year": "2024",
    "date": "2024",
    "title": "Growth",
    "subtitle": "YouTube and app building",
    "bullets": [
      "Launched my YouTube channel and shipped a full app.",
      "Locked in a daily habit of 10,000 steps."
    ]
  },
  {
    "id": "s4",
    "year": "2023",
    "date": "2023",
    "title": "Practice",
    "subtitle": "Web developer and teacher",
    "bullets": [
      "Built my first real web development projects.",
      "Started teaching math and science."
    ]
  },
  {
    "id": "s5",
    "year": "2022",
    "date": "2022",
    "title": "Exploration",
    "subtitle": "Video editing",
    "bullets": [
      "Went deep on Premiere Pro and After Effects.",
      "Made my first proper edits and reels."
    ]
  },
  {
    "id": "s6",
    "year": "2021",
    "date": "2021",
    "title": "Beginning",
    "subtitle": "CS student",
    "bullets": [
      "Started my CS degree and wrote my first real code.",
      "Caught the editing bug in Premiere Pro."
    ]
  }
];
DEFAULT_DATA.story = DEFAULT_STORY;

// Basic Details card (editable in Admin > About): [label, value]
const DEFAULT_DETAILS = [
  ['Full Name', 'Syed Mehedi Hassan Rabbi'],
  ['Based In', 'Dhaka, Bangladesh'],
  ['Education', 'B.Sc. in CSE — University of Scholars (2022–Present)'],
  ['Focus', 'Web Development · Video Editing · Digital Marketing'],
  ['Languages', 'Bangla (Native) · English'],
  ['Availability', 'Freelance & Collaboration — Worldwide']
];
