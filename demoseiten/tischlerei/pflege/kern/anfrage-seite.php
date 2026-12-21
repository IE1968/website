<?php
/**
 * Termin- und Tischanfrage – öffentliche Seite (Erlebniswerk), Stufe 1
 * Wird von anfrage/index.php der Website eingebunden. Dort stehen Titel, Kopf und Fuß im Design der Seite.
 * Funktioniert ohne JavaScript und ohne Cookies.
 *
 * Erwartet vor dem Einbinden: $cfg (Einstellungen der Inhaltspflege), $rahmen (Kopf, Fuß, CSS).
 */
declare(strict_types=1);

if (realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === __FILE__) { http_response_code(404); exit; }

require_once __DIR__ . '/kern.php';
require_once __DIR__ . '/anfrage.php';

date_default_timezone_set('Europe/Berlin');
mb_internal_encoding('UTF-8');

header("Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self'; font-src 'self'; script-src 'self'; form-action 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'");
header('X-Frame-Options: DENY');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
header('Cache-Control: no-store, max-age=0');
header('Permissions-Policy: camera=(), microphone=(), geolocation=()');
header('Content-Type: text/html; charset=utf-8');
header_remove('X-Powered-By');

$a = anf_cfg($cfg);
$T = $a['texte'];

function anf_ausgabe(array $a, array $rahmen, string $titel, string $inhalt, int $status = 200): never
{
    http_response_code($status);
    $css = '';
    foreach ($rahmen['css'] ?? [] as $href) {
        $css .= '<link rel="stylesheet" href="' . e($href) . '">' . "\n";
    }
    echo '<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, follow">
<title>' . e($titel) . ' – ' . e($a['name']) . '</title>
' . ($rahmen['kopf_extra'] ?? '') . $css . '</head>
<body class="anfrage-seite">
<a class="skip" href="#inhalt">Zum Inhalt springen</a>
' . ($rahmen['kopf'] ?? '') . '
<main id="inhalt" class="anf">
' . $inhalt . '
</main>
' . ($rahmen['fuss'] ?? '') . '
</body>
</html>';
    exit;
}

function anf_kontakt_alternativ(array $a): string
{
    $teile = [];
    if ($a['telefon'] !== '') {
        $teile[] = '<a href="tel:' . e($a['telefon']) . '">' . e($a['telefon_anzeige'] ?: $a['telefon']) . '</a>';
    }
    if ($a['email_betrieb'] !== '') {
        $teile[] = '<a href="mailto:' . e($a['email_betrieb']) . '">' . e($a['email_betrieb']) . '</a>';
    }
    return $teile ? '<p class="anf-alt">Lieber direkt? Rufen Sie an unter ' . implode(' oder schreiben Sie an ', $teile) . '.</p>' : '';
}

/* ---------- Nicht eingerichtet ---------- */

if (empty($a['aktiv'])) {
    anf_ausgabe($a, $rahmen, $T['titel'], '<h1>' . e($T['titel']) . '</h1><p>Anfragen über die Website sind gerade nicht möglich.</p>' . anf_kontakt_alternativ($a), 503);
}
try {
    $db = anf_db($a);
} catch (Throwable $t) {
    anf_ausgabe($a, $rahmen, $T['titel'], '<h1>' . e($T['titel']) . '</h1><p>Die Anfrage ist gerade technisch nicht erreichbar.</p>' . anf_kontakt_alternativ($a), 503);
}

/* ---------- Eingaben lesen ---------- */

$istPost = ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST';
$q = $istPost ? $_POST : $_GET;
$personen = $a['tisch'] ? (int)($q['personen'] ?? 2) : 1;
if ($personen < 1 || $personen > (int)$a['personen_max']) {
    $personen = min(2, (int)$a['personen_max']);
}
$tage = $a['woche'] ? [] : anf_freie_tage($a, $db, $personen);
if ($a['woche']) {
    anf_wochen_seite_aktualisieren($a, $db);
}
$tagWahl = is_string($q['tag'] ?? null) && isset($tage[$q['tag']]) ? $q['tag'] : (string)array_key_first($tage ?: ['' => 0]);
if ($istPost && is_string($q['tag'] ?? null) && anf_datum($q['tag'])) {
    $tagWahl = $q['tag'];   // bei Fehlern den gewählten Tag behalten, auch wenn er inzwischen voll ist
}
$fehler = [];
$allgemein = '';
$werte = ['name' => '', 'telefon' => '', 'email' => '', 'anliegen' => '', 'nachricht' => '', 'zeit' => '', 'woche' => '', 'ort' => '', 'einwilligung' => false];

/* ---------- Absenden ---------- */

