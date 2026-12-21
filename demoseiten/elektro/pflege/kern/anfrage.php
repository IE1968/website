<?php
/**
 * Termin- und Tischanfrage – Kern (Erlebniswerk), Stufe 1
 *
 * Ablauf: Der Besucher wählt eine freie Zeit und schickt eine Anfrage. Der Betrieb bestätigt
 * oder lehnt in der Verwaltung (pflege/anfragen.php) ab. Erst eine Bestätigung belegt den Platz.
 * Bestätigung und Absage gehen per E-Mail an den Besucher. Es gibt keine Sofortbuchung.
 *
 * Daten: eine SQLite-Datei im gesperrten Datenordner. Keine fremden Dienste, keine Cookies
 * auf der öffentlichen Seite. Alte Anfragen werden automatisch gelöscht (siehe Einstellungen).
 * Diese Datei muss nicht angepasst werden. Einstellungen stehen in einstellungen.php unter 'anfrage'.
 */
declare(strict_types=1);

if (realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === __FILE__) { http_response_code(404); exit; }

const ANF_WOCHENTAGE = [1 => 'Montag', 2 => 'Dienstag', 3 => 'Mittwoch', 4 => 'Donnerstag', 5 => 'Freitag', 6 => 'Samstag', 7 => 'Sonntag'];
const ANF_WT_KURZ = [1 => 'Mo', 2 => 'Di', 3 => 'Mi', 4 => 'Do', 5 => 'Fr', 6 => 'Sa', 7 => 'So'];
const ANF_STATUS = ['offen' => 'offen', 'bestaetigt' => 'bestätigt', 'abgelehnt' => 'abgelehnt', 'abgesagt' => 'abgesagt'];

/* ---------- Grundlagen ---------- */

if (!function_exists('e')) {
    function e(?string $s): string
    {
        return htmlspecialchars((string)$s, ENT_QUOTES | ENT_SUBSTITUTE | ENT_HTML5, 'UTF-8');
    }
}

/** Einstellungen mit Vorgaben ergänzen. */
function anf_cfg(array $cfg): array
{
    $a = $cfg['anfrage'] ?? [];
    $tisch = ($a['art'] ?? 'termin') === 'tisch';
    $woche = ($a['art'] ?? 'termin') === 'woche';
    $a += [
        'aktiv' => false,
        'art' => 'termin',
        'zeiten' => [],
        'raster_minuten' => 30,
        'dauer_minuten' => $tisch ? 120 : 30,
        'kapazitaet' => 1,
        'personen_max' => 1,
        'vorlauf_stunden' => 2,
        'tage_voraus' => 30,
        'loeschen_tage' => 30,
        'loeschen_abgelehnt_tage' => 7,
        'je_anschluss_pro_stunde' => 3,
        'offen_hoechstens' => 60,
        'telefon_pflicht' => true,
        'nachricht' => $tisch,
        'anliegen' => [],
        'einwilligung' => '',
        'datenschutz_url' => '',
        'telefon' => '',
        'telefon_anzeige' => '',
        'email_betrieb' => '',
        'demo' => false,
        'verwaltung_url' => '',
        // nur Art 'woche' (Handwerk): Wunsch-Kalenderwoche
        'wochen_anzahl' => 10,      // so viele Wochen werden angezeigt
        'wochen_ab' => 1,           // 1 = ab nächster Woche
        'wochen_standard' => 'frei',
        'demo_muster' => false,     // nur Demoseiten: die ersten Wochen als ausgebucht bzw. wenig frei zeigen
        'wochen_seite' => '',       // Seite mit der Markierung PFLEGE:wochen (Anzeige auf der Startseite)
        'ort' => $woche,            // Feld „PLZ und Ort“   // z. B. https://www.da-lucia.de/pflege/anfragen.php (sonst automatisch)
    ];
    $a['mail'] = ($a['mail'] ?? []) + [
        'modus' => 'datei',          // 'mail' = PHP mail(), 'datei' = nur ablegen (Test, Demo)
        'absender' => '',
        'absender_name' => $cfg['name'] ?? '',
        'an_betrieb' => '',
        'details_an_betrieb' => $tisch,
        'eingang_an_gast' => false,
    ];
    $a['texte'] = ($a['texte'] ?? []) + ($tisch
        ? ['einzahl' => 'Tischanfrage', 'mehrzahl' => 'Tischanfragen', 'was' => 'Tisch', 'titel' => 'Tisch anfragen']
        : ($woche
            ? ['einzahl' => 'Anfrage', 'mehrzahl' => 'Anfragen', 'was' => 'Auftrag', 'titel' => 'Wunschwoche anfragen']
            : ['einzahl' => 'Terminanfrage', 'mehrzahl' => 'Terminanfragen', 'was' => 'Termin', 'titel' => 'Termin anfragen']));
    $a['texte'] += ['nach' => $tisch ? 'Ihrem Besuch' : ($woche ? 'der gewünschten Woche' : 'dem Termin')];
    $a['tisch'] = $tisch;
    $a['woche'] = $woche;
    if ($woche) {
        $a['nachricht'] = true;
        $a['kapazitaet'] = PHP_INT_MAX;
    }
    $a['name'] = $cfg['name'] ?? '';
    $a['daten'] = $cfg['daten'];
    return $a;
}

