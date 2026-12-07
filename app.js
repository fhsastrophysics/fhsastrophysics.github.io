/* =====================================================================
   Astrophysics Club - data, router, and handcrafted micro-interactions
   Vanilla JS, no deps.
   ===================================================================== */
(function () {
  "use strict";

  const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const FINE = window.matchMedia("(pointer: fine)").matches;
  // Any touchscreen device (phones AND tablets, incl. an iPad with a trackpad —
  // (any-pointer: coarse) is true whenever a coarse pointer exists at all).
  // Motion on touch is deliberately calm and GPU-light: NO animated starfield
  // canvas, NO canvas light-speed warp, NO full-page blur. Those were the
  // memory/GPU hogs that crashed mobile Safari.
  const COARSE = window.matchMedia("(any-pointer: coarse)").matches;
  // Open the deck in Google Slides (presentation view) in a new tab — NOT the PDF
  // export, which forces a download. Used by the About "arc" boxes and the meeting
  // modal's deck button; both are target="_blank" so no SPA/warp transition fires.
  // Deck links always open a clean, non-editable preview, never the Slides or
  // Drive app: a Google Slides ID (44 chars) uses /embed; a .pptx uploaded to
  // Drive (33-char file ID, meetings 10-13) uses Drive's /preview. Canva decks
  // carry their own deckUrl (/view?embed).
  const SLIDES = (id) => id.length === 33
    ? `https://drive.google.com/file/d/${id}/preview`
    : `https://docs.google.com/presentation/d/${id}/embed`;
  // Season-scoped meeting links: year + that season's own number, so numbering
  // does not carry over across years (2026-27 meeting 1 is meeting-2627-1, not -14).
  const seasonCode = (yr) => { const a = parseInt(yr || "25", 10); return String(a).padStart(2, "0") + String((a + 1) % 100).padStart(2, "0"); };
  const meetingSlug = (m) => `meeting-${seasonCode(m.yr)}-${m.disp || m.n}`;
  function meetingFromSlug(raw) {
    const rest = raw.toLowerCase().slice("meeting-".length);
    const parts = rest.split("-");
    if (parts.length >= 2) {
      const season = parts[0], num = String(parts[1]);
      return MEETINGS.find((x) => seasonCode(x.yr) === season && String(x.disp || x.n) === num);
    }
    const n = parseInt(rest, 10);            // legacy #meeting-<globalN>
    return MEETINGS.find((x) => x.n === n);
  }

  /* -------------------------------------------------------------------
     DATA (factual, extracted from decks & handouts)
     ------------------------------------------------------------------- */
  // `file` is the handout's public name under assets/notes/: <season>/<Topic>.pdf,
  // knzhou-style compact words, with Sol for an answer key (BlackHoleProblemsSol.pdf).
  // The old src-<id>.pdf copies stay only so links already posted keep working.
  const NOTES = {
    6:  { title: "Introduction to Astrophysics",          meeting: 1,  type: "Lecture Notes", cat: "notes",    pages: 6, file: "2025-26/IntroToAstrophysics.pdf" },
    7:  { title: "Celestial Motion & Orbits",             meeting: 2,  type: "Lecture Notes", cat: "notes",    pages: 6, file: "2025-26/CelestialMotion.pdf" },
    8:  { title: "Stars & Their Life Cycles",             meeting: 3,  type: "Lecture Notes", cat: "notes",    pages: 6, file: "2025-26/StarLifeCycles.pdf" },
    9:  { title: "Exoplanets",                            meeting: 4,  type: "Lecture Notes", cat: "notes",    pages: 7, file: "2025-26/Exoplanets.pdf" },
    10: { title: "Semester 1 Review: Astro Jeopardy",     meeting: 5,  type: "Lecture Notes", cat: "notes",    pages: 6, file: "2025-26/SemesterReview.pdf" },
    11: { title: "Exoplanet Detection with Real Data",    meeting: 6,  type: "Lecture Notes", cat: "notes",    pages: 6, file: "2025-26/ExoplanetDetection.pdf" },
    12: { title: "Transit Detection + Model Evaluation",  meeting: 7,  type: "Lecture Notes", cat: "notes",    pages: 6, file: "2025-26/TransitDetection.pdf" },
    13: { title: "Black Holes",                           meeting: 8,  type: "Lecture Notes", cat: "notes",    pages: 6, file: "2025-26/BlackHoles.pdf" },
    14: { title: "Black Hole Problems",                   meeting: 9,  type: "Worksheet",     cat: "practice", pages: 2, file: "2025-26/BlackHoleProblems.pdf" },
    15: { title: "Black Hole: Table of Constants",        meeting: 9,  type: "Reference",     cat: "practice", pages: 1, file: "2025-26/BlackHoleConstants.pdf" },
    16: { title: "Black Hole Problems: Answer Key",       meeting: 9,  type: "Answer Key",    cat: "keys",     pages: 1, file: "2025-26/BlackHoleProblemsSol.pdf" },
    17: { title: "Composition of the Universe",           meeting: 10, type: "Lecture Notes", cat: "notes",    pages: 7, file: "2025-26/UniverseComposition.pdf" },
    18: { title: "Workstation Activity: Dark Matter",     meeting: 11, type: "Activity",      cat: "practice", pages: 6, file: "2025-26/DarkMatterActivity.pdf" },
    19: { title: "Workstation Activity: Answer Key",      meeting: 11, type: "Answer Key",    cat: "keys",     pages: 2, file: "2025-26/DarkMatterActivitySol.pdf" },
    20: { title: "Special Relativity",                    meeting: 12, type: "Lecture Notes", cat: "notes",    pages: 8, file: "2025-26/SpecialRelativity.pdf" },
    21: { title: "The Edges of Time",                     meeting: 13, type: "Lecture Notes", cat: "notes",    pages: 7, file: "2025-26/EdgesOfTime.pdf" },
    22: { title: "The Roman Space Telescope",            meeting: 1,  type: "Lecture Notes", cat: "notes",    pages: 4, yr: "26", file: "2026-27/RomanTelescope.pdf" },
    23: { title: "The Search for Extraterrestrial Intelligence", meeting: 2, type: "Lecture Notes", cat: "notes", pages: 6, yr: "26", file: "2026-27/SETI.pdf" },
    24: { title: "The Fermi Paradox",                     meeting: 3,  type: "Lecture Notes", cat: "notes",    pages: 7, yr: "26", file: "2026-27/FermiParadox.pdf" },
    25: { title: "The 2026 Nobel Prize in Physics",       meeting: 4,  type: "Lecture Notes", cat: "notes",    pages: 6, yr: "26", file: "2026-27/NobelPrize2026.pdf" },
    26: { title: "Light & Distance",                      meeting: 5,  type: "Lecture Notes", cat: "notes",    pages: 6, yr: "26", file: "2026-27/LightAndDistance.pdf" },
    27: { title: "Light & Distance: Group Packet",        meeting: 5,  type: "Worksheet",     cat: "practice", pages: 4, yr: "26", file: "2026-27/LightAndDistancePacket.pdf" },    28: { title: "Fast Radio Bursts",                     meeting: 6,  type: "Lecture Notes", cat: "notes",    pages: 7, yr: "26", file: "2026-27/FastRadioBursts.pdf" },
    29: { title: "Semester Review Jeopardy",              meeting: 7,  type: "Review Notes",  cat: "notes",    pages: 4, yr: "26", file: "2026-27/SemesterReview.pdf" },
  };

  const MEETINGS = [
    { n: 1, kind: "Lecture", short: "Scale of the Universe", title: "Introduction to Astrophysics",
      slides: "1NiR7DP8yFHih9optIWVrbqJvrCi9y7N-XC_L2i9rHGM", notes: [6],
      summary: "The club's purpose and the competitions we're chasing, then the sheer scale of the universe. Light-years, AU, parsecs, and how cosmic structure is organized up to the Milky Way.",
      topics: ["Scale of the Universe", "Light-years / AU / Parsecs", "Cosmic Structure", "Competitions"] },
    { n: 2, kind: "Lecture", short: "Celestial Motion", title: "Celestial Motion & Orbits",
      slides: "1H87fP5AGzcWP7gReU9u7jrQ7mHPfu0zaz_-D1WmXb_U", notes: [7],
      summary: "How things move in space, from geocentric models to Copernicus, Kepler, Newton and Einstein. Free fall, orbits, Kepler's three laws, and the expansion of the universe.",
      topics: ["Kepler's Laws", "Newton vs. Einstein", "Free Fall & Orbits", "Hubble's Law"] },
    { n: 3, kind: "Lecture", short: "Stars & Life Cycles", title: "Stars & Their Life Cycles",
      slides: "19ezmEQR4p7_DSY9VsEwmXYG8Y5OvQtOvMKHg47HjajQ", notes: [8],
      summary: "Star formation from collapsing clouds, how mass decides a star's fate, and the end states (white dwarfs, neutron stars, black holes) read off the H–R diagram.",
      topics: ["Star Formation", "Stellar Evolution", "White Dwarfs → Black Holes", "H–R Diagram"] },
    { n: 4, kind: "Lecture", short: "Exoplanets", title: "Exoplanets",
      slides: "1Jc32G9IeLo41uNWafwEJfEsw_zeyCQrYJyfvhHi7J7g", notes: [9],
      summary: "Worlds beyond the solar system: discovery history, the four detection methods, reading composition with spectroscopy, and what makes a planet habitable.",
      topics: ["Detection Methods", "Spectroscopy", "Habitability", "Biosignatures"] },
    { n: 5, kind: "Review", short: "Semester 1 Review", title: "Semester 1 Review: Astro Jeopardy",
      slides: "18voyXD6lcH_A9X9qjlD0vmDP4sH1pCYxmQlqbTVs6W8", notes: [10],
      summary: "A Jeopardy-style review of the first four meetings, covering scale, celestial motion, and stars, with the big-picture connections that tie them together.",
      topics: ["Scale", "Celestial Motion", "Stars", "Big-Picture Connections"] },
    { n: 6, kind: "Data Lab", short: "Real-Data Detection", title: "Exoplanet Detection with Real Data",
      slides: "1ISUNQ0q-uVXzcGJSVQ90QpOZXeSQy3pYZkjdkle1E1w", notes: [11],
      summary: "Real TESS light-curve data for HD 209458 in a Google Colab notebook. Smoothing the signal, detecting transit dips, estimating an orbital period.",
      topics: ["Transit Method", "Real TESS Data", "Python / Colab", "Orbital Period"] },
    { n: 7, kind: "Data Lab", short: "Model Evaluation", title: "Transit Detection & Model Evaluation",
      slides: "1B5L9HEovJF7erVhUiz6Kakfp29nPIzU_n1QMF4lMF0w", notes: [12],
      summary: "Finishing the transit detector and grading it against the literature. Comparing the recovered period of HD 209458 b using percent error and precision.",
      topics: ["Finishing the Detector", "Model Evaluation", "Percent Error", "Precision"] },
    { n: 8, kind: "Lecture", short: "Black Holes", title: "Black Holes",
      slides: "1XGgIDgIBfZrsn4hnGzrKZI8jt_VXe_JPOEGokE9Oz2s", notes: [13],
      summary: "From supernova collapse to the event horizon. Deriving the Schwarzschild radius from escape velocity, observational evidence, time dilation, and Hawking radiation.",
      topics: ["Schwarzschild Radius", "Event Horizon", "Time Dilation", "Hawking Radiation"] },
    { n: 9, kind: "Activity", short: "Black Hole Problems", title: "Black Holes: Problem-Solving Activity",
      slides: "1-XFX1TN53etNTY9alLXDHYbWHx1clFPNJUGadSQgJMQ", notes: [14, 15, 16],
      summary: "Six multi-part problems on the Schwarzschild radius, orbital velocity, Hawking temperature, time dilation and density, with a constants sheet and full answer key.",
      topics: ["Problem Set", "Constants Sheet", "Answer Key", "Sagittarius A*"] },
    { n: 10, kind: "Lecture", short: "Universe Composition", title: "Composition of the Universe",
      slides: "1l_H9vJHJFyRAtkBiwfCE9BW-GxImi2nt", notes: [17],
      summary: "What the universe is made of: ordinary matter (~5%), dark matter (~27%), dark energy (~68%), with the evidence, the Friedmann equation, and density parameters.",
      topics: ["Dark Matter", "Dark Energy", "Friedmann Equation", "Density Parameters"] },
    { n: 11, kind: "Activity", short: "Dark Matter Stations", title: "Dark Matter & Dark Energy: Workstation Activity",
      slides: "1HjloI5Qmnxbw0nQBwscZFmIKB1jYCNVn", notes: [18, 19],
      summary: "A three-station activity: recover missing mass from a rotation curve, weigh a dark-matter halo with lensing, and decide the fate of a universe with the Friedmann equation.",
      topics: ["Rotation Curves", "Gravitational Lensing", "Fate of the Universe"] },
    { n: 12, kind: "Lecture", short: "Special Relativity", title: "Special Relativity",
      slides: "1SM3e7JkO94k3FCYx8Fjc4mh_-b9Ak9Bh", notes: [20],
      summary: "Special relativity from the ground up: the two postulates, Lorentz transformations, length contraction, time dilation, the twin paradox, and E = mc².",
      topics: ["Two Postulates", "Lorentz Transformations", "Time Dilation", "E = mc²"] },
    { n: 13, kind: "Finale", short: "The Edges of Time", title: "The Edges of Time",
      slides: "1gmeTct4YE0DMttYldYFBaxQ6JZDJlKBi", notes: [21],
      summary: "The finale. What may have come before the Big Bang (eternal inflation, cyclic and no-boundary models) and how the universe might end (Freeze, Rip, Crunch, vacuum decay).",
      topics: ["Before the Big Bang", "Fate of the Universe", "DESI 2024", "Cosmology"] },
    { n: 14, disp: "1", yr: "26", kind: "Lecture", short: "The Roman Space Telescope", title: "Introduction & The Roman Space Telescope",
      slides: "", deckUrl: "https://www.canva.com/design/DAHUKzB3cZ8/JMwqYkgMRNDiVMfknYK85A/view?embed", notes: [22],
      summary: "Kicking off 2026-27: how we measure cosmic distance, then NASA's newly launched Nancy Grace Roman Space Telescope. Its wide-field camera, gravitational microlensing, and the hunt for dark energy.",
      topics: ["Cosmic Distances", "Roman Space Telescope", "Microlensing", "Dark Energy"] },
    { n: 15, disp: "2", yr: "26", kind: "Guest Speaker", short: "Dr. Seth Shostak (SETI)", title: "Guest Speaker: Dr. Seth Shostak",
      slides: "", deckUrl: "https://www.canva.com/design/DAHVZZk7yjo/Gw6NIL3vm5xMa4q56CodCA/view?embed", notes: [23],
      summary: "A guest talk and Q&A with Dr. Seth Shostak, Senior Astronomer at the SETI Institute, on the search for extraterrestrial intelligence. How SETI listens for signals, the Drake equation, the Fermi paradox, and why he is betting we will find life within decades.",
      topics: ["SETI", "Drake Equation", "Fermi Paradox", "Guest Q&A"] },
    { n: 16, disp: "3", yr: "26", kind: "Lecture", short: "The Fermi Paradox", title: "The Fermi Paradox",
      slides: "", deckUrl: "https://www.canva.com/design/DAHXF5xio1o/KlsxOGQwIrWpS5J8WxpikQ/view?embed", notes: [24],
      summary: "If intelligent life is possible, why haven't we seen it? Colonies that launch more colonies could fill the galaxy many times over, so we weigh the ways out: how uncertain the Drake equation really is, the chance that we are alone, and the Great Filter.",
      topics: ["Fermi Paradox", "Colony Growth", "Drake Equation", "Great Filter"] },
    { n: 17, disp: "4", yr: "26", kind: "Lecture", short: "The 2026 Nobel Prize", title: "The 2026 Nobel Prize in Physics",
      slides: "", deckUrl: "https://www.canva.com/design/DAHYNQOqiVg/oFgtN8YhYr-hWmXeNzDptQ/view?embed", notes: [25],
      summary: "The 2026 Nobel Prize in Physics went to Francis Halzen for the IceCube Neutrino Observatory. What a neutrino is, how a cubic kilometre of South Pole ice catches one through a cone of blue light, and what IceCube found: Bert and Ernie, the 2017 blazar, and the Milky Way in neutrinos.",
      topics: ["Nobel Prize 2026", "Neutrinos", "IceCube", "Blazars"] },
    { n: 18, disp: "5", yr: "26", kind: "Lecture", short: "Light & Distance", title: "Light & Distance",
      slides: "", deckUrl: "https://www.canva.com/design/DAHZt8sNWYw/R4iDLvhBXp3IaWZWshhFBA/view?embed", notes: [26, 27],
      summary: "How do we know how far away a star is if we can never go there? Light as a measuring stick, from the light-year to timing lasers off mirrors left on the Moon, then the small-angle approximation, and finally deriving the parallax formula and the parsec, with a team Kahoot to finish.",
      topics: ["Speed of Light", "Lunar Laser Ranging", "Small-Angle Approximation", "Parallax"] },
    { n: 19, disp: "6", yr: "26", kind: "Guest Speaker", short: "Dr. Calvin Leung", title: "Guest Speaker: Dr. Calvin Leung",
      slides: "", deckUrl: "https://www.canva.com/design/DAHbOgk8Arc/wmmXGUFAaiun9GHCwS6l5w/view?embed", notes: [28],
      summary: "A guest talk by Dr. Calvin Leung on fast radio bursts: using neutron stars and radio telescopes to find the missing matter.",
      topics: ["Fast Radio Bursts"] },
    { n: 20, disp: "7", yr: "26", kind: "Review", short: "Semester Review Jeopardy", title: "Semester Review Jeopardy",
      slides: "", deckUrl: "https://www.canva.com/design/DAHdAehNOH0/jj9buGvzBGSaU2rXu4waxQ/view?embed", notes: [29],
      summary: "Our last meeting of the year: a team Jeopardy game reviewing the fall, from telescopes and aliens to light and distance, neutrinos, and deep space. We also shared how to sign up for the USAAAO and F=ma exams.",
      topics: ["Semester Review", "Jeopardy", "USAAAO", "F=ma"] },
  ];

  const OFFICERS = [
    { name: "Abir Mehta",   role: "Co-Founder & President",       photo: "assets/abir.jpeg", focus: "50% 2%", email: "amehta251@student.fuhsd.org",
      bio: "Founded the Astrophysics Club with Dhruv in September 2025, developing the core curriculum and overall strategies for club success. Abir designs the typeset notes and handouts for biweekly meetings, and manages communication and outreach to recruit new members. Outside the club, he is a dedicated physics enthusiast who devotes most of his time to the broader field, having completed a wide range of advanced physics and math courses alongside working on a variety of personal projects. Feel free to message him with any inquiries." },
    { name: "Dhruv Lagu",   role: "Co-Founder & Vice President",  photo: "assets/dhruv-portrait.jpg", focus: "50% 0%", email: "dlagu234@student.fuhsd.org",
      bio: "Develops lecture curriculum with Abir. Leads the club's data and Python side, including TESS light curves, Colab notebooks, and model evaluation, and developed the ML-based exoplanet detection curriculum used in club sessions. Outside the club, Dhruv is an aerospace enthusiast, the VP of Design & Strategy for FHS Robotics, and the developer of Orbital Watch, a website tracking the orbital debris crisis." },
  ];

  const ROUTES = ["/", "/about", "/meetings", "/notes", "/atlas", "/events", "/team", "/faq", "/join"];

  /* -------------------------------------------------------------------
     EVENTS — guest speakers. One entry per event; photos are numbered
     01..NN under dir/{full,mid,thumb}/NN.webp (2400 / 1400 / 800px, colour-graded).
     `photos` lists which files to show, in order; the first 9 sit above "See all".
     `youtube` is the YouTube video ID (the part after v=); null = no video block.
     ------------------------------------------------------------------- */
  const EVENTS = [
    {
      slug: "leung",
      kind: "Guest talk",
      talk: "Fast Radio Bursts",
      date: "November 18, 2026",
      iso: "2026-11-18",
      where: "Fair Oaks Room",
      name: "Dr. Calvin Leung",
      role: "Miller Fellow at UC Berkeley",
      desc: "Dr. Leung joined us at lunch to talk about his research on fast radio bursts: split-second flashes of radio waves from far outside our galaxy, and how radio telescopes like CHIME catch them. Our second guest speaker of the ’26-’27 year.",
      youtube: null,
      dir: "assets/events/leung",
      poster: 27,
      // 10 of the 31 shots, near-duplicates and the empty-room shot dropped. Closest shots lead.
      photos: [27, 24, 23, 9, 30, 28, 4, 8, 20,
               25],
      credit: "Photos taken by Arjun Tulpule",
    },
    {
      slug: "shostak",
      kind: "Guest talk",
      talk: "The Search for Extraterrestrial Intelligence",
      date: "September 23, 2026",
      iso: "2026-09-23",
      where: "Fair Oaks Room",
      name: "Dr. Seth Shostak",
      role: "Senior Astronomer at the SETI Institute",
      desc: "Dr. Shostak, who also hosts the Big Picture Science podcast, joined us at lunch for a talk on the search for extraterrestrial intelligence, followed by questions from the room. Our first guest speaker of the ’26–’27 year.",
      youtube: null,
      dir: "assets/events/shostak",
      poster: 33,
      // 21 of the 51 shots, near-duplicates dropped. Strongest wide shots lead.
      photos: [33, 23, 31, 29, 22, 30, 20, 4, 16,
               1, 2, 7, 13, 14, 18, 24, 32, 37, 39, 44, 47],
      credit: "Photos taken by Puneeth Salgundi",
    },
  ];
  const evPhoto = (ev, n, size) => `${ev.dir}/${size}/${String(n).padStart(2, "0")}.webp`;

  /* -------------------------------------------------------------------
     DEEP-SKY ATLAS — real Hubble/Webb-archive objects (images already in
     assets/bg/fig-*.jpg). Facts are the well-established textbook values.
     ------------------------------------------------------------------- */
  const ATLAS = [
    { img: "pleiades",  name: "The Pleiades",         cat: "Messier 45",   type: "Open star cluster",    dist: "444 ly",     con: "Taurus",
      desc: "A young cluster of hot blue stars drifting through a chance cloud of dust that scatters their light into wisps.", big: true },
    { img: "orion",     name: "Orion Nebula",         cat: "Messier 42",   type: "Emission nebula",      dist: "1,344 ly",   con: "Orion",
      desc: "The nearest massive star-forming region to Earth. A stellar nursery bright enough to see with the naked eye." },
    { img: "pillars",   name: "Pillars of Creation",  cat: "Messier 16",   type: "Star-forming pillars", dist: "6,500 ly",   con: "Serpens",
      desc: "Towering columns of cold gas, sculpted and slowly worn away by ultraviolet light from the newborn stars above them." },
    { img: "cliffs",    name: "Cosmic Cliffs",        cat: "NGC 3324",     type: "Star-forming region",  dist: "7,600 ly",   con: "Carina",
      desc: "The rim of a gigantic cavity carved into the Carina complex by radiation from young, violent stars.", big: true },
    { img: "andromeda", name: "Andromeda Galaxy",     cat: "Messier 31",   type: "Spiral galaxy",        dist: "2.5 Mly",    con: "Andromeda",
      desc: "Our nearest large galactic neighbor. A trillion stars on a slow collision course with the Milky Way." },
    { img: "whirlpool", name: "Whirlpool Galaxy",     cat: "Messier 51",   type: "Grand-design spiral",  dist: "31 Mly",     con: "Canes Venatici",
      desc: "The textbook spiral, its arms wound tight by a close encounter with the companion galaxy tugging at its edge." },
    { img: "ring",      name: "Ring Nebula",          cat: "Messier 57",   type: "Planetary nebula",     dist: "2,300 ly",   con: "Lyra",
      desc: "A sun-like star's cast-off outer layers, glowing as a nearly perfect torus around the white dwarf left behind." },
    { img: "helix",     name: "Helix Nebula",         cat: "NGC 7293",     type: "Planetary nebula",     dist: "655 ly",     con: "Aquarius",
      desc: "One of the closest planetary nebulae to Earth. A preview of our own Sun's fate, six billion years early.", big: true },
    { img: "tarantula", name: "Tarantula Nebula",     cat: "30 Doradus",   type: "Starburst region",     dist: "161,000 ly", con: "Dorado",
      desc: "The most violent star-forming region in the Local Group, home to the most massive stars known." },
    { img: "k455",      name: "Kohoutek 4-55",        cat: "K 4-55",       type: "Planetary nebula",     dist: "4,600 ly",   con: "Cygnus",
      desc: "A dying star's final exhale. This was the last image ever taken by Hubble's storied WFPC2 camera." },
  ];
  const atlasImg = (m) => m.img === "k455" ? "assets/bg/k455-accent.jpg" : `assets/bg/fig-${m.img}.jpg`;

  /* -------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
  const notePath = (id) => `assets/notes/${(NOTES[id] && NOTES[id].file) || `src-${id}.pdf`}`;
  const noteThumb = (id) => `assets/thumbs/note-${id}.jpg`;
  const deckThumb = (n) => `assets/thumbs/deck-${n}.jpg`;
  const dlName = (id) => { const m = NOTES[id]; return `FHS Astrophysics - M${m.meeting} - ${m.title}.pdf`; };
  const pad = (n) => String(n);   /* single digit: 1,2,3 not 01,02,03 (per Abir) */
  const sentence = (t) => t ? t.charAt(0) + t.slice(1).toLowerCase() : "";   /* "Answer Key" -> "Answer key" */


  /* -------------------------------------------------------------------
     Scroll bus — ONE listener for the whole app.

     There were five independent window "scroll" listeners (nav shadow, back-to-
     top, reveal sweep, scroll velocity, starfield parallax). A phone fires
     scroll events at touch-sampling rate, so every one of those ran on every
     tick, three of them each racing their own requestAnimationFrame. That is
     pure main-thread contention during the one interaction where jank is most
     visible.

     Now: one passive listener, one rAF per frame, subscribers called with the
     already-read scrollY. Reading it once also removes four redundant layout-
     inducing reads of window.scrollY per frame.
     ------------------------------------------------------------------- */
  const scrollSubs = [];
  let scrollTicking = false;
  const onScroll = (fn) => scrollSubs.push(fn);
  function initScrollBus() {
    window.addEventListener("scroll", () => {
      if (scrollTicking) return;
      scrollTicking = true;
      requestAnimationFrame(() => {
        scrollTicking = false;
        const y = window.scrollY;
        for (let i = 0; i < scrollSubs.length; i++) {
          try { scrollSubs[i](y); } catch (e) { /* one bad subscriber must not kill the rest */ }
        }
      });
    }, { passive: true });
  }

  /* -------------------------------------------------------------------
     Split text - wrap chars in .split-c
     ------------------------------------------------------------------- */
  function splitLine(node) {
    const raw = node.textContent;
    // Read as a title, not letter by letter.
    node.setAttribute("aria-label", raw);
    node.textContent = "";
    const w = document.createElement("span"); w.className = "split-w";
    w.setAttribute("aria-hidden", "true");
    // Letters stay together in words, and words can wrap: as one unbreakable line
    // "Meeting Archive" ran off a 320px screen.
    let i = 0;
    raw.split(" ").forEach((word, k) => {
      if (k) { w.appendChild(document.createTextNode(" ")); i++; }
      const g = document.createElement("span"); g.className = "split-g";
      [...word].forEach((ch) => {
        const c = document.createElement("span"); c.className = "split-c";
        c.style.transitionDelay = (i++ * 24) + "ms";
        c.textContent = ch;
        g.appendChild(c);
      });
      w.appendChild(g);
    });
    node.appendChild(w);
  }

  /* -------------------------------------------------------------------
     Odometer counter
     ------------------------------------------------------------------- */
  function odometer(node, target) {
    node.textContent = "";
    // No zero-pad - single-digit stats read as "3", not "03".
    const digits = String(target).split("");
    const cols = digits.map((d) => {
      const col = document.createElement("span");
      col.style.cssText = "display:inline-block;overflow:hidden;height:1em;vertical-align:baseline;line-height:1;";
      const reel = document.createElement("span");
      reel.style.cssText = "display:inline-block;transform:translateY(0);transition:transform 1.4s cubic-bezier(.16,1,.3,1);";
      for (let i = 0; i <= parseInt(d, 10); i++) {
        const s = document.createElement("span");
        s.textContent = i; s.style.cssText = "display:block;line-height:1;";
        reel.appendChild(s);
      }
      col.appendChild(reel);
      node.appendChild(col);
      return reel;
    });
    requestAnimationFrame(() => cols.forEach((reel, i) => {
      setTimeout(() => { reel.style.transform = `translateY(-${(reel.children.length - 1)}em)`; }, i * 120);
    }));
    setTimeout(() => cols.forEach((reel) => { reel.style.transform = `translateY(-${(reel.children.length - 1)}em)`; }), 1800);
  }

  /* -------------------------------------------------------------------
     Hero interactions — astronaut ragdoll physics + background parallax.
     One rAF loop: idle zero-g float, plus a damped spring that nudges the
     astronaut away from the cursor and tilts it, settling back on leave.
     Background layers (Earth, rings, beam, glow) parallax the opposite way,
     depth-scaled. Reduced-motion / coarse-pointer: static, no loop.
     ------------------------------------------------------------------- */
  function initHeroInteractions() {
    // Touch devices get no cursor parallax and no JS ragdoll rAF — the astronaut
    // floats via a lightweight CSS animation instead (see .home__astro-wrap in the
    // mobile stylesheet). Skipping this loop removes a second continuous rAF on
    // phones, which — with the cosmos + starfield — was part of the crash.
    if (REDUCED || !FINE) return;
    const astro = $(".home__astro-wrap");   // wrapper carries the transform + glow aura
    if (!astro) return;
    const earth = $(".home__earth-wrap");
    const rings = $(".home__rings");
    const beam  = $(".home__beam");
    const glow  = $(".home__glow");
    const cosmos = $(".home__cosmos");
    const eqns  = $(".home__equations");
    const homeRoute = document.querySelector('.route[data-route="/"]');

    let mx = 0, my = 0, tmx = 0, tmy = 0;   // eased + target normalized cursor (-1..1)
    let ax = 0, ay = 0, ar = 0;             // astronaut spring: x/y px offset + rotation deg
    let vx = 0, vy = 0;                      // release impulse velocity (decays each frame)
    let grabbed = false;                    // true while the astronaut is being click-dragged
    let raf = null;
    const t0 = performance.now();
    // Moment the background parallax starts ramping in (weight 0→1 over 0.7s). On first
    // load it's held ~1.6s so the CSS Earth-rise intro plays clean; on every re-entry to
    // home it's reset to "now" (see resetParallax) so the layers ease out from centre
    // instead of snapping to the live cursor offset — the old warp-in glitch.
    let pStart = t0 + 1600;

    // Click-drag: grabbing stiffens the spring so the astronaut chases the cursor
    // harder, then flings + settles on release (see the loop below).
    astro.style.cursor = "grab";
    astro.addEventListener("pointerdown", (e) => {
      grabbed = true;
      astro.style.cursor = "grabbing";
      try { astro.setPointerCapture(e.pointerId); } catch {}
    });
    const letGo = (fling) => {
      if (!grabbed) return;
      grabbed = false;
      astro.style.cursor = "grab";
      if (!fling) return;
      vx = (tmx - mx) * 40;                 // kick a velocity the spring absorbs
      vy = (tmy - my) * 40;
    };
    window.addEventListener("pointerup", () => letGo(true));
    // A drag can also end without a pointerup (touch taken over by scrolling, a
    // system gesture, switching apps): it stayed grabbed and kept chasing the cursor.
    window.addEventListener("pointercancel", () => letGo(false));
    window.addEventListener("blur", () => letGo(false));

    function onMove(e) {
      const pt = (e.touches && e.touches[0]) ? e.touches[0] : e;
      if (pt.clientX == null) return;
      const cx = window.innerWidth / 2, cy = window.innerHeight / 2;
      tmx = Math.max(-1, Math.min(1, (pt.clientX - cx) / cx));
      tmy = Math.max(-1, Math.min(1, (pt.clientY - cy) / cy));
    }
    function settle() { tmx = 0; tmy = 0; }   // drift back to center when the cursor leaves

    // Last-written parallax cursor position; only rewrite background layers when it
    // actually moves (transforms only, translate3d for GPU compositing — no reflow).
    let lpx = 999, lpy = 999;

    // Re-entering home must not SNAP the parallax. While home is inactive the loop
    // stops writing the background layers, so they stay frozen at whatever offset
    // the cursor last produced — then the first active frame jumps them to the live
    // offset. That jump, landing mid-warp (~the swap point), was the "shortcut".
    // Reset the eased cursor + astronaut spring to neutral and clear the inline
    // transforms (revert to CSS-centred) so the layers ease out from centre instead.
    // Exposed for activateRoute() to call whenever the home route becomes active.
    function resetParallax() {
      mx = my = tmx = tmy = 0;
      ax = ay = ar = vx = vy = 0;
      lpx = lpy = 999;
      pStart = performance.now();   // restart the parallax ramp so it eases in from centre
      [earth, rings, beam, glow, cosmos, eqns].forEach((l) => { if (l) l.style.transform = ""; });
    }
    window.__resetHeroParallax = resetParallax;

    function loop(now) {
      const el = (now - t0) / 1000;
      const active = !homeRoute || homeRoute.classList.contains("active");
      // ease cursor toward target (also decays to 0 after settle())
      mx += (tmx - mx) * 0.07;
      my += (tmy - my) * 0.07;

      if (active) {
        // Astronaut = idle zero-gravity float + damped cursor "push" (writes every
        // frame because the float is always moving). transform only. When grabbed the
        // spring is stiffer and the push stronger for a hands-on drag/fling feel.
        const bob = Math.sin(el * 1.05) * 14;
        const idleRot = Math.sin(el * 0.85) * 3;
        const springK = grabbed ? 0.22 : 0.11;
        const pushPx  = grabbed ? 55   : 26;
        const pushRot = grabbed ? 12   : 6;
        ax += vx; ay += vy;                 // apply release impulse, then let it decay
        vx *= 0.92; vy *= 0.92;
        ax += ((-mx * pushPx) - ax) * springK;
        ay += ((bob - my * (grabbed ? 40 : 20)) - ay) * springK;
        ar += ((idleRot + mx * pushRot) - ar) * springK;
        astro.style.transform =
          `translate3d(calc(-50% + ${ax.toFixed(1)}px), calc(-48% + ${ay.toFixed(1)}px), 0) rotate(${ar.toFixed(2)}deg)`;

        // Glow aura brightens as the cursor nears the astronaut (center of the stage).
        const dist = Math.sqrt(mx * mx + my * my);
        const glowScale = 1 + (1 - Math.min(dist, 1)) * 0.15;
        astro.style.setProperty("--aura-boost", glowScale.toFixed(3));

        // Background parallax — opposite direction, depth-scaled. Held off for the
        // first ~1.6s so the CSS load-intro (Earth rise) plays uninterrupted, then
        // RAMPED in over ~0.7s (weight 0→1) so the layers ease out from centre rather
        // than snapping to the live cursor offset in a single frame (the old jump the
        // equations + rings made right as the intro finished). While ramping we write
        // every frame so the ease-in animates even with a still cursor; once at full
        // weight we fall back to move-gated writes so idle frames cost nothing.
        const ramp = now >= pStart ? Math.min(1, (now - pStart) / 700) : 0;
        if (ramp > 0 && (ramp < 1 || Math.abs(mx - lpx) > 0.002 || Math.abs(my - lpy) > 0.002)) {
          lpx = mx; lpy = my;
          const px = mx * ramp, py = my * ramp;   // ramp-weighted cursor offset
          if (earth) earth.style.transform = `translate3d(calc(-50% + ${(-px * 9).toFixed(1)}px), ${(-py * 6).toFixed(1)}px, 0)`;
          if (rings) rings.style.transform = `translate3d(${(-px * 15).toFixed(1)}px, ${(-py * 10).toFixed(1)}px, 0)`;
          if (beam)  beam.style.transform  = `translate3d(calc(-50% + ${(-px * 7).toFixed(1)}px), ${(-py * 5).toFixed(1)}px, 0)`;
          if (glow)  glow.style.transform  = `translate3d(${(-px * 5).toFixed(1)}px, ${(-py * 4).toFixed(1)}px, 0)`;
          // Cosmos drifts against the cursor (deep parallax); equations drift with it.
          if (cosmos) cosmos.style.transform = `translate3d(${(-px * 22).toFixed(1)}px, ${(-py * 15).toFixed(1)}px, 0)`;
          if (eqns)   eqns.style.transform   = `translate3d(${(px * 12).toFixed(1)}px, ${(py * 9).toFixed(1)}px, 0)`;
        }
      }
      raf = requestAnimationFrame(loop);
    }

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("touchmove", onMove, { passive: true });
    window.addEventListener("touchend", settle, { passive: true });
    document.addEventListener("pointerleave", settle);
    document.addEventListener("mouseleave", settle);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) { if (raf) { cancelAnimationFrame(raf); raf = null; } }
      else if (!raf) raf = requestAnimationFrame(loop);
    });
    raf = requestAnimationFrame(loop);
  }

  /* -------------------------------------------------------------------
     Toast
     ------------------------------------------------------------------- */
  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("on"), 2000);
  }

  /* -------------------------------------------------------------------
     Copy to clipboard (email chips + copy buttons)
     ------------------------------------------------------------------- */
  function initCopy() {
    document.addEventListener("click", (e) => {
      const btn = e.target.closest(".js-copy-btn");
      if (!btn) return;
      e.preventDefault();
      const text = btn.dataset.copy || "";
      if (!text) return;
      copyAndSay(text);
    });
    // Also allow modifier-click on the email link to copy
    document.addEventListener("click", (e) => {
      const a = e.target.closest("a.js-copy");
      if (!a) return;
      if (!(e.altKey || e.metaKey)) return;
      e.preventDefault();
      const text = a.dataset.copy || "";
      if (!text) return;
      copyAndSay(text);
    });
  }
  /* Email links open Gmail's web composer by default (a bare mailto: did nothing on
     the school Chromebooks). On a phone or tablet that composer is a Google
     sign-in wall in the browser, and a tap can't do the alt/cmd-click copy, so
     there they become mailto: links: the mail app opens with the address filled
     in, and a long-press offers iOS's own "Copy Email". */
  const MAIL_APP = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);   // iPadOS
  function initMailLinks() {
    if (!MAIL_APP) return;
    $$("a.js-copy").forEach((a) => {
      const addr = a.dataset.copy; if (!addr) return;
      a.href = "mailto:" + addr;
      a.removeAttribute("target"); a.removeAttribute("rel");
    });
  }
  // If neither copy method worked, show the address itself rather than claim it was copied.
  function copyAndSay(text) {
    copyText(text).then((ok) => toast(ok === false ? text : "Copied · " + text), () => toast(text));
  }
  function copyText(text) {
    // Try clipboard API first; fall back to execCommand on any failure
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(() => true, () => execCopy(text));
    }
    return execCopy(text);
  }
  function execCopy(text) {
    return new Promise((res) => {
      const ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch {}
      document.body.removeChild(ta); res(ok);
    });
  }

  /* -------------------------------------------------------------------
     Signup — carry the typed email into the Google Form.
     The form has a real "Email (School)" text field (entry.624766096); we
     prefill it so a submitted address actually lands in the form instead of
     opening a blank one. Native validation gates empty/invalid input; the
     <form method=get action=viewform> is a no-JS fallback that prefills too.
     ------------------------------------------------------------------- */
  const SIGNUP_FORM = "https://docs.google.com/forms/d/e/1FAIpQLSdN1lY5leFFF1xiokBPWNjmFCU14EdVnXaPRvGqAHnIF_3uSw/viewform";
  const SIGNUP_EMAIL_ENTRY = "entry.624766096";
  function initSignup() {
    const form = $("#emailSignup");
    if (!form) return;
    form.addEventListener("submit", (e) => {
      const input = $(".signup__input", form);
      // Let the browser show its native error for empty/invalid emails.
      if (!form.checkValidity()) return;
      const email = (input.value || "").trim();
      e.preventDefault();
      const url = SIGNUP_FORM + "?usp=pp_url&" + SIGNUP_EMAIL_ENTRY + "=" + encodeURIComponent(email);
      // No "noopener" feature string: with it window.open always returns null, so a
      // blocked popup (or an in-app browser that ignores it, e.g. opened from
      // Instagram) looked like success and wiped the typed address. Keep the handle,
      // cut the opener by hand, and fall back to the same tab if nothing opened.
      const w = window.open(url, "_blank");
      if (!w) { location.href = url; return; }
      try { w.opener = null; } catch (err) {}
      toast("Opening sign-up · " + email);
      input.value = "";
      input.blur();
    });
  }

  /* -------------------------------------------------------------------
     Render - Year arc
     ------------------------------------------------------------------- */
  function renderArc() {
    const t = $("#arcTrack");
    if (!t) return;
    MEETINGS.forEach((m) => {
      const a = el("a", "arc-node",
        `<span class="arc-node__n">${m.disp || pad(m.n)}</span><span class="arc-node__t">${m.short}</span>`);
      // A real deep link, so long-press preview / Open in New Tab land on this
      // meeting rather than the home page. The click handler below still keeps a
      // plain tap in place.
      a.href = "#" + meetingSlug(m);
      a.dataset.yr = m.yr || "25";
      a.setAttribute("aria-label", `Meeting ${m.disp || m.n}: ${m.short}, open the deck preview`);
      a.addEventListener("click", (e) => { e.preventDefault(); openMeetingModal(m.n); });
      t.appendChild(a);
    });
    // Hovering a meeting draws the timeline up to it: every visible node before
    // it lights its top rule in turn, like progress through the year.
    const light = (upTo) => {
      $$(".arc-node", t).filter((n) => n.style.display !== "none").forEach((n, i, list) => {
        const on = upTo != null && i <= list.indexOf(upTo);
        n.style.setProperty("--d", on ? `${i * 45}ms` : "0ms");
        n.classList.toggle("is-reached", on);
      });
    };
    t.addEventListener("pointerover", (e) => { const n = e.target.closest(".arc-node"); if (n) light(n); });
    // Keyboard focus only: closing a meeting opened from the arc hands focus back
    // to its node, and on touch no pointerleave follows to switch the light off,
    // so the timeline stayed lit after every tap.
    t.addEventListener("focusin", (e) => {
      const n = e.target.closest(".arc-node"); if (!n) return;
      let kb = true; try { kb = n.matches(":focus-visible"); } catch (err) {}
      if (kb) light(n);
    });
    t.addEventListener("pointerleave", () => light(null));
    t.addEventListener("focusout", (e) => { if (!t.contains(e.relatedTarget)) light(null); });
  }

  /* Season switch on the About "arc": '25–'26 shows the 13-meeting scroller;
     '26–'27 swaps in a short placeholder and updates the heading. */
  function initArcYears() {
    // Only the About arc's own toggle — NOT the Meetings/Notes .season-switch
    // buttons, which reuse the .arc__year class for styling but are wired separately.
    const btns = $$(".arc__years:not(.season-switch) .arc__year");
    if (!btns.length) return;
    const title = $("#arcTitle"), scroller = $("#arcScroller"), empty = $("#arcEmpty");
    const TITLES = { "25": "The ’25–’26 Year", "26": "The ’26–’27 Year" };
    const select = (btn) => {
      const y = btn.dataset.year;
      btns.forEach((x) => {
        const on = x === btn;
        x.classList.toggle("is-active", on);
        x.setAttribute("aria-selected", on ? "true" : "false");
      });
      if (title) title.textContent = TITLES[y] || title.textContent;
      const nodes = $$("#arcTrack .arc-node");
      let shown = 0;
      nodes.forEach((n) => { const on = (n.dataset.yr || "25") === y; n.style.display = on ? "" : "none"; if (on) shown++; });
      if (scroller) scroller.hidden = shown === 0;
      if (empty) empty.hidden = shown > 0;
      // Start each season at its first meeting. The old offset carried over and
      // clamped, hiding meeting 1 and slicing the next node at the gutter.
      const track = $("#arcTrack"); if (track) track.scrollLeft = 0;
    };
    btns.forEach((b) => b.addEventListener("click", () => { select(b); broadcastSeason(b.dataset.year, select); }));
    seasonSetters.push((y) => { const b = btns.find((x) => x.dataset.year === y); if (b && !b.classList.contains("is-active")) select(b); });
    const arcActive = btns.find((b) => b.classList.contains("is-active")) || btns[0];
    if (arcActive) select(arcActive);
  }

  /* One season across the site. About, Meetings and Notes each had their own
     switch, so picking '25–'26 on About and tapping Continue landed on a Meetings
     page still showing '26–'27. Each switch registers a setter; a tap on any of
     them applies the season to all the others. */
  const seasonSetters = [];
  function broadcastSeason(y, from) {
    seasonSetters.forEach((set) => { if (!from || (set !== from && set.owner !== from)) set(y); });
  }

  /* Season toggle for Meetings + Notes (same control as the About arc). '25–'26
     shows the grid; '26–'27 hides it and shows a short placeholder. Each switch
     toggles the grids/filters that sit in its own .wrap. */
  function initSeasonToggles() {
    $$(".season-switch").forEach((sw) => {
      const wrap = sw.closest(".wrap");
      if (!wrap) return;
      const empty = wrap.querySelector(".season-empty");
      const btns = $$(".arc__year", sw);
      const isNotes = !!wrap.querySelector("#notesGrid");
      const apply = (season) => {
        if (isNotes && typeof notesFilterApply === "function") { notesFilterApply(); return; }
        const cards = $$(".mcard, .mi-item", wrap);
        let shown = 0;
        cards.forEach((c) => {
          const on = (c.dataset.yr || "25") === season;
          c.style.display = on ? "" : "none";
          if (on) { c.classList.add("is-visible"); shown++; }
        });
        if (empty) empty.hidden = shown > 0;
      };
      const choose = (b) => {
        const season = b.dataset.season === "26" ? "26" : "25";
        btns.forEach((x) => {
          const on = x === b;
          x.classList.toggle("is-active", on);
          x.setAttribute("aria-selected", on ? "true" : "false");
        });
        apply(season);
      };
      const setter = (y) => { const b = btns.find((x) => x.dataset.season === y); if (b && !b.classList.contains("is-active")) choose(b); };
      setter.owner = choose;
      seasonSetters.push(setter);
      btns.forEach((b) => b.addEventListener("click", () => { choose(b); broadcastSeason(b.dataset.season === "26" ? "26" : "25", choose); }));
      const active = btns.find((b) => b.classList.contains("is-active")) || btns[0];
      apply(active && active.dataset.season === "26" ? "26" : "25");
    });
  }

  /* -------------------------------------------------------------------
     Render - Meetings (index + grid). Whole card opens the modal.
     ------------------------------------------------------------------- */
  function renderMeetings() {
    const idx = $("#meetingsIndex");
    if (idx) {
      MEETINGS.forEach((m) => {
        const a = el("a", "mi-item");
        a.href = "#" + meetingSlug(m);
        a.dataset.yr = m.yr || "25";
        a.innerHTML = `<span class="mi-item__n">${m.disp || pad(m.n)}</span><span class="mi-item__t">${m.short}</span>`;
        idx.appendChild(a);
      });
    }
    const grid = $("#meetingsGrid");
    if (!grid) return;
    MEETINGS.forEach((m, i) => {
      const card = el("article", "mcard reveal");
      card.id = meetingSlug(m);
      card.style.setProperty("--i", Math.min(i, 3));
      card.dataset.mn = String(m.n);
      card.dataset.yr = m.yr || "25";
      card.setAttribute("tabindex", "0");
      card.setAttribute("role", "button");
      card.setAttribute("aria-label", `Preview Meeting ${m.disp || m.n}: ${m.title}`);
      card.innerHTML = `
        <div class="mcard__thumb">
          <img src="${deckThumb(m.n)}" alt="Title slide, Meeting ${m.disp || m.n}: ${m.title}" loading="lazy" decoding="async" width="640" height="360">
        </div>
        <div class="mcard__body">
          <h3 class="mcard__title">${m.title}</h3>
          <p class="mcard__by">Meeting ${m.disp || pad(m.n)} · ${sentence(m.kind)}</p>
          <p class="mcard__sum">${m.summary}</p>
          <div class="mcard__cta">
            <span>Preview deck</span>
            <span class="mcard__cta-arw" aria-hidden="true">→</span>
          </div>
        </div>`;
      grid.appendChild(card);
    });
    // Click / keyboard opens modal
    grid.addEventListener("click", (e) => {
      const card = e.target.closest(".mcard"); if (!card) return;
      openMeetingModal(parseInt(card.dataset.mn, 10));
    });
    grid.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const card = e.target.closest(".mcard"); if (!card) return;
      e.preventDefault();
      openMeetingModal(parseInt(card.dataset.mn, 10));
    });
  }

  /* -------------------------------------------------------------------
     Overlays (meeting preview, atlas viewer, photo viewer) — shared plumbing

     One viewer at a time, and its history entry says which one: opening pushes
     { overlay, ...what it shows }, so Back, the Android back key and the iOS edge
     swipe close it, Forward reopens it, and a reload comes back to it. Closing
     from the page pops that entry.

     syncToUrl() in the router is the only thing that reacts to history: it reads
     the address + history.state and makes the page match. Nothing else opens or
     closes a viewer on popstate or hashchange.
     ------------------------------------------------------------------- */
  const OVERLAYS = {
    meeting: { sel: "#meetingModal" },
    atlas: { sel: "#atlasLightbox" },
    photo: { sel: "#photoLightbox" },
  };
  const isOpen = (sel) => { const n = $(sel); return !!(n && n.classList.contains("open")); };
  const openOverlayName = () => Object.keys(OVERLAYS).find((k) => isOpen(OVERLAYS[k].sel)) || null;
  let overlayPushed = false;     // the current history entry is the open viewer's own
  let overlayFocus = null;       // where focus goes when it closes
  const histState = () => (history.state && typeof history.state === "object" ? history.state : {});
  function replaceEntry(state, url) { try { history.replaceState(state, "", url || location.href); } catch (e) {} }

  // history.back() is asynchronous. Until its popstate lands, opening a viewer or
  // following a link would act on the entry that is about to be popped, so it
  // waits. (Escape then a quick tap on a card used to open it and lose it again.)
  let popPending = null, afterPop = null;
  function popOwnEntry() {
    clearTimeout(popPending);
    popPending = setTimeout(popDone, 600);      // in case the browser never reports it
    history.back();
  }
  function popDone() {
    if (popPending === null) return;
    clearTimeout(popPending); popPending = null;
    const run = afterPop; afterPop = null;
    if (run) run();
  }
  const waitForPop = (fn) => { if (popPending === null) return false; afterPop = fn; return true; };

  /* The single owner of "what is the page behind this allowed to do". Called after
     anything opens or closes; it reads the real state instead of trusting callers,
     so one thing closing can't unlock the page under another. */
  function refreshPageLock() {
    const viewer = !!openOverlayName();
    const links = $("#navLinks");
    const menu = !!(links && links.classList.contains("open"));
    const set = (n, on) => { if (!n) return; if (on) n.setAttribute("inert", ""); else n.removeAttribute("inert"); };
    ["#router", ".footer", "#backTop", ".skip-link"].forEach((q) => set($(q), viewer || menu));
    set($("#nav"), viewer);
    document.body.style.overflow = viewer ? "hidden" : "";
    document.body.classList.toggle("plb-open", isOpen("#photoLightbox"));
  }
  function refocus(node) {
    if (node && node !== document.body && node.focus && document.contains(node)) { try { node.focus({ preventScroll: true }); } catch (e) { node.focus(); } }
  }

  /* Show a viewer. `fill` puts the content in; `entry` is its history state.
     own: "push" (opened from the page), "keep" (already standing on its entry:
     Forward, reload), "none" (arrived by a plain link: nothing to pop). */
  function showOverlay(name, fill, entry, own, url) {
    if (own === "push" && waitForPop(() => showOverlay(name, fill, entry, own, url))) return;
    if (own === "push" && jump && !jump.swapped) return;      // the page under it is on its way out
    const node = $(OVERLAYS[name].sel); if (!node) return;
    const other = openOverlayName();
    if (other && other !== name) hideOverlay(other);
    const wasOpen = isOpen(OVERLAYS[name].sel);
    closeNav();
    if (!wasOpen) overlayFocus = document.activeElement;
    fill();
    if (own === "push" && !wasOpen) {
      try { history.pushState(Object.assign({ seen: 1, overlay: name, from: currentRoute }, entry), "", url || location.href); overlayPushed = true; }
      catch (e) { overlayPushed = false; }
    } else if (own !== "push") overlayPushed = own === "keep";
    node.classList.add("open");
    node.setAttribute("aria-hidden", "false");
    refreshPageLock();
    // Each viewer starts at its title. The panel keeps its scroll offset while
    // hidden, so the next one opened mid-way down with its title out of view.
    if (!wasOpen || own !== "push") $$(".modal__panel, .lightbox__body", node).forEach((n) => { n.scrollTop = 0; });
    const closeBtn = $(".modal__close", node);
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }
  // Take it off screen. History is the caller's business.
  function hideOverlay(name) {
    const node = $(OVERLAYS[name].sel); if (!node || !node.classList.contains("open")) return;
    node.classList.remove("open");
    node.setAttribute("aria-hidden", "true");
    overlayPushed = false;
    refreshPageLock();
    refocus(overlayFocus); overlayFocus = null;
    if (name === "photo") PLB.ev = null;
  }
  // Close from the page: ✕, backdrop, Escape.
  function requestClose(name) {
    if (popPending !== null && afterPop) { afterPop = null; return; }   // closing something that hasn't opened yet
    if (!isOpen(OVERLAYS[name].sel)) return;
    const own = overlayPushed && histState().overlay === name;
    hideOverlay(name);
    if (own) popOwnEntry();
    // Arrived by link: the address names this meeting, so put back the page on screen.
    else if (/^#meeting-/i.test(location.hash)) replaceEntry({ seen: 1 }, "#" + (currentRoute || "/meetings"));
  }
  function wireOverlay(name, extraKeys) {
    const node = $(OVERLAYS[name].sel); if (!node) return;
    node.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) requestClose(name); });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { if (isOpen(OVERLAYS[name].sel)) requestClose(name); }
      else if (extraKeys && isOpen(OVERLAYS[name].sel) && !e.altKey && !e.metaKey && !e.ctrlKey) extraKeys(e);
    });
  }
  /* A held key repeats. Enter on a card opened its viewer, the next repeat pressed
     the ✕ focus had just moved to, the next opened it again... */
  function initKeyRepeatGuard() {
    document.addEventListener("keydown", (e) => {
      if (!e.repeat || (e.key !== "Enter" && e.key !== " ")) return;
      if (e.target.closest && e.target.closest("a, button, summary, [role='button']")) { e.preventDefault(); e.stopPropagation(); }
    }, true);
  }

  /* -------------------------------------------------------------------
     Meeting modal
     ------------------------------------------------------------------- */
  // On a phone the one-column previews (deck cover + a full-width handout page,
  // mostly blank paper) pushed "Open slide deck" 400-500px below the fold of the
  // modal. There the actions lead, right under the summary; desktop keeps them
  // after the previews.
  const ACTIONS_LEAD = window.matchMedia("(max-width:640px), (max-height:500px)");
  function placeModalActions() {
    const actions = $("#meetingModal .modal__actions"), thumbs = $("#modalThumbs");
    if (!actions || !thumbs) return;
    if (ACTIONS_LEAD.matches) { if (actions.nextElementSibling !== thumbs) thumbs.before(actions); }
    else if (thumbs.nextElementSibling !== actions) thumbs.after(actions);
    actions.classList.toggle("modal__actions--lead", ACTIONS_LEAD.matches);
  }
  // own: see showOverlay
  function openMeetingModal(n, own) {
    const m = MEETINGS.find((x) => x.n === n); if (!m) return;
    showOverlay("meeting", () => fillMeetingModal(m), { n: m.n }, own || "push", "#" + meetingSlug(m));
  }
  function fillMeetingModal(m) {
    const modal = $("#meetingModal");

    $("#modalEyebrow").textContent = `Meeting ${m.disp || pad(m.n)} · ${sentence(m.kind)}`;
    $("#modalTitle").textContent = m.title;
    $("#modalSum").textContent = m.summary;

    const topics = $("#modalTopics");
    topics.textContent = m.topics.join(", ");

    // Preview: large deck-cover thumbnail + supporting note thumbs
    const thumbs = $("#modalThumbs");
    thumbs.innerHTML = "";
    const heroWrap = el("div", "mt mt--hero");
    heroWrap.innerHTML = `<img src="${deckThumb(m.n)}" alt="Cover slide, Meeting ${m.disp || m.n}: ${m.title}" loading="lazy" decoding="async" />`;
    thumbs.appendChild(heroWrap);
    // Show 1st page of any lecture-note handout as supporting preview
    const noteId = m.notes[0];
    if (noteId) {
      const nWrap = el("div", "mt");
      nWrap.innerHTML = `<img src="${noteThumb(noteId)}" alt="First page of the meeting handout" loading="lazy" decoding="async" />`;
      thumbs.appendChild(nWrap);
    }

    const primary = $("#modalPrimary");     // slide deck (accent, leads)
    const secondary = $("#modalSecondary");  // lecture notes
    const primaryNoteId = m.notes[0];
    // Slide deck opens in a new tab (Google Slides present view / Canva embed).
    primary.href = m.deckUrl || SLIDES(m.slides);
    primary.target = "_blank"; primary.rel = "noopener";
    primary.removeAttribute("download");
    // Lecture notes open the PDF in a new tab for an in-browser preview (the browser's
    // native PDF viewer, like knzhou.github.io) — NOT a forced download.
    secondary.href = notePath(primaryNoteId);
    secondary.removeAttribute("download");
    secondary.target = "_blank"; secondary.rel = "noopener";
    // One button per handout. Meetings with a worksheet, constants sheet and
    // answer key used to say "Open lecture notes · 3 files" and open only the
    // first; the other two were unreachable from here.
    const typeLabel = (id) => {
      const t = (NOTES[id] && NOTES[id].type) || "Lecture Notes";
      return "Open " + (t === "Lecture Notes" ? "lecture notes" : t === "Reference" ? "reference sheet" : t.toLowerCase());
    };
    secondary.querySelector("span").textContent = typeLabel(primaryNoteId);
    $$(".modal__secondary--extra", modal).forEach((x) => x.remove());
    let after = secondary;
    m.notes.slice(1).forEach((id) => {
      const a = el("a", "modal__secondary modal__secondary--extra");
      a.href = notePath(id); a.target = "_blank"; a.rel = "noopener";
      a.innerHTML = `<span>${typeLabel(id)}</span><span aria-hidden="true">↗</span>`;
      after.after(a); after = a;
    });
    placeModalActions();
  }
  function initModal() {
    const modal = $("#meetingModal"); if (!modal) return;
    wireOverlay("meeting");
    const onChange = () => placeModalActions();
    if (ACTIONS_LEAD.addEventListener) ACTIONS_LEAD.addEventListener("change", onChange);
    else if (ACTIONS_LEAD.addListener) ACTIONS_LEAD.addListener(onChange);
    placeModalActions();
  }

  /* -------------------------------------------------------------------
     Render - Notes (with topic cloud from parent meeting)
     ------------------------------------------------------------------- */
  let notesFilterApply = null;

  const FILTERS = [
    { key: "all", label: "All" },
    { key: "notes", label: "Lecture notes" },
    { key: "practice", label: "Worksheets" },
    { key: "keys", label: "Answer keys" },
  ];

  function renderNotes() {
    const grid = $("#notesGrid");
    const bar = $("#notesFilter");
    if (!grid) return;
    Object.keys(NOTES).map(Number).sort((a, b) => a - b).forEach((id, i) => {
      const nd = NOTES[id];
      const a = el("a", "ncard reveal");
      // Open the handout PDF in a new tab (browser's native preview), not a download.
      a.href = notePath(id); a.target = "_blank"; a.rel = "noopener";
      a.dataset.cat = nd.cat; a.dataset.yr = nd.yr || "25"; a.style.setProperty("--i", Math.min(i, 5));
      a.setAttribute("aria-label", `${nd.title}, ${nd.type}, Meeting ${nd.meeting}, ${nd.pages} page${nd.pages > 1 ? "s" : ""} (PDF)`);
      a.innerHTML = `
        <div class="ncard__thumb">
          <img src="${noteThumb(id)}" alt="First page of ${nd.title}" loading="lazy" decoding="async" width="340" height="440">
        </div>
        <div class="ncard__body">
          <h3 class="ncard__title">${nd.title}</h3>
          <p class="ncard__by">Meeting ${pad(nd.meeting)} · ${sentence(nd.type)}</p>
        </div>`;
      grid.appendChild(a);
    });
    const notesWrap = grid.closest(".wrap");
    const NOTE_BASE = { all: "All", notes: "Lecture notes", practice: "Worksheets", keys: "Answer keys" };
    const noteSeason = () => {
      const b = notesWrap && notesWrap.querySelector(".season-switch .arc__year.is-active");
      return b && b.dataset.season === "26" ? "26" : "25";
    };
    const noteCat = () => {
      const b = bar && bar.querySelector(".fbtn.active");
      return b ? b.dataset.key : "all";
    };
    function applyNoteFilters() {
      const season = noteSeason();
      const counts = { all: 0, notes: 0, practice: 0, keys: 0 };
      grid.querySelectorAll(".ncard").forEach((c) => {
        if ((c.dataset.yr || "25") === season) { counts.all++; counts[c.dataset.cat] = (counts[c.dataset.cat] || 0) + 1; }
      });
      // A filter with nothing in this season is hidden; if it was the active one, fall back to All.
      if (bar) bar.querySelectorAll(".fbtn").forEach((b) => {
        const empty = b.dataset.key !== "all" && !counts[b.dataset.key];
        b.hidden = empty;
        if (empty && b.classList.contains("active")) {
          b.classList.remove("active"); b.setAttribute("aria-pressed", "false");
          const all = bar.querySelector('.fbtn[data-key="all"]');
          if (all) { all.classList.add("active"); all.setAttribute("aria-pressed", "true"); }
        }
      });
      const cat = noteCat();
      grid.querySelectorAll(".ncard").forEach((c) => {
        const show = (c.dataset.yr || "25") === season && (cat === "all" || c.dataset.cat === cat);
        c.style.display = show ? "" : "none";
        if (show) c.classList.add("is-visible");
      });
      if (bar) bar.querySelectorAll(".fbtn").forEach((b) => {
        const k = b.dataset.key;
        b.textContent = NOTE_BASE[k];
      });
      if (notesWrap) { const e = notesWrap.querySelector(".season-empty"); if (e) e.hidden = counts.all > 0; }
    }
    notesFilterApply = applyNoteFilters;
    if (bar) {
      FILTERS.forEach((f, i) => {
        const b = el("button", "fbtn" + (i === 0 ? " active" : ""), f.label);
        b.dataset.key = f.key;
        b.setAttribute("aria-pressed", i === 0 ? "true" : "false");
        b.addEventListener("click", () => {
          bar.querySelectorAll(".fbtn").forEach((x) => { x.classList.remove("active"); x.setAttribute("aria-pressed", "false"); });
          b.classList.add("active"); b.setAttribute("aria-pressed", "true");
          applyNoteFilters();
        });
        bar.appendChild(b);
      });
    }
    applyNoteFilters();
  }

  /* -------------------------------------------------------------------
     Render - Team (polished grid)
     ------------------------------------------------------------------- */
  const PHOTO_V = "11";   // bump when any assets/*.jpeg portrait changes
  function renderTeam() {
    const grid = $("#teamGrid");
    if (grid) {
      OFFICERS.forEach((o, i) => {
        const initials = o.name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
        const li = el("article", "tcard reveal");
        li.style.setProperty("--i", i);
        const initialsTile = `<span class="tcard__initials" aria-hidden="true">${initials}</span>`;
        // Cache-bust the photo URL: filenames are reused, so bump PHOTO_V whenever a
        // portrait file's pixels change, or browsers serve the stale cached image.
        const src = o.photo ? `${o.photo}?v=${PHOTO_V}` : null;
        const portrait = src
          ? `<img src="${src}" alt="Portrait of ${o.name}" loading="lazy" decoding="async"${o.focus ? ` style="object-position:${o.focus}"` : ""}>`
          : initialsTile;
        li.innerHTML = `
          <div class="tcard__portrait${o.avatar ? " tcard__portrait--avatar" : ""}">${portrait}</div>
          <div class="tcard__body">
            <h3 class="tcard__name">${o.name}</h3>
            <span class="tcard__role">${o.role}</span>
            <p class="tcard__bio">${o.bio || ""}</p>
            ${o.email ? `<a class="tcard__mail js-copy" href="https://mail.google.com/mail/?view=cm&fs=1&to=${o.email}" target="_blank" rel="noopener" data-copy="${o.email}">${o.email}</a>` : ""}
          </div>`;
        // If the photo file is missing, gracefully fall back to the initials tile
        // instead of showing a broken-image icon.
        const img = li.querySelector(".tcard__portrait img");
        if (img) img.addEventListener("error", () => { img.outerHTML = initialsTile; });
        grid.appendChild(li);
      });
    }
  }

  /* -------------------------------------------------------------------
     Render - Deep-Sky Atlas (interactive plates + lightbox)
     ------------------------------------------------------------------- */
  function renderAtlas() {
    const grid = $("#atlasGrid");
    if (!grid) return;
    // "Click a plate" is the desktop instruction; a phone taps.
    if (COARSE) {
      const lede = $('.route--atlas .chapter__lede');
      if (lede) lede.textContent = lede.textContent.replace("Click a plate", "Tap a plate");
    }
    // Column spans tile the 6-col grid with zero holes: 3+3 / 2+2+2 / 3+3 / 2+2+2
    const SPANS = [3, 3, 2, 2, 2, 3, 3, 2, 2, 2];
    ATLAS.forEach((m, i) => {
      const card = el("button", "acard reveal");
      card.type = "button";
      card.style.setProperty("--i", Math.min(i, 5));
      card.style.setProperty("--sp", SPANS[i] || 2);
      card.dataset.idx = String(i);
      card.setAttribute("aria-label", `Inspect ${m.name}, ${m.type}, ${m.dist} away in ${m.con}`);
      card.innerHTML = `
        <span class="acard__media"><img src="${atlasImg(m)}" alt="" loading="lazy" decoding="async"></span>
        <span class="acard__top" aria-hidden="true">
          <span class="acard__idx">${pad(i + 1)}</span>
        </span>
        <span class="acard__info">
          <span class="acard__name">${m.name}</span>
          <span class="acard__meta">${m.type}, ${m.cat}</span>
        </span>`;
      grid.appendChild(card);
    });
    // Atlas hover is one CSS step and nothing else: no cursor spotlight, no
    // pointer-tracked tilt, no sweeping scan bar. Those three ran at once and
    // read as a broken slider rather than a hover. See .acard in the CSS.
    grid.addEventListener("click", (e) => {
      const card = e.target.closest(".acard");
      if (card) openAtlasLightbox(parseInt(card.dataset.idx, 10));
    });
  }

  function openAtlasLightbox(i, own) {
    const m = ATLAS[i]; if (!m) return;
    showOverlay("atlas", () => {
      $("#lbImg").src = atlasImg(m);
      $("#lbImg").alt = m.name;
      $("#lbTitle").textContent = m.name;
      $("#lbSum").textContent = m.desc;
      $("#lbData").innerHTML = [
        ["Catalog", m.cat], ["Type", m.type], ["Distance", m.dist], ["Constellation", m.con],
      ].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
      $("#lbCredit").textContent = "Images from the NASA and ESA mission archives";
    }, { i }, own || "push");
  }
  function initAtlasLightbox() { wireOverlay("atlas"); }

  /* -------------------------------------------------------------------
     Render - Events (speaker card + recording + photo gallery + lightbox)
     ------------------------------------------------------------------- */
  const GALLERY_LEAD = 9;  // 2×2 feature + 8 tiles = exactly 3 rows of 4
  function renderEvents() {
    const list = $("#eventsList");
    if (!list) return;
    if (!EVENTS.length) {
      list.innerHTML = `<p class="arc__empty">No events yet. Guest talks will show up here as we host them.</p>`;
      return;
    }
    EVENTS.forEach((ev, i) => {
      const art = el("article", "event reveal");
      art.style.setProperty("--i", Math.min(i, 5));
      art.id = `event-${ev.slug}`;
      const order = ev.photos;
      art.dataset.order = order.join(",");
      const tiles = order.map((n, k) => `
        <button type="button" class="ph${k >= GALLERY_LEAD ? " ph--more" : ""}" data-n="${n}" data-k="${k}" aria-label="Open photo ${k + 1} of ${ev.photos.length}" ${k >= GALLERY_LEAD ? "hidden" : ""}>
          <img src="${evPhoto(ev, n, "thumb")}" srcset="${evPhoto(ev, n, "thumb")} 800w, ${evPhoto(ev, n, "mid")} 1400w"
               sizes="${k === 0 ? "(max-width:640px) 100vw, (max-width:980px) 66vw, 640px" : "(max-width:640px) 50vw, (max-width:980px) 33vw, 320px"}"
               alt="" loading="lazy" decoding="async" width="800" height="533">
        </button>`).join("");
      const video = ev.youtube ? `
        <button type="button" class="evideo evideo--ready" data-yt="${ev.youtube}" aria-label="Play the recording of ${ev.name}'s talk">
          <img class="evideo__poster" src="${evPhoto(ev, ev.poster, "mid")}" srcset="${evPhoto(ev, ev.poster, "mid")} 1400w, ${evPhoto(ev, ev.poster, "full")} 2400w" sizes="(max-width:1320px) 100vw, 1270px" alt="" decoding="async">
          <span class="evideo__play" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg></span>
          <span class="evideo__tag" aria-hidden="true">▶ Watch the talk</span>
        </button>` : "";
      art.innerHTML = `
        <header class="event__head">
          <div class="event__lead">
            <h2 class="event__name">${ev.talk || ev.name}</h2>
            <p class="event__role">${ev.talk ? `${ev.name}, ${ev.role}` : ev.role}</p>
            <p class="event__when">${ev.kind} · <time datetime="${ev.iso}">${ev.date}</time> · <span class="nowrap">${ev.where}</span></p>
          </div>
        </header>
        ${video ? `<div class="event__media">${video}</div>` : ""}
        <p class="event__desc">${ev.desc}</p>
        <div class="event__gallery">
          <h3 class="event__gallery-title">From the room</h3>
          <div class="gallery" data-ev="${i}">${tiles}</div>
          ${ev.photos.length > GALLERY_LEAD ? `<button type="button" class="gallery__more" data-more="${i}"><span>See all ${ev.photos.length} photos</span><span aria-hidden="true">↓</span></button>` : ""}
          ${ev.credit ? `<p class="event__credit">${ev.credit}</p>` : ""}
        </div>`;
      list.appendChild(art);
    });

    list.addEventListener("click", (e) => {
      const more = e.target.closest(".gallery__more");
      if (more) {
        const art = more.closest(".event");
        const added = $$(".ph--more", art);
        added.forEach((b) => { b.hidden = false; b.classList.add("ph--in"); });
        // The button goes away, so keyboard focus moves on to the first photo it added.
        const had = document.activeElement === more;
        more.remove();
        if (had && added[0]) added[0].focus({ preventScroll: true });
        return;
      }
      const ph = e.target.closest(".ph");
      if (ph) { openPhotoLightbox(+ph.closest(".gallery").dataset.ev, +ph.dataset.k); return; }
      const vid = e.target.closest(".evideo--ready");
      if (vid) {
        const id = vid.dataset.yt;
        const frame = el("div", "evideo evideo--live");
        frame.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1" title="Talk recording" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
        vid.replaceWith(frame);
      }
    });
  }

  /* Photo lightbox: one image, ← → / swipe to move, Esc / scrim to close. */
  const PLB = { ev: null, order: [], k: 0, saveT: 0 };
  // Size the file to the screen. A phone shows the photo ~1100-1300 device px
  // wide, which the 1400px "mid" tier covers; the 2400px masters were a ~4s blank
  // viewer on a slow connection and a 15 MB decode each.
  function plbTier() {
    const need = Math.min(window.innerWidth, (window.innerHeight - 96) * 1.5) * (window.devicePixelRatio || 1);
    return need > 1400 ? "full" : "mid";
  }
  function plbShow(k) {
    const ev = PLB.ev; if (!ev) return;
    PLB.k = (k + PLB.order.length) % PLB.order.length;
    const n = PLB.order[PLB.k];
    const img = $("#plbImg");
    const tier = plbTier();
    img.classList.remove("is-in");
    img.onload = () => img.classList.add("is-in");
    // A photo that won't load falls back to its gallery thumbnail, then to its
    // description. It used to leave an empty viewer.
    img.onerror = () => {
      const small = evPhoto(ev, n, "thumb");
      if (img.getAttribute("src") !== small) img.src = small;
      else { img.onerror = null; img.classList.add("is-in"); }
    };
    img.src = evPhoto(ev, n, tier);
    img.alt = `${ev.name}, photo ${PLB.k + 1} of ${ev.photos.length}`;
    $("#plbTitle").textContent = `${ev.name} · ${ev.date}`;
    $("#plbCount").textContent = `${PLB.k + 1} / ${ev.photos.length}`;
    // Remember which photo this is, so a reload or Forward comes back to it. Waits
    // for paging to pause: browsers cap how often an entry may be rewritten.
    clearTimeout(PLB.saveT);
    PLB.saveT = setTimeout(() => {
      const st = histState();
      if (PLB.ev && overlayPushed && st.overlay === "photo") replaceEntry(Object.assign({}, st, { k: PLB.k }));
    }, 350);
    // Warm the neighbours so paging feels instant.
    [1, -1].forEach((d) => { const p = new Image(); p.src = evPhoto(ev, PLB.order[(PLB.k + d + PLB.order.length) % PLB.order.length], tier); });
  }
  function openPhotoLightbox(evIdx, k, own) {
    const ev = EVENTS[evIdx]; if (!ev || !(k >= 0 && k < ev.photos.length)) return;
    showOverlay("photo", () => {
      const art = $(`#event-${ev.slug}`);
      PLB.ev = ev;
      PLB.order = (art && art.dataset.order ? art.dataset.order.split(",").map(Number) : ev.photos);
      plbShow(k);
    }, { ev: evIdx, k }, own || "push");
  }
  function initPhotoLightbox() {
    const lb = $("#photoLightbox"); if (!lb) return;
    wireOverlay("photo", (e) => {
      if (e.key === "ArrowRight") plbShow(PLB.k + 1);
      else if (e.key === "ArrowLeft") plbShow(PLB.k - 1);
    });
    lb.addEventListener("click", (e) => {
      const nav = e.target.closest(".plb__nav");
      if (nav) { plbShow(PLB.k + (+nav.dataset.dir)); return; }
      // The stage and figure fill the screen and sit over the scrim, so a tap
      // beside the photo never reached it. Anything that isn't the photo, its
      // caption or an arrow now closes the viewer. ([data-close] is wireOverlay's.)
      if (!e.target.closest("[data-close], #plbImg, .plb__cap, .plb__nav")) requestClose("photo");
    });
    // Swipe: one finger, mostly sideways, page not zoomed. It used to read any
    // touch, so pinching to zoom (or a vertical drag) flipped to another photo.
    let tx = null, ty = 0;
    lb.addEventListener("touchstart", (e) => {
      const zoomed = window.visualViewport && window.visualViewport.scale > 1.01;
      if (e.touches.length !== 1 || zoomed) { tx = null; return; }
      tx = e.touches[0].clientX; ty = e.touches[0].clientY;
    }, { passive: true });
    lb.addEventListener("touchcancel", () => { tx = null; }, { passive: true });
    lb.addEventListener("touchend", (e) => {
      if (tx == null || e.touches.length) { tx = null; return; }
      const t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty; tx = null;
      if (Math.abs(dx) > 48 && Math.abs(dx) > 1.5 * Math.abs(dy)) plbShow(PLB.k + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  /* -------------------------------------------------------------------
     Ticker (nav)
     ------------------------------------------------------------------- */
  function renderTicker() {
    const node = $("#ticker");
    if (!node) return;
    const items = MEETINGS.map((m) => `<b>${m.short}</b>`).join(" · ");
    node.innerHTML = items + " · " + items;
  }

  /* -------------------------------------------------------------------
     Reveal
     ------------------------------------------------------------------- */
  let revealIO;
  // Current scroll speed in px/s, sampled passively. Above FLING we stop trying to
  // animate cards in — see the .reveal-now note in the CSS.
  const FLING = 1100;
  let scrollVel = 0;
  function trackScrollVelocity() {
    let lastY = window.scrollY, lastT = performance.now();
    onScroll((y) => {
      const t = performance.now(), dt = t - lastT;
      if (dt > 0) scrollVel = Math.abs(y - lastY) / dt * 1000;
      lastY = y; lastT = t;
    });
  }

  // Observed but not yet revealed. Needed for the scroll-end sweep below.
  const pendingReveal = new Set();

  // How far below the fold the reveal observer fires, as a fraction of the
  // viewport. settleOnArrival() reads the same constant, so "what the observer
  // would fire immediately" and "what arrives already settled" can never drift
  // apart — that gap is why /about still had .arc rolling up mid-transition.
  const REVEAL_LEAD = 0.25;

  function showReveal(node, instant) {
    if (instant) node.classList.add("reveal-now");
    node.classList.add("is-visible");
    pendingReveal.delete(node);
    if (revealIO) revealIO.unobserve(node);
  }

  /* An IntersectionObserver SAMPLES the layout; it does not track it continuously.
     Fling a long grid and a card can enter AND leave the viewport between two
     samples, so the observer never reports it — and it sits at opacity 0 forever.
     That is the blank-card glitch: not a slow fade, a card that never rendered at
     all. Measured on /notes, a full-page fling left 8 of 16 cards permanently
     invisible on desktop and 13 of 16 on a phone.

     So IO stays the fast path, and this runs once when scrolling STOPS: anything
     still pending that is level with or above the fold must be on screen by now,
     so show it immediately. It can't steal the animation from normal scrolling,
     because at reading speed IO has always already fired long before this. */
  function sweepPendingReveals() {
    if (!pendingReveal.size) return;
    const h = window.innerHeight;
    for (const n of [...pendingReveal]) {
      if (n.getBoundingClientRect().top < h) showReveal(n, true);
    }
  }

  function initReveal() {
    trackScrollVelocity();
    const observe = (nodes) => {
      if (REDUCED || !("IntersectionObserver" in window)) {
        nodes.forEach((n) => n.classList.add("is-visible"));
        return;
      }
      // The old box was INSET at the bottom (-4%) with a 6% threshold, so a card
      // had to be several percent into view before its 0.9s reveal even started —
      // guaranteeing you'd watch it finish. Trigger a quarter-viewport early
      // instead, so at normal reading speed the fade is done on arrival.
      try {
        if (!revealIO) revealIO = new IntersectionObserver((es) => {
          es.forEach((e) => {
            if (e.isIntersecting) showReveal(e.target, scrollVel > FLING);
          });
        }, { threshold: 0, rootMargin: `0px 0px ${REVEAL_LEAD * 100}% 0px` });
      } catch (err) { nodes.forEach((n) => n.classList.add("is-visible")); return; }
      nodes.forEach((n) => { pendingReveal.add(n); revealIO.observe(n); });
    };
    let sweepT;
    onScroll(() => {
      clearTimeout(sweepT);
      sweepT = setTimeout(sweepPendingReveals, 140);
    });

    observe($$(".reveal"));
    observe($$(".section-in"));
    window.__astroObserveReveals = () => { observe($$(".reveal:not(.is-visible)")); observe($$(".section-in:not(.is-visible)")); };
  }

  /* -------------------------------------------------------------------
     Scroll spy for nav (highlights section as user scrolls a chapter)
     ------------------------------------------------------------------- */
  function initScrollSpy() {
    // Not much use in a hash-router SPA where whole routes swap; kept for future in-page anchors.
  }

  /* -------------------------------------------------------------------
     Next meeting countdown

     Ticks down to the instant in the card's data-when. That attribute carries an
     explicit UTC offset, so everyone counts down to the same moment no matter what
     timezone their device is in.

     Three states, driven onto the card as data-nm-state so the CSS can restyle the
     pill and the numerals without any of that knowledge living here:
       counting -> the meeting is ahead
       now      -> we're inside the meeting window
       past     -> it's over; the interval stops, nothing is left running
     ------------------------------------------------------------------- */
  function initNextMeeting() {
    const card = $("#nextMeeting");
    if (!card) return;
    const target = Date.parse(card.dataset.when || "");
    if (!Number.isFinite(target)) return;      // bad/missing date: leave the static markup alone

    const statusEl = $("[data-nm-status]", card);
    const labelEl = $(".nextmeet__k", card);
    const units = ["days", "hours", "mins", "secs"].map((k) => $(`[data-nm-unit="${k}"]`, card));
    if (units.some((u) => !u)) return;
    const LUNCH_MS = 40 * 60 * 1000;           // hold the "happening now" state for the lunch period

    // Writing only on change keeps this to ~1 text mutation a second instead of 4,
    // and gives us the hook for the tick animation.
    function setUnit(el, value, pad) {
      const next = pad && value < 10 ? "0" + value : String(value);
      if (el.textContent === next) return;
      el.textContent = next;
      if (REDUCED) return;
      el.classList.remove("is-tick");
      void el.offsetWidth;                     // restart the animation on a re-tick
      el.classList.add("is-tick");
    }

    let timer = null;
    function paint() {
      const diff = target - Date.now();

      if (diff <= 0) {
        const over = diff <= -LUNCH_MS;
        card.dataset.nmState = over ? "past" : "now";
        if (statusEl) statusEl.textContent = over ? "Just wrapped" : "Happening now";
        // The status pill is gone from the markup, so say it in the card's own
        // label. A row of zeros under "Next meeting" read as a broken clock.
        if (labelEl) labelEl.textContent = over ? "Last meeting" : "Happening now";
        units.forEach((el, i) => setUnit(el, 0, i > 0));
        if (over && timer) { clearInterval(timer); timer = null; }
        return;
      }

      card.dataset.nmState = "counting";
      if (statusEl) statusEl.textContent = "T–minus";
      const s = Math.floor(diff / 1000);
      setUnit(units[0], Math.floor(s / 86400), false);
      setUnit(units[1], Math.floor(s / 3600) % 24, true);
      setUnit(units[2], Math.floor(s / 60) % 60, true);
      setUnit(units[3], s % 60, true);
    }

    paint();
    timer = setInterval(paint, 1000);
    // A backgrounded tab throttles the interval, so the clock can come back stale.
    // Repaint the moment it's visible again.
    document.addEventListener("visibilitychange", () => { if (!document.hidden && timer) paint(); });
  }

  /* -------------------------------------------------------------------
     Back to top
     ------------------------------------------------------------------- */
  function initBackTop() {
    const btn = $("#backTop");
    if (!btn) return;
    // Only touch the class when the state actually flips — an unconditional
    // classList.toggle() with the same value still dirties style on some engines.
    let shown = false;
    onScroll((y) => {
      const next = y > 480;
      if (next === shown) return;
      shown = next;
      btn.classList.toggle("on", next);
    });
    btn.addEventListener("click", () => {
      // The button fades out once you arrive; leave focus at the top of the page
      // instead of on a button that is gone.
      focusPage();
      window.scrollTo({ top: 0, behavior: REDUCED ? "auto" : "smooth" });
    });
  }

  /* -------------------------------------------------------------------
     Router
     ------------------------------------------------------------------- */
  let currentRoute = null;
  let touchInT = 0;
  // Desktop light-speed jump in progress: { to, opts, swapped, timers } or null.
  let jump = null;
  function cancelJump() {
    if (!jump) return;
    jump.timers.forEach(clearTimeout);
    jump = null;
    $$(".route").forEach((r) => r.classList.remove("warp-out", "warp-in", "prewarm"));
    const bloom = $("#warpBloom"); if (bloom) bloom.classList.remove("on");
    document.body.classList.remove("warping");
    if (window.__warp) window.__warp(0);
  }
  // Scroll without html's scroll-behavior:smooth. behavior:"instant" is the clean
  // way; older WebKit throws on that enum value, so fall back to switching the CSS
  // off around a plain call (reading it back forces the style to apply first).
  function instantScroll(modern, legacy) {
    const de = document.documentElement, sb = de.style.scrollBehavior;
    de.style.scrollBehavior = "auto";
    void getComputedStyle(de).scrollBehavior;
    try { modern(); } catch (e) { legacy(); }
    de.style.scrollBehavior = sb;
  }
  /* Arrive at the top and stay there. A scroll that was still gliding when the page
     changed (Space, PageDown, End, a focus scroll) kept going on the new page: it
     opened part-way down, or past its end in empty sky. Hold the top until that has
     died out, or until the person scrolls again. */
  let holdT = 0;
  const toTop = () => instantScroll(() => window.scrollTo({ top: 0, left: 0, behavior: "instant" }), () => window.scrollTo(0, 0));
  const holdTop = () => { if (window.scrollY > 0) toTop(); };
  function releaseTop() {
    if (!holdT) return;
    clearTimeout(holdT); holdT = 0;
    window.removeEventListener("scroll", holdTop);
  }
  // A full second, on scroll events rather than by watching for quiet frames: on a
  // busy device Chrome reports 0 all along, then lands the old glide ~800ms later.
  function arriveAtTop() {
    releaseTop();
    toTop();
    window.addEventListener("scroll", holdTop, { passive: true });
    holdT = setTimeout(releaseTop, 1000);
  }
  ["wheel", "touchstart", "pointerdown", "keydown"].forEach((t) => window.addEventListener(t, releaseTop, { passive: true, capture: true }));

  function normalizeRoute(hash) {
    let h = (hash || "").replace(/^#/, "").toLowerCase();
    if (h.startsWith("meeting-")) return "/meetings";
    // Forgive the way people type and share links: #/About, #/about/, #about,
    // #//about, #/about?fbclid=...
    h = h.split(/[?&#]/)[0].replace(/^\/*/, "/").replace(/\/+$/, "") || "/";
    return ROUTES.includes(h) ? h : "/";
  }
  // The meeting the address names, if any.
  function hashMeeting() {
    const raw = (location.hash || "").replace(/^#/, "");
    return /^meeting-/i.test(raw) ? meetingFromSlug(raw) || null : null;
  }
  // Keep the address bar honest: an unknown or sloppy hash that fell back to a
  // route is rewritten to that route's own hash (#/nope -> #/, #/About/ -> #/about).
  function canonicaliseHash(route) {
    const raw = (location.hash || "").replace(/^#/, "");
    const mm = hashMeeting();
    if (!raw || (mm && raw === raw.toLowerCase())) return;
    const want = mm ? raw.toLowerCase() : route;
    if (raw !== want) replaceEntry(history.state, "#" + want);
  }

  /* Touch: whatever is already on screen when a route arrives is shown at rest.

     A navigation used to start FOUR entrance systems at once, each with its own
     timing and travel: the route fade (600ms / 10px), the chapter title's
     per-character stagger (24ms per char, 750ms each), .reveal roll-ups (900ms /
     24px, staggered 60ms), and .section-in (900ms / 24px). Worse, which of them
     you saw depended entirely on the route — /about carries 11 such elements,
     /atlas carries 2, and home carries none at all. Same gesture, different
     result every time: that is why the transitions felt random.

     Now the route cross-fade is the whole transition and the content is simply
     there. Scroll-reveal is untouched — anything BELOW the fold still animates in
     as you scroll to it, which is a different interaction and still reads well. */
  function settleOnArrival(routeEl) {
    // Match the observer's trigger zone, not just the fold: anything it would fire
    // for on this frame must arrive settled, or it starts a 900ms roll-up during
    // the cross-fade. Content further down is left alone and still reveals on scroll.
    const limit = window.innerHeight * (1 + REVEAL_LEAD);
    $$(".reveal:not(.is-visible), .section-in:not(.is-visible)", routeEl).forEach((n) => {
      if (n.getBoundingClientRect().top < limit) showReveal(n, true);   // true = no transition
    });
  }

  function playChapter(routeEl) {
    const splits = $$(".split-chars", routeEl);
    splits.forEach((n) => {
      if (!n.dataset.split) { splitLine(n); n.dataset.split = "1"; }
      // On touch the characters are pinned at rest by CSS; just mark it in place
      // rather than replaying the stagger on every visit.
      if (COARSE) { n.classList.add("is-in"); return; }
      n.classList.remove("is-in");
      requestAnimationFrame(() => requestAnimationFrame(() => n.classList.add("is-in")));
      setTimeout(() => n.classList.add("is-in"), 500);
    });
    $$(".odom[data-count]", routeEl).forEach((n) => {
      const target = parseInt(n.dataset.count, 10);
      setTimeout(() => odometer(n, target), 200);
    });
    if (window.__astroObserveReveals) window.__astroObserveReveals();
    // After observing, immediately settle everything above the fold so the
    // observer's own callback can't start a second wave of motion.
    if (COARSE) settleOnArrival(routeEl);
  }

  function activateRoute(route, opts = {}) {
    const target = document.querySelector(`.route[data-route="${route}"]`);
    if (!target) return;
    const outgoing = $(".route.active");
    // Following a link inside the page (or Back) takes focus away with the page it
    // was on. Remember that, so it can be handed to the new one.
    const focusLost = !!(currentRoute && outgoing && outgoing.contains(document.activeElement));
    // This arrival ends whatever roll was still playing, and takes over its cleanup.
    clearTimeout(touchInT);
    if (!jump) document.body.classList.remove("warping");
    // Clear every prewarmed copy, not just this one: a finger can land on two
    // links before committing (drag off one, onto another), and a prewarmed
    // route left in the layout is dead weight the compositor keeps paying for.
    $$(".route.prewarm").forEach((r) => r.classList.remove("prewarm"));
    // Drive the per-route ambient colour zone + nebula texture (see CSS
    // body[data-route="…"] rules). Set on <body> so the fixed backdrop layers,
    // which live outside the route sections, can react to the active route.
    document.body.setAttribute("data-route", route);
    $$(".nav__links a, .footer__nav a").forEach((a) => {
      a.classList.toggle("active", a.getAttribute("data-route") === route);
    });
    $$(".route").forEach((r) => r.classList.remove("active", "enter", "warp-in", "warp-out", "warp-in-touch"));
    target.classList.add("active");
    target.classList.add("enter");
    // Jump, don't glide. html has scroll-behavior:smooth, so a plain scrollTo(0)
    // animated: the new page appeared at the OLD scroll position and raced up
    // through itself for ~600ms.
    arriveAtTop();
    currentRoute = route;
    if (focusLost) focusPage();
    // Re-entering home: neutralize the hero parallax so its background layers ease
    // out from centre instead of snapping to the live cursor offset mid-warp.
    if (route === "/" && window.__resetHeroParallax) window.__resetHeroParallax();
    playChapter(target);
  }
  // Focus the page itself, at its heading, without moving it.
  function focusPage() {
    const h = $(".route.active h1");
    if (!h) return;
    h.setAttribute("tabindex", "-1");
    try { h.focus({ preventScroll: true }); } catch (e) { h.focus(); }
  }

  /* One continuous hyperspace jump (~1.35s):
       0 – 550ms   accelerate: stars elongate into streaks WHILE the current page fades out
       ~540ms      swap the route at peak warp (hidden behind the streaks + bloom)
       540 – 1290  decelerate: streaks compress back to dots WHILE the new page fades in   */
  const WARP_TOTAL = 1350;
  const WARP_SWAP = 540;
  // Touch: the swap is instant and only the arrival is animated. This is the
  // duration of that roll, matching .route.warp-in-touch in CSS.
  const TOUCH_IN = 260;

  /* Prewarm a route the moment a finger lands on a link pointing at it.

     A tap is not instantaneous: there is typically 100ms+ between pointerdown and
     the click firing. That window is free real estate, and it is exactly what the
     browser needs to lay out and paint the incoming route.

     Without this, flipping a route from display:none to display:block does all of
     its layout, style and paint inside the single frame that swaps the page.
     Measured at 20x CPU throttle, that produced one enormous frame on EVERY
     navigation — 500ms into home (437ms of it layout), 101ms into /meetings,
     67ms into /about — while every frame before and after ran a clean 16ms. One
     hard hitch at the swap, every time, landing precisely where the transition
     begins. That is the stutter that read as a glitchy fade. */
  function prewarm(route) {
    if (!COARSE || REDUCED) return;
    const el = document.querySelector(`.route[data-route="${route}"]`);
    if (!el || el.classList.contains("active") || el.classList.contains("prewarm")) return;
    el.classList.add("prewarm");
    void el.offsetHeight;          // force the layout now, while the finger is down
  }

  // (The touch light-speed streak overlay lived here. Removed: tablets now use the
  // same instant swap + roll as phones, so nothing spawned it any more.)

  function prewarmHome() {
    const h = $(".route--home");
    if (h && !h.classList.contains("active")) h.classList.add("prewarm");
  }
  // Put a route on screen and in the address bar.
  function arrive(route, opts) {
    activateRoute(route, opts);
    location.hash = route;
    if (opts.then) opts.then();
  }

  function navigate(route, opts = {}) {
    if (waitForPop(() => navigate(route, opts))) return;
    releaseTop();
    // A click during a jump is never dropped. Before the swap it just changes where
    // the jump lands; after it, a new jump starts.
    if (jump && !jump.swapped && route !== currentRoute) { jump.to = route; jump.opts = opts; if (route === "/") prewarmHome(); return; }
    if (jump) cancelJump();
    // The logo, or the current page's own link, takes you to its top.
    if (route === currentRoute) { window.scrollTo({ top: 0, behavior: REDUCED ? "auto" : "smooth" }); return; }
    if (REDUCED) { arrive(route, opts); return; }

    // Pre-warm the incoming HOME route (the only heavy one) NOW, at the very start of
    // the jump, so the browser rasterises its big first paint during the warp build-up
    // — behind the streaks — instead of stalling the swap frame. See .route--home.prewarm
    // in CSS. activateRoute() clears the class when it actually swaps in. Desktop only:
    // touch navigation must add ZERO extra layers (the low-memory-iPhone crash guard),
    // and phones already render a heavily trimmed home, so they don't need it.
    if (route === "/" && !COARSE) prewarmHome();

    // Touch: instant swap, then the arrival rolls into place. No streak overlay on
    // any touch device any more — one code path, one behaviour.
    if (COARSE) {
      // Swap NOW. pointerdown already prewarmed this route, so the expensive
      // display:none -> block work is done and this frame is cheap. Tablets get
      // the same thing as phones — the light-speed streak overlay is gone, one
      // code path, one behaviour.
      arrive(route, opts);          // measured at rest, before the roll starts
      const target = $(".route.active");
      if (target) target.classList.add("warp-in-touch");
      document.body.classList.add("warping");   // pause hero anims during the roll
      touchInT = setTimeout(() => { if (target) target.classList.remove("warp-in-touch"); document.body.classList.remove("warping"); }, TOUCH_IN + 90);
      // Deliberately no lock on touch. The swap is synchronous,
      // so there is no window where a second navigation could interleave with a
      // first — and holding a lock for the length of the animation would swallow a
      // tap made during it. A tap must never be ignored because something is still
      // moving; the roll simply restarts on the new route.
      return;
    }

    // Desktop (fine pointer) keeps the full light-speed canvas warp.
    const j = jump = { to: route, opts, swapped: false, timers: [] };
    const at = (ms, fn) => j.timers.push(setTimeout(fn, ms));
    document.body.classList.add("warping");   // pause home hero anims during the jump
    const current = $(".route.active");
    const bloom = $("#warpBloom");
    // Kick off the canvas warp for the full duration and start the exit fade together.
    if (window.__warp) window.__warp(WARP_TOTAL);
    if (current) current.classList.add("warp-out");
    // Bloom flashes as the streaks reach peak length, masking the content swap.
    if (bloom) {
      at(WARP_SWAP - 140, () => bloom.classList.add("on"));
      at(WARP_SWAP + 380, () => bloom.classList.remove("on"));
    }
    // Swap at peak warp, then fade the incoming page in as the streaks decelerate.
    at(WARP_SWAP, () => {
      j.swapped = true;
      if (current) current.classList.remove("warp-out");
      arrive(j.to, j.opts);
      const target = $(".route.active");
      if (target) {
        target.classList.add("warp-in");
        at(820, () => target.classList.remove("warp-in"));
      }
    });
    at(WARP_TOTAL + 20, () => { if (jump === j) cancelJump(); });
  }

  function jumpTo(node) {
    releaseTop();
    instantScroll(() => node.scrollIntoView({ block: "start", behavior: "instant" }), () => node.scrollIntoView({ block: "start" }));
  }

  function initRouter() {
    // Start laying out the destination as soon as a finger lands on the link —
    // see prewarm(). By the time the click arrives the route is already built,
    // so the swap frame has almost nothing left to do.
    document.addEventListener("pointerdown", (e) => {
      const a = e.target.closest("a[data-route]");
      if (!a) return;
      const r = a.getAttribute("data-route");
      if (ROUTES.includes(r)) prewarm(r);
      // Dragging a link in Safari ends with neither pointerup nor pointercancel, so a
      // press that never ends expires by itself.
      dropStale(1500);
    }, { passive: true });
    // If the press didn't turn into a navigation (scrolled away, cancelled),
    // drop the prewarmed copy again so nothing inactive stays in the layout.
    let dropT = 0;
    const dropStale = (ms) => {
      clearTimeout(dropT);
      dropT = setTimeout(() => {
        if (jump) return;             // the jump owns the home prewarm and clears it
        $$(".route.prewarm").forEach((r) => {
          if (!r.classList.contains("active")) r.classList.remove("prewarm");
        });
      }, ms);
    };
    const pressEnded = () => dropStale(700);
    document.addEventListener("pointerup", pressEnded, { passive: true });
    document.addEventListener("pointercancel", pressEnded, { passive: true });
    document.addEventListener("dragstart", () => dropStale(0));   // a drag is not a tap

    document.addEventListener("click", (e) => {
      const a = e.target.closest("a[data-route]");
      if (!a) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || a.target === "_blank") return;
      const r = a.getAttribute("data-route");
      if (!ROUTES.includes(r)) return;
      e.preventDefault();
      // data-scroll="#id": land on a section of the new page, not its top (the FAQ's
      // "when our next meeting is here" link arrives at the countdown).
      const sel = a.dataset.scroll;
      navigate(r, { then: sel && r !== currentRoute ? () => { const t = $(sel); if (t) jumpTo(t); } : null });
    });

    // Back, forward, swipe, a typed or pasted address, a reload: all come through
    // here. Reads where we are and makes the page match; running it twice is harmless.
    let arriveT = 0;
    const syncToUrl = (boot) => {
      clearTimeout(arriveT);
      const st = histState(), isNew = !st.seen;
      const mm = hashMeeting();
      const own = st.overlay === "meeting" ? (mm ? "meeting" : null)
        : (st.overlay === "atlas" && ATLAS[st.i]) || (st.overlay === "photo" && EVENTS[st.ev] && EVENTS[st.ev].photos[st.k] != null) ? st.overlay : null;
      // A viewer opened from a page belongs over that page (a preview opened from the
      // About timeline has a meeting address, but About is under it).
      const base = own && ROUTES.includes(st.from) ? st.from : normalizeRoute(location.hash);
      const changed = base !== currentRoute;
      // History moved while a jump was still on its way out, or somewhere the jump
      // didn't go: the person changed their mind, and they win.
      if (jump && (!jump.swapped || changed)) cancelJump();
      closeNav();
      if (changed) activateRoute(base, { instant: !!boot });
      canonicaliseHash(base);

      const shown = openOverlayName();
      const want = own || (mm ? "meeting" : null);
      if (shown && shown !== want) hideOverlay(shown);
      if (shown && changed && document.activeElement === document.body) focusPage();
      if (want === "atlas") { if (shown !== "atlas") openAtlasLightbox(st.i, "keep"); }
      else if (want === "photo") { if (shown !== "photo") openPhotoLightbox(st.ev, st.k, "keep"); }
      else if (own === "meeting") openMeetingModal(mm.n, "keep");
      else if (mm) {
        broadcastSeason(mm.yr || "25");
        // A link to another meeting while a preview is up: just show that one.
        if (shown === "meeting") openMeetingModal(mm.n, "none");
        // A link followed while already on Meetings is a new entry on top of the
        // page: make it the preview's own, so closing steps back off it.
        else if (!changed && isNew && !boot) { replaceEntry({ seen: 1, overlay: "meeting", from: base, n: mm.n }); openMeetingModal(mm.n, "keep"); }
        else {
          // Arrived from elsewhere: let the page land first, then open over its card.
          const here = location.hash;
          arriveT = setTimeout(() => {
            if (location.hash !== here || currentRoute !== base || openOverlayName()) return;
            const card = document.getElementById(meetingSlug(mm));
            if (card) jumpTo(card);
            openMeetingModal(mm.n, "none");
          }, 400);
        }
      }
      if (isNew && !histState().seen) replaceEntry(Object.assign({}, st, { seen: 1 }));
    };
    window.addEventListener("popstate", () => { syncToUrl(); popDone(); });
    window.addEventListener("hashchange", () => syncToUrl());

    // "Skip to content" moves focus to the page's heading. Its old href="#/" was
    // a route in this hash router, so it took you to Home instead.
    const skip = $(".skip-link");
    if (skip) skip.addEventListener("click", (e) => {
      e.preventDefault();
      focusPage();
    });

    // Every route change starts at the top; the browser restoring an old offset
    // after a Back/Forward raced that and landed at random positions.
    try { if ("scrollRestoration" in history) history.scrollRestoration = "manual"; } catch (e) {}
    syncToUrl(true);
  }

  /* -------------------------------------------------------------------
     Nav basics
     ------------------------------------------------------------------- */
  let closeNav = () => {};
  function initNav() {
    const nav = $("#nav"), links = $("#navLinks"), toggle = $("#navToggle");
    // Same edge-triggered guard as back-to-top: the nav crosses this threshold
    // twice per page, not sixty times a second.
    let scrolled = window.scrollY > 16;
    nav.classList.toggle("scrolled", scrolled);
    onScroll((y) => {
      const next = y > 16;
      if (next === scrolled) return;
      scrolled = next;
      nav.classList.toggle("scrolled", next);
    });
    // Tap-outside-to-dismiss scrim. It MUST live inside <nav> (not <body>): .nav has
    // z-index:100, which forms a stacking context, so a body-level scrim would paint
    // above the whole nav — drawer included — and swallow every tap. As a child of
    // .nav it shares that context and sits correctly below the drawer (105) but above
    // the page.
    let scrim = $(".nav__scrim");
    if (!scrim) { scrim = document.createElement("div"); scrim.className = "nav__scrim"; nav.appendChild(scrim); }
    const setOpen = (open) => {
      const was = links.classList.contains("open");
      if (open && !was) {
        // The first-load header animation transforms .nav, which makes it the
        // containing block for the fixed drawer: opened in the first ~2s the menu
        // was a clipped 120px strip (or invisible). Opening it ends that intro.
        nav.style.animation = "none";
        links.scrollTop = 0;        // reopen at the top, not wherever it was left
        const wi = $("#warpIntro"); if (wi) wi.remove();   // intro streaks sat over the open menu
      }
      links.classList.toggle("open", open);
      scrim.classList.toggle("open", open);
      document.body.classList.toggle("nav-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      refreshPageLock();          // keeps Tab / VoiceOver inside the open menu
      if (open && !was) { const first = links.querySelector("a"); if (first) { try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); } } }
      // However it closed, focus can't stay on a link inside the hidden drawer.
      if (!open && was && (links.contains(document.activeElement) || document.activeElement === document.body)) toggle.focus({ preventScroll: true });
    };
    const close = () => setOpen(false);
    closeNav = () => { if (links.classList.contains("open")) close(); };
    toggle.addEventListener("click", () => setOpen(!links.classList.contains("open")));
    scrim.addEventListener("click", close);
    // The drawer only exists up to 860px. Opened, then rotated or widened past
    // that, it vanished but left the page inert and untappable.
    const drawerMQ = window.matchMedia("(max-width:53.75em)");
    const onDrawerMQ = () => { if (!drawerMQ.matches) closeNav(); };
    if (drawerMQ.addEventListener) drawerMQ.addEventListener("change", onDrawerMQ);
    else if (drawerMQ.addListener) drawerMQ.addListener(onDrawerMQ);
    links.querySelectorAll("a").forEach((a) => a.addEventListener("click", closeNav));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && links.classList.contains("open")) { close(); }
    });
  }

  /* -------------------------------------------------------------------
     Starfield (with scroll parallax)
     ------------------------------------------------------------------- */
  function initStars() {
    const canvas = $("#stars");
    if (!canvas) return;
    // Touch devices: drop the warp canvas entirely. A full-viewport, DPR-scaled
    // canvas is a heavy, always-on GPU/memory cost on phones (a crash factor); the
    // nebula texture + colour zones carry the backdrop, and touch gets its own CSS
    // light-speed streaks (warpJump). Desktop keeps the canvas for the warp streaks.
    if (COARSE) { canvas.remove(); return; }
    const ctx = canvas.getContext("2d");
    if (!ctx) { canvas.remove(); return; }
    let w, h, dpr, stars = [], raf = null, scrollY = window.scrollY, shoot = null, shootTimer = 260;
    let warp = 0;

    // One ramp at a time: a newer jump (or 0 = stop) retires the one before it, so two
    // ramps never fight over the streaks.
    let ramp = 0;
    window.__warp = function (duration) {
      const mine = ++ramp;
      if (!duration) { warp = 0; return; }
      const start = performance.now();
      const peakIn = 0.4, peakOut = 0.6;   // accelerate to 40%, hold, decelerate from 60%
      const smooth = (x) => x * x * (3 - 2 * x); // smoothstep for eased ramp/decay
      function step(now) {
        if (mine !== ramp) return;
        const t = Math.min((now - start) / duration, 1);
        if (t < peakIn) warp = smooth(t / peakIn);
        else if (t < peakOut) warp = 1;
        else warp = smooth(Math.max(0, (1 - t) / (1 - peakOut)));
        if (t < 1) requestAnimationFrame(step); else warp = 0;
      }
      requestAnimationFrame(step);
    };

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = w + "px"; canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const density = Math.min(w * h / 8500, w < 700 ? 100 : 260);
      stars = [];
      for (let i = 0; i < density; i++) stars.push({
        x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.1 + 0.2,
        a: Math.random() * 0.45 + 0.25, tw: Math.random() * 0.018 + 0.003, ph: Math.random() * 6.28,
        depth: Math.random() * 0.75 + 0.15, bright: Math.random() > 0.94,
      });
    }
    function star(s, alpha) {
      // Parallax: shift by scroll * depth
      const yy = (((s.y - scrollY * s.depth * 0.28) % h) + h) % h;
      ctx.globalAlpha = alpha; ctx.beginPath(); ctx.arc(s.x, yy, s.r, 0, 6.2832);
      ctx.fillStyle = s.bright ? "#DDEAFF" : "#F1F4FA"; ctx.fill();
      if (s.bright) { ctx.globalAlpha = alpha * 0.45; ctx.beginPath(); ctx.arc(s.x, yy, s.r * 3, 0, 6.2832); ctx.fillStyle = "rgba(200,220,255,.6)"; ctx.fill(); }
    }
    function drawWarp() {
      const cx = w / 2, cy = h / 2;
      const glowAlpha = 0.08 + warp * 0.22;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.55);
      g.addColorStop(0, `rgba(188,215,255,${glowAlpha})`);
      g.addColorStop(0.5, `rgba(188,215,255,${glowAlpha * 0.3})`);
      g.addColorStop(1, "rgba(188,215,255,0)");
      ctx.globalAlpha = 1;
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      ctx.lineCap = "round";
      for (const s of stars) {
        // Streaks radiate from screen centre — do NOT fold in scroll parallax here.
        // activateRoute() fires scrollTo(0) mid-jump; if yy tracked scrollY the whole
        // streak field would snap at the swap (and wrap into a seam near the top when
        // starting from a scrolled section) — the "glitched part at the top". Use the
        // raw seeded y so the warp looks identical regardless of scroll position.
        const yy = s.y;
        const dx = s.x - cx, dy = yy - cy;
        const dist = Math.hypot(dx, dy) || 1;
        const ux = dx / dist, uy = dy / dist;
        s.x += ux * (warp * warp) * 14;
        s.y += uy * (warp * warp) * 14;
        const len = warp * (40 + dist * 0.65);
        const alpha = 0.35 + warp * 0.55;
        ctx.strokeStyle = `rgba(220,235,255,${alpha})`;
        ctx.lineWidth = 0.9 + warp * 1.4;
        ctx.beginPath();
        ctx.moveTo(s.x, yy);
        ctx.lineTo(s.x + ux * len, yy + uy * len);
        ctx.stroke();
        if (s.x < -60 || s.x > w + 60 || s.y < -60 || s.y > h + 60) {
          const a = Math.random() * 6.28318;
          const r = 20 + Math.random() * 120;
          s.x = cx + Math.cos(a) * r;
          s.y = cy + Math.sin(a) * r;
        }
      }
    }
    function frame() {
      ctx.clearRect(0, 0, w, h);
      // The persistent starfield is gone (nebula texture + colour zones are the
      // backdrop now). This canvas is warp-only: idle frames draw nothing, and the
      // star array only seeds the light-speed streaks during a jump.
      if (warp > 0.02) drawWarp();
      ctx.globalAlpha = 1; raf = requestAnimationFrame(frame);
    }
    function statik() { ctx.clearRect(0, 0, w, h); }
    resize();
    let dt; window.addEventListener("resize", () => { clearTimeout(dt); dt = setTimeout(() => { resize(); if (REDUCED) statik(); }, 200); });
    onScroll((y) => { scrollY = y; });
    if (REDUCED) { statik(); return; }
    raf = requestAnimationFrame(frame);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) { if (raf) { cancelAnimationFrame(raf); raf = null; } }
      else if (!raf) raf = requestAnimationFrame(frame);
    });
  }

  /* -------------------------------------------------------------------
     Light-speed intro
     ------------------------------------------------------------------- */
  // Fill a box with a radial burst of "light-speed" streak lines. Shared by the
  // load intro and (on touch) the route-transition jump. Pure CSS/compositor and
  // fully transient — nothing like the always-on canvas warp that crashed mobile.
  function fillWarpLines(box, n) {
    for (let i = 0; i < n; i++) {
      const s = document.createElement("span");
      s.className = "warp-line";
      s.style.setProperty("--a", (i * (360 / n)).toFixed(1) + "deg");
      s.style.setProperty("--d", (Math.floor(i / 3) * 45) + "ms");
      box.appendChild(s);
    }
  }

  function initWarpIntro() {
    const box = $("#warpIntro");
    if (!box) return;
    // Reduced-motion gets no intro. Touch KEEPS the light-speed intro — it's a
    // transient burst of compositor-only lines (gone by ~2.4s), not an always-on
    // cost, so it was never the crash. The homepage layer density is (see CSS).
    if (REDUCED) { box.remove(); return; }
    fillWarpLines(box, COARSE ? 20 : 26);
    setTimeout(() => box.classList.add("done"), 1700);
    setTimeout(() => { if (box.parentNode) box.remove(); }, 2400);
  }

  /* -------------------------------------------------------------------
     Home equations — render the data-tex spans as real LaTeX via KaTeX,
     and give each a random float vector + scale so they drift in varied
     directions on one seamless loop (fade in → drift → fade out forever).
     KaTeX is deferred in <head>; if it isn't ready yet we retry on load.
     ------------------------------------------------------------------- */
  // Lazy-load KaTeX from the CDN exactly once, on demand. Returns a promise that
  // resolves when window.katex is ready (or on error — we just skip rendering).
  let katexPromise = null;
  function loadKatex() {
    if (window.katex) return Promise.resolve();
    if (katexPromise) return katexPromise;
    katexPromise = new Promise((resolve) => {
      const css = document.createElement("link");
      css.rel = "stylesheet";
      css.href = "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css";
      css.integrity = "sha384-nB0miv6/jRmo5UMMR1wu3Gz6NLsoTkbqJghGIsx//Rlm+ZU03BU6SQNC66uf4l5+";
      css.crossOrigin = "anonymous";
      document.head.appendChild(css);
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js";
      s.integrity = "sha384-7zkQWkzuo3B5mTepMUcHkMB5jZaolc2xDwL6VFqjFALcbeS9Ggm/Yr2r3Dy4lfFg";
      s.crossOrigin = "anonymous";
      s.onload = () => resolve();
      s.onerror = () => resolve();
      document.head.appendChild(s);
    });
    return katexPromise;
  }

  function initHeroEquations() {
    const container = $(".home__equations");
    const nodes = $$(".home__equations .eqn");
    if (!nodes.length) return;

    // The equations run on EVERY pointer type. They used to be dropped whenever
    // the device wasn't fine-pointer, to save the ~280KB KaTeX download — but the
    // drifting math is the hero's whole idea, and killing it left phones with a
    // bare wordmark that didn't look like the same site. KaTeX still loads lazily,
    // off the critical path (requestIdleCallback below), and the responsive CSS
    // thins the field on small screens, so a phone only ever typesets 7–9 of the 27.
    // Reduced-motion is the one case that still drops the layer entirely.
    if (REDUCED) { if (container) container.remove(); return; }

    // Randomize drift/scale up front (independent of KaTeX being ready) so the
    // float animation is varied even before the math renders.
    nodes.forEach((n) => {
      if (n.dataset.floated) return;
      n.dataset.floated = "1";
      // P4 — calmer field: smaller drift, and much lower peak opacity so the math
      // reads as faint texture behind the wordmark rather than competing with it.
      const dx = (Math.random() * 60 - 30).toFixed(0);
      const dy = (Math.random() * 60 - 30).toFixed(0);
      const sc = (0.6 + Math.random() * 0.4).toFixed(2);
      const op = (0.13 + Math.random() * 0.11).toFixed(2);
      n.style.setProperty("--dx", dx + "px");
      n.style.setProperty("--dy", dy + "px");
      n.style.setProperty("--sc", sc);
      n.style.setProperty("--op", op);
    });

    const render = () => {
      if (!window.katex) return;
      nodes.forEach((n) => {
        if (n.dataset.rendered) return;
        // Skip any equation the responsive CSS has hidden (display:none) — no need
        // to typeset math that's off-screen. getClientRects() is empty for those.
        if (!n.getClientRects().length) return;
        const tex = n.getAttribute("data-tex");
        if (!tex) return;
        try {
          window.katex.render(tex, n, { throwOnError: false, displayMode: false, output: "html" });
          n.dataset.rendered = "1";
        } catch (e) { /* leave the span empty on parse failure */ }
      });
    };
    // Kick off KaTeX during idle time so it never competes with first paint.
    const start = () => loadKatex().then(render);
    if ("requestIdleCallback" in window) requestIdleCallback(start, { timeout: 2000 });
    else start();

    // render() skips equations the responsive CSS has hidden, and the hidden set
    // changes when a phone or tablet is rotated. Without this, rotating to
    // landscape reveals spans that were never typeset — they'd drift as blanks.
    let rt;
    window.addEventListener("resize", () => {
      clearTimeout(rt);
      rt = setTimeout(render, 250);
    });
  }

  /* -------------------------------------------------------------------
     Ambient particles — sparse drifting specks on every route so inner
     pages share the hero's depth (not a flat black void).
     ------------------------------------------------------------------- */
  function initAmbientParticles() {
    // Touch already hides these via CSS (.ambient-particles{display:none}), so
    // building 12 nodes with 12 infinite animations attached — only to have the
    // stylesheet throw them away — was pure setup cost on the device that can
    // least afford it. Don't create them at all.
    if (REDUCED || COARSE) return;
    const c = el("div", "ambient-particles");
    c.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 6; i++) {   // P4: halve the drifting specks for a calmer field
      const p = document.createElement("span");
      p.style.cssText =
        `left:${(Math.random() * 100).toFixed(1)}%;` +
        `--s:${(0.55 + Math.random() * 0.9).toFixed(2)};` +
        `--d:${(Math.random() * 26).toFixed(1)}s;` +
        `--dur:${(22 + Math.random() * 14).toFixed(1)}s;` +
        `--drift:${(Math.random() * 40 - 20).toFixed(0)}px;`;
      c.appendChild(p);
    }
    document.body.appendChild(c);
  }

  /* -------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------- */
  function boot() {
    initScrollBus();
    // The warp bloom is the desktop canvas-warp's centre flash; navigate() only
    // reaches for #warpBloom on the fine-pointer path. On touch it's an unused
    // node that still costs a permanent full-time screen-blend group (the CSS
    // hides it too — this drops it from the DOM outright).
    if (COARSE) { const b = $("#warpBloom"); if (b) b.remove(); }

    // First-load cinematic sequence (CSS-driven). Class is removed after the
    // sequence so it never replays on SPA route re-entry.
    if (!REDUCED) {
      document.body.classList.add("intro");
      setTimeout(() => document.body.classList.remove("intro"), 2400);
    }
    // One part failing must not take the rest of the site with it: the router used to
    // be one exception away from never starting, which is a blank page.
    const steps = [
      initKeyRepeatGuard,
      renderArc, initArcYears, renderMeetings, renderNotes,
      // Season toggles must run AFTER the meeting/notes cards exist — otherwise the
      // initial '25–'26 filter applies to an empty grid and the '26–'27 meeting card
      // is never hidden, so it flashes at the end of the '25–'26 list on first entry.
      initSeasonToggles,
      renderTeam, initMailLinks, renderAtlas, initAtlasLightbox, renderEvents, initPhotoLightbox,
      renderTicker, initHeroEquations, initAmbientParticles,
      initNav, initStars, initReveal, initModal, initCopy, initSignup, initBackTop,
      initNextMeeting, initScrollSpy, initHeroInteractions, initRouter, initWarpIntro,
    ];
    steps.forEach((fn) => { try { fn(); } catch (err) { console.error(fn.name + " failed:", err); } });
    const y = $("#year"); if (y) y.textContent = new Date().getFullYear();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