if ($istPost) {
    foreach (['name', 'telefon', 'email', 'anliegen', 'nachricht', 'zeit', 'woche', 'ort'] as $k) {
        $werte[$k] = is_string($_POST[$k] ?? null) ? mb_substr($_POST[$k], 0, 400) : '';
    }
    $werte['einwilligung'] = !empty($_POST['einwilligung']);
    $falle = is_string($_POST['webseite'] ?? null) && trim($_POST['webseite']) !== '';
    $grund = anf_token_pruefen($a, $db, $_POST['t'] ?? null);

    if ($grund === 'doppelt') {
        $allgemein = 'Diese Anfrage wurde bereits gesendet. Sie müssen nichts weiter tun.';
    } elseif ($grund === 'abgelaufen' || $grund === 'herkunft') {
        $allgemein = 'Das Formular war zu lange geöffnet. Bitte prüfen Sie Ihre Angaben und senden Sie noch einmal.';
    } elseif ($grund === 'zu-schnell') {
        $allgemein = 'Bitte prüfen Sie Ihre Angaben und senden Sie noch einmal.';
    } elseif (anf_zu_viele($a, $db)) {
        $allgemein = 'Gerade sind zu viele Anfragen eingegangen. Bitte rufen Sie uns an.';
    } else {
        [$d, $fehler] = anf_eingaben_pruefen($a, $db, $_POST);
        if (!$fehler) {
            if (!$falle) {
                $id = anf_speichern($db, $d);
                $db->prepare('INSERT INTO drossel (kennung, zeit) VALUES (?, ?)')->execute([anf_kennung($a), time()]);
                $r = anf_holen($db, $id);
                anf_mail_betrieb($a, $r, anf_verwaltung_url($a));
                if ($a['mail']['eingang_an_gast']) {
                    anf_mail_gast($a, $r, 'eingang');
                }
            }
            $h = '<div class="anf-danke" role="status" tabindex="-1" id="danke">'
                . '<h1>Danke, Ihre ' . e($T['einzahl']) . ' ist bei uns.</h1>'
                . '<p class="anf-zusammen"><strong>' . e(anf_wann_a($a, $d['start'], true)) . '</strong>' . ($a['tisch'] ? ' · ' . (int)$d['personen'] . ((int)$d['personen'] === 1 ? ' Person' : ' Personen') : '') . '</p>'
                . '<p><strong>Das ist noch keine Zusage.</strong> Wir prüfen Ihre Anfrage und schicken Ihnen unsere Antwort per E-Mail an ' . e($d['email']) . '. ' . e($a['antwortzeit'] ?? '') . '</p>'
                . ($a['demo'] ? '<p class="anf-demo">Demoseite: Es wird keine E-Mail verschickt. Die Anfrage erscheint nur in der Verwaltung der Demo.</p>' : '')
                . anf_kontakt_alternativ($a)
                . '<p><a class="anf-btn" href="' . e($rahmen['zurueck'] ?? '../') . '">Zurück zur Startseite</a></p></div>';
            anf_ausgabe($a, $rahmen, 'Anfrage gesendet', $h);
        }
    }
}

/* ---------- Formular ---------- */

$token = anf_token($a);
$tagObj = $tagWahl !== '' ? anf_datum($tagWahl) : null;
$zeiten = $tagObj ? anf_frei_am($a, $db, $tagObj, $personen) : [];

function anf_feld_fehler(array $fehler, string $id): array
{
    if (empty($fehler[$id])) {
        return ['', ''];
    }
    return [' aria-invalid="true" aria-describedby="' . e($id) . '-f"', '<span class="anf-fehler" id="' . e($id) . '-f">' . e($fehler[$id]) . '</span>'];
}

$h = '<header class="anf-kopf"><p class="anf-schritt">' . e($a['name']) . '</p><h1>' . e($T['titel']) . '</h1>'
    . '<p class="anf-lead">' . e($a['einleitung'] ?? ($a['woche'] ? 'Wählen Sie die Woche, in der wir anfangen sollen, und beschreiben Sie kurz Ihr Vorhaben. Wir melden uns per E-Mail mit einer Zusage oder einem anderen Vorschlag.' : 'Wählen Sie eine freie Zeit und schicken Sie uns Ihre Anfrage. Wir bestätigen sie per E-Mail. Erst dann ist der ' . $T['was'] . ' für Sie reserviert.')) . '</p></header>';

