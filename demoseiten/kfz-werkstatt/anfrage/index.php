<?php
/**
 * Terminanfrage – öffentliche Seite (Kfz-Meisterbetrieb Demir).
 * Hier stehen nur Kopf, Fuß und Stylesheets im Design der Website. Alles andere kommt aus pflege/kern/.
 */
declare(strict_types=1);

$cfg = require __DIR__ . '/../pflege/kern/einstellungen.php';

$rahmen = [
    'zurueck' => '../',
    'css' => ['../../demo.css', '../style.css', 'anfrage.css'],
    'kopf_extra' => '<meta name="theme-color" content="#141414">
<link rel="icon" href="../../../assets/img/favicon.svg" type="image/svg+xml">
<link rel="preload" href="../fonts/archivo-var.woff2" as="font" type="font/woff2" crossorigin>
',
    'kopf' => '<aside class="demo-bar" aria-label="Hinweis zur Demoseite">
  <a href="../../../demoseiten.html">Zurück zu Erlebniswerk</a>
  <span>Demoseite: fiktiver Betrieb, alle Angaben fiktiv</span>
</aside>
<header class="top">
  <a class="brand" href="../"><span class="b1">Demir</span><span class="b2">Kfz-Meisterbetrieb</span></a>
  <nav aria-label="Hauptnavigation">
    <ul>
      <li><a href="../#preise">Festpreise</a></li>
      <li><a href="../#ablauf">Ablauf</a></li>
      <li><a href="../#anfahrt">Anfahrt</a></li>
      <li><a href="../#termin">Termin</a></li>
    </ul>
  </nav>
  <a class="top-call" href="tel:+490000000000">0000&nbsp;000&nbsp;000</a>
</header>',
    'fuss' => '<footer class="foot">
  <p>Kfz-Meisterbetrieb Demir · Bochum</p>
  <p><a href="../../../impressum.html">Impressum</a> <a href="../../../datenschutz.html">Datenschutz</a></p>
</footer>',
];

require __DIR__ . '/../pflege/kern/anfrage-seite.php';
