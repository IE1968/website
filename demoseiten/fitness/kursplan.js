/* Demoseite Fitness – Kursplan filtern, heutigen Tag markieren. Ohne JavaScript ist die ganze Woche sichtbar. */
(function () {
  var box = document.querySelector('.filter');
  if (!box) return;
  box.hidden = false;
  var heute = document.querySelector('.tag[data-tag="' + new Date().getDay() + '"]');
  if (heute) {
    heute.classList.add('heute');
    var m = document.createElement('span'); m.className = 'heute-marke'; m.textContent = 'Heute';
    heute.querySelector('h3').appendChild(m);
  }
  var art = '', zeit = '', st = box.querySelector('.f-status');
  function zeige() {
    var n = 0;
    document.querySelectorAll('.tag').forEach(function (t) {
      var sichtbar = 0;
      t.querySelectorAll('li').forEach(function (li) {
        var h = +li.getAttribute('data-h');
        var ok = (!art || li.getAttribute('data-art') === art) && (!zeit || (zeit === 'frueh' ? h < 12 : h >= 17));
        li.hidden = !ok; if (ok) { n++; sichtbar++; }
      });
      var leer = t.querySelector('.leer');
      if (!sichtbar && !leer) { leer = document.createElement('p'); leer.className = 'leer'; leer.textContent = 'Kein passender Kurs'; t.appendChild(leer); }
      if (leer) leer.hidden = sichtbar > 0;
    });
    st.textContent = art || zeit ? n + ' Kurse in dieser Woche.' : '';
  }
  box.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    b.parentNode.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    if (b.hasAttribute('data-art')) art = b.getAttribute('data-art'); else zeit = b.getAttribute('data-zeit');
    zeige();
  });
})();