if ($a['demo']) {
    $h .= '<p class="anf-demo">Demoseite: fiktiver Betrieb. Bitte geben Sie keine echten Daten ein. Es wird keine E-Mail verschickt.</p>';
}
if ($allgemein !== '') {
    $h .= '<p class="anf-meldung" role="alert">' . e($allgemein) . '</p>';
}
if ($fehler) {
    $h .= '<div class="anf-fehlerliste" role="alert" tabindex="-1" id="fehlerliste"><h2>Bitte prüfen Sie ' . (count($fehler) === 1 ? 'diese Angabe' : 'diese ' . count($fehler) . ' Angaben') . '. Gesendet wurde noch nichts.</h2><ul>';
    foreach ($fehler as $id => $t) {
        $h .= '<li><a href="#' . e($id) . '">' . e($t) . '</a></li>';
    }
    $h .= '</ul></div>';
}

if ($a['woche']) {
    require __DIR__ . '/anfrage-seite-woche.php';
}

/* Schritt 1: Tag (und Personen) wählen – GET, damit es ohne JavaScript funktioniert */
$h .= '<form method="get" class="anf-wahl" action="./#zeiten"><h2 class="anf-h2"><span class="anf-nr" aria-hidden="true">1</span> ' . ($a['tisch'] ? 'Wie viele, an welchem Tag?' : 'An welchem Tag?') . '</h2><div class="anf-reihe">';
if ($a['tisch']) {
    $h .= '<p class="anf-feld"><label for="a-personen">Personen</label><select id="a-personen" name="personen">';
    for ($i = 1; $i <= (int)$a['personen_max']; $i++) {
        $h .= '<option value="' . $i . '"' . ($i === $personen ? ' selected' : '') . '>' . $i . ($i === 1 ? ' Person' : ' Personen') . '</option>';
    }
    $h .= '</select></p>';
}
if ($tage) {
    $h .= '<p class="anf-feld"><label for="a-tag">Tag</label><select id="a-tag" name="tag">';
    foreach ($tage as $ymd => $n) {
        $h .= '<option value="' . e($ymd) . '"' . ($ymd === $tagWahl ? ' selected' : '') . '>' . e(($ymd === anf_jetzt()->format('Y-m-d') ? 'heute, ' : ($ymd === anf_jetzt()->modify('+1 day')->format('Y-m-d') ? 'morgen, ' : '')) . anf_tag_text(anf_datum($ymd))) . ' (' . $n . ($n === 1 ? ' freie Zeit' : ' freie Zeiten') . ')</option>';
    }
    $h .= '</select></p>';
}
$h .= '<p class="anf-feld anf-los"><button class="anf-btn zweit" type="submit">Freie Zeiten zeigen</button></p></div>';
if ($a['tisch'] && !empty($a['gruppen_hinweis'])) {
    $h .= '<p class="anf-klein">' . e($a['gruppen_hinweis']) . '</p>';
}
$h .= '</form>';

if (!$tage) {
    $h .= '<p class="anf-meldung">' . ($a['tisch'] ? 'Für ' . $personen . ($personen === 1 ? ' Person' : ' Personen') . ' ist in den nächsten ' . (int)$a['tage_voraus'] . ' Tagen online kein Tisch frei.' : 'In den nächsten ' . (int)$a['tage_voraus'] . ' Tagen ist online kein Termin frei.') . ' Rufen Sie uns gern an, oft finden wir trotzdem etwas.</p>' . anf_kontakt_alternativ($a);
    anf_ausgabe($a, $rahmen, $T['titel'], $h);
}

/* Schritt 2 und 3: Uhrzeit und Angaben – POST */
$h .= '<form method="post" class="anf-form" action="./" novalidate>'
    . '<input type="hidden" name="t" value="' . e($token) . '"><input type="hidden" name="tag" value="' . e($tagWahl) . '">'
    . ($a['tisch'] ? '<input type="hidden" name="personen" value="' . $personen . '">' : '');

[$attr, $fe] = anf_feld_fehler($fehler, 'a-zeit');
$h .= '<fieldset class="anf-zeiten" id="zeiten"' . ($fe ? ' aria-describedby="a-zeit-f"' : '') . '><legend class="anf-h2"><span class="anf-nr" aria-hidden="true">2</span> Uhrzeit am ' . e($tagObj ? anf_tag_text($tagObj) : '') . '</legend>' . $fe;
if (!$zeiten) {
    $h .= '<p>An diesem Tag ist leider nichts mehr frei. Bitte wählen Sie oben einen anderen Tag.</p>';
} else {
    $h .= '<div class="anf-chips">';
    $erste = true;
    foreach ($zeiten as $hm => $rest) {
        $id = $erste ? 'a-zeit' : 'a-zeit-' . str_replace(':', '', $hm);
        $h .= '<span class="anf-chip"><input type="radio" name="zeit" id="' . $id . '" value="' . e($hm) . '"' . ($werte['zeit'] === $hm ? ' checked' : '') . ' required><label for="' . $id . '">' . e($hm) . ' Uhr</label></span>';
        $erste = false;
    }
    $h .= '</div>';
}
$h .= '</fieldset>';

