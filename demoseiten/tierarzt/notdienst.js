/* Demoseite Tierarzt – zeigt, ob die Praxis gerade offen ist und wen man sonst anruft, plus Notfall-Check. Ohne JavaScript: feste Notfallnummer und Sprechzeiten. */
(function () {
  var band = document.querySelector('.status-band');
  /* Sprechzeiten in Minuten ab Mitternacht, je Wochentag (0 = Sonntag) */
  var SZ = { 1: [[480, 720], [900, 1140]], 2: [[480, 720], [900, 1140]], 3: [[480, 720]], 4: [[480, 720], [900, 1140]], 5: [[480, 720], [900, 1080]], 6: [[540, 720]] };
  var letzterStatus, letzteZeile;
  function uhr(m) { return Math.floor(m / 60) + (m % 60 ? ':' + String(m % 60).padStart(2, '0') : '') + ' Uhr'; }
  function aktualisierePraxis() {
    if (!band) return;
    var jetzt = new Date(), tag = jetzt.getDay(), min = jetzt.getHours() * 60 + jetzt.getMinutes();
    var head = band.querySelector('.st-head'), sub = band.querySelector('.st-sub'), tel = band.querySelector('.st-tel');
    var offen = (SZ[tag] || []).filter(function (z) { return min >= z[0] && min < z[1]; })[0];
    var naechste = (SZ[tag] || []).filter(function (z) { return z[0] > min; })[0];
    var werktagAbend = tag >= 1 && tag <= 5 && min < 1320;
    var status = [tag, offen ? offen[1] : '', naechste ? naechste[0] : '', werktagAbend].join(':');
    if (status === letzterStatus) return;
    letzterStatus = status;
    var klinik = !offen && !werktagAbend;
    tel.href = klinik ? 'tel:+490000000001' : 'tel:+490000000000';
    tel.textContent = klinik ? '0000\u00a0000\u00a0001' : '0000\u00a0000\u00a0000';
    band.classList.toggle('zu', !offen);
    if (offen) {
      head.textContent = 'Jetzt geöffnet';
      sub.textContent = 'bis ' + uhr(offen[1]) + '. Rufen Sie gern vorher an.';
    } else {
      head.textContent = 'Praxis gerade geschlossen.';
      if (werktagAbend) {
        sub.textContent = 'Notfälle bis 22 Uhr über unsere Nummer.' + (naechste ? ' Wieder offen ab ' + uhr(naechste[0]) + '.' : '');
      } else {
        sub.textContent = 'Notfälle: Tierklinik am Weserdeich, rund um die Uhr.' + (naechste ? ' Wir sind ab ' + uhr(naechste[0]) + ' wieder da.' : '');
      }
    }
    band.querySelector('.st-static').hidden = true;
    band.querySelector('.st-live').hidden = false;
    if (letzteZeile) letzteZeile.classList.remove('heute');
    letzteZeile = document.querySelector('.sz tr[data-tag="' + tag + '"]');
    if (letzteZeile) letzteZeile.classList.add('heute');
  }
  /* Notfall-Check */
  var f = document.querySelector('.check');
  if (!f) return;
  var out = f.querySelector('.check-out'), txt = f.querySelector('.c-text'), knopf = f.querySelector('.c-tel'), normal = txt.textContent;
  var notTel = document.querySelector('.st-tel');
  function aktualisiereNotfallhinweis() {
    var n = f.querySelectorAll('input:checked').length;
    out.classList.toggle('akut', n > 0);
    knopf.hidden = n === 0;
    if (notTel) {
      var a = knopf.querySelector('a'), beschriftung = 'Jetzt anrufen: ' + notTel.textContent.replace(/ /g, ' ');
      if (a.href !== notTel.href) a.href = notTel.href;
      if (a.textContent !== beschriftung) a.textContent = beschriftung;
    }
    var hinweis = n ? 'Das ist ein Notfall. Bitte rufen Sie sofort an und kommen Sie direkt los. Nehmen Sie Verpackungen von Giftigem mit.' : normal;
    if (txt.textContent !== hinweis) txt.textContent = hinweis;
  }
  function aktualisieren() {
    aktualisierePraxis();
    aktualisiereNotfallhinweis();
  }
  aktualisieren();
  f.addEventListener('change', aktualisieren);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) aktualisieren();
  });
  window.setInterval(function () {
    if (!document.hidden) aktualisieren();
  }, 30000);
  f.addEventListener('submit', function (e) { e.preventDefault(); });
})();
