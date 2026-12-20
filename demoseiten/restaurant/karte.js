/* Demoseite Restaurant – Speisekarte filtern. Ohne JavaScript steht die ganze Karte da. */
(function () {
  var box = document.querySelector('.mfilter');
  if (!box) return;
  box.hidden = false;
  var knoepfe = box.querySelectorAll('button'), status = box.querySelector('.mf-status');
  function zeige(m, name) {
    var n = 0;
    document.querySelectorAll('.dishes > li').forEach(function (li) {
      var ok = !m || (' ' + li.getAttribute('data-m') + ' ').indexOf(' ' + m + ' ') > -1;
      li.hidden = !ok; if (ok) n++;
    });
    document.querySelectorAll('.dishes').forEach(function (ul) {
      var leer = !ul.querySelector('li:not([hidden])');
      ul.hidden = leer; var h = ul.previousElementSibling; if (h && h.classList.contains('course')) h.hidden = leer;
    });
    knoepfe.forEach(function (k) { k.setAttribute('aria-pressed', k.getAttribute('data-m') === m ? 'true' : 'false'); });
    status.textContent = m ? n + ' Gerichte: ' + name : '';
  }
  knoepfe.forEach(function (k) { k.addEventListener('click', function () { zeige(k.getAttribute('data-m'), k.textContent); }); });
})();
