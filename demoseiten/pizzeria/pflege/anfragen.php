<?php
/**
 * Termin- und Tischanfragen – Verwaltung (Erlebniswerk), Stufe 1
 * Gleiche Anmeldung wie die Inhaltspflege (index.php). Hier bestätigt oder lehnt der Betrieb
 * Anfragen ab, trägt telefonische Reservierungen ein und sperrt Tage oder Uhrzeiten.
 */
declare(strict_types=1);

require __DIR__ . '/kern/kern.php';
require __DIR__ . '/kern/rahmen.php';
require __DIR__ . '/kern/anfrage.php';
$cfg = require __DIR__ . '/kern/einstellungen.php';

date_default_timezone_set('Europe/Berlin');
mb_internal_encoding('UTF-8');
sicherheitskopf();
header('Content-Type: text/html; charset=utf-8');

if (!empty($cfg['nur_https']) && !ist_https() && !ist_lokal()) {
    http_response_code(403);
    echo '<!doctype html><html lang="de"><meta charset="utf-8"><title>Nur mit HTTPS</title><p>Die Verwaltung ist nur über eine verschlüsselte Verbindung (https://) erreichbar.</p></html>';
    exit;
}

sitzung_starten();
if (($cfg['passwort_hash'] ?? '') === '' || !angemeldet($cfg)) {
    weiter('./');
}

$a = anf_cfg($cfg);
$T = $a['texte'];
if (empty($a['aktiv'])) {
    seite($cfg, $T['mehrzahl'], '<h1>' . e($T['mehrzahl']) . '</h1><p>Die Anfragen sind für diese Website nicht eingeschaltet.</p>', true, 404);
}
$db = anf_db($a);

if ($a['woche']) {
    anf_wochen_seite_aktualisieren($a, $db);
}
$ansicht = ($_GET['ansicht'] ?? '') === 'zeiten' ? 'zeiten' : 'liste';
$istPost = ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST';
$aktion = $istPost && is_string($_POST['aktion'] ?? null) ? $_POST['aktion'] : '';

if ($istPost && !csrf_ok()) {
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
    $_SESSION['warnung'] = 'Das Formular war abgelaufen. Aus Sicherheitsgründen wurde nichts geändert. Bitte noch einmal versuchen.';
    weiter('anfragen.php' . ($ansicht === 'zeiten' ? '?ansicht=zeiten' : ''));
}

$fehler = [];
$alt = [];

/* ---------- Aktionen ---------- */

$id = (int)($_POST['id'] ?? 0);
$nachricht = $istPost ? (anf_text($_POST['nachricht'] ?? '', 400, true) ?? '') : '';
$nachricht = mb_substr($nachricht, 0, 400);
$mailHinweis = function (bool $ok, array $r) use ($a): void {
    if (!$ok) {
        $_SESSION['warnung'] = 'Die E-Mail an ' . $r['name'] . ' konnte nicht verschickt werden. Bitte rufen Sie an' . ($r['telefon'] !== '' ? ': ' . $r['telefon'] : '') . '.';
    }
};

try {
    if ($aktion === 'bestaetigen' && $id) {
        $r = anf_bestaetigen($a, $db, $id);
        $ok = $r['email'] === '' ? true : anf_mail_gast($a, $r, 'bestaetigt', $nachricht);
        $_SESSION['meldung'] = ($a['woche'] ? 'Zugesagt: ' : 'Bestätigt: ') . $r['name'] . ', ' . anf_wann_a($a, $r['start']) . '.' . ($r['email'] !== '' ? ' Die ' . ($a['woche'] ? 'Zusage' : 'Bestätigung') . ' ist per E-Mail unterwegs.' : '');
        $mailHinweis($ok, $r);
        weiter('anfragen.php');
    }
    if (($aktion === 'ablehnen' || $aktion === 'absagen') && $id) {
        $r = anf_ablehnen($db, $id, $aktion === 'ablehnen' ? 'offen' : 'bestaetigt');
        $ok = $r['email'] === '' ? true : anf_mail_gast($a, $r, $r['status'], $nachricht);
        $_SESSION['meldung'] = ($aktion === 'ablehnen' ? 'Abgelehnt: ' : 'Abgesagt: ') . $r['name'] . ', ' . anf_wann_a($a, $r['start']) . '.' . ($r['email'] !== '' ? ' Die Nachricht ist per E-Mail unterwegs.' : ' Bitte informieren Sie den Gast telefonisch.');
        $mailHinweis($ok, $r);
        weiter('anfragen.php');
    }
    if ($aktion === 'loeschen' && $id) {
        $db->prepare("DELETE FROM anfragen WHERE id = ? AND status IN ('abgelehnt','abgesagt')")->execute([$id]);
        $_SESSION['meldung'] = 'Gelöscht.';
        weiter('anfragen.php');
    }
} catch (RuntimeException $t) {
    $_SESSION['warnung'] = $t->getMessage();
    weiter('anfragen.php');
}

