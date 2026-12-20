/* Erlebniswerk – merkt sich die Wahl Hell/Dunkel (sonst wie das Gerät) (nur im Browser, kein Cookie, keine Übertragung).
   Ohne JavaScript funktioniert der Umschalter trotzdem, nur ohne Merken. */
(function () {
  var box = document.getElementById('ansicht');
  if (!box) return;
  /* Standard ist Hell. Dunkel, wenn so gemerkt oder (ohne gemerkte Wahl) das Gerät dunkel eingestellt ist. */
  var wahl = null;
  try { wahl = localStorage.getItem('ew-ansicht'); } catch (e) {}
  if (wahl === 'dunkel' || (wahl === null && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)) box.checked = true;
  /* Gemerkt wird nur eine Wahl, die vom Gerät abweicht. Entspricht sie dem Gerät, wird nichts gespeichert,
     dann folgt die Seite wieder automatisch (z. B. abends dunkel). Leitfaden „dark-mode-toggle“, 18.12.2026 */
  var geraet = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  box.addEventListener('change', function () {
    try {
      if (geraet && box.checked === geraet.matches) localStorage.removeItem('ew-ansicht');
      else localStorage.setItem('ew-ansicht', box.checked ? 'dunkel' : 'hell');
    } catch (e) {}
  });
  if (geraet && geraet.addEventListener) geraet.addEventListener('change', function (e) {
    var gemerkt = null;
    try { gemerkt = localStorage.getItem('ew-ansicht'); } catch (x) {}
    if (gemerkt === null) box.checked = e.matches;
  });
})();

/* Menü-Knopf im Kopf (Handy, Tablet, kleiner Laptop). Ohne JavaScript bleibt die Navigation sichtbar. */
(function () {
  document.documentElement.classList.add('js-menue');
  /* Startseite: Geräte warten auf den Einstieg aus Bildpunkten (assets/js/intro.js) */
  document.documentElement.classList.add('ew-start');
  function setze(knopf, offen) {
    var kopf = knopf.closest('.site-head');
    kopf.classList.toggle('offen', offen);
    knopf.setAttribute('aria-expanded', offen ? 'true' : 'false');
    knopf.querySelector('.sr-only').textContent = offen ? 'Menü schließen' : 'Menü öffnen';
  }
  document.addEventListener('click', function (e) {
    var k = e.target.closest && e.target.closest('.menu-btn');
    if (k) setze(k, k.getAttribute('aria-expanded') !== 'true');
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var k = document.querySelector('.menu-btn[aria-expanded="true"]');
    if (k) { setze(k, false); k.focus(); }
  });
})();
