const slider = document.querySelector('input');
function compare() {
  const split = slider.value + '%';
  document.querySelector('.frames').style.setProperty('--split', split);
  document.querySelector('#restauriert').style.clipPath = 'inset(0 ' + (100 - slider.value) + '% 0 0)';
  document.querySelector('output').textContent = slider.value + ' %';
}
slider.oninput = compare;
compare();
