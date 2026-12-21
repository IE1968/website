/* Inhaltspflege – kleine Hilfen. Ohne JavaScript funktioniert alles auch: leere Zeilen ausfüllen, „Zeile entfernen“ ankreuzen. */
(function () {
  'use strict';
  var fehler = document.getElementById('fehlerliste');
  if (fehler) fehler.focus();

  var zaehler = 1000;
  var ansage = document.createElement('p');
  ansage.className = 'vh';
  ansage.setAttribute('aria-live', 'polite');
  document.body.appendChild(ansage);
  function sage(t) { ansage.textContent = ''; setTimeout(function () { ansage.textContent = t; }, 50); }

  function nameDerZeile(z) {
    var i = z.querySelector('input[type="text"]');
    return i && i.value.trim() ? '„' + i.value.trim() + '“' : 'Leere Zeile';
  }
  function nummerieren(liste) {
    liste.querySelectorAll('.eintrag').forEach(function (z, i) {
      z.querySelector('.nr').textContent = 'Zeile ' + (i + 1);
      var n = nameDerZeile(z);
      z.querySelector('.hoch').setAttribute('aria-label', n + ' nach oben');
      z.querySelector('.runter').setAttribute('aria-label', n + ' nach unten');
    });
  }
  function knoepfe(z, liste) {
    var r = document.createElement('div');
    r.className = 'reihe';
    r.innerHTML = '<button type="button" class="hoch"><span aria-hidden="true">↑</span><span class="txt"> nach oben</span></button><button type="button" class="runter"><span aria-hidden="true">↓</span><span class="txt"> nach unten</span></button>';
    r.querySelector('.hoch').addEventListener('click', function () {
      var vor = z.previousElementSibling;
      if (vor) { liste.insertBefore(z, vor); nummerieren(liste); this.focus(); sage(nameDerZeile(z) + ' ist jetzt ' + z.querySelector('.nr').textContent); }
    });
    r.querySelector('.runter').addEventListener('click', function () {
      var nach = z.nextElementSibling;
      if (nach) { liste.insertBefore(nach, z); nummerieren(liste); this.focus(); sage(nameDerZeile(z) + ' ist jetzt ' + z.querySelector('.nr').textContent); }
    });
    z.querySelector('.felder').appendChild(r);
    z.querySelector('input[type="text"]').addEventListener('change', function () { nummerieren(liste); });
  }

  document.querySelectorAll('.zeilen').forEach(function (liste) {
    liste.querySelectorAll('.eintrag').forEach(function (z) { knoepfe(z, liste); });
    nummerieren(liste);
    var mehr = document.createElement('button');
    mehr.type = 'button';
    mehr.className = 'mehr';
    mehr.textContent = '+ Weitere Zeile';
    mehr.addEventListener('click', function () {
      var vorlage = liste.querySelector('.eintrag:last-child');
      var neu = vorlage.cloneNode(true);
      var nr = 'n' + (zaehler++);
      neu.querySelectorAll('.reihe').forEach(function (r) { r.remove(); });
      neu.querySelectorAll('.fehler').forEach(function (f) { f.remove(); });
      neu.querySelectorAll('input, label, textarea').forEach(function (el) {
        ['name', 'id', 'for'].forEach(function (a) {
          var v = el.getAttribute(a);
          if (v) el.setAttribute(a, v.replace(/\[e\]\[[^\]]+\]/, '[e][' + nr + ']').replace(/^(f-\d+-)[^-]+(-)/, '$1' + nr + '$2'));
        });
        el.removeAttribute('aria-invalid');
        el.removeAttribute('aria-describedby');
        if (el.type === 'checkbox') el.checked = false; else if (el.value !== undefined && el.tagName !== 'LABEL') el.value = '';
      });
      liste.appendChild(neu);
      knoepfe(neu, liste);
      nummerieren(liste);
      neu.querySelector('input[type="text"]').focus();
    });
    liste.parentNode.appendChild(mehr);
  });
})();
