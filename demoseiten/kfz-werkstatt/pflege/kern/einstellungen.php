<?php
/**
 * Inhaltspflege und Anfragen – Einstellungen für diese Website (Kfz-Meisterbetrieb Demir)
 * Nur diese Datei wird pro Kunde angepasst. Sie ist über .htaccess gesperrt.
 * Alle Schalter für 'anfrage' sind in Erlebniswerk/Anfrage-Anleitung.md erklärt.
 */
declare(strict_types=1);

if (realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === __FILE__) { http_response_code(404); exit; }

return [
    'name' => 'Kfz-Meisterbetrieb Demir',
    'anmelde_text' => 'Hier beantworten Sie Werkstatt-Anfragen und sperren Zeiten.',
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
        'art' => 'termin',
        'zeiten' => [
            1 => [['07:30', '09:00']],
            2 => [['07:30', '09:00']],
            3 => [['07:30', '09:00']],
            4 => [['07:30', '09:00']],
            5 => [['07:30', '09:00']],
        ],
        'raster_minuten' => 15,
        'dauer_minuten' => 15,
        'kapazitaet' => 2,
        'vorlauf_stunden' => 20,
        'tage_voraus' => 30,
        'loeschen_tage' => 30,
        'nachricht' => true,
        'nachricht_label' => 'Fahrzeug und Anliegen',
        'nachricht_hinweis' => 'freiwillig, z. B. VW Golf 2017, quietscht beim Bremsen',
        'telefon_pflicht' => true,
        'anliegen' => [
            'Inspektion',
            'Ölwechsel',
            'Bremsen',
            'HU/AU',
            'Reifenwechsel',
            'Klimaservice',
            'Fehler oder Störung',
        ],
        'texte' => [
            'einzahl' => 'Terminanfrage',
            'mehrzahl' => 'Terminanfragen',
            'was' => 'Termin',
            'titel' => 'Werkstatttermin anfragen',
        ],
        'einleitung' => 'Wählen Sie, wann Sie Ihr Auto bringen möchten. Wir bestätigen den Termin per E-Mail. Erst dann ist er für Sie reserviert.',
        'antwortzeit' => 'Werktags antworten wir meist am selben Tag.',
        'datenschutz_url' => '../../../datenschutz.html',
        'telefon' => '+490000000000',
        'telefon_anzeige' => '0000 000 000',
        'email_betrieb' => 'werkstatt@demir.example',
        'demo' => true,
        'mail' => [
            'modus' => 'datei',
            'absender' => 'website@demir.example',
            'absender_name' => 'Kfz-Meisterbetrieb Demir',
            'an_betrieb' => 'werkstatt@demir.example',
            'details_an_betrieb' => true,
            'eingang_an_gast' => false,
        ],
    ],
];
