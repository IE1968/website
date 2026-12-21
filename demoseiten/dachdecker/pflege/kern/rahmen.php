<?php
/**
 * Inhaltspflege – Seitenrahmen der Bearbeitung (Kopf, Navigation, Meldungen).
 * Wird von index.php (Inhalte) und anfragen.php (Termin- bzw. Tischanfragen) genutzt.
 */
declare(strict_types=1);

if (realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === __FILE__) { http_response_code(404); exit; }

/** Navigation für angemeldete Nutzer. $aktiv: 'start', 'anfragen' oder 'zeiten'. */
function navigation(array $cfg, string $aktiv): string
{
    $punkte = ['start' => ['./', 'Übersicht']];
    if (!empty($cfg['anfrage']['aktiv'])) {
        $punkte['anfragen'] = ['anfragen.php', $cfg['anfrage']['texte']['mehrzahl'] ?? 'Anfragen'];
        $punkte['zeiten'] = ['anfragen.php?ansicht=zeiten', ($cfg['anfrage']['art'] ?? '') === 'woche' ? 'Freie Wochen' : 'Freie Zeiten'];
    }
    if (count($punkte) < 2) {
        return '';
    }
    $h = '<nav class="nav" aria-label="Bereiche der Bearbeitung"><ul>';
    foreach ($punkte as $k => [$url, $text]) {
        $h .= '<li><a href="' . e($url) . '"' . ($k === $aktiv ? ' aria-current="page"' : '') . '>' . e($text) . '</a></li>';
    }
    return $h . '</ul></nav>';
}

function seite(array $cfg, string $titel, string $inhalt, bool $angemeldet = false, int $status = 200, string $aktiv = 'start'): never
{
    http_response_code($status);
    $meldung = '';
    if (!empty($_SESSION['meldung'])) {
        $meldung = '<p class="meldung" role="status">' . e($_SESSION['meldung']) . '</p>';
        unset($_SESSION['meldung']);
    }
    if (!empty($_SESSION['warnung'])) {
        $meldung .= '<p class="fehler" role="alert">' . e($_SESSION['warnung']) . '</p>';
        unset($_SESSION['warnung']);
    }
    $abmelden = $angemeldet
        ? '<form method="post" action="./" class="abmelden">' . csrf_feld() . '<input type="hidden" name="aktion" value="abmelden"><button type="submit" class="knopf leise">Abmelden</button></form>'
        : '';
    $nav = $angemeldet ? navigation($cfg, $aktiv) : '';
    echo '<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>' . e($titel) . ' – ' . e($cfg['name']) . '</title>
<link rel="stylesheet" href="pflege.css">
<script src="pflege.js" defer></script>
</head>
<body>
<a class="skip" href="#inhalt">Zum Inhalt springen</a>
<header class="kopf">
  <p class="wer"><span>Website verwalten</span> ' . e($cfg['name']) . '</p>
  ' . $abmelden . '
</header>
' . $nav . '
<main id="inhalt">
' . $meldung . '
' . $inhalt . '
</main>
</body>
</html>';
    exit;
}

function weiter(string $ziel): never
{
    header('Location: ' . $ziel, true, 303);
    exit;
}
