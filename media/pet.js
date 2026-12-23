(() => {
  'use strict';
  const vscode = acquireVsCodeApi();
  const app = document.getElementById('app');

  // ---------------------------------------------------------------- state
  let cfg = {
    name: 'Mochi', species: 'blob', color: '#ff9eb5', accessory: 'none', eyeStyle: 'round',
    personality: 'sweet', chattiness: 'normal', size: 'medium', sound: false,
    reactToCoding: true, reducedMotion: false, breakReminderMinutes: 45
  };
  let stats = { joy: 60, pokes: 0, pops: 0, snacks: 0, ts: Date.now() };
  let mood = 'idle', sleeping = false, busy = false, lastActive = Date.now();
  let moodT, bubbleT, animT, idleT, zzzT, statsT, lastAmbient = 0, lastSnacks = [];
  const pokeTimes = [];
  const SPECIES = {
    blob:  { ex: [76, 124], ey: 110, my: 132, top: 52, hp: 50 },
    cat:   { ex: [76, 124], ey: 110, my: 132, top: 52, hp: 50 },
    bunny: { ex: [76, 124], ey: 112, my: 134, top: 52, hp: 50 },
    ghost: { ex: [78, 122], ey: 100, my: 122, top: 40, hp: 46 },
    frog:  { ex: [66, 134], ey: 86,  my: 120, top: 72, hp: 70 }
  };

  // ---------------------------------------------------------------- words
  const L = (sweet, sassy, chaotic) => ({ sweet, sassy, chaotic });
  const LINES = {
    poke: L(['Hehe, that tickles!', 'Boop! 💕', 'Oh! Hi!'], ['Excuse you.', 'Poke me again. I dare you.', 'Rude. Also, do it again.'], ['AAAAA!', 'BOOP DETECTED 🚨', 'I felt that in my soul']),
    pet: L(['Mmm, that is the good stuff 💗', 'Purrrr…'], ['Fine. Five more minutes.', 'Okay but only because I allow it.'], ['PET ME INTO THE NEXT DIMENSION', 'I am becoming one with the scritches']),
    spin: L(['Wheee!', 'Look at me go!'], ['Ta-da. You are welcome.', 'Peak athleticism.'], ['WEEEEEEEE', 'I AM A TORNADO']),
    dance: L(['Dance break! 🎶', 'You should dance too!'], ['Do not film this.', 'Hips do not lie. Neither do I.'], ['MAXIMUM GROOVE', 'Beep boop disco protocol']),
    flip: L(['Flip!', 'Ooh, I stuck the landing!'], ['Nailed it. Obviously.', 'Judges? Score me.'], ['GRAVITY IS A SUGGESTION', 'Did I leave the ground? I did!']),
    snack: L(['Nom nom nom 🍪', 'Yummy, thank you!'], ['Acceptable. Another.', 'I will allow this snack.'], ['COOKIE. COOKIE. COOKIE.', 'OM NOM NOM NOM']),
    full: L(['Too full… tummy says no.', 'Maybe a little break from snacks?'], ['Are you trying to fatten me up?', 'I am a pet, not a bin.'], ['I CAN SEE THROUGH TIME. I AM TOO FULL.', 'Snack overflow error']),
    tickle: L(['Hahaha stop! Hehe!', 'Not the belly!'], ['Do. Not. Giggle. Hehe—no!', 'This is an attack.'], ['HAHAHAHAHA AAAA', 'MY KNEES!']),
    sing: L(['La la laaa ♪', 'Do you like my song?'], ['This is my TED talk.', 'Encore? No? Okay.'], ['LALALALALAAAA', 'OPERA TIME 🎤']),
    hug: L(['Hugs! 🤗', 'You deserve a hug.'], ['Okay, but quickly.', 'Hug accepted. Do not make it weird.'], ['SQUEEEEZE', 'Hug.exe running…']),
    nap: L(['Zzz… nap time…', 'Wake me up if you need me.'], ['Do not disturb. Seriously.', 'Napping is a skill.'], ['Recharging chaos battery…', 'Sleeping at 3% power']),
    wake: L(['Oh! You are back!', 'Good to see you!'], ['Mmh? I was just resting my eyes.', 'I was not sleeping. Hmph.'], ['WHO WHAT WHEN', 'I HAD A DREAM ABOUT CHEESE']),
    idle: L(['Hum hum~', 'You are doing great.', 'Water check? 💧', 'Just vibing with you.'], ['Hm. Nice code. Probably.', 'Stare. Blink. Repeat.', 'I could be napping, you know.'], ['Is that a bug? Where?', 'I forgot what I was doing.', 'Beep.', 'What if semicolons are real?']),
    lift: L(['Whoa, up we go!', 'Ooh! High up!'], ['Put me down. Or do not. I see everything.', 'Unhand me. Please continue.'], ['I AM FLYING', 'AIRBORNE!!']),
    drop: L(['Soft landing!', 'Hehe, again!'], ['Gravity: 1, me: 0.', 'I meant to do that.'], ['SPLAT!', 'Bounce physics verified']),
    dizzy: L(['Everything is spinning…', 'Too many pokes… ⭐'], ['See what you did?', 'Ow. My head is a snow globe.'], ['THE ROOM IS A DONUT', 'I SEE STARS AND THEY SEE ME']),
    pop: L(['Pop!', 'Satisfying!'], ['Pop. Pop. Pop.', 'Do the next one.'], ['POP POP POP', 'Bubble wrap supremacy']),
    popall: L(['All popped! So satisfying.', 'Fresh bubble wrap coming up!'], ['Wow. Productive.', 'You popped it all. I am impressed.'], ['EVERY BUBBLE HAS BEEN EXTERMINATED', 'Pop champion crowned 👑']),
    spinner: L(['Whirrrr!', 'So hypnotic…'], ['Looking at it makes me dizzy.', 'It spins. I dislike how much I like it.'], ['SPEEEEED', 'I CAN HEAR COLORS']),
    boop: L(['Boop! Hehe.', 'Big red button!'], ['It is just a button.', 'Press it again, go on.'], ['ALERT ALERT', 'SELF-DESTRUCT IN 3… 2… just kidding']),
    save: L(['Saved! 💾', 'Nice, safe and sound.'], ['Ctrl+S, the nervous twitch.', 'Finally, you saved.'], ['SAVED. THE TIMELINE IS SECURE.', 'Disk go brrr']),
    typing: L(['Click clack! You are on a roll!', 'Typing like a pro!'], ['Fast fingers. Hope the code is as good.', 'Is that code or a novel?'], ['TYPE TYPE TYPE TYPE', 'The keyboard is on fire 🔥']),
    errors: L(['Uh-oh, a red squiggle…', 'You can fix it. I believe in you.'], ['Red squiggles. Classic.', 'I did not do that. Honest.'], ['ERROR! RUN IN CIRCLES!', 'The bug is in the walls']),
    fixed: L(['Errors gone! You did it! 🎉', 'Clean as a whistle!'], ['Fixed. As if it was ever in doubt.', 'Look at you being competent.'], ['ZERO ERRORS. PARTY TIME.', 'BUG SLAIN 🗡️']),
    taskOk: L(['Task finished! 🎉', 'All green!'], ['It worked? Suspicious.', 'Surprising. And nice.'], ['IT WORKS?! IT WORKS!!', 'Do not touch anything.']),
    taskFail: L(['Oh no, the task failed. Deep breath.', 'It is okay, try again.'], ['Well. That did not work.', 'That is a skill issue. Kidding. Mostly.'], ['EVERYTHING IS FINE 🔥🔥🔥', 'Task failed successfully?']),
    cmdFail: L(['That command grumbled. It happens.', 'Check the output, you got this.'], ['Command not found, or sense.', 'Typo? Typo.'], ['THE TERMINAL IS ANGRY', 'Segmentation giggle']),
    debugStart: L(['Debugger on. Go get that bug! 🐛', 'Detective mode!'], ['Ah yes, the print-statement alternative.', 'Debugging: the art of staring.'], ['BUG HUNT!!!', 'Let us step through the chaos']),
    debugEnd: L(['Debug session over. Good job.', 'Hope you caught it!'], ['Bug caught? Or just hiding?', 'And the bug lives on.'], ['THE BUG ESCAPED', 'Plot twist: it was a typo']),
    focus: L(['Welcome back! I missed you.', 'Hi again!'], ['Oh, you remembered me.', 'Took you long enough.'], ['YOU ARE BACK!! I COUNTED THE PIXELS', 'Where did you go?!']),
    break_water: L(['Water break time 💧', 'Sip some water for me?'], ['Hydrate. Or do not. I am not your mom.', 'Drink water, human.'], ['H2O. NOW.', 'Hydrate or diedrate']),
    break_stretch: L(['Stretch your shoulders! 🙆', 'Roll your neck, friend.'], ['Stand up. Your spine called.', 'Posture check. Fix it.'], ['STRETCH LIKE A CAT', 'Wiggle your toes!']),
    break_eyes: L(['Look at something far away for 20 seconds 👀', 'Rest your eyes a moment.'], ['Blink. You are staring.', 'Screens are not forever.'], ['LOOK OUT THE WINDOW. THERE IS A WORLD.', 'Eyeball maintenance time']),
    welcome: L(['Hi! I am {name}. Poke me!', 'Hello, friend!'], ['{name} reporting for duty. Unwillingly.', 'Oh. A human.'], ['{name} HAS ARRIVED', 'Surprise! It is me!']),
    randomize: L(['New look! Do you like it?', 'Ta-da!'], ['Fresh look. Do not stare.', 'Fashion has evolved.'], ['IDENTITY SHUFFLED', 'WHO AM I NOW?'])
  };

  // ---------------------------------------------------------------- helpers
  const h = (tag, attrs, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v);
    }
    for (const kid of kids.flat()) if (kid != null) el.append(kid);
    return el;
  };
  const $ = (s) => app.querySelector(s);
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const reduced = () => cfg.reducedMotion || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const f = (c) => clamp(Math.round(amt < 0 ? c * (1 + amt) : c + (255 - c) * amt), 0, 255);
    return '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => f(c).toString(16).padStart(2, '0')).join('');
  }

  // ---------------------------------------------------------------- sound (optional, tiny)
  let actx;
  function beep(freq = 520, dur = 0.07, type = 'sine') {
    if (!cfg.sound) return;
    try {
      actx = actx || new AudioContext();
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(0.08, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur);
      o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + dur);
    } catch (e) { /* audio unavailable */ }
  }

  // ---------------------------------------------------------------- SVG pet
  function accessorySvg(sp) {
    const { ex, ey, top, hp } = SPECIES[cfg.species];
    switch (cfg.accessory) {
      case 'party': return `<g transform="translate(100 ${top + 6}) rotate(-8)"><path d="M-22 4 L0 -38 L22 4Z" fill="#ffd166" stroke="#8a5a00" stroke-width="3" stroke-linejoin="round"/><circle cx="0" cy="-40" r="6" fill="#ef476f"/><path d="M-12 -12 L12 -12 M-17 -2 L17 -2" stroke="#ef476f" stroke-width="3"/></g>`;
      case 'crown': return `<g transform="translate(100 ${top + 4})"><path d="M-22 4 L-24 -18 L-11 -6 L0 -22 L11 -6 L24 -18 L22 4Z" fill="#ffd54a" stroke="#8a5a00" stroke-width="3" stroke-linejoin="round"/><circle cx="0" cy="-8" r="3" fill="#ef476f"/></g>`;
      case 'bow': return `<g transform="translate(${100 + 34} ${top + 16}) rotate(18)"><path d="M0 0 L-20 -13 L-20 13Z M0 0 L20 -13 L20 13Z" fill="#ff5d8f" stroke="#8a2145" stroke-width="3" stroke-linejoin="round"/><circle r="5" fill="#ff8fb3" stroke="#8a2145" stroke-width="2"/></g>`;
      case 'glasses': return `<g fill="rgba(180,220,255,.25)" stroke="#333" stroke-width="3"><circle cx="${ex[0]}" cy="${ey}" r="15"/><circle cx="${ex[1]}" cy="${ey}" r="15"/><path d="M${ex[0] + 15} ${ey} L${ex[1] - 15} ${ey}" fill="none"/></g>`;
      case 'shades': return `<g><rect x="${ex[0] - 16}" y="${ey - 10}" width="32" height="20" rx="7" fill="#1b1b1f"/><rect x="${ex[1] - 16}" y="${ey - 10}" width="32" height="20" rx="7" fill="#1b1b1f"/><path d="M${ex[0] + 16} ${ey - 3} L${ex[1] - 16} ${ey - 3}" stroke="#1b1b1f" stroke-width="4"/><path d="M${ex[0] - 10} ${ey - 5} l8 0 M${ex[1] - 10} ${ey - 5} l8 0" stroke="#fff6" stroke-width="2"/></g>`;
      case 'headphones': return `<g><path d="M${100 - hp} ${ey - 8} Q100 ${top - 34} ${100 + hp} ${ey - 8}" fill="none" stroke="#3a3a46" stroke-width="7" stroke-linecap="round"/><rect x="${100 - hp - 9}" y="${ey - 22}" width="16" height="28" rx="7" fill="#e5484d" stroke="#3a3a46" stroke-width="3"/><rect x="${100 + hp - 7}" y="${ey - 22}" width="16" height="28" rx="7" fill="#e5484d" stroke="#3a3a46" stroke-width="3"/></g>`;
      case 'flower': return `<g transform="translate(${100 + 30} ${top + 12})">${[0, 72, 144, 216, 288].map((a) => `<circle cx="${Math.cos(a * Math.PI / 180) * 8}" cy="${Math.sin(a * Math.PI / 180) * 8}" r="6" fill="#fff" stroke="#c28aa0" stroke-width="1.5"/>`).join('')}<circle r="5" fill="#ffd166" stroke="#a87a00" stroke-width="1.5"/></g>`;
      case 'sprout': return `<g class="sway" transform="translate(100 ${top + 4})"><path d="M0 2 Q0 -14 0 -22" stroke="#3c8a3c" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M0 -20 Q-20 -30 -22 -12 Q-4 -10 0 -20Z M0 -20 Q20 -34 24 -16 Q6 -10 0 -20Z" fill="#6ccf6c" stroke="#2f6f2f" stroke-width="2.5" stroke-linejoin="round"/></g>`;
      default: return '';
    }
  }

  function eyeSvg(x, y) {
    let normal;
    switch (cfg.eyeStyle) {
      case 'sparkle': normal = `<g class="look"><circle r="11" fill="#22202e"/><circle cx="-4" cy="-4.5" r="4.2" fill="#fff"/><circle cx="4" cy="3.5" r="2" fill="#fff"/></g>`; break;
      case 'sleepy': normal = `<g class="look"><circle r="9" fill="#22202e"/><circle cx="-3" cy="-3" r="2.8" fill="#fff"/></g><path d="M-11 0 A11 11 0 0 1 11 0Z" class="body"/>`; break;
      case 'googly': normal = `<circle r="12" fill="#fff" stroke="#22202e" stroke-width="2.5"/><g class="look"><g class="googly"><circle r="6" fill="#22202e"/></g></g>`; break;
      default: normal = `<g class="look"><circle r="9" fill="#22202e"/><circle cx="-3" cy="-3.2" r="3" fill="#fff"/></g>`;
    }
    return `<g transform="translate(${x} ${y})">
      <g class="ev e-normal">${normal}</g>
      <path class="ev e-happy line" d="M-10 4 Q0 -10 10 4"/>
      <path class="ev e-sleep line" d="M-10 0 Q0 7 10 0"/>
      <path class="ev e-dizzy line" d="M-7 -7 L7 7 M7 -7 L-7 7"/>
      <path class="ev e-love" d="M0 8 C-14 -2 -8 -12 0 -5 C8 -12 14 -2 0 8Z" fill="#ff3d6e" stroke="#8a1c3a" stroke-width="2"/>
    </g>`;
  }

  function petSvg() {
    const sp = cfg.species, g = SPECIES[sp], [x0, x1] = g.ex;
    let back = '', body = '', front = '';
    const bodyPath = {
      blob: 'M38 152 C28 96 66 52 100 52 C134 52 172 96 162 152 C160 172 40 172 38 152Z',
      cat: 'M38 152 C28 96 66 56 100 56 C134 56 172 96 162 152 C160 172 40 172 38 152Z',
      bunny: 'M40 152 C30 100 66 58 100 58 C134 58 170 100 160 152 C158 172 42 172 40 152Z',
      ghost: 'M42 164 C34 84 58 40 100 40 C142 40 166 84 158 164 L142 150 L126 166 L110 150 L94 166 L78 150 L62 166Z',
      frog: 'M28 152 C24 112 58 84 100 84 C142 84 176 112 172 152 C170 172 30 172 28 152Z'
    }[sp];
    if (sp === 'cat') {
      back = `<path class="body tail" d="M158 150 C190 150 196 112 178 100 C186 128 170 138 156 138Z"/>`;
      front = `<path class="body" d="M52 82 L54 38 L90 62Z"/><path class="body" d="M148 82 L146 38 L110 62Z"/><path class="inner" d="M60 70 L61 50 L76 62Z"/><path class="inner" d="M140 70 L139 50 L124 62Z"/>
        <path class="line" d="M44 128 L66 124 M44 140 L66 134 M156 128 L134 124 M156 140 L134 134" stroke-width="2"/>`;
    } else if (sp === 'bunny') {
      back = `<g class="ear-l"><ellipse cx="72" cy="30" rx="15" ry="38" class="body"/><ellipse cx="72" cy="32" rx="7" ry="26" class="inner"/></g><g class="ear-r"><ellipse cx="128" cy="30" rx="15" ry="38" class="body"/><ellipse cx="128" cy="32" rx="7" ry="26" class="inner"/></g>`;
    } else if (sp === 'frog') {
      back = `<circle cx="${x0}" cy="${g.ey - 2}" r="24" class="body"/><circle cx="${x1}" cy="${g.ey - 2}" r="24" class="body"/>`;
      front = `<circle cx="${x0}" cy="${g.ey - 2}" r="17" fill="#fff" opacity=".85"/><circle cx="${x1}" cy="${g.ey - 2}" r="17" fill="#fff" opacity=".85"/>`;
    }
    const belly = sp === 'ghost' ? '' : `<ellipse class="belly" cx="100" cy="150" rx="${sp === 'frog' ? 46 : 38}" ry="${sp === 'frog' ? 16 : 18}"/>`;
    const my = g.my;
    return `<svg viewBox="0 0 200 200" class="m-${mood}" aria-hidden="true">
      <g class="${sp === 'ghost' ? 'ghost-float' : 'breath'}">
        ${back}
        <path class="body" d="${bodyPath}"/>
        ${belly}
        ${front}
        <g class="eyes">${eyeSvg(x0, g.ey)}${eyeSvg(x1, g.ey)}</g>
        <path class="brow line" d="M${x0 - 11} ${g.ey - 16} L${x0 + 8} ${g.ey - 21} M${x1 + 11} ${g.ey - 16} L${x1 - 8} ${g.ey - 21}" stroke-width="2.5"/>
        <ellipse class="cheek" cx="${x0 - 8}" cy="${g.ey + 15}" rx="8" ry="5.5"/><ellipse class="cheek" cx="${x1 + 8}" cy="${g.ey + 15}" rx="8" ry="5.5"/>
        <g transform="translate(100 ${my})">
          <path class="mv mo-smile line" d="M-12 0 Q0 11 12 0"/>
          <g class="mv mo-happy"><path d="M-13 -2 Q0 20 13 -2Z" fill="#3a1f2c" stroke="#3a1f2c" stroke-width="2.5" stroke-linejoin="round"/><ellipse cx="0" cy="9" rx="6" ry="4" fill="#ff7a9c"/></g>
          <ellipse class="mv mo-o dark" cx="0" cy="3" rx="6" ry="7.5"/>
          <path class="mv mo-sad line" d="M-10 6 Q0 -4 10 6"/>
          <path class="mv mo-dizzy line" d="M-14 3 q4.5 -7 9 0 t9 0 t9 0"/>
          <ellipse class="mv mo-sleep dark" cx="0" cy="3" rx="3.5" ry="2.5"/>
          <path class="mv mo-chew line" d="M-12 0 Q0 11 12 0"/>
        </g>
        ${accessorySvg(sp)}
      </g></svg>`;
  }

  let pupilGroups = [];
  function renderPet() {
    document.body.className = `size-${cfg.size}` + (reduced() ? ' reduced' : '');
    const root = document.documentElement.style;
    root.setProperty('--body', cfg.color);
    root.setProperty('--line', shade(cfg.color, -0.55));
    $('#pet').innerHTML = petSvg();
    pupilGroups = [...app.querySelectorAll('.look')];
    $('#pname').textContent = cfg.name;
    renderStats();
  }

  // ---------------------------------------------------------------- mood / animation / speech
  function setMood(m, ms) {
    clearTimeout(moodT);
    mood = m;
    const svg = $('#pet svg');
    if (svg) svg.setAttribute('class', 'm-' + m);
    if (ms) moodT = setTimeout(() => setMood(sleeping ? 'sleep' : 'idle'), ms);
  }
  function anim(name, ms) {
    const el = $('#pet');
    clearTimeout(animT);
    el.className = '';
    void el.offsetWidth;
    el.className = 'a-' + name;
    if (name !== 'purr') animT = setTimeout(() => { el.className = ''; }, ms);
  }
  function say(ev, opts = {}) {
    const pool = LINES[ev];
    if (!pool) return;
    const lines = pool[cfg.personality] || pool.sweet;
    const text = rnd(lines).replace('{name}', cfg.name);
    const b = $('#bubble');
    b.textContent = text;
    b.classList.add('show');
    clearTimeout(bubbleT);
    bubbleT = setTimeout(() => b.classList.remove('show'), opts.ms || 3200 + text.length * 20);
  }
  function ambientSay(ev) {
    const p = { quiet: 0.25, normal: 0.65, chatty: 1 }[cfg.chattiness] ?? 0.65;
    const now = Date.now();
    if (Math.random() > p || now - lastAmbient < 6000) return;
    lastAmbient = now;
    say(ev);
  }
  function fx(emoji, n = 1, opts = {}) {
    if (reduced() && !opts.force) n = Math.min(n, 1);
    const box = $('#fx');
    const r = $('#pet-wrap').getBoundingClientRect(), b = box.getBoundingClientRect();
    for (let i = 0; i < n; i++) {
      if (box.childElementCount > 14) box.firstChild.remove();
      const p = h('span', { class: 'particle' + (opts.fall ? ' fall' : '') }, Array.isArray(emoji) ? rnd(emoji) : emoji);
      const x = r.left - b.left + r.width * (0.2 + Math.random() * 0.6);
      const y = r.top - b.top + r.height * (opts.low ? 0.7 : 0.2 + Math.random() * 0.2);
      p.style.left = x + 'px'; p.style.top = y + 'px';
      p.style.setProperty('--dx', (Math.random() * 60 - 30) + 'px');
      p.style.setProperty('--dy', -(40 + Math.random() * 50) + 'px');
      p.style.setProperty('--rot', (Math.random() * 60 - 30) + 'deg');
      p.addEventListener('animationend', () => p.remove());
      box.append(p);
    }
  }
  function burst(emoji, n, gap) {
    for (let i = 0; i < n; i++) setTimeout(() => fx(emoji, 1), i * gap);
  }
  function lock(ms) { busy = true; setTimeout(() => { busy = false; }, ms); }

  // ---------------------------------------------------------------- joy / stats
  function addJoy(n) { stats.joy = clamp(stats.joy + n, 0, 100); renderStats(); saveStats(); }
  function renderStats() {
    const full = Math.round(stats.joy / 20);
    $('#hearts').textContent = '❤'.repeat(full) + '♡'.repeat(5 - full);
    $('#counts').textContent = `pokes ${stats.pokes} · pops ${stats.pops} · snacks ${stats.snacks}`;
  }
  function saveStats() {
    clearTimeout(statsT);
    statsT = setTimeout(() => { stats.ts = Date.now(); vscode.postMessage({ type: 'stats', stats }); }, 2000);
  }

  // ---------------------------------------------------------------- actions
  function touch() {
    lastActive = Date.now();
    if (sleeping) wake(true);
  }
  function sleep() {
    if (sleeping) return;
    sleeping = true; setMood('sleep'); say('nap');
    clearInterval(zzzT);
    zzzT = setInterval(() => fx('💤', 1), 2600);
  }
  function wake(speak) {
    if (!sleeping) return;
    sleeping = false; clearInterval(zzzT);
    setMood('surprised', 700); anim('hop', 450);
    if (speak) say('wake');
  }
  const A = {
    poke() {
      touch();
      const now = Date.now();
      pokeTimes.push(now);
      while (pokeTimes.length && now - pokeTimes[0] > 3000) pokeTimes.shift();
      stats.pokes++; addJoy(1);
      beep(380 + stats.joy * 3, 0.07, 'triangle');
      if (pokeTimes.length >= 7) { pokeTimes.length = 0; return A.dizzy(); }
      anim('squish', 500); setMood('surprised', 600); say('poke');
      if (Math.random() < 0.4) fx(['💕', '✨', '⭐'], 1);
    },
    dizzy() {
      setMood('dizzy', 2600); anim('wiggle', 500); say('dizzy'); burst(['⭐', '💫'], 5, 200); lock(2600);
    },
    spin() { touch(); anim('spin', 900); setMood('happy', 1000); say('spin'); beep(600, .15); addJoy(2); lock(900); },
    flip() { touch(); anim('flip', 900); setMood('happy', 1000); say('flip'); beep(700, .12); addJoy(2); lock(900); },
    dance() { touch(); anim('dance', 3300); setMood('happy', 3300); say('dance'); burst(['♪', '♫', '🎶'], 7, 450); addJoy(4); lock(3300); },
    tickle() { touch(); anim('shake', 1250); setMood('tickle', 1400); say('tickle'); burst(['😆', '😂', '✨'], 5, 250); beep(800, .1, 'square'); addJoy(3); lock(1400); },
    sing() { touch(); setMood('sing', 2800); anim('wiggle', 500); say('sing'); burst(['♪', '♫', '🎤'], 6, 420); addJoy(3); lock(2800); },
    hug() { touch(); setMood('love', 2500); anim('squish', 500); say('hug'); burst(['💖', '💗', '💞'], 5, 250); addJoy(5); lock(1500); },
    nap() { touch(); if (sleeping) { wake(true); } else { lastActive = Date.now(); sleep(); } },
    snack() {
      touch();
      const now = Date.now();
      lastSnacks = lastSnacks.filter((t) => now - t < 90000);
      if (lastSnacks.length >= 5) { setMood('worried', 1800); anim('wiggle', 500); say('full'); fx('🤢', 1); return; }
      lastSnacks.push(now); stats.snacks++;
      fx(['🍪', '🍩', '🍓', '🧁'], 1, { fall: true, force: true });
      setTimeout(() => { setMood('eating', 1800); say('snack'); burst(['✨', '·'], 3, 350); beep(300, .1, 'sawtooth'); }, 600);
      addJoy(6); lock(2400);
    },
    snackEvent() { A.snack(); },
    randomize() {
      const sp = Object.keys(SPECIES), acc = ['none', 'party', 'crown', 'bow', 'glasses', 'shades', 'headphones', 'flower', 'sprout'], eyes = ['round', 'sparkle', 'sleepy', 'googly'];
      const color = PALETTE[Math.floor(Math.random() * PALETTE.length)];
      setCfg({ species: rnd(sp), accessory: rnd(acc), eyeStyle: rnd(eyes), color });
      anim('bounce', 800); setMood('happy', 1200); say('randomize'); fx(['✨', '🌟'], 3);
    }
  };

  function doIdle() {
    if (sleeping) return;
    const r = Math.random();
    if (r < 0.28) { anim('hop', 450); }
    else if (r < 0.46) { anim('wiggle', 500); }
    else if (r < 0.62) { lookAt((Math.random() * 2 - 1) * 5, (Math.random() * 2 - 1) * 3); setTimeout(() => lookAt(0, 0), 1200); }
    else if (r < 0.74) { setMood('surprised', 700); }
    else if (r < 0.86) { fx(['♪', '✨'], 1); }
    if (Math.random() < ({ quiet: 0.2, normal: 0.45, chatty: 0.8 }[cfg.chattiness] ?? 0.45)) say('idle');
  }
  function scheduleIdle() {
    clearTimeout(idleT);
    idleT = setTimeout(() => {
      if (!busy && !dragging) doIdle();
      if (!sleeping && Date.now() - lastActive > 4 * 60000) sleep();
      scheduleIdle();
    }, 9000 + Math.random() * 14000);
  }

  // ---------------------------------------------------------------- eyes follow pointer
  let lookRaf = 0, lookX = 0, lookY = 0;
  function lookAt(x, y) {
    lookX = x; lookY = y;
    if (lookRaf) return;
    lookRaf = requestAnimationFrame(() => {
      lookRaf = 0;
      const t = `translate(${lookX.toFixed(1)}px, ${lookY.toFixed(1)}px)`;
      for (const g of pupilGroups) g.style.transform = t;
    });
  }
  window.addEventListener('pointermove', (e) => {
    if (sleeping) return;
    const r = $('#pet-wrap').getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height * 0.55);
    const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 120);
    lookAt((dx / d) * 4.5 * k, (dy / d) * 3.5 * k);
  }, { passive: true });

  // ---------------------------------------------------------------- pointer gestures: click / dbl-click / hold-to-pet / drag
  let dragging = false, petting = false, holdT, petFx, pdown = null, lastClick = 0;
  function initPointer() {
    const wrap = $('#pet-wrap');
    wrap.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      wrap.setPointerCapture(e.pointerId);
      pdown = { x: e.clientX, y: e.clientY, lx: e.clientX, moved: false };
      holdT = setTimeout(() => {
        if (!pdown || pdown.moved) return;
        petting = true; touch(); setMood('love'); anim('purr', 0); say('pet'); fx('💗', 1);
        petFx = setInterval(() => { fx(['💗', '💕'], 1); addJoy(1); }, 650);
      }, 450);
    });
    wrap.addEventListener('pointermove', (e) => {
      if (!pdown) return;
      const dx = e.clientX - pdown.x, dy = e.clientY - pdown.y;
      if (!pdown.moved && Math.hypot(dx, dy) > 8) {
        pdown.moved = true; clearTimeout(holdT);
        if (petting) endPet();
        dragging = true; touch(); setMood('surprised'); say('lift'); wrap.style.transition = 'none';
      }
      if (dragging) {
        const vx = e.clientX - pdown.lx; pdown.lx = e.clientX;
        wrap.style.transform = `translate(${dx}px, ${dy}px) rotate(${clamp(vx * 2.2, -25, 25)}deg)`;
      }
    });
    const up = () => {
      if (!pdown) return;
      clearTimeout(holdT);
      const wasDrag = dragging;
      pdown = null;
      if (petting) { endPet(); return; }
      if (wasDrag) {
        dragging = false;
        wrap.style.transition = 'transform .6s cubic-bezier(.3,1.7,.5,1)';
        wrap.style.transform = 'translate(0,0)';
        setTimeout(() => { wrap.style.transition = ''; anim('squish', 500); setMood('happy', 900); say('drop'); addJoy(2); }, 420);
        return;
      }
      const now = Date.now();
      const dbl = now - lastClick < 320;
      lastClick = now;
      if (dbl) A.spin(); else A.poke();
    };
    wrap.addEventListener('pointerup', up);
    wrap.addEventListener('pointercancel', up);
    wrap.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); A.poke(); }
    });
    wrap.addEventListener('contextmenu', (e) => { e.preventDefault(); A.tickle(); });
  }
  function endPet() {
    petting = false; clearInterval(petFx);
    $('#pet').className = ''; setMood('happy', 900);
  }

  // ---------------------------------------------------------------- UI (toolbar, toys, customizer)
  const PALETTE = ['#ff9eb5', '#ffc971', '#fff07a', '#9ee493', '#7fd8d0', '#8ec5ff', '#b9a2ff', '#ff8f6b', '#f2f2f2', '#555a6e', '#d9a066', '#c3f0ff'];
  const TOOLS = [
    ['🍪', 'Snack', A.snack], ['🕺', 'Dance', A.dance], ['🤸', 'Flip', A.flip], ['😆', 'Tickle', A.tickle],
    ['🎤', 'Sing', A.sing], ['🤗', 'Hug', A.hug], ['💤', 'Nap / wake', A.nap], ['🫧', 'Fidget toys', () => toggleDrawer('toys')], ['⚙️', 'Customize', () => toggleDrawer('custom')]
  ];
  let drawerMode = null;
  function toggleDrawer(mode) {
    const d = $('#drawer');
    if (drawerMode === mode) { drawerMode = null; d.classList.add('hidden'); }
    else {
      drawerMode = mode; d.classList.remove('hidden');
      $('#sec-toys').classList.toggle('hide', mode !== 'toys');
      $('#sec-custom').classList.toggle('hide', mode !== 'custom');
    }
    app.querySelectorAll('.tb').forEach((b) => b.classList.toggle('on', b.dataset.mode === drawerMode));
  }

  function chipRow(label, key, options) {
    const row = h('div', { class: 'row', 'data-key': key });
    for (const [v, l] of options) {
      row.append(h('button', { class: 'chip', 'data-v': v, onclick: () => setCfg({ [key]: v }) }, l));
    }
    return [h('h3', {}, label), row];
  }
  function checkbox(label, key) {
    return h('label', { class: 'chk' }, h('input', { type: 'checkbox', 'data-chk': key, onchange: (e) => setCfg({ [key]: e.target.checked }) }), label);
  }

  function buildToys() {
    const sec = h('div', { id: 'sec-toys' });
    sec.append(h('h3', {}, 'Bubble wrap'));
    const grid = h('div', { id: 'bubbles' });
    const fill = () => { grid.textContent = ''; for (let i = 0; i < 24; i++) grid.append(h('button', { class: 'bub', 'aria-label': 'bubble', onclick: popBub })); };
    function popBub(e) {
      const b = e.currentTarget; if (b.classList.contains('popped')) return;
      b.classList.add('popped'); touch(); stats.pops++; addJoy(0.5);
      beep(900 + Math.random() * 400, .04, 'square');
      anim('hop', 450);
      if (Math.random() < 0.3) say('pop', { ms: 1200 });
      if (!grid.querySelector('.bub:not(.popped)')) {
        say('popall'); setMood('happy', 1500); burst(['🎉', '✨', '🎊'], 6, 150);
        setTimeout(fill, 1400);
      }
    }
    fill();
    sec.append(grid);

    sec.append(h('h3', {}, 'Fidget spinner (flick it!)'));
    const spinner = h('div', { id: 'spinner' });
    spinner.innerHTML = `<svg viewBox="-50 -50 100 100"><g id="spin-g"><circle r="9" fill="#ddd" stroke="#555" stroke-width="3"/>${[0, 120, 240].map((a) => `<g transform="rotate(${a})"><rect x="-5" y="-42" width="10" height="34" rx="5" fill="#e5484d" stroke="#6b1d20" stroke-width="2"/><circle cy="-38" r="12" fill="#ff7a7e" stroke="#6b1d20" stroke-width="3"/><circle cy="-38" r="5" fill="#fff6"/></g>`).join('')}</g></svg>`;
    sec.append(spinner);
    let ang = 0, vel = 0, raf = 0, sx = 0;
    const g = () => spinner.querySelector('#spin-g');
    function loop() {
      ang += vel; vel *= 0.985;
      g().setAttribute('transform', `rotate(${ang})`);
      if (Math.abs(vel) > 18 && mood === 'idle') setMood('dizzy');
      if (Math.abs(vel) < 0.3) { vel = 0; raf = 0; if (mood === 'dizzy') setMood('idle'); return; }
      raf = requestAnimationFrame(loop);
    }
    const flick = (v) => { vel = clamp(vel + v, -60, 60); touch(); beep(200 + Math.abs(vel) * 6, .05, 'triangle'); if (Math.abs(vel) > 25 && !busy) { say('spinner', { ms: 1800 }); lock(2500); } if (!raf) raf = requestAnimationFrame(loop); };
    spinner.addEventListener('pointerdown', (e) => { spinner.setPointerCapture(e.pointerId); sx = e.clientX; flick(8); });
    spinner.addEventListener('pointermove', (e) => { if (e.buttons) { flick((e.clientX - sx) * 0.4); sx = e.clientX; } });

    sec.append(h('h3', {}, 'Big red button'));
    sec.append(h('div', { class: 'row' }, h('button', { id: 'boop', onclick: () => { touch(); anim('hop', 450); say('boop', { ms: 1500 }); beep(260, .12, 'square'); stats.pokes++; addJoy(1); } }, 'BOOP')));
    return sec;
  }

  function buildCustom() {
    const sec = h('div', { id: 'sec-custom' });
    sec.append(h('h3', {}, 'Name'));
    sec.append(h('input', { type: 'text', id: 'in-name', maxlength: '20', onchange: (e) => setCfg({ name: (e.target.value || 'Mochi').slice(0, 20) }) }));
    sec.append(...chipRow('Species', 'species', [['blob', '🟣 Blob'], ['cat', '🐱 Cat'], ['bunny', '🐰 Bunny'], ['ghost', '👻 Ghost'], ['frog', '🐸 Frog']]));
    sec.append(h('h3', {}, 'Color'));
    const sw = h('div', { class: 'row', 'data-key': 'color' });
    for (const c of PALETTE) { const b = h('button', { class: 'swatch', 'data-v': c, 'aria-label': c, onclick: () => setCfg({ color: c }) }); b.style.background = c; sw.append(b); }
    sw.append(h('input', { type: 'color', id: 'in-color', 'aria-label': 'custom color', onchange: (e) => setCfg({ color: e.target.value }) }));
    sec.append(sw);
    sec.append(...chipRow('Accessory', 'accessory', [['none', 'None'], ['party', '🎉 Party hat'], ['crown', '👑 Crown'], ['bow', '🎀 Bow'], ['glasses', '👓 Glasses'], ['shades', '😎 Shades'], ['headphones', '🎧 Headphones'], ['flower', '🌸 Flower'], ['sprout', '🌱 Sprout']]));
    sec.append(...chipRow('Eyes', 'eyeStyle', [['round', 'Round'], ['sparkle', 'Sparkle'], ['sleepy', 'Sleepy'], ['googly', 'Googly']]));
    sec.append(...chipRow('Personality', 'personality', [['sweet', '🥰 Sweet'], ['sassy', '😏 Sassy'], ['chaotic', '🤪 Chaotic']]));
    sec.append(...chipRow('Chattiness', 'chattiness', [['quiet', 'Quiet'], ['normal', 'Normal'], ['chatty', 'Chatty']]));
    sec.append(...chipRow('Size', 'size', [['small', 'Small'], ['medium', 'Medium'], ['large', 'Large']]));
    sec.append(h('h3', {}, 'Options'));
    sec.append(checkbox('React to coding (save, errors, tasks…)', 'reactToCoding'), checkbox('Sounds', 'sound'), checkbox('Reduced motion', 'reducedMotion'));
    sec.append(h('h3', {}, 'Break reminder (minutes, 0 = off)'));
    sec.append(h('input', { type: 'number', id: 'in-break', min: '0', max: '240', onchange: (e) => setCfg({ breakReminderMinutes: clamp(Number(e.target.value) || 0, 0, 240) }) }));
    sec.append(h('h3', {}, 'More'));
    sec.append(h('div', { class: 'row' }, h('button', { class: 'chip', onclick: A.randomize }, '🎲 Surprise me'), h('button', { class: 'chip', onclick: () => vscode.postMessage({ type: 'openSettings' }) }, 'All settings')));
    return sec;
  }

  function syncControls() {
    app.querySelectorAll('[data-key]').forEach((row) => {
      const v = String(cfg[row.dataset.key]);
      row.querySelectorAll('[data-v]').forEach((b) => b.classList.toggle('on', b.dataset.v.toLowerCase() === v.toLowerCase()));
    });
    app.querySelectorAll('[data-chk]').forEach((c) => { c.checked = !!cfg[c.dataset.chk]; });
    const set = (id, v) => { const el = $(id); if (el && document.activeElement !== el) el.value = v; };
    set('#in-name', cfg.name); set('#in-color', cfg.color); set('#in-break', cfg.breakReminderMinutes);
  }

  function setCfg(patch) {
    Object.assign(cfg, patch);
    for (const [key, value] of Object.entries(patch)) vscode.postMessage({ type: 'setConfig', key, value });
    renderPet(); syncControls();
  }

  // ---------------------------------------------------------------- extension events
  function onEvent(m) {
    const react = cfg.reactToCoding;
    switch (m.name) {
      case 'poke': return A.poke();
      case 'snack': return A.snack();
      case 'randomize': return A.randomize();
      case 'activity': lastActive = Date.now(); if (sleeping) wake(true); return;
      case 'break': {
        touch();
        const kind = rnd(['break_water', 'break_stretch', 'break_eyes']);
        anim('wiggle', 500); setMood('happy', 1500); say(kind, { ms: 7000 }); fx(kind === 'break_water' ? '💧' : kind === 'break_eyes' ? '👀' : '🙆', 2);
        return;
      }
    }
    if (!react) return;
    touch();
    switch (m.name) {
      case 'typing': if (!busy) { anim('hop', 450); fx('⌨️', 1); } return ambientSay('typing');
      case 'save': anim('hop', 450); setMood('happy', 1200); fx('💾', 1); return ambientSay('save');
      case 'errors': setMood('worried', 3500); anim('shake', 600); fx('😰', 1); return ambientSay('errors');
      case 'fixed': setMood('happy', 2500); anim('bounce', 800); burst(['🎉', '✨'], 4, 200); lastAmbient = 0; return say('fixed');
      case 'taskOk': setMood('happy', 2000); anim('bounce', 800); burst(['✅', '🎉'], 3, 250); return say('taskOk');
      case 'taskFail': setMood('worried', 3000); anim('shake', 600); fx('💥', 1); return say('taskFail');
      case 'cmdFail': setMood('worried', 2200); anim('wiggle', 500); return ambientSay('cmdFail');
      case 'debugStart': setMood('surprised', 1500); anim('hop', 450); fx('🐛', 1); return say('debugStart');
      case 'debugEnd': setMood('idle'); return ambientSay('debugEnd');
      case 'focus': anim('bounce', 800); setMood('love', 1800); fx('💕', 3); return say('focus');
    }
  }

  window.addEventListener('message', (e) => {
    const m = e.data;
    if (!m) return;
    if (m.type === 'init') {
      if (m.config) Object.assign(cfg, m.config);
      if (m.stats) {
        stats = Object.assign(stats, m.stats);
        const mins = (Date.now() - (stats.ts || Date.now())) / 60000;
        stats.joy = clamp(stats.joy - mins / 4, 15, 100);
      }
      renderPet(); syncControls(); say('welcome', { ms: 4000 }); anim('hop', 450);
    } else if (m.type === 'config') {
      if (JSON.stringify(m.config) !== JSON.stringify(cfg)) { Object.assign(cfg, m.config); renderPet(); syncControls(); }
    } else if (m.type === 'event') {
      onEvent(m);
    }
  });

  // ---------------------------------------------------------------- boot
  app.innerHTML = `
    <div id="stage"><div id="bubble" role="status" aria-live="polite"></div><div id="fx"></div><div id="shadow"></div>
      <div id="pet-wrap" tabindex="0" role="button" aria-label="Pet your companion"><div id="pet"></div></div></div>
    <div id="statbar"><span id="pname"></span><span id="hearts" title="Joy"></span><span id="counts"></span></div>
    <div id="toolbar"></div>
    <div id="drawer" class="hidden"></div>`;
  const tb = $('#toolbar');
  for (const [icon, label, fn] of TOOLS) {
    const b = h('button', { class: 'tb', title: label, 'aria-label': label, onclick: () => { fn(); } }, icon);
    if (label === 'Fidget toys') b.dataset.mode = 'toys';
    if (label === 'Customize') b.dataset.mode = 'custom';
    tb.append(b);
  }
  const drawer = $('#drawer');
  drawer.append(h('button', { class: 'chip close', onclick: () => toggleDrawer(drawerMode) }, '✕ Close'), buildToys(), buildCustom());
  renderPet(); syncControls(); initPointer(); scheduleIdle();
  vscode.postMessage({ type: 'ready' });
})();
