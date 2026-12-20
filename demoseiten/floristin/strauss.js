/* Demoseite Floristin – Strauß nach Anlass, Farbwelt, Größe und Weg zusammenstellen, Vorschau als Zeichnung, Bestellung per E-Mail. Ohne JavaScript: Preise und Telefon. */
(function () {
  var form = document.querySelector('.k-form');
  if (!form) return;
  form.hidden = false;
  document.querySelector('.k-static').hidden = true;
  var bund = form.querySelector('.bund'), titel = form.querySelector('.k-titel'), preis = form.querySelector('.k-preis'), hinweis = form.querySelector('.k-hinweis'), mail = form.querySelector('.k-mail');
  var karte = form.querySelector('#kartentext'), rest = form.querySelector('.rest');
  var FARBEN = { pastell: 'Pastell', kraeftig: 'kräftigen Farben', weiss: 'Weiß und Grün', blau: 'Blau und Violett' };
  var eur = function (n) { return n.toLocaleString('de-DE', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' €'; };
  function wert(n) { return form.querySelector('input[name=' + n + ']:checked').value; }
  function zeige() {
    var anlass = wert('anlass'), farbe = wert('farbe'), g = wert('groesse').split('|'), weg = wert('weg');
    bund.setAttribute('class', 'bund ' + farbe + ' ' + g[0]);
    var summe = +g[1] + (weg === 'liefern' ? 8.5 : 0);
    titel.textContent = 'Ein ' + g[2] + ' Strauß in ' + FARBEN[farbe];
    preis.textContent = eur(summe);
    var h = weg === 'liefern' ? 'inklusive Lieferung 8,50 € im Stadtgebiet, heute bis 18 Uhr bei Bestellung bis 14 Uhr' : 'abholbereit nach etwa einer Stunde';
    if (anlass === 'Trauer' && farbe !== 'weiss') h += '. Für Trauer empfehlen wir oft Weiß und Grün, aber jede Farbe ist möglich';
    hinweis.textContent = h + '.';
    var n = 120 - karte.value.length;
    rest.textContent = 'Noch ' + n + ' Zeichen';
    var text = 'Hallo Rittersporn,\n\nich möchte einen Strauß bestellen:\nAnlass: ' + anlass + '\nFarben: ' + FARBEN[farbe] + '\nGröße: ' + {S:'klein',M:'mittel',L:'groß'}[g[0]] + ' (' + eur(+g[1]) + ')\n' + (weg === 'liefern' ? 'Lieferung in Regensburg (8,50 €)\nLieferadresse:\n' : 'Abholung im Laden\nUhrzeit:\n') + (karte.value ? 'Kartentext: ' + karte.value + '\n' : '') + 'Summe: ' + eur(summe) + '\n\nName:\nTelefon:\n';
    mail.href = 'mailto:bestellung@rittersporn.example?subject=' + encodeURIComponent('Strauß ' + {S:'klein',M:'mittel',L:'groß'}[g[0]] + ', ' + anlass) + '&body=' + encodeURIComponent(text);
  }
  form.addEventListener('change', zeige);
  karte.addEventListener('input', zeige);
  zeige();
})();
