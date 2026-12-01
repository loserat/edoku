const DEFAULT_THEME_SHAPE = { globalRadius: 14, cardRadius: 22, buttonRadius: 999, inputRadius: 14, borderWidth: 1 };
const DEFAULT_THEME_SPACING = { global: 12, page: 16, card: 14, form: 10, tableRowHeight: 42 };
const DEFAULT_THEME_TYPOGRAPHY = { base: 14, heading: 24, label: 12, button: 13, lineHeight: 1.42 };

const THEME_PRESETS = {
  "github-light": {
    name: "GitHub Light Default",
    preset: "github-light",
    mode: "light",
    colors: {
      bgLight: "#f6f8fa",
      bgDark: "#0d1117",
      surface: "#ffffff",
      surfaceMuted: "#f6f8fa",
      surfaceDark: "#161b22",
      surfaceMutedDark: "#21262d",
      text: "#1f2328",
      textMuted: "#656d76",
      textDark: "#e6edf3",
      textMutedDark: "#7d8590",
      accent: "#0969da",
      border: "#d0d7de",
      borderDark: "#30363d",
      buttonPrimary: "#1f883d",
      buttonSecondary: "#f6f8fa",
      warning: "#9a6700",
      danger: "#cf222e",
      success: "#1f883d"
    },
    shape: DEFAULT_THEME_SHAPE,
    shadow: { strength: 10, softness: 26 },
    spacing: DEFAULT_THEME_SPACING,
    typography: DEFAULT_THEME_TYPOGRAPHY
  },
  "github-light-high-contrast": {
    name: "GitHub Light High Contrast",
    preset: "github-light-high-contrast",
    mode: "light",
    colors: {
      bgLight: "#ffffff",
      bgDark: "#0d1117",
      surface: "#ffffff",
      surfaceMuted: "#f6f8fa",
      surfaceDark: "#161b22",
      surfaceMutedDark: "#21262d",
      text: "#0b0d12",
      textMuted: "#3f4650",
      textDark: "#f0f6fc",
      textMutedDark: "#bdc7d1",
      accent: "#0349b4",
      border: "#6e7781",
      borderDark: "#8b949e",
      buttonPrimary: "#0349b4",
      buttonSecondary: "#ffffff",
      warning: "#744500",
      danger: "#a40e26",
      success: "#116329"
    },
    shape: DEFAULT_THEME_SHAPE,
    shadow: { strength: 8, softness: 20 },
    spacing: DEFAULT_THEME_SPACING,
    typography: DEFAULT_THEME_TYPOGRAPHY
  },
  "github-light-colorblind": {
    name: "GitHub Light Colorblind",
    preset: "github-light-colorblind",
    mode: "light",
    colors: {
      bgLight: "#f6f8fa",
      bgDark: "#0d1117",
      surface: "#ffffff",
      surfaceMuted: "#f6f8fa",
      surfaceDark: "#161b22",
      surfaceMutedDark: "#21262d",
      text: "#1f2328",
      textMuted: "#656d76",
      textDark: "#e6edf3",
      textMutedDark: "#7d8590",
      accent: "#0969da",
      border: "#d0d7de",
      borderDark: "#30363d",
      buttonPrimary: "#0969da",
      buttonSecondary: "#f6f8fa",
      warning: "#9a6700",
      danger: "#bc4c00",
      success: "#0969da"
    },
    shape: DEFAULT_THEME_SHAPE,
    shadow: { strength: 10, softness: 26 },
    spacing: DEFAULT_THEME_SPACING,
    typography: DEFAULT_THEME_TYPOGRAPHY
  },
  "github-dark": {
    name: "GitHub Dark Default",
    preset: "github-dark",
    mode: "dark",
    colors: {
      bgLight: "#f6f8fa",
      bgDark: "#0d1117",
      surface: "#ffffff",
      surfaceMuted: "#f6f8fa",
      surfaceDark: "#161b22",
      surfaceMutedDark: "#21262d",
      text: "#1f2328",
      textMuted: "#656d76",
      textDark: "#e6edf3",
      textMutedDark: "#7d8590",
      accent: "#2f81f7",
      border: "#d0d7de",
      borderDark: "#30363d",
      buttonPrimary: "#3fb950",
      buttonSecondary: "#21262d",
      warning: "#d29922",
      danger: "#f85149",
      success: "#3fb950"
    },
    shape: DEFAULT_THEME_SHAPE,
    shadow: { strength: 16, softness: 34 },
    spacing: DEFAULT_THEME_SPACING,
    typography: DEFAULT_THEME_TYPOGRAPHY
  },
  "github-dark-high-contrast": {
    name: "GitHub Dark High Contrast",
    preset: "github-dark-high-contrast",
    mode: "dark",
    colors: {
      bgLight: "#f6f8fa",
      bgDark: "#010409",
      surface: "#ffffff",
      surfaceMuted: "#f6f8fa",
      surfaceDark: "#0d1117",
      surfaceMutedDark: "#161b22",
      text: "#1f2328",
      textMuted: "#656d76",
      textDark: "#f0f6fc",
      textMutedDark: "#c9d1d9",
      accent: "#6cb6ff",
      border: "#d0d7de",
      borderDark: "#8b949e",
      buttonPrimary: "#238636",
      buttonSecondary: "#21262d",
      warning: "#f2cc60",
      danger: "#ff7b72",
      success: "#56d364"
    },
    shape: DEFAULT_THEME_SHAPE,
    shadow: { strength: 14, softness: 30 },
    spacing: DEFAULT_THEME_SPACING,
    typography: DEFAULT_THEME_TYPOGRAPHY
  },
  "github-dark-colorblind": {
    name: "GitHub Dark Colorblind",
    preset: "github-dark-colorblind",
    mode: "dark",
    colors: {
      bgLight: "#f6f8fa",
      bgDark: "#0d1117",
      surface: "#ffffff",
      surfaceMuted: "#f6f8fa",
      surfaceDark: "#161b22",
      surfaceMutedDark: "#21262d",
      text: "#1f2328",
      textMuted: "#656d76",
      textDark: "#e6edf3",
      textMutedDark: "#7d8590",
      accent: "#58a6ff",
      border: "#d0d7de",
      borderDark: "#30363d",
      buttonPrimary: "#58a6ff",
      buttonSecondary: "#21262d",
      warning: "#d29922",
      danger: "#ffab70",
      success: "#58a6ff"
    },
    shape: DEFAULT_THEME_SHAPE,
    shadow: { strength: 16, softness: 34 },
    spacing: DEFAULT_THEME_SPACING,
    typography: DEFAULT_THEME_TYPOGRAPHY
  },
  "github-dark-dimmed": {
    name: "GitHub Dark Dimmed",
    preset: "github-dark-dimmed",
    mode: "dark",
    colors: {
      bgLight: "#f6f8fa",
      bgDark: "#22272e",
      surface: "#ffffff",
      surfaceMuted: "#f6f8fa",
      surfaceDark: "#2d333b",
      surfaceMutedDark: "#373e47",
      text: "#1f2328",
      textMuted: "#656d76",
      textDark: "#adbac7",
      textMutedDark: "#768390",
      accent: "#539bf5",
      border: "#d0d7de",
      borderDark: "#444c56",
      buttonPrimary: "#347d39",
      buttonSecondary: "#373e47",
      warning: "#daaa3f",
      danger: "#e5534b",
      success: "#57ab5a"
    },
    shape: DEFAULT_THEME_SHAPE,
    shadow: { strength: 14, softness: 32 },
    spacing: DEFAULT_THEME_SPACING,
    typography: DEFAULT_THEME_TYPOGRAPHY
  }
};

