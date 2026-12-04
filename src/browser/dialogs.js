function initEdokuDialogs({ role }) {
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
      document.querySelectorAll('.attachment-topline, .attachment-upload-area, .attachment-list-head').forEach(element => observer.observe(element));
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
      const firstField = modal.querySelector(".attachment-detail-form input[name='title']:not(:disabled)") || modal.querySelector("input:not([type='hidden']):not(:disabled), select:not(:disabled), textarea:not(:disabled), button:not(:disabled)");
      if (firstField) firstField.focus();
    }

    function closeAttachmentModal(modal) {
      if (!modal) return;
      modal.querySelectorAll('form.attachment-detail-form').forEach(form=>{
        form.reset();const category=form.querySelector('[data-attachment-photo-category]'),assignment=form.querySelector('[data-attachment-firestop-assignment]');
        if(category&&assignment){assignment.hidden=category.value!=='Brandschottungsfotos';assignment.querySelectorAll('input').forEach(input=>{input.disabled=assignment.hidden||role==='viewer';});}
      });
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
      if (!modal || modal.querySelector('[data-managed-profile-form][aria-busy="true"]')) return;
      modal.querySelector('[data-managed-profile-form]')?.reset();
      modal.querySelectorAll('[data-profile-save-error]').forEach(message=>{message.hidden=true;});
      modal.querySelectorAll('input[type="password"]').forEach(field => { field.value = ''; });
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
    const templateTriggers=new WeakMap();
    function openTemplateModal(modal) {
      if (!modal) return;
      templateTriggers.set(modal,document.activeElement);
      modal.hidden = false;
      document.body.classList.add("modal-open");
      const firstField = modal.querySelector("input:not([type='hidden']):not(:disabled), button:not(:disabled)");
      if (firstField) firstField.focus();
    }

    function closeTemplateModal(modal) {
      if (!modal) return;
      modal.hidden = true;
      templateTriggers.get(modal)?.focus({preventScroll:true});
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

  if(templateModals.length)document.addEventListener('keydown',event=>{
    const modal=templateModals.find(item=>!item.hidden);if(!modal||document.querySelector('[data-pdf-modal]:not([hidden])'))return;
    if(event.key==='Escape'){event.preventDefault();modal.querySelector('[data-template-modal-close]')?.click();}
    if(event.key==='Tab'){
      const fields=[...modal.querySelectorAll('button,input:not([type=hidden]),select,textarea,a[href]')].filter(item=>!item.disabled&&item.getClientRects().length);
      const target=event.shiftKey&&(document.activeElement===fields[0]||!modal.contains(document.activeElement))?fields.at(-1):!event.shiftKey&&(document.activeElement===fields.at(-1)||!modal.contains(document.activeElement))?fields[0]:null;
      if(target){event.preventDefault();target.focus();}
    }
  });

}
