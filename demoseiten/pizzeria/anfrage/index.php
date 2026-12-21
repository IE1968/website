<?php
/**
 * Tischanfrage – öffentliche Seite der Pizzeria.
 * Hier stehen nur Kopf, Fuß und Stylesheets im Design der Website. Alles andere kommt aus pflege/kern/.
 */
declare(strict_types=1);

$cfg = require __DIR__ . '/../pflege/kern/einstellungen.php';

$rahmen = [
    'zurueck' => '../',
    'css' => ['../../demo.css', '../style.css', 'anfrage.css'],
    'kopf_extra' => '<meta name="theme-color" content="#fff7ea">
<link rel="icon" href="../../../assets/img/favicon.svg" type="image/svg+xml">
',
    'kopf' => '<aside class="demo-bar" aria-label="Hinweis zur Demoseite">
  <a href="../../../demoseiten.html">Zurück zu Erlebniswerk</a>
  <span>Demoseite: fiktiver Betrieb, alle Angaben fiktiv</span>
</aside>
<header class="top">
  <a class="brand" href="../">Da <i>Lucia</i></a>
  <nav aria-label="Hauptnavigation">
    <ul>
      <li><a href="../#karte">Karte</a></li>
      <li><a href="../#abholen">Abholen</a></li>
      <li><a href="../#zeiten">Zeiten</a></li>
      <li><a href="./" aria-current="page">Tisch</a></li>
    </ul>
  </nav>
</header>',
    'fuss' => '<footer class="foot">
  <p>Pizzeria Da Lucia · Mainz-Neustadt</p>
  <p><a href="../../../impressum.html">Impressum</a> <a href="../../../datenschutz.html">Datenschutz</a></p>
</footer>',
];

require __DIR__ . '/../pflege/kern/anfrage-seite.php';
