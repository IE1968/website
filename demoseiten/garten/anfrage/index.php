<?php
/**
 * Wunschwochen-Anfrage – öffentliche Seite (Eichhorn Gartenbau).
 * Hier stehen nur Kopf, Fuß und Stylesheets im Design der Website. Alles andere kommt aus pflege/kern/.
 */
declare(strict_types=1);

$cfg = require __DIR__ . '/../pflege/kern/einstellungen.php';

$rahmen = [
    'zurueck' => '../',
    'css' => ['../../demo.css', '../style.css', 'anfrage.css'],
    'kopf_extra' => '<meta name="theme-color" content="#f3f0e6">
<link rel="icon" href="../../../assets/img/favicon.svg" type="image/svg+xml">
<link rel="preload" href="../fonts/petrona-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="../fonts/hanken-grotesk-var.woff2" as="font" type="font/woff2" crossorigin>
',
    'kopf' => '<aside class="demo-bar" aria-label="Hinweis zur Demoseite">
  <a href="../../../demoseiten.html">Zurück zu Erlebniswerk</a>
  <span>Demoseite: fiktiver Betrieb, alle Angaben fiktiv</span>
</aside>
<header class="top">
  <a class="brand" href="../">Eichhorn <span>Gartenbau</span></a>
  <nav aria-label="Hauptnavigation">
    <ul>
      <li><a href="../#vorher">Vorher, nachher</a></li>
      <li><a href="../#preise">Richtpreise</a></li>
      <li><a href="../#jahr">Gartenjahr</a></li>
      <li><a href="../#kontakt">Kontakt</a></li>
      <li><a href="../#wochen">Freie Wochen</a></li>
    </ul>
  </nav>
</header>',
    'fuss' => '<footer class="foot">
  <p>Eichhorn Gartenbau · Münster</p>
  <p><a href="../../../impressum.html">Impressum</a> <a href="../../../datenschutz.html">Datenschutz</a></p>
</footer>',
];

require __DIR__ . '/../pflege/kern/anfrage-seite.php';
