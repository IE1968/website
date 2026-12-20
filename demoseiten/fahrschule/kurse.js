/* Demoseite Fahrschule – Kursplan nach Klasse und Kursart filtern. Ohne JavaScript sind alle Kurse sichtbar, die Anmeldung ist ein normaler E-Mail-Link. */
(function () {
  var box = document.querySelector('.filter');
  if (!box) return;
  box.hidden = false;
  var status = box.querySelector('.f-status'), k = '', a = '';
  var kurse = document.querySelectorAll('.kursliste li');
  function zeige() {
    var n = 0;
    kurse.forEach(function (li) {
      var passt = (!k || (' ' + li.getAttribute('data-k') + ' ').indexOf(' ' + k + ' ') > -1) && (!a || li.getAttribute('data-a') === a);
      li.hidden = !passt; if (passt) n++;
    });
    status.textContent = n === 1 ? 'Ein Kurs passt.' : n ? n + ' Kurse passen.' : 'Gerade kein passender Kurs. Rufen Sie uns an, wir setzen Sie auf die Liste.';
  }
  box.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var gruppe = b.parentNode;
    gruppe.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    if (b.hasAttribute('data-k')) k = b.getAttribute('data-k'); else a = b.getAttribute('data-a');
    zeige();
  });
})();
