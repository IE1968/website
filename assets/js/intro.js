/* Erlebniswerk – Geräte im Hero: Einstieg und Finale aus Bildpunkten.
   Einstieg (rund 3 s): Bildpunkte schweben frei heran und setzen Notebook, Tablet und Smartphone
   zusammen, dann werden die Geräte scharf und spielen die Demoseiten durch.
   Finale (rund 5 s): Danach zerfallen die Geräte in Bildpunkte, und aus den Punkten setzt sich das
   Erlebniswerk-Logo Stück für Stück zusammen; darunter schreibt sich „Digitale Erlebnisse“ von Hand.
   Die Punkte tragen echte Bildausschnitte (drawImage), Bildpixel werden nie ausgelesen. Deshalb läuft
   es auch, wenn die Seite direkt als Datei geöffnet wird.
   Ohne JavaScript oder bei „Bewegung reduzieren“: Geräte stehen still und sichtbar. Der Schalter
   „Animation anhalten“ beendet den Einstieg sofort; das Finale startet erst nach der vollständigen
   Geräte-Animation und hält damit WCAG 2.2.2 ein. */
(function () {
  'use strict';
  var root = document.documentElement;
  var show = document.querySelector('.hero .show');
  /* Ladezeit (17.12.2026): Nur die drei ersten Bildschirmbilder (Friseur) kommen mit der Seite.
     Die übrigen zwölf lädt der Browser kurz nach dem Seitenaufbau nach, rechtzeitig vor ihrem Auftritt
     (frühestens nach 5 s). Bei „Bewegung reduzieren“ werden sie nie gezeigt und deshalb nicht geladen. */
  function nachladen() {
    Array.prototype.forEach.call(document.querySelectorAll('.devices img[data-src]'), function (im) {
      if (im.getAttribute('data-srcset')) im.setAttribute('srcset', im.getAttribute('data-srcset'));
      im.setAttribute('src', im.getAttribute('data-src'));
      im.removeAttribute('data-src'); im.removeAttribute('data-srcset');
    });
  }
  if (!window.matchMedia || !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    if (document.readyState === 'complete') setTimeout(nachladen, 1200);
    else window.addEventListener('load', function () { setTimeout(nachladen, 1200); });
  }
  function frei() { root.classList.remove('ew-start'); }
  if (!show || !window.matchMedia || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { frei(); return; }
  var devices = show.querySelector('.devices');
  var pause = show.querySelector('.pause-box');
  if (!devices || !window.requestAnimationFrame || !window.Promise) { frei(); return; }

  /* ---------- gemeinsame Helfer ---------- */
  function stage() {
    var base = devices.getBoundingClientRect();
    var pad = Math.round(base.width * 0.12);
    var W = base.width + 2 * pad, H = base.height + 2 * pad;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var c = document.createElement('canvas');
    c.className = 'ew-punkte';
    c.setAttribute('aria-hidden', 'true');
    c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
    c.style.width = W + 'px'; c.style.height = H + 'px';
    c.style.left = (devices.offsetLeft - pad) + 'px';
    c.style.top = (devices.offsetTop - pad) + 'px';
    var ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { base: base, pad: pad, W: W, H: H, canvas: c, ctx: ctx, cell: Math.max(4, Math.round(base.width / 115)) };
  }
  function rel(st, el) {
    var r = el.getBoundingClientRect();
    return { x: r.left - st.base.left + st.pad, y: r.top - st.base.top + st.pad, w: r.width, h: r.height };
  }
  function metal(ctx, r) {
    var g = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
    g.addColorStop(0, '#cfcfd4'); g.addColorStop(.45, '#a4a4ab'); g.addColorStop(1, '#85858c');
    return g;
  }
  function roundRect(ctx, r, rad) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(r.x, r.y, r.w, r.h, rad); else ctx.rect(r.x, r.y, r.w, r.h);
  }
  /* Momentaufnahme der Geräte in ein Hilfs-Canvas (wird nur gezeichnet, nie ausgelesen) */
  function snapshot(st, firstOnly) {
    var snap = document.createElement('canvas');
    snap.width = Math.ceil(st.W); snap.height = Math.ceil(st.H);
    var sc = snap.getContext('2d');
    ['.laptop .lid', '.laptop .deck', '.tablet', '.phone'].forEach(function (sel) {
      var el = show.querySelector(sel); if (!el) return;
      var r = rel(st, el);
      sc.fillStyle = metal(sc, r);
      roundRect(sc, r, Math.min(r.w, r.h) * .08); sc.fill();
    });
    show.querySelectorAll('.devices .screen').forEach(function (scr) {
      var sr = rel(st, scr);
      sc.save(); sc.beginPath(); sc.rect(sr.x, sr.y, sr.w, sr.h); sc.clip();
      sc.fillStyle = '#fff'; sc.fillRect(sr.x, sr.y, sr.w, sr.h);
      var imgs = firstOnly ? [scr.querySelector('.s1')] : Array.prototype.filter.call(scr.querySelectorAll('img'), function (im) {
        var o = 1, n = im;
        while (n && n !== scr) { o *= parseFloat(getComputedStyle(n).opacity); n = n.parentElement; }
        return o > .5;
      });
      imgs.forEach(function (im) {
        if (!im || !im.complete || !im.naturalWidth) return;
        var r = firstOnly ? { x: sr.x, y: sr.y, w: sr.w, h: sr.w * im.naturalHeight / im.naturalWidth } : rel(st, im);
        try { sc.drawImage(im, r.x, r.y, r.w, r.h); } catch (e) {}
      });
      sc.restore();
    });
    return snap;
  }
  /* Rasterzellen dort, wo Geräte sind (aus der Geometrie) */
  function deviceCells(st) {
    var cells = [], cell = st.cell, seen = {};
    ['.laptop .lid', '.laptop .deck', '.tablet', '.phone'].forEach(function (sel, order) {
      var el = show.querySelector(sel); if (!el) return;
      var r = rel(st, el), rad = Math.min(r.w, r.h) * .08;
      for (var y = Math.floor(r.y / cell) * cell; y < r.y + r.h; y += cell)
        for (var x = Math.floor(r.x / cell) * cell; x < r.x + r.w; x += cell) {
          var px = x + cell / 2, py = y + cell / 2;
          if (px < r.x || py < r.y || px > r.x + r.w || py > r.y + r.h) continue;
          var cx = Math.min(Math.max(px, r.x + rad), r.x + r.w - rad), cy = Math.min(Math.max(py, r.y + rad), r.y + r.h - rad);
          if ((px - cx) * (px - cx) + (py - cy) * (py - cy) > rad * rad) continue;
          var key = x + ',' + y;
          if (seen[key]) continue;
          seen[key] = 1;
          cells.push({ x: x, y: y, d: order < 2 ? 0 : (order === 2 ? 260 : 520) });
        }
    });
    return cells;
  }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function easeInOut(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  /* ---------- Einstieg ---------- */
  var canvasIn = null, doneIn = false, rafIn = 0;
  show.classList.add('ew-intro', 'ew-nach');
  function finishIntro() {
    if (doneIn) return;
    doneIn = true;
    if (rafIn) cancelAnimationFrame(rafIn);
    show.classList.remove('ew-intro');
    frei();
    if (canvasIn) {
      var c = canvasIn; c.classList.add('aus');
      setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); }, 900);
    }
  }
  if (pause) pause.addEventListener('change', finishIntro);
  setTimeout(finishIntro, 6000); // Sicherheitsnetz

  var firstImgs = Array.prototype.slice.call(show.querySelectorAll('.devices .s1'));
  function ready(img) {
    if (img.complete && img.naturalWidth) return Promise.resolve();
    return img.decode ? img.decode() : new Promise(function (res, rej) { img.onload = res; img.onerror = rej; });
  }
  Promise.all(firstImgs.map(ready)).then(startIntro, finishIntro);

  function startIntro() {
    if (doneIn) return;
    var st = stage();
    if (st.base.width < 50) { finishIntro(); return; }
    canvasIn = st.canvas; show.appendChild(canvasIn);
    var snap = snapshot(st, true), cell = st.cell, W = st.W;
    var pts = deviceCells(st).map(function (c) {
      var ang = Math.random() * Math.PI * 2, dist = st.base.width * (0.04 + Math.random() * 0.11);
      return { tx: c.x, ty: c.y, sx: c.x + Math.cos(ang) * dist - st.base.width * .05, sy: c.y + Math.sin(ang) * dist * .7 + st.base.width * .03,
        bend: (Math.random() - .5) * st.base.width * .06, t0: c.d + Math.random() * 700 + (c.x / W) * 300, dur: 1000 + Math.random() * 500 };
    });
    var END = 0; pts.forEach(function (p) { END = Math.max(END, p.t0 + p.dur); });
    var ctx = st.ctx, t0 = performance.now();
    function frame(now) {
      if (doneIn) return;
      var t = now - t0;
      ctx.clearRect(0, 0, st.W, st.H);
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i], u = (t - p.t0) / p.dur;
        if (u <= 0) continue; if (u > 1) u = 1;
        var e = easeOut(u);
        var x = p.sx + (p.tx - p.sx) * e + Math.sin(Math.PI * e) * p.bend;
        var y = p.sy + (p.ty - p.sy) * e - Math.sin(Math.PI * e) * p.bend * .5;
        var s = Math.max(1, (.35 + .65 * e) * cell - (1 - e) * .5 - .5);
        ctx.globalAlpha = Math.min(1, u * 1.6);
        ctx.drawImage(snap, p.tx, p.ty, cell, cell, x + (cell - s) / 2, y + (cell - s) / 2, s, s);
      }
      ctx.globalAlpha = 1;
      if (t > END + 120) { finishIntro(); return; }
      rafIn = requestAnimationFrame(frame);
    }
    rafIn = requestAnimationFrame(frame);
  }

  /* ---------- Finale ---------- */
  var last = show.querySelector('.laptop .s5');
  var sig = document.querySelector('.site-head .sig');
  if (!last || !sig) return;
  var started = false;
  last.addEventListener('animationend', function (ev) {
    if (ev.animationName !== 'slide' || started) return;
    started = true;
    var fontReady = document.fonts && document.fonts.load ? Promise.all([
      document.fonts.load('400 40px Marcellus'), document.fonts.load('400 40px "Marck Script"')
    ]).catch(function () {}) : Promise.resolve();
    fontReady.then(runFinale, runFinale);
  });

  function buildFinale() {
    var f = document.createElement('div');
    f.className = 'ew-finale';
    f.setAttribute('aria-hidden', 'true');
    var logo = document.createElement('div'); logo.className = 'ew-f-logo';
    var s = sig.cloneNode(true); s.setAttribute('class', 'sig ew-f-sig');
    var word = document.createElement('span'); word.className = 'ew-f-word'; word.textContent = 'Erlebniswerk';
    var hand = document.createElement('span'); hand.className = 'ew-f-hand'; hand.textContent = 'Digitale Erlebnisse';
    logo.appendChild(s); logo.appendChild(word); f.appendChild(logo); f.appendChild(hand);
    return f;
  }

  function runFinale() {
    var st = stage();
    if (st.base.width < 50) return;
    var finale = buildFinale();
    finale.style.left = devices.offsetLeft + 'px'; finale.style.top = devices.offsetTop + 'px';
    finale.style.width = st.base.width + 'px'; finale.style.height = st.base.height + 'px';
    show.appendChild(finale);
    var cell = st.cell, W = st.W, H = st.H;

    /* Quelle: aktuelle Geräte als Bildausschnitte */
    var snap = snapshot(st, false);
    var src = deviceCells(st);

    /* Ziel: das Logo, zerlegt in Bauteile (Quadrat, drei Balken, Punkt, jeder Buchstabe) */
    var parts = [];
    var mask = document.createElement('canvas'); mask.width = Math.ceil(W); mask.height = Math.ceil(H);
    var mg = mask.getContext('2d');
    function shapeCells(draw, color, group) {
      mg.clearRect(0, 0, mask.width, mask.height);
      mg.fillStyle = '#000'; draw(mg);
      var d; try { d = mg.getImageData(0, 0, mask.width, mask.height).data; } catch (e) { return; }
      var h2 = cell >> 1;
      for (var y = 0; y + cell <= mask.height; y += cell)
        for (var x = 0; x + cell <= mask.width; x += cell)
          if (d[((y + h2) * mask.width + x + h2) * 4 + 3] > 110) parts.push({ x: x, y: y, c: color, g: group });
    }
    var svg = finale.querySelector('.ew-f-sig'), sr = rel(st, svg), k = sr.w / 48;
    Array.prototype.forEach.call(svg.children, function (n, idx) {
      var color = getComputedStyle(n).fill;
      shapeCells(function (g) {
        g.beginPath();
        if (n.tagName.toLowerCase() === 'rect') {
          var x = sr.x + n.x.baseVal.value * k, y = sr.y + n.y.baseVal.value * k, w = n.width.baseVal.value * k, h = n.height.baseVal.value * k;
          if (g.roundRect) g.roundRect(x, y, w, h, (n.rx.baseVal.value || 0) * k); else g.rect(x, y, w, h);
        } else {
          g.arc(sr.x + n.cx.baseVal.value * k, sr.y + n.cy.baseVal.value * k, Math.max(n.r.baseVal.value * k, cell * .7), 0, Math.PI * 2);
        }
        g.fill();
      }, color, idx);
    });
    // Balken und Punkt liegen auf dem Quadrat: dort zählt das obere Bauteil
    var topIdx = {};
    parts.forEach(function (p, i) { topIdx[p.x + ',' + p.y] = i; });
    parts = parts.filter(function (p, i) { return topIdx[p.x + ',' + p.y] === i; });
    var wordEl = finale.querySelector('.ew-f-word'), ws = getComputedStyle(wordEl), wr = rel(st, wordEl);
    var font = ws.fontWeight + ' ' + ws.fontSize + ' ' + ws.fontFamily;
    mg.font = font;
    var m = mg.measureText('Erlebniswerk');
    var asc = m.fontBoundingBoxAscent || parseFloat(ws.fontSize) * .8, desc = m.fontBoundingBoxDescent || parseFloat(ws.fontSize) * .2;
    var baseY = wr.y + (wr.h - asc - desc) / 2 + asc, text = 'Erlebniswerk';
    for (var li = 0; li < text.length; li++) {
      (function (ch, x, idx) {
        shapeCells(function (g) { g.font = font; g.textBaseline = 'alphabetic'; g.fillText(ch, x, baseY); }, ws.color, 10 + idx);
      })(text[li], wr.x + mg.measureText(text.slice(0, li)).width, li);
    }
    if (!src.length || !parts.length) { devices.classList.add('ew-weg'); finale.classList.add('zeigt', 'schreibt'); show.classList.add('ew-fertig'); return; }

    /* Zeitplan: 0–1,2 s zerfallen die Geräte zu einer schwebenden Punktwolke.
       Ab 1,5 s setzt sich das Logo Stück für Stück zusammen: Quadrat Zeile für Zeile,
       dann die drei Balken, der Punkt und die Buchstaben von links nach rechts. */
    var groups = {};
    parts.forEach(function (p) { (groups[p.g] = groups[p.g] || []).push(p); });
    var slot = 0, seq = [];
    Object.keys(groups).map(Number).sort(function (a, b) { return a - b; }).forEach(function (g) {
      var arr = groups[g];
      arr.sort(g === 0 ? function (a, b) { return a.y - b.y || a.x - b.x; } : function (a, b) { return a.x - b.x || a.y - b.y; });
      var span = g === 0 ? 900 : (g < 10 ? 260 : 180);
      arr.forEach(function (p, i) { p.arrive = 1500 + slot + (i / arr.length) * span + Math.random() * 100; seq.push(p); });
      slot += g === 0 ? 650 : (g < 10 ? 220 : 150);
    });
    for (var i = src.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var tmp = src[i]; src[i] = src[j]; src[j] = tmp; }
    var cx = st.base.width / 2 + st.pad, cy = st.base.height / 2 + st.pad;
    var pts = src.map(function (s, n) {
      var ang = Math.atan2(s.y - cy, s.x - cx) + (Math.random() - .5) * 1.2;
      var burst = st.base.width * (.05 + Math.random() * .12);
      return { sx: s.x, sy: s.y, wx: s.x + Math.cos(ang) * burst, wy: s.y + Math.sin(ang) * burst * .7,
        tb: Math.random() * 450 + (s.y / H) * 250, t: n < seq.length ? seq[n] : null };
    });
    for (var q = src.length; q < seq.length; q++) { // mehr Ziel- als Quellpunkte: Punkte aus der Wolke nachliefern
      var s0 = src[q % src.length];
      pts.push({ sx: s0.x, sy: s0.y, wx: s0.x, wy: s0.y, tb: 0, t: seq[q], late: true });
    }
    var END = 0; seq.forEach(function (p) { END = Math.max(END, p.arrive); });

    show.appendChild(st.canvas);
    devices.classList.add('ew-weg');
    var ctx = st.ctx, t0 = performance.now(), shown = false, FLY = 650;
    function frame(now) {
      var t = now - t0;
      ctx.clearRect(0, 0, W, H);
      for (var n = 0; n < pts.length; n++) {
        var p = pts[n], a = 1, img = true;
        // Phase 1: Zerfall (Bildausschnitt bleibt sichtbar, Punkte werden kleiner und schweben)
        var u1 = Math.min(1, Math.max(0, (t - p.tb) / 900)), e1 = easeOut(u1);
        var x = p.sx + (p.wx - p.sx) * e1 + Math.sin(t / 380 + n) * 2 * e1;
        var y = p.sy + (p.wy - p.sy) * e1 + Math.cos(t / 420 + n) * 2 * e1;
        var size = (cell - .6) * (1 - e1 * .45);
        if (p.t) {
          // Phase 2: Flug zum Bauteil, Ankunft zur geplanten Zeit
          var u2 = Math.min(1, Math.max(0, (t - (p.t.arrive - FLY)) / FLY)), e2 = easeInOut(u2);
          if (u2 > 0) {
            x += (p.t.x - x) * e2; y += (p.t.y - y) * e2;
            size += ((cell - .6) - size) * e2;
            if (e2 > .5) img = false;
          }
          if (p.late) a = Math.min(1, u2 * 3);
        } else {
          a = 1 - Math.min(1, Math.max(0, (t - 900 - p.tb) / 1200)); // übrige Punkte verwehen
          y -= (1 - a) * st.base.width * .03;
        }
        if (a <= 0) continue;
        ctx.globalAlpha = a;
        var ox = x + (cell - size) / 2, oy = y + (cell - size) / 2;
        if (img) ctx.drawImage(snap, p.sx, p.sy, cell, cell, ox, oy, size, size);
        else { ctx.fillStyle = p.t.c; ctx.fillRect(ox, oy, size, size); }
      }
      ctx.globalAlpha = 1;
      if (!shown && t > END + 350) {
        shown = true;
        finale.classList.add('zeigt');
        st.canvas.classList.add('aus');
        setTimeout(function () { finale.classList.add('schreibt'); show.classList.add('ew-fertig'); }, 400);
        setTimeout(function () { if (st.canvas.parentNode) st.canvas.parentNode.removeChild(st.canvas); }, 900);
        return;
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
})();
