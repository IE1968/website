/* Demoseite Goldschmiede – Ring aus Metall, Profil, Breite, Stein und Gravur zusammenstellen, Zeichnung und Richtpreis, Entwurf per E-Mail. Ohne JavaScript: Preisangaben und Telefon. */
(function () {
  var form = document.querySelector('.r-form');
  if (!form) return;
  form.hidden = false;
  document.querySelector('.r-static').hidden = true;
  var svg = form.querySelector('.r-svg'), band = svg.querySelector('.band');
  var bOut = form.querySelector('#b-out'), breite = form.querySelector('#breite'), gravur = form.querySelector('#gravur');
  var preisEl = form.querySelector('.r-preis'), textEl = form.querySelector('.r-text'), nameEl = form.querySelector('.r-name'), gEl = form.querySelector('.r-gravur'), mail = form.querySelector('.r-mail');
  /* Richtpreis: Grundpreis + Preis je Millimeter Breite */
  var M = {
    gelb: { n: 'Gelbgold 585', g: 180, mm: 85 }, weiss: { n: 'Weißgold 585', g: 210, mm: 95 }, rose: { n: 'Roségold 585', g: 180, mm: 85 },
    silber: { n: 'Silber 925', g: 60, mm: 25 }, platin: { n: 'Platin 950', g: 320, mm: 160 }
  };
  var P = { gewoelbt: 'gewölbt', flach: 'flach', kante: 'mit Kante' };
  var eur = function (n) { return n.toLocaleString('de-DE') + ' €'; };
  var mm = function (n) { return String(n).replace('.', ',') + ' mm'; };
  function wert(n) { return form.querySelector('input[name=' + n + ']:checked').value; }
  function zeige() {
    var met = wert('metall'), prof = wert('profil'), b = +breite.value, st = wert('stein').split('|'), gv = gravur.value.trim();
    var m = M[met];
    var cls = 'r-svg ' + met + ' ' + prof + (+st[0] ? ' mit-stein' : '') + (st[1].indexOf('Saphir') === 0 ? ' saphir' : '');
    svg.setAttribute('class', cls);
    band.style.setProperty('--bw', (4 + b * 3) + 'px');
    gEl.hidden = !gv; gEl.textContent = gv ? 'Innen: „' + gv + '“' : '';
    bOut.textContent = mm(b);
    breite.setAttribute('aria-valuetext', mm(b));
    var preis = Math.round((m.g + m.mm * b + (+st[0]) + (gv ? 35 : 0)) / 5) * 5;
    nameEl.textContent = m.n + ', ' + P[prof] + ', ' + mm(b);
    preisEl.textContent = '';
    var bb = document.createElement('b'); bb.textContent = 'ab ' + eur(preis);
    preisEl.append(bb, 'Richtpreis für einen Ring');
    textEl.textContent = m.n + ', Profil ' + P[prof] + ', ' + mm(b) + ' breit, ' + st[1] + (gv ? ', Gravur „' + gv + '“' : ', ohne Gravur') + '. Für ein Paar Trauringe einfach doppelt rechnen, Altgold wird angerechnet.';
    var text = 'Hallo Morgengold,\n\nich habe einen Ring vorgestaltet:\n- Metall: ' + m.n + '\n- Profil: ' + P[prof] + '\n- Breite: ' + mm(b) + '\n- Stein: ' + st[1] + '\n- Gravur: ' + (gv || 'keine') + '\nRichtpreis: ab ' + eur(preis) + '\n\nIch hätte gern einen Beratungstermin.\nName:\nTelefon:\n';
    mail.href = 'mailto:werkstatt@morgengold.example?subject=' + encodeURIComponent('Ringentwurf ' + m.n + ', ' + mm(b)) + '&body=' + encodeURIComponent(text);
  }
  form.addEventListener('input', zeige);
  form.addEventListener('change', zeige);
  zeige();
})();
