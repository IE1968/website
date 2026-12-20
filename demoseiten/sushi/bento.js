/* Demoseite Sushi – Bento zusammenstellen. Jedes Fach zeigt die Wahl, die Summe rechnet mit, die Bestellung wird als E-Mail vorbereitet. Ohne JavaScript: Preisrahmen und Telefon. */
(function () {
  var f = document.querySelector('.b-form');
  if (!f) return;
  f.hidden = false;
  document.querySelector('.b-static').hidden = true;
  var total = f.querySelector('.b-total'), zeit = f.querySelector('.b-zeit'), mail = f.querySelector('.b-mail');
  var eur = function (n) { return n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'; };
  function rechne(e) {
    var sum = 0, zeilen = [];
    for (var i = 1; i <= 4; i++) {
      var v = f.querySelector('input[name="f' + i + '"]:checked').value.split('|');
      sum += parseFloat(v[1]); zeilen.push(v[0]);
      var fach = f.querySelector('.fach.f' + i);
      fach.querySelector('span').textContent = v[0].replace(/ \(.*\)$/, '');
      if (e && e.target.name === 'f' + i) { fach.classList.remove('neu'); void fach.offsetWidth; fach.classList.add('neu'); }
    }
    total.textContent = eur(sum);
    var body = 'Guten Tag,\n\nich möchte ein Bento zum Abholen bestellen:\n\n' + zeilen.join('\n') + '\n\nPreis: ' + eur(sum) + '\nAbholen heute um ' + zeit.value + '\n\nName:\nTelefon:\n\nVielen Dank';
    mail.href = 'mailto:bento@sushi-kaito.example?subject=' + encodeURIComponent('Bento ' + zeit.value) + '&body=' + encodeURIComponent(body);
  }
  f.addEventListener('change', rechne);
  f.addEventListener('submit', function (e) { e.preventDefault(); });
  rechne();
})();
