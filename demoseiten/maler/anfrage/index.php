<?php
/**
 * Wunschwochen-Anfrage – öffentliche Seite (Malerwerkstatt Hecht).
 * Hier stehen nur Kopf, Fuß und Stylesheets im Design der Website. Alles andere kommt aus pflege/kern/.
 */
declare(strict_types=1);

$cfg = require __DIR__ . '/../pflege/kern/einstellungen.php';

$rahmen = [
    'zurueck' => '../',
    'css' => ['../../demo.css', '../style.css', 'anfrage.css'],
    'kopf_extra' => '<meta name="theme-color" content="#faf8f3">
<link rel="icon" href="../../../assets/img/favicon.svg" type="image/svg+xml">
<link rel="preload" href="../fonts/instrument-serif.woff2" as="font" type="font/woff2" crossorigin>
',
    'kopf' => '<aside class="demo-bar" aria-label="Hinweis zur Demoseite">
  <a href="../../../demoseiten.html">Zurück zu Erlebniswerk</a>
  <span>Demoseite: fiktiver Betrieb, alle Angaben fiktiv</span>
</aside>
<header class="top">
  <a class="brand" href="../">Hecht <em>Malerwerkstatt</em></a>
  <nav aria-label="Hauptnavigation">
    <ul>
      <li><a href="../#farbkarte">Preise</a></li>
      <li><a href="../#arbeiten">Arbeiten</a></li>
      <li><a href="../#kontakt">Kontakt</a></li>
      <li><a href="../#wochen">Freie Wochen</a></li>
    </ul>
  </nav>
</header>',
    'fuss' => '<footer class="foot">
  <p>Malerwerkstatt Hecht · Regensburg</p>
  <p><a href="../../../impressum.html">Impressum</a> <a href="../../../datenschutz.html">Datenschutz</a></p>
</footer>',
];

require __DIR__ . '/../pflege/kern/anfrage-seite.php';
