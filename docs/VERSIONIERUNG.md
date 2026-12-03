# Versionierung

| Bereich | Version | Quelle |
| --- | --- | --- |
| Anwendung | `0.4.5` | `package.json`; beide Wurzeleinträge in `package-lock.json` |
| HTTP-API | `3.30.0` | `services/interfaceVersions.js`, verwendet von OpenAPI |
| MCP-Server | `3.31.0` | `services/interfaceVersions.js`, verwendet vom MCP-Server |
| Schnittstellenumfang | 72 REST-Operationen / 61 Werkzeuge + `/mcp` | erzeugtes `docs/api/manifest.json` |
| Aufgabenvertrag | `2.12` | `services/documentationWorkflowService.js` |
| Ausführung | `autonomous_workflow_v3` | `services/autonomousWorkflowService.js` |
| Datenblatt-Fehlerfolge | `datasheet_recovery_v1` | `services/datasheetRecoveryService.js` |
| Kandidatenauswahl | `article_candidate_decisions_v1` | `services/articleCandidateService.js` |
| Belegabgleich | `article_evidence_review_v1` | `services/articleRecoveryService.js` |
| Herstellerlinks | `manufacturer_link_discovery_v4` | `services/manufacturerLinkService.js` |
| Fortschritt | `documentation_inputs_v3` | `services/documentationProgressService.js` |
| Browserbeleg | `browser_capture_v1` / Herkunft: Clientbeobachtung | `services/browserSourceService.js` |
| Produktprüfung | `manufacturer_pdf_article_variant_v19` | `services/productDocumentVerificationService.js` |
| Brandschutzpflichten | `firestop_documents_v2` | `services/firestopDocumentationService.js` |
| Materialauswahl | `documentation_material_exclusions_v2` | `services/documentationMaterialPolicy.js` |
| Materialzuordnung | `material_dependencies_v2` | `services/materialImportService.js` |

## Werkseinstellungen ab 0.4.0

Der neue Administrationsbereich ist ein Funktionsausbau und erhöht die Anwendung auf `0.4.0`. API-/MCP-Version, Werkzeugzahl und Fachregeln bleiben unverändert. Ein Reset ist eine ausdrücklich bestätigte Löschaktion, keine Update-Migration. Ein gewöhnliches Update führt ihn niemals aus.

## Reguläre Version ab 0.3.5

`0.3.5` schließt die Vorabreihe `0.3.5-beta.1` bis `0.3.5-beta.5` ab. Der Beta-Zusatz entfällt; es wird keine zusätzliche Funktionsänderung oder Datenmigration allein durch den Versionsabschluss eingeführt. HTTP-API 3.28.0, MCP 3.29.0 und die Fachregeln bleiben gegenüber beta.5 unverändert.

Weitere Fehlerkorrekturen folgen als 0.3.6, ein größerer Funktionsausbau beispielsweise als 0.4.0. Vorabstände der nächsten Zielversion erhalten wieder einen ausdrücklich gekennzeichneten Zusatz, etwa 0.3.6-beta.1. Ein Sprung auf 1.0.0 ist ein eigener Versionsentscheid. Frühere Beta-Einträge und datierte Prüfnachweise bleiben unverändert historisch.

Eine reguläre Softwareversion bestätigt keine fachliche Anlagenabnahme oder Vollständigkeit einzelner Kundendokumentationen. Unbekannte Artikel, nicht veröffentlichte Herstellerunterlagen und manuelle Dateiprüfungen bleiben reguläre offene Aufgaben.

App, Schnittstelle und Fachregeln werden getrennt geführt. Eine App-Version erhöht nicht automatisch API-/MCP-Version oder Datenbankschema. OpenAPI 3.1.0 bezeichnet das Format, nicht die API-Version. Tatsächlich installierte Werte stehen unter [Einstellungen → System](VERSIONIERUNG.md#versionsanzeige).

Paket/Lock, README und aktuelle Release Notes gemeinsam pflegen. Fachliche Änderungen im Changelog und passender Produktanleitung beschreiben. API-/MCP-Referenz aus dem Quellvertrag erzeugen und prüfen; erzeugte Dateien nicht von Hand ändern.

Quellstand, getestetes Abbild, lokale Aktivierung, GitHub-main und Online-Deployment sind getrennte Zustände. Kein Push beweist den Zustand bestehender Volumes. Vor einer Aktivierung bestehende Daten sichern und getrennt wiederherstellen. Datierte interne Nachweise bleiben in der privaten Ablage; öffentliche Versionshistorie im [Changelog](../CHANGELOG.md) und den [Release Notes](RELEASE_NOTES.md).

<a id="versionsanzeige"></a>
## Versionsanzeige

Einstellungen → System zeigt die tatsächlich laufende Software-, MCP- und API-Version. Software stammt aus package.json, API/MCP aus services/interfaceVersions.js. Ein geänderter Quellstand oder GitHub-Push ändert keine laufende Installation. OpenAPI 3.1.0 bezeichnet das Vertragsformat und ist keine edoku-API-Version.
