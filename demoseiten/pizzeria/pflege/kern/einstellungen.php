<?php
/**
 * Inhaltspflege – Einstellungen für diese Website
 * Nur diese Datei wird pro Kunde angepasst. Sie ist über .htaccess gesperrt.
 */
declare(strict_types=1);

if (realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === __FILE__) { http_response_code(404); exit; }

return [
    // Name, der oben in der Bearbeitung steht
    'name' => 'Pizzeria Da Lucia',

    // Text auf der Anmeldeseite
    'anmelde_text' => 'Hier ändern Sie Speisekarte und Öffnungszeiten und beantworten Tischanfragen.',

    // Passwort-Hash (nicht das Passwort selbst!). Leer = Einrichtung: Die Bearbeitungsseite
    // zeigt dann ein Formular, das den Hash erzeugt. Den Hash hier zwischen die Hochkommas kopieren.
    'passwort_hash' => '',

    // Bearbeitung nur über HTTPS (auf dem eigenen Rechner unter localhost ist auch HTTP erlaubt)
    'nur_https' => true,

    // Abmeldung nach so vielen Minuten ohne Aktion bzw. spätestens nach so vielen Stunden
    'leerlauf_minuten'  => 20,
    'hoechstens_stunden' => 4,

    // Sperre: nach 5 falschen Passwörtern von einem Anschluss 15 Minuten gesperrt;
    // nach 25 Fehlversuchen insgesamt innerhalb von 15 Minuten ist die Anmeldung für alle 15 Minuten gesperrt
    'fehlversuche'        => 5,
    'fehlversuche_gesamt' => 25,
    'sperre_minuten'      => 15,

    // So viele frühere Fassungen je Bereich werden aufbewahrt
    'sicherungen_behalten' => 30,

    // Ordner für Inhalte, Sicherungen und Sperrdatei. Besser außerhalb des Web-Ordners,
    // z. B. dirname(__DIR__, 5) . '/pflege-daten' – dann ist er auch ohne .htaccess geschützt.
    'daten' => dirname(__DIR__) . '/daten',

    // Adresse der Seite für „Seite ansehen“ (relativ zur Bearbeitungsseite)
    'seite_ansehen' => '../',

    // Die Bereiche, die der Kunde ändern darf. Jeder Bereich braucht in der Seite die Markierungen
    //   <!-- PFLEGE:schluessel ANFANG … -->  und  <!-- PFLEGE:schluessel ENDE -->
    // Feldtypen: text (eine Zeile), langtext (Absatz), preis, haken (Ja/Nein)
    'bereiche' => [
        'speisekarte' => [
            'titel'     => 'Speisekarte',
            'hilfe'     => 'Gerichte ändern, hinzufügen, entfernen oder verschieben. Preise bitte als Zahl, zum Beispiel 9,50.',
            'seite'     => dirname(__DIR__, 2) . '/index.html',
            'anker'     => '#karte',
            'vorlage'   => 'speisekarte',
            'gruppen'   => true,          // Abschnitte wie Pizze, Pasta, Dolci
            'max_gruppen'   => 12,
            'max_eintraege' => 120,
            'kopf' => [
                'hinweis' => ['label' => 'Hinweis unter der Überschrift', 'typ' => 'text', 'max' => 160],
            ],
            'felder' => [
                'name'    => ['label' => 'Gericht', 'typ' => 'text', 'max' => 50, 'pflicht' => true],
                'zutaten' => ['label' => 'Zutaten', 'typ' => 'text', 'max' => 110],
                'preis'   => ['label' => 'Preis in Euro', 'typ' => 'preis', 'pflicht' => true],
                'vegan'   => ['label' => 'vegan', 'typ' => 'haken'],
            ],
        ],
        'zeiten' => [
            'titel'     => 'Öffnungszeiten',
            'hilfe'     => 'Eine Zeile je Tag oder Tagesgruppe. Zum Beispiel: Dienstag bis Freitag · 11:30 bis 14:00 Uhr.',
            'seite'     => dirname(__DIR__, 2) . '/index.html',
            'anker'     => '#zeiten',
            'vorlage'   => 'zeiten',
            'gruppen'   => false,
            'max_eintraege' => 14,
            'felder' => [
                'tage' => ['label' => 'Tage', 'typ' => 'text', 'max' => 40, 'pflicht' => true],
                'zeit' => ['label' => 'Zeiten', 'typ' => 'text', 'max' => 80, 'pflicht' => true],
            ],
        ],
        /* Beispiel für eine Seite mit Neuigkeiten (Vorlage vorlage_aktuelles in vorlagen.php):
        'aktuelles' => [
            'titel'   => 'Aktuelles',
            'seite'   => dirname(__DIR__, 2) . '/index.html',
            'vorlage' => 'aktuelles',
            'gruppen' => false,
            'max_eintraege' => 10,
            'felder' => [
                'titel' => ['label' => 'Überschrift', 'typ' => 'text', 'max' => 80, 'pflicht' => true],
                'datum' => ['label' => 'Datum', 'typ' => 'text', 'max' => 30],
                'text'  => ['label' => 'Text', 'typ' => 'langtext', 'max' => 600, 'pflicht' => true],
            ],
        ],
        */
    ],
    /* ---------- Tischanfrage (Stufe 1: Anfrage, der Betrieb bestätigt) ----------
       Ausführlich erklärt in Erlebniswerk/Anfrage-Anleitung.md. Ausschalten: 'aktiv' => false. */
    'anfrage' => [
        'aktiv' => true,
        'art'   => 'tisch',            // 'tisch' (mit Personenzahl) oder 'termin' (eine Person, ein Termin)

        // Ab wann kann man anfragen? Wochentag (1 = Montag … 7 = Sonntag) => Spannen [erste, letzte Startzeit]
        'zeiten' => [
            2 => [['11:30', '13:00'], ['17:30', '20:30']],
            3 => [['11:30', '13:00'], ['17:30', '20:30']],
            4 => [['11:30', '13:00'], ['17:30', '20:30']],
            5 => [['11:30', '13:00'], ['17:30', '20:30']],
            6 => [['17:00', '21:00']],
            7 => [['17:00', '21:00']],
        ],
        'raster_minuten'  => 30,       // Abstand der wählbaren Zeiten
        'dauer_minuten'   => 120,      // so lange gilt ein Tisch als belegt
        'kapazitaet'      => 32,       // Plätze, die über Anfragen und Einträge höchstens belegt werden
        'personen_max'    => 8,        // größere Gruppen bitte telefonisch
        'gruppen_hinweis' => 'Ab 9 Personen rufen Sie uns bitte an, dann planen wir gemeinsam.',
        'vorlauf_stunden' => 2,        // frühestens so viele Stunden im Voraus
        'tage_voraus'     => 30,       // höchstens so viele Tage im Voraus

        // Datensparsamkeit
        'loeschen_tage'           => 30,   // alle Angaben so viele Tage nach dem Besuch löschen
        'loeschen_abgelehnt_tage' => 7,    // abgelehnte und abgesagte Anfragen früher löschen
        'nachricht'      => true,          // freiwilliges Feld „Nachricht“ (Kinderstuhl, draußen …)
        'telefon_pflicht' => true,
        'einwilligung'   => '',            // leer = keine Einwilligung nötig (Anfrage zur Vertragsanbahnung)
        'datenschutz_url' => '../../../datenschutz.html',

        // Schutz vor Missbrauch
        'je_anschluss_pro_stunde' => 3,
        'offen_hoechstens'        => 60,

        // Kontakt als Alternative und für Antworten
        'telefon'         => '+490000000000',
        'telefon_anzeige' => '0000 000 000',
        'email_betrieb'   => 'tisch@da-lucia.example',
        'antwortzeit'     => 'Während der Öffnungszeiten antworten wir meist innerhalb einer Stunde.',

        'mail' => [
            'modus'              => 'datei',    // 'mail' auf dem echten Hosting; 'datei' legt E-Mails nur in daten/mails/ ab (Demo, Test)
            'absender'           => 'website@da-lucia.example',  // Adresse der eigenen Domain, sonst landen E-Mails im Spam
            'absender_name'      => 'Pizzeria Da Lucia',
            'an_betrieb'         => 'tisch@da-lucia.example',
            'details_an_betrieb' => true,       // Name und Telefon in der Hinweis-E-Mail an den Betrieb
            'eingang_an_gast'    => false,      // zusätzliche Eingangs-E-Mail an den Gast (aus: schützt vor Missbrauch)
        ],
        'demo' => true,                // Demoseite: Hinweis „keine echten Daten“
    ],
];
