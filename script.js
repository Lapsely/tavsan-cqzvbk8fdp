/* Davranışlar. Metinler content.js dosyasında. */
(function () {
  'use strict';

  var C = window.CONTENT || {};
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(pointer: fine)').matches;

  function $(id) { return document.getElementById(id); }
  function txt(id, value) { var el = $(id); if (el) setText(el, value); }
  // Metni yazar; içindeki 🐰 emojilerini pembe minik tavşan kafasına çevirir.
  function setText(el, value) {
    value = String(value || '');
    if (value.indexOf('🐰') < 0) { el.textContent = value; return; }
    el.textContent = '';
    value.split('🐰').forEach(function (part, i) {
      if (i > 0) {
        var b = document.createElement('span');
        b.className = 'mini-bunny';
        b.setAttribute('role', 'img');
        b.setAttribute('aria-label', 'tavşan');
        b.innerHTML = bunnySVG('head');
        el.appendChild(b);
      }
      if (part) el.appendChild(document.createTextNode(part));
    });
  }
  function rand(min, max) { return min + Math.random() * (max - min); }

  if (!window.CONTENT) console.error('content.js okunamadı. Dosyada eksik tırnak ya da virgül olabilir.');

  /* ------------------------------------------------------------------
     Ses efektleri: dosya yok, hepsi tarayıcının ses motoruyla üretiliyor.
     Tarayıcılar ilk tıklamadan önce ses çaldırmaz; ilk ses zarfla gelir.
  ------------------------------------------------------------------ */
  var Sound = (function () {
    var KEY = 'tavsan-ses';
    var on = C.sound !== false;
    try { var saved = localStorage.getItem(KEY); if (saved !== null) on = saved === '1'; } catch (e) {}
    var ctx = null, master = null, noiseBuf = null;
    var hushed = false;                    // karanlık sahnede efektler susar, sadece şarkı çalar

    function ready() {
      if (!on || hushed) return null;
      if (!ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        try { ctx = new AC(); } catch (e) { return null; }
        master = ctx.createGain();
        master.gain.value = 0.55;
        master.connect(ctx.destination);
        noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        var d = noiseBuf.getChannelData(0);
        for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }

    function tone(freq, at, dur, type, vol, freqEnd) {
      var c = ready(); if (!c) return;
      var t = c.currentTime + (at || 0);
      var o = c.createOscillator(), g = c.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t);
      if (freqEnd) o.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.3, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + dur + 0.03);
    }

    function noise(at, dur, vol, f1, f2, q) {
      var c = ready(); if (!c) return;
      var t = c.currentTime + (at || 0);
      var src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      src.buffer = noiseBuf;
      f.type = 'bandpass';
      f.Q.value = q || 1;
      f.frequency.setValueAtTime(f1, t);
      f.frequency.exponentialRampToValueAtTime(f2, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(g); g.connect(master);
      src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.03);
    }

    function bell(freq, at, vol) {
      tone(freq, at, 0.9, 'sine', vol || 0.16);
      tone(freq * 2.01, at, 0.45, 'sine', (vol || 0.16) * 0.35);
    }

    return {
      tone: tone, noise: noise, bell: bell,   // gift.js de kullanıyor
      isOn: function () { return on; },
      hush: function (v) { hushed = !!v; },
      set: function (v) {
        on = !!v;
        try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {}
        if (on) ready(); else if (ctx) ctx.suspend();
      },
      unlock: ready,
      // zarf: kâğıt hışırtısı + küçük zil
      envelope: function () {
        noise(0, 0.35, 0.22, 900, 3200, 0.7);
        noise(0.35, 0.3, 0.16, 2400, 1200, 0.9);
        [784, 988, 1175, 1568].forEach(function (f, i) { bell(f, 0.55 + i * 0.09, 0.13); });
      },
      // not butonu: kalimba gibi "tiriring", her seferinde biraz farklı
      kalimba: function () {
        var scale = [1047, 1175, 1319, 1568, 1760, 2093, 2349, 2637];
        var start = (Math.random() * 4) | 0;
        var steps = [0, 2, 4];
        if (Math.random() < 0.5) steps = [0, 1, 3];
        tone(330, 0, 0.09, 'sine', 0.09, 620);           // yumuşak "bloop"
        steps.forEach(function (s, i) {
          var f = scale[Math.min(scale.length - 1, start + s)], t = 0.05 + i * 0.075;
          tone(f, t, 0.55, 'sine', 0.17);
          tone(f * 2, t, 0.18, 'sine', 0.05);
          tone(f * 5.4, t, 0.06, 'sine', 0.025);            // kalimba tınısı
        });
      },
      // tavşan zıplaması: "fiyuuv" + minik zil
      hop: function () {
        tone(520, 0, 0.2, 'triangle', 0.12, 1250);
        tone(780, 0.01, 0.2, 'sine', 0.08, 1700);
        bell(2093, 0.17, 0.07);
      },
      // panoya not asılınca: "pat"
      pin: function () {
        noise(0, 0.07, 0.25, 1400, 600, 1.2);
        tone(880, 0.05, 0.3, 'sine', 0.1);
        tone(1320, 0.12, 0.35, 'sine', 0.08);
      },
      // buton: "pıt"
      pop: function () {
        tone(420, 0, 0.13, 'sine', 0.38, 900);
        tone(1250, 0.05, 0.09, 'triangle', 0.1);
      },
      // tavşan zıplaması: yay sesi
      boing: function () {
        tone(220, 0, 0.32, 'sine', 0.3, 640);
        tone(330, 0.02, 0.28, 'triangle', 0.08, 900);
      },
      // kupon yırtılması
      tear: function () {
        noise(0, 0.12, 0.35, 3000, 1800, 1.4);
        noise(0.1, 0.18, 0.3, 2200, 900, 1.2);
        noise(0.26, 0.12, 0.22, 1600, 700, 1);
        tone(1568, 0.42, 0.4, 'sine', 0.08);
      },
      // kullanılmış kupona tekrar basınca
      nope: function () { tone(260, 0, 0.12, 'square', 0.05, 200); tone(200, 0.12, 0.16, 'square', 0.05, 150); },
      // kalp yağmuru: zil arpeji
      chime: function () {
        [1047, 1319, 1568, 2093, 1568, 2093, 2637].forEach(function (f, i) { bell(f, i * 0.12, 0.12); });
      },
      // küçük parıltı
      twinkle: function () { bell(1760, 0, 0.06); bell(2349, 0.08, 0.05); },
      // daktilo tıkırtısı
      tick: function () { tone(rand(1700, 2100), 0, 0.025, 'square', 0.018); },
      // mektup bitti
      done: function () { [1047, 1319, 1568].forEach(function (f, i) { bell(f, i * 0.1, 0.09); }); },
      // tıklanan yerde kalp
      blip: function () { tone(rand(900, 1300), 0, 0.08, 'sine', 0.07, 1600); }
    };
  })();

  /* ------------------------------------------------------------------
     Tavşan SVG'si (orijinal çizim)
     type: "" (normal), "heart" (kalp tutan), "head" (sadece kafa)
  ------------------------------------------------------------------ */
  var bunnyCount = 0;
  function bunnySVG(type) {
    var heart = type === 'heart';
    var head = type === 'head';
    var id = 'bn' + (++bunnyCount);
    var fur = 'url(#' + id + 'f)', earIn = 'url(#' + id + 'e)', eyeG = 'url(#' + id + 'i)';
    var viewBox = head ? '12 0 176 200' : '0 0 200 254';

    var s = '<svg viewBox="' + viewBox + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">';
    s += '<defs>' +
      '<radialGradient id="' + id + 'f" cx="45%" cy="32%" r="75%"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".62" stop-color="#FFF7F9"/><stop offset="1" stop-color="#FBE0EA"/></radialGradient>' +
      '<linearGradient id="' + id + 'e" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFC9DA"/><stop offset="1" stop-color="#F9A8C3"/></linearGradient>' +
      '<linearGradient id="' + id + 'i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2E1A33"/><stop offset=".7" stop-color="#4E2D55"/><stop offset="1" stop-color="#8A5A93"/></linearGradient>' +
      '</defs>';

    if (!head) s += '<ellipse class="b-shadow" cx="100" cy="247" rx="58" ry="6"/>';

    // Kuyruk (ponpon)
    if (!head) {
      s += '<circle class="b-line" cx="152" cy="214" r="15"/>' +
           '<circle fill="' + fur + '" cx="152" cy="214" r="15"/>';
    }

    // Sol kulak: dik, üstünde fiyonk
    s += '<g class="ear ear-l">' +
      '<ellipse class="b-line" cx="70" cy="50" rx="19" ry="45" transform="rotate(-14 78 92)"/>' +
      '<ellipse fill="' + fur + '" cx="70" cy="50" rx="19" ry="45" transform="rotate(-14 78 92)"/>' +
      '<ellipse fill="' + earIn + '" cx="70.5" cy="55" rx="9" ry="31" transform="rotate(-14 78 92)"/>' +
    '</g>';
    var bow =
      '<g class="b-bow" transform="rotate(-20 62 86)">' +
        '<path class="b-bow-tail" d="M60 89l-8 16 6.5-2 3 5.5 2.5-18z"/>' +
        '<path d="M62 86C47 71 33 79 38 93c3 9 15 6 24-7z"/>' +
        '<path d="M62 86c15-15 29-7 24 7-3 9-15 6-24-7z"/>' +
        '<circle cx="62" cy="86" r="6"/>' +
        '<path class="b-bow-shine" d="M44 83c2-3 6-4 9-2"/>' +
      '</g>';

    // Sağ kulak: ucu aşağı sarkık
    var earR = 'M111 92C106 64 110 34 128 21c14-10 34-7 40 6 5 11-4 19-15 18-9-1-14 5-15 15-1 12-2 23-5 33z';
    var earRIn = 'M118 86C115 64 118 42 131 31c10-8 24-7 28 1-9 0-18 4-22 13-4 10-5 26-7 41z';
    s += '<g class="ear ear-r">' +
      '<path class="b-line" d="' + earR + '"/>' +
      '<path fill="' + fur + '" d="' + earR + '"/>' +
      '<path fill="' + earIn + '" d="' + earRIn + '"/>' +
    '</g>';

    // Gövde + kafa tek siluet: önce kalın kontur, sonra dolgu (iç çizgi kalmasın)
    var blob = '';
    if (!head) {
      blob += '<ellipse cx="100" cy="207" rx="47" ry="38"/>' +
              '<ellipse cx="74" cy="238" rx="22" ry="11"/><ellipse cx="126" cy="238" rx="22" ry="11"/>';
    }
    blob += '<ellipse cx="100" cy="131" rx="71" ry="58"/>' +
            '<circle cx="36" cy="150" r="15"/><circle cx="164" cy="150" r="15"/>' +
            '<circle cx="93" cy="75" r="9"/><circle cx="106" cy="73" r="7"/>';
    s += '<g class="b-line">' + blob + '</g>';
    s += '<g fill="' + fur + '">' + blob + '</g>';

    if (!head) {
      // göbek ve ayak yastıkları
      s += '<ellipse fill="#FFFFFF" opacity=".85" cx="100" cy="212" rx="27" ry="23"/>';
      s += '<g class="b-pad"><ellipse cx="74" cy="240" rx="8" ry="5"/><circle cx="66" cy="233" r="2.6"/><circle cx="74" cy="231" r="2.6"/><circle cx="82" cy="233" r="2.6"/>' +
           '<ellipse cx="126" cy="240" rx="8" ry="5"/><circle cx="118" cy="233" r="2.6"/><circle cx="126" cy="231" r="2.6"/><circle cx="134" cy="233" r="2.6"/></g>';
    }

    // Perçem ve fiyonk
    s += '<path class="b-stroke" d="M95 80c2-6 8-8 11-4"/>';
    s += bow;

    // Allık (anime çizgileriyle)
    s += '<ellipse class="b-cheek" cx="54" cy="160" rx="15" ry="8.5"/><ellipse class="b-cheek" cx="146" cy="160" rx="15" ry="8.5"/>';
    s += '<path class="b-blush" d="M48 157l-3 5M55 156l-3 6M62 157l-3 5M140 157l-3 5M147 156l-3 6M154 157l-3 5"/>';

    // Gözler: imleci takip eder, göz kırpar
    s += '<g class="eyes">' +
      '<g class="eye-l"><ellipse fill="' + eyeG + '" cx="76" cy="140" rx="11.5" ry="13.5"/>' +
        '<ellipse class="b-shine" cx="80" cy="134" rx="4.8" ry="5.4"/><circle class="b-shine" cx="71.5" cy="146.5" r="2.2"/>' +
        '<path class="b-lash" d="M65 133c-3-1-6-1-8 1M65.5 137.5c-3 0-5.5 1-7 3"/></g>' +
      '<g class="eye-r"><ellipse fill="' + eyeG + '" cx="124" cy="140" rx="11.5" ry="13.5"/>' +
        '<ellipse class="b-shine" cx="128" cy="134" rx="4.8" ry="5.4"/><circle class="b-shine" cx="119.5" cy="146.5" r="2.2"/>' +
        '<path class="b-lash" d="M135 133c3-1 6-1 8 1M134.5 137.5c3 0 5.5 1 7 3"/></g>' +
    '</g>';

    // Burun (minik kalp) ve "ω" ağız
    s += '<path class="b-nose" d="M100 155c-3-1.6-5.4-3.6-5.4-5.6 0-1.6 1.3-2.6 2.8-2.6 1.1 0 2 .6 2.6 1.5.6-.9 1.5-1.5 2.6-1.5 1.5 0 2.8 1 2.8 2.6 0 2-2.4 4-5.4 5.6z"/>';
    s += '<path class="b-mouth" d="M100 155.5v2.5M100 158c-1.5 3.6-6 4.4-8.5 1.6M100 158c1.5 3.6 6 4.4 8.5 1.6"/>';

    if (!head) {
      if (heart) {
        s += '<path class="b-heart" d="M100 240c-32-18-40-36-31-48 7-9 22-7 31 5 9-12 24-14 31-5 9 12 1 30-31 48z"/>';
        s += '<path class="b-heart-shine" d="M78 198c3-4 9-5 12-2"/>';
        s += '<g class="b-line"><ellipse cx="74" cy="208" rx="12.5" ry="10.5"/><ellipse cx="126" cy="208" rx="12.5" ry="10.5"/></g>';
        s += '<g fill="' + fur + '"><ellipse cx="74" cy="208" rx="12.5" ry="10.5"/><ellipse cx="126" cy="208" rx="12.5" ry="10.5"/></g>';
        s += '<path class="b-toe" d="M70 213v3M76 213v3M122 213v3M128 213v3"/>';
      } else {
        s += '<g class="b-line"><ellipse cx="78" cy="199" rx="12.5" ry="10.5"/><ellipse cx="122" cy="199" rx="12.5" ry="10.5"/></g>';
        s += '<g fill="' + fur + '"><ellipse cx="78" cy="199" rx="12.5" ry="10.5"/><ellipse cx="122" cy="199" rx="12.5" ry="10.5"/></g>';
        s += '<path class="b-toe" d="M74 204v3M80 204v3M118 204v3M124 204v3"/>';
      }
    }
    return s + '</svg>';
  }

  function mountBunnies(root) {
    var slots = (root || document).querySelectorAll('[data-bunny]');
    for (var i = 0; i < slots.length; i++) {
      if (!slots[i].firstChild) slots[i].innerHTML = bunnySVG(slots[i].getAttribute('data-bunny'));
    }
  }

  function hop(el) {
    if (!el || reduceMotion) return;
    el.classList.remove('hop');
    void el.offsetWidth; // animasyonu yeniden başlat
    el.classList.add('hop');
  }

  /* ------------------------------------------------------------------
     Gözler imleci takip eder
  ------------------------------------------------------------------ */
  var mouseX = -1, mouseY = -1, eyesDirty = false;

  function updateEyes() {
    eyesDirty = false;
    var groups = document.querySelectorAll('.eyes');
    for (var i = 0; i < groups.length; i++) {
      var svg = groups[i].ownerSVGElement;
      var r = svg.getBoundingClientRect();
      if (r.width === 0 || r.bottom < 0 || r.top > window.innerHeight) continue;
      var vb = svg.viewBox.baseVal;
      var cx = r.left + r.width * ((100 - vb.x) / vb.width);
      var cy = r.top + r.height * ((140 - vb.y) / vb.height);
      var dx = mouseX - cx, dy = mouseY - cy;
      var dist = Math.sqrt(dx * dx + dy * dy) || 1;
      var k = Math.min(1, dist / 260) * 5;
      groups[i].style.transform = 'translate(' + (dx / dist * k).toFixed(2) + 'px,' + (dy / dist * k * 0.8).toFixed(2) + 'px)';
    }
  }

  /* ------------------------------------------------------------------
     Küçük kalp / yıldız parçacıkları
  ------------------------------------------------------------------ */
  var SPARK_CHARS = ['♥', '✦', '♡', '✧'];
  var SPARK_COLORS = ['#E8739B', '#8C6FC4', '#F2A9C1', '#C93F72'];
  var liveSparks = 0;

  function spark(x, y, dx, dy, size) {
    if (liveSparks > 40) return;
    var s = document.createElement('span');
    s.className = 'spark';
    s.textContent = SPARK_CHARS[(Math.random() * SPARK_CHARS.length) | 0];
    s.style.left = x + 'px';
    s.style.top = y + 'px';
    s.style.color = SPARK_COLORS[(Math.random() * SPARK_COLORS.length) | 0];
    s.style.fontSize = (size || rand(10, 16)) + 'px';
    s.style.setProperty('--dx', dx + 'px');
    s.style.setProperty('--dy', dy + 'px');
    liveSparks++;
    s.addEventListener('animationend', function () { s.remove(); liveSparks--; });
    document.body.appendChild(s);
  }

  function burst(el, count) {
    if (reduceMotion || !el) return;
    var r = el.getBoundingClientRect();
    var x = r.left + r.width / 2, y = r.top + r.height * 0.35;
    for (var i = 0; i < count; i++) {
      var a = (Math.PI * 2 * i) / count + rand(-0.3, 0.3);
      spark(x, y, Math.cos(a) * rand(50, 90), Math.sin(a) * rand(40, 80), rand(13, 20));
    }
  }

  var lastTrail = 0, trailCount = 0;
  function onPointerMove(e) {
    if (e.pointerType === 'touch') return;
    mouseX = e.clientX; mouseY = e.clientY;
    if (!eyesDirty) { eyesDirty = true; requestAnimationFrame(updateEyes); }
    if (reduceMotion) return;
    var now = performance.now();
    if (now - lastTrail < 75 || trailCount >= 12) return;
    lastTrail = now;
    trailCount++;
    spark(e.clientX + rand(-4, 4), e.clientY + rand(-4, 4), rand(-10, 10), rand(16, 30));
    setTimeout(function () { trailCount--; }, 900);
  }

  /* ------------------------------------------------------------------
     Arka planda uçuşan kalpler / yıldızlar
  ------------------------------------------------------------------ */
  function setupFloaters() {
    if (reduceMotion) return;
    var box = $('bgFloat');
    var chars = ['♥', '★', '✦', '♡'];
    var n = window.innerWidth < 700 ? 9 : 16;
    for (var i = 0; i < n; i++) {
      var s = document.createElement('span');
      s.textContent = chars[i % chars.length];
      s.style.left = (i / n * 100 + rand(0, 100 / n)).toFixed(1) + '%';
      s.style.fontSize = rand(12, 26).toFixed(0) + 'px';
      var d = rand(20, 36);
      s.style.animationDuration = d.toFixed(1) + 's';
      s.style.animationDelay = (-rand(0, d)).toFixed(1) + 's';
      box.appendChild(s);
    }
  }

  /* ------------------------------------------------------------------
     1. Açılış: zarf
  ------------------------------------------------------------------ */
  var opened = false;
  function setupIntro() {
    txt('introBubble', C.introText || 'Sana bir şey getirdim 💌');
    txt('introHint', C.introHint || 'Zarfa tıkla');
    var env = $('envelope');
    env.addEventListener('click', openEnvelope);
    setTimeout(function () { try { env.focus({ preventScroll: true }); } catch (e) { env.focus(); } }, 50);
  }

  function openEnvelope() {
    if (opened) return;
    opened = true;
    var env = $('envelope');
    Sound.unlock();
    Sound.envelope();
    env.classList.add('open');
    env.setAttribute('aria-label', 'Zarf açıldı');
    txt('introBubble', C.introOpening || 'Aç bakalım…');
    $('introHint').style.visibility = 'hidden';
    hop(document.querySelector('.intro-bunny .bunny-slot'));
    burst(env, 12);
    setTimeout(function () { burst(env, 16); }, 450);

    setTimeout(function () {
      var intro = $('intro');
      intro.classList.add('leaving');
      var site = $('site');
      site.removeAttribute('inert');
      site.classList.add('on');
      document.body.classList.remove('locked');
      window.scrollTo(0, 0);
      setTimeout(function () {
        intro.remove();
        $('secret').classList.add('show');
        document.dispatchEvent(new Event('tavsan-acildi'));
        startLetter();
      }, reduceMotion ? 50 : 650);
    }, reduceMotion ? 200 : 1500);
  }

  /* ------------------------------------------------------------------
     2. Mektup: daktilo efekti
  ------------------------------------------------------------------ */
  var letterDone = false, letterTimer = null, finishLetter = function () {};

  function setupLetter() {
    var full = (C.nickname ? C.nickname + ',\n\n' : '') + String(C.letter || '').trim();
    var typed = $('typed'), rest = $('rest'), paper = $('paper');
    rest.textContent = full;           // yer baştan ayrılsın, sayfa zıplamasın
    txt('letterFull', full);
    txt('paperSign', C.letterSign ? '— ' + C.letterSign : '');
    txt('paperSkip', C.letterSkipHint || '');
    txt('scrollHint', C.scrollHint || 'Aşağı kaydır');

    var i = 0;
    finishLetter = function () {
      if (letterDone) return;
      letterDone = true;
      clearTimeout(letterTimer);
      typed.textContent = full;
      rest.textContent = '';
      paper.classList.add('done');
      paper.removeAttribute('tabindex');
      $('scrollHint').classList.add('show');
      Sound.done();
      burst(paper.querySelector('.paper-sign'), 8);
    };

    paper.addEventListener('click', finishLetter);
    paper.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); finishLetter(); }
    });
    $('scrollHint').addEventListener('click', function () {
      $('notes').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    });

    startLetter = function () {
      if (reduceMotion || !full) { finishLetter(); return; }
      var base = Number(C.letterSpeed) || 24;
      var chars = Array.from(full);   // emojiler bölünmesin diye harf harf (kod noktası) ilerle
      (function step() {
        if (letterDone) return;
        if (i >= chars.length) { finishLetter(); return; }
        var ch = chars[i++];
        typed.textContent += ch;
        rest.textContent = chars.slice(i).join('');
        if (ch !== ' ' && ch !== '\n' && i % 2) Sound.tick();
        var wait = base;
        if ('.!?…'.indexOf(ch) > -1) wait = base * 9;
        else if (ch === ',') wait = base * 5;
        else if (ch === '\n') wait = base * 4;
        letterTimer = setTimeout(step, wait);
      })();
    };
  }
  var startLetter = function () {};

  /* ------------------------------------------------------------------
     3. "Canın sıkılınca bas": rastgele not (arka arkaya aynısı gelmez)
  ------------------------------------------------------------------ */
  function setupNotes() {
    var notes = (C.notes || []).filter(Boolean);
    txt('notesTitle', C.notesTitle);
    txt('notesSub', C.notesSub);
    txt('noteBtn', C.notesButton || 'Bana bir not ver');
    txt('bubble', C.notesFirstBubble || '');
    if (!notes.length) { $('notes').hidden = true; return; }

    var bag = [], last = -1;
    function next() {
      if (!bag.length) {
        for (var k = 0; k < notes.length; k++) bag.push(k);
        for (var j = bag.length - 1; j > 0; j--) {
          var r = (Math.random() * (j + 1)) | 0, t = bag[j]; bag[j] = bag[r]; bag[r] = t;
        }
        if (bag.length > 1 && bag[bag.length - 1] === last) { var tmp = bag[0]; bag[0] = bag[bag.length - 1]; bag[bag.length - 1] = tmp; }
      }
      last = bag.pop();
      return notes[last];
    }

    var bubble = $('bubble'), bunny = $('noteBunny');
    $('noteBtn').addEventListener('click', function () {
      setText(bubble, next());
      bubble.classList.remove('pop'); void bubble.offsetWidth; bubble.classList.add('pop');
      Sound.kalimba();
      hop(bunny);
      burst(bunny, 9);
    });
  }

  /* ------------------------------------------------------------------
     4. Kupon kitapçığı (localStorage'da saklanır)
  ------------------------------------------------------------------ */
  var STORE_KEY = 'tavsan-kuponlari-v2';
  function loadUsed() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveUsed(obj) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(obj)); } catch (e) { /* sessizce geç */ }
  }

  function tearPaths() {
    // koçan kesik çizgiden (x ≈ 100px) zikzak yırtılır
    var pts = [], n = 10;
    for (var k = 0; k <= n; k++) pts.push((k % 2 ? 105 : 96) + 'px ' + (k * 100 / n).toFixed(1) + '%');
    return {
      a: 'polygon(0 0, ' + pts.join(', ') + ', 0 100%)',
      b: 'polygon(' + pts.join(', ') + ', 100% 100%, 100% 0)'
    };
  }

  function setupCoupons() {
    var list = (C.coupons || []).filter(Boolean);
    if (!list.length) return;
    $('couponsSec').hidden = false;
    txt('couponsTitle', C.couponsTitle);
    txt('couponsSub', C.couponsSub);

    var used = loadUsed(), box = $('couponList'), tear = tearPaths();
    list.forEach(function (item) {
      var title = typeof item === 'string' ? item : (item.title || '');
      var kind = typeof item === 'string' ? '' : (item.text || '');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'coupon';
      btn.style.setProperty('--ca', tear.a);
      btn.style.setProperty('--cb', tear.b);

      var inner =
        '<span class="coupon-stub">' + bunnySVG('head') + '</span>' +
        '<span class="coupon-body"><span class="coupon-kind"></span><span class="coupon-title"></span></span>';
      btn.innerHTML =
        '<span class="half half-a">' + inner + '</span>' +
        '<span class="half half-b" aria-hidden="true">' + inner + '</span>' +
        '<span class="stamp" aria-hidden="true"></span>';
      var kinds = btn.querySelectorAll('.coupon-kind'), titles = btn.querySelectorAll('.coupon-title');
      for (var q = 0; q < 2; q++) { setText(kinds[q], kind); setText(titles[q], title); }
      btn.querySelector('.stamp').textContent = C.couponUsedLabel || 'Kullanıldı';

      function markUsed() {
        btn.classList.add('used');
        btn.setAttribute('aria-label', title + ' — ' + (C.couponUsedLabel || 'Kullanıldı'));
      }
      if (used[title]) markUsed();
      else btn.setAttribute('aria-label', title + ' kuponunu kullan');

      btn.addEventListener('click', function () {
        if (btn.classList.contains('used')) {
          btn.classList.remove('nope'); void btn.offsetWidth; btn.classList.add('nope');
          Sound.nope();
          return;
        }
        btn.classList.add('tearing');
        Sound.tear();
        setTimeout(function () {
          btn.classList.remove('tearing');
          markUsed();
          burst(btn, 12);
        }, reduceMotion ? 0 : 280);
        used[title] = Date.now();
        saveUsed(used);
      });
      box.appendChild(btn);
    });
  }

  /* ------------------------------------------------------------------
     5. Fotoğraflar + büyütme
  ------------------------------------------------------------------ */
  function mediaPath(folder, name) {
    name = String(name || '');
    return /[\/:]/.test(name) ? name : folder + '/' + name;
  }

  function setupPhotos() {
    var list = (C.photos || []).filter(Boolean);
    if (!list.length) return;
    txt('photosTitle', C.photosTitle);
    txt('photosSub', C.photosSub);
    var board = $('board'), sec = $('photosSec'), pending = list.length;

    function settled() {
      pending--;
      if (pending === 0 && !board.children.length) sec.hidden = true;
    }

    list.forEach(function (p, i) {
      if (typeof p === 'string') p = { src: p };
      var cap = p.caption || '';
      var li = document.createElement('li');
      li.className = 'pol-item';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'polaroid';
      btn.style.setProperty('--r', (((i * 37) % 11) - 5) * 1.1 + 'deg');
      li.style.setProperty('--y', (((i * 53) % 7) - 3) * 7 + 'px');
      btn.setAttribute('aria-label', 'Fotoğrafı büyüt' + (cap ? ': ' + cap : ''));
      btn.dataset.cap = cap;

      var tape = document.createElement('span');
      tape.className = 'tape';
      tape.style.setProperty('--t', (((i * 29) % 9) - 4) * 1.4 + 'deg');
      var wrap = document.createElement('span');
      wrap.className = 'pol-img';
      var img = document.createElement('img');
      img.alt = cap;
      img.decoding = 'async';
      img.addEventListener('load', function () {
        var ratio = img.naturalWidth / (img.naturalHeight || 1);
        if (ratio > 1.25) btn.classList.add('wide');        // yatay (oyun ekranları)
        else if (ratio < 0.7) btn.classList.add('tall');    // dik ekran görüntüleri
        sec.hidden = false;
        settled();
      });
      img.addEventListener('error', function () { li.remove(); settled(); });
      img.src = mediaPath('images', p.src);
      btn.dataset.src = img.src;
      var capEl = document.createElement('span');
      capEl.className = 'pol-cap';
      setText(capEl, cap);

      wrap.appendChild(img);
      btn.appendChild(tape); btn.appendChild(wrap); btn.appendChild(capEl);
      li.appendChild(btn);
      board.appendChild(li);
      btn.addEventListener('click', function () { openLightbox(btn); });
    });

    setupLightbox();
  }

  var lb, lbItems = [], lbIndex = 0, lbOpener = null;
  function setupLightbox() {
    lb = $('lightbox');
    $('lbClose').addEventListener('click', closeLightbox);
    $('lbPrev').addEventListener('click', function () { showLb(lbIndex - 1); });
    $('lbNext').addEventListener('click', function () { showLb(lbIndex + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLightbox(); });
  }
  function openLightbox(btn) {
    lbItems = Array.prototype.slice.call(document.querySelectorAll('#board .polaroid'));
    lbOpener = btn;
    lb.hidden = false;
    document.body.classList.add('locked');
    Sound.twinkle();
    var multi = lbItems.length > 1;
    $('lbPrev').hidden = !multi; $('lbNext').hidden = !multi;
    showLb(lbItems.indexOf(btn));
    $('lbClose').focus();
  }
  function showLb(i) {
    if (!lbItems.length) return;
    lbIndex = (i + lbItems.length) % lbItems.length;
    var it = lbItems[lbIndex];
    $('lbImg').src = it.dataset.src;
    $('lbImg').alt = it.dataset.cap || 'Fotoğraf';
    txt('lbCap', it.dataset.cap);
  }
  function closeLightbox() {
    if (!lb || lb.hidden) return;
    lb.hidden = true;
    document.body.classList.remove('locked');
    if (lbOpener) lbOpener.focus();
  }

  /* ------------------------------------------------------------------
     6. Video
  ------------------------------------------------------------------ */
  function setupVideo() {
    if (!C.video) return;
    var sec = $('videoSec'), v = $('video');
    txt('videoTitle', C.videoTitle);
    txt('videoSub', C.videoSub);
    if (!C.videoSub) $('videoSub').hidden = true;
    if (C.videoPoster) v.poster = mediaPath('images', C.videoPoster);
    v.addEventListener('error', function () { sec.hidden = true; });
    v.src = mediaPath('videos', C.video);
    sec.hidden = false;
  }

  /* ------------------------------------------------------------------
     7. Kapanış + WhatsApp
  ------------------------------------------------------------------ */
  function setupClosing() {
    txt('closingText', C.closing || 'Canın sıkılmasın, ben hep buradayım 🐰');
    txt('closingName', C.myName ? '— ' + C.myName : '');
    var num = String(C.whatsappNumber || '').replace(/\D/g, '');
    if (num.length === 11 && num.charAt(0) === '0') num = '9' + num;        // 05xx… → 905xx…
    else if (num.length === 10 && num.charAt(0) === '5') num = '90' + num;  // 5xx…  → 905xx…
    if (num.length < 10) return;
    var a = $('waBtn');
    a.textContent = C.whatsappButton || 'Bana yaz';
    a.href = 'https://wa.me/' + num + (C.whatsappText ? '?text=' + encodeURIComponent(C.whatsappText) : '');
    a.hidden = false;
  }

  /* ------------------------------------------------------------------
     Saklı tavşan: kalp yağmuru + gizli mesaj
  ------------------------------------------------------------------ */
  function setupSecret() {
    var modal = $('secretModal');
    txt('secretTitle', C.secretTitle || 'Beni buldun! 🐰');
    txt('secretMsg', C.secretMessage || '');
    txt('secretClose', C.secretClose || 'Kapat');
    $('secret').addEventListener('click', function () {
      Sound.unlock();
      Sound.chime();
      heartRain();
      modal.hidden = false;
      $('secretClose').focus();
    });
    $('secretClose').addEventListener('click', closeSecret);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeSecret(); });
  }
  function closeSecret() {
    var modal = $('secretModal');
    if (modal.hidden) return;
    modal.hidden = true;
    $('secret').focus();
  }
  function heartRain() {
    if (reduceMotion) return;
    var n = window.innerWidth < 700 ? 26 : 44;
    for (var i = 0; i < n; i++) {
      var h = document.createElement('span');
      h.className = 'rain';
      h.textContent = i % 5 === 0 ? '♡' : '♥';
      h.style.left = rand(0, 98).toFixed(1) + 'vw';
      h.style.fontSize = rand(14, 36).toFixed(0) + 'px';
      h.style.animationDuration = rand(2.6, 4.6).toFixed(2) + 's';
      h.style.animationDelay = rand(0, 1.6).toFixed(2) + 's';
      h.style.setProperty('--rot', rand(-220, 220).toFixed(0) + 'deg');
      h.addEventListener('animationend', function () { this.remove(); });
      document.body.appendChild(h);
    }
  }

  /* ------------------------------------------------------------------
     Klavye: Esc kapatır, oklar fotoğraf değiştirir
  ------------------------------------------------------------------ */
  function onKey(e) {
    var lbOpen = lb && !lb.hidden;
    if (e.key === 'Escape') {
      if (lbOpen) closeLightbox();
      else closeSecret();
      return;
    }
    if (lbOpen) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); showLb(lbIndex - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); showLb(lbIndex + 1); }
      else if (e.key === 'Tab') {   // odak büyütme penceresinin içinde kalsın
        var f = Array.prototype.filter.call(lb.querySelectorAll('button'), function (b) { return !b.hidden; });
        var first = f[0], lastB = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastB.focus(); }
        else if (!e.shiftKey && document.activeElement === lastB) { e.preventDefault(); first.focus(); }
      }
    }
  }

  /* ------------------------------------------------------------------
     8. Ortak not panosu (Firebase Firestore ya da deneme modu)
  ------------------------------------------------------------------ */
  function setupBoard() {
    var B = C.board;
    if (!B) return;
    var fb = B.firebase || {};
    var useFirebase = !!(fb.apiKey && fb.projectId);
    if (!useFirebase && !B.demo) return;   // kurulmadıysa pano görünmez

    var sec = $('boardSec'), wall = $('wall'), ta = $('boardText');
    var sendBtn = $('boardSend'), errEl = $('boardErr'), statusEl = $('boardStatus');
    sec.hidden = false;
    txt('boardTitle', B.title || 'Not panomuz');
    txt('boardSub', B.sub || '');
    ta.placeholder = B.placeholder || '';
    txt('boardSend', B.button || 'Panoya as');
    var names = { me: B.meName || 'Ben', you: B.youName || 'Sen' };

    // Kim yazıyor? (bu bilgisayar hatırlar)
    var WHO_KEY = 'tavsan-pano-kim', who = null;
    try { who = localStorage.getItem(WHO_KEY); } catch (e) {}
    var whoBtns = sec.querySelectorAll('.who-btn');
    Array.prototype.forEach.call(whoBtns, function (b) {
      setText(b, '🐰' + names[b.dataset.who]);
      b.addEventListener('click', function () {
        who = b.dataset.who;
        try { localStorage.setItem(WHO_KEY, who); } catch (e) {}
        paintWho();
        errEl.textContent = '';
        Sound.twinkle();
      });
    });
    function paintWho() {
      Array.prototype.forEach.call(whoBtns, function (b) {
        var on = b.dataset.who === who;
        b.classList.toggle('on', on);
        b.setAttribute('aria-checked', on ? 'true' : 'false');
      });
    }
    paintWho();

    ta.addEventListener('input', function () {
      $('boardCount').textContent = ta.value.length + ' / 300';
      errEl.textContent = '';
    });

    var fmt = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
    var known = null;

    function render(list) {
      var fresh = {};
      if (known) list.forEach(function (n) { if (!known[n.id]) fresh[n.id] = true; });
      known = {};
      list.forEach(function (n) { known[n.id] = true; });

      wall.textContent = '';
      if (!list.length) {
        var e = document.createElement('li');
        e.className = 'wall-empty';
        e.textContent = B.empty || '';
        wall.appendChild(e);
        return;
      }
      list.forEach(function (n, i) {
        var li = document.createElement('li');
        var side = n.who === 'you' ? 'you' : 'me';
        li.className = 'sticky ' + side + (fresh[n.id] ? ' fresh' : '');
        var h = 0;
        for (var k = 0; k < n.id.length; k++) h = (h * 31 + n.id.charCodeAt(k)) | 0;
        li.style.setProperty('--r', ((Math.abs(h) % 9) - 4) * 0.8 + 'deg');
        li.style.setProperty('--i', Math.min(i, 12));

        var head = document.createElement('p');
        head.className = 'sticky-who';
        setText(head, '🐰' + names[side]);
        var body = document.createElement('p');
        body.className = 'sticky-text';
        body.textContent = n.text;
        var time = document.createElement('p');
        time.className = 'sticky-time';
        time.textContent = n.date ? fmt.format(n.date) : '';
        var del = document.createElement('button');
        del.type = 'button';
        del.className = 'sticky-del';
        del.setAttribute('aria-label', 'Bu notu sil');
        del.textContent = '×';
        del.addEventListener('click', function () {
          if (!window.confirm('Bu notu silmek istiyor musun?')) return;
          backend.remove(n.id).catch(function () { statusEl.textContent = 'Not silinemedi. Biraz sonra tekrar dene.'; });
        });
        li.appendChild(del); li.appendChild(head); li.appendChild(body); li.appendChild(time);
        wall.appendChild(li);
        if (fresh[n.id]) setTimeout(function () { burst(li, 8); }, 250);
      });
    }

    var backend;
    if (useFirebase) {
      statusEl.textContent = 'Pano yükleniyor…';
      var V = '10.12.2', base = 'https://www.gstatic.com/firebasejs/' + V + '/';
      var ready = Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-firestore.js')]).then(function (m) {
        var appMod = m[0], fs = m[1];
        var app = appMod.initializeApp({ apiKey: fb.apiKey, authDomain: fb.authDomain, projectId: fb.projectId, appId: fb.appId });
        var db = fs.getFirestore(app);
        var col = fs.collection(db, 'notlar');
        fs.onSnapshot(fs.query(col, fs.orderBy('createdAt', 'desc'), fs.limit(120)), function (snap) {
          statusEl.textContent = '';
          render(snap.docs.map(function (d) {
            var x = d.data({ serverTimestamps: 'estimate' });
            return { id: d.id, who: x.who, text: x.text, date: x.createdAt && x.createdAt.toDate ? x.createdAt.toDate() : new Date() };
          }));
        }, function () {
          statusEl.textContent = 'Pano şu an yüklenemedi. İnternet bağlantını kontrol edip sayfayı yenile.';
        });
        return { fs: fs, db: db, col: col };
      });
      ready.catch(function () { statusEl.textContent = 'Pano şu an yüklenemedi. İnternet bağlantını kontrol edip sayfayı yenile.'; });
      backend = {
        add: function (n) { return ready.then(function (r) { return r.fs.addDoc(r.col, { who: n.who, text: n.text, createdAt: r.fs.serverTimestamp() }); }); },
        remove: function (id) { return ready.then(function (r) { return r.fs.deleteDoc(r.fs.doc(r.db, 'notlar', id)); }); }
      };
    } else {
      // Deneme modu: sadece bu tarayıcıda saklanır
      var DEMO = 'tavsan-pano-demo';
      var load = function () {
        try { return (JSON.parse(localStorage.getItem(DEMO) || '[]') || []).map(function (n) { n.date = new Date(n.t); return n; }); } catch (e) { return []; }
      };
      var save = function (list) { try { localStorage.setItem(DEMO, JSON.stringify(list)); } catch (e) {} };
      statusEl.textContent = 'Deneme modu: notlar sadece bu bilgisayarda saklanıyor.';
      backend = {
        add: function (n) {
          var list = load();
          list.unshift({ id: 'd' + Date.now(), who: n.who, text: n.text, t: Date.now() });
          save(list); render(load());
          return Promise.resolve();
        },
        remove: function (id) {
          save(load().filter(function (n) { return n.id !== id; })); render(load());
          return Promise.resolve();
        }
      };
      render(load());
    }

    var busy = false;
    sendBtn.addEventListener('click', function () {
      if (busy) return;
      var text = ta.value.trim();
      if (!who) { errEl.textContent = 'Önce kim yazdığını seç.'; return; }
      if (!text) { errEl.textContent = 'Önce bir şey yaz.'; ta.focus(); return; }
      busy = true;
      sendBtn.classList.add('sending');
      backend.add({ who: who, text: text.slice(0, 300) }).then(function () {
        ta.value = '';
        $('boardCount').textContent = '0 / 300';
        Sound.pin();
      }).catch(function () {
        errEl.textContent = 'Not asılamadı. İnternet bağlantını kontrol edip tekrar dene.';
      }).then(function () {
        busy = false;
        sendBtn.classList.remove('sending');
      });
    });
  }

  /* ------------------------------------------------------------------
     Ses düğmesi
  ------------------------------------------------------------------ */
  function setupSoundButton() {
    var b = $('soundBtn');
    function paint() {
      var on = Sound.isOn();
      b.firstChild.textContent = on ? '🔊' : '🔇';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.setAttribute('aria-label', on ? 'Sesi kapat' : 'Sesi aç');
      b.classList.toggle('muted', !on);
    }
    b.addEventListener('click', function () {
      Sound.set(!Sound.isOn());
      paint();
      if (Sound.isOn()) Sound.pop();
      b.classList.remove('wob'); void b.offsetWidth; b.classList.add('wob');
    });
    paint();
  }

  /* ------------------------------------------------------------------
     Tavşanlara dokununca: zıplar, kalp saçar, "boing"
  ------------------------------------------------------------------ */
  function setupBunnyPokes() {
    document.addEventListener('click', function (e) {
      var slot = e.target.closest && e.target.closest('.bunny-slot');
      if (slot && !slot.closest('#intro')) {
        hop(slot);
        loveFrom(slot, 5);
        Sound.hop();
        return;
      }
      // boş bir yere tıklanınca minik kalpler
      if (reduceMotion || !opened) return;
      if (e.target.closest('button, a, video, .paper, .lightbox, .modal, input, textarea, .compose, .sticky, .gift, .msg-pop')) return;
      for (var i = 0; i < 5; i++) {
        var a = rand(0, Math.PI * 2);
        spark(e.clientX, e.clientY, Math.cos(a) * rand(20, 45), Math.sin(a) * rand(20, 45) - 20, rand(12, 18));
      }
      Sound.blip();
    });
  }

  // tavşanın kafasından yukarı süzülen kalpler
  function loveFrom(el, n) {
    if (reduceMotion || !el) return;
    var r = el.getBoundingClientRect();
    for (var i = 0; i < n; i++) {
      (function (k) {
        setTimeout(function () {
          var s = document.createElement('span');
          s.className = 'love';
          s.textContent = k % 3 === 2 ? '✨' : '♥';
          s.style.left = (r.left + r.width * rand(0.3, 0.7)) + 'px';
          s.style.top = (r.top + r.height * 0.3) + 'px';
          s.style.fontSize = rand(14, 24) + 'px';
          s.style.setProperty('--sx', rand(-40, 40) + 'px');
          s.addEventListener('animationend', function () { s.remove(); });
          document.body.appendChild(s);
        }, k * 110);
      })(i);
    }
  }

  /* ------------------------------------------------------------------
     Tavşanlar kendi kendine yaşasın: arada zıplar, kalp çıkarır,
     kulak sallar. Sadece ekranda görünen tavşanlar.
  ------------------------------------------------------------------ */
  function setupIdleLife() {
    if (reduceMotion) return;
    setInterval(function () {
      if (document.hidden) return;
      var slots = Array.prototype.filter.call(document.querySelectorAll('.bunny-slot'), function (s) {
        var r = s.getBoundingClientRect();
        return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight;
      });
      if (!slots.length) return;
      var s = slots[(Math.random() * slots.length) | 0];
      var roll = Math.random();
      if (roll < 0.4) { hop(s); }
      else if (roll < 0.75) { loveFrom(s, 3); }
      else {
        s.classList.remove('ears-up'); void s.offsetWidth; s.classList.add('ears-up');
      }
    }, 3200);
  }

  /* ------------------------------------------------------------------
     Bölümlere girerken küçük sürprizler
  ------------------------------------------------------------------ */
  function setupReveals() {
    var secs = document.querySelectorAll('.sec:not(.letter)');
    if (reduceMotion || !('IntersectionObserver' in window)) return;
    Array.prototype.forEach.call(secs, function (sec) {
      sec.classList.add('pre');
      // kartlara sıra numarası ver (sırayla gelsinler)
      Array.prototype.forEach.call(sec.querySelectorAll('.coupon, .pol-item'), function (el, i) {
        el.style.setProperty('--i', i);
      });
    });
    function reveal(sec) {
        if (!sec.classList.contains('pre')) return;
        io.unobserve(sec);
        Array.prototype.forEach.call(sec.querySelectorAll('.coupon, .pol-item'), function (el, i) {
          el.style.setProperty('--i', i);
        });
        sec.classList.remove('pre');
        sec.classList.add('seen');
        var bunny = sec.querySelector('.bunny-slot');
        if (bunny) setTimeout(function () { hop(bunny); loveFrom(bunny, 4); }, 350);
        var h = sec.querySelector('h2, .closing-text');
        if (h) setTimeout(function () { burst(h, 8); }, 250);
        if (opened) Sound.twinkle();
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) reveal(en.target); });
    }, { threshold: 0.25 });
    Array.prototype.forEach.call(secs, function (s) { io.observe(s); });

    // Yedek: gözlemci bir sebeple çalışmazsa kaydırırken de kontrol et
    var lastCheck = 0;
    function check() {
      var now = Date.now();
      if (now - lastCheck < 150) return;
      lastCheck = now;
      Array.prototype.forEach.call(document.querySelectorAll('.sec.pre'), function (sec) {
        if (sec.hidden) return;
        var r = sec.getBoundingClientRect();
        if (r.top < window.innerHeight * 0.8 && r.bottom > 0) reveal(sec);
      });
    }
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
  }

  /* ------------------------------------------------------------------
     Başlat
  ------------------------------------------------------------------ */
  mountBunnies();
  setupFloaters();
  setupIntro();
  setupLetter();
  setupNotes();
  setupCoupons();
  setupPhotos();
  setupVideo();
  setupClosing();
  setupSecret();
  setupBoard();
  setupSoundButton();
  setupBunnyPokes();
  setupIdleLife();
  setupReveals();
  if (finePointer) window.addEventListener('pointermove', onPointerMove, { passive: true });
  document.addEventListener('keydown', onKey);

  // gift.js (karanlık sahne) bunları kullanır
  window.TAVSAN = { Sound: Sound, bunnySVG: bunnySVG, setText: setText, hop: hop, reduceMotion: reduceMotion };
})();
