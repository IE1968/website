<?php
/**
 * Inhaltspflege – Bearbeitungsseite (Erlebniswerk)
 * Der Kunde ändert hier festgelegte Bereiche seiner Website. Die öffentliche Seite bleibt
 * reines HTML: Beim Speichern wird nur der markierte Abschnitt neu geschrieben.
 * Voraussetzung: PHP 8.0 oder neuer. Anpassungen nur in kern/einstellungen.php.
 */
declare(strict_types=1);

require __DIR__ . '/kern/kern.php';
require __DIR__ . '/kern/vorlagen.php';
require __DIR__ . '/kern/rahmen.php';
$cfg = require __DIR__ . '/kern/einstellungen.php';

date_default_timezone_set('Europe/Berlin');
mb_internal_encoding('UTF-8');
sicherheitskopf();
header('Content-Type: text/html; charset=utf-8');

/* ---------- Prüfungen vor allem anderen ---------- */

if (!empty($cfg['nur_https']) && !ist_https() && !ist_lokal()) {
    http_response_code(403);
    echo '<!doctype html><html lang="de"><meta charset="utf-8"><title>Nur mit HTTPS</title><p>Die Bearbeitung ist nur über eine verschlüsselte Verbindung (https://) erreichbar.</p></html>';
    exit;
}
if (!is_dir($cfg['daten']) || !is_writable($cfg['daten'])) {
    http_response_code(500);
    echo '<!doctype html><html lang="de"><meta charset="utf-8"><title>Einrichtung</title><p>Der Ordner für die Inhalte fehlt oder ist nicht beschreibbar. Siehe Anleitung, Schritt 3.</p></html>';
    exit;
}

sitzung_starten();
$istPost = ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST';
$aktion = $istPost && is_string($_POST['aktion'] ?? null) ? $_POST['aktion'] : '';

if ($istPost && !csrf_ok()) {
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
    seite($cfg, 'Formular abgelaufen', '<h1>Das Formular ist abgelaufen</h1><p>Aus Sicherheitsgründen wurde nichts gespeichert. <a href="./">Bitte die Seite neu öffnen</a> und es noch einmal versuchen.</p>', false, 400);
}

/* ---------- Einrichtung: Passwort-Hash erzeugen ---------- */