function anf_jetzt(): DateTimeImmutable
{
    return new DateTimeImmutable('now', new DateTimeZone('Europe/Berlin'));
}

function anf_datum(string $ymd): ?DateTimeImmutable
{
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $ymd)) {
        return null;
    }
    $d = DateTimeImmutable::createFromFormat('!Y-m-d', $ymd, new DateTimeZone('Europe/Berlin'));
    return ($d && $d->format('Y-m-d') === $ymd) ? $d : null;
}

function anf_zeit_ok(string $hm): bool
{
    return (bool)preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $hm);
}

/** „Sa, 20.12.2026, 19:00 Uhr“ bzw. lang „Samstag, 20.12.2026, 19:00 Uhr“ */
function anf_wann(string $start, bool $lang = false): string
{
    $d = DateTimeImmutable::createFromFormat('Y-m-d H:i', $start, new DateTimeZone('Europe/Berlin'));
    if (!$d) {
        return $start;
    }
    $n = (int)$d->format('N');
    return ($lang ? ANF_WOCHENTAGE[$n] : ANF_WT_KURZ[$n]) . ', ' . $d->format('d.m.Y') . ', ' . $d->format('H:i') . ' Uhr';
}

function anf_tag_text(DateTimeImmutable $d, bool $lang = true): string
{
    $n = (int)$d->format('N');
    return ($lang ? ANF_WOCHENTAGE[$n] : ANF_WT_KURZ[$n]) . ', ' . $d->format('d.m.');
}

/* ---------- Datenbank ---------- */

function anf_db(array $a): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }
    $datei = $a['daten'] . '/anfragen.sqlite';
    $neu = !is_file($datei);
    $pdo = new PDO('sqlite:' . $datei, null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $pdo->exec('PRAGMA busy_timeout = 5000');
    $pdo->exec('PRAGMA secure_delete = ON');   // gelöschte Daten werden überschrieben
    if ($neu) {
        @chmod($datei, 0640);
    }
    $pdo->exec('CREATE TABLE IF NOT EXISTS anfragen (
        id INTEGER PRIMARY KEY,
        start TEXT NOT NULL,
        personen INTEGER NOT NULL DEFAULT 1,
        name TEXT NOT NULL,
        telefon TEXT NOT NULL DEFAULT "",
        email TEXT NOT NULL DEFAULT "",
        anliegen TEXT NOT NULL DEFAULT "",
        nachricht TEXT NOT NULL DEFAULT "",
        status TEXT NOT NULL DEFAULT "offen",
        quelle TEXT NOT NULL DEFAULT "web",
        erstellt INTEGER NOT NULL,
        entschieden INTEGER
    )');
    $pdo->exec('CREATE INDEX IF NOT EXISTS anfragen_start ON anfragen(start)');
    $spalten = array_column($pdo->query('PRAGMA table_info(anfragen)')->fetchAll(), 'name');
    if (!in_array('ort', $spalten, true)) {
        $pdo->exec('ALTER TABLE anfragen ADD COLUMN ort TEXT NOT NULL DEFAULT ""');
    }
    if (!in_array('fotos', $spalten, true)) {
        $pdo->exec('ALTER TABLE anfragen ADD COLUMN fotos TEXT NOT NULL DEFAULT ""');
    }
    $pdo->exec('CREATE TABLE IF NOT EXISTS wochen (kw TEXT PRIMARY KEY, stand TEXT NOT NULL)');
    $pdo->exec('CREATE TABLE IF NOT EXISTS sperren (
        id INTEGER PRIMARY KEY,
        von TEXT NOT NULL,
        bis TEXT NOT NULL,
        zeit TEXT,
        grund TEXT NOT NULL DEFAULT ""
    )');
    $pdo->exec('CREATE TABLE IF NOT EXISTS drossel (kennung TEXT NOT NULL, zeit INTEGER NOT NULL)');
    $pdo->exec('CREATE TABLE IF NOT EXISTS benutzt (token TEXT PRIMARY KEY, zeit INTEGER NOT NULL)');
    anf_aufraeumen($a, $pdo);
    return $pdo;
}

/** Löschfristen umsetzen. Läuft bei jedem Aufruf, kostet nur ein paar DELETE. */
function anf_aufraeumen(array $a, PDO $db): void
{
    $jetzt = anf_jetzt();
    $grenze = $jetzt->modify('-' . max(1, (int)$a['loeschen_tage']) . ' days')->format('Y-m-d H:i');
    $grenzeAb = time() - max(1, (int)$a['loeschen_abgelehnt_tage']) * 86400;
    $wo = "start < ? OR (status IN ('abgelehnt','abgesagt') AND entschieden < ?)";
    $db->prepare("DELETE FROM anfragen WHERE $wo")->execute([$grenze, $grenzeAb]);
    $db->prepare('DELETE FROM wochen WHERE kw < ?')->execute([$jetzt->format('o-\\WW')]);
    $db->prepare('DELETE FROM sperren WHERE bis < ?')->execute([$jetzt->format('Y-m-d')]);
    $db->prepare('DELETE FROM drossel WHERE zeit < ?')->execute([time() - 86400]);
    $db->prepare('DELETE FROM benutzt WHERE zeit < ?')->execute([time() - 3 * 3600]);
}

/* ---------- Freie Zeiten ---------- */