// Die bisherigen Standardwerte bleiben erkennbar, ohne gespeicherte Einstellungen umzuschreiben.
const PREVIOUS_STANDARD_THEMES = Object.fromEntries(["github-light", "github-dark"].map(key => [key, structuredClone(THEME_PRESETS[key])]));
const PROFESSIONAL_COLORS = {
  bgLight: "#f4f6f9", bgDark: "#101620", surface: "#ffffff", surfaceMuted: "#f8fafc",
  surfaceDark: "#17202d", surfaceMutedDark: "#1e2938", text: "#1e293b", textMuted: "#5e6c80",
  textDark: "#e7edf6", textMutedDark: "#aab7c8", accent: "#315fc5", border: "#dbe2eb",
  borderDark: "#344155", buttonPrimary: "#315fc5", buttonSecondary: "#f8fafc",
  warning: "#9a6b24", danger: "#b74949", success: "#287653"
};
for (const [key, name] of [["github-light", "edoku Hell"], ["github-dark", "edoku Dunkel"]]) {
  THEME_PRESETS[key] = { ...THEME_PRESETS[key], name, colors: { ...PROFESSIONAL_COLORS },
    shape: { globalRadius: 8, cardRadius: 12, buttonRadius: 8, inputRadius: 8, borderWidth: 1 },
    shadow: { strength: 4, softness: 14 }, spacing: { global: 12, page: 24, card: 20, form: 14, tableRowHeight: 44 },
    typography: { base: 14, heading: 26, label: 12, button: 13, lineHeight: 1.55 }
  };
}

