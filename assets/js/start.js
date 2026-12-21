/* Erlebniswerk – Startseite: Ziel-Knöpfe „Was soll Ihre Website für Sie erledigen?“ (17.12.2026).
   Ohne JavaScript bleibt das erste Ziel mit seinen drei Demos sichtbar, die Knöpfe sind verborgen. */
(function () {
  'use strict';
  var box = document.querySelector('.ziele');
  if (!box) return;
  var namen = { architektur: 'Architekturbüro', baeckerei: 'Bäckerei', bar: 'Teebar', barbier: 'Barbershop', bauunternehmen: 'Bauunternehmen', boutiquehotel: 'Boutique-Hotel', cafe: 'Café', dachdecker: 'Dachdecker', elektro: 'Elektrobetrieb', fahrschule: 'Fahrschule', fensterbau: 'Fensterbau', ferienwohnung: 'Ferienwohnung', fitness: 'Fitnessstudio', fliesenleger: 'Fliesenleger', floristin: 'Blumenladen', fotograf: 'Fotografie', friseur: 'Friseur', fruehstueck: 'Frühstückscafé', garten: 'Garten- und Landschaftsbau', goldschmiede: 'Goldschmiede', hochzeit: 'Hochzeitsplanung', hofladen: 'Hofladen', immobilien: 'Immobilien', kanzlei: 'Kanzlei', 'kfz-werkstatt': 'Kfz-Werkstatt', kosmetik: 'Kosmetikstudio', maler: 'Malerbetrieb', maschinenhandel: 'Maschinenhandel', musikschule: 'Musikschule', oldtimer: 'Oldtimer-Manufaktur', physio: 'Physiotherapie', pizzeria: 'Pizzeria', restaurant: 'Restaurant', shk: 'Sanitär und Heizung', sportverein: 'Sportverein', sushi: 'Sushi', tierarzt: 'Tierarzt', tischlerei: 'Tischlerei', uhrenmanufaktur: 'Uhrenmanufaktur', zahnarzt: 'Zahnarzt' };
  var nutzen = document.querySelector('.ziel-nutzen');
  var liste = document.querySelector('.ziel-karten');
  var knoepfe = box.querySelectorAll('.ziel-k');
  function karte(id) {
    var li = document.createElement('li'), a = document.createElement('a'), img = document.createElement('img'), s = document.createElement('span');
    a.className = 'z-karte'; a.href = 'demoseiten/' + id + '/index.html';
    img.src = 'assets/img/demoseiten/' + id + '.webp'; img.width = 640; img.height = 400; img.alt = ''; img.loading = 'lazy';
    s.textContent = namen[id] || id;
    a.appendChild(img); a.appendChild(s); li.appendChild(a);
    return li;
  }
  Array.prototype.forEach.call(knoepfe, function (k) {
    k.addEventListener('click', function () {
      Array.prototype.forEach.call(knoepfe, function (x) { x.setAttribute('aria-pressed', x === k ? 'true' : 'false'); });
      nutzen.textContent = k.getAttribute('data-text');
      liste.textContent = '';
      k.getAttribute('data-ids').split(' ').forEach(function (id) { liste.appendChild(karte(id)); });
    });
  });
})();