/** Alle Startzeiten eines Tages laut Wochenplan (ohne Prüfung auf Belegung). */
function anf_raster(array $a, DateTimeImmutable $tag): array
{
    $liste = [];
    $raster = max(5, (int)$a['raster_minuten']);
    foreach ($a['zeiten'][(int)$tag->format('N')] ?? [] as $spanne) {
        [$vh, $vm] = array_map('intval', explode(':', $spanne[0]));
        [$bh, $bm] = array_map('intval', explode(':', $spanne[1]));
        for ($m = $vh * 60 + $vm; $m <= $bh * 60 + $bm; $m += $raster) {
            $liste[] = sprintf('%02d:%02d', intdiv($m, 60), $m % 60);
        }
    }
    return array_values(array_unique($liste));
}

/** Bestätigte Belegung in Personen (bzw. Terminen) für den Zeitraum ab $start mit der eingestellten Dauer. */
function anf_belegt(array $a, PDO $db, string $start, ?int $ohneId = null): int
{
    $dauer = max(5, (int)$a['dauer_minuten']);
    $s = DateTimeImmutable::createFromFormat('Y-m-d H:i', $start, new DateTimeZone('Europe/Berlin'));
    $von = $s->modify("-$dauer minutes")->format('Y-m-d H:i');
    $bis = $s->modify("+$dauer minutes")->format('Y-m-d H:i');
    // Überschneidung: anderer Start liegt echt zwischen (start - dauer) und (start + dauer)
    $sql = "SELECT COALESCE(SUM(personen),0) FROM anfragen WHERE status = 'bestaetigt' AND start > ? AND start < ?" . ($ohneId ? ' AND id <> ?' : '');
    $q = $db->prepare($sql);
    $q->execute($ohneId ? [$von, $bis, $ohneId] : [$von, $bis]);
    return (int)$q->fetchColumn();
}

function anf_gesperrt(PDO $db, string $ymd, ?string $zeit = null): ?string
{
    $q = $db->prepare('SELECT grund, zeit FROM sperren WHERE von <= ? AND bis >= ?');
    $q->execute([$ymd, $ymd]);
    foreach ($q->fetchAll() as $s) {
        if ($s['zeit'] === null || $s['zeit'] === '' || $s['zeit'] === $zeit) {
            return $s['grund'] !== '' ? $s['grund'] : 'gesperrt';
        }
    }
    return null;
}

/** Freie Zeiten eines Tages für $personen: ['19:00' => freie Plätze, …] */
function anf_frei_am(array $a, PDO $db, DateTimeImmutable $tag, int $personen): array
{
    $ymd = $tag->format('Y-m-d');
    $jetzt = anf_jetzt();
    $frueh = $jetzt->modify('+' . (int)round((float)$a['vorlauf_stunden'] * 60) . ' minutes')->format('Y-m-d H:i');
    $spaet = $jetzt->setTime(23, 59)->modify('+' . (int)$a['tage_voraus'] . ' days')->format('Y-m-d H:i');
    if (anf_tag_ganz_gesperrt($db, $ymd)) {
        return [];
    }
    $frei = [];
    foreach (anf_raster($a, $tag) as $hm) {
        $start = "$ymd $hm";
        if ($start < $frueh || $start > $spaet || anf_gesperrt($db, $ymd, $hm) !== null) {
            continue;
        }
        $rest = (int)$a['kapazitaet'] - anf_belegt($a, $db, $start);
        if ($rest >= $personen) {
            $frei[$hm] = $rest;
        }
    }
    return $frei;
}

function anf_tag_ganz_gesperrt(PDO $db, string $ymd): bool
{
    $q = $db->prepare("SELECT 1 FROM sperren WHERE von <= ? AND bis >= ? AND (zeit IS NULL OR zeit = '') LIMIT 1");
    $q->execute([$ymd, $ymd]);
    return (bool)$q->fetchColumn();
}

/** Tage mit mindestens einer freien Zeit: ['2026-12-20' => Anzahl freier Zeiten, …] */
function anf_freie_tage(array $a, PDO $db, int $personen): array
{
    $tage = [];
    $heute = anf_jetzt()->setTime(0, 0);
    for ($i = 0; $i <= (int)$a['tage_voraus']; $i++) {
        $tag = $heute->modify("+$i days");
        $n = count(anf_frei_am($a, $db, $tag, $personen));
        if ($n > 0) {
            $tage[$tag->format('Y-m-d')] = $n;
        }
    }
    return $tage;
}

/* ---------- Schutz der öffentlichen Seite (ohne Cookies) ---------- */

function anf_geheimnis(array $a): string
{
    $datei = $a['daten'] . '/anfrage-schluessel.key';
    if (!is_file($datei)) {
        $k = bin2hex(random_bytes(32));
        if (@file_put_contents($datei, $k, LOCK_EX) === false) {
            throw new RuntimeException('Datenordner nicht beschreibbar.');
        }
        @chmod($datei, 0600);
    }
    return trim((string)file_get_contents($datei));
}

/** Formular-Kennung: Zeitpunkt + Signatur. Schützt vor gefälschten Formularen (CSRF) und einfachen Robotern. */
function anf_token(array $a): string
{
    $t = (string)time();
    return $t . '.' . hash_hmac('sha256', 'anfrage|' . $t, anf_geheimnis($a));
}