if (($cfg['passwort_hash'] ?? '') === '') {
    $ausgabe = '';
    $fehler = '';
    if ($aktion === 'hash') {
        $p1 = (string)($_POST['p1'] ?? '');
        $p2 = (string)($_POST['p2'] ?? '');
        if (mb_strlen($p1) < 12) {
            $fehler = 'Das Passwort muss mindestens 12 Zeichen lang sein.';
        } elseif (!hash_equals($p1, $p2)) {
            $fehler = 'Die beiden Eingaben stimmen nicht überein.';
        } else {
            $ausgabe = '<h2>Ihr Passwort-Hash</h2><p>Kopieren Sie diese Zeile in <code>kern/einstellungen.php</code> bei <code>\'passwort_hash\'</code> zwischen die Hochkommas und laden Sie die Datei hoch. Gespeichert wird hier nichts.</p><p><label for="hash">Hash</label><input id="hash" class="hash" type="text" readonly value="' . e(password_hash($p1, PASSWORD_DEFAULT)) . '"></p>';
        }
    }
    seite($cfg, 'Einrichtung', '<h1>Einrichtung: Passwort festlegen</h1>
<p>Noch ist kein Passwort eingetragen, deshalb ist die Bearbeitung gesperrt. Wählen Sie ein Passwort mit mindestens 12 Zeichen. Daraus entsteht ein Hash, nur dieser kommt in die Einstellungen.</p>
' . ($fehler ? '<p class="fehler" role="alert">' . e($fehler) . '</p>' : '') . '
<form method="post" class="karte schmal">' . csrf_feld() . '<input type="hidden" name="aktion" value="hash">
<p><label for="p1">Neues Passwort</label><input id="p1" name="p1" type="password" autocomplete="new-password" minlength="12" required></p>
<p><label for="p2">Passwort wiederholen</label><input id="p2" name="p2" type="password" autocomplete="new-password" minlength="12" required></p>
<p><button class="knopf" type="submit">Hash erzeugen</button></p>
</form>' . $ausgabe);
}

/* ---------- Anmeldung ---------- */

if (!angemeldet($cfg)) {
    $fehler = '';
    if ($aktion === 'anmelden') {
        $rest = gesperrt($cfg);
        if ($rest > 0) {
            $fehler = 'Zu viele Fehlversuche. Die Anmeldung ist für ' . max(1, (int)ceil($rest / 60)) . ' Minuten gesperrt.';
        } elseif (password_verify((string)($_POST['passwort'] ?? ''), (string)$cfg['passwort_hash'])) {
            sperre_aufheben_fuer_ip($cfg);
            anmelden_erfolgreich();
            weiter('./');
        } else {
            fehlversuch($cfg);
            $rest = gesperrt($cfg);
            $fehler = $rest > 0
                ? 'Zu viele Fehlversuche. Die Anmeldung ist für ' . max(1, (int)ceil($rest / 60)) . ' Minuten gesperrt.'
                : 'Das Passwort stimmt nicht.';
        }
    } elseif ($istPost) {
        weiter('./');
    }
    seite($cfg, 'Anmelden', '<h1>Anmelden</h1>
<p>' . e($cfg['anmelde_text'] ?? 'Hier ändern Sie Inhalte Ihrer Website.') . '</p>
' . ($fehler ? '<p class="fehler" role="alert" id="anmelde-fehler">' . e($fehler) . '</p>' : '') . '
<form method="post" class="karte schmal">' . csrf_feld() . '<input type="hidden" name="aktion" value="anmelden">
<p><label for="passwort">Passwort</label><input id="passwort" name="passwort" type="password" autocomplete="current-password" required' . ($fehler ? ' aria-invalid="true" aria-describedby="anmelde-fehler"' : '') . '></p>
<p><button class="knopf" type="submit">Anmelden</button></p>
</form>
<p class="klein">Diese Seite setzt nur ein technisch notwendiges Sitzungs-Cookie, solange Sie angemeldet sind.</p>', false, $fehler ? 401 : 200);
}

/* ---------- Angemeldet: Aktionen ---------- */

$bereiche = $cfg['bereiche'];
$key = (string)($_POST['bereich'] ?? $_GET['bereich'] ?? '');
if ($key !== '' && !array_key_exists($key, $bereiche)) {
    seite($cfg, 'Nicht gefunden', '<h1>Diesen Bereich gibt es nicht</h1><p><a href="./">Zur Übersicht</a></p>', true, 404);
}

if ($aktion === 'abmelden') {
    abmelden();
    $_SESSION['meldung'] = 'Sie sind abgemeldet.';
    weiter('./');
}

$formDaten = null;
$fehler = [];
$allgemein = '';

if ($aktion === 'speichern' && $key !== '') {
    $def = $bereiche[$key];
    $formDaten = formular_zu_daten($def, $_POST);
    [$sauber, $fehler] = daten_pruefen($def, $formDaten);
    if (!$fehler) {
        try {
            bereich_speichern($cfg, $key, $sauber, is_string($_POST['stand'] ?? null) ? $_POST['stand'] : '');
            $_SESSION['meldung'] = 'Gespeichert. Ihre Website zeigt die Änderung ab sofort.';
            weiter('./?bereich=' . rawurlencode($key));
        } catch (Throwable $t) {
            $allgemein = $t instanceof RuntimeException ? $t->getMessage() : 'Beim Speichern ist ein Fehler aufgetreten. Es wurde nichts geändert.';
        }
    }
}

if ($aktion === 'wiederherstellen' && $key !== '') {
    $datei = (string)($_POST['datei'] ?? '');
    $liste = sicherungen_liste($cfg, $key);
    if (!array_key_exists($datei, $liste)) {
        $allgemein = 'Diese Sicherung gibt es nicht mehr.';
    } else {
        $alt = json_decode((string)file_get_contents($cfg['daten'] . '/sicherungen/' . $datei), true);
        [$sauber, $f] = daten_pruefen($bereiche[$key], is_array($alt) ? $alt : []);
        if ($f || !is_array($alt)) {
            $allgemein = 'Diese Sicherung ist beschädigt und kann nicht verwendet werden.';
        } else {
            try {
                bereich_speichern($cfg, $key, $sauber, null);
                $_SESSION['meldung'] = 'Die Fassung vom ' . date('d.m.Y, H:i', $liste[$datei]) . ' Uhr ist wiederhergestellt. Der Stand davor ist ebenfalls gesichert.';
                weiter('./?bereich=' . rawurlencode($key));
            } catch (Throwable $t) {
                $allgemein = $t instanceof RuntimeException ? $t->getMessage() : 'Wiederherstellen fehlgeschlagen. Es wurde nichts geändert.';
            }
        }
    }
}

/* ---------- Übersicht ---------- */

if ($key === '') {
    $h = '<h1>Was möchten Sie ändern?</h1><ul class="bereiche">';
    foreach ($bereiche as $k => $def) {
        $datei = bereich_datei($cfg, $k);
        $stand = is_file($datei) ? 'zuletzt geändert am ' . date('d.m.Y, H:i', (int)filemtime($datei)) . ' Uhr' : 'noch nicht bearbeitet';
        $h .= '<li><a class="bereich" href="./?bereich=' . e(rawurlencode($k)) . '"><span class="b-titel">' . e($def['titel']) . '</span><span class="b-stand">' . e($stand) . '</span></a></li>';
    }
    if (!empty($cfg['anfrage']['aktiv'])) {
        require_once __DIR__ . '/kern/anfrage.php';
        $anf = anf_cfg($cfg);
        try {
            $offen = (int)anf_db($anf)->query("SELECT COUNT(*) FROM anfragen WHERE status = 'offen'")->fetchColumn();
            $stand = $offen === 0 ? 'keine offenen' : ($offen === 1 ? '1 offene wartet auf Ihre Antwort' : $offen . ' offene warten auf Ihre Antwort');
        } catch (Throwable $t) {
            $stand = 'Datenbank nicht erreichbar, Datenordner prüfen';
        }
        $h .= '<li><a class="bereich' . (!empty($offen) ? ' wichtig' : '') . '" href="anfragen.php"><span class="b-titel">' . e($anf['texte']['mehrzahl']) . '</span><span class="b-stand">' . e($stand) . '</span></a></li>';
        $h .= '<li><a class="bereich" href="anfragen.php?ansicht=zeiten"><span class="b-titel">' . ($anf['woche'] ? 'Freie Wochen' : 'Freie Zeiten') . '</span><span class="b-stand">' . ($anf['woche'] ? 'frei, wenig frei oder ausgebucht einstellen' : 'Tage oder Uhrzeiten sperren, Vorschau') . '</span></a></li>';
    }
    $h .= '</ul><p><a href="' . e($cfg['seite_ansehen']) . '">Website ansehen</a></p>';
    seite($cfg, 'Übersicht', $h, true);
}

/* ---------- Formular eines Bereichs ---------- */

$def = $bereiche[$key];
$daten = $formDaten ?? bereich_laden($cfg, $key);
$stand = $formDaten !== null && is_string($_POST['stand'] ?? null) ? $_POST['stand'] : bereich_stand($cfg, $key);
$mitGruppen = !empty($def['gruppen']);

/** Ein Eingabefeld samt Beschriftung und Fehlermeldung. */
function feld_html(array $f, string $name, string $id, $wert, array $fehler): string
{
    $err = $fehler[$id] ?? '';
    $aria = $err ? ' aria-invalid="true" aria-describedby="' . e($id) . '-fehler"' : '';
    $fe = $err ? '<span class="fehler" id="' . e($id) . '-fehler">' . e($err) . '</span>' : '';
    if ($f['typ'] === 'haken') {
        return '<span class="feld haken"><input type="checkbox" id="' . e($id) . '" name="' . e($name) . '" value="1"' . ($wert ? ' checked' : '') . '><label for="' . e($id) . '">' . e($f['label']) . '</label></span>';
    }
    $wert = (string)$wert;
    if ($f['typ'] === 'preis') {
        $anzeige = preg_match('/^\d+\.\d{2}$/', $wert) ? str_replace('.', ',', $wert) : $wert;
        return '<span class="feld preis"><label for="' . e($id) . '">' . e($f['label']) . '</label><input type="text" inputmode="decimal" autocomplete="off" id="' . e($id) . '" name="' . e($name) . '" value="' . e($anzeige) . '" maxlength="10"' . $aria . '>' . $fe . '</span>';
    }
    $max = (int)($f['max'] ?? 120);
    if ($f['typ'] === 'langtext') {
        return '<span class="feld lang"><label for="' . e($id) . '">' . e($f['label']) . '</label><textarea id="' . e($id) . '" name="' . e($name) . '" rows="4" maxlength="' . $max . '"' . $aria . '>' . e($wert) . '</textarea>' . $fe . '</span>';
    }
    return '<span class="feld"><label for="' . e($id) . '">' . e($f['label']) . '</label><input type="text" autocomplete="off" id="' . e($id) . '" name="' . e($name) . '" value="' . e($wert) . '" maxlength="' . $max . '"' . $aria . '>' . $fe . '</span>';
}

function zeile_html(array $def, int $gi, $ei, int $nr, array $e, array $fehler, string $gruppeName): string
{
    $h = '<fieldset class="eintrag"><legend><span class="nr">Zeile ' . $nr . '</span><span class="vh"> in ' . e($gruppeName) . '</span></legend><div class="felder">';
    foreach ($def['felder'] as $name => $f) {
        $h .= feld_html($f, "g[$gi][e][$ei][$name]", "f-$gi-$ei-$name", $e[$name] ?? ($f['typ'] === 'haken' ? false : ''), $fehler);
    }
    $h .= '<span class="feld haken weg"><input type="checkbox" id="f-' . $gi . '-' . $ei . '-weg" name="g[' . $gi . '][e][' . $ei . '][weg]" value="1"><label for="f-' . $gi . '-' . $ei . '-weg">Zeile entfernen</label></span>';
    return $h . '</div></fieldset>';
}

function gruppe_html(array $def, int $gi, array $g, array $fehler, bool $mitGruppen, bool $neu = false): string
{
    $leer = array_fill_keys(array_keys($def['felder']), '');
    $titel = (string)($g['titel'] ?? '');
    $gruppeName = $mitGruppen ? ($titel !== '' ? 'Abschnitt ' . $titel : 'neuem Abschnitt') : 'der Liste';
    $h = '<section class="gruppe" aria-labelledby="g' . $gi . '-h">';
    if ($mitGruppen) {
        $h .= '<h2 id="g' . $gi . '-h">' . ($neu ? 'Neuer Abschnitt <span class="klein">(nur ausfüllen, wenn Sie einen brauchen)</span>' : 'Abschnitt ' . e($titel !== '' ? $titel : (string)($gi + 1))) . '</h2>';
        $h .= '<div class="gruppen-kopf">' . feld_html(['label' => 'Name des Abschnitts', 'typ' => 'text', 'max' => 40], "g[$gi][titel]", "f-$gi-titel", $titel, $fehler);
        if (!$neu) {
            $h .= '<span class="feld haken weg"><input type="checkbox" id="f-' . $gi . '-weg" name="g[' . $gi . '][weg]" value="1"><label for="f-' . $gi . '-weg">Ganzen Abschnitt entfernen</label></span>';
        }
        $h .= '</div>';
    } else {
        $h .= '<h2 id="g' . $gi . '-h" class="vh">Einträge</h2>';
    }
    $h .= '<div class="zeilen" data-gruppe="' . $gi . '">';
    $nr = 1;
    foreach (array_values($g['eintraege'] ?? []) as $ei => $e) {
        $h .= zeile_html($def, $gi, $ei, $nr++, is_array($e) ? $e : [], $fehler, $gruppeName);
    }
    $start = count($g['eintraege'] ?? []);
    for ($i = 0; $i < ($neu ? 3 : 2); $i++) {
        $h .= zeile_html($def, $gi, $start + $i, $nr++, $leer, $fehler, $gruppeName);
    }
    return $h . '</div></section>';
}

$h = '<p class="zurueck"><a href="./">Zur Übersicht</a></p><h1>' . e($def['titel']) . ' bearbeiten</h1>';
if (!empty($def['hilfe'])) {
    $h .= '<p class="hilfe">' . e($def['hilfe']) . ' Leere Zeilen werden ignoriert.</p>';
}
if ($allgemein !== '') {
    $h .= '<p class="fehler" role="alert">' . e($allgemein) . '</p>';
}
if ($fehler) {
    $h .= '<div class="fehlerliste" role="alert" tabindex="-1" id="fehlerliste"><h2>Bitte prüfen Sie ' . (count($fehler) === 1 ? 'diese Angabe' : 'diese ' . count($fehler) . ' Angaben') . '. Gespeichert wurde noch nichts.</h2><ul>';
    foreach ($fehler as $id => $text) {
        $h .= '<li>' . ($id === 'bereich' ? e($text) : '<a href="#' . e($id) . '">' . e($text) . '</a>') . '</li>';
    }
    $h .= '</ul></div>';
}

$h .= '<form method="post" class="bearbeiten" novalidate>' . csrf_feld()
    . '<input type="hidden" name="aktion" value="speichern"><input type="hidden" name="bereich" value="' . e($key) . '"><input type="hidden" name="stand" value="' . e($stand) . '">';
if (!empty($def['kopf'])) {
    $h .= '<div class="kopf-felder">';
    foreach ($def['kopf'] as $name => $f) {
        $h .= feld_html($f, "k[$name]", "f-k-$name", $daten['kopf'][$name] ?? '', $fehler);
    }
    $h .= '</div>';
}
$gruppen = array_values($daten['gruppen'] ?? []);
if (!$mitGruppen && !$gruppen) {
    $gruppen = [['titel' => '', 'eintraege' => []]];
}
foreach ($gruppen as $gi => $g) {
    $h .= gruppe_html($def, $gi, is_array($g) ? $g : [], $fehler, $mitGruppen);
}
if ($mitGruppen) {
    $h .= gruppe_html($def, count($gruppen), ['titel' => '', 'eintraege' => []], $fehler, true, true);
}
$h .= '<div class="speichern"><button class="knopf" type="submit">Speichern und veröffentlichen</button> <a href="' . e($cfg['seite_ansehen'] . ($def['anker'] ?? '')) . '">Seite ansehen</a></div></form>';

$liste = array_slice(sicherungen_liste($cfg, $key), 0, 10, true);
$h .= '<section class="sicherungen" aria-labelledby="s-h"><h2 id="s-h">Frühere Fassungen</h2>';
if (!$liste) {
    $h .= '<p>Noch keine. Vor jedem Speichern wird der bisherige Stand automatisch gesichert.</p>';
} else {
    $h .= '<p>Vor jedem Speichern wird der bisherige Stand gesichert. Wenn etwas schiefgegangen ist, holen Sie ihn hier zurück.</p><ul>';
    foreach ($liste as $datei => $zeit) {
        $wann = date('d.m.Y, H:i', $zeit) . ' Uhr';
        $h .= '<li><span>Stand vor der Änderung am ' . e($wann) . '</span><form method="post">' . csrf_feld()
            . '<input type="hidden" name="aktion" value="wiederherstellen"><input type="hidden" name="bereich" value="' . e($key) . '"><input type="hidden" name="datei" value="' . e($datei) . '">'
            . '<button class="knopf leise" type="submit" aria-label="Stand vor der Änderung am ' . e($wann) . ' wiederherstellen">Wiederherstellen</button></form></li>';
    }
    $h .= '</ul>';
}
$h .= '</section>';

seite($cfg, $def['titel'], $h, true, $fehler || $allgemein ? 422 : 200);
