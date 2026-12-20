/* Demoseite Bäckerei – Vorbestellung. Zählt mit, prüft den Torten-Vorlauf und bereitet eine E-Mail vor. Ohne JavaScript bleiben Telefon und Laden. */
(function () {
  var f = document.querySelector('.o-form');
  if (!f) return;
  f.hidden = false;
  document.querySelector('.o-static').hidden = true;
  var liste = f.querySelector('.t-list'), summe = f.querySelector('.t-total'), tag = f.querySelector('.t-tag'), laden = f.querySelector('.t-laden');
  var hinweis = f.querySelector('.t-hinweis'), mail = f.querySelector('.t-mail');
  var eur = function (n) { return n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'; };
  var tage = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  var heute = new Date();
  for (var i = 1; i <= 7; i++) {
    var d = new Date(heute.getFullYear(), heute.getMonth(), heute.getDate() + i);
    var o = document.createElement('option');
    o.value = i; o.textContent = (i === 1 ? 'morgen, ' : '') + tage[d.getDay()] + ', ' + d.getDate() + '.' + (d.getMonth() + 1) + '.';
    tag.appendChild(o);
  }
  var items = f.querySelectorAll('.item');
  items.forEach(function (it) {
    var name = it.getAttribute('data-name');
    var s = document.createElement('span'); s.className = 'stepper';
    s.innerHTML = '<button type="button" class="minus" aria-label="' + name + ': eins weniger" disabled>−</button><output aria-label="Anzahl ' + name + '">0</output><button type="button" class="plus" aria-label="' + name + ': eins mehr">+</button>';
    it.appendChild(s);
    it.n = 0;
    s.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      it.n = Math.max(0, Math.min(99, it.n + (b.classList.contains('plus') ? 1 : -1)));
      s.querySelector('output').textContent = it.n;
      s.querySelector('.minus').disabled = it.n === 0;
      rechne();
    });
  });
  function rechne() {
    var sum = 0, zeilen = [], torte = false;
    liste.textContent = '';
    items.forEach(function (it) {
      if (!it.n) return;
      var p = it.n * parseFloat(it.getAttribute('data-preis'));
      sum += p; if (it.classList.contains('torte')) torte = true;
      zeilen.push(it.n + ' × ' + it.getAttribute('data-name') + ' (' + eur(p) + ')');
      var li = document.createElement('li');
      li.innerHTML = '<span></span><span></span>';
      li.firstChild.textContent = it.n + ' × ' + it.getAttribute('data-name');
      li.lastChild.textContent = eur(p);
      liste.appendChild(li);
    });
    if (!zeilen.length) { var l = document.createElement('li'); l.className = 'leer'; l.textContent = 'Noch leer. Tippen Sie auf Plus.'; liste.appendChild(l); }
    summe.textContent = eur(sum);
    var zuFrueh = torte && +tag.value < 2;
    hinweis.textContent = zuFrueh ? 'Torten brauchen zwei Tage Vorlauf. Bitte wählen Sie einen späteren Abholtag.' : '';
    var ok = zeilen.length && !zuFrueh;
    mail.setAttribute('aria-disabled', ok ? 'false' : 'true');
    var body = 'Guten Tag,\n\nich möchte vorbestellen:\n\n' + zeilen.join('\n') + '\n\nSumme: ' + eur(sum) + '\nAbholen: ' + tag.options[tag.selectedIndex].text + ', Laden ' + laden.value + '\n\nName:\nTelefon:\n\nViele Grüße';
    mail.href = ok ? 'mailto:bestellung@baeckerei-kornfeld.example?subject=' + encodeURIComponent('Vorbestellung') + '&body=' + encodeURIComponent(body) : '#bestellen';
  }
  tag.addEventListener('change', rechne);
  laden.addEventListener('change', rechne);
  f.addEventListener('submit', function (e) { e.preventDefault(); });
  rechne();
})();
