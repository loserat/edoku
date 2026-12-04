function initEdokuDeviceLists({ trashIconMarkup }) {
  // Lokale Ansicht: Werte bleiben im Formular und werden unverändert gespeichert.
  const deviceViewScope = document.querySelector('[data-device-view-scope]')?.dataset.deviceViewScope || '';
  document.querySelectorAll('[data-device-lv-toggle]').forEach(toggle => {
    const panel = toggle.closest('[data-device-list-panel]');
    if (!panel) return;
    const key = `edoku-device-view:${deviceViewScope}:${panel.dataset.deviceListPanel}:lvPosition`;
    const apply = () => { panel.dataset.lvHidden = toggle.checked ? 'false' : 'true'; };
    toggle.checked = readEdokuViewPreference(key) !== 'hidden';
    toggle.disabled = false; // Eine reine Ansicht ist auch für Lesekonten verfügbar.
    apply();
    toggle.addEventListener('input', event => event.stopPropagation());
    toggle.addEventListener('change', event => {
      event.stopPropagation(); // Kein Auto-Save für eine reine Anzeigeoption.
      apply();
      saveEdokuViewPreference(key, toggle.checked ? 'visible' : 'hidden');
    });
  });
  const deviceToolMenus = [...document.querySelectorAll('details.device-tool-menu')];
  function positionDeviceToolMenu(menu) {
    const popup = menu.querySelector('.device-tool-dropdown');
    if (!menu.open || !popup) return;
    popup.style.removeProperty('transform');
    const bounds = popup.getBoundingClientRect();
    const shift = Math.max(16 - bounds.left, Math.min(0, window.innerWidth - 16 - bounds.right));
    if (shift) popup.style.transform = `translateX(${shift}px)`;
  }
  deviceToolMenus.forEach(menu => {
    // Anzahl und Vorlagenauswahl sind lokale Werkzeugwerte. Erst die
    // ausgeführte Aktion verändert die Liste und darf Auto-Save auslösen.
    menu.querySelectorAll('input:not([name]), select:not([name])').forEach(control => {
      ['input', 'change'].forEach(type => control.addEventListener(type, event => event.stopPropagation()));
    });
    menu.addEventListener('toggle', () => {
      if (menu.open) {
        deviceToolMenus.forEach(other => { if (other !== menu) other.open = false; });
        positionDeviceToolMenu(menu);
      }
    });
    menu.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menu.open) {
        event.preventDefault();
        menu.open = false;
        menu.querySelector('summary').focus();
      } else if (event.key === 'Tab' && menu.open) {
        // Erst nach dem tatsächlichen Tastatur-Fokuswechsel schließen.
        // Safari fokussiert angeklickte Buttons nicht zuverlässig; focusout
        // darf deshalb einen Innenklick nicht vor dessen click abbrechen.
        window.setTimeout(() => {
          if (menu.open && !menu.contains(document.activeElement)) menu.open = false;
        }, 0);
      }
    });
  });
  if (deviceToolMenus.length) document.addEventListener('click', event => {
    deviceToolMenus.forEach(menu => { if (!menu.contains(event.target)) menu.open = false; });
  });
  if (deviceToolMenus.length) window.addEventListener('resize', () => deviceToolMenus.forEach(positionDeviceToolMenu));

  // * INFO: Hauptnavigation innerhalb der Gerätelisten: Summenansicht oder konkrete Liste anzeigen.
  const deviceMainTabs = document.querySelector("[data-device-main-tabs]");
  if (deviceMainTabs) {
    const buttons = Array.from(deviceMainTabs.querySelectorAll("[data-device-main-target]"));
    const dashboardPanel = document.querySelector("[data-device-dashboard-panel]");
    const summaryPanel = document.querySelector("[data-device-summary]");
    const panels = Array.from(document.querySelectorAll("[data-device-list-panel]"));
    const editPanel = panels[0] ? panels[0].closest(".tab-panel") : null;
    const storageKey = "dm-device-main-tab";

    function activateDeviceList(target) {
      const validTargets = buttons.map((button) => button.dataset.deviceMainTarget);
      const nextTarget = validTargets.includes(target) ? target : "dashboard";

      buttons.forEach((button) => {
        const active = button.dataset.deviceMainTarget === nextTarget;
        button.classList.toggle("active", active);
        button.setAttribute("aria-selected", active ? "true" : "false");
      });

      if (dashboardPanel) dashboardPanel.hidden = nextTarget !== "dashboard";
      if (summaryPanel) summaryPanel.hidden = nextTarget !== "dashboard";
      if (editPanel) editPanel.hidden = nextTarget === "dashboard";

      panels.forEach((panel) => {
        panel.hidden = nextTarget === "dashboard" || panel.dataset.deviceListPanel !== nextTarget;
      });

      saveEdokuViewPreference(storageKey, nextTarget);
    }

    buttons.forEach((button) => {
      button.setAttribute("role", "tab");
      button.addEventListener("click", () => activateDeviceList(button.dataset.deviceMainTarget));
    });

    deviceMainTabs.setAttribute("role", "tablist");
    activateDeviceList(readEdokuViewPreference(storageKey));
  }

  document.querySelectorAll("[data-add-geraet-row]").forEach((button) => {
    const fieldProfilesNode = document.querySelector("#device-field-profiles-json");
    const fieldProfiles = fieldProfilesNode ? JSON.parse(fieldProfilesNode.textContent || "{}") : {};
    const manualsNode = document.querySelector("#device-manuals-json");
    const deviceManuals = manualsNode ? JSON.parse(manualsNode.textContent || "[]") : [];
    const datasheetsNode = document.querySelector("#device-datasheets-json");
    const deviceDatasheets = datasheetsNode ? JSON.parse(datasheetsNode.textContent || "[]") : [];

    // * INFO: Fügt clientseitig neue Positionszeilen hinzu; gespeichert wird anschließend per Auto-Save.
    button.addEventListener("click", () => {
      const listIndex = button.dataset.listIndex;
      const tbody = document.querySelector(`[data-position-body="${listIndex}"]`);
      const amountInput = button.closest(".add-position-control").querySelector("input[type='number']");
      const amount = Math.min(25, Math.max(1, Number(amountInput.value) || 1));
      let nextIndex = Number(button.dataset.nextIndex) || 0;
      let nextPosition = Number(button.dataset.nextPosition) || nextIndex + 1;
      const fields = (fieldProfiles[button.dataset.leistungsbereich] || []).filter(field => field.guiVisible !== false);

      function escapeAttribute(value) {
        return String(value)
          .replaceAll("&", "&amp;")
          .replaceAll('"', "&quot;")
          .replaceAll("<", "&lt;")
          .replaceAll(">", "&gt;");
      }

      function cell(field, value = "", extra = "") {
        return `<td data-col="${escapeAttribute(field)}"><input type="text" name="geraetelisten[${listIndex}][positionen][${nextIndex}][${field}]" value="${escapeAttribute(value)}" ${extra}></td>`;
      }

      function documentCell(field, documents, category, emptyLabel) {
        const options = documents.map((manual) => {
          const label = manual.title || manual.originalName || category;
          return `<option value="${escapeAttribute(manual.id)}">${escapeAttribute(label)}</option>`;
        }).join("");
        return `
          <td data-col="${field}">
            <div class="manual-link-control">
              <select name="geraetelisten[${listIndex}][positionen][${nextIndex}][${field}]">
                <option value="">${emptyLabel}</option>
                ${options}
              </select>
              <a class="button-link compact-icon-link" href="/anhaenge?kategorie=${encodeURIComponent(category)}" title="${category} hochladen">+</a>
            </div>
          </td>`;
      }

      function fieldCell(field) {
        const defaults = {
          hersteller: button.dataset.defaultHersteller || "",
          system: button.dataset.defaultSystem || ""
        };
        const listAttr = field.suggest === "hersteller"
          ? `list="${button.dataset.herstellerList || ""}" data-device-suggest="hersteller"`
          : field.suggest === "system"
            ? `list="${button.dataset.systemList || ""}" data-device-suggest="system"`
            : field.suggest === "typ"
              ? `list="${button.dataset.typList || ""}" data-device-suggest="typ"`
              : "";
        return cell(field.name, defaults[field.name] || "", listAttr);
      }

      for (let index = 0; index < amount; index += 1) {
        const row = document.createElement("tr");
        const pos = nextPosition++;
        row.innerHTML = [
          cell("pos", pos, 'readonly').replace('</td>', `<input type="hidden" name="geraetelisten[${listIndex}][positionen][${nextIndex}][_new]" value="1"></td>`),
          ...fields.map(fieldCell),
          documentCell("bedienungsanleitungId", deviceManuals, "Bedienungsanleitungen", "Keine Anleitung"),
          documentCell("datenblattId", deviceDatasheets, "Datenblätter", "Kein Datenblatt"),
          `<td data-col="delete"><button class="row-delete-button danger icon-only-button" type="button" data-delete-row data-delete-label="Geräteposition ${pos}" aria-label="Geräteposition löschen">${trashIconMarkup()}</button></td>`
        ].join("");
        tbody.appendChild(row);
        nextIndex += 1;
      }

      button.dataset.nextIndex = String(nextIndex);
      button.dataset.nextPosition = String(nextPosition);
      const firstNewInput = tbody.querySelector(`input[name="geraetelisten[${listIndex}][positionen][${nextIndex - amount}][typ]"]`);
      if (firstNewInput) {
        firstNewInput.dispatchEvent(new Event("input", { bubbles: true }));
        firstNewInput.focus();
      }
    });
  });

  // * INFO: Gerätelisten-Vorlagen werden über separate Formulare geladen, damit das
  // * INFO: Auto-Save-Formular der aktuellen Geräteliste nicht verschachtelt wird.
  document.querySelectorAll("[data-load-device-template]").forEach((button) => {
    button.addEventListener("click", () => {
      const listId = button.dataset.loadDeviceTemplate;
      const select = document.querySelector(`[data-device-template-select="${listId}"]`);
      const form = select && select.value ? document.getElementById(select.value) : null;
      if (form && typeof form.requestSubmit === "function") form.requestSubmit();
    });
  });

  const deviceSuggestionsNode = document.querySelector("#device-suggestions-json");
  const filteredSuggestionsList = document.querySelector("#device-filtered-suggestions");
  if (deviceSuggestionsNode && filteredSuggestionsList) {
    const suggestions = JSON.parse(deviceSuggestionsNode.textContent || "{}");

    // * INFO: Hersteller-/System-/Typvorschläge werden aus den Systemdefaults gefiltert.
    function normalized(value) {
      return String(value || "").trim().toLowerCase();
    }

    function unique(values) {
      const seen = new Set();
      return values
        .map((value) => String(value || "").trim())
        .filter(Boolean)
        .filter((value) => {
          const key = normalized(value);
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        });
    }

    function rowInput(row, field) {
      return row.querySelector(`[data-device-suggest="${field}"]`);
    }

    function currentContext(input) {
      const section = input.closest("[data-suggestion-leistungsbereich]");
      const row = input.closest("tr");
      const leistungsbereich = section ? section.dataset.suggestionLeistungsbereich : "";
      const config = suggestions[leistungsbereich] || {};
      const herstellerValue = rowInput(row, "hersteller") ? rowInput(row, "hersteller").value : "";
      const systemValue = rowInput(row, "system") ? rowInput(row, "system").value : "";
      const hersteller = (config.hersteller || []).find((entry) => normalized(entry.name) === normalized(herstellerValue));
      return { config, hersteller, systemValue };
    }

    function setFilteredOptions(input, values) {
      filteredSuggestionsList.innerHTML = "";
      unique(values).forEach((value) => {
        const option = document.createElement("option");
        option.value = value;
        filteredSuggestionsList.appendChild(option);
      });
      input.setAttribute("list", "device-filtered-suggestions");
    }

    function suggestionsFor(input) {
      const field = input.dataset.deviceSuggest;
      const { config, hersteller, systemValue } = currentContext(input);
      if (field === "system") return hersteller ? hersteller.systeme || [] : config.alleSysteme || [];
      if (field === "typ") {
        const typen = hersteller ? hersteller.typen || [] : config.alleTypen || [];
        const filtered = systemValue
          ? typen.filter((typ) => normalized(typ).includes(normalized(systemValue)) || normalized(systemValue).includes(normalized(typ)))
          : typen;
        return filtered.length ? filtered : typen;
      }
      return config.alleHersteller || [];
    }

    document.addEventListener("focusin", (event) => {
      if (!event.target.matches("[data-device-suggest]")) return;
      setFilteredOptions(event.target, suggestionsFor(event.target));
    });

    document.addEventListener("input", (event) => {
      if (!event.target.matches("[data-device-suggest]")) return;
      const row = event.target.closest("tr");
      if (event.target.dataset.deviceSuggest === "hersteller" && rowInput(row, "system")) {
        setFilteredOptions(rowInput(row, "system"), suggestionsFor(rowInput(row, "system")));
      }
      if (event.target.dataset.deviceSuggest === "system" && rowInput(row, "typ")) {
        setFilteredOptions(rowInput(row, "typ"), suggestionsFor(rowInput(row, "typ")));
      }
    });
  }

  document.querySelectorAll("[data-add-system-default]").forEach((button) => {
    // * INFO: Fügt einen neuen Herstellerblock in den Systemdefaults hinzu.
    button.addEventListener("click", () => {
      const bereichIndex = button.dataset.addSystemDefault;
      const container = document.querySelector(`[data-system-defaults-body="${bereichIndex}"]`);
      if (!container) return;
      const index = container.querySelectorAll("[data-system-default-card]").length;
      const namePrefix = `systemDefaults[${bereichIndex}][hersteller][${index}]`;
      const card = document.createElement("article");
      card.className = "system-default-card";
      card.dataset.systemDefaultCard = "true";
      card.innerHTML = `
        <div class="system-default-card-head">
          <div>
            <span>Systemhersteller</span>
            <strong>Neuer Hersteller</strong>
          </div>
          <button class="row-delete-button danger icon-only-button" type="button" data-delete-row data-delete-label="Systemhersteller" aria-label="Systemhersteller löschen">${trashIconMarkup()}</button>
        </div>
        <div class="form-grid compact">
          <label>
            <span>Systemhersteller</span>
            <input type="text" name="${namePrefix}[name]" value="" placeholder="Hersteller">
          </label>
          <label>
            <span>Gerätelisten-Kapitel</span>
            <input type="text" name="${namePrefix}[geraetelisteKapitel]" value="" placeholder="z. B. 6.4">
          </label>
          <label>
            <span>Bemerkung</span>
            <input type="text" name="${namePrefix}[bemerkung]" value="">
          </label>
        </div>
        <div class="system-default-levels">
          <label>
            <span>1. Systemarten</span>
            <textarea rows="5" name="${namePrefix}[systemarten]" placeholder="Systemart je Zeile"></textarea>
          </label>
          <label>
            <span>2. Systeme vom Hersteller</span>
            <textarea rows="5" name="${namePrefix}[systeme]" placeholder="System vom Hersteller je Zeile"></textarea>
          </label>
          <label>
            <span>3. Typvorschläge</span>
            <textarea rows="5" name="${namePrefix}[typen]" placeholder="Typ je Zeile"></textarea>
          </label>
          <label>
            <span>4. Dokumentarten</span>
            <textarea rows="5" name="${namePrefix}[dokumentarten]" placeholder="Dokumentart je Zeile"></textarea>
          </label>
          <label>
            <span>5. Kapitel</span>
            <textarea rows="5" name="${namePrefix}[kapitel]" placeholder="Kapitel je Zeile"></textarea>
          </label>
        </div>`;
      container.appendChild(card);
      const firstInput = card.querySelector("input[type='text']");
      if (firstInput) {
        firstInput.dispatchEvent(new Event("input", { bubbles: true }));
        firstInput.focus();
      }
    });
  });

}