/** Gibt '' zurück, wenn alles stimmt, sonst den Grund. */
function anf_token_pruefen(array $a, PDO $db, $token): string
{
    $herkunft = (string)($_SERVER['HTTP_ORIGIN'] ?? '');
    if ($herkunft !== '' && $herkunft !== 'null'
        && strcasecmp((string)parse_url($herkunft, PHP_URL_HOST), (string)preg_replace('/:\d+$/', '', (string)($_SERVER['HTTP_HOST'] ?? ''))) !== 0) {
        return 'herkunft';
    }
    if (!is_string($token) || !preg_match('/^(\d{9,11})\.([0-9a-f]{64})$/', $token, $m)) {
        return 'abgelaufen';
    }
    if (!hash_equals(hash_hmac('sha256', 'anfrage|' . $m[1], anf_geheimnis($a)), $m[2])) {
        return 'abgelaufen';
    }
    $alter = time() - (int)$m[1];
    if ($alter < 3) {
        return 'zu-schnell';
    }
    if ($alter > 2 * 3600) {
        return 'abgelaufen';
    }
    $q = $db->prepare('INSERT OR IGNORE INTO benutzt (token, zeit) VALUES (?, ?)');
    $q->execute([hash('sha256', $token), time()]);
    if ($q->rowCount() === 0) {
        return 'doppelt';
    }
    return '';
}

/** Tageskennung des Anschlusses: nur ein Hash, nie die IP-Adresse selbst. */
function anf_kennung(array $a): string
{
    return substr(hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . '|' . date('Y-m-d') . '|' . anf_geheimnis($a)), 0, 32);
}

function anf_zu_viele(array $a, PDO $db): bool
{
    $q = $db->prepare('SELECT COUNT(*) FROM drossel WHERE kennung = ? AND zeit > ?');
    $q->execute([anf_kennung($a), time() - 3600]);
    if ((int)$q->fetchColumn() >= (int)$a['je_anschluss_pro_stunde']) {
        return true;
    }
    $offen = (int)$db->query("SELECT COUNT(*) FROM anfragen WHERE status = 'offen'")->fetchColumn();
    return $offen >= (int)$a['offen_hoechstens'];
}

/* ---------- Eingaben ---------- */

function anf_text($wert, int $max, bool $mehrzeilig = false): ?string
{
    if (!is_string($wert)) {
        return '';
    }
    if (!mb_check_encoding($wert, 'UTF-8')) {
        return null;
    }
    if ($mehrzeilig) {
        $wert = str_replace(["\r\n", "\r"], "\n", $wert);
        $wert = preg_replace('/[^\P{C}\n]+/u', ' ', $wert) ?? '';
        $wert = preg_replace('/[ \t]+/u', ' ', $wert) ?? '';
        $wert = preg_replace('/\n{3,}/', "\n\n", $wert) ?? '';
    } else {
        $wert = preg_replace('/[\p{C}\p{Zl}\p{Zp}]+/u', ' ', $wert) ?? '';
        $wert = preg_replace('/\s+/u', ' ', $wert) ?? '';
    }
    $wert = trim($wert);
    return mb_strlen($wert, 'UTF-8') > $max ? mb_substr($wert, 0, $max + 1, 'UTF-8') : $wert;
}

/**
 * Prüft eine Anfrage aus dem öffentlichen Formular.
 * Gibt [Daten, Fehler] zurück. Fehler: Feld-ID => Meldung.
 */
