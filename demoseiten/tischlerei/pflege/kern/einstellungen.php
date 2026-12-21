<?php
/**
 * Inhaltspflege und Anfragen – Einstellungen für diese Website (Tischlerei Brandt)
 * Nur diese Datei wird pro Kunde angepasst. Sie ist über .htaccess gesperrt.
 * Alle Schalter für 'anfrage' sind in Erlebniswerk/Anfrage-Anleitung.md erklärt.
 */
declare(strict_types=1);

if (realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === __FILE__) { http_response_code(404); exit; }

return [
    'name' => 'Tischlerei Brandt',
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
            'Möbel nach Maß',
            'Einbauschrank',
            'Küche',
            'Treppe',
            'Fenster oder Türen',
            'Reparatur',
            'Etwas anderes',
        ],
        'vorhaben_hinweis' => 'zum Beispiel was, ungefähre Maße, Holzwunsch',
        'einleitung' => 'Wählen Sie die Woche, in der wir zum Aufmaß kommen oder mit Ihrem Projekt anfangen sollen. Wir melden uns mit einer Zusage oder einem anderen Vorschlag.',
        'datenschutz_url' => '../../../datenschutz.html',
        'telefon' => '+490000000000',
        'telefon_anzeige' => '0000 000 000',
        'email_betrieb' => 'auftrag@brandt.example',
        'demo' => true,
        'wochen_seite' => dirname(__DIR__, 2) . '/index.html',
        'mail' => [
            'modus' => 'datei',
            'absender' => 'website@brandt.example',
            'absender_name' => 'Tischlerei Brandt',
            'an_betrieb' => 'auftrag@brandt.example',
            'details_an_betrieb' => true,
            'eingang_an_gast' => false,
        ],
    ],
];