if ($aktion === 'wochen' && $a['woche']) {
    $neu = is_array($_POST['stand'] ?? null) ? $_POST['stand'] : [];
    $q = $db->prepare('INSERT INTO wochen (kw, stand) VALUES (?, ?) ON CONFLICT(kw) DO UPDATE SET stand = excluded.stand');
    foreach (anf_wochen_liste($a, $db) as $kw => $w) {
        $st = is_string($neu[$kw] ?? null) ? $neu[$kw] : '';
        if (isset(ANF_WOCHE_STAND[$st])) {
            $q->execute([$kw, $st]);
        }
    }
    $_SESSION['meldung'] = anf_wochen_seite_aktualisieren($a, $db, true) || $a['wochen_seite'] === ''
        ? 'Gespeichert. Ihre Website zeigt die Wochen ab sofort so an.'
        : 'Gespeichert. Die Anfrage-Seite ist aktuell, die Startseite konnte aber nicht geändert werden (Markierung oder Schreibrechte prüfen).';
    weiter('anfragen.php?ansicht=zeiten');
}

if ($aktion === 'eintragen' && !$a['woche']) {
    foreach (['tag', 'zeit', 'name', 'telefon', 'personen'] as $k) {
        $alt[$k] = is_string($_POST[$k] ?? null) ? mb_substr($_POST[$k], 0, 100) : '';
    }
    $tag = anf_datum($alt['tag']);
    $p = $a['tisch'] ? (int)$alt['personen'] : 1;
    $name = anf_text($alt['name'], 80) ?? '';
    $tel = anf_text($alt['telefon'], 30) ?? '';
    if (!$tag || $tag < anf_jetzt()->setTime(0, 0)) {
        $fehler['e-tag'] = 'Bitte ein Datum ab heute wählen.';
    }
    if (!anf_zeit_ok($alt['zeit'])) {
        $fehler['e-zeit'] = 'Bitte die Uhrzeit als Stunde:Minute eingeben, zum Beispiel 19:30.';
    }
    if ($p < 1 || $p > max((int)$a['kapazitaet'], 1)) {
        $fehler['e-personen'] = 'Bitte die Zahl der Personen eingeben.';
    }
    if (mb_strlen($name) < 2) {
        $fehler['e-name'] = 'Bitte einen Namen eingeben (für Ihre Übersicht).';
    }
    if ($tel !== '' && !preg_match('/^\+?[0-9 ()\/\-]{6,25}$/', $tel)) {
        $fehler['e-telefon'] = 'Bitte die Telefonnummer nur mit Ziffern eingeben.';
    }
    if (!$fehler) {
        $start = $tag->format('Y-m-d') . ' ' . $alt['zeit'];
        $db->exec('BEGIN IMMEDIATE');
        $rest = (int)$a['kapazitaet'] - anf_belegt($a, $db, $start);
        if ($rest < $p) {
            $db->exec('ROLLBACK');
            $fehler['e-zeit'] = $a['tisch'] ? 'Zu dieser Zeit sind nur noch ' . max(0, $rest) . ' Plätze frei.' : 'Diese Zeit ist schon vergeben.';
        } else {
            anf_speichern($db, ['start' => $start, 'personen' => $p, 'name' => $name, 'telefon' => $tel, 'email' => '', 'anliegen' => '', 'nachricht' => ''], 'telefon', 'bestaetigt');
            $db->exec('COMMIT');
            $_SESSION['meldung'] = 'Eingetragen: ' . $name . ', ' . anf_wann($start) . '. Diese Zeit ist auf der Website jetzt entsprechend belegt.';
            weiter('anfragen.php');
        }
    }
}

