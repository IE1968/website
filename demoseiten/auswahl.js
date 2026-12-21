document.querySelectorAll('[data-auswahl]').forEach(group => {
  const buttons = group.querySelectorAll('button');
  const panels = group.querySelectorAll('[data-inhalt]');
  buttons.forEach((button, index) => {
    button.addEventListener('click', () => {
      buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      panels.forEach((panel, position) => {
        panel.hidden = position !== index;
      });
    });
  });
});
