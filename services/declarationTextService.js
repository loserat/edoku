// Unveränderte frühere Standardtexte werden nur in der berechneten Sicht aktualisiert.
// Eigene Formulierungen und gespeicherte Konfigurationen bleiben erhalten.
const standardTexts = {
  "default": "Als ausführendes Unternehmen erklären wir, dass die von uns ausgeführten Arbeiten im oben abgegrenzten Leistungsumfang fachgerecht ausgeführt wurden. Grundlage sind die hierfür anzuwendenden technischen Regeln, die aufgeführten Ausführungsunterlagen sowie die Montage- und Verarbeitungsvorgaben der eingesetzten Hersteller.",
  "elektroinstallation": "Als ausführendes Unternehmen erklären wir, dass die von uns ausgeführten Arbeiten an der elektrischen Installation im oben abgegrenzten Leistungsumfang fachgerecht ausgeführt wurden. Grundlage sind die hierfür anzuwendenden technischen Regeln, die aufgeführten Ausführungsunterlagen sowie die Montage- und Verarbeitungsvorgaben der eingesetzten Hersteller.",
  "sicherheitsbeleuchtung": "Als ausführendes Unternehmen erklären wir, dass die Montage- und Anschlussarbeiten an der bezeichneten Sicherheitsbeleuchtung im oben abgegrenzten Leistungsumfang fachgerecht ausgeführt wurden. Grundlage sind die hierfür anzuwendenden technischen Regeln, die aufgeführten Ausführungsunterlagen sowie die Montage- und Verarbeitungsvorgaben der eingesetzten Hersteller.",
  "kabeltragsysteme": "Als ausführendes Unternehmen erklären wir, dass die Montagearbeiten an den bezeichneten Kabeltrag- und Verlegesystemen einschließlich der systemzugehörigen Befestigungen im oben abgegrenzten Leistungsumfang fachgerecht ausgeführt wurden. Grundlage sind die hierfür anzuwendenden technischen Regeln, die aufgeführten Ausführungsunterlagen sowie die Montage- und Verarbeitungsvorgaben der eingesetzten Hersteller.",
  "kabeltragsystemeFunktionserhalt": "Als ausführendes Unternehmen erklären wir, dass die Montagearbeiten an den projektspezifisch bezeichneten Kabeltrag- und Verlegesystemen mit Funktionserhalt im oben abgegrenzten Leistungsumfang fachgerecht ausgeführt wurden. Grundlage sind die hierfür anzuwendenden technischen Regeln, die aufgeführten Ausführungsunterlagen sowie die Montage- und Verarbeitungsvorgaben der eingesetzten Hersteller.",
  "verteilungen": "Als ausführendes Unternehmen erklären wir, dass die von uns übernommenen Montage- und Anschlussarbeiten an den bezeichneten Schaltanlagen und Verteilungen im oben abgegrenzten Leistungsumfang fachgerecht ausgeführt wurden. Grundlage sind die hierfür anzuwendenden technischen Regeln, die aufgeführten Ausführungsunterlagen sowie die Montage- und Verarbeitungsvorgaben der eingesetzten Hersteller.",
  "erdung": "Als ausführendes Unternehmen erklären wir, dass die Arbeiten an der bezeichneten Erdungs- und Potentialausgleichsanlage im oben abgegrenzten Leistungsumfang fachgerecht ausgeführt wurden. Grundlage sind die hierfür anzuwendenden technischen Regeln, die aufgeführten Ausführungsunterlagen sowie die Montage- und Verarbeitungsvorgaben der eingesetzten Hersteller.",
  "blitzschutz": "Als ausführendes Unternehmen erklären wir, dass die Arbeiten an der bezeichneten Blitzschutzanlage im oben abgegrenzten Leistungsumfang fachgerecht ausgeführt wurden. Grundlage sind die hierfür anzuwendenden technischen Regeln, die aufgeführten Ausführungsunterlagen sowie die Montage- und Verarbeitungsvorgaben der eingesetzten Hersteller.",
  "datentechnik": "Als ausführendes Unternehmen erklären wir, dass die Installationsarbeiten an der bezeichneten Kommunikationsverkabelung im oben abgegrenzten Leistungsumfang fachgerecht ausgeführt wurden. Grundlage sind die hierfür anzuwendenden technischen Regeln, die aufgeführten Ausführungsunterlagen sowie die Montage- und Verarbeitungsvorgaben der eingesetzten Hersteller.",
  "beleuchtung": "Als ausführendes Unternehmen erklären wir, dass die Montage- und Anschlussarbeiten an der bezeichneten Beleuchtungsanlage im oben abgegrenzten Leistungsumfang fachgerecht ausgeführt wurden. Grundlage sind die hierfür anzuwendenden technischen Regeln, die aufgeführten Ausführungsunterlagen sowie die Montage- und Verarbeitungsvorgaben der eingesetzten Hersteller.",
  "brandmeldeanlage": "Als ausführendes Unternehmen erklären wir, dass die von uns ausgeführten Installationsarbeiten an der bezeichneten Brandmeldeanlage im oben abgegrenzten Leistungsumfang fachgerecht ausgeführt wurden. Grundlage sind die hierfür anzuwendenden technischen Regeln, die aufgeführten Ausführungsunterlagen sowie die Montage- und Verarbeitungsvorgaben der eingesetzten Hersteller.",
  "gefahrenmeldeanlage": "Als ausführendes Unternehmen erklären wir, dass die von uns ausgeführten Installationsarbeiten an der bezeichneten Gefahrenmelde- und Alarmanlage im oben abgegrenzten Leistungsumfang fachgerecht ausgeführt wurden. Grundlage sind die hierfür anzuwendenden technischen Regeln, die aufgeführten Ausführungsunterlagen sowie die Montage- und Verarbeitungsvorgaben der eingesetzten Hersteller.",
  "rauchwarnmelder": "Als ausführendes Unternehmen erklären wir, dass die Montagearbeiten an den bezeichneten Rauchwarnmeldern im oben abgegrenzten Leistungsumfang fachgerecht ausgeführt wurden. Grundlage sind die hierfür anzuwendenden technischen Regeln, die aufgeführten Ausführungsunterlagen sowie die Montage- und Verarbeitungsvorgaben der eingesetzten Hersteller."
};
const legacyKeys = new Map([
  [
    "Hiermit wird bestätigt, dass die ausgeführten Leistungen im oben genannten Leistungsbereich entsprechend den öffentlich-rechtlichen Anforderungen, den allgemein anerkannten Regeln der Technik sowie den einschlägigen technischen Bestimmungen ausgeführt wurden.",
    "default"
  ],
  [
    "Hiermit wird bestätigt, dass die elektrische Anlage nach DIN VDE 0100, den allgemein anerkannten Regeln der Technik sowie den projektspezifischen Vorgaben errichtet und dokumentiert wurde.",
    "elektroinstallation"
  ],
  [
    "Hiermit wird bestätigt, dass die Sicherheitsbeleuchtungsanlage nach DIN EN 1838 sowie nach den einschlägigen technischen Regeln, Herstellerangaben und projektspezifischen Anforderungen ausgeführt und dokumentiert wurde.",
    "sicherheitsbeleuchtung"
  ],
  [
    "Hiermit wird bestätigt, dass die Kabeltragsysteme und Verlegesysteme nach DIN EN 61537, den Montagevorgaben der Hersteller und den projektspezifischen Anforderungen ausgeführt wurden.",
    "kabeltragsysteme"
  ],
  [
    "Hiermit wird bestätigt, dass die Kabeltragsysteme und Verlegesysteme mit Funktionserhalt nach DIN 4102-12 sowie den Systemzulassungen und Montagevorgaben ausgeführt und dokumentiert wurden.",
    "kabeltragsystemeFunktionserhalt"
  ],
  [
    "Hiermit wird bestätigt, dass die Niederspannungsschaltanlagen und Verteilungen nach DIN EN 61439, Herstellerangaben und projektspezifischen Vorgaben ausgeführt und gekennzeichnet wurden.",
    "verteilungen"
  ],
  [
    "Hiermit wird bestätigt, dass Erdung und Potentialausgleich nach DIN VDE 0100-410, DIN VDE 0100-540 und DIN 18014 sowie den projektspezifischen Anforderungen hergestellt und dokumentiert wurden.",
    "erdung"
  ],
  [
    "Hiermit wird bestätigt, dass die Blitzschutzanlage nach DIN EN 62305 bzw. DIN VDE 0185-305 sowie den projektspezifischen Anforderungen ausgeführt und dokumentiert wurde.",
    "blitzschutz"
  ],
  [
    "Hiermit wird bestätigt, dass die Kommunikations- und Datentechnik nach DIN EN 50173, ISO/IEC 11801 und DIN EN 50174 sowie den vereinbarten Systemvorgaben ausgeführt und dokumentiert wurde.",
    "datentechnik"
  ],
  [
    "Hiermit wird bestätigt, dass die Beleuchtungsanlage unter Berücksichtigung der ASR A3.4 sowie der DIN EN 12464 ausgeführt und dokumentiert wurde.",
    "beleuchtung"
  ],
  [
    "Hiermit wird bestätigt, dass die Brandmeldeanlage nach DIN 14675, DIN VDE 0833 Teil 1 und 2 sowie DIN EN 54 ausgeführt und dokumentiert wurde.",
    "brandmeldeanlage"
  ],
  [
    "Hiermit wird bestätigt, dass die Gefahrenmelde- und Alarmanlage nach DIN VDE 0833 Teil 1 und 3 sowie den projektspezifischen Anforderungen ausgeführt und dokumentiert wurde.",
    "gefahrenmeldeanlage"
  ],
  [
    "Hiermit wird bestätigt, dass die Rauchwarnmelderanlage nach DIN 14676 sowie den projektspezifischen Anforderungen ausgeführt und dokumentiert wurde.",
    "rauchwarnmelder"
  ]
]);
function updateStandardText(value) {
  const text = String(value ?? '');
  const key = legacyKeys.get(text.trim());
  return key ? standardTexts[key] : text;
}
function upgradeDeclarationTemplate(template) {
  const forms = Object.fromEntries(Object.entries(template.leistungsbereichFormulare || {}).map(([key, value]) => [key, { ...value, text: updateStandardText(value.text) }]));
  return { ...template, bodyText: updateStandardText(template.bodyText),
    normenFallback: template.normenFallback === 'siehe Vertragsunterlagen, Regelwerke und Herstellerangaben' ? 'Konkrete technische Grundlagen sind vor Unterzeichnung zu ergänzen.' : template.normenFallback,
    textVarianten: Object.fromEntries(Object.entries(template.textVarianten || {}).map(([key, value]) => [key, { ...value, text: updateStandardText(value.text) }])),
    leistungsbereichTexte: Object.fromEntries(Object.entries(template.leistungsbereichTexte || {}).map(([key, value]) => [key, updateStandardText(value)])),
    leistungsbereichFormulare: forms };
}
module.exports = { updateStandardText, upgradeDeclarationTemplate };
