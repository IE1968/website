<?php
/**
 * Anfrage für eine Wunsch-Kalenderwoche (Handwerk) – Formular. Wird von anfrage-seite.php eingebunden.
 */
declare(strict_types=1);

if (realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === __FILE__) { http_response_code(404); exit; }

$wochen = anf_wochen_liste($a, $db);
$freiAnzahl = count(array_filter($wochen, fn($w) => $w['stand'] !== 'voll'));

$h .= '<form method="post" class="anf-form" action="./" novalidate>'
    . '<input type="hidden" name="t" value="' . e($token) . '">';

[$attr, $fe] = anf_feld_fehler($fehler, 'a-woche');
$h .= '<fieldset class="anf-zeiten" id="wochen"' . ($fe ? ' aria-describedby="a-woche-f"' : '') . '><legend class="anf-h2"><span class="anf-nr" aria-hidden="true">1</span> Wunschwoche</legend>'
    . '<p class="anf-klein anf-oben">In welcher Woche sollen wir anfangen? Ausgebuchte Wochen sind nicht wählbar.</p>' . $fe;
if ($freiAnzahl === 0) {
    $h .= '<p>In den nächsten ' . count($wochen) . ' Wochen sind wir leider ausgebucht. Rufen Sie uns gern an, dann planen wir weiter voraus.</p>';
}
$h .= '<div class="anf-wochen">';
$erste = true;
foreach ($wochen as $kw => $w) {
    $id = $erste ? 'a-woche' : 'a-woche-' . $w['nr'];
    $voll = $w['stand'] === 'voll';
    $h .= '<span class="anf-kw kw-' . e($w['stand']) . '"><input type="radio" name="woche" id="' . $id . '" value="' . e($kw) . '"' . ($werte['woche'] === $kw && !$voll ? ' checked' : '') . ($voll ? ' disabled' : '') . ' required>'
        . '<label for="' . $id . '"><span class="kw-nr">KW ' . $w['nr'] . '</span><span class="kw-dat">' . e($w['montag']->format('d.m.') . '–' . $w['montag']->modify('+4 days')->format('d.m.')) . '</span><span class="kw-stand">' . e(ANF_WOCHE_STAND[$w['stand']]) . '</span></label></span>';
    $erste = false;
}
$h .= '</div></fieldset>';

$h .= '<fieldset class="anf-angaben"><legend class="anf-h2"><span class="anf-nr" aria-hidden="true">2</span> Ihr Vorhaben</legend><div class="anf-felder">';
if ($a['anliegen']) {
    [$attr, $fe] = anf_feld_fehler($fehler, 'a-anliegen');
    $h .= '<p class="anf-feld"><label for="a-anliegen">Worum geht es?</label><select id="a-anliegen" name="anliegen" required' . $attr . '><option value="">Bitte wählen</option>';
    foreach ($a['anliegen'] as $an) {
        $h .= '<option' . ($werte['anliegen'] === $an ? ' selected' : '') . '>' . e($an) . '</option>';
    }
    $h .= '</select>' . $fe . '</p>';
}
[$attr, $fe] = anf_feld_fehler($fehler, 'a-ort');
$h .= '<p class="anf-feld"><label for="a-ort">Postleitzahl und Ort <span class="anf-opt">(wo gearbeitet wird)</span></label><input id="a-ort" name="ort" type="text" autocomplete="postal-code" maxlength="80" required value="' . e($werte['ort']) . '"' . $attr . '>' . $fe . '</p>';
[$attr, $fe] = anf_feld_fehler($fehler, 'a-nachricht');
$h .= '<p class="anf-feld anf-breit"><label for="a-nachricht">Kurz beschrieben <span class="anf-opt">(' . e($a['vorhaben_hinweis'] ?? 'zum Beispiel was, wie groß, wie viele Räume') . ')</span></label><textarea id="a-nachricht" name="nachricht" rows="5" maxlength="1000" required' . $attr . '>' . e($werte['nachricht']) . '</textarea>' . $fe . '</p>';
$h .= '</div></fieldset>';

$h .= '<fieldset class="anf-angaben"><legend class="anf-h2"><span class="anf-nr" aria-hidden="true">3</span> Ihre Kontaktdaten</legend><div class="anf-felder">';
[$attr, $fe] = anf_feld_fehler($fehler, 'a-name');
$h .= '<p class="anf-feld"><label for="a-name">Name</label><input id="a-name" name="name" type="text" autocomplete="name" maxlength="80" required value="' . e($werte['name']) . '"' . $attr . '>' . $fe . '</p>';
[$attr, $fe] = anf_feld_fehler($fehler, 'a-telefon');
$h .= '<p class="anf-feld"><label for="a-telefon">Telefon' . ($a['telefon_pflicht'] ? ' <span class="anf-opt">(für die Terminabsprache)</span>' : ' <span class="anf-opt">(freiwillig)</span>') . '</label><input id="a-telefon" name="telefon" type="tel" autocomplete="tel" inputmode="tel" maxlength="30"' . ($a['telefon_pflicht'] ? ' required' : '') . ' value="' . e($werte['telefon']) . '"' . $attr . '>' . $fe . '</p>';
[$attr, $fe] = anf_feld_fehler($fehler, 'a-email');
$h .= '<p class="anf-feld"><label for="a-email">E-Mail <span class="anf-opt">(dorthin kommt die Antwort)</span></label><input id="a-email" name="email" type="email" autocomplete="email" maxlength="120" required value="' . e($werte['email']) . '"' . $attr . '>' . $fe . '</p>';
$h .= '</div>';
$h .= '<div class="anf-falle" aria-hidden="true"><label for="a-webseite">Bitte dieses Feld leer lassen</label><input id="a-webseite" name="webseite" type="text" tabindex="-1" autocomplete="off"></div>';
if ($a['einwilligung'] !== '') {
    [$attr, $fe] = anf_feld_fehler($fehler, 'a-einwilligung');
    $h .= '<p class="anf-haken"><input type="checkbox" id="a-einwilligung" name="einwilligung" value="1"' . ($werte['einwilligung'] ? ' checked' : '') . $attr . '><label for="a-einwilligung">' . e($a['einwilligung']) . '</label>' . $fe . '</p>';
}
$h .= '<p class="anf-klein anf-ds">Wir nutzen Ihre Angaben nur für diese Anfrage und löschen sie hier spätestens ' . (int)$a['loeschen_tage'] . ' Tage nach der gewünschten Woche. Es werden keine Cookies gesetzt.'
    . ($a['datenschutz_url'] !== '' ? ' <a href="' . e($a['datenschutz_url']) . '">Datenschutzerklärung</a>' : '') . '</p>';
$h .= '</fieldset>';
$h .= '<div class="anf-senden"><button class="anf-btn" type="submit">Anfrage senden</button><p class="anf-klein">Das ist noch keine Buchung. Wir prüfen Ihre Anfrage und sagen Ihnen per E-Mail, ob die Woche klappt.</p></div></form>';
$h .= anf_kontakt_alternativ($a);

anf_ausgabe($a, $rahmen, $T['titel'], $h, $fehler || $allgemein ? 422 : 200);