function anf_eingaben_pruefen(array $a, PDO $db, array $post): array
{
    $f = [];
    $d = [];

    $d['personen'] = $a['tisch'] ? (int)($post['personen'] ?? 0) : 1;
    if ($d['personen'] < 1 || $d['personen'] > (int)$a['personen_max']) {
        $f['a-personen'] = 'Bitte die Zahl der Personen wählen (1 bis ' . (int)$a['personen_max'] . ').';
    }
    $tag = anf_datum((string)($post['tag'] ?? ''));
    $zeit = (string)($post['zeit'] ?? '');
    if ($a['woche']) {
        $kw = (string)($post['woche'] ?? '');
        $liste = anf_wochen_liste($a, $db);
        if (!isset($liste[$kw])) {
            $f['a-woche'] = 'Bitte eine Wunschwoche wählen.';
            $d['start'] = '';
        } elseif ($liste[$kw]['stand'] === 'voll') {
            $f['a-woche'] = 'Diese Woche ist leider ausgebucht. Bitte wählen Sie eine andere.';
            $d['start'] = '';
        } else {
            $d['start'] = $liste[$kw]['montag']->format('Y-m-d') . ' 00:00';
        }
    } elseif (!$tag) {
        $f['a-tag'] = 'Bitte einen Tag wählen.';
    } elseif (!anf_zeit_ok($zeit)) {
        $f['a-zeit'] = 'Bitte eine Uhrzeit wählen.';
    } elseif (!isset($f['a-personen']) && !array_key_exists($zeit, anf_frei_am($a, $db, $tag, $d['personen']))) {
        $f['a-zeit'] = 'Diese Zeit ist leider nicht mehr frei. Bitte wählen Sie eine andere.';
    }
    if (!$a['woche']) {
        $d['start'] = $tag ? $tag->format('Y-m-d') . ' ' . $zeit : '';
    }

    $name = anf_text($post['name'] ?? '', 80);
    if ($name === null || mb_strlen((string)$name) < 2) {
        $f['a-name'] = 'Bitte Ihren Namen eingeben.';
    } elseif (mb_strlen($name) > 80) {
        $f['a-name'] = 'Der Name darf höchstens 80 Zeichen lang sein.';
    }
    $d['name'] = (string)$name;

    $tel = anf_text($post['telefon'] ?? '', 30) ?? '';
    if ($tel === '') {
        if ($a['telefon_pflicht']) {
            $f['a-telefon'] = 'Bitte eine Telefonnummer für Rückfragen eingeben.';
        }
    } elseif (!preg_match('/^\+?[0-9 ()\/\-]{6,25}$/', $tel)) {
        $f['a-telefon'] = 'Bitte die Telefonnummer nur mit Ziffern eingeben, zum Beispiel 0561 123456.';
    }
    $d['telefon'] = $tel;

    $mail = anf_text($post['email'] ?? '', 120) ?? '';
    if ($mail === '' || mb_strlen($mail) > 120 || !filter_var($mail, FILTER_VALIDATE_EMAIL)) {
        $f['a-email'] = 'Bitte eine gültige E-Mail-Adresse eingeben, zum Beispiel name@beispiel.de. Dorthin schicken wir die Antwort.';
    }
    $d['email'] = $mail;

    $d['anliegen'] = '';
    if ($a['anliegen']) {
        $an = (string)($post['anliegen'] ?? '');
        if (!in_array($an, $a['anliegen'], true)) {
            $f['a-anliegen'] = 'Bitte wählen Sie, worum es geht.';
        } else {
            $d['anliegen'] = $an;
        }
    }

    $d['nachricht'] = '';
    if ($a['nachricht']) {
        $max = $a['woche'] ? 1000 : 300;
        $n = anf_text($post['nachricht'] ?? '', $max, true);
        if ($n === null) {
            $f['a-nachricht'] = 'Der Text enthält ungültige Zeichen.';
        } elseif ($a['woche'] && mb_strlen($n) < 10) {
            $f['a-nachricht'] = 'Bitte beschreiben Sie Ihr Vorhaben in ein, zwei Sätzen.';
        } elseif (mb_strlen($n) > $max) {
            $f['a-nachricht'] = 'Der Text darf höchstens ' . $max . ' Zeichen lang sein.';
        } else {
            $d['nachricht'] = $n;
        }
    }

    $d['ort'] = '';
    if ($a['ort']) {
        $o = anf_text($post['ort'] ?? '', 80) ?? '';
        if (!preg_match('/^\d{5}\s+\S/u', $o)) {
            $f['a-ort'] = 'Bitte Postleitzahl und Ort eingeben, zum Beispiel 93049 Regensburg.';
        } elseif (mb_strlen($o) > 80) {
            $f['a-ort'] = 'Bitte höchstens 80 Zeichen.';
        }
        $d['ort'] = $o;
    }
    $d['fotos'] = '';

    if ($a['einwilligung'] !== '' && empty($post['einwilligung'])) {
        $f['a-einwilligung'] = 'Bitte bestätigen Sie die Einwilligung. Ohne sie können wir die Anfrage nicht annehmen. Sie können uns auch anrufen.';
    }
    return [$d, $f];
}

function anf_speichern(PDO $db, array $d, string $quelle = 'web', string $status = 'offen'): int
{
    $q = $db->prepare('INSERT INTO anfragen (start, personen, name, telefon, email, anliegen, nachricht, ort, fotos, status, quelle, erstellt, entschieden) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)');
    $q->execute([$d['start'], $d['personen'], $d['name'], $d['telefon'], $d['email'], $d['anliegen'], $d['nachricht'], $d['ort'] ?? '', $d['fotos'] ?? '', $status, $quelle, time(), $status === 'offen' ? null : time()]);
    return (int)$db->lastInsertId();
}

/* ---------- Entscheidungen des Betriebs ---------- */

/**
 * Bestätigt eine offene Anfrage. Prüft in einer gesperrten Transaktion, ob der Platz noch frei ist,
 * damit es keine Doppelbelegung gibt. Gibt die Anfrage zurück oder wirft RuntimeException.
 */
function anf_bestaetigen(array $a, PDO $db, int $id): array
{
    $db->exec('BEGIN IMMEDIATE');
    try {
        $r = anf_holen($db, $id);
        if (!$r || $r['status'] !== 'offen') {
            throw new RuntimeException('Diese Anfrage ist nicht mehr offen.');
        }
        $rest = (int)$a['kapazitaet'] - anf_belegt($a, $db, $r['start'], $id);
        if ($rest < (int)$r['personen']) {
            throw new RuntimeException($a['tisch']
                ? 'Zu dieser Zeit sind nur noch ' . max(0, $rest) . ' Plätze frei. Bitte lehnen Sie ab und schlagen Sie eine andere Zeit vor.'
                : 'Diese Zeit ist schon vergeben. Bitte lehnen Sie ab und schlagen Sie eine andere Zeit vor.');
        }
        $db->prepare("UPDATE anfragen SET status = 'bestaetigt', entschieden = ? WHERE id = ? AND status = 'offen'")->execute([time(), $id]);
        $db->exec('COMMIT');
    } catch (Throwable $t) {
        $db->exec('ROLLBACK');
        throw $t;
    }
    $r['status'] = 'bestaetigt';
    return $r;
}

