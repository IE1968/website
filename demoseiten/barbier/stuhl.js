/* Demoseite Barbier – Schnitt und Bart wählen, Kopf zeigt die Wahl, Dauer und Preis, Terminwunsch per E-Mail. Ohne JavaScript: Telefon und Preisliste. */
(function () {
  var form = document.querySelector('.s-form');
  if (!form) return;
  form.hidden = false;
  document.querySelector('.s-static').hidden = true;
  var kopf = form.querySelector('.kopf'), name = form.querySelector('.s-name'), erg = form.querySelector('.s-ergebnis'), mail = form.querySelector('.s-mail');
  var tag = form.querySelector('select[name=tag]'), zeit = form.querySelector('select[name=zeit]');
  var wt = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  /* Nächste 8 Öffnungstage (Di–Sa), Montag und Sonntag geschlossen */
  var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + 1);
  for (var n = 0; n < 8; d.setDate(d.getDate() + 1)) {
    var w = d.getDay();
    if (w === 0 || w === 1) continue;
    var o = document.createElement('option');
    o.value = w; o.textContent = wt[w] + ', ' + d.getDate() + '.' + (d.getMonth() + 1) + '.';
    tag.appendChild(o); n++;
  }
  function wert(nm) { return form.querySelector('input[name=' + nm + ']:checked').value.split('|'); }
  function zeiten(dauer) {
    var w = +tag.value, bis = w === 6 ? 16 * 60 : 20 * 60, von = w === 6 ? 9 * 60 : 10 * 60, alt = zeit.value;
    zeit.textContent = '';
    for (var m = von; m + Math.max(dauer, 15) <= bis; m += 30) {
      var o = document.createElement('option');
      o.textContent = Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0') + ' Uhr';
      zeit.appendChild(o);
    }
    if (alt) zeit.value = alt;
    if (!zeit.value && zeit.options.length) zeit.selectedIndex = 0;
  }
  function zeige() {
    var s = wert('schnitt'), b = wert('bart');
    var dauer = +s[2] + +b[2], preis = +s[3] + +b[3];
    kopf.setAttribute('class', 'kopf h-' + s[0] + ' b-' + b[0]);
    zeiten(dauer);
    var teile = [];
    if (s[0] !== 'keiner') teile.push(s[1]);
    if (b[0] !== 'keiner') teile.push(b[1]);
    if (!teile.length) {
      name.textContent = 'Noch nichts gewählt';
      erg.textContent = 'Bitte wählen Sie einen Schnitt oder etwas für den Bart.';
      mail.hidden = true; return;
    }
    mail.hidden = false;
    name.textContent = teile.join(' + ');
    var t = tag.options[tag.selectedIndex].textContent;
    erg.innerHTML = '';
    erg.append(teile.join(' und ') + ': etwa ', bTag(dauer + ' Minuten'), ' für ', bTag(preis + ' €'), '. Wunsch: ' + t + ', ' + zeit.value + '.');
    var text = 'Hallo Kante & Klinge,\n\nich hätte gern einen Termin:\n' + teile.join(' und ') + ' (etwa ' + dauer + ' Minuten, ' + preis + ' €)\nWunsch: ' + t + ', ' + zeit.value + '\n\nName:\nTelefon:\n';
    mail.href = 'mailto:termin@kante-klinge.example?subject=' + encodeURIComponent('Terminwunsch ' + t + ' ' + zeit.value) + '&body=' + encodeURIComponent(text);
  }
  function bTag(t) { var b = document.createElement('b'); b.textContent = t; return b; }
  form.addEventListener('change', zeige);
  zeige();
})();
