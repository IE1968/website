/* Demoseite Immobilien – Objekte filtern und sortieren. Ohne JavaScript sind alle Angebote sichtbar. */
(function () {
  var f = document.querySelector('.filter');
  var liste = document.querySelector('.objekte');
  if (!f || !liste) return;
  f.hidden = false;
  var alle = Array.prototype.slice.call(liste.children), st = f.querySelector('.f-status');
  function zeige() {
    var art = f.querySelector('input[name="art"]:checked').value, typ = f.elements.typ.value, zi = +f.elements.zi.value, sort = f.elements.sort.value;
    var sichtbar = alle.filter(function (li) {
      var ok = (!art || li.dataset.art === art) && (!typ || li.dataset.typ === typ) && +li.dataset.zi >= zi;
      li.hidden = !ok; return ok;
    });
    var reihe = alle.slice();
    if (sort === 'preis') reihe.sort(function (a, b) { return (a.dataset.art === b.dataset.art ? 0 : a.dataset.art === 'miete' ? -1 : 1) || a.dataset.preis - b.dataset.preis; });
    if (sort === 'qm') reihe.sort(function (a, b) { return b.dataset.qm - a.dataset.qm; });
    reihe.forEach(function (li) { liste.appendChild(li); });
    st.textContent = sichtbar.length === 1 ? 'Ein Angebot passt.' : sichtbar.length ? sichtbar.length + ' Angebote passen.' : 'Gerade nichts Passendes. Wir nehmen Sie gern in unsere Suchkartei auf.';
  }
  f.addEventListener('change', zeige);
  f.addEventListener('submit', function (e) { e.preventDefault(); });
})();