function refineUnchangedStandardTheme(theme, presetKey) {
  const previous = PREVIOUS_STANDARD_THEMES[presetKey];
  if (!previous) return theme;
  const refined = { ...theme };
  for (const group of ["colors", "shape", "shadow", "spacing", "typography"]) {
    const values = theme[group];
    if (values && Object.entries(values).every(([key, value]) =>
      typeof value === "string" ? value.toLowerCase() === String(previous[group][key]).toLowerCase() : value === previous[group][key])) {
      refined[group] = { ...THEME_PRESETS[presetKey][group] };
    }
  }
  if (!theme.name || /^GitHub (Light|Dark)( Default)?$/.test(theme.name)) refined.name = THEME_PRESETS[presetKey].name;
  return refined;
}

const LEGACY_THEME_PRESET_MAP = {
  "apple-light": "github-light",
  "sage-copper": "github-light",
  "nordic-light": "github-light",
  "apple-dark": "github-dark",
  graphite: "github-dark",
  "blue-steel": "github-dark",
  "github-dimmed": "github-dark",
  "high-contrast": "github-dark",
  "warm-graphite": "github-dark",
  "violet-amber": "github-dark"
};

const DEFAULT_THEME_SETTINGS = THEME_PRESETS["github-light"];

// * INFO: Globale Systemeinstellungen. Projektbezogene Daten bleiben in den Projekt-JSON-Dateien.
const DEFAULT_SYSTEM_SETTINGS = {
  selfRegistrationEnabled: false,
  appTitel: "edoku",
  standardGewerk: "Elektrotechnik",
  standardEinheit: "Stk",
  autosaveHinweis: true,
  deleteConfirmDialogs: true,
  pdfFooterText: "Bearbeiter | Ort / Datum",
  exportOrdnerPrefix: "ProjektExport",
  datumFormat: "de-DE",
  // * INFO: Exportbezogene Anzeigeoptionen, die nicht projektfachlich sind.
  export: {
    trennstreifen: {
      format:"native",showProjektinfo:false,showLogo:false,showGuides:true,showCutMarks:true,
      showInnenText: false,
      showRegisterTitel: false
    },
    ordnerruecken: {
      format: "61x192-r",
      anzahlModus: "manuell",
      ordnerAnzahl: 1,
      seitenProOrdner: 80,
      textausrichtung: "laengs",
      showLogo: true,
      showProjektname: true,
      showProjektnummer: true,
      showAuftraggeber: false,
      showLiegenschaft: true,
      showBaumassnahme: false,
      showOrdnernummer: true,
      showFormatHint: false
    }
  },
  // * INFO: Lizenz-/Branding-Schalter. Standard bleibt sichtbar; Systemadmins koennen ihn fuer Vollversionen deaktivieren.
  lizenz: {
    brandingAktiv: true
  },
  ersteller: {
    name: "",
    firma: "",
    anschrift: "",
    telefon: "",
    email: "",
    webseite: "",
    bearbeiter: "",
    logoPfad: ""
  },
  theme: DEFAULT_THEME_SETTINGS
};

