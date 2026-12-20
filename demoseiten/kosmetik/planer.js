/* Demoseite Kosmetik – Behandlungsplaner. Zeitleiste mit Ende des Termins und Preis. Ohne JavaScript bleibt die Preisliste. */
(function () {
  var f = document.querySelector('.p-form');
  if (!f) return;
  var box = f.querySelector('.zeitleiste');
  box.hidden = false;
  document.querySelector('.p-static').hidden = true;
  var leiste = box.querySelector('.leiste'), erg = box.querySelector('.ergebnis'), start = f.elements.start, mail = box.querySelector('.z-mail');
  function uhr(min) { return Math.floor(min / 60) + ':' + String(min % 60).padStart(2, '0'); }
  function rechne() {
    var t0 = start.value.split(':'), t = +t0[0] * 60 + +t0[1], beginn = t, eur = 0, namen = [];
    leiste.textContent = '';
    f.querySelectorAll('fieldset input:checked').forEach(function (i) {
      var v = i.value.split('|'), dauer = +v[1];
      var li = document.createElement('li');
      li.style.setProperty('--min', dauer);
      li.innerHTML = '<span></span><b></b>';
      li.firstChild.textContent = v[0];
      li.lastChild.textContent = uhr(t) + ' Uhr';
      leiste.appendChild(li);
      t += dauer; eur += +v[2]; namen.push(v[0]);
    });
    if (!namen.length) {
      leiste.innerHTML = '<li class="leer">Noch nichts gewählt</li>';
      erg.textContent = 'Wählen Sie oben eine oder mehrere Behandlungen.';
    } else {
      var d = t - beginn;
      erg.textContent = 'Von ' + uhr(beginn) + ' bis ' + uhr(t) + ' Uhr, ' + (d >= 60 ? Math.floor(d / 60) + ' Std. ' : '') + (d % 60 ? d % 60 + ' Min.' : '') + ', zusammen ' + eur + ' €';
    }
    mail.setAttribute('aria-disabled', namen.length ? 'false' : 'true');
    mail.href = namen.length ? 'mailto:termin@studio-perlmutt.example?subject=' + encodeURIComponent('Terminanfrage') + '&body=' + encodeURIComponent('Guten Tag,\n\nich hätte gern einen Termin:\n\n' + namen.join('\n') + '\n\n' + erg.textContent + '\nWunschtag:\n\nName:\nTelefon:\n\nViele Grüße') : '#planer';
  }
  f.addEventListener('change', rechne);
  f.addEventListener('submit', function (e) { e.preventDefault(); });
  rechne();
})();
