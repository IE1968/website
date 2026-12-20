/* Erlebniswerk – Demoseiten nach Ziel filtern. Ohne JavaScript bleiben alle Demoseiten sichtbar und der Filter verborgen. */
(function () {
  var box = document.querySelector('.ziel-filter');
  if (!box) return;
  box.hidden = false;
  var knoepfe = box.querySelectorAll('.ziel');
  var status = box.querySelector('.ziel-status');
  var suche = box.querySelector('#demo-suche');
  var aktZiel = '', aktName = '';
  /* Suche (17.12.2026): sucht in Branche und Name jeder Demoseite, zusammen mit dem Ziel-Filter */
  function norm(t) { return (t || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss'); }
  function zeige(ziel, name) {
    var n = 0; aktZiel = ziel; aktName = name;
    var q = suche ? norm(suche.value.trim()) : '';
    document.querySelectorAll('.example').forEach(function (li) {
      var passt = (!ziel || (' ' + li.getAttribute('data-ziel') + ' ').indexOf(' ' + ziel + ' ') > -1) &&
        (!q || norm(li.textContent + ' ' + (li.querySelector('a') ? li.querySelector('a').getAttribute('href') : '')).indexOf(q) > -1);
      li.hidden = !passt; if (passt) n++;
    });
    document.querySelectorAll('.demo-group').forEach(function (g) {
      g.hidden = !g.querySelector('.example:not([hidden])');
    });
    knoepfe.forEach(function (k) { k.setAttribute('aria-pressed', k.getAttribute('data-ziel') === ziel ? 'true' : 'false'); });
    status.textContent = q ? (n ? n + (n === 1 ? ' Treffer' : ' Treffer') + (ziel ? ' bei „' + name + '“' : '') + '.' : 'Keine Treffer. Versuchen Sie eine andere Branche.') : (ziel ? n + ' Demoseiten passen zu „' + name + '“.' : '');
  }
  if (suche) suche.addEventListener('input', function () { zeige(aktZiel, aktName); });
  knoepfe.forEach(function (k) {
    k.addEventListener('click', function () { zeige(k.getAttribute('data-ziel'), k.textContent); });
  });
})();
