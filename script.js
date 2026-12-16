(() => {
  "use strict";

  // Enable progressive-enhancement UI only when JS runs
  document.documentElement.classList.add("js-enabled");

  // Keep footer year accurate
  const yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // Toast notification helper
  let toastEl = document.getElementById("site-toast");
  if (!toastEl) {
    toastEl = document.createElement("div");
    toastEl.id = "site-toast";
    toastEl.className = "toast";
    toastEl.setAttribute("role", "status");
    toastEl.setAttribute("aria-live", "polite");
    toastEl.hidden = true;
    document.body.appendChild(toastEl);
  }
  let toastTimer = null;
  const showToast = (message) => {
    toastEl.textContent = message;
    toastEl.hidden = false;
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.hidden = true;
    }, 2600);
  };

  // Clipboard helper with fallback
  const copyText = async (text) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fall through to legacy copy fallback
    }
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    } finally {
      document.body.removeChild(textarea);
    }
    return ok;
  };

  // Mobile navigation toggle & backdrop scrim
  const menuToggle = document.querySelector(".menu-toggle");
  const mobileNav = document.getElementById("mobile-nav");
  const mobileScrim = document.getElementById("mobile-nav-scrim");

  const closeMobileMenu = () => {
    if (!menuToggle || !mobileNav) return;
    mobileNav.hidden = true;
    menuToggle.setAttribute("aria-expanded", "false");
    if (mobileScrim) mobileScrim.classList.remove("is-open");
  };

  if (menuToggle && mobileNav) {
    const openMobileMenu = () => {
      mobileNav.hidden = false;
      menuToggle.setAttribute("aria-expanded", "true");
      if (mobileScrim) mobileScrim.classList.add("is-open");
    };

    menuToggle.addEventListener("click", () => {
      const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
      if (isExpanded) {
        closeMobileMenu();
      } else {
        openMobileMenu();
      }
    });

    if (mobileScrim) {
      mobileScrim.addEventListener("click", closeMobileMenu);
    }

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !mobileNav.hidden) {
        closeMobileMenu();
        menuToggle.focus();
      }
    });

    mobileNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMobileMenu);
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 760 && !mobileNav.hidden) {
        closeMobileMenu();
      }
    });
  }

  // One-click copy email in Contact section
  const copyEmailBtn = document.getElementById("copy-email-btn");
  const copyFeedback = document.getElementById("copy-feedback");

  if (copyEmailBtn) {
    const labelEl = copyEmailBtn.querySelector(".copy-label");
    let resetTimer = null;

    copyEmailBtn.addEventListener("click", async () => {
      const email = copyEmailBtn.getAttribute("data-email") || "eng.aalshami@gmail.com";
      const ok = await copyText(email);
      if (ok) {
        copyEmailBtn.classList.add("is-copied");
        if (labelEl) labelEl.textContent = "Copied";
        if (copyFeedback) copyFeedback.textContent = "Copied eng.aalshami@gmail.com to clipboard.";
        showToast("Copied eng.aalshami@gmail.com");
        if (resetTimer) window.clearTimeout(resetTimer);
        resetTimer = window.setTimeout(() => {
          copyEmailBtn.classList.remove("is-copied");
          if (labelEl) labelEl.textContent = "Copy Email";
          if (copyFeedback) copyFeedback.textContent = "";
        }, 2500);
      } else if (copyFeedback) {
        copyFeedback.textContent = "Copy unavailable — please copy eng.aalshami@gmail.com manually.";
      }
    });
  }

  // Tabbed Code & Payload Inspector (progressive enhancement)
  document.querySelectorAll(".inspector").forEach((inspector) => {
    const tabs = Array.from(inspector.querySelectorAll('[role="tab"]'));
    const panels = Array.from(inspector.querySelectorAll('[role="tabpanel"]'));
    if (tabs.length === 0 || panels.length === 0) return;

    inspector.classList.add("js-tabs-ready");

    const activateTab = (targetTab, shouldFocus) => {
      const targetId = targetTab.getAttribute("aria-controls");
      tabs.forEach((tab) => {
        const selected = tab === targetTab;
        tab.setAttribute("aria-selected", String(selected));
        tab.setAttribute("tabindex", selected ? "0" : "-1");
      });
      panels.forEach((panel) => {
        panel.hidden = panel.id !== targetId;
      });
      if (shouldFocus) targetTab.focus();
    };

    activateTab(tabs[0], false);

    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => activateTab(tab, false));
      tab.addEventListener("keydown", (event) => {
        if (event.key === "ArrowRight") {
          event.preventDefault();
          activateTab(tabs[(index + 1) % tabs.length], true);
        } else if (event.key === "ArrowLeft") {
          event.preventDefault();
          activateTab(tabs[(index - 1 + tabs.length) % tabs.length], true);
        } else if (event.key === "Home") {
          event.preventDefault();
          activateTab(tabs[0], true);
        } else if (event.key === "End") {
          event.preventDefault();
          activateTab(tabs[tabs.length - 1], true);
        }
      });
    });
  });

  // One-click Copy buttons on code blocks
  document.querySelectorAll(".copy-code-btn").forEach((btn) => {
    let timer = null;
    btn.addEventListener("click", async () => {
      const shell = btn.closest(".code-shell");
      const codeEl = shell ? shell.querySelector("code") : null;
      if (!codeEl) return;
      const ok = await copyText(codeEl.textContent || "");
      if (ok) {
        btn.classList.add("is-copied");
        btn.textContent = "Copied";
        if (timer) window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          btn.classList.remove("is-copied");
          btn.textContent = "Copy";
        }, 2000);
      }
    });
  });

  // Command Palette (Ctrl+K / Cmd+K + navbar trigger, focus trapped)
  const isProjectPage = window.location.pathname.includes("/projects/");
  const rootPrefix = isProjectPage ? "../" : "";

  const commands = [
    {
      label: "Cartify — Case Study",
      meta: "Project",
      keywords: "cartify ecommerce locking idempotency postgresql",
      action: () => { window.location.href = `${rootPrefix}projects/cartify.html`; }
    },
    {
      label: "PayFlow — Case Study",
      meta: "Project",
      keywords: "payflow wallet ledger transfer mysql",
      action: () => { window.location.href = `${rootPrefix}projects/payflow.html`; }
    },
    {
      label: "WorkFlow — Case Study",
      meta: "Project",
      keywords: "workflow tasks jwt rbac security authorization",
      action: () => { window.location.href = `${rootPrefix}projects/workflow.html`; }
    },
    {
      label: "Cartify Live Swagger UI",
      meta: "External · Render",
      keywords: "swagger openapi api live docs cartify render",
      action: () => {
        window.open("https://cartify-api-jizl.onrender.com/swagger-ui/index.html", "_blank", "noopener,noreferrer");
      }
    },
    {
      label: "Download CV (PDF)",
      meta: "Google Drive",
      keywords: "cv resume pdf download",
      action: () => {
        window.open("https://drive.google.com/file/d/1iVeqgBYILhu2Z1srJO-H15Vs2WQBSg6Z/view", "_blank", "noopener,noreferrer");
      }
    },
    {
      label: "Copy Email (eng.aalshami@gmail.com)",
      meta: "Clipboard",
      keywords: "email contact copy mail eng.aalshami",
      action: async () => {
        const ok = await copyText("eng.aalshami@gmail.com");
        showToast(ok ? "Copied eng.aalshami@gmail.com" : "eng.aalshami@gmail.com");
      }
    },
    {
      label: "GitHub — AK-Elshamy",
      meta: "External",
      keywords: "github repos code",
      action: () => {
        window.open("https://github.com/AK-Elshamy", "_blank", "noopener,noreferrer");
      }
    },
    {
      label: "LinkedIn — a-elshamy",
      meta: "External",
      keywords: "linkedin profile",
      action: () => {
        window.open("https://www.linkedin.com/in/a-elshamy", "_blank", "noopener,noreferrer");
      }
    }
  ];

  const backdrop = document.createElement("div");
  backdrop.className = "cmd-backdrop";
  backdrop.id = "cmd-palette";
  backdrop.hidden = true;
  backdrop.innerHTML = `
    <div class="cmd-dialog" role="dialog" aria-modal="true" aria-label="Command palette">
      <div class="cmd-input-row">
        <input
          type="text"
          class="cmd-input"
          id="cmd-input"
          placeholder="Jump to a case study, Swagger UI, CV, or copy email..."
          aria-label="Filter commands"
          autocomplete="off"
        />
        <button type="button" class="cmd-close" id="cmd-close" aria-label="Close command palette">ESC</button>
      </div>
      <ul class="cmd-list" id="cmd-list" role="listbox" aria-label="Commands"></ul>
      <div class="cmd-footer">
        <span>↑↓ Navigate · Enter Select</span>
        <span>ESC Close</span>
      </div>
    </div>
  `;
  document.body.appendChild(backdrop);

  const cmdDialog = backdrop.querySelector(".cmd-dialog");
  const cmdInput = backdrop.querySelector("#cmd-input");
  const cmdClose = backdrop.querySelector("#cmd-close");
  const cmdList = backdrop.querySelector("#cmd-list");
  let filteredCommands = commands.slice();
  let selectedIndex = 0;
  let lastFocusedEl = null;

  const renderCommands = () => {
    cmdList.innerHTML = "";
    if (filteredCommands.length === 0) {
      const li = document.createElement("li");
      li.className = "cmd-empty";
      li.textContent = "No matching commands.";
      cmdList.appendChild(li);
      return;
    }

    filteredCommands.forEach((cmd, idx) => {
      const li = document.createElement("li");
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(idx === selectedIndex));

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `cmd-item${idx === selectedIndex ? " is-selected" : ""}`;
      btn.innerHTML = `<span>${cmd.label}</span><span class="cmd-item-meta">${cmd.meta}</span>`;
      btn.addEventListener("click", () => {
        closePalette();
        cmd.action();
      });
      btn.addEventListener("mouseenter", () => {
        selectedIndex = idx;
        updateSelection();
      });

      li.appendChild(btn);
      cmdList.appendChild(li);
    });
  };

  const updateSelection = () => {
    const items = Array.from(cmdList.querySelectorAll(".cmd-item"));
    items.forEach((btn, idx) => {
      const isSelected = idx === selectedIndex;
      btn.classList.toggle("is-selected", isSelected);
      if (btn.parentElement) {
        btn.parentElement.setAttribute("aria-selected", String(isSelected));
      }
      if (isSelected) {
        btn.scrollIntoView({ block: "nearest" });
      }
    });
  };

  const openPalette = () => {
    closeMobileMenu();
    lastFocusedEl = document.activeElement;
    filteredCommands = commands.slice();
    selectedIndex = 0;
    cmdInput.value = "";
    renderCommands();
    backdrop.hidden = false;
    cmdInput.focus();
  };

  const closePalette = () => {
    if (backdrop.hidden) return;
    backdrop.hidden = true;
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
    }
  };

  cmdInput.addEventListener("input", () => {
    const q = cmdInput.value.trim().toLowerCase();
    filteredCommands = commands.filter(
      (cmd) => cmd.label.toLowerCase().includes(q) || cmd.keywords.includes(q)
    );
    selectedIndex = 0;
    renderCommands();
  });

  cmdClose.addEventListener("click", closePalette);
  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop) closePalette();
  });

  // Keyboard shortcuts + strict focus trap inside Command Palette
  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (backdrop.hidden) {
        openPalette();
      } else {
        closePalette();
      }
      return;
    }

    if (backdrop.hidden) return;

    if (event.key === "Escape") {
      event.preventDefault();
      closePalette();
      return;
    }

    if (event.key === "ArrowDown" && filteredCommands.length > 0) {
      event.preventDefault();
      selectedIndex = (selectedIndex + 1) % filteredCommands.length;
      updateSelection();
      return;
    }

    if (event.key === "ArrowUp" && filteredCommands.length > 0) {
      event.preventDefault();
      selectedIndex = (selectedIndex - 1 + filteredCommands.length) % filteredCommands.length;
      updateSelection();
      return;
    }

    if (event.key === "Enter" && document.activeElement === cmdInput && filteredCommands[selectedIndex]) {
      event.preventDefault();
      const target = filteredCommands[selectedIndex];
      closePalette();
      target.action();
      return;
    }

    if (event.key === "Tab") {
      const focusable = Array.from(
        cmdDialog.querySelectorAll('input, button:not([disabled]), [tabindex]:not([tabindex="-1"])')
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  document.querySelectorAll("[data-open-palette]").forEach((trigger) => {
    trigger.addEventListener("click", openPalette);
  });

  // Highlight active section in sticky navigation on landing page
  const navLinks = Array.from(document.querySelectorAll(".site-nav .nav-link"));
  const sections = navLinks
    .map((link) => {
      const href = link.getAttribute("href");
      return href && href.startsWith("#") ? document.querySelector(href) : null;
    })
    .filter(Boolean);

  if ("IntersectionObserver" in window && sections.length > 0) {
    const setActive = (id) => {
      navLinks.forEach((link) => {
        link.classList.toggle("is-active", link.getAttribute("href") === `#${id}`);
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActive(entry.target.id);
          }
        });
      },
      { rootMargin: "-25% 0px -65% 0px", threshold: 0 }
    );

    sections.forEach((section) => observer.observe(section));
  }
})();