if ($aktion === 'sperren') {
    foreach (['von', 'bis', 'zeit', 'grund'] as $k) {
        $alt[$k] = is_string($_POST[$k] ?? null) ? mb_substr($_POST[$k], 0, 100) : '';
    }
    $von = anf_datum($alt['von']);
    $bis = $alt['bis'] === '' ? $von : anf_datum($alt['bis']);
    $zeit = $alt['zeit'];
    $grund = anf_text($alt['grund'], 60) ?? '';
    if (!$von) {
        $fehler['s-von'] = 'Bitte ein Datum wählen.';
    }
    if ($von && !$bis) {
        $fehler['s-bis'] = 'Bitte ein gültiges Enddatum wählen oder das Feld leer lassen.';
    } elseif ($von && $bis < $von) {
        $fehler['s-bis'] = 'Das Enddatum liegt vor dem Anfang.';
    } elseif ($von && $bis && (int)$von->diff($bis)->days > 366) {
        $fehler['s-bis'] = 'Bitte höchstens ein Jahr auf einmal sperren.';
    }
    if ($zeit !== '' && !anf_zeit_ok($zeit)) {
        $fehler['s-zeit'] = 'Bitte eine Uhrzeit aus der Liste wählen.';
    } elseif ($zeit !== '' && $von && $bis && $von != $bis) {
        $fehler['s-zeit'] = 'Eine einzelne Uhrzeit kann nur an einem Tag gesperrt werden. Lassen Sie „Bis“ leer.';
    }
    if (!$fehler) {
        $db->prepare('INSERT INTO sperren (von, bis, zeit, grund) VALUES (?,?,?,?)')->execute([$von->format('Y-m-d'), $bis->format('Y-m-d'), $zeit === '' ? null : $zeit, $grund]);
        $_SESSION['meldung'] = 'Gesperrt. Auf der Website ist ' . ($zeit === '' ? ($von == $bis ? 'dieser Tag' : 'dieser Zeitraum') : 'diese Uhrzeit') . ' nicht mehr wählbar.';
        weiter('anfragen.php?ansicht=zeiten');
    }
    $ansicht = 'zeiten';
}

if ($aktion === 'freigeben' && $id) {
    $db->prepare('DELETE FROM sperren WHERE id = ?')->execute([$id]);
    $_SESSION['meldung'] = 'Die Sperre ist aufgehoben.';
    weiter('anfragen.php?ansicht=zeiten');
}

/* ---------- Hilfen für die Ausgabe ---------- */

function v_feld(string $id, string $label, string $input, array $fehler, string $hinweis = ''): string
{
    $fe = !empty($fehler[$id]) ? '<span class="fehler" id="' . e($id) . '-fehler">' . e($fehler[$id]) . '</span>' : '';
    if ($fe) {
        $input = str_replace(' id="' . $id . '"', ' id="' . $id . '" aria-invalid="true" aria-describedby="' . $id . '-fehler"', $input);
    }
    return '<p class="feld"><label for="' . e($id) . '">' . e($label) . ($hinweis !== '' ? ' <span class="klein">' . e($hinweis) . '</span>' : '') . '</label>' . $input . $fe . '</p>';
}

function v_fehlerliste(array $fehler): string
{
    if (!$fehler) {
        return '';
    }
    $h = '<div class="fehlerliste" role="alert" tabindex="-1" id="fehlerliste"><h2>Bitte prüfen Sie ' . (count($fehler) === 1 ? 'diese Angabe' : 'diese ' . count($fehler) . ' Angaben') . '. Gespeichert wurde noch nichts.</h2><ul>';
    foreach ($fehler as $fid => $t) {
        $h .= '<li><a href="#' . e($fid) . '">' . e($t) . '</a></li>';
    }
    return $h . '</ul></div>';
}