/** Ablehnen (offen) oder absagen (bestätigt). */
function anf_ablehnen(PDO $db, int $id, string $von): array
{
    $r = anf_holen($db, $id);
    if (!$r || $r['status'] !== $von) {
        throw new RuntimeException('Diese Anfrage wurde inzwischen schon bearbeitet.');
    }
    $neu = $von === 'offen' ? 'abgelehnt' : 'abgesagt';
    $db->prepare('UPDATE anfragen SET status = ?, entschieden = ? WHERE id = ? AND status = ?')->execute([$neu, time(), $id, $von]);
    $r['status'] = $neu;
    return $r;
}

function anf_holen(PDO $db, int $id): ?array
{
    $q = $db->prepare('SELECT * FROM anfragen WHERE id = ?');
    $q->execute([$id]);
    $r = $q->fetch();
    return $r ?: null;
}

/* ---------- E-Mail ---------- */

function anf_mail_ok(string $adresse): bool
{
    return $adresse !== '' && !preg_match('/[\r\n]/', $adresse) && filter_var($adresse, FILTER_VALIDATE_EMAIL) !== false;
}

/** Schickt eine Text-E-Mail (UTF-8). Im Modus 'datei' wird sie nur in daten/mails/ abgelegt. */
function anf_mail(array $a, string $an, string $betreff, string $text, string $antwortAn = ''): bool
{
    if (!anf_mail_ok($an)) {
        return false;
    }
    $m = $a['mail'];
    $absender = anf_mail_ok($m['absender']) ? $m['absender'] : '';
    $name = trim((string)preg_replace('/[\r\n"]+/', ' ', (string)$m['absender_name']));
    $kopf = [
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: 8bit',
        'Auto-Submitted: auto-generated',
    ];
    if ($absender !== '') {
        $kopf[] = 'From: ' . ($name !== '' ? mb_encode_mimeheader($name, 'UTF-8', 'Q') . ' ' : '') . '<' . $absender . '>';
    }
    if (anf_mail_ok($antwortAn)) {
        $kopf[] = 'Reply-To: ' . $antwortAn;
    }
    $betreffK = mb_encode_mimeheader($betreff, 'UTF-8', 'Q');
    $text = str_replace(["\r\n", "\r"], "\n", $text);
    if ($m['modus'] === 'mail') {
        return mail($an, $betreffK, str_replace("\n", "\r\n", $text), implode("\r\n", $kopf), $absender !== '' ? '-f' . $absender : '');
    }
    $ordner = $a['daten'] . '/mails';
    if (!is_dir($ordner)) {
        @mkdir($ordner, 0750);
    }
    $inhalt = "To: $an\nSubject: $betreffK\n" . implode("\n", $kopf) . "\n\n" . $text . "\n";
    return file_put_contents($ordner . '/' . date('Ymd-His') . '-' . bin2hex(random_bytes(3)) . '.eml', $inhalt, LOCK_EX) !== false;
}

function anf_gruss(array $a): string
{
    $s = "\n\nViele Grüße\n" . $a['name'];
    if ($a['telefon_anzeige'] !== '') {
        $s .= "\nTelefon " . $a['telefon_anzeige'];
    }
    $s .= "\n\nIhre Angaben nutzen wir nur für diese " . $a['texte']['einzahl'] . '. Wir löschen sie spätestens '
        . (int)$a['loeschen_tage'] . ' Tage nach ' . $a['texte']['nach'] . '.';
    if (preg_match('#^https://#', $a['datenschutz_url'])) {
        $s .= "\nDatenschutz: " . $a['datenschutz_url'];
    }
    return $s;
}

function anf_umfang(array $a, array $r): string
{
    return anf_wann_a($a, $r['start'], true) . ($a['tisch'] ? ', ' . (int)$r['personen'] . ((int)$r['personen'] === 1 ? ' Person' : ' Personen') : '');
}

