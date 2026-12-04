document.addEventListener("DOMContentLoaded", () => {
  // Untermenüs folgen der tatsächlichen Kopfzeilenhöhe, auch bei mehrzeiliger Navigation.
  const siteHeader = document.querySelector('.site-header');
  const pageSubmenu = document.querySelector('.export-tabs, .settings-top-tabs, .assistant-top-tabs');
  if (siteHeader && pageSubmenu) {
    const updateNavigationHeight = () => {
      document.documentElement.style.setProperty('--site-header-height', `${Math.ceil(siteHeader.getBoundingClientRect().height)}px`);
      document.documentElement.style.setProperty('--page-submenu-height', `${Math.ceil(pageSubmenu.getBoundingClientRect().height)}px`);
    };
    updateNavigationHeight();
    if (typeof ResizeObserver !== 'undefined') {
      const navigationObserver = new ResizeObserver(updateNavigationHeight);
      navigationObserver.observe(siteHeader);
      navigationObserver.observe(pageSubmenu);
    } else {
      window.addEventListener('resize', updateNavigationHeight);
    }
  }
  const role = document.querySelector('meta[name="edoku-user-role"]')?.content || "";
  for (const form of document.querySelectorAll('form[method="post"]')) {
    const pathname = new URL(form.action, location.href).pathname;
    const accountSettings = new Set(['/einstellungen/profil','/einstellungen/ersteller','/einstellungen/unterschrift','/einstellungen/unterschrift/entfernen','/einstellungen/mandant','/einstellungen/ersteller-logo','/einstellungen/ersteller-logo/loeschen']);
    const systemWrite = (pathname.startsWith("/einstellungen") && !accountSettings.has(pathname)) || /^\/geraetelisten\/[^/]+\/vorlagen$/.test(pathname);
    if ((role === "viewer" && pathname !== "/logout") || (systemWrite && role !== "systemadmin")) {
      form.removeAttribute("data-autosave");
      form.title = systemWrite ? "Änderungen nur durch Systemadmins." : "Dieses Konto darf nur lesen.";
      for (const control of form.querySelectorAll("input,select,textarea,button")) {
        if (!control.matches("[data-attachment-modal-close]")) control.disabled = true;
      }
    }
  }
  const notices = document.querySelectorAll(".notice:not([data-persistent])");
  const themeToggle = document.querySelector("[data-theme-toggle]");

  // Errors and warnings stay until consciously dismissed; success can disappear quietly.
  notices.forEach(notice => {
    notice.setAttribute('role',notice.classList.contains('error')?'alert':'status');
    if (!notice.matches('.flash-toast-stack .notice.success')) return;
    window.setTimeout(()=>{
      notice.classList.add('is-hiding');
      window.setTimeout(()=>{notice.remove();},220);
    },6000);
  });
  document.querySelectorAll('[data-dismiss-notice]').forEach(button=>button.addEventListener('click',()=>{
    const notice=button.closest('.notice'),stack=notice?.closest('.flash-toast-stack');notice?.remove();
    if(stack&&!stack.children.length)stack.remove();
  }));

  // * INFO: Sicherheitsabfrage für Formulare, die eine Bestätigung verlangen.
  document.querySelectorAll("form[data-confirm]").forEach((form) => {
    form.addEventListener("submit", (event) => {
      if (window.edokuDeleteConfirmDialogs === false) return;
      const message = form.dataset.confirm || "Diese Aktion wirklich ausführen?";
      if (!window.confirm(message)) {
        event.preventDefault();
      }
    });
  });

  function deleteConfirmDialogsEnabled() {
    return window.edokuDeleteConfirmDialogs !== false;
  }

  function submitAutosaveForm(form) {
    if (!form) return;
    if (form.matches("form[data-autosave]") && typeof form.requestSubmit === "function") {
      form.requestSubmit();
      return;
    }
    form.dispatchEvent(new Event("change", { bubbles: true }));
  }

  // ! WICHTIG: Beim Abwählen eines Leistungsbereichs werden abhängige Listen/Dokumente deaktiviert.
  // * INFO: Die Bestätigung läuft vor Auto-Save, damit ein Abbruch nicht versehentlich gespeichert wird.
  document.addEventListener("change", (event) => {
    const checkbox = event.target.closest("[data-confirm-deactivate-leistungsbereich]");
    if (!checkbox || checkbox.checked) return;

    const message = checkbox.dataset.confirmMessage || "Leistungsbereich wirklich abwählen?";
    if (window.confirm(message)) return;

    checkbox.checked = true;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);

  function trashIconMarkup() {
    return `
      <svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M3 6h18"></path>
        <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
        <path d="M19 6l-1 16H6L5 6"></path>
        <path d="M10 11v6"></path>
        <path d="M14 11v6"></path>
      </svg>`;
  }

  // * INFO: Aktualisiert Beschriftung und Accessibility-Text des Theme-Schalters.
  function updateThemeButton(theme) {
    if (!themeToggle) return;
    themeToggle.dataset.themeCurrent = theme;
    const nextLabel = theme === "dark" ? "Light Mode aktivieren" : "Dark Mode aktivieren";
    themeToggle.setAttribute("aria-label", nextLabel);
    themeToggle.setAttribute("title", nextLabel);
  }

  function applyThemeMode(mode) {
    const theme = resolveEdokuThemeMode(mode);
    document.documentElement.setAttribute("data-theme", theme);
    updateThemeButton(theme);
    localStorage.setItem("dm-theme", theme);
  }

  updateThemeButton(resolveEdokuThemeMode(savedTheme));

  // * INFO: Tag-/Nacht-Theme lokal im Browser speichern.
  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme") || "light";
      applyThemeMode(current === "dark" ? "light" : "dark");
    });
  }

  initEdokuDialogs({ role });

  const settingsTabs = Array.from(document.querySelectorAll("[data-settings-tab]"));
  const settingsPanels = Array.from(document.querySelectorAll("[data-settings-panel]"));
  if (settingsTabs.length && settingsPanels.length) {
    const storageKey = "edoku-settings-tab";
    const initialTab = document.querySelector("[data-settings-initial-tab]")?.dataset.settingsInitialTab;
    if (initialTab) window.history.replaceState(window.history.state, "", "/einstellungen#" + initialTab);
    const validTabIds = new Set(settingsTabs.map((tab) => tab.dataset.settingsTab));

    function activateSettingsTab(tabId) {
      const nextTabId = validTabIds.has(tabId) ? tabId : settingsTabs[0].dataset.settingsTab;

      settingsTabs.forEach((tab) => {
        const isActive = tab.dataset.settingsTab === nextTabId;
        tab.setAttribute("aria-pressed", String(isActive));
      });

      settingsPanels.forEach((panel) => {
        panel.hidden = panel.dataset.settingsPanel !== nextTabId;
      });

      localStorage.setItem(storageKey, nextTabId);
    }

    settingsTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const tabId = tab.dataset.settingsTab;
        activateSettingsTab(tabId);
        // Der Direktlink ändert sich ohne Scrollsprung oder weiteren Verlaufseintrag.
        window.history.replaceState(window.history.state, "", "#" + tabId);
      });
    });

    function activateSettingsFromLink() {
      const target = window.location.hash.slice(1);
      const linkedTab = settingsTabs.find((tab) =>
        tab.dataset.settingsTab === target ||
        tab.getAttribute("aria-controls") === target ||
        (tab.dataset.settingsAlias || "").split(" ").includes(target)
      );
      activateSettingsTab(linkedTab?.dataset.settingsTab || localStorage.getItem(storageKey));
    }

    window.addEventListener("hashchange", activateSettingsFromLink);
    activateSettingsFromLink();
  }

  const updateCheckButton = document.querySelector("[data-update-check]");
  if (updateCheckButton) {
    const updateStatus = document.querySelector("[data-update-status]");

    function setUpdateStatus(text, state = "") {
      if (!updateStatus) return;
      updateStatus.textContent = text;
      updateStatus.dataset.state = state;
    }

    updateCheckButton.addEventListener("click", async () => {
      updateCheckButton.disabled = true;
      setUpdateStatus("GitHub Releases werden geprüft...", "loading");

      try {
        const response = await fetch("/einstellungen/update-check", {
          headers: { Accept: "application/json" }
        });
        const result = await response.json();
        document.querySelectorAll('[data-system-update-state]').forEach(node=>{
          node.querySelector('[data-system-update-label]').textContent=result.ok ? result.hasUpdate ? 'Neue Version verfügbar: '+result.latestVersion : 'Keine neuere Version gefunden' : 'Prüfung nicht möglich';
          const time=node.querySelector('[data-system-update-time]'),date=new Date(result.checkedAt);
          time.hidden=!result.checkedAt || Number.isNaN(date.getTime());time.textContent=time.hidden?'':'Letzte Prüfung: '+date.toLocaleString('de-DE',{timeZone:'Europe/Berlin'});
        });

        if (!result.ok) {
          setUpdateStatus(result.message || "Update-Prüfung konnte nicht ausgeführt werden.", "warning");
          return;
        }

        if (result.hasUpdate) {
          const releaseInfo = result.releaseName ? ` (${result.releaseName})` : "";
          setUpdateStatus(`Neue Version verfügbar: ${result.latestVersion}${releaseInfo}.`, "success");
          return;
        }

        if (result.message) {
          setUpdateStatus(result.message, "warning");
          return;
        }

        setUpdateStatus(`Aktuell: ${result.currentVersion}. Keine neuere Version gefunden.`, "success");
      } catch (error) {
        setUpdateStatus(`Update-Prüfung fehlgeschlagen: ${error.message}`, "warning");
      } finally {
        updateCheckButton.disabled = false;
      }
    });
  }

  initEdokuAutosave();

  // * INFO: Einheitlicher Löschbutton für wiederholbare Formularbereiche. Der passende
  // * INFO: Container wird entfernt; dadurch bleiben die bestehenden Backend-Normalisierungen unverändert.
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-delete-row]");
    if (!button) return;

    event.preventDefault();
    const label = button.dataset.deleteLabel || "diesen Eintrag";
    if (deleteConfirmDialogsEnabled() && !window.confirm(`${label} wirklich löschen?`)) return;

    const row = button.closest("tr") || button.closest("[data-system-default-card]") || button.closest("[data-leistungsbereich-card]");
    const form = button.closest("form");
    if (row) row.remove();
    submitAutosaveForm(form);
  });

  // * INFO: Generisches Tab-System. tab-shell ist eine Layout-Sonderform, bei der Panels sichtbar bleiben.
  document.querySelectorAll("[data-tabs]").forEach((tabRoot) => {
    const tabs = Array.from(tabRoot.querySelectorAll("[data-tab-target]"));
    const panels = Array.from(tabRoot.querySelectorAll("[data-tab-panel]"));
    if (tabRoot.classList.contains("tab-shell")) {
      tabs.forEach((tab) => {
        tab.setAttribute("aria-hidden", "true");
        tab.tabIndex = -1;
      });
      panels.forEach((panel) => {
        panel.hidden = false;
        panel.removeAttribute("role");
      });
      return;
    }
    const storageKey = `dm-tab-${window.location.pathname}-${tabRoot.dataset.tabs || "default"}`;

    function activateTab(tabId) {
      const fallback = tabs[0] ? tabs[0].dataset.tabTarget : "";
      const nextTab = tabs.some((tab) => tab.dataset.tabTarget === tabId) ? tabId : fallback;

      tabs.forEach((tab) => {
        const active = tab.dataset.tabTarget === nextTab;
        tab.classList.toggle("active", active);
        tab.setAttribute("aria-selected", active ? "true" : "false");
      });

      panels.forEach((panel) => {
        panel.hidden = panel.dataset.tabPanel !== nextTab;
      });

      if (nextTab) localStorage.setItem(storageKey, nextTab);
    }

    tabs.forEach((tab) => {
      tab.setAttribute("role", "tab");
      tab.addEventListener("click", () => activateTab(tab.dataset.tabTarget));
    });

    panels.forEach((panel) => {
      panel.setAttribute("role", "tabpanel");
    });

    const tabFromHash = window.location.hash ? window.location.hash.slice(1) : "";
    activateTab(tabFromHash || localStorage.getItem(storageKey));
  });

  // Document navigation is browser-local; selecting/filtering never changes export data.
  const pdfLayout = document.querySelector('[data-pdf-preview-layout]');
  if (pdfLayout) {
    const choices = Array.from(pdfLayout.querySelectorAll('[data-pdf-preview-select]'));
    const items = Array.from(pdfLayout.querySelectorAll('.pdf-tree-item'));
    const frame = pdfLayout.querySelector('[data-pdf-preview-frame]');
    const currentTitle = pdfLayout.querySelector('[data-pdf-current-title]');
    const openLink = pdfLayout.querySelector('[data-pdf-preview-open]');
    const search = pdfLayout.querySelector('[data-pdf-preview-search]');
    const groups = Array.from(pdfLayout.querySelectorAll('.pdf-tree-group'));
    const empty = pdfLayout.querySelector('[data-pdf-search-empty]');
    let savedOpen = null;
    const normalize = value => String(value || '').normalize('NFKC').toLocaleLowerCase('de');
    const resizePreview = () => {
      if (pdfLayout.getClientRects().length) {
        pdfLayout.style.setProperty('--pdf-workspace-height', `${Math.max(360, Math.floor(window.innerHeight - pdfLayout.getBoundingClientRect().top - 16))}px`);
      }
    };
    const select = (choice, load = true) => {
      const source = choice.dataset.pdfSrc;
      if (!source || !frame) return;
      if (load && !choice.classList.contains('active')) frame.src = `${source}#toolbar=1`;
      choices.forEach(entry => {
        entry.classList.toggle('active', entry === choice);
        if (entry === choice) entry.setAttribute('aria-current', 'true');
        else entry.removeAttribute('aria-current');
      });
      const title = choice.dataset.pdfTitle || choice.textContent.trim();
      frame.title = `PDF-Vorschau: ${title}`;
      if (currentTitle) { currentTitle.textContent = title; currentTitle.title = title; }
      if (openLink) { openLink.href = source; openLink.setAttribute('aria-label', `${title} in neuem Tab öffnen`); }
      const group = choice.closest('.pdf-tree-group');
      if (group) group.open = true;
    };
    choices.forEach(choice => choice.addEventListener('click', () => select(choice)));
    const active = choices.find(choice => choice.classList.contains('active'));
    if (active) select(active, false);
    search?.addEventListener('input', () => {
      const query = normalize(search.value).trim();
      if (query && !savedOpen) savedOpen = new Map(groups.map(group => [group, group.open]));
      items.forEach(item => { item.hidden = Boolean(query && !normalize(item.textContent).includes(query)); });
      groups.forEach(group => {
        const groupMatches = query && normalize(group.querySelector('summary span')?.textContent).includes(query);
        if (groupMatches) group.querySelectorAll('.pdf-tree-item').forEach(item => { item.hidden = false; });
        const matches = Array.from(group.querySelectorAll('.pdf-tree-item')).some(item => !item.hidden);
        group.hidden = Boolean(query && !matches && !groupMatches);
        if (query) group.open = matches || groupMatches;
        else if (savedOpen) group.open = savedOpen.get(group) || Boolean(group.querySelector('.pdf-tree-item.active'));
      });
      if (empty) empty.hidden = items.some(item => !item.hidden) || groups.some(group => !group.hidden);
      if (!query) savedOpen = null;
    });
    pdfLayout.querySelector('[data-pdf-tree-collapse]')?.addEventListener('click', () => {
      if (search?.value) { search.value = ''; search.dispatchEvent(new Event('input')); }
      groups.forEach(group => { group.open = false; });
    });
    window.addEventListener('resize', resizePreview);
    pdfLayout.closest('[data-tabs]')?.addEventListener('click', event => {
      if (event.target.closest('[data-tab-target]')) requestAnimationFrame(resizePreview);
    });
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(resizePreview);
      for (const element of [siteHeader, pageSubmenu, pdfLayout.closest('.tab-panel')]) if (element) observer.observe(element);
    }
    requestAnimationFrame(resizePreview);
  }

  // * INFO: Matrix-Spalten können lokal verbreitert/verkleinert werden.
  // ? WARUM: Die Breiten bleiben im Browser gespeichert und beeinflussen keine Projektdaten.
  document.querySelectorAll("[data-resizable-table]").forEach((table) => {
    const storageKey = `edoku-column-widths-${table.dataset.resizeKey || window.location.pathname}`;
    const headers = Array.from(table.querySelectorAll("thead th"));
    let savedWidths = {};
    try {
      savedWidths = JSON.parse(localStorage.getItem(storageKey) || "{}");
    } catch {
      savedWidths = {};
    }

    function applyWidth(index, width) {
      const px = `${Math.max(72, Math.round(width))}px`;
      table.querySelectorAll(`tr > *:nth-child(${index + 1})`).forEach((cell) => {
        cell.style.width = px;
        cell.style.minWidth = px;
        cell.style.maxWidth = px;
      });
    }

    headers.forEach((header, index) => {
      if (savedWidths[index]) applyWidth(index, savedWidths[index]);

      const handle = document.createElement("span");
      handle.className = "column-resize-handle";
      handle.setAttribute("aria-hidden", "true");
      header.appendChild(handle);

      handle.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        const startX = event.clientX;
        const startWidth = header.getBoundingClientRect().width;
        table.classList.add("is-resizing");
        handle.setPointerCapture(event.pointerId);

        function onMove(moveEvent) {
          const nextWidth = startWidth + moveEvent.clientX - startX;
          applyWidth(index, nextWidth);
        }

        function onUp(upEvent) {
          const nextWidth = header.getBoundingClientRect().width;
          savedWidths[index] = Math.max(72, Math.round(nextWidth));
          localStorage.setItem(storageKey, JSON.stringify(savedWidths));
          table.classList.remove("is-resizing");
          handle.releasePointerCapture(upEvent.pointerId);
          handle.removeEventListener("pointermove", onMove);
          handle.removeEventListener("pointerup", onUp);
          handle.removeEventListener("pointercancel", onUp);
        }

        handle.addEventListener("pointermove", onMove);
        handle.addEventListener("pointerup", onUp);
        handle.addEventListener("pointercancel", onUp);
      });
    });
  });

  // * INFO: Standardkapitel beim Upload anhand der gewählten Anhangskategorie setzen.
  const attachmentCategoryDefaultsNode = document.querySelector("#attachment-category-defaults-json");
  if (attachmentCategoryDefaultsNode) {
    const attachmentCategoryDefaults = JSON.parse(attachmentCategoryDefaultsNode.textContent || "{}");
    document.querySelectorAll(".attachment-upload select[name='category'], .attachment-detail-form select[name='category']").forEach((select) => {
      select.addEventListener("change", () => {
        const form = select.closest("form");
        const chapterInput = form ? form.querySelector("input[name='kapitel']") : null;
        const defaults = attachmentCategoryDefaults[select.value] || {};
        if (chapterInput && defaults.kapitel) chapterInput.value = defaults.kapitel;
      });
    });
  }

  // * INFO: Markiert aktive Hash-Tabs in älteren Abschnittsnavigationen.
  const hashSectionLinks = Array.from(document.querySelectorAll(".section-tabs a[href*='#']"));
  if (hashSectionLinks.length) {
    function updateHashTabs() {
      const currentHash = window.location.hash || hashSectionLinks[0].hash;
      hashSectionLinks.forEach((link) => {
        link.classList.toggle("active", link.hash === currentHash);
      });
    }

    hashSectionLinks.forEach((link) => {
      link.addEventListener("click", () => {
        window.setTimeout(updateHashTabs, 0);
      });
    });

    window.addEventListener("hashchange", updateHashTabs);
    updateHashTabs();
  }

  // * INFO: Sortierbare Tabellen für Brandschutz, Gerätelisten und ähnliche Übersichten.
  document.querySelectorAll("[data-sortable-table]").forEach((table) => {
    const tbody = table.querySelector("tbody");
    if (!tbody) return;

    function cellValue(row, index) {
      const cell = row.children[index];
      if (!cell) return "";
      if (cell.dataset.sortValue !== undefined) return cell.dataset.sortValue;
      const field = cell.querySelector("input, select, textarea");
      if (field) {
        if (field.type === "checkbox") return field.checked ? "1" : "0";
        return field.value || "";
      }
      return cell.textContent || "";
    }

    table.querySelectorAll("[data-sortable-column]").forEach((header, index) => {
      header.tabIndex = 0;
      header.setAttribute("role", "button");
      header.setAttribute("aria-sort", "none");

      function sortRows() {
        const direction = header.dataset.sortDirection === "asc" ? "desc" : "asc";
        table.querySelectorAll("[data-sortable-column]").forEach((item) => {
          item.dataset.sortDirection = "";
          item.setAttribute("aria-sort", "none");
        });
        header.dataset.sortDirection = direction;
        header.setAttribute("aria-sort", direction === "asc" ? "ascending" : "descending");

        const rows = Array.from(tbody.querySelectorAll("tr"));
        rows.sort((a, b) => {
          const left = cellValue(a, index).trim();
          const right = cellValue(b, index).trim();
          const numericLeft = Number(left.replace(",", "."));
          const numericRight = Number(right.replace(",", "."));
          const result = !Number.isNaN(numericLeft) && !Number.isNaN(numericRight)
            ? numericLeft - numericRight
            : left.localeCompare(right, "de", { numeric: true, sensitivity: "base" });
          return direction === "asc" ? result : -result;
        });
        rows.forEach((row) => tbody.appendChild(row));
      }

      header.addEventListener("click", sortRows);
      header.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          sortRows();
        }
      });
    });
  });

  initEdokuDeviceLists({ trashIconMarkup });

  const templatePreview = document.querySelector("[data-template-preview]");
  if (templatePreview) {
    const previewKey = templatePreview.dataset.templatePreview;
    const fields = document.querySelectorAll(`[data-template-key="${previewKey}"]`);

    // * INFO: Live-Vorschau für den Formulargenerator in den Einstellungen.
    function templateField(name) {
      return document.querySelector(`[data-template-key="${previewKey}"][data-template-field="${name}"]`);
    }

    function setHidden(selector, hidden) {
      const node = templatePreview.querySelector(selector);
      if (node) node.hidden = hidden;
    }

    function updateTemplatePreview() {
      const prefix = templateField("titelPraefix") ? templateField("titelPraefix").value : "";
      const fallback = templateField("titelFallback") ? templateField("titelFallback").value : "";
      const title = templatePreview.querySelector("[data-preview-title]");
      if (title) {
        title.textContent = `${prefix}${fallback || "Formular"}`;
        title.style.textAlign = templateField("titleAlign") ? templateField("titleAlign").value : "left";
      }

      const body = templatePreview.querySelector("[data-preview-body]");
      if (body && templateField("bodyText")) body.textContent = templateField("bodyText").value;

      const signature = templatePreview.querySelector("[data-preview-signature-label]");
      if (signature && templateField("signatureLabel")) signature.textContent = templateField("signatureLabel").value;

      if (templateField("fontSizeTitle")) {
        templatePreview.style.setProperty("--preview-title-size", `${templateField("fontSizeTitle").value}px`);
      }
      if (templateField("fontSizeBody")) {
        templatePreview.style.setProperty("--preview-body-size", `${templateField("fontSizeBody").value}px`);
      }
      if (templateField("margin")) {
        templatePreview.style.setProperty("--preview-margin", `${templateField("margin").value}px`);
      }

      setHidden("[data-preview-project]", templateField("showProjectHeader") && !templateField("showProjectHeader").checked);
      setHidden("[data-preview-leistungsbereich]", templateField("showLeistungsbereich") && !templateField("showLeistungsbereich").checked);
      setHidden("[data-preview-normen]", templateField("showNormen") && !templateField("showNormen").checked);
      setHidden("[data-preview-signature]", templateField("showSignature") && !templateField("showSignature").checked);
      setHidden("[data-preview-footer]", templateField("showFooter") && !templateField("showFooter").checked);
    }

    fields.forEach((field) => {
      field.addEventListener("input", updateTemplatePreview);
      field.addEventListener("change", updateTemplatePreview);
    });
    updateTemplatePreview();
  }

  const systemConfigNode = document.querySelector("#system-config-json");
  if (systemConfigNode) {
    const systemConfig = JSON.parse(systemConfigNode.textContent);
    const byName = new Map((systemConfig.leistungsbereiche || []).map((entry) => [entry.name, entry]));

    // * INFO: Aktualisiert abhängige System-/Dokumentart-Auswahlen nach Herstellerwechsel.
    document.querySelectorAll("[data-system-hersteller]").forEach((select) => {
      select.addEventListener("change", () => {
        const section = select.closest("[data-system-section]");
        const bereich = byName.get(section.dataset.leistungsbereich);
        const hersteller = (bereich.hersteller || []).find((entry) => entry.name === select.value) || {};
        const systemartSelect = section.querySelector("[data-systemart-select]");
        const herstellerSystemSelect = section.querySelector("[data-hersteller-system-select]");
        const dokumentarten = section.querySelector("[data-dokumentarten]");

        systemartSelect.innerHTML = "";
        (hersteller.systemarten || []).forEach((systemart) => {
          const option = document.createElement("option");
          option.value = systemart;
          option.textContent = systemart;
          systemartSelect.appendChild(option);
        });

        if (herstellerSystemSelect) {
          herstellerSystemSelect.innerHTML = "";
          (hersteller.systeme || []).forEach((system) => {
            const option = document.createElement("option");
            option.value = system;
            option.textContent = system;
            herstellerSystemSelect.appendChild(option);
          });
        }

        dokumentarten.querySelectorAll("label").forEach((label) => label.remove());
        (hersteller.dokumentarten || []).forEach((dokumentart) => {
          const label = document.createElement("label");
          label.className = "checkbox-card compact";
          const input = document.createElement("input");
          input.type = "checkbox";
          input.name = dokumentarten.dataset.namePrefix;
          input.value = dokumentart;
          input.checked = true;
          const span = document.createElement("span");
          span.textContent = dokumentart;
          label.append(input, span);
          dokumentarten.appendChild(label);
        });
      });
    });
  }

  const pdfModal = document.querySelector("[data-pdf-modal]");
  if (pdfModal) {
    const pdfFrame = pdfModal.querySelector("[data-pdf-modal-frame]");
    const pdfTitle = pdfModal.querySelector("[data-pdf-modal-title]");

    // * INFO: Öffnet vorhandene Projekt-PDFs in einem Overlay, ohne die aktuelle Seite zu verlassen.
    function openPdfModal(button) {
      const source = button.dataset.pdfSrc;
      if (!source || !pdfFrame) return;
      if (pdfTitle) pdfTitle.textContent = button.dataset.pdfTitle || "PDF-Vorschau";
      pdfFrame.src = source;
      pdfModal.hidden = false;
      document.body.classList.add("modal-open");
    }

    function closePdfModal() {
      pdfModal.hidden = true;
      if (pdfFrame) pdfFrame.src = "about:blank";
      if (!document.querySelector("[data-attachment-modal]:not([hidden]), [data-user-modal]:not([hidden]), [data-template-modal]:not([hidden])")) {
        document.body.classList.remove("modal-open");
      }
    }

    document.addEventListener("click", (event) => {
      const openButton = event.target.closest("[data-pdf-modal-open]");
      if (openButton) {
        event.preventDefault();
        openPdfModal(openButton);
        return;
      }

      if (event.target.closest("[data-pdf-modal-close]")) {
        event.preventDefault();
        closePdfModal();
      }
    });

    document.addEventListener("keydown", (event) => {
      if (!pdfModal.hidden && event.key === "Escape") closePdfModal();
    });
  }
});
