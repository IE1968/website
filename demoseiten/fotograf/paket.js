/* Demoseite Fotografin – Galerie nach Anlass filtern und Paketpreis berechnen. Ohne JavaScript: alle Bilder und die Grundpreise. */
(function () {
  /* Galerie-Filter */
  var filter = document.querySelector('.filter'), zahl = document.querySelector('.b-zahl');
  if (filter) {
    filter.hidden = false;
    var namen = { alle: 'alle Anlässe', hochzeit: 'Hochzeit', business: 'Business', familie: 'Familie' };
    filter.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var art = b.getAttribute('data-art'), n = 0;
      filter.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      document.querySelectorAll('.raster li').forEach(function (li) {
        var an = art === 'alle' || li.getAttribute('data-art') === art; li.hidden = !an; if (an) n++;
      });
      zahl.textContent = n + ' Bilder: ' + namen[art];
    });
  }
  /* Paketrechner */
  var form = document.querySelector('.p-form');
  if (!form) return;
  form.hidden = false;
  document.querySelector('.p-static').hidden = true;
  var P = {
    hochzeit: { name: 'Hochzeit', min: 4, max: 12, basis: 1290, std: 190, bilder: 60 },
    business: { name: 'Business', min: 2, max: 8, basis: 490, std: 150, bilder: 25 },
    familie: { name: 'Familie', min: 1, max: 4, basis: 290, std: 120, bilder: 40 }
  };
  var std = form.querySelector('#std'), out = form.querySelector('#std-out'), minT = form.querySelector('.p-min');
  var zweitL = form.querySelector('.x-zweit'), preisEl = form.querySelector('.p-preis'), liste = form.querySelector('.p-liste'), mail = form.querySelector('.p-mail');
  var eur = function (n) { return n.toLocaleString('de-DE') + ' €'; };
  var letzteArt = '';
  function rechne() {
    var art = form.querySelector('input[name=art]:checked').value, p = P[art];
    if (art !== letzteArt) { std.min = p.min; std.max = p.max; std.value = p.min; letzteArt = art; }
    var h = +std.value;
    out.textContent = h;
    std.setAttribute('aria-valuetext', h + (h === 1 ? ' Stunde' : ' Stunden'));
    minT.textContent = p.name + ': ' + p.min + ' bis ' + p.max + ' Stunden, Grundpreis für ' + p.min + (p.min === 1 ? ' Stunde' : ' Stunden') + ' ' + eur(p.basis) + ', jede weitere ' + eur(p.std) + '.';
    zweitL.hidden = art !== 'hochzeit';
    var posten = [[p.name + ', ' + p.min + (p.min === 1 ? ' Stunde' : ' Std.'), p.basis]];
    if (h > p.min) posten.push([(h - p.min) + ' weitere Std.', (h - p.min) * p.std]);
    if (art === 'hochzeit' && form.zweit.checked) posten.push(['Zweite Fotografin, ' + h + ' Std.', h * 80]);
    if (form.album.checked) posten.push(['Leinenalbum 30 × 30 cm', 390]);
    if (form.express.checked) posten.push(['Lieferung in 7 Tagen', 150]);
    var summe = posten.reduce(function (s, x) { return s + x[1]; }, 0);
    var bilder = h * p.bilder;
    preisEl.textContent = '';
    var b = document.createElement('b'); b.textContent = eur(summe);
    preisEl.append(b, 'etwa ' + bilder + ' bearbeitete Bilder, Lieferung nach ' + (form.express.checked ? 7 : 21) + ' Tagen');
    liste.textContent = '';
    posten.forEach(function (x) {
      var li = document.createElement('li'), a = document.createElement('span'), c = document.createElement('span');
      a.textContent = x[0]; c.textContent = eur(x[1]); li.append(a, c); liste.appendChild(li);
    });
    var text = 'Hallo Linnea,\n\nich interessiere mich für folgendes Paket:\n' + posten.map(function (x) { return '- ' + x[0] + ': ' + eur(x[1]); }).join('\n') + '\nSumme: ' + eur(summe) + '\n\nDatum und Ort:\nName:\nTelefon:\n';
    mail.href = 'mailto:anfrage@linnea-brandt.example?subject=' + encodeURIComponent('Anfrage ' + p.name + ', ' + h + ' Stunden') + '&body=' + encodeURIComponent(text);
  }
  form.addEventListener('input', rechne);
  form.addEventListener('change', rechne);
  rechne();
})();