$h .= '<fieldset class="anf-angaben"><legend class="anf-h2"><span class="anf-nr" aria-hidden="true">3</span> Ihre Angaben</legend><div class="anf-felder">';
[$attr, $fe] = anf_feld_fehler($fehler, 'a-name');
$h .= '<p class="anf-feld"><label for="a-name">Name</label><input id="a-name" name="name" type="text" autocomplete="name" maxlength="80" required value="' . e($werte['name']) . '"' . $attr . '>' . $fe . '</p>';
[$attr, $fe] = anf_feld_fehler($fehler, 'a-telefon');
$h .= '<p class="anf-feld"><label for="a-telefon">Telefon' . ($a['telefon_pflicht'] ? '' : ' <span class="anf-opt">(freiwillig)</span>') . '</label><input id="a-telefon" name="telefon" type="tel" autocomplete="tel" inputmode="tel" maxlength="30"' . ($a['telefon_pflicht'] ? ' required' : '') . ' value="' . e($werte['telefon']) . '"' . $attr . '>' . $fe . '</p>';
[$attr, $fe] = anf_feld_fehler($fehler, 'a-email');
$h .= '<p class="anf-feld"><label for="a-email">E-Mail <span class="anf-opt">(dorthin kommt die Antwort)</span></label><input id="a-email" name="email" type="email" autocomplete="email" maxlength="120" required value="' . e($werte['email']) . '"' . $attr . '>' . $fe . '</p>';
if ($a['anliegen']) {
    [$attr, $fe] = anf_feld_fehler($fehler, 'a-anliegen');
    $h .= '<p class="anf-feld"><label for="a-anliegen">Worum geht es?</label><select id="a-anliegen" name="anliegen" required' . $attr . '><option value="">Bitte wählen</option>';
    foreach ($a['anliegen'] as $an) {
        $h .= '<option' . ($werte['anliegen'] === $an ? ' selected' : '') . '>' . e($an) . '</option>';
    }
    $h .= '</select>' . $fe . (!empty($a['anliegen_hinweis']) ? '<span class="anf-klein" id="a-anliegen-h">' . e($a['anliegen_hinweis']) . '</span>' : '') . '</p>';
}
if ($a['nachricht']) {
    [$attr, $fe] = anf_feld_fehler($fehler, 'a-nachricht');
    $h .= '<p class="anf-feld anf-breit"><label for="a-nachricht">' . e($a['nachricht_label'] ?? 'Nachricht') . ' <span class="anf-opt">(' . e($a['nachricht_hinweis'] ?? 'freiwillig, z. B. Kinderstuhl, Platz draußen') . ')</span></label><textarea id="a-nachricht" name="nachricht" rows="3" maxlength="300"' . $attr . '>' . e($werte['nachricht']) . '</textarea>' . $fe . '</p>';
}
$h .= '</div>';
$h .= '<div class="anf-falle" aria-hidden="true"><label for="a-webseite">Bitte dieses Feld leer lassen</label><input id="a-webseite" name="webseite" type="text" tabindex="-1" autocomplete="off"></div>';
if ($a['einwilligung'] !== '') {
    [$attr, $fe] = anf_feld_fehler($fehler, 'a-einwilligung');
    $h .= '<p class="anf-haken"><input type="checkbox" id="a-einwilligung" name="einwilligung" value="1"' . ($werte['einwilligung'] ? ' checked' : '') . $attr . '><label for="a-einwilligung">' . e($a['einwilligung']) . '</label>' . $fe . '</p>';
}
$h .= '<p class="anf-klein anf-ds">Wir nutzen Ihre Angaben nur für diese ' . e($T['einzahl']) . ' und löschen sie spätestens ' . (int)$a['loeschen_tage'] . ' Tage nach ' . e($T['nach']) . '. Es werden keine Cookies gesetzt.'
    . ($a['datenschutz_url'] !== '' ? ' <a href="' . e($a['datenschutz_url']) . '">Datenschutzerklärung</a>' : '') . '</p>';
$h .= '</fieldset>';
$h .= '<div class="anf-senden"><button class="anf-btn" type="submit">' . e($T['einzahl']) . ' senden</button><p class="anf-klein">Sie bekommen eine Bestätigung per E-Mail. Erst dann ist der ' . e($T['was']) . ' reserviert.</p></div></form>';
$h .= anf_kontakt_alternativ($a);

anf_ausgabe($a, $rahmen, $T['titel'], $h, $fehler || $allgemein ? 422 : 200);