// * INFO: HTML-Checkboxen liefern verschiedene Werte je nach Quelle; diese Funktion vereinheitlicht sie.
function checkbox(value) {
  return value === "on" || value === true || value === "true";
}

function numberValue(value, fallback, min, max) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function textValue(value, fallback) {
  const normalized = String(value || "").trim();
  return normalized || fallback;
}

// * INFO: Theme-Konfiguration robust mit Defaults mergen, damit gespeicherte Altstände gültig bleiben.
function mergeThemeSettings(theme = {}) {
  const requestedPreset = theme.preset || DEFAULT_THEME_SETTINGS.preset;
  const presetKey = THEME_PRESETS[requestedPreset] ? requestedPreset : LEGACY_THEME_PRESET_MAP[requestedPreset] || DEFAULT_THEME_SETTINGS.preset;
  const preset = THEME_PRESETS[presetKey] || DEFAULT_THEME_SETTINGS;
  const isLegacyPreset = requestedPreset && !THEME_PRESETS[requestedPreset] && LEGACY_THEME_PRESET_MAP[requestedPreset];
  const themeOverrides = isLegacyPreset
    ? { ...(theme || {}), preset: presetKey, name: preset.name, colors: {}, shape: {}, shadow: {}, spacing: {}, typography: {} }
    : refineUnchangedStandardTheme(theme || {}, presetKey);
  return {
    ...DEFAULT_THEME_SETTINGS,
    ...preset,
    ...themeOverrides,
    mode: ["light", "dark"].includes(themeOverrides.mode) ? themeOverrides.mode : preset.mode,
    colors: {
      ...DEFAULT_THEME_SETTINGS.colors,
      ...(preset.colors || {}),
      ...(themeOverrides.colors || {})
    },
    shape: {
      ...DEFAULT_THEME_SETTINGS.shape,
      ...(preset.shape || {}),
      ...(themeOverrides.shape || {})
    },
    shadow: {
      ...DEFAULT_THEME_SETTINGS.shadow,
      ...(preset.shadow || {}),
      ...(themeOverrides.shadow || {})
    },
    spacing: {
      ...DEFAULT_THEME_SETTINGS.spacing,
      ...(preset.spacing || {}),
      ...(themeOverrides.spacing || {})
    },
    typography: {
      ...DEFAULT_THEME_SETTINGS.typography,
      ...(preset.typography || {}),
      ...(themeOverrides.typography || {})
    }
  };
}

// * INFO: Mischt gespeicherte Einstellungen mit Defaults, damit neue Felder alte Configs nicht brechen.
function mergeSystemSettings(settings = {}) {
  return {
    ...DEFAULT_SYSTEM_SETTINGS,
    ...(settings || {}),
    selfRegistrationEnabled: settings?.selfRegistrationEnabled === true,
    ersteller: {
      ...DEFAULT_SYSTEM_SETTINGS.ersteller,
      ...((settings || {}).ersteller || {})
    },
    export: {
      ...DEFAULT_SYSTEM_SETTINGS.export,
      ...((settings || {}).export || {}),
      trennstreifen: {
        ...DEFAULT_SYSTEM_SETTINGS.export.trennstreifen,
        ...(((settings || {}).export || {}).trennstreifen || {})
      },
      ordnerruecken: {
        ...DEFAULT_SYSTEM_SETTINGS.export.ordnerruecken,
        ...(((settings || {}).export || {}).ordnerruecken || {})
      }
    },
    lizenz: {
      ...DEFAULT_SYSTEM_SETTINGS.lizenz,
      ...((settings || {}).lizenz || {})
    },
    theme: mergeThemeSettings((settings || {}).theme || DEFAULT_THEME_SETTINGS)
  };
}

