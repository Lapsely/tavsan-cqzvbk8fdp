/* Yıldızların altında uzanan iki tavşan. Yazılar content.js dosyasındaki "gece" bölümünde.
   Çizim motoru gift.js'ten gelir (E). Birim: 1 = tavşan çiziminde 100 birim. */
(function () {
  'use strict';
  var C = (window.CONTENT || {}).gece, TV = window.TAVSAN;
  if (!C || !C.konusma || !TV) return;
  var PI = Math.PI, sin = Math.sin, cos = Math.cos, calm = TV.reduceMotion;

  /* "E: ..." erkek, "K: ..." kız, "(el ele)" gibi parantezler hareket, "Son yazı: ..." kapanış */
  function parse(text) {
    var out = { lines: [], end: '' };
    String(text).split(/\n/).forEach(function (l) {
      l = l.trim(); if (!l) return;
      var m = l.match(/^([EK])\s*:\s*(.+)$/i), e = l.match(/^son\s*yaz[ıi]\s*:\s*(.+)$/i), a = l.match(/^\((.+)\)$/);
      if (e) out.end = e[1];
      else if (m) out.lines.push({ who: m[1].toUpperCase(), text: m[2] });
      else if (a) out.lines.push({ act: a[1].toLocaleLowerCase('tr') });
      else if (out.lines.length && out.lines[out.lines.length - 1].text) out.lines[out.lines.length - 1].text += ' ' + l;
    });
    return out;
  }

  TV.gece = function (E) {
    var T = E.T, S = E.S, RX = E.RX, RY = E.RY, RZ = E.RZ, chain = E.chain, mix = E.mix, mix3 = E.mix3, mul3 = E.mul3, smooth = E.smooth, clamp = E.clamp, rr = E.rr, rnd = E.rnd, Geo = E.Geo;
    var Sound = TV.Sound, script = parse(C.konusma);
    var say = document.getElementById('geceSay'), sayText = say.firstElementChild;

    var BOOM = 5.6;                                // yıldızlar ayda birleşip patlayana kadar geçen süre
    var PITCH = .67, YAW = .94, GAP = .97;         // kameranın eğimi, battaniyenin dönüşü, iki tavşanın arası
    var geo = null, built = '', ready = null;

    /* ---------------- geometri ---------------- */
    // A'dan B'ye yuvarlak hatlı gövde; rf(t) yarıçap, e1 ve e2 yönlerinde k1/k2 ile ezilir
    function lathe(g, A, B, rf, k1, k2, ref, col, sp, sz, birth, dark) {
      var ax = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], L = Math.hypot(ax[0], ax[1], ax[2]); ax = mul3(ax, 1 / L);
      var d = ref[0] * ax[0] + ref[1] * ax[1] + ref[2] * ax[2];
      var e1 = [ref[0] - ax[0] * d, ref[1] - ax[1] * d, ref[2] - ax[2] * d], n = Math.hypot(e1[0], e1[1], e1[2]); e1 = mul3(e1, 1 / n);
      var e2 = [ax[1] * e1[2] - ax[2] * e1[1], ax[2] * e1[0] - ax[0] * e1[2], ax[0] * e1[1] - ax[1] * e1[0]];
      function P(t, a, m) {
        var r = rf(t) * m, c = cos(a) * r * k1, s = sin(a) * r * k2;
        return [0, 1, 2].map(function (i) { return A[i] + ax[i] * t * L + e1[i] * c + e2[i] * s; });
      }
      var t = 0, row = 0, th = 0;
      while (t < 1) {
        var r = rf(t), sl = (rf(Math.min(1, t + .01)) - r) / (.01 * L), cnt = Math.max(1, Math.round(2 * PI * r * (k1 + k2) / 2 / sp));
        for (var i = 0; i < cnt; i++) {
          var a = (i + (row % 2) * .5) / cnt * 2 * PI, q = Math.hypot(1, sl);
          var N = [0, 1, 2].map(function (j) { return (e1[j] * cos(a) / k1 + e2[j] * sin(a) / k2 - ax[j] * sl) / q; });
          g.dot(P(t, a, 1), col(P(t, a, 1), N, t), sz, birth());
        }
        for (var go = 0; go < sp && t < 1;) { var r0 = rf(t), t9 = t; th += .006; t = th >= PI ? 1 : .5 - .5 * cos(th); go += Math.hypot((t - t9) * L, rf(t) - r0); }
        row++;
      }
      g.dot(P(1, 0, 1), col(P(1, 0, 1), ax, 1), sz, birth());
      var nt = 14, na = 14;
      for (var j = 0; j < nt; j++) for (var k = 0; k < na; k++) {
        // uçlarda sık, ortada seyrek
        var t0 = .5 - .5 * cos(PI * j / nt), t1 = .5 - .5 * cos(PI * (j + 1) / nt), a0 = k / na * 2 * PI, a1 = (k + 1) / na * 2 * PI;
        [[t0, a0], [t1, a0], [t1, a1], [t0, a0], [t1, a1], [t0, a1]].forEach(function (v) { var p = P(v[0], v[1], .95); g.m.push(p[0], p[1], p[2], dark[0], dark[1], dark[2], 0, 0, .35, 0); });
      }
    }
    function pill(r, p) { return function (t) { var x = Math.abs(t * 2 - 1); return r * Math.pow(Math.max(0, 1 - Math.pow(x, p || 2)), 1 / (p || 2)); }; }

    function lumOf(c) { return (c[0] + c[1] + c[2]) / 3; }
    function lx(x) { return (x - 100) / 100; }
    function ly(y) { return (131 - y) / 100; }
    function dome(x, y) { var h = 1 - Math.pow((x - 100) / 77, 2) - Math.pow((y - 131) / 63, 2); return h > 0 ? Math.sqrt(h) * .44 : 0; }
    function furCol(boy, k) { return boy ? mix3([.34, .40, .74], [.86, .91, 1], k) : mix3([.78, .40, .58], [1, .95, .97], k); }

    function makeRabbit(boy, q) {
      var drop = boy ? '.b-bow,.b-lash' : '';
      return Promise.all(['', '.ear-l', '.ear-r', '.eyes'].map(function (k) { return E.layer(k, q, 'head', drop); })).then(function (L) {
        var g = {}; ['head', 'earL', 'earR', 'eyes', 'shine', 'lids', 'happy', 'blush', 'mouth', 'body', 'armIn', 'foot'].forEach(function (k) { g[k] = new Geo(); });
        var sz = q / 100 * 1.55, dk = boy ? [.035, .04, .085] : [.075, .032, .055];
        function X(x) { return boy ? 200 - x : x; }                    // erkeğin sarkık kulağı öbür tarafta
        function each(l, fn) { for (var j = 0; j < l.h; j++) for (var i = 0; i < l.w; i++) { var c = l.d[j * l.w + i]; if (c[3] > .45) fn((i + .5) * q, (j + .5) * q, c, j * l.w + i); } }
        function tint(c, k) {
          var sat = Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]);
          return mul3(mix3(furCol(boy, mix(.35, 1, k)), sat > .24 ? mix3([lumOf(c), lumOf(c), lumOf(c)], c, 1.35).map(function (v) { return clamp(v, 0, 1); }) : c, smooth(.10, .24, sat)), mix(.80, 1.12, k));
        }
        function quad(to, x, y, z, b, px, py) {
          var h = q / 2 + .05;
          [[-h, -h], [h, -h], [h, h], [-h, -h], [h, h], [-h, h]].forEach(function (d) {
            to.m.push(lx(X(x + d[0])) - px, ly(y + d[1]) - py, z(x + d[0], y + d[1]) - .035, dk[0], dk[1], dk[2], 0, 0, b, 0);
          });
        }
        var eye = {};
        each(L[3], function (x, y, c, n) { eye[n] = 1; });
        each(L[0], function (x, y, c, n) {
          var sat = Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]), bow = !boy && y < 112 && x < 98 && sat > .2, z = dome(x, y) + (bow ? .10 : 0), k = bow ? .8 : smooth(.0, .30, z), P = [lx(X(x)), ly(y), z], col = tint(c, k), b = .1 + rnd() * .75;
          if (eye[n]) { g.lids.dot(P, mul3(col, .82), sz, 0); g.happy.dot(P, mul3(col, .9), sz, 0); } else g.head.dot(P, col, sz, b);
          quad(g.head, x, y, dome, .5, 0, 0);
          var ch = Math.min(Math.hypot((x - 54) / 15, (y - 160) / 9), Math.hypot((x - 146) / 15, (y - 160) / 9));
          if (ch < 1.15) g.blush.dot([P[0], P[1], z + .012], mul3([1, .30, .50], 1.1 - ch * .4), sz * 1.1, 0);
        });
        [[1, 'earL', 78], [2, 'earR', 124]].forEach(function (e) {
          each(L[e[0]], function (x, y, c, n) {
            if (L[0].d[n][3] > .45) return;
            var b = .1 + rnd() * .75;
            g[e[1]].dot([lx(X(x)) - lx(X(e[2])), ly(y) - ly(94), 0], tint(c, .72), sz, b);
            quad(g[e[1]], x, y, function () { return 0; }, .5, lx(X(e[2])), ly(94));
          });
        });
        each(L[3], function (x, y, c) {
          var lum = (c[0] + c[1] + c[2]) / 3, P = [lx(X(x)), ly(y) - ly(140), dome(x, y) + .015];
          if (lum > .62) g.shine.dot(P, [1, 1, 1], sz * 1.05, 0, E.DOT);
          else g.eyes.dot(P, boy ? mix3([.03, .04, .16], [.22, .36, .88], smooth(134, 154, y)) : mix3([.09, .03, .15], [.52, .26, .72], smooth(135, 154, y)), sz, 0);
        });
        [76, 124].forEach(function (cx) {
          for (var i = 0; i <= 16; i++) {
            var u = i / 16 * 2 - 1, x = cx + u * 13, c = boy ? [.30, .30, .62] : [.78, .22, .48];
            g.lids.dot([lx(x), ly(143 + 5 * (1 - u * u)), dome(x, 143) + .03], c, sz * .95, 0, E.DOT);
            g.happy.dot([lx(x), ly(145 - 9 * (1 - u * u)), dome(x, 141) + .03], c, sz * 1.05, 0, E.DOT);
          }
        });
        for (var i = 0; i < 46; i++) { var a = i * 2.4, r = Math.sqrt(i / 46); g.mouth.dot([cos(a) * r * .055, sin(a) * r * .06, 0], r > .75 ? [.45, .10, .24] : [.95, .25, .42], sz * .8, 0, E.DOT); }

        /* gövde: x sağ, y başa doğru, z göğe doğru */
        var sp = q / 100 * 1.12, b = function () { return .1 + rnd() * .75; };
        function fur(p, N) {
          var l = clamp(.42 + .50 * N[2] + (-.15) * N[0] - .12 * N[1], 0, 1);
          return mul3(furCol(boy, smooth(.1, .85, l)), mix(.40, .92, l));
        }
        lathe(g.body, [0, -1.36, .30], [0, -.30, .30], pill(.43), 1, .70, [1, 0, 0], fur, sp, sz, b, dk);
        [-1, 1].forEach(function (s) { lathe(g.body, [s * .19, -1.12, .20], [s * .33, -1.82, .17], pill(.165, 3), 1, 1, [1, 0, 0], fur, sp, sz, b, dk); });
        if (boy) {                                                     // bir kolu başının altında
          lathe(g.body, [-.28, -.52, .22], [-.95, -.22, .20], pill(.13, 3), 1, 1, [0, 0, 1], fur, sp, sz, b, dk);
          lathe(g.body, [-.93, -.32, .20], [-.62, .20, .16], pill(.13, 3), 1, 1, [0, 0, 1], fur, sp, sz, b, dk);
        } else lathe(g.body, [.42, -.56, .34], [.10, -.84, .64], pill(.115, 3), 1, 1, [0, 0, 1], fur, sp, sz, b, dk);   // eli göğsünde
        lathe(g.armIn, [0, -.08, 0], [0, .76, 0], pill(.125, 3.4), 1, 1, [1, 0, 0], fur, sp, sz, b, dk);
        // ayak: taban +z'ye bakar
        lathe(g.foot, [0, 0, 0], [0, .47, 0], pill(.18, 2.2), 1, .62, [1, 0, 0], function (p, N) {
          var on = N[2] * 1 > .25 || p[2] > .05, u = p[0], v = p[1];
          var pad = Math.hypot(u / .088, (v - .15) / .075) < 1 || [[-.075, .29], [0, .345], [.075, .29]].some(function (c) { return Math.hypot(u - c[0], v - c[1]) < .034; });
          var k = clamp(.55 + .35 * N[1] + .3 * Math.abs(N[2]), 0, 1);
          return on && p[2] > 0 && pad ? [1, .45, .64] : mul3(furCol(boy, k), mix(.5, 1, k));
        }, sp * .82, sz * .85, b, dk);
        var o = {}; Object.keys(g).forEach(function (k) { o[k] = E.bake(g[k]); });
        o.px = [lx(X(78)), lx(X(124))]; return o;
      });
    }

    function makeWorld(asp, phone, s) {
      var o = {}, sp = phone ? .042 : .030, i, j;
      E.reseed(77);
      /* battaniye (tavşanlarla aynı eksende) */
      var bl = new Geo(), X0 = 1.90, Y0 = 1.22, Y1 = -2.24;
      function ao(x, y) {                                              // tavşanların altındaki gölge
        var m = 9; [-GAP, GAP].forEach(function (c) { m = Math.min(m, Math.hypot(x - c, y) - .62, Math.hypot((x - c) * 1.1, Math.max(0, Math.abs(y + 1.05) - .75)) - .34); });
        return mix(.30, 1, smooth(-.05, .42, m));
      }
      bl.surf(function (u, v) { var x = mix(-X0, X0, u), y = mix(Y0, Y1, v); return [x, y, .018 * sin(x * 3.1 + y * 2.3) + .012 * sin(y * 5)]; }, Math.round(2 * X0 / sp), Math.round((Y0 - Y1) / sp), function (u, v) {
        var x = mix(-X0, X0, u), y = mix(Y0, Y1, v), e = Math.min(u, 1 - u) * 2 * X0, f = Math.min(v, 1 - v) * (Y0 - Y1);
        if (Math.min(e, f) < .055) return [1, .52, .70];
        if (Math.min(e, f) > .10 && Math.min(e, f) < .14) return [.62, .34, .52];
        var ck = (Math.floor(u * 8) + Math.floor(v * 7.4)) % 2;
        return mul3(ck ? [.50, .23, .42] : [.30, .15, .34], ao(x, y) * rr(.85, 1.1));
      }, sp * 1.5, function (u, v) { return (u + v) * .42 + rnd() * .1; }, [.040, .014, .040], 20, 18);
      o.blanket = E.bake(bl);

      /* tepe ve çimen: dünya ekseninde (y yukarı), battaniyenin yeri boş */
      var zf = .96 / s, zn = 1.35 / s, xw = asp * 1.45 / s, gm = new Geo(), gr = new Geo(), cy = cos(YAW), sy = sin(YAW), K = .37;
      function crest(x) { return -zf * (1 - .16 * Math.pow(x / xw, 2) + .035 * sin(x * 2.2 + 1)); }
      function ground(x, z) { return -.012; }
      var nx = 28, nz = 10;
      for (i = 0; i < nx; i++) for (j = 0; j < nz; j++) {
        [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].forEach(function (d) {
          var x = mix(-xw, xw, (i + d[0]) / nx), v = (j + d[1]) / nz, z = mix(crest(x), zn, v), k = 1 - v;
          gm.m.push(x, ground(x, z), z, mix(.012, .030, k), mix(.028, .040, k), mix(.036, .082, k), 0, 0, .3, 0);
        });
      }
      gm.dot([0, -9, 0], [0, 0, 0], .001, 0);
      function onBl(x, z) {                                            // dünya -> battaniye
        var X = (x * cy - z * sy) / K, Z = (x * sy + z * cy) / K, y = -Z; return Math.abs(X) < X0 + .06 && y < Y0 + .06 && y > Y1 - .06;
      }
      var cnt = Math.round((phone ? 1100 : 2300) * clamp(asp / 1.6, .7, 1.4));
      for (i = 0; i < cnt; i++) {
        var gx = rr(-xw, xw), cz = crest(gx), gz = i < cnt * .16 ? cz + rr(0, .04) : mix(cz, zn, Math.pow(rnd(), .85));
        if (onBl(gx, gz)) continue;
        var near = onBl(gx, gz - .16) || onBl(gx - .1, gz - .1), h = rr(.06, .20) * (near ? .5 : 1), ln = rr(-.06, .06), m = Math.max(3, Math.round(h / .0125)), far = (gz - cz) / (zn - cz);
        for (j = 0; j < m; j++) { var kj = j / m; gr.dot([gx + ln * kj * kj, h * kj, gz], mul3(mix3([.12, .30, .36], [.16, .54, .36], far), (.42 + kj * 1.0)), .0165 * (1.1 - kj * .5), clamp((gx / xw + 1) * .3 + kj * .3 + rnd() * .1, 0, .95)); }
        if (rnd() < .05) gr.dot([gx + ln, h + .008, gz], [[1, .55, .75], [.80, .70, 1], [1, .88, .94]][(rnd() * 3) | 0], .032, .95, rnd() < .6 ? E.HEART : E.DOT);
      }
      o.hill = E.bake(gm); o.grass = E.bake(gr);

      /* gökyüzü: uzakta (z = -1.6) */
      var st = new Geo(), Z = -1.6, w = (4 - Z) / 4;
      for (i = 0; i < (phone ? 260 : 560); i++) {
        var band = rnd() < .45, sx = rr(-asp, asp) * w * 1.12, syy = band ? .62 + sx * .20 + (rnd() + rnd() - 1) * .34 : rr(-.1, 1.9) * w;
        st.dot([sx, syy, Z], mul3([[1, 1, 1], [1, .82, .90], [.80, .84, 1]][(rnd() * 3) | 0], rr(.25, .9)), rr(.006, .014), rnd() * .9, E.DOT);
      }
      o.stars = E.bake(st);
      /* ay: kelimelerden hilal */
      var mo = new Geo(), ms = .021;
      for (var y = -.2; y <= .2; y += ms) for (var x = -.2; x <= .2; x += ms) {
        var d1 = Math.hypot(x, y), d2 = Math.hypot(x - .085, y - .04);
        if (d1 < .19 && d2 > .158) mo.dot([x, y, 0], mul3([1, .92, .70], mix(.75, 1.05, smooth(.158, .22, d2))), ms * 1.5, clamp((y + .2) * 2 + rnd() * .15, 0, .95));
      }
      o.moon = E.bake(mo);
      /* kayan yıldız: baş +x'te, kuyruğu kelimeler */
      var me = new Geo(), n = 34;
      for (i = 0; i < n; i++) { var k = i / (n - 1); me.dot([(k - 1) * .82, 0, 0], mul3([1, .90, .96], Math.pow(k, 1.6)), mix(.012, .036, k), 0); }
      me.dot([.02, 0, .01], [1.3, 1.25, 1.3], .10, 0, E.STAR);
      o.meteor = E.bake(me);
      /* yıldızların çizdiği kalbin ince çizgisi */
      var hl = new Geo();
      for (i = 0; i < 200; i++) { var p = heart(i / 200); hl.dot([p[0], p[1], 0], [1, .62, .80], .011, i / 200 * .95, E.DOT); }
      o.line = E.bake(hl);
      var ri = new Geo();                                              // patlama halkası
      for (i = 0; i < 260; i++) { var ra = i / 260 * 2 * PI, rq = 1 + rr(-.03, .03); ri.dot([cos(ra) * rq, sin(ra) * rq, 0], mix3([1, .75, .88], [.85, .80, 1], rnd()), .030, 0); }
      o.ring = E.bake(ri);
      return o;
    }
    function heart(u) { var a = u * 2 * PI; return [16 * Math.pow(sin(a), 3) / 58, (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)) / 58]; }

    /* parlayan büyük yıldızlar ve ateş böcekleri: her karede güncellenir */
    var NB = 44, NF = 22, dyn = null;
    function makeDyn(asp) {
      var gl = E.gl();
      if (!dyn) { dyn = { data: new Float32Array((NB + NF) * 10), g: { pb: gl.createBuffer(), pn: NB + NF, mb: null } }; gl.bindBuffer(gl.ARRAY_BUFFER, dyn.g.pb); gl.bufferData(gl.ARRAY_BUFFER, dyn.data, gl.DYNAMIC_DRAW); }
      E.reseed(23); dyn.b = []; dyn.f = [];
      for (var i = 0; i < NB; i++) {
        var x, y, tries = 0;
        do { x = rr(-asp, asp) * 1.36; y = rr(.32, 1.36); } while (tries++ < 40 && dyn.b.some(function (o) { return Math.hypot(o.x - x, o.y - y) < .17; }));
        dyn.b.push({ x: x, y: y, s: rr(.028, .070), p: rr(0, 6), at: rr(0, 3) });
      }
      for (i = 0; i < NF; i++) dyn.f.push({ x: (i % 2 ? 1 : -1) * rr(.42, 1) * asp, y: rr(-.85, .05), z: rr(-.3, .5), p: rr(0, 6), q: rr(.2, .5) });
    }

    /* ---------------- akış ---------------- */
    var st = null;
    function begin(ok) {
      hide();
      st = { t: 0, i: -1, who: '', chars: [], ci: 0, next: 0, typing: false, hands: -1, end: -1, blush: 0, happy: 0, met: -1, metN: 0, awake: -1, look: 0, laugh: 0, puff: 0, gone: {} };
      var asp = E.asp(), phone = E.phone(), key = Math.round(asp * 20) + '';
      if (!ok) { E.after(2, next); return Promise.resolve(); }
      E.makeSparks();
      if (built !== key || !geo) {
        built = key;
        E.reseed(5);
        var world = makeWorld(asp, phone, scaleOf());
        ready = geo ? Promise.resolve([geo.b, geo.g]) : Promise.all([makeRabbit(true, phone ? 3 : 2.25), makeRabbit(false, phone ? 3 : 2.25)]);
        ready = ready.then(function (r) { geo = world; geo.b = r[0]; geo.g = r[1]; });
      }
      return ready.then(function () {
        makeDyn(asp);
        E.after(3.0, E.songBegin);                    // yıldızlar yanarken
        E.after(5.2, function () { meteor(); });
        E.after(14.2, function () { st.awake = E.clock(); Sound.twinkle(); });      // gözlerini açarlar
        E.after(16.2, next);
      });
    }
    function meteor() { st.met = E.clock(); st.metN++; Sound.twinkle(); }

    function next() {
      st.i++;
      var l = script.lines[st.i];
      if (!l) { finale(); return; }
      if (l.act) { act(l.act); return; }
      var swap = st.who && st.who !== l.who;
      say.classList.remove('on');
      E.after(st.who ? .38 : 0, function () {
        st.who = l.who; st.happy = 0;
        say.classList.toggle('kiz', l.who === 'K');
        st.chars = E.buildText(sayText, l.text); st.ci = 0; st.typing = false;
        place(); void say.offsetWidth; say.classList.add('on'); Sound.hop();
        E.after(.45, function () { st.typing = true; st.next = E.clock(); });
      });
      if (swap) st.look = E.clock();
    }
    function lineDone() {
      st.typing = false; Sound.done();
      var l = script.lines[st.i];
      if (/[🙈☺️😊🥰😳]/u.test(l.text)) st.blushAt = E.clock();
      if (l.who === 'K') puff('g', 2); else if (Math.random() < .5) puff('b', 1);
      E.after((Number(C.wait) || 1.5) + st.chars.length * .03, next);      // okuyacak kadar bekler, dokunmadan sıradakine geçer
    }
    function act(a) {
      say.classList.remove('on'); var d = 1.6;
      if (/el ele|elini tut/.test(a)) { hold(); d = 4.2; }
      else if (/yıldız/.test(a)) { meteor(); d = 2.4; }
      else if (/kızar|utan/.test(a)) { st.blushAt = E.clock(); puff('g', 3); }
      else if (/gül|kıkır/.test(a)) { st.happy = E.clock(); puff('g', 2); puff('b', 2); d = 2; }
      st.who = '';
      E.after(d, next);
    }
    function hold() {
      if (st.hands >= 0) return;
      st.hands = E.clock();
      E.after(2.05, function () {
        st.blushAt = E.clock() + .2;
        var p = E.apply(M.G, [0, -.98, .3]);
        E.burst([p[0], p[1], p[2] + .1], 46, .75, [1, .55, .75], .05); [784, 988, 1319].forEach(function (f, i) { Sound.bell(f, i * .12, .06); });
      });
    }
    function finale() {
      var t = st.hands < 0 ? 3.2 : .2;
      hold(); say.classList.remove('on'); st.who = '';
      E.after(t, function () {
        st.end = E.clock(); E.setScene('gece-son');
        E.after(BOOM, function () {
          var c = [0, heartY(), .1];
          [[1, .95, 1], [1, .62, .80], [.80, .72, 1], [1, .88, .62]].forEach(function (col, i) { E.burst(c, 170, 1.2 + i * 1.0, col, .080); });
          Sound.noise(0, 1.8, .10, 1400, 90, .6); [523, 784, 988, 1175, 1568, 2093].forEach(function (f, i) { Sound.bell(f, .1 + i * .11, .07); });
        });
        // ardından havai fişekler: önce sık, yazı çıkarken seyrek
        [.7, 1.0, 1.35, 1.7, 2.1, 2.5, 3.0, 3.7, 4.6, 5.8, 7.2, 8.8, 10.6].forEach(function (d, i) {
          E.after(BOOM + d, function () {
            var col = [[1, .62, .80], [.80, .74, 1], [1, .88, .62], [.66, .86, 1]][i % 4], p = [(i % 2 ? 1 : -1) * E.rand(.38, .85) * E.asp(), E.rand(.42, .86), -.3];
            E.burst(p, 70, 1.15, col, .055); E.burst(p, 26, .45, [1, 1, 1], .040); Sound.bell([784, 988, 1175, 1568][i % 4], 0, .04);
          });
        });
        E.after(BOOM + 3.6, function () { E.writeWish(script.end || C.sonYazi || '', 'gece-son'); });
      });
    }
    function puff(k, n) {                               // başından süzülen minik kalpler
      if (!M[k]) return;
      for (var i = 0; i < n * 3; i++) (function (i) {
        E.after(i * .16, function () { var p = E.apply(M[k], [E.rand(-.3, .3), .55, .35]); E.spark(p, [E.rand(-.05, .05), E.rand(.12, .24), .05], E.rand(1.4, 2.2), E.rand(.04, .062), [1, .50, .70], E.HEART); });
      })(i);
    }
    function hide() { say.classList.remove('on'); st = null; }

    /* ---------------- kare ---------------- */
    var M = {};
    function scaleOf() { return Math.min(.86, E.asp() * (E.phone() ? .98 : .62)); }
    function heartY() { return E.phone() ? .50 : .60; }
    function pose() {
      var t = E.clock(), idle = calm ? 0 : 1, m = E.mouse(), s = scaleOf(), phone = E.phone();
      var fin = st.end < 0 ? 0 : smooth(0, 3.5, t - st.end);
      var pan = calm ? 0 : -1.25 * (1 - smooth(3.4, 9.2, t));          // önce gökyüzü, sonra yavaşça tavşanlara iner
      pan -= fin * .07;
      var O = chain(RY((m[0] * .055 + sin(t * .23) * .018) * idle), RX((-m[1] * .03) * idle));
      M.sky = chain(RY(m[0] * .02 * idle), T(0, pan * .30, 0)); M.pan = pan; M.fin = fin;
      M.V = chain(O, T(phone ? -.06 : -.12, (phone ? -.30 : -.285) + pan, 0), RX(PITCH), S(s));
      M.G = chain(M.V, RY(YAW), RX(-PI / 2), S(.37));
      ['b', 'g'].forEach(function (k) {
        var boy = k === 'b', cx = boy ? -GAP : GAP, d = boy ? 1 : -1, other = boy ? 'K' : 'E', me = boy ? 'E' : 'K';
        var p = E.apply(M.G, [cx, 0, .36]);
        var near = st.hands < 0 ? 0 : smooth(.4, 2.4, t - st.hands), talk = st.typing && st.who === me ? 1 : 0;
        var lk = M['l' + k] || 0, want = (st.who ? (st.who === other ? 1 : .55) : 0) * (1 - fin) + near * .35 * (1 - fin);
        lk += (want - lk) * Math.min(1, E.dt() * 2.6); M['l' + k] = lk;                    // konuşana döner
        var nod = talk * sin(t * 9) * .018 + sin(t * 1.1 + (boy ? 0 : 1.7)) * .012;
        M[k] = chain(T(p[0], p[1], p[2]), RX(-.27 - fin * .10 + nod * idle), RZ(.64 - d * lk * .10 - d * near * .05 + sin(t * .7 + d) * .012 * idle), RY(d * lk * .34), S(.37 * s * (boy ? 1.03 : .97)));
        M['x' + k] = chain(M.G, T(cx, 0, 0));
      });
    }
    function place() {                                  // konuşma balonu konuşanın kulağının ucunda
      if (!M.b || !st || !st.who) return;
      var boy = st.who === 'E', p = E.apply(M[boy ? 'b' : 'g'], boy ? [-.42, 1.05, 0] : [.62, .80, 0]), q = E.project(p[0], p[1], p[2]), W = window.innerWidth;
      if (E.phone()) {
        var top = E.apply(M.g, [0, 1.35, 0]), y = E.project(top[0], top[1], top[2])[1];
        say.style.left = '50%'; say.style.translate = '-50% -100%'; say.style.top = Math.max(say.offsetHeight + 70, y - 14) + 'px';
      } else {
        var w = say.offsetWidth;
        say.style.left = (boy ? Math.max(16, q[0] - w - 6) : Math.min(W - w - 16, q[0] + 6)) + 'px'; say.style.translate = '0 -100%';
        say.style.top = Math.max(say.offsetHeight + 16, q[1]) + 'px';
      }
    }
    function step() {
      if (!st) return;
      pose(); place();
      if (st.typing) {
        var sp = (Number(C.speed) || 42) / 1000, n = 0, t = E.clock();
        while (st.typing && t >= st.next && n++ < 4) {
          if (st.ci >= st.chars.length) { lineDone(); return; }
          var c = st.chars[st.ci++]; c.el.classList.add('on'); if (st.ci % 2) Sound.tick(); st.next += sp * c.hold;
        }
      }
    }

    function render(dt) {
      var list = [], t = E.clock(), idle = calm ? 0 : 1, asp = E.asp(), phone = E.phone();
      if (!st || !geo || !dyn || !M.V) { E.draw([]); return; }
      var fin = M.fin, fe = st.end < 0 ? -1 : t - st.end, pl = fe < 0 ? 1 : 1 + .10 * Math.exp(-Math.pow((fe - BOOM - 3.3) / .5, 2)) + .025 * sin(t * 2.2) * smooth(BOOM + 3, BOOM + 5, fe);
      var gather = fe < 0 ? 0 : smooth(.2, BOOM - .5, fe), post = fe - BOOM, flash = post < 0 ? 0 : Math.exp(-post * 1.9), back = post < 0 ? 0 : 1 - Math.pow(1 - clamp(post / 2.6, 0, 1), 3);
      var charge = post < 0 ? gather * gather : 0, litUp = 1 + charge * .35 + flash * .9;
      E.look(1.05 + charge * .35 + flash * 1.1, (fe < 0 ? smooth(4, 10, t) * .35 : .35 + charge * 2.2 + flash * 13), fe < 0 ? .42 : mix(.42, (heartY() + 1) / 2, gather), smooth(.8, 4, t), M.pan);

      /* yıldızlar: sonda ayın çevresinde dönerek ona akar, patlayınca geri saçılır */
      var mk = phone ? .72 : 1, mx = mix(-asp * (phone ? .62 : .80), 0, smooth(0, BOOM * .75, fe)), my = mix(.74, heartY() - M.pan * .3, smooth(0, BOOM * .75, fe));
      var cen = [mx, my + M.pan * .3, 0], pull = post < 0 ? Math.pow(gather, 1.6) : 1 - back, k0 = Math.max(.001, 1 - pull);
      list.push({ g: geo.stars, M: fe < 0 ? M.sky : chain(T(cen[0] * pull, cen[1] * pull, 0), RZ(post < 0 ? pull * 1.5 : 0), S(k0), M.sky), grow: t < 1.4 ? 0 : (t - 1.4) / 4, bright: (1 + charge * 2.2 + flash * 1.5) });
      if (post < .5) {
        var shake = charge * charge * .012 * idle, sq = post < 0 ? 1 + charge * .30 - .75 * smooth(BOOM - .35, BOOM, fe) : 1 + post * 2.5;
        list.push({ g: geo.moon, M: chain(M.sky, T(mx + sin(t * 47) * shake, my + cos(t * 41) * shake, 0), RZ(-.12 + .02 * sin(t * .4) * idle), S(mk * sq)), grow: (t - 2.6) / 3.2, bright: 1.05 + charge * 2.4, fade: post < 0 ? 1 : 1 - post * 2, scatter: post < 0 ? 0 : post * 2 });
      }
      if (post >= 0 && post < 2.6 && !calm) [0, .28].forEach(function (d, i) { var q = post - d; if (q > 0) list.push({ g: geo.ring, M: chain(T(0, heartY(), -.1), RZ(i + q * .3), S(.05 + (1 - Math.exp(-q * 1.7)) * (2.4 - i * .7))), fade: 1 - smooth(.5, 1.9, q), bright: 1.4 - i * .4 }); });

      /* kayan yıldız */
      if (!calm && st.met < 0 && t > 20 && fe < 0 && Math.random() < dt / 9) meteor();
      if (st.met >= 0) {
        var k = (t - st.met) / 1.9;
        if (k > 1) st.met = -1;
        else {
          var dirn = st.metN % 2 ? 1 : -1, x = mix(-.55, .75, k) * asp * dirn, y = mix(.98, .52, k), a = Math.atan2(-.46, 1.3 * asp);
          var Q = chain(M.sky, T(x, y, -.2), dirn > 0 ? RZ(a) : RZ(PI - a), S(phone ? .7 : 1));
          list.push({ g: geo.meteor, M: Q, fade: smooth(0, .18, k) * (1 - smooth(.65, 1, k)), bright: 1.2 });
          var sp = E.apply(Q, [0, 0, 0]); if (Math.random() < dt * 60) E.spark(sp, [E.rand(-.05, .05), E.rand(-.08, .04), 0], E.rand(.6, 1.3), E.rand(.02, .04), [1, .85, .93]);
        }
      }

      /* büyük yıldızlar: sonda uçup kalp olurlar */
      dyn.b.forEach(function (o, i) {
        var on = smooth(1.4 + o.at, 2.4 + o.at, t), tw = .72 + .28 * sin(t * (1.1 + o.p * .2) + o.p * 7) * idle, X = o.x, Y = o.y + M.pan * .3 * 1.4, Z = -1.55, sz = o.s;
        if (fe >= 0) {
          var f, h = heart(i / NB), hs = pl * (phone ? .8 : 1);
          if (post < 0) {                              // döne döne aya akar, yaklaştıkça parlar
            f = clamp((fe - .15 - (i % 11) * .16) / (BOOM - 2.1), 0, 1); f = f * f * (3 - 2 * f);
            var dx = (X - cen[0]) * (1 - f), dy = (Y - cen[1]) * (1 - f), an = f * 1.7;
            X = cen[0] + dx * cos(an) - dy * sin(an); Y = cen[1] + dx * sin(an) + dy * cos(an); Z *= 1 - f;
            tw = mix(tw, 1.9, f); sz *= 1 + f * .7;
            if (f > .02 && f < .985 && Math.random() < dt * 16) E.spark([X, Y, Z], [E.rand(-.03, .03), E.rand(-.03, .03), 0], E.rand(.5, 1.2), .030, [1, .84, .93]);
          } else {                                     // patlamadan sonra kalbe yerleşir
            f = clamp((post - .1 - (i % 7) * .05) / 2.1, 0, 1); f = 1 - Math.pow(1 - f, 3);
            var over = 1 + 1.5 * sin(PI * f) * (.5 + (i % 5) * .2);
            X = h[0] * hs * f * over; Y = heartY() + h[1] * hs * f * over; Z = 0; tw = mix(2, 1.05, f) + .15 * sin(t * 3 + i); sz = mix(sz * 1.5, .040, f);
          }
        }
        dyn.data.set([X, on < .04 ? 9 : Y, Z, tw, tw * .90, tw * .96, E.STAR, sz * on * (.85 + .15 * tw), 0, i / 99], i * 10);
      });
      dyn.f.forEach(function (o, i) {
        var a = t * o.q, b = Math.pow(.5 + .5 * sin(t * 1.3 + o.p * 4), 2) * smooth(9, 12, t);
        dyn.data.set([o.x + sin(a + o.p) * .14 * idle, b < .06 ? 9 : o.y + sin(a * 1.7 + o.p * 2) * .07 * idle + M.pan, o.z, .5 + .75 * b, .42 + .6 * b, .20 + .3 * b, E.DOT, .004 + .019 * b, 0, i / 30], (NB + i) * 10);
      });
      E.upload(dyn.g.pb, dyn.data);
      list.push({ g: dyn.g, M: T(0, 0, 0), bright: 1 });
      if (post > 1.7) list.push({ g: geo.line, M: chain(T(0, heartY(), -.01), S((phone ? .8 : 1) * pl)), grow: (post - 1.7) / 1.6, bright: .9 });

      /* tepe, çimen, battaniye */
      list.push({ g: geo.hill, M: M.V, grow: 2, bright: litUp });
      list.push({ g: geo.grass, M: M.V, grow: (t - 4.6) / 3.6, bright: litUp, sway: .16 * idle });
      list.push({ g: geo.blanket, M: M.G, grow: (t - 6.6) / 2.8, bright: litUp });

      /* tavşanlar */
      var breath = sin(t * 1.35) * idle;
      ['g', 'b'].forEach(function (k, n) {
        var R = geo[k], H = M[k], B = M['x' + k], boy = k === 'b', me = boy ? 'E' : 'K', d = boy ? 1 : -1, t0 = boy ? 8.4 : 9.2, lit = smooth(0, 4.6, t - t0), grow = lit * 1.15, br = mix(.3, 1.0, lit) * (1 + (litUp - 1) * .12);
        if (t < t0) return;
        function add(g, Mx, o) { o = o || {}; list.push({ g: g, M: Mx, grow: o.grow === undefined ? grow : o.grow, bright: (o.bright || 1) * br, fade: o.fade === undefined ? 1 : o.fade }); }
        var talk = st.typing && st.who === me;
        var Bt = chain(B, S(1, 1, 1 + .035 * sin(t * 1.35 + n) * idle));
        add(R.body, Bt);
        // kol: önce yanında durur, "el ele" anında ortada buluşur
        var hk = st.hands < 0 ? 0 : clamp((t - st.hands) / 2.1, 0, 1); hk = hk * hk * (3 - 2 * hk);
        var sq = hk >= 1 ? sin((t - st.hands) * 1.8) * .018 * idle : 0, ang = mix(3.02, 2.13, hk) + sq;
        add(R.armIn, chain(B, T(d * .37, -.60, mix(.24, .30, hk) + sin(PI * hk) * .12), RZ(-d * ang), RX(-.06)));
        // ayaklar: arada bir keyifle sallanır
        [-1, 1].forEach(function (s) {
          var p = E.apply(B, [s * .35, -1.86, .02]), wag = sin(t * 1.6 + s * .8 + n * 2) * .10 * smooth(.2, .9, sin(t * .37 + n * 1.9)) * idle;
          add(R.foot, chain(T(p[0], p[1], p[2]), RX(-.18), RZ(-.16 * 1 + s * .13 + wag), RY(.38), S(.37 * scaleOf() * (boy ? 1.03 : .97))));
        });
        // kulaklar
        var wig = talk ? sin(t * 7) * .03 : 0;
        add(R.earL, chain(H, T(R.px[0], ly0(94), -.02), RZ((.05 * sin(t * 1.3 + n * 2) + wig) * idle)));
        add(R.earR, chain(H, T(R.px[1], ly0(94), -.02), RZ((-.05 * sin(t * 1.1 + 1 + n) - wig) * idle)));
        add(R.head, H);
        // yüz
        var c = (t + n * 1.7) % 4.6, blink = c < .17 ? sin(c / .17 * PI) : 0, wake = st.awake < 0 ? 0 : smooth(0, .7, t - st.awake); blink = Math.max(blink, 1 - wake);
        var hp = st.happy && t - st.happy < 2.2 || fe > BOOM + 3 && (t + n) % 7 < 2.6 || st.hands >= 0 && t - st.hands > 2.1 && t - st.hands < 4;
        var lk = M['l' + k] || 0, gx = d * lk * .045 + E.mouse()[0] * .012, gy = (1 - lk) * .03 + .022 * fin + sin(t * .5 + n) * .006;
        if (hp && wake === 1) add(R.happy, H, { grow: 2, fade: 1 });
        else {
          var Ey = chain(H, T(gx, ly0(140) + gy, 0), S(1, Math.max(.08, 1 - blink), 1));
          if (blink > .45) add(R.lids, H, { grow: 2, fade: lit });
          if (blink < .6) { add(R.eyes, Ey, { grow: 2 }); add(R.shine, Ey, { grow: 2, bright: 1.12 }); }
        }
        if (talk && sin(t * 15) > -.2) add(R.mouth, chain(H, T(0, ly0(165), .47), S(1, .6 + .4 * Math.abs(sin(t * 11)), 1)), { grow: 2 });
        var ba = st.blushAt ? t - st.blushAt : -1, bl = ba > 0 ? smooth(0, .8, ba) * (1 - .55 * smooth(3, 6, ba)) : 0;
        if (bl > 0) add(R.blush, H, { grow: 2, fade: bl * .85, bright: 1.05 });
      });
      if (st.hands >= 0 && t - st.hands > 2.2 && Math.random() < dt * 1.6) { var hp2 = E.apply(M.G, [0, -.98, .3]); E.spark(hp2, [E.rand(-.05, .05), E.rand(.10, .2), .05], E.rand(1.4, 2.2), .045, [1, .5, .7], E.HEART); }
      if (E.stepSparks(dt)) list.push({ g: E.sparkG(), M: T(0, 0, 0), bright: 1.25 });
      E.draw(list);
    }
    function ly0(y) { return (131 - y) / 100; }

    return { begin: begin, step: step, render: render, hide: hide, resize: function () { if (st) { pose(); place(); } } };
  };
})();
