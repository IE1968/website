/* Erlebniswerk – Anfrageformular (Start und Kontakt) und Fehlerseite, 18.12.2026.
   1. Übernimmt die Auswahl aus dem Preisrechner (kontakt.html?paket=…&auswahl=…).
   2. Zeigt Fehler als Text unter dem Feld (nicht nur über Farbe), Fokus auf das erste fehlerhafte Feld.
   3. Sperrt den Knopf nach gültigem Absenden („Wird gesendet …“), damit nichts doppelt ankommt.
   4. Fehlerseite: „Zurück zu Ihren Eingaben“ führt per Verlauf zurück, dort sind die Eingaben noch da.
   Ohne JavaScript arbeitet das Formular wie bisher mit den Prüfungen des Browsers und des Servers. */
(function () {
  'use strict';

  /* ---------- 4. Fehlerseite ---------- */
  var zurueck = document.querySelector('[data-zurueck]');
  if (zurueck) {
    var vonHier = false;
    try { vonHier = document.referrer && new URL(document.referrer).origin === location.origin; } catch (e) {}
    if (vonHier && history.length > 1) {
      zurueck.textContent = 'Zurück zu Ihren Eingaben';
      zurueck.addEventListener('click', function (e) { e.preventDefault(); history.back(); });
    }
  }

  var formulare = document.querySelectorAll('form.form[action="senden.php"]');
  if (!formulare.length) return;

  var TEXTE = {
    name: { leer: 'Bitte geben Sie Ihren Namen an.' },
    email: { leer: 'Bitte geben Sie Ihre E-Mail-Adresse an.', falsch: 'Bitte prüfen Sie die E-Mail-Adresse, zum Beispiel name@betrieb.de.' },
    anliegen: { leer: 'Bitte wählen Sie aus, worum es geht.' },
    nachricht: { leer: 'Bitte beschreiben Sie kurz Ihr Anliegen.' }
  };

  /* ---------- 1. Auswahl aus dem Preisrechner ---------- */
  var q = new URLSearchParams(location.search);
  var paket = { starter: 'Webdesign Starter', komfort: 'Webdesign Komfort', profi: 'Webdesign Profi' }[q.get('paket')];
  var auswahl = (q.get('auswahl') || '').slice(0, 1500);

  formulare.forEach(function (form) {
    var sel = form.querySelector('select[name="anliegen"]');
    var nachricht = form.querySelector('textarea[name="nachricht"]');
    if (paket && sel) {
      Array.prototype.forEach.call(sel.options, function (o) { if (o.text === paket) sel.value = o.value || o.text; });
    }
    if (auswahl && nachricht && !nachricht.value) {
      nachricht.value = 'Meine Auswahl aus dem Preisrechner:\n' + auswahl + '\n\nZu meinem Betrieb:\n';
    }

    /* ---------- 2. Fehler als Text ---------- */
    form.setAttribute('novalidate', '');
    var felder = form.querySelectorAll('input[required], select[required], textarea[required]');

    function meldung(feld) {
      var t = TEXTE[feld.name] || { leer: 'Bitte füllen Sie dieses Feld aus.' };
      if (feld.validity.valueMissing) return t.leer;
      if (feld.validity.typeMismatch || feld.validity.patternMismatch) return t.falsch || t.leer;
      if (!feld.checkValidity()) return t.falsch || t.leer;
      return '';
    }
    function zeigen(feld, text) {
      var id = feld.id + '-fehler';
      var p = document.getElementById(id);
      var desc = (feld.getAttribute('aria-describedby') || '').split(' ').filter(function (x) { return x && x !== id; });
      if (text) {
        if (!p) {
          p = document.createElement('p'); p.id = id; p.className = 'fehlertext';
          feld.insertAdjacentElement('afterend', p);
        }
        p.textContent = text;
        desc.unshift(id);
        feld.setAttribute('aria-invalid', 'true');
      } else {
        if (p) p.remove();
        feld.removeAttribute('aria-invalid');
      }
      if (desc.length) feld.setAttribute('aria-describedby', desc.join(' ')); else feld.removeAttribute('aria-describedby');
    }

    felder.forEach(function (feld) {
      // Nach einem Fehler: Meldung verschwindet, sobald die Eingabe passt
      var pruefen = function () { if (feld.getAttribute('aria-invalid') === 'true') zeigen(feld, meldung(feld)); };
      feld.addEventListener('input', pruefen);
      feld.addEventListener('change', pruefen);
      // Bewusst keine Meldung beim Verlassen des Feldes: Der eingefügte Text würde den Absende-Knopf verschieben,
      // und ein Klick darauf ginge ins Leere. Geprüft wird beim Absenden.
    });

    /* ---------- 3. Doppeltes Absenden verhindern ---------- */
    var knopf = form.querySelector('button[type="submit"]');
    var knopfText = knopf ? knopf.textContent : '';

    form.addEventListener('submit', function (e) {
      var erstes = null;
      felder.forEach(function (feld) {
        var text = meldung(feld);
        zeigen(feld, text);
        if (text && !erstes) erstes = feld;
      });
      if (erstes) { e.preventDefault(); erstes.focus(); return; }
      if (knopf) {
        if (knopf.disabled) { e.preventDefault(); return; }
        knopf.disabled = true;
        knopf.textContent = 'Wird gesendet …';
      }
    });

    // Zurück-Taste (Seite aus dem Zwischenspeicher): Knopf wieder freigeben
    window.addEventListener('pageshow', function () {
      if (knopf) { knopf.disabled = false; knopf.textContent = knopfText; }
    });
  });
})();
