const rooms = [
  { rate: 210, description: 'Bergsuite · 38 m² · Balkon · bis 2 Gäste' },
  { rate: 95, description: 'Einzelzimmer · 16 m² · Fensternische · 1 Gast' },
  { rate: 155, description: 'Gartenzimmer · 26 m² · Terrasse · bis 2 Gäste' }
];
const room = document.querySelector('#zimmer');
const guests = document.querySelector('#gaeste');
const nights = document.querySelector('#naechte');
const breakfast = document.querySelector('input');
const image = document.querySelector('#zimmerbild');

function updateStay() {
  const choice = rooms[room.value];
  const single = room.value === '1';
  guests.options[1].disabled = single;
  if (single) guests.value = '1';
  image.src = room.value + '.webp';
  image.alt = choice.description;
  document.querySelector('#details').textContent = choice.description;
  const meals = breakfast.checked ? 18 * Number(guests.value) : 0;
  const total = (choice.rate + meals) * Number(nights.value);
  document.querySelector('output').textContent = 'Gesamtpreis ' + total.toLocaleString('de-DE') + ' €';
}
document.querySelector('.tool').addEventListener('change', updateStay);
updateStay();