function v_personen(array $a, array $r): string
{
    return $a['tisch'] ? (int)$r['personen'] . ((int)$r['personen'] === 1 ? ' Person' : ' Personen') : '';
}

/* ---------- Ansicht: Freie Zeiten und Sperren ---------- */

if ($ansicht === 'zeiten' && $a['woche']) {
    $anz = [];
    foreach ($db->query("SELECT start, status, COUNT(*) n FROM anfragen WHERE status IN ('offen','bestaetigt') GROUP BY start, status")->fetchAll() as $z) {
        $anz[substr($z['start'], 0, 10)][$z['status']] = (int)$z['n'];
    }
    $h = '<h1>Freie Wochen</h1><p class="hilfe">Stellen Sie für jede Woche ein, wie viel Platz Sie noch haben. So erscheint es auf Ihrer Startseite und bei der Anfrage. Ausgebuchte Wochen kann niemand anfragen. Neue Wochen kommen automatisch dazu und stehen zuerst auf „frei“.</p>';
    $h .= '<form method="post" action="anfragen.php?ansicht=zeiten" class="wochen-form">' . csrf_feld() . '<input type="hidden" name="aktion" value="wochen"><div class="wochen-raster">';
    foreach (anf_wochen_liste($a, $db) as $kw => $w) {
        $ymd = $w['montag']->format('Y-m-d');
        $info = [];
        if (!empty($anz[$ymd]['offen'])) {
            $info[] = $anz[$ymd]['offen'] . ' offen';
        }
        if (!empty($anz[$ymd]['bestaetigt'])) {
            $info[] = $anz[$ymd]['bestaetigt'] . ' zugesagt';
        }
        $h .= '<fieldset class="woche w-' . e($w['stand']) . '"><legend>' . e(anf_kw_text($w['montag'], false)) . ($info ? ' <span class="klein">· ' . e(implode(', ', $info)) . '</span>' : '') . '</legend><div class="w-wahl">';
        foreach (ANF_WOCHE_STAND as $st => $text) {
            $fid = 'w-' . $w['nr'] . '-' . $st;
            $h .= '<span class="w-opt"><input type="radio" id="' . e($fid) . '" name="stand[' . e($kw) . ']" value="' . e($st) . '"' . ($w['stand'] === $st ? ' checked' : '') . '><label for="' . e($fid) . '">' . e($text) . '</label></span>';
        }
        $h .= '</div></fieldset>';
    }
    $h .= '</div><div class="speichern"><button class="knopf" type="submit">Speichern und veröffentlichen</button> <a href="../#wochen">Startseite ansehen</a></div></form>';
    seite($cfg, 'Freie Wochen', $h, true, 200, 'zeiten');
}

