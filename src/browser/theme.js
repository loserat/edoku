// * INFO: Theme wird vor DOMContentLoaded gesetzt, damit beim Laden kein hell/dunkel-Flackern entsteht.
function resolveEdokuThemeMode(mode) {
  return mode === "dark" ? "dark" : "light";
}

// Lesbare Beschriftung auch bei selbst gewählten Schaltflächenfarben.
function themeContrastInk(value) {
  const hex = String(value || "").replace(/^#/, "");
  if (!/^[a-f0-9]{6}$/i.test(hex)) return "#ffffff";
  const c = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return c[0] * .2126 + c[1] * .7152 + c[2] * .0722 > .179 ? "#000000" : "#ffffff";
}
function themeButtonHover(value) {
  const hex = String(value || "").replace(/^#/, "");
  if (!/^[a-f0-9]{6}$/i.test(hex)) return "#284eaa";
  return "#" + [0, 2, 4].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * .82).toString(16).padStart(2, "0")).join("");
}

function readEdokuViewPreference(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function saveEdokuViewPreference(key, value) {
  try { localStorage.setItem(key, value); } catch { /* Ansicht funktioniert auch ohne Browserspeicher. */ }
}
const savedTheme = readEdokuViewPreference("dm-theme") || window.edokuThemeDefaultMode || "light";
document.documentElement.setAttribute("data-theme", resolveEdokuThemeMode(savedTheme));
