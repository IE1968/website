/* Demoseite Maler – Zimmer-Rechner. Ohne JavaScript bleibt das feste Rechenbeispiel stehen. */
(function () {
  var f = document.querySelector('.calc');
  if (!f) return;
  f.hidden = false;
  document.querySelector('.ex-static').hidden = true;
  var area = f.querySelector('.calc-area'), sum = f.querySelector('.calc-sum');
  function zahl(n) { var v = parseFloat(String(f.elements[n].value).replace(',', '.')); return isFinite(v) && v > 0 ? v : 0; }
  function rechne() {
    var l = zahl('l'), b = zahl('b'), h = zahl('h');
    var w = parseFloat(f.querySelector('input[name="w"]:checked').value);
    var wand = Math.max(0, 2 * (l + b) * h * 0.9 + 4.5); /* 10 % Fenster und Türen ab, dafür Laibungen dazu */
    var decke = f.elements.d.checked ? l * b : 0;
    var netto = wand * w + decke * 13;
    var gesamt = Math.round(netto * 1.25 / 10) * 10; /* Abdecken, Material, Endreinigung */
    area.textContent = Math.round(wand + decke) + ' m² Fläche · ';
    sum.textContent = l && b && h ? 'rund ' + gesamt.toLocaleString('de-DE') + ' €' : 'Bitte Maße eingeben';
  }
  f.addEventListener('input', rechne);
  f.addEventListener('submit', function (e) { e.preventDefault(); });
  rechne();
})();
