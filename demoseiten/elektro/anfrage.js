/* Demoseite Elektro – Kurzanfrage in drei Klicks, Ergebnis als vorbereitete E-Mail. Ohne JavaScript bleiben Telefon und Adresse. */
(function () {
  var f = document.querySelector('.quick');
  if (!f) return;
  f.hidden = false;
  var schritte = f.querySelectorAll('.q-step'), info = f.querySelector('.q-step-info'), done = f.querySelector('.q-done');
  function zeige(n) {
    schritte.forEach(function (st) { st.hidden = +st.getAttribute('data-step') !== n; });
    done.hidden = n !== 4;
    info.textContent = n < 4 ? 'Schritt ' + n + ' von 3' : 'Fertig';
    var ziel = n < 4 ? schritte[n - 1].querySelector('input') : f.querySelector('.q-mail');
    if (ziel && n > 1) ziel.focus();
  }
  f.addEventListener('change', function (e) {
    var st = e.target.closest('.q-step'); if (!st) return;
    var n = +st.getAttribute('data-step');
    if (n < 3) { zeige(n + 1); return; }
    var was = f.querySelector('[name=was]:checked').value, wo = f.querySelector('[name=wo]:checked').value, wann = f.querySelector('[name=wann]:checked').value;
    f.querySelector('.q-sum').textContent = was + ' · ' + wo + ' · ' + wann;
    var text = 'Guten Tag,\n\nich interessiere mich für: ' + was + '\nOrt: ' + wo + '\nZeitpunkt: ' + wann + '\n\nBitte rufen Sie mich zurück unter: \n\nViele Grüße';
    f.querySelector('.q-mail').href = 'mailto:info@example.org?subject=' + encodeURIComponent('Anfrage: ' + was) + '&body=' + encodeURIComponent(text);
    zeige(4);
  });
  f.querySelector('.q-back').addEventListener('click', function () {
    f.reset();
    zeige(1);
    schritte[0].querySelector('input').focus();
  });
  f.addEventListener('submit', function (e) { e.preventDefault(); });
})();
