/*
 * Wonder Tales. Original layered story compositions.
 * The vendored Huashu Motion OM.clock owns each seekable film's clock.
 * All artwork placement, particles, camera motion and story state are functions
 * of film time. No animation state is accumulated between frames.
 */
(() => {
  'use strict';

  const DURATION = 32;
  const CHAPTER_LENGTH = 8;
  const $ = (id) => document.getElementById(id);
  const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
  const smooth = (value) => { const p = clamp(value); return p * p * (3 - 2 * p); };
  const mix = (a, b, p) => a + (b - a) * p;
  const range = (t, from, to) => smooth((t - from) / (to - from));
  const formatTime = (t) => `0:${String(Math.floor(t)).padStart(2, '0')}`;

  const stories = {
    superhero: {
      title: 'The Little Superhero',
      world: 'assets/superhero-world.webp',
      theme: 'superhero',
      chapters: ['A little spark', 'The golden star', 'A hero awakens', 'Ready to help'],
      captions: [
        'Sam finds a necklace with a little golden star.',
        'He touches the star. A warm light begins to glow.',
        'A red cape appears. Sam is ready to be a hero!',
        'Up he flies, ready to help a friend.'
      ],
      sounds: [{ at: 1.2, kind: 'chime' }, { at: 9.3, kind: 'shimmer' }, { at: 16.2, kind: 'reveal' }, { at: 25.2, kind: 'whoosh' }],
      camera: [
        { at: 0, duration: 7, focus: [790, 455], zoom: 1.09 },
        { at: 8, duration: 3.5, focus: [800, 430], zoom: 1.27 },
        { at: 16, duration: 2.4, focus: [800, 455], zoom: 1.08 },
        { at: 24, duration: 7, focus: [855, 410], zoom: 1.02 }
      ]
    },
    lion: {
      title: 'Leo Finds His Roar',
      world: 'assets/lion-world.webp',
      theme: 'lion',
      chapters: ['A small voice', 'One deep breath', 'Hello, big roar!', 'Brave little Leo'],
      captions: [
        'Leo walks through the jungle, looking for his roar.',
        'He stands tall and takes one deep breath.',
        'Roar! Leo’s big voice echoes through the trees.',
        'Leo smiles. Being brave starts with a little try.'
      ],
      sounds: [{ at: 2.3, kind: 'wood' }, { at: 10.8, kind: 'breath' }, { at: 17.6, kind: 'roar' }, { at: 26.5, kind: 'chime' }],
      camera: [
        { at: 0, duration: 7, focus: [760, 470], zoom: 1.07 },
        { at: 8, duration: 4, focus: [815, 455], zoom: 1.18 },
        { at: 16, duration: 1.5, focus: [820, 405], zoom: 1.3 },
        { at: 24, duration: 5, focus: [800, 450], zoom: 1.05 }
      ]
    },
    garden: {
      title: 'Bella’s Magical Garden',
      world: 'assets/garden-world.webp',
      theme: 'garden',
      chapters: ['A tiny beginning', 'A little kindness', 'Time to bloom', 'Room for friends'],
      captions: [
        'Bella finds a tiny seed in the sunny garden.',
        'She brings a little water and cares for the seed.',
        'Look! Bright flowers open, one by one.',
        'Bella and her friends dance around the flowers.'
      ],
      sounds: [{ at: 2, kind: 'chime' }, { at: 10.4, kind: 'water' }, { at: 17, kind: 'bloom' }, { at: 26, kind: 'shimmer' }],
      camera: [
        { at: 0, duration: 7, focus: [760, 450], zoom: 1.05 },
        { at: 8, duration: 3.4, focus: [840, 520], zoom: 1.14 },
        { at: 16, duration: 5.5, focus: [800, 515], zoom: 1.04 },
        { at: 24, duration: 6, focus: [800, 450], zoom: 1 }
      ]
    },
    ocean: {
      title: 'The Ocean Adventure',
      world: 'assets/ocean-world.webp',
      theme: 'ocean',
      chapters: ['Under the sea', 'A new friend', 'Follow me', 'Home together'],
      captions: [
        'Tilly glides through a sea full of light and color.',
        'A little fish is looking for its family.',
        '“Follow me,” says Tilly. They swim along together.',
        'There they are! The little fish is home again.'
      ],
      sounds: [{ at: 1.6, kind: 'water' }, { at: 9.5, kind: 'chime' }, { at: 17.2, kind: 'water' }, { at: 26.8, kind: 'reveal' }],
      camera: [
        { at: 0, duration: 7, focus: [740, 440], zoom: 1.05 },
        { at: 8, duration: 4, focus: [830, 435], zoom: 1.12 },
        { at: 16, duration: 6, focus: [840, 430], zoom: 1.06 },
        { at: 24, duration: 6, focus: [800, 440], zoom: 1 }
      ]
    }
  };
  const storyOrder = Object.keys(stories);
  const state = {
    id: null, timeline: null, scene: null, playing: false, loading: false,
    chapter: -1, time: 0, narration: false, sound: false, seekMuted: false,
    lastSoundTime: 0, openToken: 0, returnFocus: null, alternatePoses: false, actionPoses: false,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches
  };
  const loaded = new Map();
  const speech = 'speechSynthesis' in window ? window.speechSynthesis : null;
  let audioContext = null;
  const liveAudio = new Set();
  let resizeObserver = null;

  function loadImage(src) {
    if (!loaded.has(src)) {
      loaded.set(src, new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = async () => { try { await img.decode(); } catch (_) { /* onload already succeeded */ } resolve(img); };
        img.onerror = () => reject(new Error(`Could not load story artwork: ${src}`));
        img.src = src;
      }));
    }
    return loaded.get(src);
  }

  function make(tag, className, parent, html = '') {
    const element = document.createElement(tag);
    element.className = className;
    if (html) element.innerHTML = html;
    parent.append(element);
    return element;
  }

  function pose(element, x, y, scale = 1, rotation = 0, opacity = 1) {
    element.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) translate(-50%, -50%) rotate(${rotation.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
    element.style.opacity = clamp(opacity).toFixed(4);
  }

  function actor(parent, id, width = 700, alternate = true) {
    const outer = make('div', `engine-actor actor-${id}`, parent);
    outer.style.width = `${width}px`;
    outer.style.height = `${width}px`;
    outer.setAttribute('aria-hidden', 'true');
    const base = make('div', `engine-sprite engine-sprite-${id}`, outer);
    const alt = alternate && state.alternatePoses ? make('div', `engine-sprite engine-sprite-${id} engine-sprite-alt`, outer) : null;
    const action = alternate && state.actionPoses ? make('div', `engine-sprite engine-sprite-${id} engine-sprite-action`, outer) : null;
    return { outer, base, alt, action };
  }

  function variant(a, amount, actionAmount = 0) {
    const actionOpacity = state.actionPoses && a.action ? clamp(actionAmount) : 0;
    const opacity = (state.alternatePoses && a.alt ? clamp(amount) : 0) * (1 - actionOpacity);
    a.base.style.opacity = (1 - opacity - actionOpacity).toFixed(4);
    if (a.alt) a.alt.style.opacity = opacity.toFixed(4);
    if (a.action) a.action.style.opacity = actionOpacity.toFixed(4);
  }

  function flower(parent, color, light) {
    const outer = make('div', 'engine-flower', parent);
    outer.style.setProperty('--petal', color);
    outer.style.setProperty('--petal-light', light);
    make('div', 'engine-stem', outer);
    make('div', 'engine-leaf', outer);
    make('div', 'engine-leaf', outer);
    const head = make('div', 'engine-flower-head', outer);
    for (let i = 0; i < 8; i++) make('div', 'engine-petal', head).style.transform = `rotate(${i * 45}deg)`;
    make('div', 'engine-flower-heart', head);
    return outer;
  }

  function fish(parent, index, color = '#ffba66') {
    const el = make('div', 'engine-fish', parent, `<svg viewBox="0 0 150 90" aria-hidden="true"><defs><radialGradient id="fish-${index}" cx=".35" cy=".25"><stop stop-color="#fff6cf"/><stop offset=".43" stop-color="${color}"/><stop offset="1" stop-color="#d97954"/></radialGradient></defs><path d="M45 43 Q24 16 13 21 Q16 42 12 66 Q31 69 46 48" fill="${color}"/><ellipse cx="84" cy="45" rx="46" ry="29" fill="url(#fish-${index})"/><path d="M71 22 Q81 5 101 19" fill="${color}"/><path d="M69 53 Q61 73 80 65" fill="#df8e62"/><ellipse cx="111" cy="39" rx="8" ry="10" fill="#fff8eb"/><ellipse cx="114" cy="40" rx="4" ry="6" fill="#243249"/><circle cx="114" cy="37" r="1.6" fill="white"/><path d="M118 57 Q123 61 128 55" fill="none" stroke="#ac6750" stroke-width="2.5" stroke-linecap="round"/></svg>`);
    return el;
  }

  function createScene(id) {
    const host = $('scene-world');
    $('story-stage').dataset.duration = String(DURATION);
    $('story-stage').dataset.fps = '30';
    host.replaceChildren();
    const fit = make('div', 'engine-fit', host);
    const world = make('div', `engine-camera world-${id}`, fit);
    const bg = make('img', 'engine-background', world);
    bg.src = stories[id].world;
    bg.alt = '';
    bg.draggable = false;
    const atmosphere = make('div', id === 'ocean' ? 'engine-light-rays' : 'engine-atmosphere', world);
    const shadow = make('div', 'engine-shadow', world);
    const halo = make('div', 'engine-halo', world);
    const secondary = make('div', 'engine-secondary', world);
    const main = actor(world, id, id === 'garden' ? 565 : id === 'ocean' ? 690 : 750);
    const necklace = id === 'superhero' ? make('div', 'engine-necklace', main.outer) : null;
    const overlay = make('div', 'engine-effects', world);
    const rng = OM.random(41 + storyOrder.indexOf(id) * 197);
    const particles = Array.from({ length: state.reducedMotion ? 13 : 38 }, (_, i) => {
      const el = make('div', `engine-particle${id === 'ocean' ? ' ocean-particle' : ''}`, overlay);
      const size = id === 'ocean' ? 7 + rng() * 15 : 5 + rng() * 9;
      el.style.width = `${size}px`;
      el.style.height = `${size}px`;
      return { el, x: rng() * 1600, y: rng() * 900, speed: 12 + rng() * 22, phase: rng() * Math.PI * 2, orbit: 140 + rng() * 190, size };
    });
    make('div', 'engine-shade', world);
    const flash = make('div', 'engine-flash', world);
    const data = { fit, world, bg, main, atmosphere, shadow, halo, necklace, particles, flash, secondary, overlay };
    if (id === 'superhero') {
      data.rings = Array.from({ length: 3 }, () => make('div', 'engine-energy-ring', overlay));
      data.trail = make('div', 'engine-trail', secondary);
    }
    if (id === 'lion') {
      data.rings = Array.from({ length: 4 }, () => make('div', 'engine-roar-ring', overlay));
      data.birds = Array.from({ length: 6 }, () => make('div', 'engine-bird', secondary, '<svg viewBox="0 0 80 30" aria-hidden="true"><path d="M0 10 Q20 -4 40 15 Q58 -7 80 7 Q58 3 40 30 Q22 7 0 10"/></svg>'));
    }
    if (id === 'garden') {
      data.flowers = [flower(secondary, '#ef7ea6', '#ffdae7'), flower(secondary, '#e9a74d', '#fff4ac'), flower(secondary, '#a58bd9', '#e8d2ff'), flower(secondary, '#f39f80', '#ffe8c1'), flower(secondary, '#7f9ede', '#d9e9ff')];
      data.drops = Array.from({ length: 13 }, () => make('div', 'engine-drop', overlay));
      data.friends = [actor(secondary, 'garden', 270, false), actor(secondary, 'garden', 230, false)];
    }
    if (id === 'ocean') data.fish = [fish(secondary, 0), fish(secondary, 1, '#f4c67c'), fish(secondary, 2, '#e5a3c7'), fish(secondary, 3, '#9bd6d2')];
    resizeObserver?.disconnect();
    const resize = () => {
      const rect = host.getBoundingClientRect();
      const scale = Math.max(0.01, rect.width / 1600, rect.height / 900);
      fit.style.transform = `translate(-50%, -50%) scale(${scale})`;
    };
    if ('ResizeObserver' in window) { resizeObserver = new ResizeObserver(resize); resizeObserver.observe(host); }
    else window.addEventListener('resize', resize, { passive: true });
    resize();
    return data;
  }

  function ambient(t, scene, id) {
    for (const p of scene.particles) {
      if (id === 'superhero' && t > 8 && t < 23.5) {
        const power = range(t, 8, 12) * (1 - range(t, 20, 23.5));
        const a = p.phase + t * 1.4;
        const x = 800 + Math.cos(a) * p.orbit;
        const y = 520 + Math.sin(a) * p.orbit * .54 - (t % 2) * 28;
        pose(p.el, x, y, .6 + power, 0, power * (.45 + .45 * Math.sin(a) ** 2));
      } else {
        const x = (p.x + Math.sin(t * .2 + p.phase) * 22 + 1600) % 1600;
        const y = (p.y - t * (state.reducedMotion ? 0 : p.speed) + 1800) % 900;
        pose(p.el, x, y, 1, 0, id === 'ocean' ? .46 : .22 + .15 * Math.sin(t * .9 + p.phase) ** 2);
      }
    }
    scene.atmosphere.style.transform = `translateX(${Math.sin(t * .12) * (state.reducedMotion ? 0 : 18)}px)`;
    scene.flash.style.opacity = '0';
  }

  function drawHero(t, s) {
    const movement = state.reducedMotion ? 0 : 1;
    const charge = range(t, 8.2, 13);
    const reveal = range(t, 15.7, 16.9);
    const rise = range(t, 24.2, 31);
    const anticipation = Math.sin(range(t, 23.7, 25.1) * Math.PI) * 32 * movement;
    const x = 800 + rise * 275;
    const y = 477 + anticipation - rise * 195 + Math.sin(t * 2.1) * 3 * movement;
    pose(s.main.outer, x, y, 1 - rise * .28, rise * 14);
    variant(s.main, 1 - reveal, range(t, 24.6, 25.6));
    pose(s.shadow, 800, 775, 1 - rise * .7, 0, 1 - rise * .8);
    s.necklace.style.opacity = (charge * (1 - rise) * (.7 + .3 * Math.sin(t * 5) ** 2 * movement)).toFixed(4);
    s.necklace.style.transform = `translate(-50%, -50%) scale(${1 + charge * 2.8})`;
    pose(s.halo, 800, 465, .6 + charge * 1.6, 0, charge * (1 - range(t, 18, 22)));
    for (let i = 0; i < s.rings.length; i++) {
      const on = range(t, 10 + i * .35, 12 + i * .35) * (1 - range(t, 18 + i * .2, 20.5 + i * .2));
      const ring = s.rings[i];
      ring.style.transform = `translate(${800 - 195}px,${410 - 195 + i * 85}px) rotate(${t * 75 * movement + i * 58}deg) scale(${.9 + i * .23},${.25 + i * .06})`;
      ring.style.opacity = (on * (state.reducedMotion ? .3 : .8)).toFixed(4);
    }
    s.flash.style.opacity = (Math.exp(-(((t - 16.3) / .55) ** 2)) * .67 * movement).toFixed(4);
    s.trail.style.transform = `translate(${x - 35}px,${y + 155}px) rotate(${-19 - rise * 12}deg) scale(${.65 + rise * .2},${.6 + rise * .8})`;
    s.trail.style.opacity = (range(t, 25, 26) * (1 - range(t, 31, 32)) * .78).toFixed(4);
  }

  function drawLion(t, s) {
    const movement = state.reducedMotion ? 0 : 1;
    const walk = 1 - range(t, 6, 8);
    const breath = Math.sin(range(t, 10, 15.2) * Math.PI) * .045;
    const roar = range(t, 16.4, 17.5) * (1 - range(t, 21.6, 23.5));
    const hop = Math.max(0, Math.sin((t - 26.2) * 2.1)) * (t > 26.2 && t < 27.7 ? 38 : 0) * movement;
    const x = 620 + range(t, 0, 8) * 190;
    const y = 475 - Math.abs(Math.sin(t * 3)) * 10 * walk * movement - hop;
    pose(s.main.outer, x, y, 1 + breath, Math.sin(t * 3) * 1.4 * walk * movement);
    variant(s.main, roar, range(t, 26.1, 26.45) * (1 - range(t, 27.05, 27.65)));
    s.main.outer.style.transform += ` scaleY(${1 + roar * Math.sin(t * 8) * .008 * movement})`;
    pose(s.shadow, x, 761, 1 - hop * .003, 0, .95);
    pose(s.halo, x, 450, 1.4, 0, range(t, 24, 27) * .2);
    for (let i = 0; i < s.rings.length; i++) {
      const progress = ((t - 17.4 - i * .3) % 1.65 + 1.65) % 1.65 / 1.65;
      const on = range(t, 17.5 + i * .18, 18 + i * .18) * (1 - range(t, 21.3, 22.8));
      pose(s.rings[i], 815 + progress * 120, 388 - progress * 15, .45 + progress * 3.2, 0, on * (1 - progress) * (state.reducedMotion ? .18 : .6));
    }
    for (let i = 0; i < s.birds.length; i++) {
      const flight = range(t, 17.5 + i * .14, 23 + i * .14);
      pose(s.birds[i], 1000 + i * 65 + flight * (350 + i * 50), 225 + i % 2 * 35 - flight * 270, .7 + i * .04, -6 + Math.sin(t * 9 + i) * 6, range(t, 17.5, 18) * (1 - range(t, 22, 23.5)));
    }
  }

  function drawGarden(t, s) {
    const movement = state.reducedMotion ? .15 : 1;
    let x, y, rotation;
    if (t < 8) {
      const p = range(t, 0, 8);
      x = mix(350, 720, p); y = 350 - Math.sin(p * Math.PI) * 95; rotation = mix(8, -5, p);
    } else if (t < 16) {
      const p = range(t, 8, 11);
      x = mix(720, 820, p); y = mix(350, 390, p) + Math.sin(t * 3) * 8 * movement; rotation = -13;
    } else if (t < 24) {
      const p = range(t, 16, 24);
      x = mix(820, 1050, p); y = mix(390, 290, p) + Math.sin(t * 2.2) * 12 * movement; rotation = mix(-10, 8, p);
    } else {
      const p = t - 24;
      x = 900 + Math.cos(p * .7) * 150 * movement; y = 310 + Math.sin(p * .9) * 65 * movement; rotation = Math.cos(p * .7) * 8 * movement;
    }
    pose(s.main.outer, x, y, 1, rotation);
    variant(s.main, range(t, 8, 9.2) * (1 - range(t, 15.2, 16.5)), range(t, 24, 25));
    pose(s.shadow, x, 760, .6, 0, .24);
    pose(s.halo, 800, 620, 1.4, 0, range(t, 16, 20) * .28);
    for (let i = 0; i < s.flowers.length; i++) {
      const grow = clamp(OM.springValue(.025, [{ at: 15.5 + i * .8, to: .85 + (i % 2) * .18 }], t, { bounce: state.reducedMotion ? 0 : .06, settle: 2.7 }), .025, 1.1);
      const el = s.flowers[i];
      el.style.left = `${470 + i * 155}px`; el.style.top = `${548 + i % 2 * 18}px`;
      el.style.transform = `scale(${grow.toFixed(4)}) rotate(${Math.sin(t * 1.4 + i) * 3 * movement}deg)`;
      el.style.opacity = range(t, 12, 16).toFixed(4);
    }
    for (let i = 0; i < s.drops.length; i++) {
      const progress = ((t * 1.4 + i / s.drops.length) % 1);
      const on = range(t, 9, 10) * (1 - range(t, 14.8, 16));
      const spread = (i % 3 - 1) * (3 + progress * 13);
      pose(s.drops[i], x + 190 + spread + progress * 12, y + 55 + progress * 290, .6 + (i % 3) * .15, 18, on * (1 - progress) * .9);
    }
    s.friends.forEach((a, i) => {
      const join = range(t, 23.8 + i * .5, 26.4 + i * .5);
      const px = (i ? 1300 : 200) + (i ? -250 : 280) * join + Math.sin(t * .9 + i * 2) * 70;
      const py = 300 + Math.cos(t * 1.3 + i * 2) * 75;
      pose(a.outer, px, py, 1, Math.sin(t * .9 + i * 2) * 9, join);
    });
  }

  function drawOcean(t, s) {
    const movement = state.reducedMotion ? .15 : 1;
    const early = range(t, 0, 8);
    const guide = range(t, 16, 24);
    const home = range(t, 24, 31);
    const x = 570 + early * 130 + guide * 180 - home * 120;
    const y = 440 + Math.sin(t * 1.1) * 22 * movement - guide * 45;
    pose(s.main.outer, x, y, 1 - home * .11, Math.sin(t * .8) * 3 * movement);
    // The alternative atlas includes a fish, so use only the clean action pose
    // for fin strokes and keep ocean companions independent.
    const finPhase = t % 3.2;
    const finStroke = state.reducedMotion ? 0 : range(finPhase, .65, .9) * (1 - range(finPhase, 1.75, 2));
    variant(s.main, 0, finStroke);
    s.shadow.style.opacity = '0';
    pose(s.halo, 1080, 360, 1.8, 0, home * .18);
    const fishOn = range(t, 7.5, 9);
    const leadX = mix(1120, x - 235, guide);
    const leadY = mix(500, y + 72, guide);
    pose(s.fish[0], leadX, leadY + Math.sin(t * 3) * 11, .9, Math.sin(t * 3) * 5, fishOn);
    s.fish.slice(1).forEach((fishEl, index) => {
      const joined = range(t, 23.5 + index * .4, 27 + index * .4);
      const fx = mix(1460 + index * 100, x - 340 - index * 120, joined);
      const fy = 345 + index * 105 + Math.sin(t * 2 + index) * 14;
      pose(fishEl, fx, fy, .85 + index * .08, Math.sin(t * 2.3 + index) * 4, joined);
    });
  }

  function setButtonLabel(id, text) {
    const button = $(id);
    if (!button) return;
    const label = button.querySelector('[data-label], .control-label, span');
    if (label) label.textContent = text;
    else button.textContent = text;
    button.setAttribute('aria-label', text);
  }

  function updateControls() {
    setButtonLabel('play-pause', state.playing ? 'Pause' : state.time >= DURATION ? 'Play again' : 'Play');
    $('play-pause')?.setAttribute('aria-pressed', String(state.playing));
    $('play-pause')?.querySelector('use')?.setAttribute('href', state.playing ? '#icon-pause' : '#icon-play');
    $('narration-toggle')?.setAttribute('aria-pressed', String(state.narration));
    $('sound-toggle')?.setAttribute('aria-pressed', String(state.sound));
    setButtonLabel('narration-toggle', state.narration ? 'Voice on' : 'Read aloud');
    setButtonLabel('sound-toggle', state.sound ? 'Sound on' : 'Sound off');
    $('previous-scene').disabled = state.chapter <= 0 || state.loading;
    $('next-scene').disabled = state.chapter >= 3 || state.loading;
    $('timeline').disabled = state.loading;
    $('play-pause').disabled = state.loading;
  }

  function speakCurrent() {
    if (!speech || !state.narration || !state.playing || state.loading || !state.id) return;
    speech.cancel();
    const utterance = new SpeechSynthesisUtterance(stories[state.id].captions[Math.max(0, state.chapter)]);
    const voices = speech.getVoices();
    utterance.voice = voices.find((voice) => voice.lang === 'en-US' && /samantha|aria|jenny|google|ava/i.test(voice.name))
      || voices.find((voice) => voice.lang === 'en-US') || voices.find((voice) => /^en/i.test(voice.lang)) || null;
    utterance.lang = 'en-US';
    utterance.rate = .88;
    utterance.pitch = 1.04;
    utterance.volume = .9;
    utterance.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'voice-unavailable' || event.error === 'synthesis-unavailable') {
        state.narration = false;
        updateControls();
        $('narration-toggle').title = 'Your browser could not start speech. The story captions remain available.';
      }
    };
    speech.speak(utterance);
  }

  function stopAudio() {
    for (const node of liveAudio) { try { node.stop(); } catch (_) {} }
    liveAudio.clear();
  }

  async function ensureAudio() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return false;
    try {
      if (!audioContext) audioContext = new AudioContextClass();
      if (audioContext.state === 'suspended') await audioContext.resume();
      return audioContext.state === 'running';
    } catch (_) { return false; }
  }

  function soundEffect(kind, options = {}) {
    if (!state.sound || !audioContext || audioContext.state !== 'running') return;
    const start = audioContext.currentTime;
    const tone = (frequency, delay, duration, volume = .035, type = 'sine', endFrequency = frequency) => {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, start + delay);
      oscillator.frequency.exponentialRampToValueAtTime(endFrequency, start + delay + duration);
      gain.gain.setValueAtTime(0, start + delay);
      gain.gain.linearRampToValueAtTime(volume, start + delay + .035);
      gain.gain.exponentialRampToValueAtTime(.0001, start + delay + duration);
      oscillator.connect(gain).connect(audioContext.destination);
      oscillator.start(start + delay);
      oscillator.stop(start + delay + duration + .025);
      liveAudio.add(oscillator);
      oscillator.onended = () => { liveAudio.delete(oscillator); oscillator.disconnect(); gain.disconnect(); };
    };
    const air = (duration, volume, cutoff, band = 'lowpass') => {
      const buffer = audioContext.createBuffer(1, Math.ceil(audioContext.sampleRate * duration), audioContext.sampleRate);
      const data = buffer.getChannelData(0);
      const random = OM.random(73);
      let previous = 0;
      for (let i = 0; i < data.length; i++) { previous = (previous + (random() * 2 - 1) * .06) / 1.02; data[i] = previous * 3.5; }
      const source = audioContext.createBufferSource();
      const filter = audioContext.createBiquadFilter();
      const gain = audioContext.createGain();
      source.buffer = buffer;
      filter.type = band;
      filter.frequency.value = cutoff;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(volume, start + duration * .23);
      gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
      source.connect(filter).connect(gain).connect(audioContext.destination);
      source.start(start); source.stop(start + duration);
      liveAudio.add(source);
      source.onended = () => { liveAudio.delete(source); source.disconnect(); filter.disconnect(); gain.disconnect(); };
    };
    if (kind === 'music-note') {
      tone(options.frequency || 523.25, 0, 1.25, state.narration ? .004 : .009, 'sine');
      if (options.bass) {
        tone(options.bass, 0, 1.85, state.narration ? .003 : .006, 'triangle');
        tone(options.bass * 1.5, .02, 1.6, state.narration ? .002 : .004, 'sine');
      }
    } else if (kind === 'roar') {
      air(1.75, .27, 650);
      tone(104, .08, 1.4, .025, 'triangle', 80);
      tone(156, .15, 1.1, .015, 'triangle', 135);
    } else if (kind === 'whoosh') air(1.1, .14, 1600, 'bandpass');
    else if (kind === 'breath') air(1.15, .09, 2100, 'bandpass');
    else if (kind === 'water') [0, .16, .34, .58].forEach((delay, index) => tone(750 + index * 140, delay, .18, .035, 'sine', 340));
    else if (kind === 'wood') tone(270, 0, .23, .045, 'triangle', 130);
    else {
      const notes = kind === 'reveal' ? [261.63, 329.63, 392, 523.25] : kind === 'bloom' ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [659.25, 783.99, 1046.5];
      notes.forEach((frequency, index) => tone(frequency, index * .13, kind === 'shimmer' ? 1.15 : .8, kind === 'reveal' ? .03 : .025));
    }
  }

  function draw(t) {
    if (!state.scene || !state.id) return;
    state.time = clamp(t, 0, DURATION);
    const chapter = Math.min(3, Math.floor(state.time / CHAPTER_LENGTH));
    ambient(state.time, state.scene, state.id);
    ({ superhero: drawHero, lion: drawLion, garden: drawGarden, ocean: drawOcean })[state.id](state.time, state.scene);
    $('timeline').value = state.time;
    $('timeline').style.setProperty('--progress', `${state.time / DURATION * 100}%`);
    $('time-display').textContent = `${formatTime(state.time)} / 0:32`;
    if (chapter !== state.chapter) {
      state.chapter = chapter;
      $('chapter-title').textContent = stories[state.id].chapters[chapter];
      $('chapter-count').textContent = `${chapter + 1} / 4`;
      $('story-caption').textContent = stories[state.id].captions[chapter];
      document.querySelectorAll('#scene-dots button').forEach((button, index) => {
        button.classList.toggle('is-active', index === chapter);
        if (index === chapter) button.setAttribute('aria-current', 'step'); else button.removeAttribute('aria-current');
      });
      updateControls();
      if (!state.seekMuted) speakCurrent();
    }
    if (state.playing && !state.seekMuted && state.time > state.lastSoundTime && state.time - state.lastSoundTime < .7) {
      for (const cue of stories[state.id].sounds) if (cue.at > state.lastSoundTime && cue.at <= state.time) soundEffect(cue.kind);
      // A quiet original motif follows the same story clock as the pictures.
      // Seeking skips missed notes, and pause/close stops every live source.
      const oldBeat = Math.floor(state.lastSoundTime / .5);
      const beat = Math.floor(state.time / .5);
      if (beat > oldBeat && state.time < 31.5) {
        const motifs = {
          superhero: [523.25, 659.25, 783.99, 659.25, 587.33, 659.25, 523.25, 392],
          lion: [392, 493.88, 587.33, 493.88, 440, 493.88, 392, 329.63],
          garden: [659.25, 783.99, 1046.5, 783.99, 880, 783.99, 659.25, 523.25],
          ocean: [440, 523.25, 659.25, 523.25, 587.33, 523.25, 440, 329.63]
        };
        const notes = motifs[state.id];
        soundEffect('music-note', { frequency: notes[beat % notes.length], bass: beat % 8 === 0 ? notes[0] / 4 : 0 });
      }
    }
    state.lastSoundTime = state.time;
  }

  function createTimeline() {
    state.timeline?.kill();
    const timeline = gsap.timeline({ paused: true, onComplete: onComplete });
    state.timeline = timeline;
    const camera = OM.camera(state.scene.world, { width: 1600, height: 900 });
    camera.set({ focus: [800, 450], zoom: 1.02 });
    if (!state.reducedMotion) for (const move of stories[state.id].camera) camera.to(timeline, move.at, { ...move, ease: 'sine.inOut' });
    for (let i = 0; i < 4; i++) timeline.addLabel(`scene:${stories[state.id].chapters[i]}`, i * CHAPTER_LENGTH);
    OM.clock(timeline, draw, DURATION);
    window.__timelines = window.__timelines || {};
    window.__timelines.film = timeline;
    OM.region('story-character', () => [460, 130, 700, 650], stories[state.id].title);
    timeline.seek(0, true);
  }

  function setPlaying(value) {
    if (!state.timeline || state.loading) return;
    if (value) {
      if (state.time >= DURATION) seekTo(0, false);
      $('story-end').hidden = true;
      state.playing = true;
      state.lastSoundTime = state.time;
      state.timeline.play();
      speakCurrent();
    } else {
      state.playing = false;
      state.timeline.pause();
      speech?.cancel();
      stopAudio();
    }
    updateControls();
  }

  function seekTo(time, narrate = true) {
    if (!state.timeline || state.loading) return;
    const t = clamp(Number(time) || 0, 0, DURATION);
    speech?.cancel();
    stopAudio();
    state.seekMuted = true;
    state.timeline.seek(t, true);
    state.seekMuted = false;
    state.lastSoundTime = t;
    $('story-end').hidden = t < DURATION;
    if (t >= DURATION) { state.playing = false; state.timeline.pause(); }
    if (narrate) speakCurrent();
    updateControls();
  }

  function onComplete() {
    state.playing = false;
    state.timeline?.pause();
    stopAudio();
    $('story-end').hidden = false;
    updateControls();
  }

  async function openStory(id, opener) {
    if (!stories[id]) return;
    const token = ++state.openToken;
    state.returnFocus = opener || document.activeElement;
    state.timeline?.kill();
    speech?.cancel(); stopAudio();
    state.playing = false;
    state.loading = true;
    state.id = id;
    state.chapter = -1;
    state.time = 0;
    state.lastSoundTime = 0;
    $('player-title').textContent = stories[id].title;
    $('theatre').dataset.theme = stories[id].theme;
    $('story-end').hidden = true;
    $('loading-status').hidden = false;
    $('player-error').hidden = true;
    $('story-caption').textContent = 'Getting your story ready…';
    $('scene-world').replaceChildren();
    document.body.classList.add('theatre-open');
    if (!$('theatre').open) $('theatre').showModal();
    const dots = $('scene-dots');
    dots.replaceChildren();
    stories[id].chapters.forEach((label, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'scene-dot';
      button.textContent = String(index + 1);
      button.title = label;
      button.setAttribute('aria-label', `Scene ${index + 1}: ${label}`);
      button.addEventListener('click', () => seekTo(index * CHAPTER_LENGTH));
      dots.append(button);
    });
    updateControls();
    try {
      const alternate = loadImage('assets/character-poses.webp').then(() => true).catch(() => false);
      const actions = loadImage('assets/character-actions.webp').then(() => true).catch(() => false);
      await Promise.all([loadImage(stories[id].world), loadImage('assets/characters.webp')]);
      const [altAvailable, actionsAvailable] = await Promise.all([alternate, actions]);
      if (token !== state.openToken || !$('theatre').open) return;
      state.alternatePoses = altAvailable;
      state.actionPoses = actionsAvailable;
      state.scene = createScene(id);
      createTimeline();
      state.loading = false;
      $('loading-status').hidden = true;
      setPlaying(true);
      $('close-theatre').focus({ preventScroll: true });
    } catch (error) {
      if (token !== state.openToken) return;
      state.loading = false;
      $('loading-status').hidden = true;
      $('player-error').hidden = false;
      $('player-error').textContent = 'The story artwork did not finish loading. Close the player and open the story again.';
      $('story-caption').textContent = '';
      updateControls();
      console.error(error);
    }
  }

  function closeStory() {
    ++state.openToken;
    state.playing = false;
    state.loading = false;
    state.timeline?.pause();
    speech?.cancel(); stopAudio();
    resizeObserver?.disconnect();
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    if ($('theatre').open) $('theatre').close();
    document.body.classList.remove('theatre-open');
    state.returnFocus?.focus?.({ preventScroll: true });
    updateControls();
  }

  function nextStory() {
    const next = storyOrder[(storyOrder.indexOf(state.id) + 1) % storyOrder.length];
    const originalOpener = state.returnFocus;
    openStory(next, originalOpener);
  }

  function boot() {
    const required = ['theatre', 'scene-world', 'play-pause', 'restart', 'close-theatre', 'previous-scene', 'next-scene', 'narration-toggle', 'sound-toggle', 'fullscreen-toggle', 'timeline', 'time-display', 'scene-dots', 'story-end', 'loading-status', 'player-error'];
    if (required.some((id) => !$(id))) { console.error('Story player markup is incomplete.'); return; }
    if (!window.gsap || !window.OM) {
      document.querySelectorAll('[data-story]').forEach((button) => button.addEventListener('click', () => {
        $('player-error').textContent = 'The animation player did not load. Refresh this page to try again.';
        $('player-error').hidden = false;
        $('loading-status').hidden = true;
        if (!$('theatre').open) $('theatre').showModal();
      }));
      $('close-theatre').addEventListener('click', () => $('theatre').close());
      return;
    }
    document.querySelectorAll('[data-story]').forEach((button) => button.addEventListener('click', () => openStory(button.dataset.story, button)));
    $('play-pause').addEventListener('click', () => setPlaying(!state.playing));
    $('restart').addEventListener('click', () => { seekTo(0, false); setPlaying(true); });
    $('previous-scene').addEventListener('click', () => seekTo(Math.max(0, state.chapter - 1) * CHAPTER_LENGTH));
    $('next-scene').addEventListener('click', () => seekTo(Math.min(3, state.chapter + 1) * CHAPTER_LENGTH));
    $('timeline').addEventListener('input', (event) => seekTo(event.target.value, false));
    $('timeline').addEventListener('change', speakCurrent);
    $('narration-toggle').addEventListener('click', () => { state.narration = !state.narration; speech?.cancel(); updateControls(); speakCurrent(); });
    if (!speech) { $('narration-toggle').disabled = true; $('narration-toggle').title = 'Speech is unavailable in this browser. Read the captions with your child.'; }
    $('sound-toggle').addEventListener('click', async () => {
      if (state.sound) { state.sound = false; stopAudio(); }
      else { state.sound = await ensureAudio(); if (state.sound) soundEffect('chime'); else $('sound-toggle').title = 'Sound is unavailable in this browser.'; }
      updateControls();
    });
    $('fullscreen-toggle').addEventListener('click', async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else if ($('theatre').requestFullscreen) await $('theatre').requestFullscreen();
        else $('theatre').classList.toggle('expanded-view');
      } catch (_) { $('theatre').classList.toggle('expanded-view'); }
      $('fullscreen-toggle').setAttribute('aria-pressed', String(Boolean(document.fullscreenElement) || $('theatre').classList.contains('expanded-view')));
    });
    document.addEventListener('fullscreenchange', () => $('fullscreen-toggle').setAttribute('aria-pressed', String(Boolean(document.fullscreenElement))));
    $('close-theatre').addEventListener('click', closeStory);
    $('theatre').addEventListener('cancel', (event) => { event.preventDefault(); closeStory(); });
    $('theatre').addEventListener('click', (event) => { if (event.target === $('theatre')) closeStory(); });
    $('end-replay')?.addEventListener('click', () => { seekTo(0, false); setPlaying(true); });
    $('next-story')?.addEventListener('click', nextStory);
    $('end-library')?.addEventListener('click', closeStory);
    document.addEventListener('keydown', (event) => {
      if (!$('theatre').open || state.loading) return;
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLSelectElement) return;
      if (event.code === 'Space' && !event.target.closest('button, a')) { event.preventDefault(); setPlaying(!state.playing); }
      if (event.code === 'ArrowRight') { event.preventDefault(); seekTo(Math.min(3, state.chapter + 1) * CHAPTER_LENGTH); }
      if (event.code === 'ArrowLeft') { event.preventDefault(); seekTo(Math.max(0, state.chapter - 1) * CHAPTER_LENGTH); }
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden && state.playing) setPlaying(false); });
    window.addEventListener('pagehide', () => { speech?.cancel(); stopAudio(); });
    window.WonderTales = Object.freeze({
      open: (id) => openStory(id), close: closeStory,
      seek: seekTo, play: () => setPlaying(true), pause: () => setPlaying(false),
      getState: () => ({ story: state.id, time: state.time, chapter: state.chapter, playing: state.playing, loading: state.loading, alternatePoses: state.alternatePoses, actionPoses: state.actionPoses, narration: state.narration, sound: state.sound }),
      stories: storyOrder.map((id) => ({ id, title: stories[id].title, duration: DURATION, chapters: [...stories[id].chapters] }))
    });
    updateControls();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
