<?php
/**
 * Inhaltspflege – Kern (Erlebniswerk)
 * Anmeldung, Schutz, Prüfung der Eingaben, Speichern mit Sicherung.
 * Diese Datei muss nicht angepasst werden. Einstellungen stehen in einstellungen.php.
 */
declare(strict_types=1);

if (realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === __FILE__) { http_response_code(404); exit; }

/* ---------- Ausgabe ---------- */

/** Jede Ausgabe von Text in HTML läuft hierdurch. */
function e(?string $s): string
{
    return htmlspecialchars((string)$s, ENT_QUOTES | ENT_SUBSTITUTE | ENT_HTML5, 'UTF-8');
}

function sicherheitskopf(): void
{
    header("Content-Security-Policy: default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
    header('X-Frame-Options: DENY');
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: no-referrer');
    header('Cache-Control: no-store, max-age=0');
    header('X-Robots-Tag: noindex, nofollow');
    header('Permissions-Policy: camera=(), microphone=(), geolocation=()');
    header_remove('X-Powered-By');
}

function ist_https(): bool
{
    return (!empty($_SERVER['HTTPS']) && strtolower((string)$_SERVER['HTTPS']) !== 'off')
        || (string)($_SERVER['SERVER_PORT'] ?? '') === '443'
        || strtolower((string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https';
}

function ist_lokal(): bool
{
    return in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true);
}

/* ---------- Sitzung ---------- */

function sitzung_starten(): void
{
    ini_set('session.use_strict_mode', '1');
    ini_set('session.use_only_cookies', '1');
    ini_set('session.use_trans_sid', '0');
    $pfad = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/')), '/') . '/';
    session_name('pflege_sitzung');
    session_set_cookie_params([
        'lifetime' => 0,
        'path'     => $pfad,
        'secure'   => ist_https(),
        'httponly' => true,
        'samesite' => 'Strict',
    ]);
    session_start();
}

/** Prüft die Anmeldung samt Zeitgrenzen. Abgelaufene Sitzungen werden beendet. */
function angemeldet(array $cfg): bool
{
    if (empty($_SESSION['angemeldet'])) {
        return false;
    }
    $jetzt = time();
    $leerlauf = (int)$cfg['leerlauf_minuten'] * 60;
    $hoechstens = (int)$cfg['hoechstens_stunden'] * 3600;
    if ($jetzt - (int)($_SESSION['zuletzt'] ?? 0) > $leerlauf || $jetzt - (int)($_SESSION['seit'] ?? 0) > $hoechstens) {
        abmelden();
        $_SESSION['meldung'] = 'Sie wurden nach längerer Pause aus Sicherheitsgründen abgemeldet. Bitte melden Sie sich neu an.';
        return false;
    }
    $_SESSION['zuletzt'] = $jetzt;
    return true;
}

function anmelden_erfolgreich(): void
{
    session_regenerate_id(true);
    $_SESSION = ['angemeldet' => true, 'seit' => time(), 'zuletzt' => time()];
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
}

function abmelden(): void
{
    $_SESSION = [];
    session_regenerate_id(true);
}

/* ---------- Schutz vor gefälschten Formularen (CSRF) ---------- */

function csrf_token(): string
{
    if (empty($_SESSION['csrf'])) {
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf'];
}

function csrf_feld(): string
{
    return '<input type="hidden" name="csrf" value="' . e(csrf_token()) . '">';
}

function csrf_ok(): bool
{
    $herkunft = (string)($_SERVER['HTTP_ORIGIN'] ?? '');
    if ($herkunft !== '' && $herkunft !== 'null') {
        if (strcasecmp((string)parse_url($herkunft, PHP_URL_HOST), (string)preg_replace('/:\d+$/', '', (string)($_SERVER['HTTP_HOST'] ?? ''))) !== 0) {
            return false;
        }
    }
    $token = $_POST['csrf'] ?? '';
    return is_string($token) && !empty($_SESSION['csrf']) && hash_equals($_SESSION['csrf'], $token);
}

/* ---------- Sperre nach Fehlversuchen ---------- */
/* Gespeichert wird nur ein Tages-Hash der IP-Adresse, nie die Adresse selbst. Einträge verfallen nach einem Tag. */

function ip_kennung(): string
{
    return substr(hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . '|' . date('Y-m-d') . '|' . __DIR__), 0, 32);
}

/** Öffnet die Sperrdatei exklusiv und ruft $fn mit den Daten auf. $fn gibt die neuen Daten zurück. */
function sperre_bearbeiten(array $cfg, callable $fn)
{
    $datei = $cfg['daten'] . '/sperre.json';
    $fh = fopen($datei, 'c+');
    if ($fh === false) {
        throw new RuntimeException('Sperrdatei nicht beschreibbar: daten/ prüfen.');
    }
    flock($fh, LOCK_EX);
    $inhalt = stream_get_contents($fh);
    $d = json_decode($inhalt ?: '{}', true);
    if (!is_array($d)) {
        $d = [];
    }
    $jetzt = time();
    $fenster = (int)$cfg['sperre_minuten'] * 60;
    // Alte Einträge entfernen
    $d['ip'] = array_filter($d['ip'] ?? [], fn($v) => is_array($v) && $jetzt - (int)($v['zuletzt'] ?? 0) < 86400);
    $d['alle'] = array_values(array_filter($d['alle'] ?? [], fn($t) => $jetzt - (int)$t < $fenster));
    [$d, $ergebnis] = $fn($d, $jetzt, $fenster);
    ftruncate($fh, 0);
    rewind($fh);
    fwrite($fh, json_encode($d));
    fflush($fh);
    flock($fh, LOCK_UN);
    fclose($fh);
    return $ergebnis;
}

/** Gibt die Sekunden zurück, die noch gesperrt sind (0 = frei). */
function gesperrt(array $cfg): int
{
    $ip = ip_kennung();
    return sperre_bearbeiten($cfg, function ($d, $jetzt) use ($ip) {
        $bis = max((int)($d['ip'][$ip]['bis'] ?? 0), (int)($d['gesamt_bis'] ?? 0));
        return [$d, max(0, $bis - $jetzt)];
    });
}

function fehlversuch(array $cfg): void
{
    $ip = ip_kennung();
    sperre_bearbeiten($cfg, function ($d, $jetzt, $fenster) use ($ip, $cfg) {
        $e = $d['ip'][$ip] ?? ['n' => 0, 'erster' => $jetzt, 'bis' => 0];
        if ($jetzt - (int)$e['erster'] > $fenster) {
            $e = ['n' => 0, 'erster' => $jetzt, 'bis' => 0];
        }
        $e['n']++;
        $e['zuletzt'] = $jetzt;
        if ($e['n'] >= (int)$cfg['fehlversuche']) {
            $e['bis'] = $jetzt + $fenster;
            $e['n'] = 0;
            $e['erster'] = $jetzt;
        }
        $d['ip'][$ip] = $e;
        $d['alle'][] = $jetzt;
        if (count($d['alle']) >= (int)$cfg['fehlversuche_gesamt']) {
            $d['gesamt_bis'] = $jetzt + $fenster;
            $d['alle'] = [];
        }
        return [$d, null];
    });
    usleep(random_int(300000, 700000)); // bremst automatisches Durchprobieren
}

function sperre_aufheben_fuer_ip(array $cfg): void
{
    $ip = ip_kennung();
    sperre_bearbeiten($cfg, function ($d) use ($ip) {
        unset($d['ip'][$ip]);
        return [$d, null];
    });
}

/* ---------- Eingaben prüfen ---------- */

/** Bereinigt einzeiligen Text: keine Steuerzeichen, keine doppelten Leerzeichen. */
function text_bereinigen($wert): ?string
{
    if (!is_string($wert) && !is_int($wert) && !is_float($wert)) {
        return '';
    }
    $wert = (string)$wert;
    if (!mb_check_encoding($wert, 'UTF-8')) {
        return null;
    }
    $wert = preg_replace('/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/u', ' ', $wert) ?? '';
    $wert = preg_replace('/\s+/u', ' ', $wert) ?? '';
    return trim($wert);
}

/** Wandelt „9,5“, „9.50“ oder „9,50 €“ in „9.50“. Gibt null zurück, wenn es kein Preis ist. */
function preis_bereinigen(string $wert): ?string
{
    $wert = trim(str_replace(['€', 'EUR', ' ', "\u{00A0}"], '', $wert));
    if (!preg_match('/^\d{1,4}(?:[.,]\d{1,2})?$/', $wert)) {
        return null;
    }
    return number_format((float)str_replace(',', '.', $wert), 2, '.', '');
}

function preis_anzeigen(string $preis): string
{
    return number_format((float)$preis, 2, ',', '.') . ' €';
}

/** Macht aus Formulardaten die Datenform eines Bereichs (noch ungeprüft). Gelöschte und leere Zeilen fallen weg. */
function formular_zu_daten(array $def, array $post): array
{
    $daten = ['kopf' => [], 'gruppen' => []];
    foreach ($def['kopf'] ?? [] as $name => $f) {
        $daten['kopf'][$name] = $post['k'][$name] ?? '';
    }
    $gruppen = is_array($post['g'] ?? null) ? $post['g'] : [];
    foreach ($gruppen as $g) {
        if (!is_array($g) || !empty($g['weg'])) {
            continue;
        }
        $neu = ['titel' => is_string($g['titel'] ?? null) ? $g['titel'] : '', 'eintraege' => []];
        foreach ((is_array($g['e'] ?? null) ? $g['e'] : []) as $zeile) {
            if (!is_array($zeile) || !empty($zeile['weg'])) {
                continue;
            }
            $eintrag = [];
            $leer = true;
            foreach ($def['felder'] as $name => $f) {
                if ($f['typ'] === 'haken') {
                    $eintrag[$name] = !empty($zeile[$name]);
                } else {
                    $eintrag[$name] = is_string($zeile[$name] ?? null) ? $zeile[$name] : '';
                    if (trim($eintrag[$name]) !== '') {
                        $leer = false;
                    }
                }
            }
            if (!$leer) {
                $neu['eintraege'][] = $eintrag;
            }
        }
        if (trim($neu['titel']) !== '' || $neu['eintraege']) {
            $daten['gruppen'][] = $neu;
        }
    }
    return $daten;
}

/**
 * Prüft Daten gegen die Beschreibung des Bereichs.
 * Gibt [geprüfte Daten, Fehler] zurück. Fehler: Feld-ID => Meldung.
 */
function daten_pruefen(array $def, array $daten): array
{
    $fehler = [];
    $sauber = ['kopf' => [], 'gruppen' => []];
    $mitGruppen = !empty($def['gruppen']);

    $feldPruefen = function (array $f, $wert, string $id, string $wo) use (&$fehler) {
        if ($f['typ'] === 'haken') {
            return (bool)$wert;
        }
        $text = text_bereinigen($wert);
        if ($text === null) {
            $fehler[$id] = "$wo: Der Text enthält ungültige Zeichen.";
            return '';
        }
        if ($text === '') {
            if (!empty($f['pflicht'])) {
                $fehler[$id] = "$wo: Bitte „{$f['label']}“ ausfüllen.";
            }
            return '';
        }
        if ($f['typ'] === 'preis') {
            $p = preis_bereinigen($text);
            if ($p === null) {
                $fehler[$id] = "$wo: Bitte den Preis als Zahl eingeben, zum Beispiel 9,50.";
                return $text;
            }
            return $p;
        }
        $max = (int)($f['max'] ?? 120);
        if (mb_strlen($text, 'UTF-8') > $max) {
            $fehler[$id] = "$wo: „{$f['label']}“ darf höchstens $max Zeichen lang sein.";
        }
        return $text;
    };

    foreach ($def['kopf'] ?? [] as $name => $f) {
        $sauber['kopf'][$name] = $feldPruefen($f, $daten['kopf'][$name] ?? '', "f-k-$name", $f['label']);
    }

    $gruppen = is_array($daten['gruppen'] ?? null) ? array_values($daten['gruppen']) : [];
    if (!$mitGruppen) {
        // Ein Bereich ohne Abschnitte hat genau eine Liste
        $alle = [];
        foreach ($gruppen as $g) {
            foreach ((array)($g['eintraege'] ?? []) as $e) {
                $alle[] = $e;
            }
        }
        $gruppen = [['titel' => '', 'eintraege' => $alle]];
    }
    if (count($gruppen) > (int)($def['max_gruppen'] ?? 20)) {
        $fehler['bereich'] = 'Zu viele Abschnitte. Höchstens ' . (int)($def['max_gruppen'] ?? 20) . ' sind möglich.';
    }
    $gesamt = 0;
    foreach ($gruppen as $gi => $g) {
        $titel = '';
        $gName = $mitGruppen ? 'Abschnitt ' . ($gi + 1) : 'Eintrag';
        if ($mitGruppen) {
            $titel = text_bereinigen($g['titel'] ?? '') ?? '';
            if ($titel === '') {
                $fehler["f-$gi-titel"] = "Abschnitt " . ($gi + 1) . ": Bitte einen Namen für den Abschnitt eingeben.";
            } elseif (mb_strlen($titel, 'UTF-8') > 40) {
                $fehler["f-$gi-titel"] = "Abschnitt " . ($gi + 1) . ": Der Name darf höchstens 40 Zeichen lang sein.";
            }
            $gName = 'Abschnitt „' . ($titel !== '' ? $titel : ($gi + 1)) . '“';
            if (empty($g['eintraege'])) {
                $fehler["f-$gi-titel"] = $gName . ': Der Abschnitt hat noch keine Einträge. Bitte Einträge ergänzen oder den Abschnitt entfernen.';
            }
        }
        $neu = ['titel' => $titel, 'eintraege' => []];
        foreach (array_values((array)($g['eintraege'] ?? [])) as $ei => $e) {
            $e = is_array($e) ? $e : [];
            $eintrag = [];
            foreach ($def['felder'] as $name => $f) {
                $eintrag[$name] = $feldPruefen($f, $e[$name] ?? '', "f-$gi-$ei-$name", $gName . ', Zeile ' . ($ei + 1));
            }
            $neu['eintraege'][] = $eintrag;
            $gesamt++;
        }
        $sauber['gruppen'][] = $neu;
    }
    if ($gesamt > (int)($def['max_eintraege'] ?? 80)) {
        $fehler['bereich'] = 'Zu viele Einträge. Höchstens ' . (int)($def['max_eintraege'] ?? 80) . ' sind möglich.';
    }
    return [$sauber, $fehler];
}

/* ---------- Laden und Speichern ---------- */

function bereich_datei(array $cfg, string $key): string
{
    return $cfg['daten'] . '/' . $key . '.json';
}

function bereich_laden(array $cfg, string $key): array
{
    $datei = bereich_datei($cfg, $key);
    if (!is_file($datei)) {
        return ['kopf' => [], 'gruppen' => []];
    }
    $d = json_decode((string)file_get_contents($datei), true);
    return is_array($d) ? $d : ['kopf' => [], 'gruppen' => []];
}

/** Kennzeichen des aktuellen Stands, damit zwei gleichzeitige Bearbeitungen sich nicht überschreiben. */
function bereich_stand(array $cfg, string $key): string
{
    $datei = bereich_datei($cfg, $key);
    return is_file($datei) ? sha1_file($datei) : 'neu';
}

/** Ersetzt genau den markierten Bereich in der Seite. Alles andere bleibt Zeichen für Zeichen gleich. */
function seite_einsetzen(string $html, string $key, string $inhalt): string
{
    $k = preg_quote($key, '/');
    $muster = '/(<!-- PFLEGE:' . $k . ' ANFANG[^>]*-->)(.*?)([ \t]*<!-- PFLEGE:' . $k . ' ENDE -->)/s';
    $anzahl = preg_match_all($muster, $html);
    if ($anzahl !== 1) {
        throw new RuntimeException("Die Markierung für „{$key}“ wurde in der Seite " . ($anzahl ? 'mehrfach' : 'nicht') . ' gefunden. Es wurde nichts gespeichert.');
    }
    return (string)preg_replace_callback($muster, fn($m) => $m[1] . "\n" . $inhalt . $m[3], $html, 1);
}

function atomar_schreiben(string $ziel, string $inhalt): void
{
    $tmp = dirname($ziel) . '/.tmp-' . bin2hex(random_bytes(6));
    if (file_put_contents($tmp, $inhalt, LOCK_EX) !== strlen($inhalt)) {
        @unlink($tmp);
        throw new RuntimeException('Schreiben fehlgeschlagen (Speicherplatz oder Rechte prüfen): ' . basename($ziel));
    }
    if (is_file($ziel)) {
        @chmod($tmp, fileperms($ziel) & 0777);
    }
    if (!rename($tmp, $ziel)) {
        @unlink($tmp);
        throw new RuntimeException('Datei konnte nicht ersetzt werden (Rechte prüfen): ' . basename($ziel));
    }
}

/**
 * Speichert geprüfte Daten: Sicherung der bisherigen Fassung, dann JSON und Seite.
 * $stand: Kennzeichen beim Öffnen des Formulars, null = nicht prüfen (Wiederherstellen).
 */
function bereich_speichern(array $cfg, string $key, array $daten, ?string $stand): void
{
    $def = $cfg['bereiche'][$key];
    $vorlage = 'vorlage_' . $def['vorlage'];
    $inhalt = $vorlage($daten);
    $json = json_encode($daten, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR) . "\n";

    $sperre = fopen($cfg['daten'] . '/.schreibsperre', 'c');
    if ($sperre === false) {
        throw new RuntimeException('Ordner daten/ ist nicht beschreibbar.');
    }
    flock($sperre, LOCK_EX);
    try {
        if ($stand !== null && !hash_equals(bereich_stand($cfg, $key), $stand)) {
            throw new RuntimeException('Der Inhalt wurde inzwischen an anderer Stelle geändert. Bitte die Seite neu laden und die Änderung noch einmal eintragen.');
        }
        $seite = $def['seite'];
        $htmlAlt = file_get_contents($seite);
        if ($htmlAlt === false) {
            throw new RuntimeException('Die Seite ' . basename($seite) . ' kann nicht gelesen werden.');
        }
        $htmlNeu = seite_einsetzen($htmlAlt, $key, $inhalt);

        // Sicherung der bisherigen Fassung
        $ordner = $cfg['daten'] . '/sicherungen';
        if (!is_dir($ordner) && !mkdir($ordner, 0750) && !is_dir($ordner)) {
            throw new RuntimeException('Ordner für Sicherungen kann nicht angelegt werden.');
        }
        $name = date('Ymd-His') . '-' . bin2hex(random_bytes(1)) . '-' . $key;
        $datei = bereich_datei($cfg, $key);
        if (is_file($datei) && !copy($datei, "$ordner/$name.json")) {
            throw new RuntimeException('Sicherung fehlgeschlagen. Es wurde nichts gespeichert.');
        }
        if (!copy($seite, "$ordner/$name.html.txt")) {
            throw new RuntimeException('Sicherung der Seite fehlgeschlagen. Es wurde nichts gespeichert.');
        }

        atomar_schreiben($datei, $json);
        if ($htmlNeu !== $htmlAlt) {
            atomar_schreiben($seite, $htmlNeu);
        }
        sicherungen_aufraeumen($cfg, $key);
    } finally {
        flock($sperre, LOCK_UN);
        fclose($sperre);
    }
}

/** Liste der Sicherungen eines Bereichs, neueste zuerst: Dateiname => Zeitpunkt */
function sicherungen_liste(array $cfg, string $key): array
{
    $liste = [];
    foreach (glob($cfg['daten'] . '/sicherungen/*-' . $key . '.json') ?: [] as $pfad) {
        $n = basename($pfad);
        if (preg_match('/^(\d{8})-(\d{6})-[0-9a-f]{2}-' . preg_quote($key, '/') . '\.json$/', $n, $m)) {
            $zeit = DateTime::createFromFormat('YmdHis', $m[1] . $m[2]);
            $liste[$n] = $zeit ? $zeit->getTimestamp() : 0;
        }
    }
    arsort($liste);
    return $liste;
}

function sicherungen_aufraeumen(array $cfg, string $key): void
{
    $behalten = max(3, (int)$cfg['sicherungen_behalten']);
    $alle = array_keys(sicherungen_liste($cfg, $key));
    foreach (array_slice($alle, $behalten) as $n) {
        @unlink($cfg['daten'] . '/sicherungen/' . $n);
        @unlink($cfg['daten'] . '/sicherungen/' . substr($n, 0, -5) . '.html.txt');
    }
}
