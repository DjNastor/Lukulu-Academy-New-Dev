import type {
  AnnouncementItem,
  CourseDefinition,
  DawPatternPayload,
  DawTrack,
  LearningResourceItem,
  PianoRollNote,
  PlaylistBlock,
  PricingTier,
} from '../types/academy';

export const ACADEMY_IMAGES = {
  lukuluLogo: '/assets/aistudio/luk_af2b50a8.jpg',
  afrohouseArt: '/assets/aistudio/image_50ee497a.png',
  heroStudio: '/src/assets/images/hero_studio_console_1797669322320.jpg',
  heroStudioRegenerated: '/src/assets/images/regenerated_image_1797690199775.png',
  flProduction: '/src/assets/images/course_fl_production_1797669321486.jpg',
  musicBusiness: '/src/assets/images/course_music_business_1797669322544.jpg',
  practicalLab: '/src/assets/images/academy_practical_lab_1797669322295.jpg',
  dawWorkflowArt: '/src/assets/images/illustration_daw_workflow_1797677176462.jpg',
  musicRightsArt: '/src/assets/images/illustration_music_rights_1797677176574.jpg',
  acousticStudioArt: '/src/assets/images/illustration_acoustic_studio_1797688978528.jpg',
  certificateCrestArt: '/src/assets/images/illustration_certificate_crest_1797688978528.jpg',
  learningHubArt: '/src/assets/images/illustration_learning_hub_1797688978462.jpg',
} as const;

export const FLAGSHIP_PROGRAMME = {
  title: 'Combined Master Programme (FL Studio + Music Business)',
  duration: '3 months',
  price: 'R10,000',
  format: 'Remote and self-paced',
  savings: 'Save R2,000 compared to enrolling separately',
  summary:
    'A single combined programme pairing practical FL Studio music production training with real-world music business fundamentals, 8 guided studio labs, 3 business simulations, official PDF guides, and progress tracking.',
  includes: [
    'Full FL Studio Production curriculum (4 modules · 10 guided lessons · 8 studio labs)',
    'Full Music Business curriculum (4 modules · 7 guided lessons · 3 business sims)',
    'Browser-based Lukulu DAW Simulator with shortcuts, Chord Stamps & WAV export',
    'Both downloadable FL Studio PDF guides, study sheets & cloud project saves',
  ],
} as const;

export const PRICING_TIERS: PricingTier[] = [
  {
    id: 'fl-studio-production',
    name: 'FL Studio Production',
    subtitle: 'Practical Beatmaking, Workflow & Mixing',
    price: 'R6,500',
    duration: '8 weeks',
    format: 'Remote & self-paced',
    includes: [
      'Full FL Studio Production curriculum (4 modules · 10 guided lessons)',
      '10-Step Workflow & Windows/Mac Shortcuts PDF guides',
      'Modern FL Studio workflow (Chord Stamps, Stem Separation, 25 Mixer Slots)',
      'Browser-based Lukulu DAW Simulator + M01–M08 guided studio labs',
      'Cloud project saves, stereo WAV export & audio previews',
      'Progress tracking & completion certificate eligibility',
    ],
    ctaLabel: 'Apply for FL Studio Production',
  },
  {
    id: 'combined-programme',
    name: 'Combined Master Programme',
    subtitle: 'FL Studio Production + Music Business',
    price: 'R10,000',
    duration: '3 months',
    format: 'Remote & self-paced',
    featured: true,
    savingsNote: 'Best value — save R2,000 vs. separate tracks (R12,000 combined value)',
    includes: [
      'Everything in FL Studio Production + Music Business (8 full modules · 17 lessons)',
      'Full Lukulu DAW Simulator, shortcuts, Chord Stamps & cloud saves',
      'All 8 practical studio labs (M01–M08) & 3 Music Business simulations',
      'All downloadable PDFs, split sheet & 4-week release checklists',
      'Instructor feedback on both production & business assessments',
      'Unified production-to-release roadmap & certificate eligibility',
    ],
    ctaLabel: 'Apply for Master Programme',
  },
  {
    id: 'music-business',
    name: 'Music Business',
    subtitle: 'Industry, Rights, Royalties & Releases',
    price: 'R5,500',
    duration: '6 weeks',
    format: 'Remote & self-paced',
    includes: [
      'Full Music Business curriculum (4 modules · 7 guided lessons)',
      'Interactive Split Sheet, Release Plan & SA CMO Royalty simulators',
      'Copyright, publishing, SAMRO/CAPASSO/SAMPRA/RISA & distribution',
      'Knowledge checks & written assessment feedback',
      'Downloadable split sheet & 4-week release checklists',
      'Progress tracking & completion certificate eligibility',
    ],
    ctaLabel: 'Apply for Music Business',
  },
];

export const LEARNING_RESOURCES: LearningResourceItem[] = [
  {
    id: 'res-split-sheet',
    title: 'Split Sheet Preparation Guide',
    category: 'Music Business',
    format: 'Downloadable Guide (.md)',
    fileName: 'lukulu-split-sheet-guide.md',
    description: 'Essential items to verify with songwriters, producers, and featured vocalists before signing splits.',
    content: `# Lukulu Academy — Split Sheet Preparation Guide

Before releasing or registering any collaborative track, document every contributor in writing.

## Essential Track Details
- Working & final track title
- Recording date & studio location
- ISRC (for the master recording, if assigned)
- UPC (for the release bundle, if assigned)
- Release date & label / distributor name

## Contributor Table (Record for Each Person)
- Full legal name & stage/artist name
- Role (lyricist, melody writer, beat producer, vocal performer, session musician)
- Composition / publishing split percentage (must total 100%)
- Master recording split percentage (agreed separately; must total 100%)
- PRO / CMO affiliation (e.g., SAMRO, CAPASSO, SAMPRA, or local equivalent) & IPI/CAE number
- Contact email & phone number
- Signature & date

## Pre-Release Checklist
1. Confirm composition splits total exactly 100%.
2. Clarify whether producer shares include both publishing and master points.
3. Confirm clearance status for any sampled audio or leased beats.
4. Keep signed PDF copies in a shared archive accessible to all contributors.
5. Register the final work with your relevant PRO / CMO before release day.
`,
  },
  {
    id: 'res-release-calendar',
    title: '4-Week Single Release Checklist',
    category: 'Music Business',
    format: 'Downloadable Template (.md)',
    fileName: 'lukulu-4-week-release-checklist.md',
    description: 'Step-by-step pre-release timeline covering master WAV checks, artwork, metadata, distribution, and registration.',
    content: `# Lukulu Academy — 4-Week Single Release Checklist

## Week -4: Masters & Paperwork
- Finalise 24-bit/16-bit 44.1 kHz stereo WAV master
- Verify clean start/end fades with no clipping or silence errors
- Finalise square cover artwork (minimum 3000 x 3000 px, RGB, JPG/PNG, no blurry text)
- Sign split sheet with all writers, producers, and featured artists

## Week -3: Distribution & Metadata
- Upload master WAV and artwork to your distributor
- Double-check artist name spelling, featured credits, genre, explicit tag, and lyrics
- Submit editorial pitching notes where supported by streaming platforms
- Confirm release date and pre-save link generation

## Week -2: Registration & Assets
- Prepare clean short teaser clips (15–30 seconds) highlighting the hook or groove
- Draft press bio, release story, and short social copy
- Confirm publishing and neighbouring-rights registration queue

## Week -1: Launch Preparation
- Test pre-save link across mobile and desktop browsers
- Schedule release-day posts and send direct links to DJs, playlists, and supporters
- Prepare a follow-up content plan for Weeks +1 to +4 after release
`,
  },
  {
    id: 'res-afrohouse-tempo',
    title: 'Genre Tempo & Groove Reference',
    category: 'Production',
    format: 'Downloadable Guide (.md)',
    fileName: 'lukulu-tempo-groove-reference.md',
    description: 'Starting BPM ranges and swing references for Afro House, Amapiano, Deep House, Hip-Hop, and R&B.',
    content: `# Lukulu Academy — Genre Tempo & Groove Reference

Use these starting ranges inside the Lukulu DAW Simulator or FL Studio:

| Genre | Typical BPM Range | Suggested Swing | Rhythmic Focus |
| --- | --- | --- | --- |
| Afro House | 118 – 124 BPM | 8% – 22% | Four-on-the-floor kick, syncopated percussion, shaker movement |
| Amapiano | 110 – 116 BPM | 12% – 28% | Syncopated log drum bassline, sparse hats, swung shakers |
| Deep House | 118 – 125 BPM | 5% – 18% | Warm chords, offbeat open hat, punchy sub-bass |
| Hip-Hop / Boom Bap | 82 – 98 BPM | 15% – 35% | Strong snare on 2 and 4, swung kick placement |
| Trap | 130 – 150 BPM | 0% – 8% | Half-time snare feel on beat 3, fast hi-hat variations |
| R&B | 65 – 95 BPM | 5% – 20% | Space around vocals, warm sustained chords |

## Quick M02 Afro House Lab Targets
- Tempo: 118 – 124 BPM
- Kick: Steps 1, 5, 9, 13 (four-on-the-floor)
- Clap / Snare: Beats 2 and 4 (Steps 5 and 13)
- Hats & Percussion: Offbeat motion and syncopated fills
- Playlist: Arrange clips across 8 bars (intro, groove, breakdown/build)
`,
  },
  {
    id: 'res-gain-staging',
    title: 'Mixer Gain Staging & EQ Starting Points',
    category: 'Production',
    format: 'Downloadable Guide (.md)',
    fileName: 'lukulu-gain-staging-eq-guide.md',
    description: 'Practical headroom targets and high-pass / low-shelf habits to keep mixes clean before mastering.',
    content: `# Lukulu Academy — Mixer Gain Staging & EQ Starting Points

## Headroom Habits
- Avoid pushing individual channels or the master bus into clipping.
- Balance drums first (Kick as anchor, then Clap/Snare, then Hats & Percussion).
- Bring Bass in gently around the Kick so low frequencies stay tight.
- Keep Master Peak comfortably below 0 dBFS so the mix breathes before mastering.

## 3-Band EQ Starting Points (Lukulu DAW Mixer)
- Low (220 Hz shelf): Trim excess mud (-2 to -5 dB) on hats, claps, and bright leads; keep fullness on kick and bass.
- Mid (1.2 kHz peaking): Carve space (+2 dB boost for presence or -2 dB cut to reduce harshness/boxiness).
- High (4.2 kHz shelf): Add subtle air (+1 to +3 dB) to shakers, claps, and leads; tame sharpness if fatiguing.

## Spatial Effects (Reverb & Delay)
- Keep Kick and Sub-Bass dry (minimal/zero reverb and delay) for punch.
- Add short reverb to Claps, Snares, and Percussion for natural room glue.
- Use tempo-synced delay lightly on Chords and Leads so grooves remain clean.
`,
  },
  {
    id: 'res-fl-beginner-workflow',
    title: 'FL Studio Beginner Workflow (10-Step Guide)',
    category: 'Production',
    format: 'Official Course PDF (15 pages)',
    fileName: 'FL_Studio_Beginner_Workflow.pdf',
    pdfUrl: '/assets/aistudio/FL_Studio_Beginner_Workflow_8cbde61c.pdf',
    description: 'Complete 10-step path from New Project to Export Final Song, the 5 main FL Studio windows, beginner tips, and student challenge.',
    content: '',
  },
  {
    id: 'res-fl-shortcuts',
    title: 'FL Studio Keyboard Shortcuts (Windows & Mac)',
    category: 'Production',
    format: 'Quick Reference PDF (10 pages)',
    fileName: 'fl_studio_shortcuts.pdf',
    pdfUrl: '/assets/aistudio/fl_studio_shortcuts_98ac8404.pdf',
    description: 'Color-coded Windows and Mac shortcuts for Mixer, Piano Roll, Playlist, Channel Rack, Pattern/Song mode, recording, and exports.',
    content: '',
  },
  {
    id: 'res-fl-modern-features',
    title: 'Up-to-Date FL Studio Features & Editions Guide',
    category: 'Production',
    format: 'Downloadable Guide (.md)',
    fileName: 'lukulu-fl-studio-modern-features.md',
    description: 'Key modern FL Studio updates including Chord Progression Tool, Stem Separation, 25 Mixer Slots, Loop Starter, and FL Cloud backups.',
    content: `# Lukulu Academy — Modern FL Studio Features Overview

Reference aligned with official Image-Line documentation (image-line.com/fl-studio/features). Always check Image-Line directly for the latest edition matrix.

## Modern Production Features to Know
- **Chord Progression Tool & Chord Detection Panel:** Generate chord progressions matched to key/mood inside the Piano Roll, lock chords you like, shuffle variations, and view detected chords live.
- **Chord Stamps:** Drop triads, seventh chords, and inversions straight onto the Piano Roll grid quickly.
- **AI-Powered Stem Separation (4- & 6-Stem Models):** Separate finished tracks into Vocals, Drums, Bass, Guitar, Piano, and Instruments (6-stem model in All Plugins Edition) directly inside FL Studio for remixing and study.
- **Expanded Mixer Effects Slots:** Individual Mixer tracks now expand up to **25 effects slots** dynamically for deeper signal chains.
- **Loop Starter & FL Cloud Integration:** Drop matched loops/one-shots quickly and back up project files directly to FL Cloud storage.
- **Enhanced Split by Channel:** Quickly break patterns into separate organised Playlist tracks.
- **Lifetime Free Updates:** Purchased FL Studio editions include future version updates for that edition at no additional cost.

## Lukulu Academy Core 5-Window Shortcuts (Windows / Mac)
- F5 — Playlist
- F6 — Channel Rack / Step Sequencer
- F7 — Piano Roll
- F8 — Browser / Plugin Picker
- F9 — Mixer
- Space — Start / Stop Playback
- L — Switch Pattern / Song Mode
- Ctrl/Cmd + M — Toggle Metronome
- Ctrl/Cmd + S — Save Project
- Ctrl/Cmd + R — Export WAV
`,
  },
];

