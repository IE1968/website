<?php
/**
 * Wunschwochen-Anfrage – öffentliche Seite (Elektro Albers).
 * Hier stehen nur Kopf, Fuß und Stylesheets im Design der Website. Alles andere kommt aus pflege/kern/.
 */
declare(strict_types=1);

$cfg = require __DIR__ . '/../pflege/kern/einstellungen.php';

$rahmen = [
    'zurueck' => '../',
    'css' => ['../../demo.css', '../style.css', 'anfrage.css'],
    'kopf_extra' => '<meta name="theme-color" content="#17191c">
<link rel="icon" href="../../../assets/img/favicon.svg" type="image/svg+xml">
<link rel="preload" href="../fonts/space-grotesk-var.woff2" as="font" type="font/woff2" crossorigin>
',
    'kopf' => '<aside class="demo-bar" aria-label="Hinweis zur Demoseite">
  <a href="../../../demoseiten.html">Zurück zu Erlebniswerk</a>
  <span>Demoseite: fiktiver Betrieb, alle Angaben fiktiv</span>
</aside>
<header class="top">
  <a class="brand" href="../"><span class="bolt" aria-hidden="true"></span>Elektro Albers</a>
  <nav aria-label="Hauptnavigation">
    <ul>
      <li><a href="../#leistungen">Leistungen</a></li>
      <li><a href="../#festpreise">Festpreise</a></li>
      <li><a href="../#kontakt">Kontakt</a></li>
      <li><a href="../#wochen">Freie Wochen</a></li>
    </ul>
  </nav>
  <a class="top-call" href="tel:+490000000000">Notdienst 0000&nbsp;000&nbsp;000</a>
</header>',
    'fuss' => '<footer class="foot">
  <p>Elektro Albers GmbH · Osnabrück</p>
  <p><a href="../../../impressum.html">Impressum</a> <a href="../../../datenschutz.html">Datenschutz</a></p>
</footer>',
];

require __DIR__ . '/../pflege/kern/anfrage-seite.php';