if ($ansicht === 'zeiten') {
    $h = '<h1>Freie Zeiten</h1><p class="hilfe">Auf der Website erscheinen nur Zeiten aus Ihrem Wochenplan, die nicht gesperrt und noch nicht belegt sind. '
        . ($a['tisch'] ? 'Belegt heißt: bestätigte Reservierungen und telefonische Einträge zusammen erreichen ' . (int)$a['kapazitaet'] . ' Plätze. Ein Tisch gilt ' . (int)$a['dauer_minuten'] . ' Minuten als belegt.' : 'Ein Termin ist belegt, sobald Sie eine Anfrage bestätigen oder ihn eintragen.') . '</p>';
    $h .= v_fehlerliste($fehler);

    // Sperren
    $h .= '<section class="karte abschnitt" aria-labelledby="sp-h"><h2 id="sp-h">Tag oder Uhrzeit sperren</h2><p>Zum Beispiel für Urlaub, Betriebsferien, eine geschlossene Gesellschaft oder eine Fortbildung. Bestehende Zusagen bleiben bestehen.</p>';
    $alleZeiten = [];
    foreach (array_keys(ANF_WOCHENTAGE) as $n) {
        $alleZeiten = array_merge($alleZeiten, anf_raster($a, anf_jetzt()->setISODate((int)anf_jetzt()->format('o'), (int)anf_jetzt()->format('W'), $n)));
    }
    $alleZeiten = array_unique($alleZeiten);
    sort($alleZeiten);
    $opt = '<option value="">ganzer Tag</option>';
    foreach ($alleZeiten as $z) {
        $opt .= '<option' . (($alt['zeit'] ?? '') === $z ? ' selected' : '') . '>' . e($z) . '</option>';
    }
    $h .= '<form method="post" action="anfragen.php?ansicht=zeiten" class="raster" novalidate>' . csrf_feld() . '<input type="hidden" name="aktion" value="sperren">'
        . v_feld('s-von', 'Von', '<input id="s-von" name="von" type="date" required min="' . anf_jetzt()->format('Y-m-d') . '" value="' . e($alt['von'] ?? '') . '">', $fehler)
        . v_feld('s-bis', 'Bis', '<input id="s-bis" name="bis" type="date" value="' . e($alt['bis'] ?? '') . '">', $fehler, '(leer = nur ein Tag)')
        . v_feld('s-zeit', 'Uhrzeit', '<select id="s-zeit" name="zeit">' . $opt . '</select>', $fehler)
        . v_feld('s-grund', 'Notiz', '<input id="s-grund" name="grund" type="text" maxlength="60" value="' . e($alt['grund'] ?? '') . '">', $fehler, '(nur für Sie, z. B. Urlaub)')
        . '<p class="feld knopf-feld"><button class="knopf" type="submit">Sperren</button></p></form>';

    $sp = $db->query('SELECT * FROM sperren ORDER BY von, zeit')->fetchAll();
    if ($sp) {
        $h .= '<h3>Gesperrt</h3><ul class="liste">';
        foreach ($sp as $s) {
            $von = anf_datum($s['von']);
            $bis = anf_datum($s['bis']);
            $text = anf_tag_text($von, false) . $von->format('Y') . ($s['bis'] !== $s['von'] ? ' bis ' . anf_tag_text($bis, false) . $bis->format('Y') : '') . ($s['zeit'] ? ', ' . $s['zeit'] . ' Uhr' : ', ganzer Tag') . ($s['grund'] !== '' ? ' · ' . $s['grund'] : '');
            $h .= '<li><span>' . e($text) . '</span><form method="post" action="anfragen.php?ansicht=zeiten">' . csrf_feld() . '<input type="hidden" name="aktion" value="freigeben"><input type="hidden" name="id" value="' . (int)$s['id'] . '"><button class="knopf leise" type="submit" aria-label="Sperre ' . e($text) . ' aufheben">Aufheben</button></form></li>';
        }
        $h .= '</ul>';
    }
    $h .= '</section>';

    // Vorschau
    $p = $a['tisch'] ? min(2, (int)$a['personen_max']) : 1;
    $h .= '<section class="karte abschnitt" aria-labelledby="vs-h"><h2 id="vs-h">So sehen Besucher die nächsten 14 Tage</h2>' . ($a['tisch'] ? '<p class="klein">Beispiel für 2 Personen.</p>' : '') . '<ul class="vorschau">';
    $heute = anf_jetzt()->setTime(0, 0);
    for ($i = 0; $i < 14; $i++) {
        $tag = $heute->modify("+$i days");
        $frei = anf_frei_am($a, $db, $tag, $p);
        $raster = anf_raster($a, $tag);
        $zu = !$raster ? 'geschlossen' : (anf_tag_ganz_gesperrt($db, $tag->format('Y-m-d')) ? 'gesperrt' : '');
        $h .= '<li class="' . ($frei ? 'frei' : 'voll') . '"><span class="tag">' . e(anf_tag_text($tag)) . '</span><span>' . ($zu !== '' ? e($zu) : (count($frei) ? count($frei) . ' freie Zeiten: ' . e(implode(', ', array_keys($frei))) : 'nichts frei')) . '</span></li>';
    }
    $h .= '</ul></section>';

    // Wochenplan
    $h .= '<section class="karte abschnitt" aria-labelledby="wp-h"><h2 id="wp-h">Ihr Wochenplan</h2><p class="klein">Zu diesen Zeiten kann man anfragen' . ($a['tisch'] ? ' (Beginn des Besuchs)' : '') . '. Für Änderungen am Wochenplan melden Sie sich bei Ihrem Webdesigner.</p><table class="plan"><caption class="vh">Wochenplan</caption><tbody>';
    foreach (ANF_WOCHENTAGE as $n => $wt) {
        $sp2 = $a['zeiten'][$n] ?? [];
        $h .= '<tr><th scope="row">' . e($wt) . '</th><td>' . ($sp2 ? e(implode(' und ', array_map(fn($x) => $x[0] . ' bis ' . $x[1] . ' Uhr', $sp2))) : 'keine Anfragen') . '</td></tr>';
    }
    $h .= '</tbody></table><p class="klein">Abstand zwischen den Zeiten: ' . (int)$a['raster_minuten'] . ' Minuten. Frühestens ' . e(str_replace('.', ',', (string)$a['vorlauf_stunden'])) . ' Stunden im Voraus, höchstens ' . (int)$a['tage_voraus'] . ' Tage im Voraus.</p></section>';

    seite($cfg, 'Freie Zeiten', $h, true, $fehler ? 422 : 200, 'zeiten');
}

