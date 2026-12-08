const {z}=require('./schemas');
const browserSource=z.object({
 kind:z.literal('browser_capture_v1'),
 capturedAt:z.iso.datetime(),
 pageUrl:z.url().max(2000),
 pdfUrl:z.url().max(2000),
 pdfSha256:z.string().regex(/^[a-f0-9]{64}$/),
 pageHtml:z.string().min(30).max(12000)
}).strict().describe('Beobachteter Browserbeleg, kein unabhängig bestätigter Herkunftsnachweis: tatsächlich geladene Produktseite, deren sichtbarer Artikelausschnitt mit veröffentlichtem PDF-Link, Aufnahmezeit und SHA-256 der unveränderten Original-PDF. Keine Cookies, Skripte oder Loginformulare. Original über registrierte Hersteller-PDF-URL serverseitig abrufen oder lokal als Datei/Multipart übergeben; tatsächliche Bytes müssen zum Browser-Hash passen. Quelle zusätzlich manuell je Datei bestätigen.');
module.exports={browserSource};
