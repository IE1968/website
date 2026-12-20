/* Demoseite Ferienwohnung – Belegungskalender mit Preis. Belegung sind Beispieldaten, die sich aus dem Datum ergeben. Ohne JavaScript: Preistabelle und Anfrage per E-Mail. */
(function () {
  var app = document.querySelector('.k-app');
  if (!app) return;
  app.hidden = false;
  var grid = app.querySelector('.k-grid'), titel = app.querySelector('.k-monate'), prev = app.querySelector('.k-prev'), next = app.querySelector('.k-next');
  var text = app.querySelector('.k-text'), preisP = app.querySelector('.k-preis'), mail = app.querySelector('.k-mail');
  var MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  var TAGE = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  var heute = new Date(); heute.setHours(0, 0, 0, 0);
  var ab = 0, an = null, bis = null, MAXM = 11;
  function tagNr(d) { return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }
  function belegt(d) { var b = Math.floor(tagNr(d) / 6); return ((b * 2654435761) >>> 0) % 10 < 4; }
  function frei(d) { return d >= heute && !belegt(d); }
  function preis(d) {
    var m = d.getMonth(), t = d.getDate();
    if ((m === 11 && t >= 20) || (m === 0 && t <= 6)) return 145;
    if (m >= 5 && m <= 8) return 135;
    if (m === 3 || m === 4 || m === 9) return 115;
    return 95;
  }
  function lang(d) { return TAGE[d.getDay()] + ', ' + d.getDate() + '. ' + MONATE[d.getMonth()] + ' ' + d.getFullYear(); }
  function kurz(d) { return d.getDate() + '.' + (d.getMonth() + 1) + '.' + d.getFullYear(); }
  function plus(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function render(fokus) {
    grid.textContent = '';
    var anzahl = window.matchMedia('(min-width: 44em)').matches ? 2 : 1;
    var namen = [];
    for (var k = 0; k < anzahl; k++) {
      var m0 = new Date(heute.getFullYear(), heute.getMonth() + ab + k, 1);
      namen.push(MONATE[m0.getMonth()] + ' ' + m0.getFullYear());
      var box = document.createElement('div'); box.className = 'monat';
      var h = document.createElement('h3'); h.textContent = MONATE[m0.getMonth()] + ' ' + m0.getFullYear(); box.appendChild(h);
      var wt = document.createElement('div'); wt.className = 'wt'; wt.setAttribute('aria-hidden', 'true');
      ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].forEach(function (s) { var e = document.createElement('span'); e.textContent = s; wt.appendChild(e); });
      box.appendChild(wt);
      var tage = document.createElement('div'); tage.className = 'tage';
      var leer = (m0.getDay() + 6) % 7;
      for (var i = 0; i < leer; i++) tage.appendChild(document.createElement('span'));
      for (var d = new Date(m0); d.getMonth() === m0.getMonth(); d = plus(d, 1)) {
        var b = document.createElement('button'); b.type = 'button'; b.textContent = d.getDate(); b.setAttribute('data-d', tagNr(d));
        var status = d < heute ? 'vorbei' : belegt(d) ? 'belegt' : 'frei';
        if (status !== 'frei') { b.disabled = true; b.className = status; }
        var gewaehlt = '';
        if (an && tagNr(d) === tagNr(an)) { b.classList.add('an'); gewaehlt = ', Anreise'; }
        else if (bis && tagNr(d) === tagNr(bis)) { b.classList.add('ab'); gewaehlt = ', Abreise'; }
        else if (an && bis && d > an && d < bis) { b.classList.add('mitte'); gewaehlt = ', gewählt'; }
        b.setAttribute('aria-label', lang(d) + ', ' + status + gewaehlt);
        b.setAttribute('aria-pressed', gewaehlt ? 'true' : 'false');
        b.datum = new Date(d);
        tage.appendChild(b);
      }
      box.appendChild(tage); grid.appendChild(box);
    }
    titel.textContent = namen.join(' und ');
    prev.disabled = ab <= 0; next.disabled = ab >= MAXM - 1;
    if (fokus) { var f = grid.querySelector('[data-d="' + fokus + '"]'); if (f) f.focus(); }
  }
  function auswerten() {
    preisP.textContent = '';
    mail.setAttribute('aria-disabled', 'true'); mail.href = '#kalender';
    if (!an) { text.textContent = 'Wählen Sie Ihren Anreisetag.'; return; }
    if (!bis) { text.textContent = 'Anreise ' + lang(an) + '. Jetzt den Abreisetag wählen.'; return; }
    var naechte = Math.round((bis - an) / 864e5), sum = 0;
    for (var d = new Date(an); d < bis; d = plus(d, 1)) sum += preis(d);
    text.textContent = kurz(an) + ' bis ' + kurz(bis) + ', ' + naechte + ' Nächte';
    preisP.innerHTML = 'Übernachtungen ' + sum.toLocaleString('de-DE') + ' € + Endreinigung 70 € = <b></b>';
    preisP.querySelector('b').textContent = (sum + 70).toLocaleString('de-DE') + ' €';
    mail.setAttribute('aria-disabled', 'false');
    mail.href = 'mailto:urlaub@haus-strandhafer.example?subject=' + encodeURIComponent('Anfrage ' + kurz(an) + ' bis ' + kurz(bis)) + '&body=' + encodeURIComponent('Moin Frau Petersen,\n\nist die Wohnung vom ' + kurz(an) + ' bis ' + kurz(bis) + ' (' + naechte + ' Nächte) noch frei?\nPreis laut Website: ' + (sum + 70) + ' € inkl. Endreinigung.\n\nPersonen:\nHund: ja / nein\n\nName:\nTelefon:\n\nViele Grüße');
  }
  grid.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return;
    var d = b.datum;
    if (!an || bis || d <= an) { an = d; bis = null; }
    else {
      var ok = true;
      for (var x = plus(an, 1); x < d; x = plus(x, 1)) if (!frei(x)) ok = false;
      var n = Math.round((d - an) / 864e5);
      if (!ok) { an = d; bis = null; render(b.getAttribute('data-d')); text.textContent = 'Dazwischen ist belegt. Neue Anreise: ' + lang(d) + '.'; return; }
      if (n < 3) { render(b.getAttribute('data-d')); text.textContent = 'Bitte mindestens drei Nächte wählen.'; return; }
      bis = d;
    }
    render(b.getAttribute('data-d')); auswerten();
  });
  app.querySelector('.k-reset').addEventListener('click', function () { an = bis = null; render(); auswerten(); });
  prev.addEventListener('click', function () { ab = Math.max(0, ab - 1); render(); });
  next.addEventListener('click', function () { ab = Math.min(MAXM - 1, ab + 1); render(); });
  window.matchMedia('(min-width: 44em)').addEventListener('change', function () { render(); });
  document.querySelector('.anfrage-static').hidden = true;
  render(); auswerten();
})();
