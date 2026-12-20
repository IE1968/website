/* Demoseite Friseur – Besuch zusammenstellen: Dauer und Preis. Ohne JavaScript bleibt die Preisliste allein. */
(function () {
  var f = document.querySelector('.plan');
  if (!f) return;
  f.hidden = false;
  var zeit = f.querySelector('.plan-time'), summe = f.querySelector('.plan-sum');
  function dauer(min) { var h = Math.floor(min / 60), m = min % 60; return (h ? h + ' Std. ' : '') + (m ? m + ' Min.' : '').trim(); }
  function rechne() {
    var min = 0, eur = 0, ab = false;
    f.querySelectorAll('input:checked').forEach(function (i) {
      var t = i.value.split('|'); min += +t[0]; eur += +t[1]; if (t[2]) ab = true;
    });
    if (!min) { zeit.textContent = 'Bitte wählen Sie mindestens eine Leistung.'; summe.textContent = ''; return; }
    zeit.textContent = 'Rund ' + dauer(min) + ' im Salon';
    summe.textContent = (ab ? 'ab ' : '') + eur + ' €';
  }
  f.addEventListener('change', rechne);
  f.addEventListener('submit', function (e) { e.preventDefault(); });
  rechne();
})();