function anf_mail_gast(array $a, array $r, string $art, string $nachricht = ''): bool
{
    $was = $a['texte']['was'];
    $antwort = $a['email_betrieb'];
    $hallo = 'Guten Tag ' . $r['name'] . ",\n\n";
    $zusatz = $nachricht !== '' ? "\n\nNachricht von uns:\n" . $nachricht : '';
    if ($a['woche']) {
        $kw = anf_wann_a($a, $r['start'], true);
        $tel = $a['telefon_anzeige'] !== '' ? ' unter ' . $a['telefon_anzeige'] : '';
        switch ($art) {
            case 'bestaetigt':
                $betreff = 'Zusage für ' . anf_wann_a($a, $r['start']);
                $text = $hallo . 'gute Nachricht: In der ' . $kw . " haben wir Zeit für Ihr Vorhaben.\n\nWir rufen Sie in den nächsten Tagen an und stimmen den genauen Tag mit Ihnen ab. Falls noch etwas zu klären ist, bevor wir anfangen, sprechen wir es dabei an." . $zusatz;
                break;
            case 'abgelehnt':
                $betreff = 'Ihre Anfrage für ' . anf_wann_a($a, $r['start']);
                $text = $hallo . 'vielen Dank für Ihre Anfrage für die ' . $kw . ".\n\nLeider können wir diese Woche nicht zusagen." . $zusatz . "\n\nGern finden wir eine andere Woche. Rufen Sie uns an$tel oder antworten Sie auf diese E-Mail.";
                break;
            case 'abgesagt':
                $betreff = 'Änderung: ' . anf_wann_a($a, $r['start']);
                $text = $hallo . 'leider können wir die ' . $kw . ' doch nicht halten. Bitte entschuldigen Sie.' . $zusatz . "\n\nWir melden uns mit einem neuen Vorschlag. Sie erreichen uns auch selbst$tel.";
                break;
            default:
                $betreff = 'Ihre Anfrage ist eingegangen';
                $text = $hallo . 'Ihre Anfrage für die ' . $kw . " ist bei uns eingegangen.\n\nDas ist noch keine Zusage. Wir sehen sie uns an und melden uns.";
        }
        return anf_mail($a, $r['email'], $betreff, $text . anf_gruss($a), $antwort);
    }
    switch ($art) {
        case 'bestaetigt':
            $betreff = 'Bestätigt: ' . ($a['tisch'] ? 'Ihr Tisch am ' : 'Ihr Termin am ') . anf_wann_a($a, $r['start']);
            $text = $hallo . 'wir bestätigen Ihre ' . $a['texte']['einzahl'] . ":\n\n" . anf_umfang($a, $r) . $zusatz
                . "\n\nWenn Sie nicht kommen können, sagen Sie bitte kurz ab, am besten per Telefon oder als Antwort auf diese E-Mail.";
            break;
        case 'abgelehnt':
            $betreff = 'Ihre ' . $a['texte']['einzahl'] . ' für ' . anf_wann_a($a, $r['start']);
            $text = $hallo . 'vielen Dank für Ihre ' . $a['texte']['einzahl'] . ' (' . anf_umfang($a, $r) . ").\n\n"
                . 'Leider können wir diese Zeit nicht bestätigen.' . $zusatz
                . "\n\nGern finden wir eine andere Zeit. Rufen Sie uns an oder antworten Sie auf diese E-Mail.";
            break;
        case 'abgesagt':
            $betreff = 'Abgesagt: ' . ($a['tisch'] ? 'Ihr Tisch am ' : 'Ihr Termin am ') . anf_wann_a($a, $r['start']);
            $text = $hallo . 'leider müssen wir Ihren ' . $was . ' absagen (' . anf_umfang($a, $r) . '). Bitte entschuldigen Sie.' . $zusatz
                . "\n\nGern finden wir eine andere Zeit. Rufen Sie uns an oder antworten Sie auf diese E-Mail.";
            break;
        default: // eingang
            $betreff = 'Ihre ' . $a['texte']['einzahl'] . ' ist eingegangen';
            $text = $hallo . 'Ihre ' . $a['texte']['einzahl'] . ' ist bei uns eingegangen:' . "\n\n" . anf_umfang($a, $r)
                . "\n\nDas ist noch keine Zusage. Wir prüfen die Anfrage und schicken Ihnen eine Bestätigung oder rufen Sie an.";
    }
    return anf_mail($a, $r['email'], $betreff, $text . anf_gruss($a), $antwort);
}

function anf_mail_betrieb(array $a, array $r, string $verwaltungUrl): bool
{
    $an = $a['mail']['an_betrieb'];
    $betreff = ($a['woche'] ? 'Neue Anfrage: ' : 'Neue ' . $a['texte']['einzahl'] . ': ') . anf_wann_a($a, $r['start']) . ($a['tisch'] ? ', ' . (int)$r['personen'] . ' P.' : '');
    $text = 'Es ist eine neue ' . $a['texte']['einzahl'] . " über die Website eingegangen.\n\n";
    if ($a['mail']['details_an_betrieb']) {
        $text .= anf_umfang($a, $r) . "\nName: " . $r['name'] . "\nTelefon: " . $r['telefon'] . "\nE-Mail: " . $r['email']
            . (($r['ort'] ?? '') !== '' ? "\nOrt: " . $r['ort'] : '')
            . ($r['anliegen'] !== '' ? "\nArt: " . $r['anliegen'] : '')
            . ($r['nachricht'] !== '' ? "\n" . ($a['woche'] ? 'Vorhaben' : 'Nachricht') . ': ' . $r['nachricht'] : '') . "\n\n";
    } else {
        $text .= "Aus Datenschutzgründen stehen die Angaben nur in der Verwaltung.\n\n";
    }
    $text .= "Bitte bestätigen oder ablehnen:\n" . $verwaltungUrl . ($a['woche'] ? "\n\nDer Kunde bekommt erst nach Ihrer Zusage Bescheid." : ($a['tisch'] ? "\n\nDer Platz ist erst nach Ihrer Bestätigung belegt." : "\n\nDer Termin ist erst nach Ihrer Bestätigung belegt."));
    return anf_mail($a, $an, $betreff, $text, $a['mail']['details_an_betrieb'] ? $r['email'] : '');
}

