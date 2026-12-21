const wall = document.querySelector('#wand');
const color = document.querySelector('#farbe');
const pattern = document.querySelector('#muster');

function updateTiles() {
  wall.className = pattern.value;
  wall.style.setProperty('--tile', color.value);
  const count = pattern.value === 'versatz' ? 36 : 32;
  wall.replaceChildren(...Array.from({ length: count }, () => document.createElement('span')));
  document.querySelector('output').textContent =
    color.selectedOptions[0].text + ' · ' + pattern.selectedOptions[0].text;
}
color.onchange = updateTiles;
pattern.onchange = updateTiles;
updateTiles();
