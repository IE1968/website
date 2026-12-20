/* Arbeitsplatz-Szene: Foto füllt die Bühne (wie object-fit: cover), alle bewegten Teile liegen in Bildpixeln
   darüber. Kippen (T) ist beim frontalen Bild vom 14.12. abgeschaltet.
   Ohne JS bleibt nur das Foto stehen. Die Animation startet einmal, wenn die Szene zur Hälfte sichtbar ist. */
/* Ladezeit (17.12.2026): Die Code-Schrift (Roboto Mono) wird erst geladen, wenn KI-Szene, Ablauf-Ziffern
   oder Porträt in die Nähe kommen. Bis dahin steht dort die Systemschrift; ohne JavaScript lädt sie normal. */
(function () {
  if (!('IntersectionObserver' in window)) return;
  var R = document.documentElement;
  R.classList.add('mono-warten');
  function los() {
    var z = document.querySelectorAll('.scene, .steps, .portrait');
    if (!z.length) { R.classList.remove('mono-warten'); return; }
    var io = new IntersectionObserver(function (e, o) {
      for (var i = 0; i < e.length; i++) if (e[i].isIntersecting) { R.classList.remove('mono-warten'); o.disconnect(); return; }
    }, { rootMargin: '700px 0px' });
    Array.prototype.forEach.call(z, function (el) { io.observe(el); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', los); else los();
})();

(function () {
  var s = document.querySelector('.scene');
  if (!s) return;
  var stage = s.querySelector('.scene-stage'), base = s.querySelector('img.base');
  var W = 2720, H = 1530, FY = 0.45, T = 0; /* T = tan(Kippwinkel); neues Bild (14.12.) ist frontal, daher 0 */
  function fit() {
    var w = stage.clientWidth, h = stage.clientHeight;
    /* Kippen per Scherung: y' = k*y - T*k*x. Das Bild muss die Bühne trotzdem ganz bedecken:
       Bildhöhe k*H muss Bühnenhöhe plus Höhenversatz über die Breite (T*w) abdecken. */
    var k = Math.max(w / W, (h + T * w) / H) * 1.01;
    var ox = (w - W * k) / 2, rest = k * H - h - T * w;
    var oy = -T * ox - FY * rest;
    stage.style.setProperty('--m', 'matrix(' + k + ',' + (-T * k) + ',0,' + k + ',' + ox + ',' + oy + ')');
  }
  if (!('ResizeObserver' in window)) return;
  fit();
  new ResizeObserver(fit).observe(stage);
  s.classList.add('px');
  if (!('IntersectionObserver' in window)) return;
  s.classList.add('wait');
  new IntersectionObserver(function (e, o) {
    if (e[0].isIntersecting) { s.classList.remove('wait'); s.classList.add('play'); o.disconnect(); }
  }, { threshold: 0.45 }).observe(s);
})();
