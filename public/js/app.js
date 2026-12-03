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
    const systemWrite = pathname.startsWith("/einstellungen") || /^\/geraetelisten\/[^/]+\/vorlagen$/.test(pathname);
    if ((role === "viewer" && pathname !== "/logout") || (systemWrite && role !== "systemadmin")) {
      form.removeAttribute("data-autosave");
      form.title = systemWrite ? "Änderungen nur durch Systemadmins." : "Dieses Konto darf nur lesen.";
      for (const control of form.querySelectorAll("input,select,textarea,button")) control.disabled = true;
    }
  }
  const notices = document.querySelectorAll(".notice:not([data-persistent])");
  const themeToggle = document.querySelector("[data-theme-toggle]");

  // * INFO: Statusmeldungen für Screenreader als dynamische Hinweise markieren.
  notices.forEach((notice) => {
    notice.setAttribute("role", "status");
    // * INFO: Toasts verschwinden automatisch, damit sie Arbeitsbereiche nicht verdecken.
    window.setTimeout(() => {
      notice.classList.add("is-hiding");
      window.setTimeout(() => {
        if (notice.parentElement) notice.remove();
      }, 220);
    }, 4200);
  });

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

  let refreshThemePreview;
  function applyThemeMode(mode) {
    const theme = resolveEdokuThemeMode(mode);
    document.documentElement.setAttribute("data-theme", theme);
    updateThemeButton(theme);
    refreshThemePreview?.();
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

  // * INFO: Anhänge werden aus der Dateiliste in ihrem Bearbeitungsdialog geöffnet.
  // * INFO: Gespeichert wird in diesen Dialogen bewusst nur über den Speichern-Button.
  const attachmentList = document.querySelector('.attachment-list-scroll');
  if (attachmentList) {
    const resizeAttachmentList = () => {
      const viewportHeight = window.visualViewport?.height || window.innerHeight;
      const top = attachmentList.getBoundingClientRect().top + window.scrollY;
      const minimum = Math.min(180, viewportHeight / 2);
      const cardStyle = getComputedStyle(attachmentList.closest('.attachment-list-card'));
      const pageStyle = getComputedStyle(attachmentList.closest('main'));
      const bottomSpace = (parseFloat(cardStyle.paddingBottom) || 0) + (parseFloat(pageStyle.paddingBottom) || 0) + (parseFloat(pageStyle.marginBottom) || 0) + 8;
      attachmentList.style.setProperty('--attachment-list-height', `${Math.max(minimum, Math.floor(viewportHeight - top - bottomSpace))}px`);
    };
    resizeAttachmentList();
    window.addEventListener('resize', resizeAttachmentList);
    window.visualViewport?.addEventListener('resize', resizeAttachmentList);
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(resizeAttachmentList);
      document.querySelectorAll('.attachment-topline, .attachment-list-head').forEach(element => observer.observe(element));
    }
    document.fonts?.ready.then(resizeAttachmentList);
  }
  const attachmentModals = Array.from(document.querySelectorAll("[data-attachment-modal]"));
  if (attachmentModals.length) {
    document.addEventListener('change', event => {
      if (!event.target.matches('[data-attachment-photo-category]')) return;
      const assignment = event.target.closest('form').querySelector('[data-attachment-firestop-assignment]');
      if (!assignment) return;
      assignment.hidden = event.target.value !== 'Brandschottungsfotos';
      assignment.querySelectorAll('input').forEach(input => { input.disabled = assignment.hidden; });
    });
    const attachmentModalTriggers = new WeakMap();
    function openAttachmentModal(modal) {
      if (!modal) return;
      attachmentModalTriggers.set(modal, document.activeElement);
      // Bearbeitungsdialoge aus dem Scrollbereich lösen; Uploadfelder bleiben in ihrem Formular.
      if (modal.dataset.attachmentModal !== 'upload') document.body.appendChild(modal);
      modal.hidden = false;
      document.body.classList.add("modal-open");
      const firstField = modal.querySelector(".attachment-detail-form input[name='title']") || modal.querySelector("input:not([type='hidden']), select, textarea, button");
      if (firstField) firstField.focus();
    }

    function closeAttachmentModal(modal) {
      if (!modal) return;
      modal.hidden = true;
      if (!document.querySelector("[data-attachment-modal]:not([hidden]), [data-user-modal]:not([hidden]), [data-template-modal]:not([hidden]), [data-pdf-modal]:not([hidden])")) {
        document.body.classList.remove("modal-open");
      }
      const trigger = attachmentModalTriggers.get(modal);
      if (trigger?.isConnected) trigger.focus({preventScroll: true});
    }

    document.addEventListener("click", (event) => {
      const openButton = event.target.closest("[data-attachment-modal-open]");
      if (openButton) {
        openAttachmentModal(document.querySelector(`[data-attachment-modal="${openButton.dataset.attachmentModalOpen}"]`));
        return;
      }

      const uploadButton = event.target.closest("[data-attachment-upload-open]");
      if (uploadButton) {
        const form = uploadButton.closest("[data-attachment-upload-form]");
        const fileInput = form ? form.querySelector('input[type="file"][name="anhang"]') : null;
        if (fileInput && !fileInput.files.length) {
          fileInput.reportValidity();
          return;
        }
        openAttachmentModal(form ? form.querySelector('[data-attachment-modal="upload"]') : null);
        return;
      }

      const closeButton = event.target.closest("[data-attachment-modal-close]");
      if (closeButton) {
        closeAttachmentModal(closeButton.closest("[data-attachment-modal]"));
      }
    });
    document.addEventListener('keydown', event => {
      if (document.querySelector('[data-pdf-modal]:not([hidden])')) return;
      const modal = attachmentModals.find(element => !element.hidden);
      if (!modal) return;
      if (event.key === 'Escape') { event.preventDefault(); closeAttachmentModal(modal); }
      if (event.key === 'Tab') {
        const fields = Array.from(modal.querySelectorAll('a[href], button, input:not([type="hidden"]), select, textarea, summary')).filter(field => !field.disabled && field.getClientRects().length);
        const target = event.shiftKey && document.activeElement === fields[0] ? fields.at(-1) : !event.shiftKey && document.activeElement === fields.at(-1) ? fields[0] : null;
        if (target) { event.preventDefault(); target.focus(); }
      }
    });
  }

  // * INFO: Die Benutzerliste bleibt kompakt; Rollen, Passwort und Status werden in einem Dialog bearbeitet.
  const userModals = Array.from(document.querySelectorAll("[data-user-modal]"));
  if (userModals.length) {
    const userModalTriggers = new WeakMap();
    let activeUserModal = null;
    const userModalFields = modal => Array.from(modal.querySelectorAll('button, input:not([type="hidden"]), select, textarea, a[href], [tabindex="0"]'))
      .filter(field => !field.disabled && field.getClientRects().length);
    function openUserModal(modal) {
      if (!modal) return;
      userModalTriggers.set(modal, document.activeElement);
      // Dialog aus Tabellen-/Tabcontainern lösen; deren Feld- und Scrollregeln gelten hier nicht.
      document.body.appendChild(modal);
      activeUserModal = modal;
      modal.hidden = false;
      document.body.classList.add("modal-open");
      const firstField = modal.querySelector('.user-modal-form select:not(:disabled), .user-modal-form input:not([type="hidden"]):not(:disabled)') || userModalFields(modal)[0];
      if (firstField) firstField.focus();
    }

    function closeUserModal(modal) {
      if (!modal) return;
      modal.hidden = true;
      activeUserModal = null;
      if (!document.querySelector("[data-attachment-modal]:not([hidden]), [data-user-modal]:not([hidden]), [data-template-modal]:not([hidden]), [data-pdf-modal]:not([hidden])")) {
        document.body.classList.remove("modal-open");
      }
      const trigger = userModalTriggers.get(modal);
      if (trigger?.isConnected) trigger.focus();
    }

    document.addEventListener("click", (event) => {
      const openButton = event.target.closest("[data-user-modal-open]");
      if (openButton) {
        openUserModal(document.querySelector(`[data-user-modal="${openButton.dataset.userModalOpen}"]`));
        return;
      }

      const closeButton = event.target.closest("[data-user-modal-close]");
      if (closeButton) {
        closeUserModal(closeButton.closest("[data-user-modal]"));
      }
      if (event.target.matches(".user-modal-backdrop")) closeUserModal(event.target.closest("[data-user-modal]"));
    });
    document.addEventListener("keydown", event => {
      if (!activeUserModal) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeUserModal(activeUserModal);
      } else if (event.key === "Tab") {
        const fields = userModalFields(activeUserModal);
        const first = fields[0], last = fields.at(-1);
        if (!first) return;
        if (event.shiftKey && (document.activeElement === first || !activeUserModal.contains(document.activeElement))) {
          event.preventDefault(); last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || !activeUserModal.contains(document.activeElement))) {
          event.preventDefault(); first.focus();
        }
      }
    });
  }

  // * INFO: Gerätelisten-Vorlagen werden kompakt gelistet und erst im Dialog bearbeitet.
  const templateModals = Array.from(document.querySelectorAll("[data-template-modal]"));
  if (templateModals.length) {
    function openTemplateModal(modal) {
      if (!modal) return;
      modal.hidden = false;
      document.body.classList.add("modal-open");
      const firstField = modal.querySelector("input:not([type='hidden']), button");
      if (firstField) firstField.focus();
    }

    function closeTemplateModal(modal) {
      if (!modal) return;
      modal.hidden = true;
      if (!document.querySelector("[data-attachment-modal]:not([hidden]), [data-user-modal]:not([hidden]), [data-template-modal]:not([hidden]), [data-pdf-modal]:not([hidden])")) {
        document.body.classList.remove("modal-open");
      }
    }

    document.addEventListener("click", (event) => {
      const openButton = event.target.closest("[data-template-modal-open]");
      if (openButton) {
        openTemplateModal(document.querySelector(`[data-template-modal="${openButton.dataset.templateModalOpen}"]`));
        return;
      }

      const closeButton = event.target.closest("[data-template-modal-close]");
      if (closeButton) {
        closeTemplateModal(closeButton.closest("[data-template-modal]"));
      }
    });
  }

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
        tab.dataset.settingsAlias === target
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

  // ! WICHTIG: Auto-Save für Formulare mit data-autosave. Änderungen werden verzögert
  // ? WARUM: Parallele Speichervorgänge werden über pending nachgezogen, damit keine Eingabe verloren geht.
  const autosaveForms = Array.from(document.querySelectorAll("form[data-autosave]"));
  if (autosaveForms.length) {
    const autosaveStatus = document.createElement("div");
    autosaveStatus.className = "autosave-status";
    autosaveStatus.textContent = "Auto-Save aktiv";
    document.body.appendChild(autosaveStatus);

    function setAutosaveStatus(text, state = "") {
      autosaveStatus.textContent = text;
      autosaveStatus.dataset.state = state;
    }

    autosaveForms.forEach((form) => {
      let timer = null;
      let saving = false;
      let pending = false;

      async function saveForm() {
        if (saving) {
          pending = true;
          return;
        }

        saving = true;
        pending = false;
        setAutosaveStatus("Speichert...", "saving");

        try {
          const response = await fetch(form.action, {
            method: form.method || "post",
            body: new URLSearchParams(new FormData(form)),
            headers: {
              Accept: "application/json",
              "X-CSRF-Token": document.querySelector('meta[name="csrf-token"]')?.content || "",
              "Content-Type": "application/x-www-form-urlencoded"
            }
          });
          const payload = await response.json();
          if (!response.ok || !payload.ok) {
            throw new Error(payload.error || "Speichern fehlgeschlagen");
          }
          if (payload.projectDataRevision) {
            const meta=document.querySelector('meta[name="edoku-project-revision"]');
            if(meta)meta.content=payload.projectDataRevision;
            document.querySelectorAll('input[name="_projectRevision"]').forEach(input=>{input.value=payload.projectDataRevision;});
          }
          setAutosaveStatus("Gespeichert", "saved");
        } catch (error) {
          setAutosaveStatus(error.message || "Speicherfehler", "error");
        } finally {
          saving = false;
          if (pending) saveForm();
        }
      }

      function scheduleSave(delay = 700) {
        window.clearTimeout(timer);
        setAutosaveStatus("Änderung erkannt", "dirty");
        timer = window.setTimeout(saveForm, delay);
      }

      form.addEventListener("input", (event) => {
        if (event.target.matches("input, select, textarea")) scheduleSave();
      });

      form.addEventListener("change", (event) => {
        if (event.target.matches("input, select, textarea")) scheduleSave(150);
      });

      form.addEventListener("submit", async (event) => {
        if (event.submitter && event.submitter.dataset.noAutosave === "true") return;
        event.preventDefault();
        window.clearTimeout(timer);
        await saveForm();
      });
    });
  }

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

  const themeEditor = document.querySelector("[data-theme-editor]");
  const themePresetsNode = document.querySelector("#theme-presets-json");
  if (themeEditor) {
    const presets = themePresetsNode ? JSON.parse(themePresetsNode.textContent || "{}") : {};
    const rootStyle = document.documentElement.style;
    const themeAliasMap = {
      "--color-bg-light": [],
      "--color-bg-dark": [],
      "--color-surface": ["--surface-solid"],
      "--color-surface-muted": ["--surface-muted"],
      "--color-surface-dark": [],
      "--color-surface-muted-dark": [],
      "--color-text": ["--text"],
      "--color-text-muted": ["--muted"],
      "--color-text-dark": [],
      "--color-text-muted-dark": [],
      "--color-border": ["--border", "--line"],
      "--color-border-dark": [],
      "--color-primary": ["--accent"],
      "--color-button-primary": ["--primary"],
      "--color-warning": ["--warning"],
      "--color-danger": ["--danger"],
      "--color-success": ["--success"],
      "--radius-button": [],
      "--border-width": [],
      "--spacing-md": [],
      "--page-spacing": [],
      "--card-spacing": [],
      "--form-spacing": [],
      "--table-row-height": [],
      "--font-size-base": [],
      "--font-size-heading": [],
      "--font-size-label": [],
      "--font-size-button": [],
      "--line-height-base": []
    };

    function fieldValue(name, fallback = "") {
      const input = themeEditor.querySelector(`[name="${name}"]`);
      return input ? input.value : fallback;
    }

    // ! WICHTIG: Hält die alten CSS-Aliase synchron, damit bestehende Komponenten sofort
    // ! WICHTIG: auf geänderte Light-/Dark-Farben reagieren.
    function syncResolvedThemeAliases() {
      const isDark = document.documentElement.dataset.theme === "dark";
      const bg = isDark ? fieldValue("bgDark") : fieldValue("bgLight");
      const surface = isDark ? fieldValue("surfaceDark", fieldValue("surface")) : fieldValue("surface");
      const surfaceMuted = isDark ? fieldValue("surfaceMutedDark", fieldValue("surfaceMuted")) : fieldValue("surfaceMuted");
      const text = isDark ? fieldValue("textDark", fieldValue("text")) : fieldValue("text");
      const muted = isDark ? fieldValue("textMutedDark", fieldValue("textMuted")) : fieldValue("textMuted");
      const border = isDark ? fieldValue("borderDark", fieldValue("border")) : fieldValue("border");

      if (bg) rootStyle.setProperty("--bg", bg);
      if (surface) {
        rootStyle.setProperty("--color-surface", surface);
        rootStyle.setProperty("--surface-solid", surface);
        rootStyle.setProperty("--surface", `color-mix(in srgb, ${surface} 82%, transparent)`);
      }
      if (surfaceMuted) {
        rootStyle.setProperty("--color-surface-muted", surfaceMuted);
        rootStyle.setProperty("--surface-muted", `color-mix(in srgb, ${surfaceMuted} 86%, transparent)`);
      }
      if (text) {
        rootStyle.setProperty("--color-text", text);
        rootStyle.setProperty("--text", text);
      }
      if (muted) {
        rootStyle.setProperty("--color-text-muted", muted);
        rootStyle.setProperty("--muted", muted);
      }
      if (border) {
        rootStyle.setProperty("--color-border", border);
        rootStyle.setProperty("--border", `color-mix(in srgb, ${border} 48%, transparent)`);
        rootStyle.setProperty("--line", `color-mix(in srgb, ${border} 48%, transparent)`);
      }
      const primary = fieldValue("buttonPrimary");
      if (primary) {
        const hover = themeButtonHover(primary);
        rootStyle.setProperty("--color-primary-hover", hover);
        rootStyle.setProperty("--primary-strong", hover);
        rootStyle.setProperty("--on-primary", themeContrastInk(primary));
        rootStyle.setProperty("--on-primary-hover", themeContrastInk(hover));
      }
      const danger = fieldValue("danger");
      if (danger) rootStyle.setProperty("--on-danger", themeContrastInk(danger));
    }

    function applyThemeInput(input) {
      if (!input.dataset.themeVar) return;
      const value = `${input.value}${input.dataset.themeUnit || ""}`;
      rootStyle.setProperty(input.dataset.themeVar, value);
      (themeAliasMap[input.dataset.themeVar] || []).forEach((alias) => rootStyle.setProperty(alias, value));
      if (input.dataset.themeVar === "--color-button-primary") {
        rootStyle.setProperty("--primary-strong", `color-mix(in srgb, ${input.value} 82%, #000)`);
      }
      // Die Vorschau setzt Inline-Farben, die bei jedem Moduswechsel neu aufgelöst werden müssen.
      refreshThemePreview = syncResolvedThemeAliases;
      syncResolvedThemeAliases();
    }

    function setInput(name, value) {
      const input = themeEditor.querySelector(`[name="${name}"]`);
      if (!input || typeof value === "undefined") return;
      input.value = value;
      applyThemeInput(input);
    }

    function applyPreset(presetKey) {
      const preset = presets[presetKey];
      if (!preset) return;
      setInput("preset", presetKey);
      setInput("name", preset.name || presetKey);
      const modeInput = themeEditor.querySelector(`[name="mode"][value="${preset.mode || "light"}"]`);
      if (modeInput) {
        modeInput.checked = true;
        applyThemeMode(modeInput.value);
      }
      Object.entries(preset.colors || {}).forEach(([key, value]) => setInput(key, value));
      Object.entries(preset.shape || {}).forEach(([key, value]) => setInput(key, value));
      setInput("shadowStrength", preset.shadow ? preset.shadow.strength : "");
      setInput("shadowSoftness", preset.shadow ? preset.shadow.softness : "");
      setInput("globalSpacing", preset.spacing ? preset.spacing.global : "");
      setInput("pageSpacing", preset.spacing ? preset.spacing.page : "");
      setInput("cardSpacing", preset.spacing ? preset.spacing.card : "");
      setInput("formSpacing", preset.spacing ? preset.spacing.form : "");
      setInput("tableRowHeight", preset.spacing ? preset.spacing.tableRowHeight : "");
      setInput("fontSizeBase", preset.typography ? preset.typography.base : "");
      setInput("fontSizeHeading", preset.typography ? preset.typography.heading : "");
      setInput("fontSizeLabel", preset.typography ? preset.typography.label : "");
      setInput("fontSizeButton", preset.typography ? preset.typography.button : "");
      setInput("lineHeightBase", preset.typography ? preset.typography.lineHeight : "");
      syncResolvedThemeAliases();
    }

    themeEditor.querySelectorAll("[data-theme-var]").forEach((input) => {
      input.addEventListener("input", () => applyThemeInput(input));
    });

    themeEditor.querySelectorAll('input[name="mode"]').forEach((input) => {
      input.addEventListener("change", () => applyThemeMode(input.value));
    });

    themeEditor.querySelectorAll("[data-theme-preset]").forEach((button) => {
      button.addEventListener("click", () => applyPreset(button.dataset.themePreset));
    });
  }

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

  const addLeistungsbereichButton = document.querySelector("[data-add-leistungsbereich]");
  const leistungsbereicheBody = document.querySelector("[data-leistungsbereiche-body]");
  if (addLeistungsbereichButton && leistungsbereicheBody) {
    const openStateKey = "edoku-leistungsbereiche-open";

    function leistungsbereichStateKey(card, fallbackIndex = 0) {
      const input = card ? card.querySelector("[data-leistungsbereich-name]") : null;
      return (input && input.value.trim()) || `index-${fallbackIndex}`;
    }

    function readOpenState() {
      try {
        return JSON.parse(localStorage.getItem(openStateKey) || "{}");
      } catch (error) {
        return {};
      }
    }

    function writeOpenState() {
      const state = {};
      leistungsbereicheBody.querySelectorAll("[data-leistungsbereich-card]").forEach((card, index) => {
        state[leistungsbereichStateKey(card, index)] = card.open;
      });
      localStorage.setItem(openStateKey, JSON.stringify(state));
    }

    function syncLeistungsbereichCardName(card) {
      const nameInput = card ? card.querySelector("[data-leistungsbereich-name]") : null;
      if (!nameInput) return;
      const value = nameInput.value.trim();
      card.querySelectorAll("[data-template-leistungsbereich-name]").forEach((input) => {
        input.value = value;
      });
      const title = card.querySelector("summary strong");
      if (title) title.textContent = value || "Neuer Leistungsbereich";
      const activeText = card.querySelector("summary small");
      const activeInput = card.querySelector('input[name$="[aktiv]"]');
      if (activeText && activeInput) activeText.textContent = activeInput.checked ? "aktiv" : "inaktiv";
    }

    const existingState = readOpenState();
    leistungsbereicheBody.querySelectorAll("[data-leistungsbereich-card]").forEach((card, index) => {
      syncLeistungsbereichCardName(card);
      const key = leistungsbereichStateKey(card, index);
      card.open = existingState[key] === true;
      card.addEventListener("toggle", writeOpenState);
    });

    leistungsbereicheBody.addEventListener("input", (event) => {
      if (!event.target.matches("[data-leistungsbereich-name]")) return;
      syncLeistungsbereichCardName(event.target.closest("[data-leistungsbereich-card]"));
      writeOpenState();
    });

    leistungsbereicheBody.addEventListener("change", (event) => {
      if (!event.target.matches('input[name$="[aktiv]"]')) return;
      syncLeistungsbereichCardName(event.target.closest("[data-leistungsbereich-card]"));
    });

    // * INFO: Ergänzt einen neuen klappbaren Leistungsbereich inklusive leerer Formulartexte.
    addLeistungsbereichButton.addEventListener("click", () => {
      const index = leistungsbereicheBody.querySelectorAll("[data-leistungsbereich-card]").length;
      const templateSource = document.getElementById("form-template-names-json");
      let templates = {};
      if (templateSource) {
        try {
          templates = JSON.parse(templateSource.textContent || "{}");
        } catch (error) {
          console.warn("Formularvorlagen konnten nicht für den neuen Leistungsbereich gelesen werden.", error);
        }
      }
      const card = document.createElement("details");
      card.className = "leistungsbereich-list-row";
      card.dataset.leistungsbereichCard = "true";
      card.open = true;
      const templateCards = Object.entries(templates)
        .map(([key, label]) => `
          <article class="variant-text template-text-card">
            <div class="template-text-card-head">
              <span>${label}</span>
              <label class="switch-control">
                <input type="hidden" name="templates[${key}][leistungsbereichFormulare][${index}][erzeugen]" value="false">
                <input type="checkbox" name="templates[${key}][leistungsbereichFormulare][${index}][erzeugen]" checked>
                <span class="switch-track" aria-hidden="true"></span>
                <span>erzeugen</span>
              </label>
            </div>
            <input type="hidden" data-template-leistungsbereich-name name="templates[${key}][leistungsbereichFormulare][${index}][leistungsbereich]" value="">
            <textarea name="templates[${key}][leistungsbereichFormulare][${index}][text]" rows="4"></textarea>
          </article>`)
        .join("");
      card.innerHTML = `
        <summary class="leistungsbereich-row-summary">
          <span class="leistungsbereich-summary-title">
            <strong>Neuer Leistungsbereich</strong>
            <small>aktiv</small>
          </span>
          <i aria-hidden="true"></i>
        </summary>
        <div class="leistungsbereich-config-body">
          <section class="leistungsbereich-config-section">
            <div class="form-grid compact">
              <label>
                <span>Name</span>
                <input type="text" data-leistungsbereich-name name="leistungsbereiche[${index}][name]" value="" placeholder="Neuer Leistungsbereich">
              </label>
              <label class="switch-control">
                <input type="checkbox" name="leistungsbereiche[${index}][aktiv]" checked>
                <span class="switch-track" aria-hidden="true"></span>
                <span>Aktiv</span>
              </label>
              <button class="row-delete-button danger icon-only-button" type="button" data-delete-row data-delete-label="Leistungsbereich" aria-label="Leistungsbereich löschen">${trashIconMarkup()}</button>
            </div>
          </section>
          <section class="leistungsbereich-config-section">
            <div class="edit-section-head">
              <div>
                <h2>Formulargenerator</h2>
                <p>Texte für automatisch erzeugte Formulare dieses Leistungsbereichs.</p>
              </div>
            </div>
            <div class="template-text-grid">${templateCards}</div>
          </section>
        </div>`;
      const newNameInput = card.querySelector("[data-leistungsbereich-name]");
      leistungsbereicheBody.appendChild(card);
      card.addEventListener("toggle", writeOpenState);
      syncLeistungsbereichCardName(card);
      if (newNameInput) {
        newNameInput.dispatchEvent(new Event("input", { bubbles: true }));
        newNameInput.focus();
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
