/* Puzzle-Preisrechner – Erlebniswerk
   Ablauf: Paket wählen → zuerst das Paketteil, dann die Inklusiv-Teile einzeln → Zusätze ergänzen → Gesamtpreis.
   Teilgrößen: Paketteil am größten, Schnelleditor und Funktion groß, Zusätze mittel, Inklusive klein.
   Ohne Cookies, ohne Speicherung. Bewegung entfällt bei „Bewegung reduzieren“. */
(function () {
  'use strict';
  var PAKETE = {
    starter: { name: 'Webdesign Starter', preis: 1499, seiten: 1,  selbst: false, funktionen: 0 },
    komfort: { name: 'Webdesign Komfort', preis: 2499, seiten: 7,  selbst: true,  funktionen: 0 },
    profi:   { name: 'Webdesign Profi',   preis: 3599, seiten: 15, selbst: true,  funktionen: 1 }
  };
  var PREIS = { seite: 150, selbst: 490, bereich: 100, funktion: 390, prof: 290 };
  var FUNKTIONEN = {
    rechner: 'Preisrechner', planer: 'Terminplaner', kalender: 'Anfragekalender',
    liste: 'Filterliste', kurz: 'Kurzanfrage', bewerber: 'Bewerberseite'
  };
  // Zwei Stufen (18.12.2026, Ismail): einfache Funktionen 390 €, Funktionen mit Verwaltung (Bestätigen, Mails, Bewerberdaten) 790 €.
  // Profi enthält eine Funktion im Wert einer einfachen; eine Funktion mit Verwaltung kostet dort den Unterschied (400 €).
  var FNPREIS = { rechner: 390, planer: 390, liste: 390, kurz: 390, kalender: 790, bewerber: 790 };
  var fnPreis = function (k) { return FNPREIS[k] || PREIS.funktion; };
  var NAME_SELBST = 'Schnelleditor';
  var ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var schmal = window.matchMedia('(max-width: 640px)');

  // fn: gewählte Funktionen in Reihenfolge der Auswahl
  var s = { paket: null, seiten: 0, selbst: false, bereiche: 0, fn: [], prof: false };
  var $ = function (id) { return document.getElementById(id); };
  var paketKnoepfe = Array.from(document.querySelectorAll('.pz-pakete [data-paket]'));
  var svg = $('pz-svg'), NS = 'http://www.w3.org/2000/svg';
  var euro = function (n) { return n.toLocaleString('de-DE') + ' €'; };
  var P = function () { return PAKETE[s.paket]; };
  var extraFn = function () { return Math.max(0, s.fn.length - P().funktionen); };

  /* ---------- Teile: Inhalt [Art, Zeile0 klein, Zeile1 groß, Zeile2] ---------- */
  var INHALT = {
    seiten: function () { var q = P(); return ['paket', q.name, q.seiten === 1 ? '1 Seite' : 'bis ' + q.seiten + ' Seiten', q.seiten === 1 ? 'als Onepager' : 'mit Unterseiten']; },
    selbst: function () {
      if (P().selbst) return ['paket', '', NAME_SELBST, '3 Bereiche ändern'];
      if (s.selbst) return ['zusatz', '', NAME_SELBST, '3 Bereiche ändern'];
      return ['frei', '', '', ''];
    },
    funktion: function () {
      var inkl = P().funktionen > 0;
      if (s.fn.length) {
        var auf = fnPreis(s.fn[0]) - PREIS.funktion;
        return [inkl ? 'paket' : 'zusatz', 'Funktion', FUNKTIONEN[s.fn[0]], inkl ? (auf > 0 ? 'im Paket + ' + euro(auf) : 'im Paket') : euro(fnPreis(s.fn[0]))];
      }
      if (inkl) return ['paket', '', '1 Funktion', 'nach Wahl'];
      return ['frei', '', '', ''];
    },
    mehrfunktion: function () {
      var x = s.fn.length - 1;
      if (x < 1) return ['frei', '', '', ''];
      return ['zusatz', x === 1 ? FUNKTIONEN[s.fn[1]] : x + ' Funktionen', '+ ' + x, euro(s.fn.slice(1).reduce(function (a, k) { return a + fnPreis(k); }, 0))];
    },
    mehrseiten: function () { return s.seiten ? ['zusatz', 'Seiten', '+ ' + s.seiten, euro(s.seiten * PREIS.seite)] : ['frei', '', '', '']; },
    bereiche:   function () { return s.bereiche ? ['zusatz', 'Bereiche', '+ ' + s.bereiche, euro(s.bereiche * PREIS.bereich)] : ['frei', '', '', '']; },
    social:     function () {
      if (!s.prof) return ['frei', '', '', ''];
      return ['zusatz', 'Social Media', 'Profile anlegen', euro(PREIS.prof)];
    },
    gestaltung: function () { return ['inkl', '', 'Individuelle', 'Gestaltung']; },
    geraete:    function () { return ['inkl', '', 'Handy & PC', '']; },
    barriere:   function () { return ['inkl', '', 'Barrierefrei', '']; },
    google:     function () { return ['inkl', '', 'Google-Maps-', 'Eintrag']; },
    socialinkl: function () { return ['inkl', '', 'Social Media', '']; },
    hosting:    function () { return ['inkl', '', 'EU-Hosting', '']; },
    ladezeit:   function () { return ['inkl', '', 'Schnelle', 'Ladezeiten']; },
    sicher:     function () { return ['inkl', '', 'Sicher &', 'geprüft']; }
  };
  var GROESSE = { seiten: 'haupt', selbst: 'neben', funktion: 'neben', mehrseiten: 'zusatz', bereiche: 'zusatz', mehrfunktion: 'zusatz', social: 'zusatz' };
  var INKL = ['gestaltung', 'geraete', 'barriere', 'google', 'socialinkl', 'hosting', 'ladezeit', 'sicher']; // gleiche Liste wie „Immer inklusive“ auf Start und Leistungen

  /* ---------- Anordnung im Raster [Spalte, Zeile, Breite, Höhe] ---------- */
  var BREIT = { sp: 24, ze: 7, uw: 40, uh: 70, teile: {
    gestaltung: [0, 0, 6, 1], geraete: [6, 0, 6, 1], barriere: [12, 0, 6, 1], google: [18, 0, 6, 1],
    socialinkl: [0, 1, 6, 1], hosting: [6, 1, 6, 1], ladezeit: [12, 1, 6, 1], sicher: [18, 1, 6, 1],
    seiten: [0, 2, 12, 3], selbst: [12, 2, 6, 3], funktion: [18, 2, 6, 3],
    mehrseiten: [0, 5, 6, 2], bereiche: [6, 5, 6, 2], mehrfunktion: [12, 5, 6, 2], social: [18, 5, 6, 2] } };
  var SCHMAL = { sp: 4, ze: 14, uw: 85, uh: 64, teile: {
    gestaltung: [0, 0, 2, 1], geraete: [2, 0, 2, 1], barriere: [0, 1, 2, 1], google: [2, 1, 2, 1], socialinkl: [0, 2, 2, 1], hosting: [2, 2, 2, 1], ladezeit: [0, 3, 2, 1], sicher: [2, 3, 2, 1],
    seiten: [0, 4, 4, 3], selbst: [0, 7, 2, 3], funktion: [2, 7, 2, 3],
    mehrseiten: [0, 10, 2, 2], bereiche: [2, 10, 2, 2], mehrfunktion: [0, 12, 2, 2], social: [2, 12, 2, 2] } };
  var L;

  // Eine Nase (+1) oder Mulde (−1) je gemeinsamer Kante zweier Teile, mittig, für beide Nachbarn passend
  var hash = function (a, b) { return (a * 7 + b * 3) % 2 ? 1 : -1; };
  function kante(x0, y0, x1, y1, t, trim) {
    var dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
    var ende = (x1 - ux * (trim || 0)).toFixed(1) + ',' + (y1 - uy * (trim || 0)).toFixed(1);
    if (!t) return 'L' + ende;
    var nx = uy * t, ny = -ux * t;
    var g = Math.max(56, Math.min(100, len * .42)), m = len / 2;
    var p = function (a, b) { return (x0 + ux * (m + a * g) + nx * b * g).toFixed(1) + ',' + (y0 + uy * (m + a * g) + ny * b * g).toFixed(1); };
    return 'L' + p(-.15, 0) + ' C' + p(-.08, 0) + ' ' + p(-.22, .26) + ' ' + p(0, .28) + ' C' + p(.22, .26) + ' ' + p(.08, 0) + ' ' + p(.15, 0) + ' L' + ende;
  }
  var besitzer;
  function wer(r, c) { return r < 0 || c < 0 || r >= L.ze || c >= L.sp ? null : besitzer[r][c]; }
  var RUND = 12;
  function seite(segs, vz) {
    var d = '', i = 0;
    while (i < segs.length) {
      var j = i; while (j + 1 < segs.length && segs[j + 1][4] === segs[i][4]) j++;
      var a = segs[i], e = segs[j], t = 0;
      if (a[4]) { var lo = Math.min(a[5], e[5]); t = vz * hash(lo, a[6]); }
      d += ' ' + kante(a[0], a[1], e[2], e[3], t, j === segs.length - 1 ? RUND : 0);
      i = j + 1;
    }
    return d;
  }
  function pfad(t) {
    var x = t[0], y = t[1], w = t[2], h = t[3], uw = L.uw, uh = L.uh, c, r, S, R = RUND;
    var X0 = x * uw, Y0 = y * uh, X1 = (x + w) * uw, Y1 = (y + h) * uh;
    var d = 'M' + (X0 + R) + ',' + Y0;
    S = []; for (c = x; c < x + w; c++) S.push([c * uw, Y0, (c + 1) * uw, Y0, wer(y - 1, c), c, y]); d += seite(S, -1);
    d += ' Q' + X1 + ',' + Y0 + ' ' + X1 + ',' + (Y0 + R);
    S = []; for (r = y; r < y + h; r++) S.push([X1, r * uh, X1, (r + 1) * uh, wer(r, x + w), r, x + w + 50]); d += seite(S, 1);
    d += ' Q' + X1 + ',' + Y1 + ' ' + (X1 - R) + ',' + Y1;
    S = []; for (c = x + w - 1; c >= x; c--) S.push([(c + 1) * uw, Y1, c * uw, Y1, wer(y + h, c), c, y + h]); d += seite(S, 1);
    d += ' Q' + X0 + ',' + Y1 + ' ' + X0 + ',' + (Y1 - R);
    S = []; for (r = y + h - 1; r >= y; r--) S.push([X0, (r + 1) * uh, X0, r * uh, wer(r, x - 1), r, x + 50]); d += seite(S, -1);
    d += ' Q' + X0 + ',' + Y0 + ' ' + (X0 + R) + ',' + Y0;
    return d + ' Z';
  }

  // Klick auf ein Puzzleteil: Zusätze kommen dazu oder gehen wieder, Paket- und Inklusiv-Teile geben einen Hinweis
  function zurListe() {
    var cb = document.querySelector('[data-fn]:not(:checked)') || document.querySelector('[data-fn]');
    $('pz-fn-hinweis').scrollIntoView({ behavior: bewegung() ? 'smooth' : 'auto', block: 'center' });
    cb.focus({ preventScroll: true });
    return 'Wählen Sie eine Funktion in der Liste.';
  }
  var KLICK = {
    seiten: function () { return 'Die Seiten sind im Paket ' + P().name + ' enthalten. Ein anderes Paket wählen Sie oben.'; },
    selbst: function () {
      if (P().selbst) return 'Der Schnelleditor ist im Paket enthalten.';
      s.selbst = !s.selbst; if (!s.selbst) s.bereiche = 0;
      return s.selbst ? 'Schnelleditor hinzugefügt.' : 'Schnelleditor entfernt.';
    },
    funktion: function () {
      if (!s.fn.length) return zurListe();
      var n = FUNKTIONEN[s.fn[0]]; s.fn.shift(); return n + ' entfernt.';
    },
    mehrfunktion: function () {
      if (s.fn.length < 2) return zurListe();
      s.fn = s.fn.slice(0, 1); return 'Weitere Funktionen entfernt.';
    },
    mehrseiten: function () { s.seiten = s.seiten ? 0 : 1; return s.seiten ? 'Eine weitere Seite hinzugefügt.' : 'Weitere Seiten entfernt.'; },
    bereiche: function () {
      if (s.bereiche) { s.bereiche = 0; return 'Weitere Bereiche entfernt.'; }
      if (!P().selbst) s.selbst = true;
      s.bereiche = 1; return 'Ein weiterer Bereich im Schnelleditor hinzugefügt.';
    },
    social: function () { s.prof = !s.prof; return s.prof ? 'Social-Media-Profile anlegen hinzugefügt.' : 'Social-Media-Profile anlegen entfernt.'; }
  };
  function bewegung() { return !window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function wackeln(o) { o.g.classList.remove('wackel'); void o.g.getBBox(); o.g.classList.add('wackel'); }

  var gruppen = {};
  function bauen() {
    L = schmal.matches ? SCHMAL : BREIT;
    svg.setAttribute('viewBox', '-6 -6 ' + (L.sp * L.uw + 12) + ' ' + (L.ze * L.uh + 30));
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    gruppen = {};
    var defs = document.createElementNS(NS, 'defs');
    defs.innerHTML = '<filter id="pz3d" x="-10%" y="-10%" width="125%" height="135%" color-interpolation-filters="sRGB">' +
      '<feGaussianBlur in="SourceAlpha" stdDeviation="3.5" result="b"/>' +
      '<feSpecularLighting in="b" surfaceScale="7" specularConstant=".8" specularExponent="22" lighting-color="#ffffff" result="s"><feDistantLight azimuth="225" elevation="42"/></feSpecularLighting>' +
      '<feComposite in="s" in2="SourceAlpha" operator="in" result="si"/>' +
      '<feComposite in="SourceGraphic" in2="si" operator="arithmetic" k1="0" k2="1" k3=".6" k4="0" result="hell"/>' +
      '<feOffset in="SourceAlpha" dx="-5" dy="-6" result="off"/>' +
      '<feComposite in="SourceAlpha" in2="off" operator="out" result="rand"/>' +
      '<feGaussianBlur in="rand" stdDeviation="2.5" result="randb"/>' +
      '<feFlood flood-color="#1a1220" flood-opacity=".4"/>' +
      '<feComposite in2="randb" operator="in"/>' +
      '<feComposite in2="SourceAlpha" operator="in" result="kante"/>' +
      '<feMerge result="m"><feMergeNode in="hell"/><feMergeNode in="kante"/></feMerge>' +
      '<feDropShadow in="m" dx="0" dy="8" stdDeviation="7" flood-color="#2B2230" flood-opacity=".4"/></filter>';
    svg.appendChild(defs);
    besitzer = []; for (var r = 0; r < L.ze; r++) besitzer.push(new Array(L.sp).fill(null));
    Object.keys(L.teile).forEach(function (k) { var t = L.teile[k]; for (var rr = t[1]; rr < t[1] + t[3]; rr++) for (var cc = t[0]; cc < t[0] + t[2]; cc++) besitzer[rr][cc] = k; });
    Object.keys(L.teile).forEach(function (k) {
      var t = L.teile[k], gr = GROESSE[k] || 'inkl';
      var g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'teil frei g-' + gr);
      var p = document.createElementNS(NS, 'path'); p.setAttribute('d', pfad(t)); g.appendChild(p);
      var cx = (t[0] + t[2] / 2) * L.uw, cy = (t[1] + t[3] / 2) * L.uh;
      var mk = function (cls, dy) { var e = document.createElementNS(NS, 'text'); e.setAttribute('class', cls); e.setAttribute('x', cx); e.setAttribute('y', cy + dy); g.appendChild(e); return e; };
      var o = { g: g, gr: gr, art: null, spalte: t[0] + t[2] / 2 };
      if (gr === 'haupt' || gr === 'neben') { o.t0 = mk('t0', -34); o.t1 = mk('t1', 4); o.t2 = mk('t2', 32); }
      else if (gr === 'zusatz') { o.t0 = mk('t0', -24); o.t1 = mk('t1', 4); o.t2 = mk('t2', 26); }
      else { o.t0 = mk('t0', -20); o.t1 = mk('t1', 5); o.t2 = mk('t2', 22); o.cy = cy; }
      svg.appendChild(g);
      g.addEventListener('click', function () {
        if (!s.paket) return;
        var vorher = o.art, text = KLICK[k] ? KLICK[k]() : INHALT[k]()[2] + (INHALT[k]()[3] && o.gr === 'inkl' ? (/-$/.test(INHALT[k]()[2]) ? '' : ' ') + INHALT[k]()[3] : '') + ' ist immer inklusive.';
        zeigen();
        if (o.art === vorher && o.art !== 'frei') wackeln(o);
        $('pz-live').textContent = text + ' Gesamtpreis ' + $('pz-total').textContent + ' netto.';
      });
      gruppen[k] = o;
    });
  }

  function einfliegen(o, verz) {
    var g = o.g;
    if (ruhig) { g.classList.remove('weg'); g.style.transform = ''; return; }
    var dx = (o.spalte - L.sp / 2) * L.uw * 0.8 + (Math.random() * 120 - 60), dy = -(L.ze * L.uh) - 80 - Math.random() * 80, rot = Math.random() * 40 - 20;
    g.style.transition = 'none';
    g.style.transform = 'translate(' + dx + 'px,' + dy + 'px) rotate(' + rot + 'deg)';
    g.classList.add('weg');
    g.getBoundingClientRect();
    g.style.transition = ''; g.style.transitionDelay = verz + 'ms';
    g.classList.remove('weg'); g.style.transform = '';
    g.classList.remove('neu'); void g.getBoundingClientRect(); g.classList.add('neu');
  }

  /* ---------- Preis ---------- */
  function kosten(key, b) {
    var q = PAKETE[key], summe = q.preis;
    summe += Math.max(0, b.seiten - q.seiten) * PREIS.seite;
    if (b.selbst && !q.selbst) summe += PREIS.selbst;
    summe += b.bereiche * PREIS.bereich;
    // Gewählte Funktionen zum jeweiligen Preis, noch offene Paket-Funktion wie eine einfache; das Paket schreibt je enthaltene Funktion 390 € gut
    var wert = b.fn.reduce(function (a, k) { return a + fnPreis(k); }, 0) + Math.max(0, b.funktionen - b.fn.length) * PREIS.funktion;
    summe += wert - Math.min(q.funktionen, b.funktionen) * PREIS.funktion;
    if (b.prof) summe += PREIS.prof;
    return summe;
  }
  function bedarf() {
    // Die im Paket enthaltene Funktion zählt mit, auch wenn sie noch nicht ausgewählt ist
    // (sonst empfiehlt der Tipp bei Profi sofort das kleinere Paket).
    return { seiten: P().seiten + s.seiten, selbst: P().selbst || s.selbst, bereiche: s.bereiche, funktionen: Math.max(s.fn.length, P().funktionen), fn: s.fn.slice(), prof: s.prof };
  }

  function zeigen(neuesPaket) {
    var q = P(), zeilen = [[q.name, q.preis]], ex = extraFn();
    if (s.seiten) zeilen.push([s.seiten + (s.seiten === 1 ? ' weitere Seite' : ' weitere Seiten'), s.seiten * PREIS.seite]);
    if (s.selbst) zeilen.push([NAME_SELBST, PREIS.selbst]);
    if (s.bereiche) zeilen.push([s.bereiche + (s.bereiche === 1 ? ' weiterer Bereich' : ' weitere Bereiche'), s.bereiche * PREIS.bereich]);
    s.fn.forEach(function (k, i) {
      if (i < q.funktionen) zeilen.push([FUNKTIONEN[k] + (fnPreis(k) > PREIS.funktion ? ' (im Paket, Aufpreis Verwaltung)' : ' (im Paket)'), fnPreis(k) - PREIS.funktion]);
      else zeilen.push([FUNKTIONEN[k], fnPreis(k)]);
    });
    if (s.prof) zeilen.push(['Social-Media-Profile anlegen', PREIS.prof]);
    var total = kosten(s.paket, bedarf());
    var ul = $('pz-zeilen'); ul.textContent = '';
    zeilen.forEach(function (z) { var li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('b'); a.textContent = z[0]; b.textContent = euro(z[1]); li.appendChild(a); li.appendChild(b); ul.appendChild(li); });
    $('pz-total').textContent = euro(total);
    $('pz-live').textContent = 'Gesamtpreis ' + euro(total) + ' netto';

    // Auswahl an das Anfrageformular übergeben (nur Paket und Zusätze, keine persönlichen Daten)
    var text = zeilen.map(function (z) { return '- ' + z[0] + ': ' + euro(z[1]); });
    if (q.funktionen && s.fn.length < q.funktionen) text.push('- Funktion nach Wahl (im Paket): noch offen');
    text.push('Gesamt: ' + euro(total) + ' netto zzgl. 19 % MwSt.');
    $('pz-anfrage').href = 'kontakt.html?paket=' + encodeURIComponent(s.paket) + '&auswahl=' + encodeURIComponent(text.join('\n'));

    var best = null, b = bedarf();
    Object.keys(PAKETE).forEach(function (k) { if (k !== s.paket) { var c = kosten(k, b); if (c < total && (!best || c < best.c)) best = { k: k, c: c }; } });
    var tipp = $('pz-tipp'); tipp.textContent = '';
    if (best) {
      var p1 = document.createElement('p'); p1.style.margin = '0';
      var st = document.createElement('b'); st.textContent = 'Tipp: '; p1.appendChild(st);
      p1.appendChild(document.createTextNode(PAKETE[best.k].name + ' enthält das alles und kostet ' + euro(best.c) + '. Sie sparen ' + euro(total - best.c) + '.'));
      var btn = document.createElement('button'); btn.type = 'button'; btn.textContent = 'Zu ' + PAKETE[best.k].name.replace('Webdesign ', '') + ' wechseln';
      btn.addEventListener('click', function () { waehlen(best.k, true); });
      tipp.appendChild(p1); tipp.appendChild(btn); tipp.hidden = false;
    } else tipp.hidden = true;

    // Bedienelemente
    $('o-seiten').textContent = s.seiten; $('o-bereiche').textContent = s.bereiche;
    $('opt-selbst').classList.toggle('aus', q.selbst);
    $('c-selbst').checked = s.selbst; $('c-prof').checked = s.prof;
    $('opt-bereiche').classList.toggle('aus', !(q.selbst || s.selbst));
    $('pz-fn-hinweis').textContent = q.funktionen ? 'Funktionen · eine im Paket (mit Verwaltung + 400 €), jede weitere 390 € oder 790 €' : 'Funktionen · einfach 390 €, mit Verwaltung 790 €';
    document.querySelectorAll('[data-fn]').forEach(function (cb) {
      var i = s.fn.indexOf(cb.dataset.fn); cb.checked = i >= 0;
      var pr = document.querySelector('[data-fnpreis="' + cb.dataset.fn + '"]');
      var auf = fnPreis(cb.dataset.fn) - PREIS.funktion;
      pr.textContent = (i >= 0 && i < q.funktionen) || (i < 0 && s.fn.length < q.funktionen) ? (auf > 0 ? 'im Paket + ' + euro(auf) : 'im Paket') : euro(fnPreis(cb.dataset.fn));
    });

    // Puzzle: bei neuem Paket erst Paket- und Zusatzteile, dann die Inklusiv-Teile einzeln
    var verz = 0;
    Object.keys(gruppen).forEach(function (k) {
      var o = gruppen[k], d = INHALT[k](), alt = o.art;
      o.t0.textContent = d[1]; o.t1.textContent = d[2]; o.t2.textContent = d[3];
      if (o.gr === 'inkl') {
        // breit: eine Zeile (Platz genug, Nasen von unten stören nicht); schmal: zwei Zeilen
        var eng = schmal.matches;
        if (!eng && d[3]) { o.t1.textContent = d[2] + (/-$/.test(d[2]) ? '' : ' ') + d[3]; o.t2.textContent = ''; }
        o.t1.setAttribute('y', o.cy + (eng && d[3] ? -9 : eng ? 1 : 2)); o.t2.setAttribute('y', o.cy + 8);
      }
      var weg = o.g.classList.contains('weg');
      o.g.setAttribute('class', 'teil ' + d[0] + ' g-' + o.gr + (weg ? ' weg' : ''));
      if (d[0] === 'frei') { o.g.classList.remove('weg'); o.g.style.transform = ''; o.art = 'frei'; return; }
      if (neuesPaket) { if (d[0] !== 'inkl') { einfliegen(o, verz); verz += 250; } }
      else if (alt !== d[0]) einfliegen(o, 0);
      o.art = d[0];
    });
    if (neuesPaket) INKL.forEach(function (k, i) { einfliegen(gruppen[k], verz + 800 + i * 320); });
  }

  // Neue Paketwahl setzt alle Zusätze zurück. Nur der Tipp „wechseln“ nimmt die bisherige Auswahl mit.
  function waehlen(k, mitnehmen) {
    var b = s.paket && mitnehmen ? bedarf() : null;
    if (!mitnehmen) { s.seiten = 0; s.selbst = false; s.bereiche = 0; s.fn = []; s.prof = false; }
    s.paket = k; var q = P();
    if (b) { s.seiten = Math.max(0, b.seiten - q.seiten); s.selbst = b.selbst && !q.selbst; }
    if (!q.selbst && !s.selbst) s.bereiche = 0;
    paketKnoepfe.forEach(function (knopf) {
      var aktiv = knopf.dataset.paket === k;
      knopf.setAttribute('aria-checked', aktiv ? 'true' : 'false');
      knopf.tabIndex = aktiv ? 0 : -1;
    });
    $('pz-zusatz').disabled = false; $('pz-hinweis').hidden = true;
    $('pz-anfrage').setAttribute('aria-disabled', 'false');
    var st = document.querySelectorAll('.pz-schritte li'); st[0].className = 'fertig'; st[1].className = 'aktiv';
    Object.keys(gruppen).forEach(function (n) { gruppen[n].art = null; gruppen[n].g.classList.add('weg'); });
    zeigen(true);
  }

  bauen();
  schmal.addEventListener('change', function () { bauen(); if (s.paket) zeigen(true); });

  paketKnoepfe.forEach(function (knopf, index) {
    knopf.addEventListener('click', function () {
      if (s.paket !== knopf.dataset.paket) waehlen(knopf.dataset.paket);
    });
    knopf.addEventListener('keydown', function (e) {
      if (!['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'].includes(e.key)) return;
      e.preventDefault();
      var schritt = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1;
      var anzahl = paketKnoepfe.length;
      var ziel = paketKnoepfe[(index + schritt + anzahl) % anzahl];
      waehlen(ziel.dataset.paket);
      ziel.focus();
    });
  });
  document.querySelectorAll('[data-step]').forEach(function (bt) {
    bt.addEventListener('click', function () {
      var k = bt.dataset.step, d = +bt.dataset.d, max = { seiten: 30, bereiche: 10 }[k];
      s[k] = Math.min(max, Math.max(0, s[k] + d)); zeigen();
    });
  });
  document.querySelectorAll('[data-fn]').forEach(function (cb) {
    cb.addEventListener('change', function () {
      var k = cb.dataset.fn, i = s.fn.indexOf(k);
      if (cb.checked && i < 0) s.fn.push(k);
      if (!cb.checked && i >= 0) s.fn.splice(i, 1);
      zeigen();
    });
  });
  $('c-selbst').addEventListener('change', function (e) { s.selbst = e.target.checked; if (!s.selbst && !P().selbst) s.bereiche = 0; zeigen(); });
  $('c-prof').addEventListener('change', function (e) { s.prof = e.target.checked; zeigen(); });
  $('pz-anfrage').addEventListener('click', function () { var st = document.querySelectorAll('.pz-schritte li'); st[1].className = 'fertig'; st[2].className = 'aktiv'; });
  // Link von der Startseite (leistungen.html#paket-komfort usw.) wählt das Paket gleich vor
  function ausAdresse() { var h = /^#paket-(starter|komfort|profi)$/.exec(location.hash); if (h && s.paket !== h[1]) waehlen(h[1]); }
  ausAdresse();
  window.addEventListener('hashchange', ausAdresse);
  $('pz-rechner').hidden = false;
  $('pz-ohne-rechner').hidden = true;
})();
