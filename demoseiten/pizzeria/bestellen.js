/* Demoseite Pizzeria – Abholbestellung. Karte bekommt „Hinzufügen“, rechts entsteht die Liste mit Summe und Abholzeit. Ohne JavaScript: Karte und Telefon. */
(function () {
  var box = document.querySelector('.bestellung');
  if (!box) return;
  box.hidden = false;
  document.querySelector('.a-static').hidden = true;
  var liste = box.querySelector('.b-list'), total = box.querySelector('.b-total'), zeit = box.querySelector('.b-zeit'), mail = box.querySelector('.b-mail'), tipp = box.querySelector('.hinweis');
  var korb = {}, eur = function (n) { return n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'; };
  var gerichte = {};
  document.querySelectorAll('.menu li').forEach(function (li) {
    var id = li.getAttribute('data-id'), name = li.querySelector('.nm').firstChild.textContent.trim();
    gerichte[id] = { name: name, preis: parseFloat(li.getAttribute('data-preis')), li: li };
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'add'; b.textContent = 'Hinzufügen';
    b.setAttribute('aria-label', name + ' hinzufügen');
    b.addEventListener('click', function () { korb[id] = (korb[id] || 0) + 1; zeige(); });
    li.appendChild(b); gerichte[id].btn = b;
  });
  /* Der nächste Öffnungstag mit freien Abholzeiten, mindestens 20 Minuten Vorlauf. */
  var jetzt = new Date(), start = new Date(jetzt.getTime() + 20 * 60000);
  for (var tag = 0; tag < 7 && !zeit.options.length; tag++) {
    var datum = new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate() + tag);
    var wochentag = datum.getDay();
    if (wochentag === 1) continue;
    var zeitraeume = wochentag === 0 || wochentag === 6 ? [[1020, 1350]] : [[690, 840], [1050, 1320]];
    var label = tag === 0 ? 'heute' : tag === 1 ? 'morgen' : datum.toLocaleDateString('de-DE', { weekday: 'long' });
    zeitraeume.forEach(function (zeitraum) {
      for (var minute = zeitraum[0]; minute < zeitraum[1]; minute += 15) {
        var termin = new Date(datum);
        termin.setHours(0, minute, 0, 0);
        if (termin < start) continue;
        var o = document.createElement('option');
        o.textContent = label + ' ' + termin.getHours() + ':' + String(termin.getMinutes()).padStart(2, '0') + ' Uhr';
        zeit.appendChild(o);
      }
    });
  }
  function zeige(fid, fcls) {
    liste.textContent = '';
    var sum = 0, zeilen = [];
    Object.keys(gerichte).forEach(function (id) {
      var g = gerichte[id], n = korb[id] || 0;
      g.btn.classList.toggle('drin', n > 0);
      g.btn.textContent = n ? n + ' im Korb' : 'Hinzufügen';
      if (!n) return;
      sum += n * g.preis; zeilen.push(n + ' × ' + g.name);
      var li = document.createElement('li');
      li.setAttribute('data-id', id);
      li.innerHTML = '<span class="q"><button type="button" class="m">−</button><span class="n"></span><button type="button" class="pl">+</button></span><span class="g"></span><span class="p"></span>';
      li.querySelector('.n').textContent = n;
      li.querySelector('.g').textContent = g.name;
      li.querySelector('.p').textContent = eur(n * g.preis);
      li.querySelector('.m').setAttribute('aria-label', g.name + ': eins weniger');
      li.querySelector('.pl').setAttribute('aria-label', g.name + ': eins mehr');
      li.querySelector('.m').addEventListener('click', function () { korb[id]--; zeige(id, '.m'); });
      li.querySelector('.pl').addEventListener('click', function () { korb[id]++; zeige(id, '.pl'); });
      liste.appendChild(li);
    });
    if (fid) { var z = liste.querySelector('li[data-id="' + fid + '"] ' + fcls); (z || gerichte[fid].btn).focus(); }
    tipp.hidden = zeilen.length > 0;
    total.textContent = eur(sum);
    if (!zeilen.length || !zeit.value) {
      mail.removeAttribute('href');
      mail.setAttribute('aria-disabled', 'true');
      return;
    }
    var body = 'Buongiorno,\n\nich möchte zum Abholen bestellen:\n\n' + zeilen.join('\n') + '\n\nSumme: ' + eur(sum) + '\nAbholen: ' + zeit.value + '\n\nName:\nTelefon:\n\nGrazie!';
    mail.href = 'mailto:ordine@da-lucia.example?subject=' + encodeURIComponent('Abholung ' + zeit.value) + '&body=' + encodeURIComponent(body);
    mail.removeAttribute('aria-disabled');
  }
  zeit.addEventListener('change', function () { zeige(); });
  zeige();
})();
