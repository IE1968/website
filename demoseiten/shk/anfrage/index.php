<?php
/**
 * Wunschwochen-Anfrage – öffentliche Seite (Lindner Haustechnik).
 * Hier stehen nur Kopf, Fuß und Stylesheets im Design der Website. Alles andere kommt aus pflege/kern/.
 */
declare(strict_types=1);

$cfg = require __DIR__ . '/../pflege/kern/einstellungen.php';

$rahmen = [
    'zurueck' => '../',
    'css' => ['../../demo.css', '../style.css', 'anfrage.css'],
    'kopf_extra' => '<meta name="theme-color" content="#0d2a52">
<link rel="icon" href="../../../assets/img/favicon.svg" type="image/svg+xml">
<link rel="preload" href="../fonts/manrope-var.woff2" as="font" type="font/woff2" crossorigin>
',
    'kopf' => '<aside class="demo-bar" aria-label="Hinweis zur Demoseite">
  <a href="../../../demoseiten.html">Zurück zu Erlebniswerk</a>
  <span>Demoseite: fiktiver Betrieb, alle Angaben fiktiv</span>
</aside>
<header class="top">
  <a class="brand" href="../"><span class="drop" aria-hidden="true"></span>Lindner <span>Haustechnik</span></a>
  <nav aria-label="Hauptnavigation">
    <ul>
      <li><a href="../#waerme">Wärme</a></li>
      <li><a href="../#bad">Bad</a></li>
      <li><a href="../#tarife">Notdienst</a></li>
      <li><a href="../#wochen">Freie Wochen</a></li>
    </ul>
  </nav>
  <a class="top-call" href="tel:+490000000000">0000&nbsp;000&nbsp;000</a>
</header>',
    'fuss' => '<footer class="foot">
  <p>Lindner Haustechnik · Erfurt</p>
  <p><a href="../../../impressum.html">Impressum</a> <a href="../../../datenschutz.html">Datenschutz</a></p>
</footer>',
];

require __DIR__ . '/../pflege/kern/anfrage-seite.php';
