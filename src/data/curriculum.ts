import type {
  AnnouncementItem,
  CourseDefinition,
  DawPatternPayload,
  DawTrack,
  LearningResourceItem,
  PianoRollNote,
  PlaylistBlock,
} from '../types/academy';

export const ACADEMY_IMAGES = {
  heroStudio: '/src/assets/images/hero_studio_console_1797669322320.jpg',
  flProduction: '/src/assets/images/course_fl_production_1797669321486.jpg',
  musicBusiness: '/src/assets/images/course_music_business_1797669322544.jpg',
  practicalLab: '/src/assets/images/academy_practical_lab_1797669322295.jpg',
} as const;

export const FLAGSHIP_PROGRAMME = {
  title: 'FL Studio Music Production + Music Business',
  duration: '3 months',
  price: 'R10,000',
  format: 'Remote and self-paced',
  summary:
    'A single combined programme pairing practical FL Studio music production training with real-world music business fundamentals, guided assignments, and progress tracking.',
  includes: [
    'Full FL Studio Music Production curriculum & practical labs',
    'Full Music Business curriculum covering rights, royalties & releases',
    'Browser-based Lukulu DAW Studio simulator access',
    'Assignments, instructor feedback & progress tracking',
  ],
} as const;

export const LEARNING_RESOURCES: LearningResourceItem[] = [
  {
    id: 'res-split-sheet',
    title: 'Split Sheet Preparation Guide',
    category: 'Music Business',
    format: 'Checklist',
    description: 'Essential items to verify with songwriters, producers, and featured vocalists before signing splits.',
  },
  {
    id: 'res-release-calendar',
    title: '4-Week Single Release Checklist',
    category: 'Music Business',
    format: 'Template',
    description: 'Step-by-step pre-release timeline covering master WAV checks, artwork, metadata, distribution, and registration.',
  },
  {
    id: 'res-afrohouse-tempo',
    title: 'Genre Tempo & Groove Reference',
    category: 'Production',
    format: 'Quick Guide',
    description: 'Starting BPM ranges and swing references for Afro House, Amapiano, Deep House, Hip-Hop, and R&B.',
  },
  {
    id: 'res-gain-staging',
    title: 'Mixer Gain Staging & EQ Starting Points',
    category: 'Production',
    format: 'Quick Guide',
    description: 'Practical headroom targets and high-pass / low-shelf habits to keep mixes clean before mastering.',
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
    durationLabel: '4 Modules · 12 Guided Lessons',
    imageUrl: ACADEMY_IMAGES.flProduction,
    highlights: [
      'DAW architecture, tempo, rhythm, and workflow efficiency',
      'Music theory, scales, chords, and expressive Piano Roll composition',
      'Drum programming, Channel Rack, Step Sequencer, and sound selection',
      'Playlist arrangement, Mixer routing, EQ, compression, mixing, and mastering',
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
        title: 'Compose an A Minor MIDI Melody',
        objective: 'Write a memorable two-phrase MIDI melody and supportive bass root progression inside the Piano Roll.',
        instructions:
          'Switch to the Piano Roll tab in Lukulu DAW Studio and select the Lead or Chord track. Build a balanced call-and-response motif using A minor scale notes (A, B, C, D, E, F, G) paired with rhythmic rests.',
        steps: [
          'Open the Piano Roll view and select the Lead track.',
          'Program a 4–6 note opening motif across steps 1–8 using A minor tones.',
          'Leave brief rhythmic space around step 8 so the phrase breathes.',
          'Answer the motif in steps 9–16 with a slightly higher or resolving phrase.',
          'Audition your melody over the Bass and Drum groove, save, and submit.',
        ],
        hints: [
          'Anchoring strong beats on A, C, or E guarantees clean harmony over an A minor chord.',
          'Adjust low-pass cutoff slightly in the Mixer to seat the lead warmly into the groove.',
        ],
        theoryReference: 'Lesson 2.1 (Scales & Minor Moods) & Lesson 2.2 (MIDI Timing & Velocity)',
        checklist: [
          'Melody stays within A minor scale tones',
          'Includes intentional breathing space (rests)',
          'Auditioned against bass and drums cleanly',
        ],
        requiresTheoryPass: true,
        defaultBpm: 118,
        presetKey: 'midi_melody',
        submissionPrompt: 'List the root scale you used and how you structured call-and-response phrasing.',
      },
      {
        id: 'assign-full-arrangement',
        courseId: 'fl-studio-production',
        moduleId: 'mod-prod-arrangement',
        title: 'Arrange an 8-Bar Dynamic Composition',
        objective: 'Arrange drums, bass, chords, and melody blocks across an 8-bar Playlist timeline with clear energy progression.',
        instructions:
          'Open the Playlist tab in Lukulu DAW Studio. Toggle blocks across bars 1 to 8 so the track starts minimal, brings in harmonic warmth mid-way, peaks with full instrumentation, and resolves cleanly.',
        steps: [
          'Keep bars 1–2 focused on Kick, Hat, and Percussion.',
          'Introduce Bass and Chords entering at Bar 3.',
          'Bring in the Lead motif for the peak section on Bars 5–7.',
          'Pull back Bass or Lead on Bar 8 to create a clean turnaround.',
          'Adjust Mixer faders and subtle delay/reverb, save, and submit.',
        ],
        hints: [
          'Click any cell in the Playlist grid to toggle that track active for that bar.',
          'Use Solo and Mute buttons to verify low-end clarity between Kick and Bass.',
        ],
        theoryReference: 'Lesson 3.1 (Song Structure & Playlist Arrangement)',
        checklist: [
          'Gradual energy lift across bars 1–8',
          'Clear peak section with balanced Mixer levels',
          'Turnaround or breakdown placed intentionally',
        ],
        requiresTheoryPass: false,
        defaultBpm: 120,
        presetKey: 'full_arrangement',
        submissionPrompt: 'Explain how your energy builds from Bar 1 through Bar 8.',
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
    durationLabel: '4 Modules · 8 Guided Lessons',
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

export function createDawPreset(presetKey: 'afrohouse_drums' | 'midi_melody' | 'full_arrangement' | 'blank'): {
  bpm: number;
  swing: number;
  payload: DawPatternPayload;
} {
  const baseTracks: DawTrack[] = [
    { id: 'kick', name: 'Kick Drum', type: 'kick', volume: 0.9, pan: 0, muted: false, solo: false, reverb: 0.04, delay: 0, cutoff: 1, eqLow: 1, eqMid: 0, eqHigh: 0, steps: makeSteps([]) },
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

  if (presetKey === 'blank') {
    return {
      bpm: 120,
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