// * INFO: Normalisiert das Formular "System" aus den Einstellungen.
function normalizePostedSystemSettings(body = {}) {
  return {
    appTitel: String(body.appTitel || DEFAULT_SYSTEM_SETTINGS.appTitel).trim(),
    standardGewerk: String(body.standardGewerk || DEFAULT_SYSTEM_SETTINGS.standardGewerk).trim(),
    standardEinheit: String(body.standardEinheit || DEFAULT_SYSTEM_SETTINGS.standardEinheit).trim(),
    autosaveHinweis: checkbox(body.autosaveHinweis),
    deleteConfirmDialogs: checkbox(body.deleteConfirmDialogs),
    pdfFooterText: String(body.pdfFooterText || DEFAULT_SYSTEM_SETTINGS.pdfFooterText).trim(),
    exportOrdnerPrefix: String(body.exportOrdnerPrefix || DEFAULT_SYSTEM_SETTINGS.exportOrdnerPrefix).trim(),
    datumFormat: String(body.datumFormat || DEFAULT_SYSTEM_SETTINGS.datumFormat).trim()
  };
}

// * INFO: Normalisiert die Theme-Editor-Werte aus den Einstellungen.
function normalizePostedThemeSettings(body = {}, current = {}) {
  const merged = mergeThemeSettings(current);
  return {
    preset: textValue(body.preset, merged.preset || DEFAULT_THEME_SETTINGS.preset),
    name: textValue(body.name, merged.name || "Eigenes Theme"),
    mode: ["light", "dark"].includes(body.mode) ? body.mode : merged.mode,
    colors: {
      bgLight: textValue(body.bgLight, merged.colors.bgLight),
      bgDark: textValue(body.bgDark, merged.colors.bgDark),
      surface: textValue(body.surface, merged.colors.surface),
      surfaceMuted: textValue(body.surfaceMuted, merged.colors.surfaceMuted),
      surfaceDark: textValue(body.surfaceDark, merged.colors.surfaceDark),
      surfaceMutedDark: textValue(body.surfaceMutedDark, merged.colors.surfaceMutedDark),
      text: textValue(body.text, merged.colors.text),
      textMuted: textValue(body.textMuted, merged.colors.textMuted),
      textDark: textValue(body.textDark, merged.colors.textDark),
      textMutedDark: textValue(body.textMutedDark, merged.colors.textMutedDark),
      accent: textValue(body.accent, merged.colors.accent),
      border: textValue(body.border, merged.colors.border),
      borderDark: textValue(body.borderDark, merged.colors.borderDark),
      buttonPrimary: textValue(body.buttonPrimary, merged.colors.buttonPrimary),
      buttonSecondary: textValue(body.buttonSecondary, merged.colors.buttonSecondary),
      warning: textValue(body.warning, merged.colors.warning),
      danger: textValue(body.danger, merged.colors.danger),
      success: textValue(body.success, merged.colors.success)
    },
    shape: {
      globalRadius: numberValue(body.globalRadius, merged.shape.globalRadius, 0, 40),
      cardRadius: numberValue(body.cardRadius, merged.shape.cardRadius, 0, 48),
      buttonRadius: numberValue(body.buttonRadius, merged.shape.buttonRadius, 0, 999),
      inputRadius: numberValue(body.inputRadius, merged.shape.inputRadius, 0, 40),
      borderWidth: numberValue(body.borderWidth, merged.shape.borderWidth, 0, 4)
    },
    shadow: {
      strength: numberValue(body.shadowStrength, merged.shadow.strength, 0, 60),
      softness: numberValue(body.shadowSoftness, merged.shadow.softness, 0, 80)
    },
    spacing: {
      global: numberValue(body.globalSpacing, merged.spacing.global, 4, 32),
      page: numberValue(body.pageSpacing, merged.spacing.page, 0, 48),
      card: numberValue(body.cardSpacing, merged.spacing.card, 4, 36),
      form: numberValue(body.formSpacing, merged.spacing.form, 4, 32),
      tableRowHeight: numberValue(body.tableRowHeight, merged.spacing.tableRowHeight, 28, 72)
    },
    typography: {
      base: numberValue(body.fontSizeBase, merged.typography.base, 11, 20),
      heading: numberValue(body.fontSizeHeading, merged.typography.heading, 18, 42),
      label: numberValue(body.fontSizeLabel, merged.typography.label, 10, 18),
      button: numberValue(body.fontSizeButton, merged.typography.button, 11, 20),
      lineHeight: numberValue(body.lineHeightBase, merged.typography.lineHeight, 1.1, 1.9)
    }
  };
}

