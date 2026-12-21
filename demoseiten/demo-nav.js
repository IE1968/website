/* Einheitliche mobile Kopfzeile für alle 40 Demoseiten (<= 48em):
   links Logo/Wortmarke, rechts Hamburger-Menü. Desktop (> 48em) bleibt unverändert.
   Ohne JavaScript bleiben die jeweiligen Standard-Header vollständig bedienbar. */
(function () {
  'use strict';

  var brandSel = [
    '.brand', '.masthead-brand', '.split-brand', '.wordmark',
    '.pill-brand', '.island-brand', '.chapter-brand', '.atelier-brand',
    'header a[href="index.html"]'
  ].join(', ');

  var navWrapSel = [
    'header', '.bottom-dock', '.chapter-bar'
  ].join(', ');

  var brandEl = document.querySelector(brandSel);
  var wraps = Array.prototype.slice.call(document.querySelectorAll(navWrapSel)).filter(function (el) {
    return !el.closest('footer') && !el.closest('.demo-bar');
  });
  if (!brandEl || !wraps.length) return;

  /* Markennamen kompakt auslesen (ohne kleine Unterzeilen wie Ort/Zusatz) */
  var brandClone = brandEl.cloneNode(true);
  Array.prototype.forEach.call(brandClone.querySelectorAll('.pill-sub, small, .sr-only, .vh'), function (n) {
    n.remove();
  });
  var brandText = '';
  var pillName = brandClone.querySelector('.pill-name');
  if (pillName) {
    brandText = pillName.textContent.replace(/\s+/g, ' ').trim();
  } else {
    /* Bei split-brand / bar-brand (z. B. "Rittersporn<span>Regensburg</span>") nur ersten Knoten + em/b nutzen */
    var raw = brandClone.textContent.replace(/\s+/g, ' ').trim();
    var subSpan = brandEl.querySelector(':scope > span:not([aria-hidden])');
    if (subSpan && (brandEl.classList.contains('split-brand') || brandEl.classList.contains('brand'))) {
      var withoutSub = brandClone.cloneNode(true);
      var s = withoutSub.querySelector(':scope > span:not([aria-hidden])');
      if (s && s.textContent.trim().length > 2) {
        /* Nur ausblenden, wenn es ein Untertitel (block/eigenständig) ist, nicht Teil des Namens wie "Hansen & Voss" */
        var cs = window.getComputedStyle ? window.getComputedStyle(brandEl.querySelector(':scope > span:not([aria-hidden])')) : null;
        if (cs && (cs.display === 'block' || cs.fontSize && parseFloat(cs.fontSize) < 14)) {
          s.remove();
          raw = withoutSub.textContent.replace(/\s+/g, ' ').trim();
        }
      }
    }
    brandText = raw;
  }
  if (!brandText) brandText = document.title.split('–')[0].trim();

  /* Alle Navigationslinks aus den erkannten Header-/Nav-Bereichen einsammeln (dedupliziert) */
  var seen = {};
  var links = [];
  wraps.forEach(function (w) {
    w.classList.add('demo-desktop-nav');
    var anchors = w.querySelectorAll('nav a[href], .masthead-action a[href], .island-cta[href], .chapter-cta[href], .dock-cta[href], .top-call[href], a.call[href]');
    if (!anchors.length && (w.matches('.bottom-dock') || w.matches('.chapter-bar'))) {
      anchors = w.querySelectorAll('a[href]');
    }
    Array.prototype.forEach.call(anchors, function (a) {
      if (a === brandEl || a.matches(brandSel)) return;
      var href = a.getAttribute('href');
      var labelEl = a.querySelector('.pill-label') || a;
      var label = labelEl.textContent.replace(/\s+/g, ' ').trim();
      if (!href || !label) return;
      var key = href + '|' + label.toLowerCase();
      if (seen[key]) return;
      seen[key] = true;
      links.push({ href: href, label: label });
    });
  });
  if (!links.length) return;

  /* Helle vs. dunkle Demo erkennen für maximalen Kontrast (ohne Inline-Styles, CSP-konform) */
  var isDark = false;
  try {
    var bg = window.getComputedStyle(document.body).backgroundColor;
    var m = bg && bg.match(/\d+/g);
    if (m && m.length >= 3) {
      var lum = (0.299 * +m[0] + 0.587 * +m[1] + 0.114 * +m[2]) / 255;
      isDark = lum < 0.45;
    }
  } catch (e) {}

  /* Mobile Leiste aufbauen: links Logo, rechts Hamburger */
  var bar = document.createElement('div');
  bar.className = 'demo-mob-bar' + (isDark ? ' demo-mob--dark' : '');

  var topRow = document.createElement('div');
  topRow.className = 'demo-mob-top';

  var logo = document.createElement('a');
  logo.className = 'demo-mob-brand';
  logo.href = 'index.html';
  logo.textContent = brandText;

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'demo-mob-btn';
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-controls', 'demo-mob-nav');
  btn.innerHTML = '<span class="vh">Menü öffnen</span><span class="demo-mob-bars" aria-hidden="true"></span>';

  topRow.appendChild(logo);
  topRow.appendChild(btn);

  var nav = document.createElement('nav');
  nav.id = 'demo-mob-nav';
  nav.className = 'demo-mob-nav';
  nav.setAttribute('aria-label', 'Hauptnavigation');
  nav.hidden = true;

  var ul = document.createElement('ul');
  links.forEach(function (item) {
    var li = document.createElement('li');
    var a = document.createElement('a');
    a.href = item.href;
    a.textContent = item.label;
    li.appendChild(a);
    ul.appendChild(li);
  });
  nav.appendChild(ul);

  bar.appendChild(topRow);
  bar.appendChild(nav);

  var demoBar = document.querySelector('.demo-bar');
  if (demoBar && demoBar.parentNode) {
    demoBar.parentNode.insertBefore(bar, demoBar.nextSibling);
  } else {
    document.body.insertBefore(bar, document.body.firstChild);
  }

  function setOpen(open) {
    bar.classList.toggle('is-open', open);
    nav.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    var sr = btn.querySelector('.vh');
    if (sr) sr.textContent = open ? 'Menü schließen' : 'Menü öffnen';
  }

  btn.addEventListener('click', function () {
    setOpen(btn.getAttribute('aria-expanded') !== 'true');
  });

  nav.addEventListener('click', function (e) {
    if (e.target && e.target.closest && e.target.closest('a')) setOpen(false);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      btn.focus();
    }
  });

  document.documentElement.classList.add('demo-nav-js');
})();
