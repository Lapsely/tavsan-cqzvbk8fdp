/* Sağ alttaki tavşan ve karanlık sahne: harflerden tavşan, zarf, mektup, gül bahçesi, buket.
   Yazılar content.js dosyasındaki "gift" bölümünde. Resim ya da video yok, hepsi canlı çiziliyor. */
(function () {
  'use strict';

  var G = (window.CONTENT || {}).gift, TV = window.TAVSAN;
  if (!G || !G.letter || !TV) return;
  var Sound = TV.Sound, calm = TV.reduceMotion;
  function $(id) { return document.getElementById(id); }

  var PI = Math.PI, sin = Math.sin, cos = Math.cos;
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function mix(a, b, k) { return a + (b - a) * k; }
  function smooth(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  function mix3(a, b, k) { return [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)]; }
  function mul3(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }
  function hex(h) { h = parseInt(h.slice(1), 16); return [(h >> 16) / 255, (h >> 8 & 255) / 255, (h & 255) / 255]; }
  // Her açılışta aynı bahçe çıksın diye tohumlu rastgele
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function rr(a, b) { return a + (b - a) * rnd(); }

  /* ------------------------------------------------------------------
     Matrisler (sütun öncelikli 4x4)
  ------------------------------------------------------------------ */
  function mul(a, b) {
    var o = new Float32Array(16);
    for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++)
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  }
  function T(x, y, z) { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z || 0, 1]); }
  function S(x, y, z) { return new Float32Array([x, 0, 0, 0, 0, y === undefined ? x : y, 0, 0, 0, 0, z === undefined ? x : z, 0, 0, 0, 0, 1]); }
  function RX(a) { var c = cos(a), s = sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); }
  function RY(a) { var c = cos(a), s = sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); }
  function RZ(a) { var c = cos(a), s = sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); }
  function chain() { var m = arguments[0]; for (var i = 1; i < arguments.length; i++) m = mul(m, arguments[i]); return m; }

  /* ------------------------------------------------------------------
     Harf dokusu: güller ve tavşan bu harflerle örülüyor
  ------------------------------------------------------------------ */
  var CHARS = 'paniıotlmgüze♥✦●';
  var WORDS = G.words && G.words.length ? G.words : ['tatlım', 'panpinipon', 'güzelim'];
  var LINE = [];
  WORDS = WORDS.map(function (w) { return w.toLocaleLowerCase('tr').replace(/\s+/g, ''); });
  WORDS.join('').split('').forEach(function (ch) { if (CHARS.indexOf(ch) < 0) CHARS = ch + CHARS; });
  WORDS.forEach(function (w) {
    w.split('').forEach(function (ch) { LINE.push(CHARS.indexOf(ch)); });
    LINE.push(CHARS.indexOf('♥'));
  });
  var HEART = CHARS.indexOf('♥'), STAR = CHARS.indexOf('✦'), DOT = CHARS.indexOf('●'), PETAL = CHARS.length;
  var GRID = Math.ceil(Math.sqrt(CHARS.length + 1));

  function atlasCanvas() {
    var c = document.createElement('canvas'); c.width = c.height = 512;
    var x = c.getContext('2d'), u = 512 / GRID / 128;
    x.scale(u, u);
    x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = 9; x.lineJoin = 'round'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '700 108px "Quicksand","Segoe UI",sans-serif';
    for (var i = 0; i < CHARS.length; i++) {
      var cx = (i % GRID) * 128 + 64, cy = Math.floor(i / GRID) * 128 + 64;
      if (i === DOT) { x.beginPath(); x.arc(cx, cy, 34, 0, 7); x.fill(); }
      else if (i === HEART) { x.beginPath(); x.moveTo(cx, cy + 42); x.bezierCurveTo(cx - 74, cy - 8, cx - 40, cy - 60, cx, cy - 20); x.bezierCurveTo(cx + 40, cy - 60, cx + 74, cy - 8, cx, cy + 42); x.fill(); }
      else if (i === STAR) { x.beginPath(); x.moveTo(cx, cy - 50); x.quadraticCurveTo(cx, cy, cx + 50, cy); x.quadraticCurveTo(cx, cy, cx, cy + 50); x.quadraticCurveTo(cx, cy, cx - 50, cy); x.quadraticCurveTo(cx, cy, cx, cy - 50); x.fill(); }
      else { x.fillText(CHARS[i], cx, cy - 4); x.strokeText(CHARS[i], cx, cy - 4); }
    }
    x.beginPath(); x.ellipse((PETAL % GRID) * 128 + 64, Math.floor(PETAL / GRID) * 128 + 64, 30, 46, .5, 0, 7); x.fill();   // düşen yaprak
    return c;
  }

  /* ------------------------------------------------------------------
     Gölgelendiriciler
  ------------------------------------------------------------------ */
  var COMMON = 'precision highp float;' +
    'uniform mat4 uM; uniform vec4 uCam; uniform float uTime,uBright,uFade,uScatter,uMesh,uSize;' +
    'varying vec4 vCol; varying float vG;' +
    'void put(vec4 p,float r,float size){' +
    '  vec3 d=vec3(sin(r*91.7),cos(r*57.3),sin(r*33.1+1.));' +
    '  p.xyz+=d*uScatter*(.25+fract(r*7.31));' +
    '  float w=max(uCam.x-p.z,.2);' +
    '  float z=-(p.z+(1.-uMesh)*min(.022,.045*uSize))*.4;' +            // harfler kendi yaprağının hemen önünde
    '  gl_Position=vec4(p.x*uCam.x/uCam.y,p.y*uCam.x,z*w,w);' +
    '  gl_PointSize=max(size*uCam.z*uCam.x/w*(1.-.35*min(uScatter,1.)),1.6);' +
    '}';

  // Rüzgâr alanı. windAt() ile birebir aynı kalmalı, yoksa güller saplarından kayar.
  var VS_GEN = COMMON +
    'attribute vec3 aPos,aCol; attribute vec4 aMisc; uniform float uGrow,uSway; uniform vec4 uWind;' +
    'vec2 wind(vec2 p){' +
    '  float h=max(0.,p.y+1.12),x=p.x;' +
    '  float a=.5*sin(uTime*1.1-x*2.1)+.3*sin(uTime*1.9-x*3.7+1.3)+.2*sin(uTime*.53+x*1.2);' +
    '  float d=a*(.65+.35*sin(uTime*.37-x*.8))*.085*h*(.65+.25*h);' +
    '  vec2 l=uWind.yz-p; float w=exp(-dot(l,l)*5.)*.28*min(h,1.)*uWind.w;' +
    '  float f=.0055*min(h*2.,1.)*sin(uTime*2.6+x*15.+p.y*12.);' +          // yaprak hışırtısı
    '  return vec2(d*uWind.x+l.x*w+f,l.y*w*.6-abs(d)*.15+f*.6);' +
    '}' +
    'void main(){' +
    '  float k=clamp((uGrow-aMisc.z)*7.,0.,1.);' +
    '  vec3 q=aPos; q.x+=uSway*aPos.y*(sin(uTime*1.2+aPos.x*2.1+aPos.z*1.4)+.5*sin(uTime*2.7+aPos.x*5.));' +
    '  vec4 p=uM*vec4(q,1.); if(uWind.x>0.) p.xy+=wind(p.xy); p.y-=(1.-k)*.03*(1.-uMesh);' +
    '  put(p,aMisc.w,aMisc.y*uSize);' +
    '  if(k<=.7*uMesh) gl_Position=vec4(2.,2.,2.,1.);' +                    // doğmamış harf hiç çizilmez
    '  float tw=mix(.88+.12*sin(uTime*2.2+aMisc.w*44.),1.,uMesh);' +
    '  vCol=vec4(aCol*uBright*tw,k*uFade); vG=aMisc.x;' +
    '}';

  // Gül: yapraklar formülle açılıyor (uOpen 0 = tomurcuk, 1 = açık)
  var VS_ROSE = COMMON +
    'attribute vec2 aUV; attribute vec3 aPet,aMisc; uniform float uOpen; uniform vec3 uDeep,uMid,uTip;' +
    'void main(){' +
    '  float t=aPet.x,u=aUV.x,v=aUV.y,s=aPet.z;' +
    '  float o=smoothstep(0.,1.,clamp(uOpen*1.6-(1.-t)*.6,0.,1.));' +
    '  float w=pow(sin(3.14159*(.12+.62*v)),.75);' +
    '  float half_=mix(1.3,.86,t)*w*mix(.8,1.,o);' +
    '  float a=aPet.y+u*half_+uOpen*.35*(1.-t);' +
    '  float L=mix(.60,1.02,t)*mix(.82,1.,o)*(1.-.2*u*u-.05*cos(u*5.+s*6.))*v;' +
    '  float tilt=mix(.07,mix(.12,1.22,pow(t,1.1))+.10*sin(s*21.),o);' +
    '  tilt*=.5+.5*v; tilt+=o*t*.42*pow(v,5.)*(1.+.5*sin(u*4.+s*9.));' +
    '  float r=mix(.02,.15,t)+L*sin(tilt)+.10*(1.-o*t)*sin(3.14159*v)*(.3+t);' +
    '  r+=.012*sin(u*9.+s*30.)*v;' +
    '  float y=L*cos(tilt)-.16*o*t;' +
    '  vec4 p=uM*vec4(r*sin(a),y,r*cos(a),1.);' +
    '  put(p,aMisc.z,aMisc.y*uSize);' +
    '  vec3 c=mix(uDeep,uMid,smoothstep(.15,.7,v));' +
    '  c=mix(c,uTip,smoothstep(.72,1.,v)*(.2+.7*t));' +
    '  float shade=mix(.05,.95,smoothstep(.25,.95,v))*(.78+.22*cos(a*1.+.6));' +
    '  shade*=.86+.14*sin(s*50.);' +
    '  shade+=.55*smoothstep(.90,.99,v);' +
    '  float tw=.9+.1*sin(uTime*2.+aMisc.z*50.);' +
    '  vCol=vec4(c*shade*uBright*tw,uFade); vG=aMisc.x;' +
    '  if(uMesh>.5) vCol=vec4(uDeep*.26*min(uBright,1.3)*(.25+v),1.);' +
    '}';

  var FS = 'precision mediump float; varying vec4 vCol; varying float vG; uniform sampler2D uAtlas; uniform float uFlat;' +
    'void main(){' +
    '  if(uFlat>.5){ gl_FragColor=vec4(vCol.rgb*vCol.a,1.); return; }' +
    '  float g=floor(vG+.5); vec2 cell=vec2(mod(g,' + GRID + '.),floor((g+.5)/' + GRID + '.));' +
    '  float a=texture2D(uAtlas,(cell+gl_PointCoord)/' + GRID + '.).a*vCol.a;' +
    '  gl_FragColor=vec4(vCol.rgb*a,a);' +
    '}';

  var VS_Q = 'attribute vec2 aP; varying vec2 vT; void main(){ vT=aP*.5+.5; gl_Position=vec4(aP,0.,1.); }';
  var FS_BLUR = 'precision mediump float; varying vec2 vT; uniform sampler2D uT; uniform vec2 uD; void main(){' +
    'vec4 c=texture2D(uT,vT)*.227; c+=(texture2D(uT,vT+uD*1.38)+texture2D(uT,vT-uD*1.38))*.316; c+=(texture2D(uT,vT+uD*3.23)+texture2D(uT,vT-uD*3.23))*.0703; gl_FragColor=c; }';
  var FS_OUT = 'precision mediump float; varying vec2 vT; uniform sampler2D uT,uB; uniform float uGlow,uAura,uNight,uPan; uniform vec2 uC; uniform float uAsp;' +
    'float n(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}' +
    'void main(){ vec2 q=(vT-uC)*vec2(uAsp,1.); float d=length(q);' +
    'vec3 bg=vec3(.020,.008,.016)+vec3(.17,.035,.10)*uAura*exp(-d*d*4.5);' +
    'float y=vT.y-uPan*.15; float m=(vT.y-uPan*.15-.76)-(vT.x-.5)*uAsp*.22;' +
    'vec3 sky=mix(vec3(.105,.050,.150),vec3(.018,.014,.060),smoothstep(.42,1.,y))+vec3(.115,.070,.215)*exp(-m*m*42.)*(.75+.25*sin(vT.x*7.));' +
    'bg=mix(bg,sky+vec3(.10,.03,.08)*uAura*exp(-d*d*5.),uNight);' +
    'vec4 s=texture2D(uT,vT); vec3 c=bg*(1.-s.a)+s.rgb+texture2D(uB,vT).rgb*uGlow; c+=(n(vT)-.5)*.008; gl_FragColor=vec4(c,1.); }';

  /* ------------------------------------------------------------------
     Geometri üretimi
  ------------------------------------------------------------------ */
  function Geo() { this.p = []; this.m = []; this.i = (rnd() * LINE.length) | 0; }
  Geo.prototype.dot = function (pos, col, size, birth, glyph) {
    this.p.push(pos[0], pos[1], pos[2], col[0], col[1], col[2], glyph === undefined ? LINE[this.i++ % LINE.length] : glyph, size, birth || 0, rnd());
  };
  // f(u,v) yüzeyini harflerle doldurur, arkasına da ışığı kesen koyu bir yüzey koyar
  Geo.prototype.surf = function (f, nu, nv, col, size, birth, dark, mu, mv) {
    var i, j, b = typeof birth === 'function' ? birth : function () { return birth || 0; };
    for (j = 0; j < nv; j++) for (i = 0; i < nu; i++) {
      var u = (i + .5) / nu, v = (j + .5) / nv;
      this.dot(f(u, v), col(u, v), size, b(u, v));
    }
    if (!dark) return;
    mu = mu || 6; mv = mv || 6;
    for (j = 0; j < mv; j++) for (i = 0; i < mu; i++) {
      var q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]], bb = b((i + .5) / mu, (j + .5) / mv);
      for (var k = 0; k < 6; k++) {
        var P = f(q[k][0] / mu, q[k][1] / mv);
        this.m.push(P[0], P[1], P[2], dark[0], dark[1], dark[2], 0, 0, bb, 0);
      }
    }
  };
  // Yaprak: tabandan yöne doğru, iki yana kavisli
  Geo.prototype.leaf = function (base, dir, side, len, wid, col, birth, sp, size) {
    var nx = dir[1] * side[2] - dir[2] * side[1], ny = dir[2] * side[0] - dir[0] * side[2], nz = dir[0] * side[1] - dir[1] * side[0];
    function f(u, v) {
      var w = Math.pow(sin(PI * Math.pow(v, .8)), .9) * (1 - v * v * v * .8) * wid * (u * 2 - 1), l = v * len, h = -.35 * Math.abs(w) - .18 * len * v * v;
      return [base[0] + dir[0] * l + side[0] * w - nx * h, base[1] + dir[1] * l + side[1] * w - ny * h, base[2] + dir[2] * l + side[2] * w - nz * h];
    }
    this.surf(f, Math.max(3, Math.round(wid * 1.5 / sp)), Math.max(4, Math.round(len / sp)), function (u, v) {
      var vein = Math.abs(u - .5) < .1 ? 1.45 : .62 + .5 * Math.abs(sin((v * 5 + Math.abs(u - .5) * 3) * PI));
      return mul3(col, vein);
    }, size, birth, mul3(col, .10), 2, 5);
  };

  function roseGeo(sp, seg) {
    var P = [], V = [], I = [], N = 30, i, j, k;
    var li = 0;
    for (k = 0; k < N; k++) {
      var t = Math.pow(k / (N - 1), .85), th = k * 2.39996, s = rnd();
      var rows = Math.round(mix(.6, 1.02, t) / sp);
      for (j = 1; j <= rows; j++) {
        var v = j / rows, w = Math.pow(sin(PI * (.12 + .62 * v)), .75);
        var r = mix(.05, .15, t) + mix(.1, .85, t) * v;
        var cols = Math.max(3, Math.round(2 * mix(1.3, .86, t) * w * r / sp));
        if (v < .22 && t > .25) continue;        // dipler zaten görünmüyor
        for (i = 0; i < cols; i++) P.push((i + .5) / cols * 2 - 1, v, t, th, s, LINE[li++ % LINE.length], sp * 1.35, rnd());
      }
      var o = V.length / 8;
      for (j = 0; j <= seg; j++) for (i = 0; i <= seg; i++) V.push(i / seg * 2 - 1, j / seg, t, th, s, 0, 0, 0);
      for (j = 0; j < seg; j++) for (i = 0; i < seg; i++) {
        var a = o + j * (seg + 1) + i;
        I.push(a, a + 1, a + seg + 2, a, a + seg + 2, a + seg + 1);
      }
    }
    return { p: P, m: V, idx: I };
  }

  /* ------------------------------------------------------------------
     WebGL
  ------------------------------------------------------------------ */
  var gl = null, canvas = $('giftCanvas'), W = 0, H = 0, asp = 1, scale = 1, phone = false;
  var pGen, pRose, pBlur, pOut, quad, atlas, rt = {}, roseHi, roseLo;
  var CAM = 4;

  function program(vs, fs, attrs) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (x) {
      var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    });
    attrs.forEach(function (a, i) { gl.bindAttribLocation(p, i, a[0]); });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (var i = 0; i < n; i++) { var nm = gl.getActiveUniform(p, i).name; u[nm] = gl.getUniformLocation(p, nm); }
    return { p: p, u: u, a: attrs, stride: attrs.reduce(function (q, a) { return q + a[1]; }, 0) };
  }
  function buf(data, index) {
    var b = gl.createBuffer(), t = index ? gl.ELEMENT_ARRAY_BUFFER : gl.ARRAY_BUFFER;
    gl.bindBuffer(t, b); gl.bufferData(t, index ? new Uint16Array(data) : new Float32Array(data), gl.STATIC_DRAW);
    return b;
  }
  function bake(g) {
    var n = g.idx ? 8 : 10;
    return { pb: buf(g.p), pn: g.p.length / n, mb: g.m.length ? buf(g.m) : null, mn: g.m.length / n, ib: g.idx ? buf(g.idx, true) : null, in_: g.idx ? g.idx.length : 0 };
  }
  function bind(prog, b) {
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    for (var i = 0, o = 0; i < 4; i++) {
      if (i < prog.a.length) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, prog.a[i][1], gl.FLOAT, false, prog.stride * 4, o * 4); o += prog.a[i][1]; }
      else gl.disableVertexAttribArray(i);
    }
  }
  function target(w, h, depth) {
    var t = gl.createTexture(), f = gl.createFramebuffer(), d = null;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (x) { gl.texParameteri(gl.TEXTURE_2D, x[0], x[1]); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    if (depth) {
      d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
    }
    return { t: t, f: f, d: d, w: w, h: h };
  }
  function drop(x) { if (!x) return; gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); if (x.d) gl.deleteRenderbuffer(x.d); }

  function initGL() {
    if (gl) return true;
    try {
      gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });
      if (!gl) return false;
      pGen = program(VS_GEN, FS, [['aPos', 3], ['aCol', 3], ['aMisc', 4]]);
      pRose = program(VS_ROSE, FS, [['aUV', 2], ['aPet', 3], ['aMisc', 3]]);
      pBlur = program(VS_Q, FS_BLUR, [['aP', 2]]);
      pOut = program(VS_Q, FS_OUT, [['aP', 2]]);
      quad = buf([-1, -1, 1, -1, -1, 1, 1, 1]);
      atlas = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, atlas);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlasCanvas());
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      return true;
    } catch (e) { console.error(e); gl = null; return false; }
  }

  function resize() {
    var cw = window.innerWidth, ch = window.innerHeight;
    asp = cw / ch; phone = asp < .8;
    if (gl) {
      var dpr = Math.min(window.devicePixelRatio || 1, 2) * scale;
      var w = Math.max(2, Math.round(cw * dpr)), h = Math.max(2, Math.round(ch * dpr));
      if (w !== W || h !== H) {
        W = canvas.width = w; H = canvas.height = h;
        ['a', 'b', 'c'].forEach(function (k) { drop(rt[k]); });
        rt.a = target(W, H, true);
        rt.b = target(Math.max(1, W >> 2), Math.max(1, H >> 2)); rt.c = target(Math.max(1, W >> 2), Math.max(1, H >> 2));
      }
    }
    place();
  }

  /* ------------------------------------------------------------------
     Çizim
  ------------------------------------------------------------------ */
  function setCommon(P, o, mesh) {
    var u = P.u;
    gl.uniformMatrix4fv(u.uM, false, o.M);
    gl.uniform1f(u.uBright, o.bright === undefined ? 1 : o.bright);
    gl.uniform1f(u.uFade, o.fade === undefined ? 1 : o.fade);
    gl.uniform1f(u.uScatter, o.scatter || 0);
    gl.uniform1f(u.uSize, roseSize(o.M));   // harf boyu nesnenin boyuyla orantılı
    if (P === pRose) {
      gl.uniform1f(u.uOpen, o.open);
      gl.uniform3fv(u.uDeep, o.col[0]); gl.uniform3fv(u.uMid, o.col[1]); gl.uniform3fv(u.uTip, o.col[2]);
    } else { gl.uniform1f(u.uGrow, o.grow === undefined ? 2 : o.grow); gl.uniform1f(u.uSway, o.sway || 0); gl.uniform4f(u.uWind, o.wind || 0, lean.x, lean.y, lean.k); }
  }
  function pass(P, list, mesh) {
    gl.useProgram(P.p);
    gl.uniform4f(P.u.uCam, CAM, asp, H / 2, 0);
    gl.uniform1f(P.u.uTime, calm ? 0 : clock);
    gl.uniform1f(P.u.uMesh, mesh ? 1 : 0); gl.uniform1f(P.u.uFlat, mesh ? 1 : 0);
    if (P.u.uAtlas) gl.uniform1i(P.u.uAtlas, 0);
    list.forEach(function (o) {
      if ((P === pRose) !== !!o.col) return;
      if (o.fade !== undefined && o.fade <= .003 || o.grow !== undefined && o.grow <= 0) return;
      if (mesh && ((o.scatter || 0) > .08 || (o.fade !== undefined && o.fade < .6) || !o.g.mb)) return;
      bind(P, mesh ? o.g.mb : o.g.pb);
      setCommon(P, o, mesh);
      if (!mesh) gl.drawArrays(gl.POINTS, 0, o.g.pn);
      else if (o.g.ib) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, o.g.ib); gl.drawElements(gl.TRIANGLES, o.g.in_, gl.UNSIGNED_SHORT, 0); }
      else gl.drawArrays(gl.TRIANGLES, 0, o.g.mn);
    });
  }
  function full(P, dst) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null);
    gl.viewport(0, 0, dst ? dst.w : W, dst ? dst.h : H);
    bind(P, quad);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  var glow = 1, aura = 0, auraY = .5, nightK = 0, nightPan = 0;
  function draw(list) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, rt.a.f);
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0); gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlas);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
    pass(pGen, list, true); pass(pRose, list, true);
    gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    pass(pGen, list, false); pass(pRose, list, false);
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
    // parıltı: küçült, iki kez bulanıklaştır, üstüne ekle
    gl.useProgram(pBlur.p); gl.uniform1i(pBlur.u.uT, 0);
    var src = rt.a, sx = 1 / rt.b.w, sy = 1 / rt.b.h;
    for (var i = 0; i < 3; i++) {
      var k = 1 + i * 1.6;
      gl.bindTexture(gl.TEXTURE_2D, src.t); gl.uniform2f(pBlur.u.uD, sx * k, 0); full(pBlur, rt.b);
      gl.bindTexture(gl.TEXTURE_2D, rt.b.t); gl.uniform2f(pBlur.u.uD, 0, sy * k); full(pBlur, rt.c);
      src = rt.c;
    }
    gl.useProgram(pOut.p);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, src.t);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, rt.a.t);
    gl.uniform1i(pOut.u.uT, 0); gl.uniform1i(pOut.u.uB, 1);
    gl.uniform1f(pOut.u.uGlow, glow); gl.uniform1f(pOut.u.uAura, aura);
    gl.uniform1f(pOut.u.uNight, nightK); gl.uniform1f(pOut.u.uPan, nightPan);
    gl.uniform2f(pOut.u.uC, .5, auraY); gl.uniform1f(pOut.u.uAsp, asp);
    full(pOut, null);
  }

  /* ------------------------------------------------------------------
     Harflerden tavşan: sitedeki tavşan çizimi harf ızgarasına çevriliyor
  ------------------------------------------------------------------ */
  var BK = 1.25 / 254;                       // çizim birimi -> sahne birimi
  function bx(x) { return (x - 100) * BK; }
  function by(y) { return (127 - y) * BK; }
  var SVG_CSS = '.b-line,.b-line *{fill:#EBB3C8;stroke:#EBB3C8;stroke-width:6}.b-cheek{fill:#FF8DB4;opacity:.9}.b-blush,.b-toe,.b-stroke{fill:none;stroke:#F58CB0;stroke-width:2.4}' +
    '.b-shine{fill:#fff}.b-lash{display:none}.b-nose{fill:#F0447F}.b-mouth{fill:none;stroke:#C2306A;stroke-width:3.6;stroke-linecap:round}.b-pad{fill:#FF9DBF}' +
    '.b-bow{fill:#F2558F;stroke:#D9568A;stroke-width:2}.b-bow-tail{fill:#D93E78}.b-bow-shine{fill:none;stroke:#FFD3E2;stroke-width:3}';

  function layer(keep, q, type, dropSel) {                  // SVG'nin bir parçasını piksel olarak okur
    var box = document.createElement('div');
    box.innerHTML = TV.bunnySVG(type || '');
    var svg = box.firstChild;
    svg.setAttribute('viewBox', '0 0 200 254');
    if (dropSel) svg.querySelectorAll(dropSel).forEach(function (e) { e.remove(); });
    svg.querySelectorAll('.b-shadow').forEach(function (e) { e.remove(); });
    if (keep) Array.prototype.slice.call(svg.children).forEach(function (e) { if (e.tagName !== 'defs' && !e.matches(keep)) e.remove(); });
    else svg.querySelectorAll('.ear,.eyes').forEach(function (e) { e.remove(); });
    var st = document.createElementNS('http://www.w3.org/2000/svg', 'style'); st.textContent = SVG_CSS;
    svg.insertBefore(st, svg.firstChild);
    var w = Math.round(200 / q), h = Math.round(254 / q);
    svg.setAttribute('width', 800); svg.setAttribute('height', 1016);
    return new Promise(function (ok, no) {
      var im = new Image();
      im.onload = function () {
        var c = document.createElement('canvas'); c.width = w * 4; c.height = h * 4;
        var x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(im, 0, 0, w * 4, h * 4);
        var d = x.getImageData(0, 0, w * 4, h * 4).data, out = [];
        for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) {
          var r = 0, g = 0, b = 0, a = 0;
          for (var k = 0; k < 16; k++) {
            var o = ((j * 4 + (k >> 2)) * w * 4 + i * 4 + (k & 3)) * 4;
            r += d[o] * d[o + 3]; g += d[o + 1] * d[o + 3]; b += d[o + 2] * d[o + 3]; a += d[o + 3];
          }
          out.push(a ? [r / a / 255, g / a / 255, b / a / 255, a / 4080] : [0, 0, 0, 0]);
        }
        ok({ w: w, h: h, d: out });
      };
      im.onerror = no;
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
    });
  }
  function dome(x, y) {                      // düz çizime hafif hacim: kafa, gövde
    var h = 1 - Math.pow((x - 100) / 78, 2) - Math.pow((y - 131) / 64, 2), b = 1 - Math.pow((x - 100) / 54, 2) - Math.pow((y - 208) / 46, 2);
    return Math.max(h > 0 ? Math.sqrt(h) * .30 : 0, b > 0 ? Math.sqrt(b) * .2 : 0);
  }
  var bunny = null;
  function makeBunny() {
    if (bunny) return Promise.resolve();
    var q = phone ? 2.9 : 2.3;
    return Promise.all([layer('', q), layer('.ear-l', q), layer('.ear-r', q), layer('.eyes', q)]).then(function (L) {
      var g = { body: new Geo(), earL: new Geo(), earR: new Geo(), eyes: new Geo(), shine: new Geo(), lids: new Geo() };
      var sz = q * BK * 1.55;
      function each(l, fn) { for (var j = 0; j < l.h; j++) for (var i = 0; i < l.w; i++) { var c = l.d[j * l.w + i]; if (c[3] > .45) fn((i + .5) * q, (j + .5) * q, c, j * l.w + i); } }
      function tint(c, z, y) {               // beyaz tüyü karanlıkta hacimli göster
        var sat = Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]);
        var k = clamp(z / .26, 0, 1), fur = mix3([.86, .50, .68], [1, .95, .97], smooth(.05, .8, k));
        return mul3(mix3(fur, c, smooth(.10, .24, sat)), mix(.62, 1, k) * mix(1, .8, smooth(160, 254, y)));
      }
      var eye = {};
      each(L[3], function (x, y, c, n) { eye[n] = 1; });
      each(L[0], function (x, y, c, n) {
        var z = dome(x, y), P = [bx(x), by(y), z], col = tint(c, z, y), b = .15 + rnd() * .75;
        (eye[n] ? g.lids : g.body).dot(P, eye[n] ? mul3(col, .8) : col, sz, eye[n] ? 0 : b);
      });
      [[1, 'earL', 78], [2, 'earR', 124]].forEach(function (e) {
        each(L[e[0]], function (x, y, c, n) {
          if (L[0].d[n][3] > .45) return;
          var P = [bx(x) - bx(e[2]), by(y) - by(94), .02];
          g[e[1]].dot(P, tint(c, .17, y), sz, .15 + rnd() * .75);
        });
      });
      each(L[3], function (x, y, c) {
        var lum = (c[0] + c[1] + c[2]) / 3, P = [bx(x), by(y) - by(140), dome(x, y) + .01];
        if (lum > .62) g.shine.dot(P, [1, 1, 1], sz * 1.05, 0, DOT);
        else g.eyes.dot(P, mix3([.16, .07, .24], [.66, .40, .82], smooth(134, 153, y)), sz, 0);
      });
      // kapalı göz çizgisi
      [76, 124].forEach(function (cx) { for (var i = 0; i <= 14; i++) { var u = i / 14 * 2 - 1; g.lids.dot([bx(cx + u * 13), by(143 + 5 * (1 - u * u)), .33], [.78, .22, .48], sz * .9, 0, DOT); } });
      bunny = {}; Object.keys(g).forEach(function (k) { bunny[k] = bake(g[k]); });
    });
  }

  /* ------------------------------------------------------------------
     Zarf
  ------------------------------------------------------------------ */
  var env = null, EW = .37, EH = .25;
  function makeEnvelope() {
    if (env) return;
    var sp = phone ? .021 : .0155, sz = sp * 1.35;
    var body = new Geo(), flap = new Geo(), back = new Geo(), sheet = new Geo();
    var paper = hex('#FFE9EF'), rose = hex('#F27BA3');
    var nu = Math.round(2 * EW / sp), nv = Math.round(2 * EH / sp);
    body.surf(function (u, v) { return [(u * 2 - 1) * EW, (1 - v * 2) * EH, .02]; }, nu, nv, function (u, v) {
      var x = Math.abs(u * 2 - 1), y = v * 2 - 1;            // çapraz kat çizgileri
      var fold = Math.abs(x - Math.max(0, y)) < .045 && y > -.05 || (y < 0 && Math.abs((1 + y) * 1 - (1 - x) * 0 - x) < 0);
      var edge = x > .965 || Math.abs(y) > .95;
      return fold || edge ? mul3(rose, 1.05) : mul3(paper, y > x ? .62 : .48);
    }, sz, function () { return rnd() * .8; }, [.05, .018, .034], 1, 1);
    back.surf(function (u, v) { return [(u * 2 - 1) * EW, (1 - v * 2) * EH, -.02]; }, nu, nv, function () { return mul3(rose, .28); }, sz, .2, [.03, .01, .02], 1, 1);
    flap.surf(function (u, v) { return [(u * 2 - 1) * EW * (1 - v), -v * EH * 1.12, .012 * sin(PI * v)]; }, nu, Math.round(nv * .56), function (u, v) {
      return Math.abs(u * 2 - 1) > .94 || v > .95 ? rose : mul3(paper, .74);
    }, sz, function () { return rnd() * .8; }, [.06, .02, .04], 4, 4);
    for (var i = 0; i < 420; i++) {                          // kalp mühür
      var a = i / 420 * 2 * PI * 13, k = Math.sqrt(i / 420) * .0042;
      var hx = 16 * Math.pow(sin(a), 3), hy = 13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a);
      flap.dot([hx * k, hy * k - EH * .98, .035], mix3(hex('#FF5C93'), hex('#C93F72'), i / 420), sz * .95, .5, i % 5 ? DOT : HEART);
    }
    sheet.surf(function (u, v) { return [(u * 2 - 1) * EW * .9, (1 - v * 2) * EH * .9, 0]; }, Math.round(nu * .9), Math.round(nv * .9), function (u, v) {
      return mul3([1, .93, .95], (Math.round(v * nv * .9) % 3) ? .95 : .4);
    }, sz, 0, [.10, .05, .075], 1, 1);
    env = { body: bake(body), flap: bake(flap), back: bake(back), sheet: bake(sheet) };
  }

  /* ------------------------------------------------------------------
     Gül bahçesi
  ------------------------------------------------------------------ */
  var TONES = [
    ['#8E0F47', '#F0508E', '#FFC2D8'],     // pembe
    ['#A3154F', '#FF6FA5', '#FFDCE8'],     // açık pembe
    ['#5A2F96', '#A57BEB', '#E6D8FF'],     // lila
    ['#C2456F', '#FFB3C9', '#FFF6F9']      // pudra
  ].map(function (t) { return t.map(hex); });

  // Buketteki yerler: x, y, z, boy, öne eğim, yana yatma, renk
  var SPOT = [
    [0, .33, .44, .255, 1.05, 0, 1], [-.31, .20, .36, .235, 1.08, .34, 0], [.31, .20, .36, .235, 1.08, -.34, 2],
    [-.17, .50, .20, .235, .86, .16, 2], [.18, .51, .20, .235, .86, -.16, 0], [0, -.01, .47, .215, 1.30, 0, 0],
    [-.47, .41, .08, .21, .82, .46, 3], [.47, .41, .08, .21, .82, -.46, 1], [0, .69, -.02, .215, .62, 0, 3]
  ];
  var roses = [], stems = null, grass = null, builtFor = 0;

  function makeGarden() {
    if (builtFor === Math.round(asp * 20)) return;
    builtFor = Math.round(asp * 20);
    seed = 41; roses = [];
    var g = new Geo(), gr = new Geo(), A = asp, spots = [], tries = 0, i;
    // mektubun kapladığı yer boş kalsın
    var pw = Math.min(620, window.innerWidth - 36) / window.innerHeight, want = phone ? 13 : Math.round(clamp(A * 19, 14, 34));
    while (spots.length < want && tries++ < 6000) {
      var s = phone ? rr(.105, .15) : rr(.115, .19), x = rr(-A + s * .7, A - s * .7), y;
      if (phone) y = rr(-.86, -.50);
      else {
        var far = clamp((Math.abs(x) - pw) / Math.max(.2, A - pw), 0, 1);
        y = Math.abs(x) < pw + s ? rr(-.93, -.82) : rr(-.86, mix(-.35, .52, far));
        if (Math.abs(x) < pw + s && y > -.8) continue;
      }
      if (spots.every(function (q) { return Math.hypot(q[0] - x, q[1] - y) > (q[2] + s) * .92; })) spots.push([x, y, s]);
    }
    // ortaya yakın olanlardan dışa doğru, biraz karışık açılsın
    spots.sort(function (a, b) { return (Math.abs(a[0]) + a[1] * .5 + (sin(a[0] * 99) * .35)) - (Math.abs(b[0]) + b[1] * .5 + (sin(b[0] * 99) * .35)); });
    var sp = phone ? .024 : .017;
    spots.forEach(function (q, n) {
      var x = q[0], y = q[1], s = q[2], z = mix(.35, -.45, (y + .9) / 1.4), bend = rr(-.12, .12), birth = n / spots.length;
      var tone = n < SPOT.length ? SPOT[n][6] : (rnd() * 4) | 0;
      roses.push({ n: n, home: [x, y, z], s: s, rx: rr(.75, 1.1), ry: rr(0, 6), rz: clamp(-x * .22, -.4, .4) + rr(-.12, .12), col: TONES[tone], open: 0, bright: .55, fade: 0, size: 1, main: n < SPOT.length, birth: birth, ph: rr(0, 6) });
      // sap ve yapraklar: her gülün sapı kendi sırası gelince uzar
      var y0 = -1.12, len = y - y0, steps = Math.max(4, Math.round(len / (sp * .62)));
      function at(k) { return [x + bend * (1 - k) * (1 - k) + sin(k * 3) * .012, mix(y0, y - s * .04, k), z - .05]; }
      for (i = 0; i <= steps; i++) {
        var k = i / steps, P = at(k), b = birth + k * .05;
        [-1, 0, 1].forEach(function (o) { g.dot([P[0] + o * sp * .5, P[1], P[2]], mul3([.17, .47, .33], o ? .6 : 1), sp * 1.15, b); });
      }
      for (i = 0; i < Math.floor(len / .19); i++) {
        var kk = .22 + i * .19 / len + rr(0, .05), side = (i + n) % 2 ? 1 : -1;
        if (kk > .9) break;
        g.leaf(at(kk), [side * .82, .5, .25], [-.45 * side, .8, .3], rr(.10, .15), rr(.035, .05), [.18, .52, .36], birth + kk * .05 + .01, sp, sp * 1.3);
      }
    });
    // dar ekranda bahçeye sığmayan buket gülleri ekranın altından gelir
    for (i = spots.length; i < SPOT.length; i++) roses.push({ n: i, home: [(i % 2 ? 1 : -1) * A * rr(.2, .7), -1.45, .1], s: .13, rx: .9, ry: rr(0, 6), rz: 0, col: TONES[SPOT[i][6]], open: 0, bright: .55, fade: 0, size: 1, main: true, rang: true, birth: .6, ph: rr(0, 6) });
    var blades = Math.round(A * 95);
    for (i = 0; i < blades; i++) {
      var gx = rr(-A, A), gh = rr(.06, .24) * (phone ? .8 : 1), lean = rr(-.09, .09), gz = rr(-.2, .5), m = Math.round(gh / (sp * .8));
      for (var j = 0; j < m; j++) { var kj = j / m; gr.dot([gx + lean * kj * kj, -1.02 + gh * kj, gz], mul3([.13, .38, .28], .45 + kj * .75), sp * (1.1 - kj * .5), kj * .4 + rnd() * .4); }
      if (rnd() < .22) gr.dot([gx + lean, -1.02 + gh, gz], rnd() < .5 ? [1, .85, .92] : [.85, .76, 1], sp * 1.9, .85, rnd() < .5 ? HEART : DOT);
    }
    stems = bake(g); grass = bake(gr);
  }

  /* ------------------------------------------------------------------
     Buketin yeşillikleri, kâğıdı ve kurdelesi (düğüm noktası 0,-.40)
  ------------------------------------------------------------------ */
  var bq = null, KNOT = -.40;
  function makeBouquet() {
    if (bq) return;
    seed = 99;
    var green = new Geo(), wrap = new Geo(), bow = new Geo(), sp = phone ? .023 : .0155, sz = sp * 1.3, i;
    // yapraklar: gül kubbesinin çevresinde
    for (i = 0; i < 44; i++) {
      var a = i * 2.39996, r = mix(.30, .60, Math.sqrt((i + 1) / 44)), up = .30 + .42 * cos(a);
      var d = [sin(a) * .8, cos(a) * .55 + .35, .25], n = Math.hypot(d[0], d[1], d[2]); d = d.map(function (q) { return q / n; });
      var tw = rr(-.6, .6); d = [d[0] * cos(tw) - d[1] * sin(tw), d[0] * sin(tw) + d[1] * cos(tw), d[2]];
      green.leaf([sin(a) * r * .8, up - .06 * Math.max(0, cos(a)), .06 + .16 * rnd() - .14 * cos(a)], d, [d[1], -d[0], .25], rr(.12, .24), rr(.05, .075), mix3([.12, .42, .30], [.25, .60, .44], rnd()), rr(0, .6), sp, sz);
    }
    // minik beyaz çiçekler
    for (i = 0; i < 90; i++) {
      var a2 = rr(0, 2 * PI), r2 = rr(.42, .76), P = [sin(a2) * r2, .34 + cos(a2) * r2 * .74, rr(-.05, .2)];
      if (P[1] < .1) continue;
      for (var j = 0; j < 5; j++) green.dot([P[0] + cos(j * 1.256) * .011, P[1] + sin(j * 1.256) * .011, P[2]], [.95, .88, .97], sz * .72, rr(.5, .85), DOT);
    }
    // kâğıt: düğümden yukarı açılan külah ve altında kalan etek
    var cream = hex('#FBE1EA');
    function cone(u, v) {
      var a = (u * 2 - 1) * PI * .98 + PI;
      var back = cos(a) < 0, rad = .075 + .56 * Math.pow(v, .86) * (1 + .035 * sin(a * 11)), top = back ? .62 : .50;
      top += .035 * sin(a * 7);
      return [sin(a) * rad, KNOT + v * top, cos(a) * rad * .72];
    }
    wrap.surf(cone, Math.round(3.4 / sp), Math.round(.56 / sp), function (u, v) {
      var a = (u * 2 - 1) * PI * .98 + PI, f = .5 + .5 * sin(a * 11), front = .5 + .5 * cos(a);
      return mul3(mix3(hex('#F08FB4'), cream, f), v > .95 ? 1.05 : mix(.42, .95, f) * mix(.5, 1, front) * mix(.7, 1, v));
    }, sz * .92, function (u, v) { return Math.abs(u - .5) * 1.5 + v * .12; }, [.045, .018, .034], 40, 8);
    wrap.surf(function (u, v) {
      var a = u * 2 * PI, rad = .075 + .15 * Math.pow(v, .8) * (1 + .09 * sin(a * 9));
      return [sin(a) * rad, KNOT - v * (.29 + .02 * sin(a * 5)), cos(a) * rad];
    }, Math.round(1.1 / sp), Math.round(.29 / sp), function (u, v) {
      var f = .5 + .5 * sin(u * 2 * PI * 9);
      return mul3(mix3(hex('#F08FB4'), cream, f), mix(.4, .9, f));
    }, sz * .92, function (u, v) { return Math.abs(u - .5) * 1.5 + v * .12; }, [.045, .018, .034], 30, 3);
    // kurdele: lila, tavşanın fiyongu gibi
    var li = hex('#C9B4FA'), lh = hex('#F4EDFF');
    function shine(u, v) { return mul3(mix3(li, lh, Math.pow(Math.abs(cos((u - .5) * 9)), 3) * .8), (u < .06 || u > .94 || v > .95) ? 1.1 : mix(.5, .85, v)); }
    [-1, 1].forEach(function (sd) {
      bow.surf(function (u, v) {
        var b = u * 2 - 1, w = .02 + .10 * (v < .62 ? Math.pow(v / .62, .8) : Math.sqrt(Math.max(0, 1 - Math.pow((v - .62) / .4, 2))));
        return [sd * v * .27, KNOT + .012 + b * w + .075 * v, .15 + .07 * sin(PI * v) * (1 - b * b * .5)];
      }, Math.round(.2 / sp), Math.round(.27 / sp), shine, sz, function (u, v) { return .1 + v * .4; }, [.06, .045, .10], 5, 7);
      bow.surf(function (u, v) {
        var b = u * 2 - 1;
        return [sd * (.02 + .13 * v + .022 * sin(v * 6)) + b * mix(.022, .042, v), KNOT - .01 - v * .36 + (v > .85 ? Math.abs(b) * -.03 * (v - .85) / .15 : 0), .2 + .02 * sin(v * 7)];
      }, Math.round(.075 / sp) + 1, Math.round(.37 / sp), shine, sz, function (u, v) { return .3 + v * .45; }, [.06, .045, .10], 2, 8);
    });
    bow.surf(function (u, v) { var a = (u - .5) * PI, b = (v - .5) * PI; return [sin(a) * .05, KNOT + .012 + sin(b) * .046, .21 + cos(a) * cos(b) * .03]; }, Math.round(.11 / sp), Math.round(.10 / sp), function (u, v) { return mix3(li, lh, sin(PI * u) * .6); }, sz, 0, [.07, .05, .11], 4, 4);
    // etiketin ipi
    for (i = 0; i < 26; i++) { var k = i / 25; bow.dot([mix(.05, TAG[0], k), mix(KNOT, TAG[1], k) - .05 * sin(PI * k), .25], [.95, .85, .9], sz * .5, .8 + k * .12, DOT); }
    bq = { green: bake(green), wrap: bake(wrap), bow: bake(bow) };
  }
  var TAG = [.27, -.50, .25];

  /* ------------------------------------------------------------------
     Havada süzülen yapraklar ve ışıltılar
  ------------------------------------------------------------------ */
  var air = null;
  function makeAir() {
    if (air) return;
    air = { list: [], data: null, g: null };
    for (var i = 0; i < 70; i++) air.list.push({ x: rr(-1, 1), y: rr(-1.1, 1.2), z: rr(-.6, 1), v: rr(.03, .09), p: rr(0, 6), pet: i < 34, c: i < 34 ? TONES[i % 4][1] : [1, .86, .93] });
    air.data = new Float32Array(700);
    air.g = { pb: gl.createBuffer(), pn: 70, mb: null };
    gl.bindBuffer(gl.ARRAY_BUFFER, air.g.pb); gl.bufferData(gl.ARRAY_BUFFER, air.data, gl.DYNAMIC_DRAW);
  }
  function stepAir(dt) {
    air.list.forEach(function (o, i) {
      o.y += (o.pet ? -o.v : o.v * .4) * dt * (calm ? 0 : 1);
      if (o.y < -1.15) o.y = 1.15; else if (o.y > 1.2) o.y = -1.15;
      var t = clock * .6 + o.p, b = o.pet ? .75 : .35 + .65 * Math.pow(.5 + .5 * sin(clock * 1.4 + o.p * 5), 3);
      air.data.set([o.x * asp * 1.05 + sin(t) * .06, o.y, o.z, o.c[0] * b, o.c[1] * b, o.c[2] * b, o.pet ? PETAL : (i % 3 ? DOT : STAR), o.pet ? .034 + .008 * sin(t * 2) : (i % 3 ? .009 : .022), 0, i / 70], i * 10);
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, air.g.pb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, air.data);
  }

  /* ------------------------------------------------------------------
     Işıltılar: uçan güllerin arkasında kalan iz ve yerine oturunca saçılanlar
  ------------------------------------------------------------------ */
  var SN = 1500, sparks = null;
  function makeSparks() {
    if (!sparks) {
      sparks = { data: new Float32Array(SN * 10), g: { pb: gl.createBuffer(), pn: SN, mb: null } };
      gl.bindBuffer(gl.ARRAY_BUFFER, sparks.g.pb); gl.bufferData(gl.ARRAY_BUFFER, sparks.data, gl.DYNAMIC_DRAW);
    }
    sparks.next = 0; sparks.list = [];
    for (var i = 0; i < SN; i++) sparks.list.push({ age: 9, life: 1 });
  }
  function spark(p, v, life, size, col, glyph) {
    if (calm || !sparks) return;
    var o = sparks.list[sparks.next++ % SN], q = Math.random();
    o.x = p[0]; o.y = p[1]; o.z = p[2]; o.vx = v[0]; o.vy = v[1]; o.vz = v[2];
    o.age = 0; o.life = life; o.size = size; o.col = col; o.ph = q * 6; o.gl = q < .16 ? HEART : q < .5 ? STAR : DOT;
    if (glyph !== undefined) o.gl = glyph;
    if (o.gl === DOT) o.size *= .42;
  }
  function burst(p, n, speed, col, size) {
    for (var i = 0; i < n; i++) {
      var a = rand(0, 2 * PI), q = rand(.35, 1) * speed;
      spark([p[0] + cos(a) * .05, p[1] + sin(a) * .05, p[2] + .1], [cos(a) * q, sin(a) * q + .05, rand(-.1, .3)], rand(.9, 1.9), rand(.6, 1.2) * size, col);
    }
  }
  function stepSparks(dt) {
    var live = 0;
    sparks.list.forEach(function (o, i) {
      o.age += dt;
      if (o.age >= o.life) { sparks.data[i * 10 + 1] = 9; return; }
      live++;
      var drag = Math.exp(-1.5 * dt), k = o.age / o.life;
      o.vx *= drag; o.vy = o.vy * drag - .07 * dt; o.vz *= drag;
      o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
      var b = smooth(0, .12, k) * (1 - k) * (1.15 + .45 * sin(o.age * 13 + o.ph));
      sparks.data.set([o.x, o.y, o.z, o.col[0] * b, o.col[1] * b, o.col[2] * b, o.gl, o.size * (1 - k * .5) * (nightK ? Math.min(1, b * 1.7) : 1), 0, i / SN], i * 10);
    });
    if (live) { gl.bindBuffer(gl.ARRAY_BUFFER, sparks.g.pb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, sparks.data); }
    return live;
  }

  /* ------------------------------------------------------------------
     Sahne akışı. Bütün zamanlama tek saatten (clock) gelir.
  ------------------------------------------------------------------ */
  var stage = $('gift'), say = $('giftSay'), letterEl = $('giftLetter'), textEl = $('giftText'), hint = $('giftHint');
  var tag = $('giftTag'), wish = $('giftWish'), exitBtn = $('giftExit'), msgBtn = $('msgBunny'), pop = $('msgPop');
  var KEY = 'tavsan-mesaj-' + (G.id || 1), wasRead = false;
  try { wasRead = localStorage.getItem(KEY) === '1'; } catch (e) {}
  var N = TV.gece ? window.CONTENT.gece : null, NKEY = 'tavsan-gece-' + (N && N.id || 1), nightRead = !N, mode = 'mektup', night = null, frameDt = 0;
  if (N) try { nightRead = localStorage.getItem(NKEY) === '1'; } catch (e) {}

  var running = false, clock = 0, last = 0, scene = '', t0 = 0, jobs = [], wait = null;
  var chars = [], ci = 0, nextChar = 0, typing = false, gardenAt = -1, endAt = -1, bunnyIn = -1, bunnyOut = -1, envIn = -1, openAt = -1, hopAt = -9;
  var mx = 0, my = 0, ex = 0, ey = 0;

  function after(s, fn) { jobs.push({ t: clock + s, f: fn }); }
  function since(t) { return t < 0 ? -1 : clock - t; }
  function ask(fn, text) {
    var end = letterEl.offsetTop + letterEl.offsetHeight / 2;   // geçiş sürerken de doğru kalsın diye dönüşümsüz ölçü
    hint.style.top = scene === 'letter' ? Math.min(end + 16, window.innerHeight - 44) + 'px' : 'auto';
    wait = fn; hint.textContent = text || G.hint || 'bir yere dokun'; hint.classList.add('on'); stage.classList.add('can-tap');
  }

  // Mektubu harf harf hazırla. Yer baştan ayrılır, yazarken satırlar zıplamaz.
  function buildText(el, text, last) {
    var out = [];
    el.textContent = '';
    var paras = String(text).split(/\n+/).filter(function (p) { return p.trim(); });
    if (last) paras.push(last);
    paras.forEach(function (par, pi) {
      var p = document.createElement('p');
      if (last && pi === paras.length - 1) p.className = 'last';
      par.trim().split(/\s+/).forEach(function (word, wi) {
        if (wi) p.appendChild(document.createTextNode(' '));
        var w = document.createElement('span'); w.className = 'w';
        var units = window.Intl && Intl.Segmenter ? Array.from(new Intl.Segmenter('tr', { granularity: 'grapheme' }).segment(word), function (s) { return s.segment; }) : Array.from(word);
        units.forEach(function (ch, k) {
          var c = document.createElement('span'); c.className = 'c';
          TV.setText(c, ch);
          w.appendChild(c);
          var hold = 1;
          if (k === units.length - 1) hold = /[.!?…]/.test(ch) ? 9 : /[,;:]/.test(ch) ? 5 : 1.6;
          out.push({ el: c, hold: hold });
        });
        p.appendChild(w);
      });
      if (out.length) out[out.length - 1].hold = pi === paras.length - 2 && last ? 22 : 14;
      el.appendChild(p);
    });
    return out;
  }

  function bloomSound(i) { var s = [523, 587, 659, 784, 880, 1047, 1175, 1319]; Sound.bell(s[(i * 3) % 8], 0, .045); }

  /* arka plan şarkısı (content.js: gift.music). Sahneyle yavaşça açılır, siteye dönünce kısılır */
  var scrollY = 0, scrollGoal = 0;
  var song = null, songs = {}, songVol = .35, songTimer = 0, songLive = false, songEnd = false, songK = 0;
  var SONG_IN = 10, SONG_OUT = 1.6;          // açılma ve kısılma süresi (saniye)
  function songStep() {
    if (document.hidden || !song) return;
    songK = clamp(songK + (songEnd ? -.05 / SONG_OUT : songLive ? .05 / SONG_IN : 0), 0, 1);
    song.volume = clamp(songVol, 0, 1) * songK * songK;
    song.muted = !songLive || !Sound.isOn();
    if (songEnd && songK <= 0) { clearInterval(songTimer); songTimer = 0; song.pause(); }
  }
  // tarayıcı izin versin diye tıklama anında sessizce açılır, songBegin ile baştan duyulur
  function songOn() {
    // yıldızlı sahnenin kendi şarkısı varsa o çalar (content.js: gece.music)
    var own = mode === 'gece' && window.CONTENT.gece.music, S = own ? window.CONTENT.gece : G;
    if (song) song.pause();
    song = null;
    if (!S.music) return;
    song = songs[S.music];
    if (!song) { song = songs[S.music] = new Audio('music/' + encodeURIComponent(S.music)); song.loop = true; }
    songVol = S.musicVolume === undefined ? .35 : +S.musicVolume;
    songLive = songEnd = false; songK = 0; song.volume = 0; song.muted = true;
    var p = song.play(); if (p && p.catch) p.catch(function () {});   // dosya yoksa sahne şarkısız sürer
    if (!songTimer) songTimer = setInterval(songStep, 50);
  }
  function songBegin() {
    if (!song) return;
    try { song.currentTime = 0; } catch (e) {}
    songLive = true;
  }
  document.addEventListener('visibilitychange', function () {
    if (!song || !songTimer) return;
    if (document.hidden) song.pause(); else { var p = song.play(); if (p && p.catch) p.catch(function () {}); }
  });

  function start(kind) {
    mode = kind === 'gece' && N ? 'gece' : 'mektup';
    if (night) night.hide();
    if (!G.soundEffects) Sound.hush(true);
    songOn();
    pop.hidden = true; msgBtn.setAttribute('aria-expanded', 'false');
    Sound.unlock();
    Sound.tone(220, 0, 2.2, 'sine', .12, 82); Sound.noise(0, 1.8, .05, 900, 160, .6);
    stage.hidden = false;
    letterEl.className = 'gift-letter'; letterEl.scrollTop = scrollY = scrollGoal = 0;
    [say, hint, tag, exitBtn].forEach(function (e) { e.classList.remove('on'); });
    stage.classList.remove('can-tap');
    say.textContent = G.say || ''; stage.classList.toggle('gece', mode === 'gece'); tag.firstChild.textContent = G.tag || ''; exitBtn.textContent = G.exit || 'Siteye dön';
    $('giftLetterFull').textContent = '';
    wish.textContent = '';
    chars = buildText(textEl, G.letter, G.letterEnd);
    ci = 0; typing = false; wait = null; jobs = []; clock = 0; last = 0; scene = 'bunny';
    gardenAt = endAt = bunnyIn = bunnyOut = envIn = openAt = -1; hopAt = -9; aura = 0; glow = 1; builtFor = 0; nightK = 0;
    void stage.offsetWidth;
    stage.classList.add('on');
    document.body.classList.add('gift-open');
    stage.focus({ preventScroll: true });
    ['site', 'secret', 'msgBunny'].forEach(function (id) { $(id).inert = true; });
    setTimeout(function () { if (running) document.documentElement.classList.add('gift-on'); resize(); }, 1700);
    running = true;

    var ok = initGL();
    resize();
    var fonts = document.fonts && document.fonts.load ? document.fonts.load('700 40px Quicksand') : null;
    if (mode === 'gece') {
      scene = 'gece'; chars = [];
      if (!night) night = TV.gece(engine);
      Promise.resolve(fonts).catch(function () {}).then(function () { return night.begin(ok); }).catch(function (e) { console.error(e); }).then(function () { window.requestAnimationFrame(frame); });
      return;
    }
    Promise.resolve(fonts).catch(function () {}).then(function () {
      if (!ok) return;
      return makeBunny().then(function () { makeEnvelope(); makeAir(); makeSparks(); });
    }).catch(function (e) { console.error(e); }).then(function () {
      window.requestAnimationFrame(frame);
      after(1.7, function () { bunnyIn = clock; Sound.bell(1568, .3, .05); Sound.bell(2093, .9, .04); });
      after(3.0, songBegin);                 // tavşan aydınlanmaya başlarken
      after(3.4, function () { Sound.tone(262, 0, 2.6, 'sine', .05, 392); });
      after(6.6, function () { place(); say.classList.add('on'); hopAt = clock; Sound.hop(); });
      after(8.4, function () { envIn = clock; Sound.twinkle(); Sound.bell(1319, .3, .05); });
      after(10.2, function () { ask(openLetter); });
    });
    // güller ilk kez gerekmeden önce arada hazırlansın
    after(4.5, function () { if (gl && !roseHi) { roseHi = bake(roseGeo(.044, 9)); roseLo = bake(roseGeo(.062, 7)); } });
    after(5.2, function () { if (gl) makeBouquet(); });
  }

  function openLetter() {
    scene = 'letter'; openAt = clock; bunnyOut = clock + .5;
    say.classList.remove('on');
    Sound.envelope();
    after(.1, function () { if (gl) makeGarden(); });
    after(1.5, function () { letterEl.classList.add('on'); $('giftLetterFull').textContent = G.letter + ' ' + (G.letterEnd || ''); });
    after(2.6, function () {
      if (wasRead) {                          // daha önce okunduysa hazır gelsin
        chars.forEach(function (c) { c.el.classList.add('on'); });
        ci = chars.length; gardenAt = clock; letterDone();
      } else { typing = true; nextChar = clock; after(2.5, function () { gardenAt = clock; }); }
    });
  }
  function typeStep() {
    var sp = (Number(G.speed) || 55) / 1000, n = 0;
    while (typing && clock >= nextChar && n++ < 4) {
      if (ci >= chars.length) { typing = false; letterDone(); return; }
      var c = chars[ci++];
      c.el.classList.add('on');
      if (ci % 2) Sound.tick();
      nextChar += sp * c.hold;
      // uzun mektupta kâğıt kendiliğinden kayar
      var bottom = c.el.offsetTop + c.el.offsetHeight + 40;
      scrollGoal = Math.max(0, bottom - letterEl.clientHeight);
    }
  }
  function letterDone() {
    letterEl.classList.add('done');
    Sound.done();
    after(wasRead ? 2.2 : 1.6, function () { ask(giveFlowers); });
  }
  function gardenTime() {                     // bahçe, mektup biterken dolmuş olsun
    if (wasRead) return 5;
    var total = 0; chars.forEach(function (c) { total += c.hold; });
    return clamp(total * (Number(G.speed) || 55) / 1000 - 5, 7, 90);
  }

  // Buketin zaman çizelgesi (saniye): güller sırayla uçar, yeşillik, kâğıt, fiyonk, etiket, parlama, yazı
  var FL = { fly: .9, gap: .36, dur: 2.8, green: 4.0, wrap: 5.7, bow: 7.4, tag: 8.9, shine: 9.4, wish: 10.4 };
  var TURN = [8, 5, 6, 3, 4, 7, 1, 2, 0];     // her gülün sırası: önce arkadakiler, en son ortadaki
  function giveFlowers() {
    scene = 'bouquet'; endAt = clock;
    if (gl) { makeBouquet(); if (!roses.length) makeGarden(); }
    roses.forEach(function (r) { r.from = r.open; r.b0 = r.bright; r.f0 = r.fade; });
    Array.prototype.forEach.call(textEl.querySelectorAll('.w'), function (w) {
      w.style.setProperty('--dx', rand(-70, 70) + 'px'); w.style.setProperty('--dy', rand(-150, -40) + 'px');
      w.style.setProperty('--dr', rand(-25, 25) + 'deg'); w.style.setProperty('--dl', rand(0, 1.1).toFixed(2) + 's');
    });
    void letterEl.offsetWidth;
    letterEl.classList.add('bye');
    Sound.noise(0, 1.6, .05, 500, 2600, .6);
    after(FL.wrap, function () { Sound.noise(0, 1.5, .035, 1400, 3400, .7); });
    after(FL.bow, function () { Sound.twinkle(); });
    after(FL.tag, function () { place(); tag.classList.add('on'); Sound.twinkle(); });
    after(FL.shine - .15, function () { if (gl) burst(apply(bouquetM(clock, calm ? 0 : 1, -1), [0, .3, .5]), 90, 1.5, [1, .86, .93], .05); [784, 988, 1175, 1568, 2093].forEach(function (f, i) { Sound.bell(f, i * .11, .07); }); });
    after(FL.wish, function () { writeWish(G.wish || '', 'bouquet'); });
  }
  function writeWish(text, sc) {
    var w = buildText(wish, text), i = 0;
    wish.innerHTML = '';
    var words = []; w.forEach(function (c) { var p = c.el.parentNode; if (words.indexOf(p) < 0) words.push(p); });
    words.forEach(function (p, k) { if (k) wish.appendChild(document.createTextNode(' ')); wish.appendChild(p); });
    (function next() {
      if (scene !== sc) return;
      if (i < w.length) { w[i++].el.classList.add('on'); if (i % 2) Sound.tick(); after(.065, next); return; }
      after(.3, function () {
        if (words.length) words[words.length - 1].insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 22" role="img" aria-label="beyaz kalp"><path d="M12 21C4 15 1 11 1 7a5.5 5.5 0 0 1 11-1.6A5.5 5.5 0 0 1 23 7c0 4-3 8-11 14z"/></svg>');
        Sound.done(); markRead();
      });
      after(2.8, function () { exitBtn.classList.add('on'); });
    })();
  }
  function rand(a, b) { return a + Math.random() * (b - a); }

  function markRead() {
    if (mode === 'gece') nightRead = true; else wasRead = true;
    try { localStorage.setItem(mode === 'gece' ? NKEY : KEY, '1'); } catch (e) {}
    msgBtn.classList.toggle('unread', unread()); label(); drawPast();
  }
  function leave() {
    if (!running || scene === 'leave') return;
    scene = 'leave'; wait = null; jobs = []; songEnd = true;
    document.documentElement.classList.remove('gift-on');
    document.body.classList.remove('gift-open');
    ['site', 'secret', 'msgBunny'].forEach(function (id) { $(id).inert = false; });
    stage.classList.remove('on');
    Sound.chime();
    setTimeout(function () { Sound.hush(false); running = false; stage.hidden = true; msgBtn.focus({ preventScroll: true }); }, calm ? 60 : 1650);
  }

  /* HTML parçalarının (balon, etiket) sahnedeki yeri */
  function project(x, y, z) { var w = CAM / (CAM - z); return [(x * w / asp * .5 + .5) * window.innerWidth, (.5 - y * w * .5) * window.innerHeight]; }
  function bunnyScale() { return Math.min(1, asp * 2 * .74 / .98); }
  function place() {
    var s = bunnyScale(), p;
    if (phone) { p = project(0, .62 * s + .12, 0); say.style.left = '50%'; say.style.translate = '-50% -100%'; }
    else { p = project(.40 * s, .40 * s, 0); say.style.left = p[0] + 'px'; say.style.translate = '0 -100%'; }
    say.style.top = p[1] + 'px';
  }

  /* ------------------------------------------------------------------
     Kare kare
  ------------------------------------------------------------------ */
  var slow = 0;
  function frame(ts) {
    if (!running) return;
    var raw = last ? (ts - last) / 1000 : .016, dt = clamp(raw, 0, .05);
    last = ts; clock += dt; frameDt = dt;
    for (var i = 0; i < jobs.length; i++) if (jobs[i].t <= clock) { var j = jobs.splice(i--, 1)[0]; j.f(); }
    if (typing) typeStep();
    if (typing) { scrollY += (scrollGoal - scrollY) * Math.min(1, dt * 2.5); letterEl.scrollTop = scrollY; }
    // yavaş bilgisayarda çözünürlüğü düşür, akıcılık kalsın
    slow = raw > .030 && raw < .3 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 45 && scale > .6) { scale *= .75; slow = 0; resize(); }
    if (mode === 'gece') night.step();
    if (gl) { try { (mode === 'gece' ? night.render : render)(dt); } catch (e) { console.error(e); gl = null; } }
    window.requestAnimationFrame(frame);
  }

  function render(dt) {
    var list = [], t = clock, idle = calm ? 0 : 1, k;
    ex += (mx - ex) * Math.min(1, dt * 5); ey += (my - ey) * Math.min(1, dt * 5);
    glow = 1.05;
    stepLean(dt);

    /* --- tavşan --- */
    var bi = since(bunnyIn), bo = bunnyOut < 0 ? -1 : t - bunnyOut;
    if (bunny && bi >= 0 && bo < 1.8) {
      var out = bo > 0 ? smooth(0, 1.7, bo) : 0;
      var lit = smooth(1.0, 5.0, bi), s = bunnyScale(), h = t - hopAt;
      var up = h >= 0 && h < 1.1 ? Math.abs(sin(h / 1.1 * 2 * PI)) * .055 * (h < .55 ? 1 : .55) : 0;
      var br = 1 + .012 * sin(t * 1.9) * idle;
      var B = chain(T(0, .04 + up * idle - out * .25, 0), RY((ex * .16 + sin(t * .5) * .05) * idle), RX(ey * .07 * idle), S(s * (2 - br), s * br, s));
      var f = 1 - out, sc = out * .5, b1 = mix(.25, 1.02, lit);
      var c = t % 4.3, blink = c < .16 ? sin(c / .16 * PI) : 0;
      if (bi < 1.6) blink = Math.max(blink, 0);
      var wig = h >= 0 && h < 1.4 ? sin(h * 16) * .10 * (1 - h / 1.4) : 0;
      list.push({ g: bunny.earL, M: chain(B, T(bx(78), by(94), 0), RZ((-.03 + .06 * sin(t * 1.7) + wig) * idle)), grow: lit * 1.1, bright: b1, fade: f, scatter: sc });
      list.push({ g: bunny.earR, M: chain(B, T(bx(124), by(94), 0), RZ((.03 - .06 * sin(t * 1.45 + 1) - wig) * idle)), grow: lit * 1.1, bright: b1, fade: f, scatter: sc });
      list.push({ g: bunny.body, M: B, grow: lit * 1.1, bright: b1, fade: f, scatter: sc });
      list.push({ g: bunny.lids, M: B, bright: b1, fade: blink > .45 ? f * lit : 0, scatter: sc });
      var look = chain(B, T(ex * .016, by(140) + ey * .012, 0), S(1, Math.max(.08, 1 - blink), 1));
      list.push({ g: bunny.eyes, M: look, bright: b1, fade: blink > .6 ? 0 : f * smooth(0, 1.2, bi), scatter: sc });
      list.push({ g: bunny.shine, M: look, bright: 1.1, fade: blink > .6 ? 0 : f * smooth(0, .7, bi), scatter: sc });
      aura = Math.max(aura, 0); aura += (lit * (1 - out) * .8 - aura) * Math.min(1, dt * 2);
    }

    /* --- zarf --- */
    var ei = since(envIn), oa = since(openAt);
    if (env && ei >= 0 && oa < 3.2) {
      var a = smooth(0, 1.5, ei), z = oa < 0 ? 0 : smooth(0, .9, oa), es = bunnyScale() * mix(.64, 1.2, z);
      var gone = oa < 0 ? 0 : smooth(1.7, 2.9, oa);
      var E = chain(T(0, mix(-.40, -.12, z) + .012 * sin(t * 2) * idle - gone * .7, mix(.5, .7, z)), RZ(.03 * sin(t * 1.3) * idle * (1 - z)), S(es));
      var o = { fade: a * (1 - gone), scatter: (1 - a) * .9 + gone * .5, grow: a * 1.3, bright: 1.05 };
      var ang = oa < 0 ? 0 : smooth(.45, 1.25, oa) * PI * .96;
      function part(g, M, br) { list.push({ g: g, M: M, fade: o.fade, scatter: o.scatter, grow: o.grow, bright: br || o.bright }); }
      part(env.back, E, 1);
      if (ang > PI * .5) part(env.flap, chain(E, T(0, EH, -.015), RX(-ang)), .8);
      if (oa > .8) part(env.sheet, chain(E, T(0, smooth(1, 2, oa) * EH * 1.5, 0)));
      part(env.body, E);
      if (ang <= PI * .5) part(env.flap, chain(E, T(0, EH, .03), RX(-ang)));
    }

    /* --- bahçe ve buket --- */
    var ga = since(gardenAt), fin = since(endAt);
    if (ga >= 0 && stems && roseHi) {
      var span = gardenTime(), all = ga / span * 1.02;
      var stay = fin < 0 ? 1 : 1 - smooth(1.6, 4.8, fin);
      if (stay > 0) {
        list.push({ g: grass, M: T(0, 0, 0), grow: ga / 3, bright: .9 * stay, fade: smooth(0, .3, stay), wind: 2.4 });
        list.push({ g: stems, M: T(0, 0, 0), grow: all, bright: stay, fade: smooth(0, .3, stay), wind: 1 });
      }
      if (fin < 0) aura += (.35 - aura) * Math.min(1, dt);
      var BM = bouquetM(t, idle, fin);
      roses.forEach(function (r) {
        var age = ga - (r.birth + .05) * span;
        if (age < 0 && fin < 0) return;
        if (!r.rang && age >= 0) { r.rang = true; if (fin < 0) bloomSound(r.n); }
        var breath = .5 + .5 * sin(t * .75 + r.ph);
        if (fin < 0) {
          r.fade = smooth(0, .5, age);
          r.open = smooth(.5, 6, age) * (1 - .11 * breath * idle * smooth(5, 9, age));   // açılmış gül nefes alır
          r.bright = mix(.42, 1.0, smooth(1.5, 9, age));       // açılan gül yavaşça parlar
        }
        // sapıyla birlikte rüzgârda salınır, fareye doğru eğilir
        var wd = windAt(r.home[0], r.home[1], calm ? 0 : t);
        var P = [r.home[0] + wd[0], r.home[1] + wd[1], r.home[2]];
        var sca = r.s * mix(.42, 1, smooth(0, 4.5, Math.max(0, age))) * (1 + .018 * sin(t * .75 + r.ph + 1) * idle);
        var sw = sin(t * .8 + r.ph) * .05 * idle, rx = r.rx - wd[1] * 1.5 + sin(t * .62 + r.ph * 2) * .05 * idle, rz = r.rz + sw - wd[0] * 2.4, ry = r.ry;
        var gz = roseHi, M = null, lit = 1;
        if (fin >= 0 && !r.main) {             // bukete girmeyenler oldukları yerde usulca söner
          var q = smooth(1.1 + (r.n % 7) * .22, 3.6 + (r.n % 7) * .22, fin);
          r.bright = r.b0 * (1 - q); r.fade = r.f0 * (1 - smooth(.75, 1, q));
          if (q > .1 && q < .9 && r.f0 > .5 && Math.random() < dt * 5) spark([P[0] + rand(-.6, .6) * sca, P[1] + rand(-.4, .6) * sca, P[2] + .15], [rand(-.03, .03), rand(.08, .2), 0], rand(1, 1.8), .034, r.col[2]);
        } else if (fin >= 0) {
          var sp = SPOT[r.n], turn = TURN[r.n], st = FL.fly + turn * FL.gap, x = clamp((fin - st) / FL.dur, 0, 1);
          x = 1 - Math.pow(1 - x, 1.25); k = x * x * x * (x * (6 * x - 15) + 10);       // yumuşak kalkış, daha yumuşak iniş
          var D = apply(BM, sp), side = P[0] < 0 ? -1 : 1, done = fin - st - FL.dur, mid = sin(PI * k);
          P[1] -= .035 * sin(PI * clamp((fin - st + .55) / .75, 0, 1));                  // kalkmadan önce hafifçe çöker
          var C1 = [P[0] + side * .08, P[1] + .42, P[2] + .35], C2 = [D[0] + side * .30, D[1] + .30, D[2] + .42], i1 = 1 - k;
          var N = [0, 1, 2].map(function (i) { return i1 * i1 * i1 * P[i] + 3 * i1 * i1 * k * C1[i] + 3 * i1 * k * k * C2[i] + k * k * k * D[i]; });
          var sN = mix(sca, BM.k * sp[3] / .95, k);
          if (done > 0) sN *= 1 + .08 * Math.exp(-4.5 * done) * sin(9 * done);           // yerine otururken minicik esner
          M = chain(T(N[0], N[1], N[2]), RY(BM.yaw * k), RZ(BM.roll * k), RZ(mix(rz, sp[5] + sw * .25, k) + mid * side * .32), RX(mix(rx, sp[4], k)), RY(ry - side * k * 2.6), S(sN));
          r.fade = mix(r.f0, 1, smooth(0, 1.1, fin));
          r.open = mix(r.from, 1 - .05 * breath * idle, smooth(0, 1, (fin - st + .4) / (FL.dur + .4)));
          r.bright = mix(r.b0, .98, k) + mid * .16;
          lit = 1 + .45 * Math.exp(-Math.pow((done + .05) / .28, 2));
          if (k > .015 && k < .985) {
            r.em = (r.em || 0) + dt * (phone ? 42 : 66) * (.35 + mid);
            while (r.em > 1) { r.em--; spark([N[0] + rand(-.7, .7) * sN, N[1] + rand(-.7, .5) * sN, N[2] - .05], [rand(-.05, .05), rand(-.06, .05), rand(-.05, .05)], rand(.9, 2), rand(.028, .058), Math.random() < .6 ? r.col[2] : [1, .93, .97]); }
          }
          if (done > -.12 && !r.sat) { r.sat = true; burst([D[0], D[1], D[2] + .12], 12, .55, r.col[2], .036); Sound.bell([523, 587, 659, 784, 880, 1047, 1175, 1319, 1568][turn], 0, .065); }
        }
        if (!M) M = chain(T(P[0], P[1], P[2]), RZ(rz), RX(rx), RY(ry), S(sca));
        if (!r.main && (phone || r.s < .15)) gz = roseLo;
        list.push({ g: gz, col: r.col, M: M, open: r.open, fade: r.fade, bright: r.bright * lit * pulse(fin, r.n) });
      });
      if (fin >= 0 && bq) {
        var BM2 = BM, pb = pulse(fin, 4);
        var gs = mix(.55, 1, smooth(FL.green, FL.green + 2.6, fin)), ws = mix(1.22, 1, smooth(FL.wrap, FL.wrap + 2.1, fin)), bt = clamp((fin - FL.bow) / 1.1, 0, 1), bs = 1 + 2.4 * Math.pow(bt - 1, 3) + 1.4 * Math.pow(bt - 1, 2);
        list.push({ g: bq.green, M: chain(BM, T(0, .33, 0), S(gs), T(0, -.33, 0)), grow: (fin - FL.green) / 2.9, bright: .95 * pb, fade: smooth(FL.green, FL.green + 1.2, fin) });
        list.push({ g: bq.wrap, M: chain(BM, T(0, KNOT, 0), S(ws, 1, ws), T(0, -KNOT, 0)), grow: (fin - FL.wrap) / 2.1, bright: 1 * pb, fade: smooth(FL.wrap, FL.wrap + .4, fin) });
        if (bt > 0) list.push({ g: bq.bow, M: chain(BM, T(0, KNOT, .2), S(Math.max(.02, bs)), T(0, -KNOT, -.2)), grow: (fin - FL.bow) / 1.3, bright: 1.05 * pb, fade: 1 });
        aura += (smooth(1.5, 9, fin) * .95 - aura) * Math.min(1, dt); auraY = .58;
        glow = mix(1.05, 1.25, smooth(FL.shine - 1, FL.shine + .4, fin)) + .06 * sin(t * 1.3) * idle * smooth(11, 12, fin);
        var sc2 = BM2.k, tp = apply(BM2, TAG), pp = project(tp[0], tp[1], tp[2]);
        tag.style.fontSize = clamp(sc2 * window.innerHeight * .034, 15, 42) + 'px';
        tag.style.transform = 'translate(' + pp[0].toFixed(1) + 'px,' + pp[1].toFixed(1) + 'px) translateY(-50%) rotate(' + (12 + sin(t * .9) * 2.5 * idle).toFixed(2) + 'deg)';
      }
    } else auraY = .5;

    if (air && (ga >= 0 || bi > 2)) { stepAir(dt); list.push({ g: air.g, M: T(0, 0, 0), fade: ga >= 0 ? smooth(1, 5, ga) : smooth(2, 5, bi) * .5, bright: 1 }); }
    if (sparks && stepSparks(dt)) list.push({ g: sparks.g, M: T(0, 0, 0), bright: 1.25 });
    draw(list);
  }
  function roseSize(M) { return Math.hypot(M[0], M[1], M[2]); }
  function pulse(fin, n) { return fin < 0 ? 1 : 1 + .55 * Math.exp(-Math.pow((fin - FL.shine - (n || 0) * .05) / .55, 2)) + .14 * smooth(FL.shine, FL.shine + 1, fin); }
  // Güllerin fareye eğilmesi. Farenin hızından bağımsız: fare uzağa sıçrarsa güller önce yavaşça
  // doğrulur (k söner), sonra yeni yerdekiler aynı yavaşlıkta eğilir. Fare yakındaysa ağır ağır izler.
  var lean = { x: 0, y: 0, k: 0, kv: 0, vx: 0, vy: 0, turn: 0 };
  function stepLean(dt) {
    var tx = mx * asp - lean.x, ty = my - lean.y, d = Math.hypot(tx, ty), far = d > .55, w = 1.5;
    if (far && lean.k < .02) { lean.x += tx; lean.y += ty; lean.vx = lean.vy = 0; far = false; d = 0; }
    lean.kv += (((far || calm ? 0 : 1) - lean.k) * w * w - 2 * w * lean.kv) * dt; lean.k = clamp(lean.k + lean.kv * dt, 0, 1);
    var v = far || d < .001 ? 0 : Math.min(d * .9, .16) / d, e = Math.min(1, dt * 2);
    lean.vx += (tx * v - lean.vx) * e; lean.vy += (ty * v - lean.vy) * e;
    lean.x += lean.vx * dt; lean.y += lean.vy * dt;
    lean.turn += clamp((mx - lean.turn) * .9, -.3, .3) * dt;            // buketin dönüşü de aynı yavaşlıkta
  }
  function windAt(x, y, t) {                  // VS_GEN içindeki wind() ile aynı
    var h = Math.max(0, y + 1.12);
    var a = .5 * sin(t * 1.1 - x * 2.1) + .3 * sin(t * 1.9 - x * 3.7 + 1.3) + .2 * sin(t * .53 + x * 1.2);
    var d = a * (.65 + .35 * sin(t * .37 - x * .8)) * .085 * h * (.65 + .25 * h);
    var lx = lean.x - x, ly = lean.y - y, w = Math.exp(-(lx * lx + ly * ly) * 5) * .28 * Math.min(h, 1) * lean.k;
    return [d + lx * w, ly * w * .6 - Math.abs(d) * .15];
  }
  function bouquetM(t, idle, fin) {
    var k = Math.min(.88, asp * 2 * .92 / 1.56) * (1 + .035 * Math.exp(-Math.pow((fin - FL.shine) / .5, 2)));
    var yaw = (sin(t * .42) * .13 + lean.turn * .10) * idle, roll = sin(t * .6) * .012 * idle;
    var M = chain(T(0, phone ? .08 : .09, 0), RY(yaw), RZ(roll), S(k));
    M.k = k; M.yaw = yaw; M.roll = roll; return M;
  }
  function apply(M, p) { return [0, 1, 2].map(function (i) { return M[i] * p[0] + M[4 + i] * p[1] + M[8 + i] * p[2] + M[12 + i]; }); }

  /* ------------------------------------------------------------------
     Olaylar
  ------------------------------------------------------------------ */
  function unread() { return N ? !nightRead : !wasRead; }
  function label() { msgBtn.setAttribute('aria-label', !unread() ? 'Tavşanın getirdiği mesajı tekrar oku' : 'Tavşan sana seslenmek istiyor, 1 yeni mesaj'); }
  $('msgTease').textContent = (N || G).tease || ''; $('msgGo').textContent = (N || G).teaseButton || 'Mesaja git';
  /* geçmiş mesajlar: yeni mesaj gelince eskisi silinmez, burada durur. Yenisi de okununca eklenir */
  var past = $('pastSec'), pastList = $('pastList'), PC = window.CONTENT.gecmis || {};
  function drawPast() {
    var items = [];
    if (N && nightRead) items.push(['gece', N]);
    if (N || wasRead) items.push(['mektup', G]);
    pastList.textContent = '';
    items.forEach(function (it) {
      var li = document.createElement('li'), b = document.createElement('button'), t = document.createElement('strong'), d = document.createElement('span');
      b.type = 'button'; b.className = 'past-card ' + it[0];
      t.textContent = it[1].title || 'Mesaj'; d.textContent = it[1].date || '';
      b.innerHTML = '<i class="past-env" aria-hidden="true">' + (it[0] === 'gece' ? '☾' : '♥') + '</i>';
      b.appendChild(t); b.appendChild(d); b.addEventListener('click', function () { start(it[0]); });
      li.appendChild(b); pastList.appendChild(li);
    });
    past.hidden = !items.length;
    if (N) $('msgOld').hidden = !items.length;
  }
  TV.setText($('pastTitle'), PC.title || 'Geçmiş mesajlar'); TV.setText($('pastSub'), PC.sub || '');
  if (N) { $('msgOld').textContent = PC.title || 'Geçmiş mesajlar'; $('msgOld').addEventListener('click', function () { closePop(); past.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' }); }); }
  drawPast();
  label();
  msgBtn.hidden = false;
  msgBtn.classList.toggle('unread', unread());
  document.addEventListener('tavsan-acildi', function () {
    setTimeout(function () { msgBtn.classList.add('show'); if (unread()) Sound.twinkle(); }, 1600);
  });
  function closePop(focus) { if (pop.hidden) return; pop.hidden = true; msgBtn.setAttribute('aria-expanded', 'false'); if (focus) msgBtn.focus(); }
  msgBtn.addEventListener('click', function () {
    if (!pop.hidden) { closePop(); return; }
    pop.hidden = false; msgBtn.setAttribute('aria-expanded', 'true');
    Sound.hop(); $('msgGo').focus({ preventScroll: true });
  });
  $('msgGo').addEventListener('click', function () { start(N ? 'gece' : 'mektup'); });
  document.addEventListener('click', function (e) { if (!pop.hidden && !e.target.closest('.msg-pop, .msg-bunny')) closePop(); });

  function advance() { if (!wait) return; var f = wait; wait = null; hint.classList.remove('on'); stage.classList.remove('can-tap'); f(); }
  stage.addEventListener('click', function (e) { if (e.target !== exitBtn) advance(); });
  exitBtn.addEventListener('click', leave);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closePop(true); if (running && exitBtn.classList.contains('on')) leave(); }
    if (!running || scene === 'leave') return;
    if ((e.key === 'Enter' || e.key === ' ') && e.target.tagName !== 'BUTTON') { e.preventDefault(); advance(); }
  });
  window.addEventListener('pointermove', function (e) { mx = e.clientX / window.innerWidth * 2 - 1; my = 1 - e.clientY / window.innerHeight * 2; }, { passive: true });
  window.addEventListener('resize', function () { if (running) resize(); });

  // gece.js bu motorla çizer
  var engine = {
    T: T, S: S, RX: RX, RY: RY, RZ: RZ, chain: chain, mix: mix, mix3: mix3, mul3: mul3, smooth: smooth, clamp: clamp, rr: rr, rnd: rnd, rand: rand, apply: apply, project: project,
    Geo: Geo, bake: bake, layer: layer, draw: draw, HEART: HEART, STAR: STAR, DOT: DOT,
    makeSparks: makeSparks, spark: spark, burst: burst, stepSparks: stepSparks, sparkG: function () { return sparks.g; },
    after: after, buildText: buildText, writeWish: writeWish, songBegin: songBegin,
    setScene: function (s) { scene = s; }, reseed: function (n) { seed = n; }, clock: function () { return clock; }, dt: function () { return frameDt; },
    gl: function () { return gl; }, asp: function () { return asp; }, phone: function () { return phone; },
    mouse: function () { ex += (mx - ex) * Math.min(1, frameDt * 2); ey += (my - ey) * Math.min(1, frameDt * 2); return [ex, ey]; },
    look: function (g, a, y, n, pan) { glow = g; aura = a; auraY = y; nightK = n; nightPan = pan; },
    upload: function (b, d) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); }
  };
})();