/** Absolute Adresse der Verwaltung, ausgehend von der öffentlichen Seite (…/anfrage/ → …/pflege/anfragen.php). */
function anf_verwaltung_url(array $a): string
{
    if (!empty($a['verwaltung_url'])) {
        return (string)$a['verwaltung_url'];
    }
    $https = (!empty($_SERVER['HTTPS']) && strtolower((string)$_SERVER['HTTPS']) !== 'off') || strtolower((string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https';
    $host = preg_replace('/[^A-Za-z0-9.\-:\[\]]/', '', (string)($_SERVER['HTTP_HOST'] ?? 'localhost'));
    $pfad = rtrim(str_replace('\\', '/', dirname(dirname($_SERVER['SCRIPT_NAME'] ?? '/x/x'))), '/');
    return ($https ? 'https' : 'http') . '://' . $host . $pfad . '/pflege/anfragen.php';
}

/* ---------- Art 'woche': Wunsch-Kalenderwoche für Handwerksbetriebe ---------- */

const ANF_WOCHE_STAND = ['frei' => 'frei', 'wenig' => 'wenig frei', 'voll' => 'ausgebucht'];

/** Datum mit Uhrzeit, bei Art 'woche' als Kalenderwoche. */
function anf_wann_a(array $a, string $start, bool $lang = false): string
{
    if (empty($a['woche'])) {
        return anf_wann($start, $lang);
    }
    $d = DateTimeImmutable::createFromFormat('Y-m-d H:i', $start, new DateTimeZone('Europe/Berlin'));
    return $d ? anf_kw_text($d, $lang) : $start;
}

/** „KW 3 (12.–16.01.2027)“ */
function anf_kw_text(DateTimeImmutable $montag, bool $mitJahr = true): string
{
    $fr = $montag->modify('+4 days');
    return 'KW ' . (int)$montag->format('W') . ' (' . $montag->format('d.m.') . '–' . $fr->format($mitJahr ? 'd.m.Y' : 'd.m.') . ')';
}

/** Die angezeigten Wochen: ['2027-W03' => ['montag' => …, 'nr' => 3, 'stand' => 'frei'|'wenig'|'voll'], …] */
function anf_wochen_liste(array $a, PDO $db): array
{
    $stand = $db->query('SELECT kw, stand FROM wochen')->fetchAll(PDO::FETCH_KEY_PAIR);
    $montag = anf_jetzt()->setTime(0, 0)->modify('monday this week')->modify('+' . (int)$a['wochen_ab'] . ' weeks');
    $liste = [];
    for ($i = 0; $i < max(1, (int)$a['wochen_anzahl']); $i++) {
        $m = $montag->modify("+$i weeks");
        $kw = $m->format('o-\WW');
        $st = $stand[$kw] ?? (!empty($a['demo_muster']) ? (['voll', 'voll', 'wenig', 'frei', 'wenig'][$i] ?? 'frei') : $a['wochen_standard']);
        $liste[$kw] = ['montag' => $m, 'nr' => (int)$m->format('W'), 'stand' => isset(ANF_WOCHE_STAND[$st]) ? $st : 'frei'];
    }
    return $liste;
}

/** HTML der Wochenanzeige für die Startseite (zwischen den Markierungen PFLEGE:wochen). */
function anf_wochen_html(array $a, PDO $db, string $link = 'anfrage/'): string
{
    $liste = anf_wochen_liste($a, $db);
    $h = '    <ol class="kw-liste" data-erste="' . e((string)array_key_first($liste)) . '">' . "\n";
    foreach ($liste as $kw => $w) {
        $h .= '      <li class="kw kw-' . e($w['stand']) . '"><span class="kw-nr">KW ' . $w['nr'] . '</span><span class="kw-dat">'
            . e($w['montag']->format('d.m.') . '–' . $w['montag']->modify('+4 days')->format('d.m.')) . '</span><span class="kw-stand">' . e(ANF_WOCHE_STAND[$w['stand']]) . "</span></li>\n";
    }
    $h .= "    </ol>\n";
    $h .= '    <p class="kw-info">Stand: ' . e(anf_jetzt()->format('d.m.Y')) . '. „Frei“ heißt: In dieser Woche können wir voraussichtlich anfangen. Verbindlich ist erst unsere Zusage.</p>' . "\n";
    $h .= '    <p class="kw-los"><a class="kw-knopf" href="' . e($link) . '">Wunschwoche anfragen</a></p>' . "\n";
    return $h;
}

/**
 * Schreibt die Wochenanzeige in die Startseite, wenn sie veraltet ist oder $erzwingen gilt.
 * Braucht seite_einsetzen() und atomar_schreiben() aus kern.php. Fehler werden still ignoriert
 * (die Anfrage-Seite selbst ist immer aktuell).
 */
function anf_wochen_seite_aktualisieren(array $a, PDO $db, bool $erzwingen = false): bool
{
    $seite = (string)$a['wochen_seite'];
    if ($seite === '' || !is_file($seite) || !function_exists('seite_einsetzen')) {
        return false;
    }
    $html = (string)file_get_contents($seite);
    $erste = (string)array_key_first(anf_wochen_liste($a, $db));
    if (!$erzwingen && strpos($html, 'data-erste="' . $erste . '"') !== false) {
        return true;
    }
    try {
        $neu = seite_einsetzen($html, 'wochen', anf_wochen_html($a, $db));
        if ($neu !== $html) {
            atomar_schreiben($seite, $neu);
        }
        return true;
    } catch (Throwable $t) {
        return false;
    }
}

