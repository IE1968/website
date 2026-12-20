/* Demoseite Garten – Vorher-Nachher-Regler. Ohne JavaScript stehen beide Bilder untereinander. */
(function () {
  var vn = document.querySelector('.vn');
  if (!vn) return;
  var label = vn.querySelector('.vn-label'), r = vn.querySelector('.vn-range');
  vn.classList.add('aktiv');
  label.hidden = false;
  document.querySelector('.vn-tip').hidden = false;
  function setze() {
    var v = +r.value;
    vn.style.setProperty('--x', v + '%');
    r.setAttribute('aria-valuetext', v + ' Prozent vorher, ' + (100 - v) + ' Prozent nachher');
  }
  r.addEventListener('input', setze);
  setze();
})();