// * INFO: Normalisiert zentrale Erstellerdaten inklusive Logo-Pfad-Erhaltung.
function normalizePostedErstellerStammdaten(body = {}, current = {}) {
  const merged = mergeSystemSettings(current);
  return {
    ...merged,
    ersteller: {
      ...merged.ersteller,
      name: String(body.name || "").trim(),
      firma: String(body.firma || "").trim(),
      anschrift: String(body.anschrift || "").trim(),
      telefon: String(body.telefon || "").trim(),
      email: String(body.email || "").trim(),
      webseite: String(body.webseite || "").trim(),
      bearbeiter: String(body.bearbeiter || "").trim()
    }
  };
}

// * INFO: Entfernt leere und doppelte Textwerte aus Formularlisten.
function uniqueTrimmed(values) {
  const seen = new Set();
  return values
    .map((value) => String(value || "").trim())
    .filter(Boolean)
    .filter((value) => {
      const key = value.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

// * INFO: Bearbeitbare Leistungsbereiche aus den Einstellungen. Bestehende Systemauswahl
// * INFO: bleibt nur für weiterhin vorhandene Bereiche erhalten.
function normalizePostedLeistungsbereiche(body = {}, current = {}) {
  const rows = Array.isArray(body.leistungsbereiche)
    ? body.leistungsbereiche
    : Object.values(body.leistungsbereiche || {});
  const optionen = uniqueTrimmed(rows.filter((row) => row && row._delete !== "1").map((row) => row.name));
  const activeFromRows = rows
    .filter((row) => row && row._delete !== "1" && checkbox(row.aktiv))
    .map((row) => String(row.name || "").trim());
  const aktiv = uniqueTrimmed(activeFromRows).filter((name) => optionen.includes(name));
  const systemAuswahl = {};

  Object.entries(current.systemAuswahl || {}).forEach(([key, value]) => {
    if (optionen.includes(key)) systemAuswahl[key] = value;
  });

  return {
    optionen,
    aktiv,
    systemAuswahl
  };
}

// * INFO: Normalisiert die konfigurierbare Export-Ordnerstruktur.
function normalizePostedOrdnerstruktur(body = {}, current = {}) {
  const unterordner = uniqueTrimmed(String(body.unterordner || "").split(/\r?\n/));
  return {
    basisordner: String(body.basisordner || current.basisordner || "output/projekte/[projektnummer]_[projektname]").trim(),
    unterordner
  };
}

module.exports = {
  DEFAULT_SYSTEM_SETTINGS,
  DEFAULT_THEME_SETTINGS,
  THEME_PRESETS,
  mergeSystemSettings,
  mergeThemeSettings,
  normalizePostedErstellerStammdaten,
  normalizePostedLeistungsbereiche,
  normalizePostedOrdnerstruktur,
  normalizePostedSystemSettings,
  normalizePostedThemeSettings
};
