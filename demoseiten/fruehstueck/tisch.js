/* Demoseite Frühstückscafé – Karte filtern und Tisch anfragen. Belegte Zeiten sind Beispieldaten. Ohne JavaScript: ganze Karte und Telefon. */
(function () {
  /* Karte filtern */
  var filter = document.querySelector('.filter');
  if (filter) {
    filter.hidden = false;
    var st = filter.querySelector('.f-status'), teller = document.querySelectorAll('.teller li');
    filter.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var f = b.getAttribute('data-f'), n = 0;
      filter.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      teller.forEach(function (li) { var ok = !f || (' ' + li.getAttribute('data-f') + ' ').indexOf(' ' + f + ' ') > -1; li.hidden = !ok; if (ok) n++; });
      st.textContent = f ? n + ' Gerichte: ' + b.textContent : '';
    });
  }

  /* Reservierung */
  var form = document.querySelector('.r-form');
  if (!form) return;
  form.hidden = false;
  document.querySelector('.r-static').hidden = true;
  var pers = 2, out = form.querySelector('.pers'), minus = form.querySelector('.minus'), plus = form.querySelector('.plus'), gross = form.querySelector('.r-gross');
  var tageBox = form.querySelector('.r-tage'), zeitBox = form.querySelector('.r-zeiten'), text = form.querySelector('.r-text'), mail = form.querySelector('.r-mail');
  var wt = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'], wtLang = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  var zeiten = ['8:00', '8:30', '9:00', '9:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00'];
  var heute = new Date(), tage = [];
  for (var i = 0; i < 7; i++) {
    var d = new Date(heute.getFullYear(), heute.getMonth(), heute.getDate() + i);
    tage.push(d);
    var zu = d.getDay() === 2;
    var l = document.createElement('label'); if (zu) l.className = 'zu';
    l.innerHTML = '<input type="radio" name="tag"' + (zu ? ' disabled' : '') + ' value="' + i + '"><span></span><small></small>';
    l.querySelector('span').textContent = i === 0 ? 'Heute' : i === 1 ? 'Morgen' : wt[d.getDay()];
    l.querySelector('small').textContent = zu ? 'Ruhetag' : d.getDate() + '.' + (d.getMonth() + 1) + '.';
    tageBox.appendChild(l);
  }
  var erster = tageBox.querySelector('input:not([disabled])');
  if (+erster.value === 0 && heute.getHours() >= 12) erster = tageBox.querySelectorAll('input:not([disabled])')[1];
  erster.checked = true;
  /* Beispiel-Belegung: am Wochenende ist zwischen 9:30 und 11 Uhr viel los */
  function voll(d, z) {
    var we = d.getDay() === 0 || d.getDay() === 6, h = parseFloat(z.replace(':', '.'));
    return (we && h >= 9.3 && h <= 11) || (pers > 4 && (h === 10 || h === 10.3));
  }
  function zeitenBauen() {
    var idx = +form.querySelector('input[name="tag"]:checked').value, d = tage[idx];
    var alt = form.querySelector('input[name="zeit"]:checked'), altW = alt && alt.value;
    zeitBox.textContent = '';
    zeiten.forEach(function (z) {
      var h = parseFloat(z.replace(':', '.')), vorbei = idx === 0 && h <= heute.getHours() + heute.getMinutes() / 100 + 1;
      var v = voll(d, z) || vorbei;
      var l = document.createElement('label'); if (v) l.className = 'voll';
      l.innerHTML = '<input type="radio" name="zeit" value="' + z + '"' + (v ? ' disabled' : '') + '><span>' + z + '</span>' + (v ? '<small>' + (vorbei ? 'vorbei' : 'voll') + '</small>' : '');
      zeitBox.appendChild(l);
    });
    var wahl = (altW && zeitBox.querySelector('input[value="' + altW + '"]:not([disabled])')) || zeitBox.querySelector('input:not([disabled])');
    if (wahl) wahl.checked = true;
    text_();
  }
  function text_() {
    var t = form.querySelector('input[name="tag"]:checked'), z = form.querySelector('input[name="zeit"]:checked');
    out.textContent = pers;
    minus.disabled = pers <= 1; plus.disabled = pers >= 9;
    gross.hidden = pers < 9;
    var ok = t && z && pers < 9;
    if (!z) text.textContent = 'An diesem Tag ist leider alles belegt. Wählen Sie einen anderen Tag.';
    else if (pers >= 9) text.textContent = 'Für 9 und mehr Personen bitte anrufen.';
    else {
      var d = tage[+t.value];
      text.textContent = 'Tisch für ' + pers + (pers === 1 ? ' Person' : ' Personen') + ', ' + wtLang[d.getDay()] + ', ' + d.getDate() + '.' + (d.getMonth() + 1) + '., ' + z.value + ' Uhr';
    }
    mail.setAttribute('aria-disabled', ok ? 'false' : 'true');
    mail.href = ok ? 'mailto:tisch@morgenstund.example?subject=' + encodeURIComponent('Tischanfrage') + '&body=' + encodeURIComponent('Guten Morgen,\n\nich frage einen Tisch an: ' + text.textContent + '.\n\nName:\nTelefon:\n\nDanke!') : '#tisch';
  }
  minus.addEventListener('click', function () { pers--; zeitenBauen(); });
  plus.addEventListener('click', function () { pers++; zeitenBauen(); });
  tageBox.addEventListener('change', zeitenBauen);
  zeitBox.addEventListener('change', text_);
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  zeitenBauen();
})();
