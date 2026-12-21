<?php
/**
 * Inhaltspflege und Anfragen – Einstellungen für diese Website (Elektro Albers)
 * Nur diese Datei wird pro Kunde angepasst. Sie ist über .htaccess gesperrt.
 * Alle Schalter für 'anfrage' sind in Erlebniswerk/Anfrage-Anleitung.md erklärt.
 */
declare(strict_types=1);

if (realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === __FILE__) { http_response_code(404); exit; }

return [
    'name' => 'Elektro Albers',
    'anmelde_text' => 'Hier stellen Sie ein, in welchen Wochen Sie Zeit haben, und beantworten Anfragen.',
    // Passwort-Hash (nicht das Passwort selbst!). Leer = Einrichtungsseite erzeugt ihn.
    'passwort_hash' => '',
    'nur_https' => true,
    'leerlauf_minuten'  => 20,
    'hoechstens_stunden' => 4,
    'fehlversuche'        => 5,
    'fehlversuche_gesamt' => 25,
    'sperre_minuten'      => 15,
    'sicherungen_behalten' => 30,
    'daten' => dirname(__DIR__) . '/daten',
    'seite_ansehen' => '../',
    // Bereiche zum Selbständern (Inhaltspflege). Hier keine, nur Anfragen.
    'bereiche' => [],

    'anfrage' => [
        'aktiv' => true,
        'art' => 'woche',
        'demo_muster' => true,
        'wochen_anzahl' => 10,
        'wochen_ab' => 1,
        'loeschen_tage' => 60,
        'telefon_pflicht' => true,
        'anliegen' => [
            'Steckdosen oder Leitungen',
            'Wallbox',
            'Photovoltaik',
            'E-Check',
            'Zählerschrank',
            'Etwas anderes',
        ],
        'vorhaben_hinweis' => 'zum Beispiel was, wo im Haus, Baujahr der Elektrik',
        'einleitung' => 'Für kleinere Arbeiten und Projekte wählen Sie hier Ihre Wunschwoche. Bei einer Störung rufen Sie bitte direkt an, unser Notdienst ist rund um die Uhr erreichbar.',
        'datenschutz_url' => '../../../datenschutz.html',
        'telefon' => '+490000000000',
        'telefon_anzeige' => '0000 000 000',
        'email_betrieb' => 'auftrag@elektro-albers.example',
        'demo' => true,
        'wochen_seite' => dirname(__DIR__, 2) . '/index.html',
        'mail' => [
            'modus' => 'datei',
            'absender' => 'website@elektro-albers.example',
            'absender_name' => 'Elektro Albers',
            'an_betrieb' => 'auftrag@elektro-albers.example',
            'details_an_betrieb' => true,
            'eingang_an_gast' => false,
        ],
    ],
];
