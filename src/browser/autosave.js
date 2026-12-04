function initEdokuAutosave() {
  // ! WICHTIG: Auto-Save für Formulare mit data-autosave. Änderungen werden verzögert
  // ? WARUM: Parallele Speichervorgänge werden über pending nachgezogen, damit keine Eingabe verloren geht.
  const autosaveForms = Array.from(document.querySelectorAll("form[data-autosave]"));
  if (autosaveForms.length) {
    const formStatuses = new WeakMap();
    for (const form of autosaveForms) {
      const status=document.createElement('span');status.className='form-save-status';
      if(form.id==='system-defaults')status.classList.add('system-autosave-status');
      status.setAttribute('role','status');status.setAttribute('aria-live','polite');
      status.textContent='Änderungen werden automatisch gespeichert.';
      status.dataset.state='idle';form.appendChild(status);formStatuses.set(form,status);
    }
    function setAutosaveStatus(text,state='',sourceForm) {
      const status=formStatuses.get(sourceForm);if(!status)return;
      status.textContent=text;status.dataset.state=state;
      status.setAttribute('role',state==='error'?'alert':'status');
      sourceForm.setAttribute('aria-busy',String(state==='saving'));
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
        setAutosaveStatus("Speichert...", "saving", form);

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
          setAutosaveStatus("Gespeichert", "saved", form);
        } catch (error) {
          setAutosaveStatus(error.message || "Speicherfehler", "error", form);
        } finally {
          saving = false;
          if (pending) saveForm();
        }
      }

      function placeStatus(control) {
        const status=formStatuses.get(form),cell=control?.closest('td');
        const group=control?.closest('.form-grid,fieldset');
        const target=cell||group||form;if(target&&form.contains(target))target.appendChild(status);
      }
      function scheduleSave(delay = 700,control) {
        placeStatus(control);
        window.clearTimeout(timer);
        setAutosaveStatus("Änderung erkannt", "dirty", form);
        timer = window.setTimeout(saveForm, delay);
      }

      form.addEventListener("input", (event) => {
        if (event.target.matches("input, select, textarea")) scheduleSave(700,event.target);
      });

      form.addEventListener("change", (event) => {
        if (event.target.matches("input, select, textarea")) scheduleSave(150,event.target);
      });

      form.addEventListener("submit", async (event) => {
        if (event.submitter && event.submitter.dataset.noAutosave === "true") return;
        event.preventDefault();
        window.clearTimeout(timer);
        await saveForm();
      });
    });
  }

}