/* ---------- Ansicht: Anfragen ---------- */

$jetztS = anf_jetzt()->format('Y-m-d H:i');
$offen = $db->query("SELECT * FROM anfragen WHERE status = 'offen' ORDER BY start")->fetchAll();
$q = $db->prepare("SELECT * FROM anfragen WHERE status = 'bestaetigt' AND start >= ? ORDER BY start");
$q->execute([($a['woche'] ? anf_jetzt()->modify('monday this week') : anf_jetzt())->format('Y-m-d') . ' 00:00']);
$kommend = $q->fetchAll();
$erledigt = $db->query("SELECT * FROM anfragen WHERE status IN ('abgelehnt','abgesagt') ORDER BY entschieden DESC LIMIT 30")->fetchAll();

$h = '<h1>' . e($T['mehrzahl']) . '</h1>';
$h .= v_fehlerliste($fehler);

$h .= '<section aria-labelledby="of-h" class="abschnitt"><h2 id="of-h">Offen <span class="zahl">' . count($offen) . '</span></h2>';
if (!$offen) {
    $h .= '<p>Keine offenen Anfragen. Neue Anfragen kündigt eine E-Mail an.</p>';
}
foreach ($offen as $r) {
    $rid = (int)$r['id'];
    $vorbei = $a['woche'] ? substr($r['start'], 0, 10) < anf_jetzt()->modify('monday this week')->format('Y-m-d') : $r['start'] < $jetztS;
    $rest = (int)$a['kapazitaet'] - anf_belegt($a, $db, $r['start'], $rid);
    $passt = $rest >= (int)$r['personen'];
    $h .= '<article class="anfrage" aria-labelledby="a' . $rid . '-h"><h3 id="a' . $rid . '-h">' . e(anf_wann_a($a, $r['start'], true)) . ($a['tisch'] ? ' <span class="pers">' . e(v_personen($a, $r)) . '</span>' : '') . '</h3>';
    if ($vorbei) {
        $h .= '<p class="hinweis warn">Diese Zeit ist schon vorbei. Bitte ablehnen.</p>';
    } elseif (!$passt) {
        $h .= '<p class="hinweis warn">' . ($a['tisch'] ? 'Passt nicht mehr: zu dieser Zeit sind nur noch ' . max(0, $rest) . ' Plätze frei.' : 'Diese Zeit ist inzwischen vergeben.') . ' Bitte ablehnen und eine andere Zeit vorschlagen.</p>';
    }
    $h .= '<dl class="daten"><div><dt>Name</dt><dd>' . e($r['name']) . '</dd></div>'
        . ($r['telefon'] !== '' ? '<div><dt>Telefon</dt><dd><a href="tel:' . e(preg_replace('/[^0-9+]/', '', $r['telefon'])) . '">' . e($r['telefon']) . '</a></dd></div>' : '')
        . '<div><dt>E-Mail</dt><dd><a href="mailto:' . e($r['email']) . '">' . e($r['email']) . '</a></dd></div>'
        . ($r['ort'] !== '' ? '<div><dt>Ort</dt><dd>' . e($r['ort']) . '</dd></div>' : '')
        . ($r['anliegen'] !== '' ? '<div><dt>' . ($a['woche'] ? 'Art' : 'Anliegen') . '</dt><dd>' . e($r['anliegen']) . '</dd></div>' : '')
        . ($r['nachricht'] !== '' ? '<div class="breit"><dt>' . ($a['woche'] ? 'Vorhaben' : 'Nachricht') . '</dt><dd>' . nl2br(e($r['nachricht'])) . '</dd></div>' : '')
        . '<div><dt>Eingegangen</dt><dd>' . e(date('d.m., H:i', (int)$r['erstellt'])) . ' Uhr</dd></div></dl>';
    $h .= '<div class="entscheiden">';
    if (!$vorbei && $passt) {
        $h .= '<form method="post" action="anfragen.php">' . csrf_feld() . '<input type="hidden" name="aktion" value="bestaetigen"><input type="hidden" name="id" value="' . $rid . '"><button class="knopf" type="submit" aria-label="' . e('Bestätigen: ' . $r['name'] . ', ' . anf_wann_a($a, $r['start'])) . '">' . ($a['woche'] ? 'Zusagen' : 'Bestätigen') . '</button></form>';
    }
    $h .= '<details class="ablehnen"><summary>Ablehnen …</summary><form method="post" action="anfragen.php">' . csrf_feld() . '<input type="hidden" name="aktion" value="ablehnen"><input type="hidden" name="id" value="' . $rid . '">'
        . '<p class="feld"><label for="n' . $rid . '">Nachricht an ' . e($r['name']) . ' <span class="klein">(freiwillig, z. B. ein anderer Vorschlag)</span></label><textarea id="n' . $rid . '" name="nachricht" rows="3" maxlength="400"></textarea></p>'
        . '<button class="knopf leise" type="submit">Ablehnen und E-Mail senden</button></form></details>';
    $h .= '</div></article>';
}
$h .= '</section>';

