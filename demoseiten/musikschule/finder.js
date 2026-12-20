/* Demoseite Musikschule – Instrumentenfinder: Antworten werden gewichtet, die drei besten Instrumente erscheinen mit Begründung und Link zur Probestunde. Ohne JavaScript: Liste der Fächer und Telefon. */
(function () {
  var form = document.querySelector('.f-form');
  if (!form) return;
  form.hidden = false;
  document.querySelector('.f-static').hidden = true;
  var liste = form.querySelector('.vorschlaege');
  /* Punkte je Antwort. a = Alter (klein, kind, jugend, erw), m = Vorlieben, leise = geht in der Wohnung, z = Mindestzeit pro Tag */
  var I = [
    { n: 'Musikalische Früherziehung', a: { klein: 9 }, m: { rhythmus: 2, singen: 2, melodie: 1 }, leise: 1, z: 10, t: 'Lieder, Trommeln, Glockenspiel: der spielerische Einstieg, bevor ein Instrument gewählt wird.' },
    { n: 'Klavier', a: { klein: 2, kind: 3, jugend: 2, erw: 3 }, m: { melodie: 3, klassik: 3, singen: 1 }, leise: 1, z: 20, t: 'Melodie und Begleitung zugleich. Mit E-Piano und Kopfhörer auch in der Wohnung kein Problem.' },
    { n: 'Gitarre', a: { kind: 2, jugend: 3, erw: 3 }, m: { singen: 3, band: 2, melodie: 1 }, leise: 1, z: 10, t: 'Nach wenigen Wochen begleiten Sie die ersten Lieder. Passt in jede Wohnung.' },
    { n: 'Ukulele', a: { klein: 1, kind: 3, erw: 1 }, m: { singen: 3, melodie: 1 }, leise: 1, z: 10, t: 'Klein, leicht und schnell gelernt. Ein guter Start für Kinder mit kleinen Händen.' },
    { n: 'Schlagzeug', a: { kind: 2, jugend: 3, erw: 1 }, m: { rhythmus: 4, band: 3 }, leise: 0, z: 20, t: 'Für alle, die den Takt angeben wollen. Zuhause am besten ein E-Schlagzeug.' },
    { n: 'Cajón', a: { kind: 2, jugend: 1, erw: 2 }, m: { rhythmus: 3, band: 1, singen: 1 }, leise: 0, z: 10, t: 'Die Trommelkiste zum Draufsitzen: Rhythmus ohne großes Schlagzeug.' },
    { n: 'E-Bass', a: { jugend: 3, erw: 2 }, m: { band: 4, rhythmus: 2 }, leise: 1, z: 20, t: 'Das Fundament jeder Band. Über Kopfhörer geübt hört es niemand.' },
    { n: 'Geige', a: { klein: 2, kind: 3, jugend: 1, erw: 1 }, m: { klassik: 4, melodie: 3 }, leise: 0, z: 30, t: 'Braucht Geduld und tägliches Üben, dafür klingt nichts so warm. Ab 5 Jahren mit kleiner Geige.' },
    { n: 'Querflöte', a: { kind: 2, jugend: 2, erw: 2 }, m: { melodie: 3, klassik: 2, band: 1 }, leise: 0, z: 20, t: 'Melodien im Orchester, im Jazz und im Pop. Ab etwa 8 Jahren.' },
    { n: 'Gesang', a: { klein: 1, kind: 1, jugend: 3, erw: 3 }, m: { singen: 4, band: 2, melodie: 1 }, leise: 0, z: 10, t: 'Das Instrument haben Sie schon dabei. Wir arbeiten an Atem, Stimme und Lieblingsliedern.' }
  ];
  function zeige() {
    var alter = form.querySelector('input[name=alter]:checked').value;
    var wohnen = form.querySelector('input[name=wohnen]:checked').value;
    var zeit = +form.querySelector('input[name=zeit]:checked').value;
    var mag = [].map.call(form.querySelectorAll('input[name=mag]:checked'), function (x) { return x.value; });
    var wertung = I.map(function (i) {
      var p = (i.a[alter] || 0) * 2;
      if (alter === 'klein' && !i.a.klein) p -= 12;
      if (alter !== 'klein' && i.n === 'Musikalische Früherziehung') p -= 20;
      mag.forEach(function (m) { p += i.m[m] || 0; });
      if (wohnen === 'wohnung' && !i.leise) p -= 3;
      if (zeit < i.z) p -= (i.z - zeit) / 10 * 2;
      return { i: i, p: p };
    }).sort(function (x, y) { return y.p - x.p; }).slice(0, 3);
    liste.textContent = '';
    wertung.forEach(function (w) {
      var li = document.createElement('li'), h = document.createElement('h4'), p = document.createElement('p'), a = document.createElement('a');
      h.textContent = w.i.n; p.textContent = w.i.t;
      a.className = 'btn'; a.textContent = 'Probestunde ' + w.i.n;
      var text = 'Hallo Tonleiter,\n\nwir möchten eine kostenlose Probestunde vereinbaren.\nInstrument: ' + w.i.n + '\nFür: ' + form.querySelector('input[name=alter]:checked').nextElementSibling.textContent + '\n\nName:\nTelefon:\nPassende Tage:\n';
      a.href = 'mailto:hallo@tonleiter.example?subject=' + encodeURIComponent('Probestunde ' + w.i.n) + '&body=' + encodeURIComponent(text);
      li.append(h, p, a); liste.appendChild(li);
    });
  }
  form.addEventListener('change', zeige);
  zeige();
})();
