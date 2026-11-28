# Wisselwerk

Opstelling, aanwezigheid en eerlijke wissels voor je voetbalteam.

- **Opstelling**: wie het vaakst traint, wordt eerst opgesteld. Posities, pluspunten en voorkeursvoet bepalen wie waar speelt.
- **Wedstrijdmodus**: klok over 2×45 minuten, een wisselplan voor 22', de rust en 67' met eerlijke speeltijd, en blessures of rode kaarten met één tik.
- **Aanwezigheid** per week, plus *Kom je zondag?*: spelers melden zich zelf af.
- **Accounts per persoon**: inloggen met een code per e-mail. Trainers passen aan, spelers kijken mee. Eén club kan meerdere teams hebben.
- Werkt als **app op je telefoon** en ook zonder internet.

## Zo zit het in elkaar

| Bestand | Wat |
|---|---|
| `index.html` | opmaak en schermen |
| `boot.js` | inloggen, teamkeuze, opslag in Supabase (live), ledenbeheer |
| `app.js` | de app zelf (opstelling, aanwezigheid, wedstrijdmodus, kennisbank) |
| `config.js` | Supabase-adres en publieke sleutel |
| `sw.js`, `manifest.webmanifest`, `icons/` | app op het beginscherm en offline gebruik |
| `supabase/schema.sql` | database en beveiligingsregels |
| `vercel.json` | beveiligingsheaders (CSP en dergelijke) |

Geen build-stap nodig: het zijn gewone bestanden.

## Beveiliging

Wie wat mag, regelt de database met Row Level Security. Een aangepaste app kan daar niet omheen.

| | Clubbeheerder | Trainer | Speler | Niet in het team |
|---|---|---|---|---|
| Opstelling, aanwezigheid en selectie zien | ✓ | ✓ | ✓ | – |
| Aanpassen | ✓ | ✓ | – | – |
| Boetepot | ✓ | ✓ | – | – |
| E-mailadressen van leden | ✓ | ✓ | alleen eigen | – |
| Zich afmelden voor zondag | ✓ | ✓ | alleen zichzelf | – |
| Teams aanmaken | ✓ | – | – | – |

De `publishable key` in `config.js` mag openbaar zijn. Hij geeft alleen toegang tot wat de regels hierboven toestaan.

## Eenmalig instellen

1. **Supabase → SQL Editor**: draai `supabase/schema.sql` (al gedaan voor AFC IJburg).
2. **Supabase → Authentication → URL Configuration**:
   - *Site URL*: het adres van de app, bijv. `https://wisselwerk.vercel.app`
   - *Redirect URLs*: hetzelfde adres, met `/**` erachter
3. **Supabase → Authentication → Emails → SMTP**: een eigen mailserver, bijvoorbeeld Gmail met een app-wachtwoord. Zonder eigen mailserver krijgen alleen leden van je Supabase-team een mail.
4. **Supabase → Authentication → Emails → Templates → Magic Link**: zet de code in de mail, zodat inloggen ook werkt in de app op het beginscherm:
   ```html
   <h2>Inloggen bij Wisselwerk</h2>
   <p>Je inlogcode is: <strong style="font-size:24px;letter-spacing:4px">{{ .Token }}</strong></p>
   <p>Of tik op deze link op hetzelfde apparaat: <a href="{{ .ConfirmationURL }}">inloggen</a></p>
   ```
5. **Vercel → Add New → Project**: importeer deze repository en klik op Deploy. Instellingen zijn niet nodig.

## Lokaal draaien

```bash
npx serve .
```
