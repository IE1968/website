const frame = document.querySelector('#fenster');
const color = document.querySelector('#farbe');
const layout = document.querySelector('#teilung');

function updateWindow() {
  frame.style.setProperty('--frame', color.value);
  frame.replaceChildren(...Array.from({ length: Number(layout.value) }, () => document.createElement('span')));
  document.querySelector('output').textContent =
    color.selectedOptions[0].text + ' · ' + layout.selectedOptions[0].text;
}
color.onchange = updateWindow;
layout.onchange = updateWindow;
updateWindow();