export const INITIAL_ANNOUNCEMENTS: AnnouncementItem[] = [
  {
    id: 'ann-1',
    title: 'M02 — Rhythm & Drums Practical Lab Updated',
    date: 'Current Cohort',
    body: 'The interactive Lukulu DAW Studio now includes live step validation for your Afro House beat exercise, a 32-step pattern option, real 3-band mixer EQ, and custom WAV/MP3 sample loading.',
  },
  {
    id: 'ann-2',
    title: 'Desktop Workspace Recommendation for DAW Labs',
    date: 'Academic Note',
    body: 'You can study theory lessons, announcements, and progress cleanly on mobile phones. For full Channel Rack, Piano Roll, and Playlist editing, we recommend a laptop, desktop, or wide tablet.',
  },
];

export const INITIAL_COURSES: CourseDefinition[] = [
  {
    id: 'fl-studio-production',
    slug: 'fl-studio-production',
    title: 'FL Studio Music Production',
    category: 'production',
    level: 'Beginner to Advanced',
    summary:
      'Master modern digital music production from first principles to release-ready mixes using DAW workflows, theory, synthesis, and practical arrangement.',
    description:
      'A structured four-module training track built around hands-on studio practice. Learn how digital audio workstations work, build rhythmic foundations in the Channel Rack and Step Sequencer, compose expressive melodies in the Piano Roll, arrange full tracks in the Playlist, and finish clean, balanced mixes ready for distribution.',
    durationLabel: '4 Modules · 10 Guided Lessons · 8 Studio Labs',
    imageUrl: ACADEMY_IMAGES.afrohouseArt,
    highlights: [
      '10-step beginner FL Studio workflow & 5 main windows (Browser, Channel Rack, Piano Roll, Playlist, Mixer)',
      'Windows & Mac keyboard shortcuts (F5–F9, Space, L, Ctrl/Cmd+S/R) taught alongside real practice',
      'Modern FL Studio tools: Chord Progression Tool, Chord Stamps, Stem Separation, 25 Mixer Slots & FL Cloud',
      'Drum programming, MIDI melody writing, arrangement, mixing, mastering, and WAV export',
    ],
    modules: [
      {
        id: 'mod-prod-foundations',
        courseId: 'fl-studio-production',
        title: 'Module 1: Foundations & DAW Workspace',
        order: 1,
        summary: 'Understand digital audio workstations, interface navigation, tempo, rhythm, and signal flow.',
        requiresTheoryPass: false,
        passingScore: 70,
        lessons: [
          {
            id: 'les-prod-101',
            courseId: 'fl-studio-production',
            moduleId: 'mod-prod-foundations',
            title: '1.1 Understanding Digital Audio Workstations & Workflow',
            order: 1,
            durationLabel: '18 min read',
            intro:
              'A digital audio workstation (DAW) is your central production desk for sequencing MIDI, recording audio, arranging songs, shaping sound, and exporting masters.',
            objectives: [
              'Identify the five core panels of a modern pattern-based DAW workspace.',
              'Explain how Browser, Channel Rack, Piano Roll, Playlist, and Mixer communicate.',
              'Set up a clean project template with proper naming and colour discipline.',
            ],
            notes: [
              'Pattern-based workflows separate idea creation from song structure. You build short rhythmic or melodic loops inside the Channel Rack and Piano Roll, then arrange those patterns linearly along the Playlist timeline.',
              'The Browser holds your sample library, presets, and recordings. Organising kits into clear folders (Kicks, Claps, Percussion, One-Shots, FX) eliminates decision fatigue during writing sessions.',
              'Every generator inside the Channel Rack should route cleanly to a dedicated Mixer insert so you can balance levels, pan stereo placement, and apply EQ or dynamics independently.',
            ],
            keyTerms: [
              { term: 'Channel Rack', definition: 'Holds instruments and audio generators alongside a quick Step Sequencer grid.' },
              { term: 'Mixer Insert', definition: 'A dedicated processing strip handling volume, panning, effects, and routing.' },
              { term: 'Sample Rate', definition: 'Number of digital snapshots captured per second of audio, typically 44.1 kHz or 48 kHz.' },
            ],
            listeningGuide:
              'Listen to a finished Afro House or Deep House record and separate the arrangement mentally into four lanes: low-end drums, mid percussion, harmonic chords, and top melodic motifs.',
            revisionPoints: [
              'Pattern creation happens separately from timeline arrangement.',
              'Route every primary sound source to its own Mixer channel early.',
              'Keep buffer size low while recording and raise it while mixing.',
            ],
            writtenPrompt:
              'Describe how you would organise a new project folder and Mixer routing template before starting a vocal-driven production.',
            quiz: [
              {
                id: 'q-prod-101-1',
                prompt: 'Which workspace panel is primarily responsible for balancing individual track levels and inserting EQ or reverb?',
                options: ['Browser', 'Mixer', 'Step Sequencer', 'Export Dialog'],
                correctIndex: 1,
                explanation: 'The Mixer provides dedicated strips for faders, panning, sends, and insert effects.',
              },
              {
                id: 'q-prod-101-2',
                prompt: 'Why is separating Pattern building from Playlist arrangement useful?',
                options: [
                  'It lowers the audio sample rate automatically',
                  'It lets producers reuse and mutate musical ideas cleanly across song sections',
                  'It removes the need for a Mixer',
                  'It converts MIDI into MP3 files immediately',
                ],
                correctIndex: 1,
                explanation: 'Patterns let you iterate on grooves independently and place variations along the song timeline.',
              },
            ],
          },
          {
            id: 'les-prod-102',
            courseId: 'fl-studio-production',
            moduleId: 'mod-prod-foundations',
            title: '1.2 Tempo, Time Signature & Groove',
            order: 2,
            durationLabel: '20 min read',
            intro:
              'Tempo (BPM) sets the heartbeat of your track, while time signature and swing govern how energy moves between beats.',
            objectives: [
              'Choose appropriate BPM ranges for Afro House, Amapiano, Hip-Hop, and R&B.',
              'Differentiate quarter notes, eighth notes, and sixteenth-note subdivisions.',
              'Apply subtle swing timing so programmed drums feel human instead of robotic.',
            ],
            notes: [
              'Most contemporary electronic and dance styles use 4/4 time: four beats per bar, divided into sixteen sixteenth-note steps inside a standard step sequencer.',
              'Typical starting tempos: Amapiano (110–115 BPM), Deep/Afro House (118–124 BPM), Boom-Bap Hip-Hop (84–96 BPM), Contemporary R&B (70–95 BPM).',
              'Swing gently delays every even-numbered sixteenth note. Values between 10% and 28% introduce a natural pocket for shakers, hats, and rimshots.',
            ],
            keyTerms: [
              { term: 'BPM', definition: 'Beats Per Minute, defining the speed of the musical pulse.' },
              { term: 'Bar (Measure)', definition: 'A grouping of beats—four quarter-note beats in 4/4 time.' },
              { term: 'Swing', definition: 'Micro-timing shift applied to off-beat subdivisions to soften mechanical rigidity.' },
            ],
            revisionPoints: [
              '16 steps in a step sequencer represent one 4/4 bar of sixteenth notes.',
              'Use swing sparingly—too much loosens the punch of the kick drum.',
            ],
            quiz: [
              {
                id: 'q-prod-102-1',
                prompt: 'In 4/4 time, how many sixteenth-note steps make up one full bar?',
                options: ['8 steps', '12 steps', '16 steps', '32 steps'],
                correctIndex: 2,
                explanation: 'Four beats multiplied by four sixteenth subdivisions per beat equals 16 steps.',
              },
              {
                id: 'q-prod-102-2',
                prompt: 'What does moderate swing adjust in a drum pattern?',
                options: [
                  'The stereo width of the master bus',
                  'The timing of off-beat sixteenth subdivisions',
                  'The pitch of the bassline',
                  'The project sample rate',
                ],
                correctIndex: 1,
                explanation: 'Swing nudges even-numbered off-beat notes slightly late to create groove.',
              },
            ],
            linkedAssignmentId: 'assign-afrohouse-drums',
          },
          {
            id: 'les-prod-103',
            courseId: 'fl-studio-production',
            moduleId: 'mod-prod-foundations',
            title: '1.3 Channel Rack & Drum Programming Fundamentals',
            order: 3,
            durationLabel: '22 min read',
            intro:
              'Great drums rely on contrast, call-and-response percussion, and deliberate velocity shaping rather than stacking endless samples.',
            objectives: [
              'Place a four-on-the-floor kick anchor and complementary clap/snare backbeat.',
              'Use syncopated open hats and percussion layers to create forward momentum.',
              'Leave purposeful negative space so bass and vocals can breathe.',
            ],
            notes: [
              'In a four-on-the-floor Afro House groove, kicks occupy steps 1, 5, 9, and 13. Claps or snares typically reinforce beats 2 and 4 (steps 5 and 13).',
              'Off-beat open hi-hats (steps 3, 7, 11, 15) pull the listener forward between kicks.',
              'Polyrhythmic percussion—congas, shakers, and woodblocks hitting steps like 4, 7, 10, and 14—creates hypnotic movement without cluttering the centre frequency band.',
            ],
            keyTerms: [
              { term: 'Four-on-the-Floor', definition: 'A steady kick drum hitting every quarter-note beat of a 4/4 bar.' },
              { term: 'Syncopation', definition: 'Placing rhythmic accents on weak beats or off-beat subdivisions.' },
            ],
            revisionPoints: [
              'Anchor beats 1, 2, 3, and 4 before layering extra percussion.',
              'Separate drum elements by frequency band and stereo pan.',
            ],
            quiz: [
              {
                id: 'q-prod-103-1',
                prompt: 'On a 16-step sequencer grid (steps 1–16), where do the four-on-the-floor kick hits sit?',
                options: ['1, 3, 5, 7', '1, 5, 9, 13', '2, 6, 10, 14', '4, 8, 12, 16'],
                correctIndex: 1,
                explanation: 'Each quarter-note beat spans 4 steps, so beats 1–4 fall on steps 1, 5, 9, and 13.',
              },
            ],
            linkedAssignmentId: 'assign-afrohouse-drums',
          },
          {
            id: 'les-prod-104',
            courseId: 'fl-studio-production',
            moduleId: 'mod-prod-foundations',
            title: '1.4 The 10-Step FL Studio Workflow, Shortcuts & Modern Features',
            order: 4,
            durationLabel: '16 min read',
            intro:
              'Follow one repeatable 10-step workflow from blank project to exported song, build speed with Windows & Mac shortcuts, and understand the latest FL Studio capabilities.',
            objectives: [
              'Recite and apply the 10-step FL Studio Beginner Workflow on every new beat.',
              'Navigate the 5 main windows rapidly using F5 (Playlist), F6 (Channel Rack), F7 (Piano Roll), F8 (Browser), and F9 (Mixer).',
              'Recognise modern FL Studio updates including Chord Progression Tool, Stem Separation, 25 Mixer Slots, Loop Starter, and FL Cloud backups.',
            ],
            notes: [
              'The 10-Step Beginner Workflow: New Project → Set Tempo → Choose Sounds (Browser) → Create Drums (Channel Rack) → Create Melody/Chords (Piano Roll) → Arrange in Playlist → Route to Mixer → Add Effects & Mix → Save Project (.flp) → Export Final Song (WAV/MP3).',
              'Essential Windows/Mac shortcuts shared by FL Studio and this simulator: Space (Play/Stop), F5 (Playlist), F6 (Channel Rack), F7 (Piano Roll), F8 (Browser), F9 (Mixer), L (Pattern/Song mode), Ctrl/Cmd+M (Metronome), Ctrl/Cmd+S (Save), Ctrl/Cmd+R (Export WAV).',
              'Modern FL Studio features to stay current with: Chord Progression Tool & Chord Detection Panel, Chord Stamps, 4- and 6-stem AI Stem Separation (6-stem in All Plugins Edition), up to 25 dynamic Mixer effects slots per track, Loop Starter, enhanced Split by Channel, and FL Cloud project backups under Image-Line Lifetime Free Updates.',
            ],
            keyTerms: [
              { term: 'FLP File', definition: 'Your editable FL Studio working project file — separate from the exported WAV or MP3 master.' },
              { term: 'Chord Stamps', definition: 'One-click Piano Roll helper for dropping full major, minor, and seventh chords onto the grid.' },
              { term: 'Stem Separation', definition: 'AI-assisted splitting of mixed audio into Vocals, Drums, Bass, and Instruments inside FL Studio.' },
            ],
            listeningGuide:
              'Download both official PDFs in Learning Resources (10-Step Beginner Workflow & Windows/Mac Shortcuts) and keep them open while practising inside the Lukulu DAW Simulator.',
            revisionPoints: [
              'Always save your working project early (File → Save) — saving is not the same as exporting audio.',
              'Use F5–F9 instead of hunting through menus when switching between the five main windows.',
              'Start small: 1 kick, 1 clap/snare, 1 hat, 1 bass, and 1 main instrument.',
            ],
            quiz: [
              {
                id: 'q-prod-104-1',
                prompt: 'Which shortcut opens the Mixer in FL Studio (and inside the Lukulu DAW Simulator)?',
                options: ['F5', 'F6', 'F7', 'F9'],
                correctIndex: 3,
                explanation: 'F9 toggles the Mixer; F5 Playlist, F6 Channel Rack, F7 Piano Roll, and F8 Browser/Plugin Picker.',
              },
              {
                id: 'q-prod-104-2',
                prompt: 'How does an FL Studio .flp project file differ from an exported WAV file?',
                options: [
                  'An .flp file is a compressed streaming audio file',
                  'An .flp stores your editable project data, while WAV is the rendered audio song',
                  'A WAV file keeps all MIDI patterns editable',
                  'They are identical formats',
                ],
                correctIndex: 1,
                explanation: 'Saving keeps the editable project (.flp); exporting/rendering creates the playable WAV or MP3 audio.',
              },
            ],
            linkedAssignmentId: 'assign-afrohouse-drums',
          },
        ],
      },
      {
        id: 'mod-prod-theory-midi',
        courseId: 'fl-studio-production',
        title: 'Module 2: Music Theory, MIDI & Piano Roll',
        order: 2,
        summary: 'Compose confident basslines, chord progressions, and melodies inside the Piano Roll.',
        requiresTheoryPass: true,
        passingScore: 70,
        lessons: [
          {
            id: 'les-prod-201',
            courseId: 'fl-studio-production',
            moduleId: 'mod-prod-theory-midi',
            title: '2.1 Scales, Intervals & Minor Moods',
            order: 1,
            durationLabel: '24 min read',
            intro:
              'Understanding a handful of scales unlocks melodic control and keeps basslines, chords, and leads locked harmoniously.',
            objectives: [
              'Construct a natural minor scale from any root note using whole and half steps.',
              'Distinguish major triads from minor triads by ear and semitone distance.',
              'Match bass root notes to chord changes for cohesive low end.',
            ],
            notes: [
              'A Minor (all white keys: A, B, C, D, E, F, G) is one of the fastest starting scales for learning emotional chord structures.',
              'Minor triad formula: Root + 3 semitones + 7 semitones (for example, A–C–E). Major triad formula: Root + 4 semitones + 7 semitones (for example, C–E–G).',
              'Keeping your lead melody largely within the chord tones on strong beats makes even simple two-bar motifs memorable.',
            ],
            keyTerms: [
              { term: 'Semitone', definition: 'The smallest pitch step between two adjacent keys on a keyboard.' },
              { term: 'Triad', definition: 'A three-note chord stacked from a root, third, and fifth.' },
              { term: 'Root Note', definition: 'The foundational pitch naming a scale or chord.' },
            ],
            revisionPoints: [
              'Minor chord = 0, 3, 7 semitones above the root.',
              'Major chord = 0, 4, 7 semitones above the root.',
            ],
            quiz: [
              {
                id: 'q-prod-201-1',
                prompt: 'How many semitones separate the root note from the minor third in a minor triad?',
                options: ['2 semitones', '3 semitones', '4 semitones', '5 semitones'],
                correctIndex: 1,
                explanation: 'A minor third is exactly 3 semitones above the root note.',
              },
              {
                id: 'q-prod-201-2',
                prompt: 'Which three notes build an A minor triad?',
                options: ['A, C#, E', 'A, C, E', 'A, B, D', 'A, D, F'],
                correctIndex: 1,
                explanation: 'A to C is 3 semitones (minor third) and A to E is 7 semitones (perfect fifth).',
              },
            ],
            linkedAssignmentId: 'assign-midi-melody',
          },
          {
            id: 'les-prod-202',
            courseId: 'fl-studio-production',
            moduleId: 'mod-prod-theory-midi',
            title: '2.2 MIDI Timing, Note Lengths & Velocity',
            order: 2,
            durationLabel: '20 min read',
            intro:
              'MIDI stores performance instructions—pitch, start time, duration, and velocity—allowing endless editing without audio quality loss.',
            objectives: [
              'Edit note start position and sustain length cleanly inside the Piano Roll.',
              'Shape velocity curves to give synth plucks and keys natural expression.',
              'Build a call-and-response melody across 16 steps.',
            ],
            notes: [
              'Unlike recorded audio waveforms, MIDI notes can be transposed, lengthened, humanised, and assigned to new instruments instantly.',
              'Leave short breathing gaps between melodic phrases so each idea resolves before the next begins.',
              'Varying note velocity between 0.55 and 0.95 prevents synth lines from sounding flat and repetitive.',
            ],
            keyTerms: [
              { term: 'MIDI', definition: 'Musical Instrument Digital Interface—data representing pitch, timing, length, and velocity.' },
              { term: 'Velocity', definition: 'How strongly a note is triggered, affecting loudness and timbre.' },
            ],
            revisionPoints: [
              'Control energy with note length and rests, not just extra notes.',
              'Always audition bass and melody together to avoid harmonic clashes.',
            ],
            quiz: [
              {
                id: 'q-prod-202-1',
                prompt: 'What information does MIDI data store?',
                options: [
                  'Compressed stereo audio waveforms',
                  'Pitch, timing, duration, and velocity performance data',
                  'MP3 metadata and album artwork',
                  'CPU temperature logs',
                ],
                correctIndex: 1,
                explanation: 'MIDI describes musical events rather than recorded soundwaves.',
              },
            ],
            linkedAssignmentId: 'assign-midi-melody',
          },
        ],
      },
      {
        id: 'mod-prod-arrangement',
        courseId: 'fl-studio-production',
        title: 'Module 3: Arrangement & Sound Design',
        order: 3,
        summary: 'Transform loops into dynamic full-length arrangements with purposeful sound selection.',
        requiresTheoryPass: false,
        passingScore: 70,
        lessons: [
          {
            id: 'les-prod-301',
            courseId: 'fl-studio-production',
            moduleId: 'mod-prod-arrangement',
            title: '3.1 Song Structure & Playlist Arrangement',
            order: 1,
            durationLabel: '22 min read',
            intro:
              'Arrangement is the art of introducing, sustaining, and stripping back elements across time to sustain listener engagement.',
            objectives: [
              'Plan an 8-bar loop structure that expands into Intro, Groove, Break, Drop, and Outro.',
              'Create tension and release by removing low end briefly before major transitions.',
              'Balance energy curves across every 4- or 8-bar phrase.',
            ],
            notes: [
              'Listeners respond to change every 4 to 8 bars—a new percussion texture, a filtered chord pad, or a brief drum drop.',
              'Avoid placing every instrument on bar 1. Introduce drums first, bring in bass on bar 3 or 5, and reserve full melodic harmony for the peak section.',
            ],
            keyTerms: [
              { term: 'Phrase', definition: 'A cohesive musical section, commonly 4, 8, or 16 bars long.' },
              { term: 'Tension & Release', definition: 'Contrast between sparse/filtered moments and full-energy drops.' },
            ],
            revisionPoints: [
              'Subtracting layers is often stronger than adding more layers.',
              'Give each 4-bar section a clear visual identity in the Playlist.',
            ],
            quiz: [
              {
                id: 'q-prod-301-1',
                prompt: 'How do producers typically create impact right before a main chorus or drop?',
                options: [
                  'Add ten extra kick drums on the same beat',
                  'Briefly strip back low end or percussion to build tension before releasing full energy',
                  'Turn the master fader all the way to maximum clipping',
                  'Export the file at a lower bitrate',
                ],
                correctIndex: 1,
                explanation: 'Contrast between tension (fewer elements or filtered lows) and release makes drops hit harder.',
              },
            ],
            linkedAssignmentId: 'assign-full-arrangement',
          },
          {
            id: 'les-prod-302',
            courseId: 'fl-studio-production',
            moduleId: 'mod-prod-arrangement',
            title: '3.2 Sound Selection & Subtractive Synthesis',
            order: 2,
            durationLabel: '19 min read',
            intro:
              'Strong sound selection reduces mixing effort by half. Subtractive synthesis lets you sculpt warmth and bite directly at the source.',
            objectives: [
              'Choose complementary oscillator waveforms for sub-bass, chords, and leads.',
              'Shape tone brightness using low-pass filter cutoff controls.',
              'Balance short plucky sounds against sustained atmospheric pads.',
            ],
            notes: [
              'Sine and triangle waves deliver clean sub-bass weight; sawtooth and square waves carry rich upper harmonics ideal for chords and expressive leads shaped with a low-pass filter.',
              'Envelope decay determines whether a sound feels percussive (short decay) or atmospheric (long sustain and release).',
            ],
            keyTerms: [
              { term: 'Low-Pass Filter', definition: 'Attenuates frequencies above a chosen cutoff point to soften or darken a sound.' },
              { term: 'Harmonics', definition: 'Upper frequency overtones that define an instrument’s unique colour.' },
            ],
            revisionPoints: [
              'Start with fewer, better-matched sounds before reaching for EQ.',
              'Filter bright pads slightly darker so vocals and leads stay upfront.',
            ],
            quiz: [
              {
                id: 'q-prod-302-1',
                prompt: 'What does lowering a low-pass filter’s cutoff frequency do to a bright synth?',
                options: [
                  'Boosts treble brightness',
                  'Removes upper frequencies to create a warmer, darker tone',
                  'Increases tempo automatically',
                  'Mutes the kick drum',
                ],
                correctIndex: 1,
                explanation: 'A low-pass filter lets low frequencies pass through while rolling off frequencies above the cutoff.',
              },
            ],
          },
        ],
      },
      {
        id: 'mod-prod-mix-master',
        courseId: 'fl-studio-production',
        title: 'Module 4: Mixing, Mastering & Export',
        order: 4,
        summary: 'Deliver clean, balanced, loud-enough mixes ready for streaming platforms and club playback.',
        requiresTheoryPass: false,
        passingScore: 70,
        lessons: [
          {
            id: 'les-prod-401',
            courseId: 'fl-studio-production',
            moduleId: 'mod-prod-mix-master',
            title: '4.1 Gain Staging, EQ, Effects & Stereo Balance',
            order: 1,
            durationLabel: '25 min read',
            intro:
              'A balanced mix begins with clean headroom, intentional panning, and disciplined spatial effects.',
            objectives: [
              'Keep individual channels and the master peak comfortably below 0 dBFS before mastering.',
              'High-pass non-bass elements to keep low end tight and focused.',
              'Apply reverb and delay with restraint so the mix stays clear.',
            ],
            notes: [
              'Start every mix by setting levels in mono or at moderate volume with only faders and panning. If the groove feels solid dry, effects will enhance it dramatically.',
              'Keep kick and sub-bass centered in the stereo field, while widening shakers, percussion, and subtle chord layers.',
              'Check your mix on studio monitors, headphones, and a phone speaker to verify midrange translation.',
            ],
            keyTerms: [
              { term: 'Headroom', definition: 'Available volume margin below 0 dBFS digital clipping before mastering.' },
              { term: 'High-Pass Filter', definition: 'Removes unneeded low-frequency rumble below a cutoff point.' },
            ],
            revisionPoints: [
              'Leave roughly -6 dB peak headroom before final mastering.',
              'Keep sub-bass mono and centered for translation across sound systems.',
            ],
            quiz: [
              {
                id: 'q-prod-401-1',
                prompt: 'Which two elements should almost always stay centered (mono) in a modern mix?',
                options: ['Open hi-hat and shaker', 'Kick drum and sub-bass', 'Reverb tail and pad', 'Stereo delay and clap'],
                correctIndex: 1,
                explanation: 'Centered kick and sub-bass preserve punch and phase stability on club and mobile playback systems.',
              },
            ],
          },
          {
            id: 'les-prod-402',
            courseId: 'fl-studio-production',
            moduleId: 'mod-prod-mix-master',
            title: '4.2 Mastering Essentials & Exporting Delivery Files',
            order: 2,
            durationLabel: '20 min read',
            intro:
              'Mastering polishes tonal consistency and loudness while preparing lossless WAV masters for distribution.',
            objectives: [
              'Prepare clean lossless WAV exports (16-bit or 24-bit, 44.1 kHz).',
              'Use gentle bus compression and true-peak limiting without crushing transients.',
              'Archive stems, instrumental, and project notes systematically.',
            ],
            notes: [
              'Mastering cannot repair a cluttered mix. Resolve harsh frequencies and kick/bass clashes inside the mix stage first.',
              'Deliver a clean WAV master (no MP3 transcodes for distributors), plus optional instrumental and stem packages for sync licensing or remixers.',
            ],
            keyTerms: [
              { term: 'True-Peak Limiter', definition: 'Final safety ceiling preventing inter-sample digital clipping during export.' },
              { term: 'Stems', definition: 'Grouped audio exports (Drums, Bass, Music, Vocals) bounced at identical start points.' },
            ],
            revisionPoints: [
              'Always submit lossless WAV files to music distributors.',
              'Archive instrumental and performance-track versions alongside the main master.',
            ],
            quiz: [
              {
                id: 'q-prod-402-1',
                prompt: 'Which audio format is required by professional distributors for final release masters?',
                options: ['64 kbps MP3', 'Lossless WAV (16-bit or 24-bit, 44.1 kHz+)', 'Compressed voice note', 'MIDI sequence only'],
                correctIndex: 1,
                explanation: 'Distributors require uncompressed lossless WAV masters to preserve full fidelity.',
              },
            ],
          },
        ],
      },
    ],
    assignments: [
      {
        id: 'assign-workspace-setup',
        courseId: 'fl-studio-production',
        moduleId: 'mod-prod-foundations',
        moduleCode: 'M01 — Intro to Production',
        genre: 'Foundations',
        durationLabel: '1 week',
        passingScore: 70,
        title: 'M01 — Studio Workspace & Tempo Setup',
        objective: 'Navigate the Lukulu Browser Studio, set a comfortable project tempo, trigger your first kick hit, audition audio playback, and save a starter session.',
        instructions: 'Use Guided Studio Mode to configure tempo, place at least one kick hit in the Channel Rack, press Play (Space), and save your project.',
        steps: [
          'Adjust the BPM slider into 110–130 BPM.',
          'Click any step on the Kick Drum row to program a hit.',
          'Press Play (Space) to confirm live Web Audio output.',
          'Click Save (Ctrl/Cmd+S) to persist your starter project.',
        ],
        hints: [
          'Try 120 BPM as a neutral house and pop learning pulse.',
          'Use F6 to jump back to the Channel Rack anytime.',
        ],
        theoryReference: 'Lesson 1.1 (Understanding DAWs) & Lesson 1.4 (10-Step Workflow & Shortcuts)',
        checklist: [
          'Tempo between 110 and 130 BPM',
          'At least 1 active kick hit',
          'Auditioned and saved',
        ],
        requiresTheoryPass: false,
        defaultBpm: 112,
        presetKey: 'workspace_setup',
        submissionPrompt: 'Which two shortcuts did you find most useful when moving between windows?',
      },
      {
        id: 'assign-afrohouse-drums',
        courseId: 'fl-studio-production',
        moduleId: 'mod-prod-foundations',
        moduleCode: 'M02 — Rhythm & Drums',
        genre: 'Afro House',
        durationLabel: '2 weeks',
        passingScore: 70,
        title: 'M02 — Rhythm & Drums: Afro House Beat',
        objective: 'Create an eight-bar Afro House drum beat inside the Lukulu DAW Studio with steady tempo, four-on-the-floor kick, clap/snare backbeat, hi-hats, and syncopated percussion.',
        instructions:
          'Complete each step interactively inside the DAW simulator. Your steps are verified directly against live tempo, pattern hits, arrangement blocks, playback activity, and saved project status.',
        steps: [
          'Set the tempo between 118 and 124 BPM.',
          'Program a four-on-the-floor kick pattern on beats 1, 2, 3, and 4.',
          'Add clap or snare hits on beats 2 and 4.',
          'Add closed or open hi-hats to drive momentum.',
          'Add syncopated percussion hits for Afro House groove.',
          'Arrange at least 8 bars in the Playlist timeline.',
          'Play the pattern to audition your groove.',
          'Save your project and submit the assignment for instructor review.',
        ],
        hints: [
          'Kick beats 1–4 fall on steps 1, 5, 9, and 13 of a 16-step bar.',
          'Try off-beat open hats on steps 3, 7, 11, and 15 with moderate swing (12–22%).',
        ],
        theoryReference: 'Lesson 1.2 (Tempo & Groove) & Lesson 1.3 (Channel Rack & Drum Programming)',
        checklist: [
          'Genre: Afro House · Passing score: 70%',
          'Duration: 2 weeks',
          'Complete 8-bar drum arrangement in Playlist',
          'Save project and submit for instructor review',
        ],
        requiresTheoryPass: false,
        defaultBpm: 120,
        presetKey: 'afrohouse_drums',
        submissionPrompt: 'Briefly explain your kick, snare/clap, percussion choices, BPM, and swing setting.',
      },
      {
        id: 'assign-midi-melody',
        courseId: 'fl-studio-production',
        moduleId: 'mod-prod-theory-midi',
        moduleCode: 'M03 — Theory & Piano Roll',
        genre: 'Afro House / Melodic',
        durationLabel: '1 week',
        passingScore: 70,
        title: 'M03 — Compose an A Minor MIDI Melody',
        objective: 'Write a memorable two-phrase MIDI melody inside the Piano Roll using A minor scale tones, breathing rests, and expressive velocity dynamics.',
        instructions:
          'Switch to the Piano Roll tab (F7) in Lukulu DAW Studio and select Pluck Lead or Warm Keys. Build a balanced call-and-response motif using A minor scale notes (A, B, C, D, E, F, G).',
        steps: [
          'Open the Piano Roll view (F7) and select the Lead track.',
          'Program at least 5 notes staying cleanly inside A minor.',
          'Leave brief rhythmic space so the phrase breathes.',
          'Vary note velocities by at least 10% for natural feel.',
          'Audition your melody over the beat, save, and submit.',
        ],
        hints: [
          'Anchoring strong beats on A, C, or E guarantees clean harmony over an A minor chord.',
          'Click any placed note to adjust Length and Velocity.',
        ],
        theoryReference: 'Lesson 2.1 (Scales & Minor Moods) & Lesson 2.2 (MIDI Timing & Velocity)',
        checklist: [
          'At least 5 melodic notes in A minor',
          'Intentional breathing space (rests)',
          'Velocity variation for human feel',
        ],
        requiresTheoryPass: false,
        defaultBpm: 118,
        presetKey: 'midi_melody',
        submissionPrompt: 'List the root scale you used and how you structured call-and-response phrasing.',
      },
      {
        id: 'assign-bassline-harmony',
        courseId: 'fl-studio-production',
        moduleId: 'mod-prod-theory-midi',
        moduleCode: 'M04 — Basslines & Harmony',
        genre: 'Afro House',
        durationLabel: '1 week',
        passingScore: 70,
        title: 'M04 — Sub Bassline & Chord Harmony',
        objective: 'Compose a supportive A minor sub bassline anchored on root note A paired with warm chord stabs.',
        instructions: 'Open Piano Roll (F7), select Sub Bass to write your root foundation, then add complementary chords on Warm Keys using Chord Stamps.',
        steps: [
          'Select Sub Bass in Piano Roll and program at least 4 in-key notes.',
          'Anchor the groove on root note A (A2 / MIDI 45).',
          'Select Warm Keys and stamp at least one Minor chord (+Min).',
          'Audition low-end balance with Play and save your project.',
        ],
        hints: [
          'Short, syncopated bass notes leave room for the kick punch.',
          'Try A2 on Step 1, C3 on Step 9, and G2 on Step 13.',
        ],
        theoryReference: 'Lesson 2.1 (Scales & Minor Moods) & Lesson 2.2 (MIDI Velocity)',
        checklist: [
          '4+ in-key bass notes anchored on A',
          'Chord harmony layered in Warm Keys',
          'Auditioned and saved',
        ],
        requiresTheoryPass: false,
        defaultBpm: 120,
        presetKey: 'bassline_harmony',
        submissionPrompt: 'Describe how your bassline leaves space for the kick drum.',
      },
      {
        id: 'assign-full-arrangement',
        courseId: 'fl-studio-production',
        moduleId: 'mod-prod-arrangement',
        moduleCode: 'M05 — Arrangement',
        genre: 'Afro House',
        durationLabel: '1 week',
        passingScore: 70,
        title: 'M05 — Arrange an 8-Bar Dynamic Composition',
        objective: 'Arrange independent patterns (Pat 1, Pat 2, Pat 3) across an 8-bar Playlist timeline with clear Intro, Peak, and Turnaround energy.',
        instructions:
          'Open the Playlist tab (F5). Build a sparse Bar 1–2 intro, layer Bass/Chords/Lead for Bars 4–7, and assign distinct patterns or a Bar 8 pull-back.',
        steps: [
          'Keep Bar 1 sparse (1–4 layers) for an inviting intro.',
          'Introduce Bass and Chords entering mid-arrangement.',
          'Peak with 5+ active layers across Bars 4–7.',
          'Use Pattern 2/3 or pull back on Bar 8 for a turnaround.',
          'Save your arrangement and submit.',
        ],
        hints: [
          'Select any clip in the Playlist to change its assigned pattern (Pat 1 / Pat 2 / Pat 3).',
          'Switch playback mode to Song (L) to audition the full 8-bar arc.',
        ],
        theoryReference: 'Lesson 3.1 (Song Structure & Playlist Arrangement)',
        checklist: [
          '8-bar arrangement span',
          'Sparse intro leading into fuller peak section',
          'Multi-pattern variation or Bar 8 turnaround',
        ],
        requiresTheoryPass: false,
        defaultBpm: 120,
        presetKey: 'full_arrangement',
        submissionPrompt: 'Explain how your energy builds from Bar 1 through Bar 8.',
      },
      {
        id: 'assign-sound-design',
        courseId: 'fl-studio-production',
        moduleId: 'mod-prod-arrangement',
        moduleCode: 'M06 — Sound Design',
        genre: 'Synthesis',
        durationLabel: '1 week',
        passingScore: 70,
        title: 'M06 — Subtractive Synth & Envelope Shaping',
        objective: 'Shape an original melodic patch inside the Synth Lab controls using filter Cutoff, Resonance, Attack, and Release.',
        instructions: 'Open Mixer & EQ (F9), locate Bass, Warm Keys, or Pluck Lead, and sculpt the Synth Lab filter and ADSR envelope controls while auditioning notes.',
        steps: [
          'Open Mixer & EQ (F9) to access the Synth Lab panel on melodic channels.',
          'Adjust Cutoff, Resonance, Attack, or Release to transform the timbre.',
          'Confirm at least 3 notes trigger your shaped patch.',
          'Audition with Play and save your custom sound patch.',
        ],
        hints: [
          'Short attack + low decay creates percussive plucks; longer attack + release creates lush pads.',
          'These exact ADSR & filter ideas carry directly into HISE and JUCE instrument building later.',
        ],
        theoryReference: 'Lesson 3.2 (Sound Selection & Subtractive Synthesis)',
        checklist: [
          'Filter or ADSR parameter shaped on a melodic synth',
          '3+ MIDI notes triggering the patch',
          'Auditioned and saved',
        ],
        requiresTheoryPass: false,
        defaultBpm: 120,
        presetKey: 'sound_design',
        submissionPrompt: 'Explain how your Cutoff, Attack, and Release settings changed the character of the sound.',
      },
      {
        id: 'assign-mix-balance',
        courseId: 'fl-studio-production',
        moduleId: 'mod-prod-mix-master',
        moduleCode: 'M07 — Mixing',
        genre: 'Mix Engineering',
        durationLabel: '1 week',
        passingScore: 70,
        title: 'M07 — Multichannel Mix, EQ & Stereo Balance',
        objective: 'Balance volume, stereo panning, 3-band EQ, and reverb/delay sends while preserving clean Master Bus headroom.',
        instructions: 'Open Mixer & EQ (F9). Watch the live level meters, carve low-end mud off non-bass channels, pan percussion slightly left/right, and maintain headroom ≤ 90%.',
        steps: [
          'Apply purposeful 3-band EQ cuts/boosts (±2 dB or more).',
          'Spread hi-hats or percussion across stereo with Pan (±15 or more).',
          'Add subtle Reverb or Delay sends on melodic or clap channels.',
          'Keep Master Output at or below 90% headroom (no red clipping).',
        ],
        hints: [
          'Cutting EQ Low (-3 to -6 dB) on hats and keys opens room for kick and sub bass.',
          'Use Solo (S) to audition kick and bass together cleanly.',
        ],
        theoryReference: 'Lesson 4.1 (Gain Staging, EQ, Effects & Stereo Balance)',
        checklist: [
          '3-band EQ sculpted (±2 dB)',
          'Stereo panning spread configured',
          'Reverb/delay depth added with safe headroom',
        ],
        requiresTheoryPass: false,
        defaultBpm: 120,
        presetKey: 'mix_balance',
        submissionPrompt: 'Describe your key EQ cuts, panning decisions, and master headroom reading.',
      },
      {
        id: 'assign-final-master',
        courseId: 'fl-studio-production',
        moduleId: 'mod-prod-mix-master',
        moduleCode: 'M08 — Mastering & Export',
        genre: 'Release Delivery',
        durationLabel: '1 week',
        passingScore: 70,
        title: 'M08 — Final Mixdown & Stereo WAV Export',
        objective: 'Finalise EQ, stereo balance, sends, and headroom, then render a wet stereo 16-bit 44.1 kHz WAV bounce matching live playback.',
        instructions: 'Verify your final mix balance in Mixer (F9), confirm clean peak metering without clipping, and export your WAV bounce using the WAV button (Ctrl/Cmd+R).',
        steps: [
          'Confirm EQ sculpting, stereo panning, and send effects are balanced.',
          'Keep Master Output at or below 90% to avoid clipping.',
          'Export a wet stereo WAV bounce (Ctrl/Cmd+R).',
          'Submit your completed production dossier for instructor grading.',
        ],
        hints: [
          'Song playback exports the full 8-bar arrangement with reverb and delay tails.',
        ],
        theoryReference: 'Lesson 4.2 (Mastering Essentials & Exporting Delivery Files)',
        checklist: [
          'Balanced EQ, stereo width, sends, and headroom',
          'Stereo 16-bit 44.1 kHz WAV exported',
          'Final project saved and submitted',
        ],
        requiresTheoryPass: false,
        defaultBpm: 120,
        presetKey: 'final_master',
        submissionPrompt: 'Summarise your finished production workflow from rhythm to final WAV delivery.',
      },
    ],
  },
  {
    id: 'music-business',
    slug: 'music-business',
    title: 'Music Business & Label Management',
    category: 'business',
    level: 'Foundation to Pro',
    summary:
      'Build sustainable, rights-aware music careers covering copyright, publishing, SAMRO/CAPASSO/SAMPRA/RISA workflows, distribution, royalties, split sheets, and release strategy.',
    description:
      'Designed for independent artists, producers, songwriters, and emerging label managers. Learn how ownership works across compositions and master recordings, protect your catalogue with split sheets and proper registrations, collect royalties across territories, and run disciplined release campaigns.',
    durationLabel: '4 Modules · 7 Guided Lessons · 3 Business Sims',
    imageUrl: ACADEMY_IMAGES.musicBusiness,
    highlights: [
      'Copyright split: composition publishing rights vs master recording rights',
      'Collecting society registrations (SAMRO, CAPASSO, SAMPRA, RISA context)',
      'Digital distribution, release scheduling, ISRC/UPC tracking, and metadata',
      'Split sheets, contracts, branding, marketing funnels, and audience growth',
    ],
    modules: [
      {
        id: 'mod-biz-foundations',
        courseId: 'music-business',
        title: 'Module 1: Industry Structure & Artist Development',
        order: 1,
        summary: 'Understand how independent labels, distributors, publishers, and artist teams work together.',
        requiresTheoryPass: false,
        passingScore: 70,
        lessons: [
          {
            id: 'les-biz-101',
            courseId: 'music-business',
            moduleId: 'mod-biz-foundations',
            title: '1.1 Anatomy of the Modern Music Industry',
            order: 1,
            durationLabel: '18 min read',
            intro:
              'Every song generates two distinct commercial ecosystems: the underlying composition (songwriting & publishing) and the sound recording (master rights).',
            objectives: [
              'Separate recording roles (label, distributor, featured artist) from publishing roles (songwriter, publisher, PRO).',
              'Map key revenue streams across streaming, performance, mechanical, and sync.',
              'Build a sustainable independent release roadmap.',
            ],
            notes: [
              'Before releasing any single, confirm who wrote the lyrics and melody, who produced the instrumental, and who funded the recording.',
              'Independent labels act as project financiers, creative coordinators, and rights administrators—requiring disciplined record-keeping from day one.',
            ],
            keyTerms: [
              { term: 'Composition', definition: 'The written melody, harmony, chords, and lyrics of a song.' },
              { term: 'Master Recording', definition: 'The final captured audio recording embodied in a released track.' },
              { term: 'ISRC', definition: 'International Standard Recording Code uniquely identifying one specific audio recording.' },
            ],
            revisionPoints: [
              'Every track holds two copyrights: composition and master.',
              'Accurate metadata ensures royalties reach the rightful owners.',
            ],
            quiz: [
              {
                id: 'q-biz-101-1',
                prompt: 'Which two separate copyrights exist in a commercially released song?',
                options: [
                  'Cover art and lyrics only',
                  'The underlying composition and the master sound recording',
                  'Streaming link and social handle',
                  'Mixing rights and microphone rights',
                ],
                correctIndex: 1,
                explanation: 'Songs split into composition (publishing) and sound recording (master) rights.',
              },
            ],
          },
          {
            id: 'les-biz-102',
            courseId: 'music-business',
            moduleId: 'mod-biz-foundations',
            title: '1.2 Artist Development, Branding & Audience Building',
            order: 2,
            durationLabel: '16 min read',
            intro:
              'Consistent identity, storytelling, and direct audience ownership outlast temporary viral trends.',
            objectives: [
              'Define a concise artist positioning statement and visual palette.',
              'Convert casual listeners into owned community contacts.',
              'Align release cadence with realistic creative capacity.',
            ],
            notes: [
              'Strong branding pairs authentic musical direction with reliable visual consistency across cover art, photography, stage presence, and copy.',
              'Use social platforms for discovery, then guide committed fans toward mailing lists, live shows, and direct catalogue libraries.',
            ],
            keyTerms: [
              { term: 'EPK', definition: 'Electronic Press Kit containing bio, high-res photos, key tracks, and contact info.' },
              { term: 'Audience Ownership', definition: 'Direct communication channels such as email lists or community hubs.' },
            ],
            revisionPoints: [
              'Clarity beats volume: repeat a clear visual and musical story.',
              'Always include verified contact and credit information on press kits.',
            ],
            quiz: [
              {
                id: 'q-biz-102-1',
                prompt: 'Why is collecting fan emails or direct contacts valuable alongside social media followers?',
                options: [
                  'Social platforms change algorithms while direct lists remain directly reachable',
                  'Distributors delete tracks without an email list',
                  'Email lists replace publishing registration',
                  'It eliminates the need for cover art',
                ],
                correctIndex: 0,
                explanation: 'Owned contact channels ensure reliable reach regardless of platform feed shifts.',
              },
            ],
          },
        ],
      },
      {
        id: 'mod-biz-rights',
        courseId: 'music-business',
        title: 'Module 2: Copyright, Publishing & Collecting Societies',
        order: 2,
        summary: 'Register works properly across SAMRO, CAPASSO, SAMPRA, and RISA frameworks.',
        requiresTheoryPass: false,
        passingScore: 70,
        lessons: [
          {
            id: 'les-biz-201',
            courseId: 'music-business',
            moduleId: 'mod-biz-rights',
            title: '2.1 Royalties, Neighbouring Rights & South African CMOs',
            order: 1,
            durationLabel: '24 min read',
            intro:
              'Unregistered works leave real royalties unclaimed. Learn which organisation collects each royalty stream in South Africa and globally.',
            objectives: [
              'Distinguish performing royalties, mechanical royalties, and neighbouring rights.',
              'Identify the core roles of SAMRO, CAPASSO, SAMPRA, and RISA.',
              'Organise cue sheets, contributor names, and IPI/ISRC details before release.',
            ],
            notes: [
              'SAMRO collects performing rights royalties for composers, authors, and music publishers when compositions are broadcast or performed publicly.',
              'CAPASSO manages mechanical rights licensing and digital reproduction royalties for musical works.',
              'SAMPRA collects neighbouring rights (needletime) royalties for recording artists and record labels on commercial airplay, while RISA supports industry registration, ISRC allocation, and repertoire governance.',
            ],
            keyTerms: [
              { term: 'SAMRO', definition: 'Southern African Music Rights Organisation — performing rights for compositions.' },
              { term: 'CAPASSO', definition: 'Composers, Authors and Publishers Association — mechanical/digital rights.' },
              { term: 'SAMPRA', definition: 'South African Music Performance Rights Association — needletime/neighbouring rights.' },
              { term: 'RISA', definition: 'Recording Industry of South Africa — industry body supporting ISRC and record standards.' },
            ],
            revisionPoints: [
              'Verify every contributor’s legal name and IPI number before registering works.',
              'Keep signed split sheets attached to every release dossier.',
            ],
            quiz: [
              {
                id: 'q-biz-201-1',
                prompt: 'Which organisation handles performing rights royalties for songwriters and publishers in South Africa?',
                options: ['SAMRO', 'UPC Registry', 'ID3 Tag Consortium', 'WAV Guild'],
                correctIndex: 0,
                explanation: 'SAMRO administers performing rights royalties for composers, authors, and publishers.',
              },
              {
                id: 'q-biz-201-2',
                prompt: 'Which royalty type covers mechanical reproduction and digital streaming of a composition?',
                options: ['Venue door sales', 'Mechanical royalties (e.g., CAPASSO)', 'Tour merchandising', 'Equipment rental'],
                correctIndex: 1,
                explanation: 'Mechanical royalties compensate rights holders whenever a composition is reproduced or streamed.',
              },
            ],
          },
          {
            id: 'les-biz-202',
            courseId: 'music-business',
            moduleId: 'mod-biz-rights',
            title: '2.2 Split Sheets & Recording Agreements',
            order: 2,
            durationLabel: '22 min read',
            intro:
              'Clear written agreements protect friendships, prevent release delays, and make royalty accounting effortless.',
            objectives: [
              'Draft accurate percentage splits totaling exactly 100% per right.',
              'Separate master ownership splits from publishing splits.',
              'Confirm sample clearances before commercial distribution.',
            ],
            notes: [
              'Complete and sign a split sheet immediately after a studio session while contributions are fresh in everyone’s memory.',
              'Never assume verbal agreements hold up once a record gains traction. Document exact legal names, IDs/contacts, publisher affiliations, and percentage shares.',
              'Remember: clearing a sample requires permission for both the composition and the underlying recording.',
            ],
            keyTerms: [
              { term: 'Split Sheet', definition: 'Written agreement declaring ownership percentages of a song among contributors.' },
              { term: 'Sample Clearance', definition: 'Written licensing approval to reuse part of an existing composition and master.' },
            ],
            revisionPoints: [
              'Always verify publishing percentages add up to exactly 100%.',
              'Store signed PDF copies inside a central label archive.',
            ],
            quiz: [
              {
                id: 'q-biz-202-1',
                prompt: 'When is the safest time to complete and sign a song split sheet?',
                options: [
                  'Six months after the track charts',
                  'Immediately during or right after the writing/recording session',
                  'Only if a radio station asks for it',
                  'Never, verbal agreements are sufficient',
                ],
                correctIndex: 1,
                explanation: 'Signing split sheets right after creation avoids disputes and speeds up registration.',
              },
            ],
          },
        ],
      },
      {
        id: 'mod-biz-release',
        courseId: 'music-business',
        title: 'Module 3: Distribution, Marketing & Release Strategy',
        order: 3,
        summary: 'Plan releases methodically from distributor delivery to post-launch promotion.',
        requiresTheoryPass: false,
        passingScore: 70,
        lessons: [
          {
            id: 'les-biz-301',
            courseId: 'music-business',
            moduleId: 'mod-biz-release',
            title: '3.1 Digital Distribution & Pre-Release Checklists',
            order: 1,
            durationLabel: '18 min read',
            intro:
              'Successful independent releases deliver clean masters and verified metadata weeks before release day.',
            objectives: [
              'Submit releases at least 3–4 weeks prior to street date for editorial pitching.',
              'Verify artwork specs (3000×3000 px square RGB), lossless WAVs, and exact credit spelling.',
              'Coordinate release day links, social assets, and radio servicing.',
            ],
            notes: [
              'Distributors (such as Symphonic and peer aggregators) deliver your music to digital stores and collect master streaming royalties on your behalf.',
              'Early ingestion allows artists to pitch directly through editorial tools before the release goes live.',
            ],
            keyTerms: [
              { term: 'UPC', definition: 'Universal Product Code identifying an entire release (single, EP, or album).' },
              { term: 'Lead Time', definition: 'Window between uploading to a distributor and public release date.' },
            ],
            revisionPoints: [
              'Target a minimum 21–28 day lead time before release day.',
              'Double-check featured artist spelling and ISRC assignment before approving delivery.',
            ],
            quiz: [
              {
                id: 'q-biz-301-1',
                prompt: 'Why should independent labels upload a release 3–4 weeks ahead of release day?',
                options: [
                  'Distributors charge lower fees',
                  'To enable editorial pitching, metadata verification, and coordinated marketing',
                  'Stores only accept files on Mondays',
                  'Audio quality improves during storage',
                ],
                correctIndex: 1,
                explanation: 'Adequate lead time gives stores, editorial teams, and promotional partners time to prepare.',
              },
            ],
          },
          {
            id: 'les-biz-302',
            courseId: 'music-business',
            moduleId: 'mod-biz-release',
            title: '3.2 Independent Label Accounting & Catalogue Management',
            order: 2,
            durationLabel: '19 min read',
            intro:
              'Sustainable labels track every statement, ISRC, contract, and marketing spend across a single source of truth.',
            objectives: [
              'Reconcile distributor royalty statements against agreed contract splits.',
              'Maintain clean archive spreadsheets covering release dates, ISRCs, and society registration status.',
              'Reinvest royalties strategically into visuals, mixing, and audience growth.',
            ],
            notes: [
              'Separate business bank accounts and clear monthly accounting prevent cash-flow confusion when managing multiple artists and collaborators.',
              'Keep every contract, master WAV, instrumental, artwork file, and registration receipt backed up in structured cloud storage.',
            ],
            keyTerms: [
              { term: 'Catalogue', definition: 'The complete collection of sound recordings and compositions controlled by a label or artist.' },
              { term: 'Statement Reconciliation', definition: 'Matching distributor payouts against split agreements and expenses.' },
            ],
            revisionPoints: [
              'Treat every single release like a documented business asset.',
              'Schedule quarterly reviews of society registrations and royalty statements.',
            ],
            quiz: [
              {
                id: 'q-biz-302-1',
                prompt: 'Which records belong inside a professional release archive?',
                options: [
                  'Only the MP3 preview link',
                  'Master WAV, instrumental, artwork, ISRC/UPC, signed split sheet, and registration confirmations',
                  'Social media passwords in plaintext',
                  'Screenshots of streaming charts only',
                ],
                correctIndex: 1,
                explanation: 'A complete release dossier protects ownership and streamlines future sync or accounting requests.',
              },
            ],
          },
        ],
      },
      {
        id: 'mod-biz-ops',
        courseId: 'music-business',
        title: 'Module 4: Practical Business Operations',
        order: 4,
        summary: 'Apply music-business fundamentals to a real release plan and royalty dossier.',
        requiresTheoryPass: false,
        passingScore: 70,
        lessons: [
          {
            id: 'les-biz-401',
            courseId: 'music-business',
            moduleId: 'mod-biz-ops',
            title: '4.1 Building Your Release Dossier & Action Plan',
            order: 1,
            durationLabel: '20 min read',
            intro:
              'Translate strategy into an executable 6-week launch calendar covering rights, distribution, press, and post-release momentum.',
            objectives: [
              'Draft a week-by-week launch schedule covering pre-release, drop week, and sustain phase.',
              'Assign clear owner responsibilities for credits, artwork, PR, and society registration.',
            ],
            notes: [
              'Weeks -4 to -3: Lock masters, artwork, split sheets, distributor upload, and editorial pitch.',
              'Weeks -2 to -1: Deliver press kit, DJ/radio servicing, teaser audio clips, and pre-save links.',
              'Launch Week & Weeks +1 to +4: Release day campaign, lyric/visual drops, performance clips, and society registration confirmation.',
            ],
            keyTerms: [
              { term: 'Sustain Phase', definition: 'Ongoing promotional activity after release day to deepen listener retention.' },
            ],
            revisionPoints: [
              'Marketing begins weeks before release day and continues after drop week.',
              'Verify every live link on release morning across major platforms.',
            ],
            writtenPrompt:
              'Outline a concise 4-week release checklist for an upcoming single including split sheet sign-off, distributor upload, SAMRO/CAPASSO/SAMPRA registration steps, and promo milestones.',
            quiz: [
              {
                id: 'q-biz-401-1',
                prompt: 'Which milestone should happen first in a 4-week single release plan?',
                options: [
                  'Celebrate launch party',
                  'Lock master WAV, artwork, signed split sheet, and metadata upload',
                  'Pitch post-release remixes',
                  'Close social accounts',
                ],
                correctIndex: 1,
                explanation: 'Legal clarity and distributor ingestion must occur before any promotional outreach.',
              },
            ],
          },
        ],
      },
    ],
    assignments: [],
  },
];

