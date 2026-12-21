<?php
/**
 * Inhaltspflege – Vorlagen
 * Jede Vorlage macht aus den geprüften Daten eines Bereichs das HTML, das zwischen den
 * Markierungen PFLEGE:… ANFANG und PFLEGE:… ENDE in die Seite kommt.
 * Hier und nur hier steht das Markup. Der Kunde ändert Texte, nie das Design.
 * Jeder Text läuft durch e() (Escaping). Neue Vorlage: Funktion vorlage_NAME(array $d): string anlegen.
 */
declare(strict_types=1);

if (realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === __FILE__) { http_response_code(404); exit; }

/** Kurzes, eindeutiges Kennwort für data-id (z. B. „Crudo e Rucola“ → „crudo-e-rucola“). */
function kennung(string $text, array &$vergeben): string
{
    $t = mb_strtolower($text, 'UTF-8');
    $t = strtr($t, ['ä' => 'ae', 'ö' => 'oe', 'ü' => 'ue', 'ß' => 'ss', 'à' => 'a', 'á' => 'a', 'è' => 'e', 'é' => 'e', 'ì' => 'i', 'í' => 'i', 'ò' => 'o', 'ó' => 'o', 'ù' => 'u', 'ú' => 'u']);
    $t = trim((string)preg_replace('/[^a-z0-9]+/', '-', $t), '-');
    $t = $t === '' ? 'eintrag' : substr($t, 0, 40);
    $basis = $t;
    for ($i = 2; isset($vergeben[$t]); $i++) {
        $t = $basis . '-' . $i;
    }
    $vergeben[$t] = true;
    return $t;
}

/** Speisekarte der Pizzeria: Abschnitte mit Gerichten (Name, vegan, Zutaten, Preis). */
function vorlage_speisekarte(array $d): string
{
    $h = '';
    if (($d['kopf']['hinweis'] ?? '') !== '') {
        $h .= '    <p class="intro">' . e($d['kopf']['hinweis']) . "</p>\n";
    }
    $ids = [];
    foreach ($d['gruppen'] as $g) {
        $h .= '    <h3 class="sec">' . e($g['titel']) . "</h3>\n";
        $h .= "    <ul class=\"menu\">\n";
        foreach ($g['eintraege'] as $e) {
            $h .= '      <li data-id="' . e(kennung($e['name'], $ids)) . '" data-preis="' . e($e['preis']) . '">'
                . '<span class="nm">' . e($e['name']) . (!empty($e['vegan']) ? ' <abbr title="vegan">vg</abbr>' : '') . '</span>'
                . ($e['zutaten'] !== '' ? '<span class="z">' . e($e['zutaten']) . '</span>' : '')
                . '<span class="pr">' . e(preis_anzeigen($e['preis'])) . '</span>'
                . "</li>\n";
        }
        $h .= "    </ul>\n";
    }
    return $h;
}

/** Öffnungszeiten: Liste aus Tagen und Zeiten. */
function vorlage_zeiten(array $d): string
{
    $h = "    <dl>\n";
    foreach ($d['gruppen'][0]['eintraege'] ?? [] as $e) {
        $h .= '      <div><dt>' . e($e['tage']) . '</dt><dd>' . e($e['zeit']) . "</dd></div>\n";
    }
    return $h . "    </dl>\n";
}

/** Aktuelles (Beispiel für weitere Seiten): Meldungen mit Datum, Überschrift und Text. */
function vorlage_aktuelles(array $d): string
{
    $h = "    <ul class=\"aktuelles\">\n";
    foreach ($d['gruppen'][0]['eintraege'] ?? [] as $e) {
        $h .= "      <li>\n        <h3>" . e($e['titel']) . "</h3>\n";
        if ($e['datum'] !== '') {
            $h .= '        <p class="datum">' . e($e['datum']) . "</p>\n";
        }
        $h .= '        <p>' . e($e['text']) . "</p>\n      </li>\n";
    }
    return $h . "    </ul>\n";
}
