/* Demoseite Hochzeitsplanung – aus Datum, Gästezahl und Budget entstehen Countdown, fällige Aufgaben, Budgetaufteilung und eine Paketempfehlung. Nichts wird gespeichert oder übertragen. Ohne JavaScript: Paketpreise und E-Mail. */
(function () {
  var form = document.querySelector('.z-form');
  if (!form) return;
  form.hidden = false;
  document.querySelector('.z-static').hidden = true;
  var datum = form.datum, gaeste = form.querySelector('#gaeste'), gOut = form.querySelector('#g-out'), budget = form.budget;
  var cd = form.querySelector('.countdown'), aufg = form.querySelector('.aufgaben'), balken = form.querySelector('.balken'), bh = form.querySelector('.b-hinweis'), eText = form.querySelector('.e-text'), mail = form.querySelector('.z-mail');
  /* Aufgaben mit Monaten vor der Hochzeit */
  var A = [[12, 'Ort und Datum festmachen, Standesamt reservieren'], [11, 'Fotografie und Musik buchen'], [9, 'Save-the-Date-Karten verschicken'], [8, 'Kleid und Anzug aussuchen'], [6, 'Trauredner, Catering, Torte festlegen'], [4, 'Einladungen verschicken'], [3, 'Ringe bestellen, Menü probieren'], [2, 'Ablaufplan schreiben, Blumen festlegen'], [1, 'Sitzplan und letzte Anproben'], [0.25, 'Alles an uns übergeben und durchatmen']];
  var B = [['Ort und Essen', 45], ['Fotografie und Film', 12], ['Kleidung und Styling', 10], ['Musik', 8], ['Blumen und Deko', 8], ['Ringe', 5], ['Papeterie', 3], ['Reserve', 9]];
  var eur = function (n) { return Math.round(n).toLocaleString('de-DE') + ' €'; };
  var heute = new Date(); heute.setHours(0, 0, 0, 0);
  var vor = new Date(heute); vor.setMonth(vor.getMonth() + 10); vor.setDate(vor.getDate() + (6 - vor.getDay() + 7) % 7);
  var iso = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  datum.value = iso(vor); datum.min = iso(heute);
  B.forEach(function (b) {
    var li = document.createElement('li'), n = document.createElement('span'), w = document.createElement('span'), bar = document.createElement('span'), i = document.createElement('i');
    n.textContent = b[0] + ' (' + b[1] + ' %)'; w.className = 'wert'; bar.className = 'bar'; bar.setAttribute('aria-hidden', 'true');
    bar.appendChild(i); li.append(n, w, bar); balken.appendChild(li); b.w = w; b.i = i;
  });
  function zeige() {
    var g = +gaeste.value, bud = Math.max(+budget.value || 0, 0), d = datum.value ? new Date(datum.value + 'T00:00') : null;
    gOut.textContent = g;
    gaeste.setAttribute('aria-valuetext', g + ' Gäste');
    B.forEach(function (b) { b.w.textContent = eur(bud * b[1] / 100); b.i.style.width = b[1] / 45 * 100 + '%'; });
    var proGast = g ? bud * .45 / g : 0;
    bh.textContent = 'Für Ort und Essen bleiben etwa ' + eur(proGast) + ' pro Gast. ' + (proGast < 70 ? 'Das ist knapp, ein Buffet oder ein Mittagsempfang kann helfen.' : 'Das reicht in Potsdam für ein gutes Menü mit Getränken.');
    aufg.textContent = '';
    if (!d || isNaN(d) || d < heute) {
      cd.textContent = d && d < heute ? 'Dieses Datum liegt in der Vergangenheit.' : 'Bitte ein Datum wählen.';
      eText.textContent = '';
      mail.removeAttribute('href');
      mail.setAttribute('aria-disabled', 'true');
      return;
    }
    var tage = Math.round((d - heute) / 864e5), monate = tage / 30.4;
    cd.textContent = '';
    var bT = document.createElement('b');
    bT.textContent = tage + ' Tage';
    cd.append('Noch ', bT, ' bis zum ' + d.toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + '.');
    A.forEach(function (a, k) {
      var naechste = A[k + 1] ? A[k + 1][0] : -1, stand, cls;
      if (monate > a[0] + 1) { stand = 'ab ' + (a[0] >= 1 ? a[0] + ' Mon. vorher' : '1 Woche vorher'); cls = 'spaeter'; }
      else if (monate >= naechste) { stand = 'jetzt'; cls = 'jetzt'; }
      else { stand = tage > 0 ? 'nachholen' : 'vorbei'; cls = 'ueber'; }
      var li = document.createElement('li'), s = document.createElement('span'), t = document.createElement('span');
      li.className = cls; s.className = 'stand'; s.textContent = stand; t.textContent = a[1]; li.append(s, t); aufg.appendChild(li);
    });
    var paket, preis;
    if (monate < 1.5) { paket = 'Koordination am Hochzeitstag'; preis = 990; }
    else if (monate < 8) { paket = 'Teilplanung'; preis = 1900; }
    else { paket = 'Komplettplanung'; preis = 3900 + Math.max(g - 80, 0) * 15; }
    eText.textContent = '';
    var bp = document.createElement('b'); bp.textContent = paket + ' für ' + eur(preis);
    eText.append('Unsere Empfehlung: ', bp, monate < 8 && monate >= 1.5 ? '. Für eine Komplettplanung ist die Zeit eher knapp, aber eine Teilplanung schaffen wir gut.' : '.');
    var text = 'Hallo Zweisam,\n\nwir planen unsere Hochzeit und hätten gern ein kostenloses Erstgespräch.\nDatum: ' + d.toLocaleDateString('de-DE') + '\nGäste: etwa ' + g + '\nBudget: ' + eur(bud) + '\nInteresse an: ' + paket + '\n\nNamen:\nTelefon:\n';
    mail.href = 'mailto:hallo@zweisam.example?subject=' + encodeURIComponent('Erstgespräch Hochzeit am ' + d.toLocaleDateString('de-DE')) + '&body=' + encodeURIComponent(text);
    mail.removeAttribute('aria-disabled');
  }
  form.addEventListener('input', zeige);
  form.addEventListener('change', zeige);
  zeige();
})();