// Kommende Zusagen, nach Tagen
$h .= '<section aria-labelledby="be-h" class="abschnitt"><h2 id="be-h">' . ($a['woche'] ? 'Zugesagt' : 'Bestätigt') . ' <span class="zahl">' . count($kommend) . '</span></h2>';
if (!$kommend) {
    $h .= '<p>Noch keine bestätigten ' . ($a['tisch'] ? 'Reservierungen' : 'Termine') . ' ab heute.</p>';
}
$tage = [];
foreach ($kommend as $r) {
    $tage[substr($r['start'], 0, 10)][] = $r;
}
foreach ($tage as $ymd => $liste) {
    $summe = array_sum(array_column($liste, 'personen'));
    $h .= '<h3 class="tag-h">' . e($a['woche'] ? anf_kw_text(anf_datum($ymd)) : anf_tag_text(anf_datum($ymd))) . ($a['tisch'] ? ' <span class="klein">' . $summe . ' Personen</span>' : '') . '</h3><ul class="liste zusagen' . ($a['woche'] ? ' ohne-zeit' : '') . '">';
    foreach ($liste as $r) {
        $rid = (int)$r['id'];
        $h .= '<li><span class="z">' . e($a['woche'] ? '' : substr($r['start'], 11)) . '</span><span class="w">' . e($r['name']) . ($a['tisch'] ? ' · ' . e(v_personen($a, $r)) : '') . ($r['telefon'] !== '' ? ' · <a href="tel:' . e(preg_replace('/[^0-9+]/', '', $r['telefon'])) . '">' . e($r['telefon']) . '</a>' : '') . ($r['quelle'] === 'telefon' ? ' <span class="marke">eingetragen</span>' : '') . ($r['nachricht'] !== '' ? '<br><span class="klein">' . e($r['nachricht']) . '</span>' : '') . '</span>'
            . '<details class="ablehnen"><summary>Absagen …</summary><form method="post" action="anfragen.php">' . csrf_feld() . '<input type="hidden" name="aktion" value="absagen"><input type="hidden" name="id" value="' . $rid . '">'
            . ($r['email'] !== '' ? '<p class="feld"><label for="x' . $rid . '">Nachricht an ' . e($r['name']) . ' <span class="klein">(freiwillig)</span></label><textarea id="x' . $rid . '" name="nachricht" rows="2" maxlength="400"></textarea></p><button class="knopf leise" type="submit">Absagen und E-Mail senden</button>' : '<p class="klein">Keine E-Mail-Adresse hinterlegt. Bitte rufen Sie selbst an.</p><button class="knopf leise" type="submit">Absagen</button>')
            . '</form></details></li>';
    }
    $h .= '</ul>';
}
$h .= '</section>';

 // Telefonisch eintragen