export function getAllLessons(courseId?: string) {
  const courses = courseId
    ? INITIAL_COURSES.filter((c) => c.id === courseId)
    : INITIAL_COURSES;
  return courses.flatMap((course) =>
    course.modules.flatMap((mod) =>
      mod.lessons.map((lesson) => ({ ...lesson, courseTitle: course.title, moduleTitle: mod.title }))
    )
  );
}

export function getAllAssignments() {
  return INITIAL_COURSES.flatMap((course) =>
    course.assignments.map((assignment) => ({ ...assignment, courseTitle: course.title }))
  );
}

// Default DAW presets
function makeSteps(indices: number[], length = 32): boolean[] {
  const steps = Array(length).fill(false);
  indices.forEach((i) => {
    if (i >= 0 && i < length) steps[i] = true;
    if (i >= 0 && i < 16 && length === 32) steps[i + 16] = true;
  });
  return steps;
}

export function createDawPreset(
  presetKey:
    | 'afrohouse_drums'
    | 'midi_melody'
    | 'full_arrangement'
    | 'blank'
    | 'workspace_setup'
    | 'bassline_harmony'
    | 'sound_design'
    | 'mix_balance'
    | 'final_master'
): {
  bpm: number;
  swing: number;
  payload: DawPatternPayload;
} {
  const baseTracks: DawTrack[] = [
    { id: 'kick', name: 'Kick Drum', type: 'kick', volume: 0.9, pan: 0, muted: false, solo: false, reverb: 0.04, delay: 0, cutoff: 1, resonance: 1.0, attack: 0.005, decay: 0.15, release: 0.18, eqLow: 1, eqMid: 0, eqHigh: 0, steps: makeSteps([]) },
    { id: 'snare', name: 'Snare Hit', type: 'snare', volume: 0.68, pan: -0.05, muted: false, solo: false, reverb: 0.16, delay: 0.05, cutoff: 0.9, eqLow: 0, eqMid: 1, eqHigh: 1, steps: makeSteps([]) },
    { id: 'clap', name: 'Crisp Clap', type: 'clap', volume: 0.72, pan: 0.06, muted: false, solo: false, reverb: 0.22, delay: 0.08, cutoff: 0.85, eqLow: -2, eqMid: 0, eqHigh: 1, steps: makeSteps([]) },
    { id: 'hat', name: 'Closed Hat', type: 'hat', volume: 0.52, pan: -0.18, muted: false, solo: false, reverb: 0.08, delay: 0.12, cutoff: 0.9, eqLow: -4, eqMid: 0, eqHigh: 2, steps: makeSteps([]) },
    { id: 'openhat', name: 'Open Hat', type: 'openhat', volume: 0.55, pan: 0.22, muted: false, solo: false, reverb: 0.18, delay: 0.1, cutoff: 0.88, eqLow: -4, eqMid: 0, eqHigh: 1, steps: makeSteps([]) },
    { id: 'perc', name: 'Afro Perc', type: 'perc', volume: 0.65, pan: -0.28, muted: false, solo: false, reverb: 0.16, delay: 0.18, cutoff: 0.8, eqLow: -1, eqMid: 1, eqHigh: 0, steps: makeSteps([]) },
    { id: 'bass', name: 'Sub Bass', type: 'bass', volume: 0.82, pan: 0, muted: false, solo: false, reverb: 0.02, delay: 0, cutoff: 0.45, eqLow: 2, eqMid: -1, eqHigh: -2, steps: makeSteps([]) },
    { id: 'chord', name: 'Warm Keys', type: 'chord', volume: 0.58, pan: 0.1, muted: false, solo: false, reverb: 0.34, delay: 0.22, cutoff: 0.62, eqLow: -2, eqMid: 1, eqHigh: 0, steps: makeSteps([]) },
    { id: 'lead', name: 'Pluck Lead', type: 'lead', volume: 0.56, pan: -0.08, muted: false, solo: false, reverb: 0.28, delay: 0.3, cutoff: 0.72, eqLow: -3, eqMid: 1, eqHigh: 2, steps: makeSteps([]) },
  ];

  const baseBassNotes: PianoRollNote[] = [
    { id: 'bn1', trackId: 'bass', pitch: 45, step: 0, length: 3, velocity: 0.92 },
    { id: 'bn2', trackId: 'bass', pitch: 45, step: 6, length: 2, velocity: 0.78 },
    { id: 'bn3', trackId: 'bass', pitch: 48, step: 8, length: 3, velocity: 0.88 },
    { id: 'bn4', trackId: 'bass', pitch: 43, step: 12, length: 4, velocity: 0.85 },
  ];

  const baseChordNotes: PianoRollNote[] = [
    { id: 'cn1', trackId: 'chord', pitch: 57, step: 0, length: 6, velocity: 0.65 },
    { id: 'cn2', trackId: 'chord', pitch: 60, step: 0, length: 6, velocity: 0.62 },
    { id: 'cn3', trackId: 'chord', pitch: 64, step: 0, length: 6, velocity: 0.64 },
    { id: 'cn4', trackId: 'chord', pitch: 55, step: 8, length: 6, velocity: 0.62 },
    { id: 'cn5', trackId: 'chord', pitch: 59, step: 8, length: 6, velocity: 0.6 },
    { id: 'cn6', trackId: 'chord', pitch: 62, step: 8, length: 6, velocity: 0.62 },
  ];

  const baseLeadNotes: PianoRollNote[] = [
    { id: 'ln1', trackId: 'lead', pitch: 69, step: 0, length: 2, velocity: 0.82 },
    { id: 'ln2', trackId: 'lead', pitch: 72, step: 3, length: 2, velocity: 0.76 },
    { id: 'ln3', trackId: 'lead', pitch: 71, step: 6, length: 2, velocity: 0.72 },
    { id: 'ln4', trackId: 'lead', pitch: 76, step: 10, length: 2, velocity: 0.88 },
    { id: 'ln5', trackId: 'lead', pitch: 72, step: 13, length: 2, velocity: 0.74 },
  ];

  const defaultPlaylist: PlaylistBlock[] = [
    { id: 'pl-kick-0', trackId: 'kick', barStart: 0, barLength: 8, label: 'Kick Anchor' },
    { id: 'pl-hat-0', trackId: 'hat', barStart: 0, barLength: 8, label: 'Hat Groove' },
    { id: 'pl-perc-0', trackId: 'perc', barStart: 1, barLength: 7, label: 'Afro Perc' },
    { id: 'pl-clap-0', trackId: 'clap', barStart: 2, barLength: 6, label: 'Backbeat Clap' },
    { id: 'pl-openhat-0', trackId: 'openhat', barStart: 2, barLength: 6, label: 'Off-Beat Hat' },
    { id: 'pl-bass-0', trackId: 'bass', barStart: 2, barLength: 5, label: 'Sub Bass' },
    { id: 'pl-chord-0', trackId: 'chord', barStart: 3, barLength: 5, label: 'Warm Keys' },
    { id: 'pl-lead-0', trackId: 'lead', barStart: 4, barLength: 3, label: 'Pluck Motif' },
  ];

  if (presetKey === 'blank' || presetKey === 'workspace_setup') {
    return {
      bpm: presetKey === 'workspace_setup' ? 112 : 120,
      swing: 10,
      payload: {
        tracks: baseTracks,
        notes: [],
        playlist: [],
        masterVolume: 0.82,
        patternLength: 16,
      },
    };
  }

  if (presetKey === 'bassline_harmony') {
    const tracks = baseTracks.map((t) => {
      if (t.id === 'kick') return { ...t, steps: makeSteps([0, 4, 8, 12]) };
      if (t.id === 'clap') return { ...t, steps: makeSteps([4, 12]) };
      if (t.id === 'hat') return { ...t, steps: makeSteps([2, 6, 10, 14]) };
      if (t.id === 'bass') return { ...t, steps: makeSteps([0, 8]) };
      return t;
    });
    return {
      bpm: 120,
      swing: 14,
      payload: {
        tracks,
        notes: baseBassNotes.slice(0, 2),
        playlist: defaultPlaylist.filter((b) => ['kick', 'clap', 'hat', 'bass', 'chord'].includes(b.trackId)),
        masterVolume: 0.82,
        patternLength: 16,
      },
    };
  }

  if (presetKey === 'sound_design') {
    const tracks = baseTracks.map((t) => {
      if (t.id === 'kick') return { ...t, steps: makeSteps([0, 4, 8, 12]) };
      if (t.id === 'hat') return { ...t, steps: makeSteps([2, 6, 10, 14]) };
      if (t.id === 'lead') return { ...t, cutoff: 0.72, resonance: 1.4, attack: 0.012, release: 0.22 };
      return t;
    });
    return {
      bpm: 120,
      swing: 12,
      payload: {
        tracks,
        notes: [...baseChordNotes.slice(0, 3), ...baseLeadNotes],
        playlist: defaultPlaylist.filter((b) => ['kick', 'hat', 'chord', 'lead'].includes(b.trackId)),
        masterVolume: 0.82,
        patternLength: 16,
      },
    };
  }

  if (presetKey === 'mix_balance' || presetKey === 'final_master') {
    const tracks = baseTracks.map((t) => {
      const flat = { ...t, eqLow: 0, eqMid: 0, eqHigh: 0, pan: 0, reverb: 0.05, delay: 0 };
      if (t.id === 'kick') return { ...flat, steps: makeSteps([0, 4, 8, 12]) };
      if (t.id === 'clap') return { ...flat, steps: makeSteps([4, 12]) };
      if (t.id === 'hat') return { ...flat, steps: makeSteps([0, 2, 4, 6, 8, 10, 12, 14]) };
      if (t.id === 'openhat') return { ...flat, steps: makeSteps([2, 6, 10, 14]) };
      if (t.id === 'perc') return { ...flat, steps: makeSteps([3, 6, 9, 13]) };
      return flat;
    });
    return {
      bpm: 120,
      swing: 16,
      payload: {
        tracks,
        notes: [...baseBassNotes, ...baseChordNotes, ...baseLeadNotes],
        playlist: defaultPlaylist,
        masterVolume: presetKey === 'mix_balance' ? 0.94 : 0.88,
        patternLength: 16,
      },
    };
  }

  if (presetKey === 'afrohouse_drums') {
    const tracks = baseTracks.map((t) => {
      if (t.id === 'kick') return { ...t, steps: makeSteps([0, 4, 8, 12]) };
      if (t.id === 'clap') return { ...t, steps: makeSteps([4, 12]) };
      if (t.id === 'hat') return { ...t, steps: makeSteps([0, 2, 4, 6, 8, 10, 12, 14]) };
      if (t.id === 'openhat') return { ...t, steps: makeSteps([2, 6, 10, 14]) };
      if (t.id === 'perc') return { ...t, steps: makeSteps([3, 6, 9, 13, 15]) };
      if (t.id === 'bass') return { ...t, steps: makeSteps([0, 6, 8, 12]) };
      return t;
    });
    return {
      bpm: 120,
      swing: 18,
      payload: {
        tracks,
        notes: baseBassNotes,
        playlist: defaultPlaylist.filter((b) => ['kick', 'clap', 'hat', 'openhat', 'perc', 'bass'].includes(b.trackId)),
        masterVolume: 0.82,
        patternLength: 16,
      },
    };
  }

  if (presetKey === 'midi_melody') {
    const tracks = baseTracks.map((t) => {
      if (t.id === 'kick') return { ...t, steps: makeSteps([0, 4, 8, 12]) };
      if (t.id === 'clap') return { ...t, steps: makeSteps([4, 12]) };
      if (t.id === 'openhat') return { ...t, steps: makeSteps([2, 6, 10, 14]) };
      if (t.id === 'bass') return { ...t, steps: makeSteps([0, 8, 12]) };
      if (t.id === 'chord') return { ...t, steps: makeSteps([0, 8]) };
      if (t.id === 'lead') return { ...t, steps: makeSteps([0, 3, 6, 10, 13]) };
      return t;
    });
    return {
      bpm: 118,
      swing: 12,
      payload: {
        tracks,
        notes: [...baseBassNotes, ...baseChordNotes, ...baseLeadNotes],
        playlist: defaultPlaylist,
        masterVolume: 0.82,
        patternLength: 16,
      },
    };
  }

  const tracks = baseTracks.map((t) => {
    if (t.id === 'kick') return { ...t, steps: makeSteps([0, 4, 8, 12]) };
    if (t.id === 'snare') return { ...t, steps: makeSteps([12]) };
    if (t.id === 'clap') return { ...t, steps: makeSteps([4, 12]) };
    if (t.id === 'hat') return { ...t, steps: makeSteps([0, 2, 4, 6, 8, 10, 12, 14]) };
    if (t.id === 'openhat') return { ...t, steps: makeSteps([2, 6, 10, 14]) };
    if (t.id === 'perc') return { ...t, steps: makeSteps([3, 6, 11, 14]) };
    if (t.id === 'bass') return { ...t, steps: makeSteps([0, 6, 8, 12]) };
    if (t.id === 'chord') return { ...t, steps: makeSteps([0, 8]) };
    if (t.id === 'lead') return { ...t, steps: makeSteps([0, 3, 6, 10, 13]) };
    return t;
  });
  return {
    bpm: 120,
    swing: 16,
    payload: {
      tracks,
      notes: [...baseBassNotes, ...baseChordNotes, ...baseLeadNotes],
      playlist: defaultPlaylist,
      masterVolume: 0.82,
      patternLength: 16,
    },
  };
}