if (!$a['woche']) $h .= '<section aria-labelledby="ei-h" class="karte abschnitt"><h2 id="ei-h">' . ($a['tisch'] ? 'Telefonische Reservierung eintragen' : 'Vergebenen Termin eintragen') . '</h2><p class="klein">Damit diese Zeit auf der Website nicht mehr angeboten wird. Es wird keine E-Mail verschickt.</p>'
    . '<form method="post" action="anfragen.php#ei-h" class="raster" novalidate>' . csrf_feld() . '<input type="hidden" name="aktion" value="eintragen">'
    . v_feld('e-tag', 'Tag', '<input id="e-tag" name="tag" type="date" required min="' . anf_jetzt()->format('Y-m-d') . '" value="' . e($alt['tag'] ?? '') . '">', $fehler)
    . v_feld('e-zeit', 'Uhrzeit', '<input id="e-zeit" name="zeit" type="time" required step="300" value="' . e($alt['zeit'] ?? '') . '">', $fehler)
    . ($a['tisch'] ? v_feld('e-personen', 'Personen', '<input id="e-personen" name="personen" type="number" min="1" max="' . (int)$a['kapazitaet'] . '" required value="' . e($alt['personen'] ?? '2') . '">', $fehler) : '')
    . v_feld('e-name', 'Name', '<input id="e-name" name="name" type="text" maxlength="80" required value="' . e($alt['name'] ?? '') . '">', $fehler)
    . v_feld('e-telefon', 'Telefon', '<input id="e-telefon" name="telefon" type="tel" maxlength="30" value="' . e($alt['telefon'] ?? '') . '">', $fehler, '(freiwillig)')
    . '<p class="feld knopf-feld"><button class="knopf" type="submit">Eintragen</button></p></form></section>';

if ($erledigt) {
    $h .= '<section aria-labelledby="er-h" class="abschnitt"><h2 id="er-h">Abgelehnt und abgesagt</h2><p class="klein">Werden nach ' . (int)$a['loeschen_abgelehnt_tage'] . ' Tagen automatisch gelöscht.</p><ul class="liste">';
    foreach ($erledigt as $r) {
        $h .= '<li><span>' . e(anf_wann_a($a, $r['start'])) . ' · ' . e($r['name']) . ' · ' . e(ANF_STATUS[$r['status']] ?? $r['status']) . '</span><form method="post" action="anfragen.php">' . csrf_feld() . '<input type="hidden" name="aktion" value="loeschen"><input type="hidden" name="id" value="' . (int)$r['id'] . '"><button class="knopf leise" type="submit" aria-label="' . e('Jetzt löschen: ' . $r['name'] . ', ' . anf_wann_a($a, $r['start'])) . '">Jetzt löschen</button></form></li>';
    }
    $h .= '</ul></section>';
}
$h .= '<p class="klein">Alle Angaben werden ' . (int)$a['loeschen_tage'] . ' Tage nach ' . e(str_replace('Ihrem', 'dem', $T['nach'])) . ' automatisch gelöscht.</p>';

seite($cfg, $T['mehrzahl'], $h, true, $fehler ? 422 : 200, 'anfragen');
