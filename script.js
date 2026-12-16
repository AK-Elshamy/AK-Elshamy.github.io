// PASTETESTMARK
(() => {
  "use strict";

  document.documentElement.classList.add("js-enabled");

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // Footer year
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // =========================================================================
  // Toast Notifications
  // =========================================================================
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
      // Fallback below
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    } finally {
      document.body.removeChild(ta);
    }
    return ok;
  };

  // =========================================================================
  // Stage 1: Dark / Light Theme Toggle (persisted in localStorage)
  // =========================================================================
  const toggleTheme = () => {
    const current = document.documentElement.getAttribute("data-theme") || "dark";
    const next = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("theme", next);
    } catch {
      // Ignore storage restrictions
    }
    showToast(`200 OK · Theme switched to ${next}`);
  };

  const themeBtn = document.getElementById("theme-toggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", toggleTheme);
  }

  // =========================================================================
  // Stage 2: Synchronized Lenis + GSAP ScrollTrigger + SVG Request Spine
  // =========================================================================
  const hasGSAP = typeof window.gsap !== "undefined";
  const hasScrollTrigger = typeof window.ScrollTrigger !== "undefined";
  if (hasGSAP && hasScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);
  }

  const spineProgress = document.getElementById("spine-progress");
  const spinePacket = document.getElementById("spine-packet");
  const railPct = document.getElementById("rail-pct");
  const railBtns = Array.from(document.querySelectorAll(".rail-btn"));
  const spineNodes = Array.from(document.querySelectorAll("[data-spine-stop]"));
  const navLinks = Array.from(document.querySelectorAll(".site-nav .nav-link"));

  const updateRequestProgress = () => {
    const docEl = document.documentElement;
    const maxScroll = docEl.scrollHeight - window.innerHeight;
    const ratio = maxScroll > 0 ? Math.min(Math.max(window.scrollY / maxScroll, 0), 1) : 0;

    if (spineProgress) {
      const totalLen = 328;
      spineProgress.style.strokeDashoffset = String((totalLen * (1 - ratio)).toFixed(2));
    }
    if (spinePacket) {
      const cy = 16 + 328 * ratio;
      spinePacket.setAttribute("cy", cy.toFixed(1));
    }
    if (railPct) {
      railPct.textContent = `${Math.round(ratio * 100)}%`;
    }
  };

  let lenis = null;
  if (!prefersReducedMotion && typeof window.Lenis === "function") {
    try {
      lenis = new window.Lenis({
        lerp: 0.085,
        smoothWheel: true,
        wheelMultiplier: 0.95
      });

      lenis.on("scroll", () => {
        updateRequestProgress();
        if (hasScrollTrigger) window.ScrollTrigger.update();
      });

      if (hasGSAP) {
        window.gsap.ticker.add((time) => {
          lenis.raf(time * 1000);
        });
        window.gsap.ticker.lagSmoothing(0);
      } else {
        const raf = (time) => {
          lenis.raf(time);
          window.requestAnimationFrame(raf);
        };
        window.requestAnimationFrame(raf);
      }
    } catch {
      lenis = null;
    }
  }

  window.addEventListener("scroll", updateRequestProgress, { passive: true });
  window.addEventListener("resize", updateRequestProgress, { passive: true });
  updateRequestProgress();

  const pauseScroll = () => { if (lenis) lenis.stop(); };
  const resumeScroll = () => { if (lenis) lenis.start(); };

  const scrollToTarget = (selector) => {
    const target = document.querySelector(selector);
    if (!target) return;
    if (lenis) {
      lenis.scrollTo(target, { offset: -74 });
    } else {
      target.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
    }
  };

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (event) => {
      const href = anchor.getAttribute("href");
      if (!href || href === "#") return;
      if (document.querySelector(href)) {
        event.preventDefault();
        scrollToTarget(href);
      }
    });
  });

  railBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-jump");
      if (target) scrollToTarget(target);
    });
  });

  // Active Stop Highlighting (Spine + Rail + Header Nav)
  const stopSections = Array.from(document.querySelectorAll("[data-stop]"));
  const setActiveStop = (stopId) => {
    spineNodes.forEach((n) => n.classList.toggle("is-active", n.getAttribute("data-spine-stop") === stopId));
    railBtns.forEach((b) => b.classList.toggle("is-active", b.getAttribute("data-jump") === `#${stopId}`));
    navLinks.forEach((l) => l.classList.toggle("is-active", l.getAttribute("href") === `#${stopId}`));
  };

  if ("IntersectionObserver" in window && stopSections.length > 0) {
    const stopObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveStop(entry.target.getAttribute("data-stop"));
          }
        });
      },
      { rootMargin: "-30% 0px -55% 0px", threshold: 0 }
    );
    stopSections.forEach((sec) => stopObserver.observe(sec));
  }

  // GSAP ScrollTrigger subtle section reveals (GPU-composited only)
  if (!prefersReducedMotion && hasGSAP && hasScrollTrigger) {
    window.gsap.utils.toArray(".lifecycle-section, .case-section").forEach((sec) => {
      window.gsap.fromTo(
        sec,
        { opacity: 0.25, y: 20 },
        {
          opacity: 1,
          y: 0,
          duration: 0.6,
          ease: "power3.out",
          scrollTrigger: {
            trigger: sec,
            start: "top 88%",
            once: true
          }
        }
      );
    });
  }

  // =========================================================================
  // Stage 2: Zero-Lag Custom Cursor (Desktop Fine Pointer Only) + Magnetic CTA
  // =========================================================================
  if (hasFinePointer && !prefersReducedMotion) {
    const dot = document.createElement("div");
    dot.className = "cursor-dot";
    dot.setAttribute("aria-hidden", "true");

    const ring = document.createElement("div");
    ring.className = "cursor-ring";
    ring.setAttribute("aria-hidden", "true");

    document.body.appendChild(dot);
    document.body.appendChild(ring);

    let pointerX = -100;
    let pointerY = -100;
    let ringX = -100;
    let ringY = -100;
    let cursorVisible = false;

    const interactiveSel = 'a, button, input, [role="tab"]';

    document.addEventListener("pointermove", (event) => {
      pointerX = event.clientX;
      pointerY = event.clientY;

      // Instantaneous 0ms lag for inner dot
      dot.style.transform = `translate3d(${pointerX}px, ${pointerY}px, 0)`;

      if (!cursorVisible) {
        ringX = pointerX;
        ringY = pointerY;
        cursorVisible = true;
        dot.classList.add("is-visible");
        ring.classList.add("is-visible");
      }

      const target = event.target;
      const viewCard = target && target.closest ? target.closest('[data-cursor="view"]') : null;
      const interactive = target && target.closest ? target.closest(interactiveSel) : null;

      if (viewCard && !interactive) {
        ring.classList.add("is-view");
        ring.classList.remove("is-hovering");
        ring.textContent = "View";
        dot.classList.add("is-hidden");
      } else {
        ring.classList.remove("is-view");
        ring.textContent = "";
        dot.classList.remove("is-hidden");
        ring.classList.toggle("is-hovering", Boolean(interactive));
      }
    }, { passive: true });

    document.addEventListener("pointerleave", () => {
      cursorVisible = false;
      dot.classList.remove("is-visible");
      ring.classList.remove("is-visible");
    });

    const animateRing = () => {
      if (cursorVisible) {
        ringX += (pointerX - ringX) * 0.16;
        ringY += (pointerY - ringY) * 0.16;
        ring.style.transform = `translate3d(${ringX.toFixed(2)}px, ${ringY.toFixed(2)}px, 0)`;
      }
      window.requestAnimationFrame(animateRing);
    };
    window.requestAnimationFrame(animateRing);

    // Subtle magnetic pull (max 6px) on primary CTA buttons
    document.querySelectorAll("[data-magnetic]").forEach((btn) => {
      btn.addEventListener("pointermove", (event) => {
        const rect = btn.getBoundingClientRect();
        const relX = (event.clientX - rect.left) / rect.width - 0.5;
        const relY = (event.clientY - rect.top) / rect.height - 0.5;
        const dx = Math.max(-6, Math.min(6, relX * 12));
        const dy = Math.max(-6, Math.min(6, relY * 12));
        btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      }, { passive: true });

      btn.addEventListener("pointerleave", () => {
        btn.style.transform = "";
      });
    });
  }

  // =========================================================================
  // Mobile Navigation & Backdrop Scrim
  // =========================================================================
  const menuToggle = document.querySelector(".menu-toggle");
  const mobileNav = document.getElementById("mobile-nav");
  const mobileScrim = document.getElementById("mobile-nav-scrim");

  const closeMobileMenu = () => {
    if (!menuToggle || !mobileNav) return;
    mobileNav.hidden = true;
    menuToggle.setAttribute("aria-expanded", "false");
    if (mobileScrim) mobileScrim.classList.remove("is-open");
    resumeScroll();
  };

  if (menuToggle && mobileNav) {
    const openMobileMenu = () => {
      mobileNav.hidden = false;
      menuToggle.setAttribute("aria-expanded", "true");
      if (mobileScrim) mobileScrim.classList.add("is-open");
      pauseScroll();
    };

    menuToggle.addEventListener("click", () => {
      const expanded = menuToggle.getAttribute("aria-expanded") === "true";
      if (expanded) closeMobileMenu();
      else openMobileMenu();
    });

    if (mobileScrim) mobileScrim.addEventListener("click", closeMobileMenu);
    mobileNav.querySelectorAll("a").forEach((l) => l.addEventListener("click", closeMobileMenu));

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !mobileNav.hidden) {
        closeMobileMenu();
        menuToggle.focus();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 960 && !mobileNav.hidden) closeMobileMenu();
    });
  }

  // =========================================================================
  // Stage 3: Interactive JSON API Console (02 · CONTROLLER)
  // =========================================================================
  const consoleForm = document.getElementById("console-form");
  const consoleInput = document.getElementById("console-input");
  const consoleOutput = document.getElementById("console-output");
  const consoleStatus = document.getElementById("console-status");
  const consoleLatency = document.getElementById("console-latency");
  const consoleChips = Array.from(document.querySelectorAll(".console-chip"));

  const apiRoutes = {
    "GET /projects": {
      status: "200 OK",
      ok: true,
      body: {
        count: 3,
        projects: [
          {
            name: "Cartify",
            repo: "github.com/AK-Elshamy/cartify-ecommerce-backend",
            liveSwagger: "https://cartify-api-jizl.onrender.com/swagger-ui/index.html",
            stack: ["Java 25", "Spring Boot 4", "PostgreSQL 17", "Docker", "JUnit 5"],
            highlight: "SELECT FOR UPDATE ordered locks + unique idempotency_key + 8-thread CI test"
          },
          {
            name: "PayFlow",
            repo: "github.com/AK-Elshamy/payflow-wallet-system",
            stack: ["Java 25", "Spring Boot 4", "Spring Data JPA", "MySQL 8"],
            highlight: "Double-entry DEBIT/CREDIT ledger + min/max PESSIMISTIC_WRITE wallet locks"
          },
          {
            name: "WorkFlow",
            repo: "github.com/AK-Elshamy/workflow-backend",
            stack: ["Java 25", "Spring Boot 4", "Spring Security (JWT)", "MySQL 8", "JaCoCo"],
            highlight: "Membership-based authorization + 15 JUnit & Mockito unit tests"
          }
        ]
      }
    },
    "GET /skills": {
      status: "200 OK",
      ok: true,
      body: {
        backend: ["Java 25", "Spring Boot 4", "Spring Security (JWT & RBAC)", "Spring Data JPA", "Hibernate", "OpenAPI 3"],
        databases: ["PostgreSQL 17", "MySQL 8", "Pessimistic Locking", "CHECK & UNIQUE Constraints"],
        delivery: ["Docker", "Docker Compose", "GitHub Actions", "Maven", "JUnit 5", "Mockito", "JaCoCo"]
      }
    },
    "GET /about": {
      status: "200 OK",
      ok: true,
      body: {
        name: "Ahmed Elshamy",
        role: "Software Engineer | Java & Spring Boot",
        education: "B.Sc. Information Systems, Benha University (FCAI), expected June 2027 (Very Good)",
        location: "Cairo, Egypt (open to relocating)",
        credentials: {
          ecpc2024: "61st place",
          codeforcesMaxRating: 1564,
          leetcodeSolved: "300+",
          english: "Upper-Intermediate"
        }
      }
    },
    "GET /availability": {
      status: "200 OK",
      ok: true,
      body: {
        status: "Open to backend internships and junior roles now, and full-time roles from June 2027 after graduation.",
        location: "Cairo, Egypt",
        willingToRelocate: true,
        contact: {
          email: "eng.aalshami@gmail.com",
          phone: "+20 102 409 0273"
        }
      }
    },
    help: {
      status: "200 OK",
      ok: true,
      body: {
        commands: ["GET /projects", "GET /skills", "GET /about", "GET /availability", "help", "clear"]
      }
    }
  };

  const escapeHtml = (str) =>
    str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  const highlightJson = (obj) => {
    const raw = escapeHtml(JSON.stringify(obj, null, 2));
    return raw.replace(
      /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g,
      (match) => {
        if (/^"/.test(match)) {
          return /:$/.test(match)
            ? `<span class="json-key">${match}</span>`
            : `<span class="json-str">${match}</span>`;
        }
        if (/true|false|null/.test(match)) {
          return `<span class="json-bool">${match}</span>`;
        }
        return `<span class="json-num">${match}</span>`;
      }
    );
  };

  const runConsoleCommand = (rawCmd) => {
    if (!consoleOutput || !consoleStatus || !consoleLatency) return;
    const trimmed = rawCmd.trim();
    const normalized = trimmed.toLowerCase();

    consoleChips.forEach((c) => {
      c.classList.toggle("is-active", (c.getAttribute("data-cmd") || "").toLowerCase() === normalized);
    });

    if (normalized === "clear") {
      consoleOutput.innerHTML = "<code>// Console cleared. Try GET /projects or help</code>";
      consoleStatus.textContent = "200 OK";
      consoleStatus.classList.remove("is-error");
      consoleLatency.textContent = "1ms";
      return;
    }

    const key = Object.keys(apiRoutes).find((k) => k.toLowerCase() === normalized);
    const route = key ? apiRoutes[key] : null;
    const latency = `${9 + Math.floor(Math.random() * 6)}ms`;

    if (route) {
      consoleStatus.textContent = route.status;
      consoleStatus.classList.remove("is-error");
      consoleLatency.textContent = latency;
      consoleOutput.innerHTML = `<code>${highlightJson(route.body)}</code>`;
    } else {
      consoleStatus.textContent = "404 Not Found";
      consoleStatus.classList.add("is-error");
      consoleLatency.textContent = latency;
      consoleOutput.innerHTML = `<code>${highlightJson({
        status: 404,
        error: "Not Found",
        message: `No handler for '${trimmed || "(empty)"}'`,
        hint: "Try GET /projects, GET /skills, GET /about, GET /availability, or help"
      })}</code>`;
    }
  };

  if (consoleForm && consoleInput) {
    runConsoleCommand("GET /projects");
    consoleForm.addEventListener("submit", (event) => {
      event.preventDefault();
      runConsoleCommand(consoleInput.value);
    });
    consoleChips.forEach((chip) => {
      chip.addEventListener("click", () => {
        const cmd = chip.getAttribute("data-cmd") || "help";
        consoleInput.value = cmd;
        runConsoleCommand(cmd);
      });
    });
  }

  // =========================================================================
  // Stage 3: Animated Project Tech Filtering (FLIP)
  // =========================================================================
  const filterPills = Array.from(document.querySelectorAll(".filter-pill"));
  const projectCards = Array.from(document.querySelectorAll("#projects-grid .project-card"));

  if (filterPills.length > 0 && projectCards.length > 0) {
    filterPills.forEach((pill) => {
      pill.addEventListener("click", () => {
        const filter = pill.getAttribute("data-filter") || "all";
        filterPills.forEach((p) => p.classList.toggle("is-active", p === pill));

        // First: capture current positions
        const firstRects = new Map();
        projectCards.forEach((card) => {
          if (!card.classList.contains("is-filtered-out")) {
            firstRects.set(card, card.getBoundingClientRect());
          }
        });

        // Last: toggle visibility
        projectCards.forEach((card) => {
          const tags = (card.getAttribute("data-tags") || "").split(/\s+/);
          const match = filter === "all" || tags.includes(filter);
          card.classList.toggle("is-filtered-out", !match);
        });

        if (prefersReducedMotion) return;

        // Invert & Play
        projectCards.forEach((card) => {
          if (card.classList.contains("is-filtered-out")) return;
          const prev = firstRects.get(card);
          const next = card.getBoundingClientRect();
          if (prev) {
            const dx = prev.left - next.left;
            const dy = prev.top - next.top;
            if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
              card.animate(
                [
                  { transform: `translate3d(${dx}px, ${dy}px, 0)` },
                  { transform: "translate3d(0, 0, 0)" }
                ],
                { duration: 320, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
              );
            }
          } else {
            card.animate(
              [
                { opacity: 0, transform: "translate3d(0, 12px, 0)" },
                { opacity: 1, transform: "translate3d(0, 0, 0)" }
              ],
              { duration: 280, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
            );
          }
        });
      });
    });
  }

  // =========================================================================
  // One-Click Copy Email & Code Block Copy Buttons
  // =========================================================================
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
        showToast("200 OK · Email copied");
        if (resetTimer) window.clearTimeout(resetTimer);
        resetTimer = window.setTimeout(() => {
          copyEmailBtn.classList.remove("is-copied");
          if (labelEl) labelEl.textContent = "Copy Email";
          if (copyFeedback) copyFeedback.textContent = "";
        }, 2500);
      }
    });
  }

  // Tabbed Code & Payload Inspector on Case Study Pages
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
        showToast("200 OK · Snippet copied");
        if (timer) window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          btn.classList.remove("is-copied");
          btn.textContent = "Copy";
        }, 2000);
      }
    });
  });

  // =========================================================================
  // Stage 3: Command Palette (Ctrl+K / Cmd+K + Focus Trap)
  // =========================================================================
  const isProjectPage = window.location.pathname.includes("/projects/");
  const rootPrefix = isProjectPage ? "../" : "";

  const commands = [
    { label: "01 · Client (Hero)", meta: "Stop", keywords: "client hero top home", action: () => isProjectPage ? (window.location.href = "../index.html#client") : scrollToTarget("#client") },
    { label: "02 · Controller (API Console)", meta: "Stop", keywords: "controller api console skills stack", action: () => isProjectPage ? (window.location.href = "../index.html#controller") : scrollToTarget("#controller") },
    { label: "03 · Service (Principles)", meta: "Stop", keywords: "service principles journey backend", action: () => isProjectPage ? (window.location.href = "../index.html#service") : scrollToTarget("#service") },
    { label: "04 · Repository (Projects)", meta: "Stop", keywords: "repository projects repos github", action: () => isProjectPage ? (window.location.href = "../index.html#repository") : scrollToTarget("#repository") },
    { label: "05 · Database (About & Contact)", meta: "Stop", keywords: "database about contact education", action: () => isProjectPage ? (window.location.href = "../index.html#database") : scrollToTarget("#database") },
    { label: "Cartify — Case Study", meta: "Case Study", keywords: "cartify ecommerce locking postgresql", action: () => { window.location.href = `${rootPrefix}projects/cartify.html`; } },
    { label: "PayFlow — Case Study", meta: "Case Study", keywords: "payflow wallet ledger transfer mysql", action: () => { window.location.href = `${rootPrefix}projects/payflow.html`; } },
    { label: "WorkFlow — Case Study", meta: "Case Study", keywords: "workflow tasks jwt rbac security", action: () => { window.location.href = `${rootPrefix}projects/workflow.html`; } },
    { label: "Toggle Dark / Light Theme", meta: "Theme", keywords: "theme dark light mode switch", action: toggleTheme },
    {
      label: "Copy Email (eng.aalshami@gmail.com)",
      meta: "Clipboard",
      keywords: "email contact copy mail",
      action: async () => {
        const ok = await copyText("eng.aalshami@gmail.com");
        showToast(ok ? "200 OK · Email copied" : "eng.aalshami@gmail.com");
      }
    },
    { label: "Cartify Live Swagger UI", meta: "External · Render", keywords: "swagger openapi live api docs", action: () => { window.open("https://cartify-api-jizl.onrender.com/swagger-ui/index.html", "_blank", "noopener,noreferrer"); } },
    { label: "View CV (PDF)", meta: "Google Drive", keywords: "cv resume pdf download", action: () => { window.open("https://drive.google.com/file/d/1iVeqgBYILhu2Z1srJO-H15Vs2WQBSg6Z/view", "_blank", "noopener,noreferrer"); } },
    { label: "GitHub — AK-Elshamy", meta: "External", keywords: "github profile code", action: () => { window.open("https://github.com/AK-Elshamy", "_blank", "noopener,noreferrer"); } },
    { label: "LinkedIn — a-elshamy", meta: "External", keywords: "linkedin profile", action: () => { window.open("https://www.linkedin.com/in/a-elshamy", "_blank", "noopener,noreferrer"); } }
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
          placeholder="Jump to a stop, case study, toggle theme, or copy email..."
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

  const fuzzyMatch = (text, query) => {
    if (!query) return true;
    const hay = text.toLowerCase();
    if (hay.includes(query)) return true;
    let qi = 0;
    for (let i = 0; i < hay.length && qi < query.length; i++) {
      if (hay[i] === query[qi]) qi++;
    }
    return qi === query.length;
  };

  const updateSelection = () => {
    const items = Array.from(cmdList.querySelectorAll(".cmd-item"));
    items.forEach((btn, idx) => {
      const isSelected = idx === selectedIndex;
      btn.classList.toggle("is-selected", isSelected);
      if (btn.parentElement) btn.parentElement.setAttribute("aria-selected", String(isSelected));
      if (isSelected) btn.scrollIntoView({ block: "nearest" });
    });
  };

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
      btn.innerHTML = `<span>${escapeHtml(cmd.label)}</span><span class="cmd-item-meta">${escapeHtml(cmd.meta)}</span>`;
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

  const openPalette = () => {
    closeMobileMenu();
    pauseScroll();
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
    resumeScroll();
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
    }
  };

  cmdInput.addEventListener("input", () => {
    const q = cmdInput.value.trim().toLowerCase();
    filteredCommands = commands.filter(
      (cmd) => fuzzyMatch(`${cmd.label} ${cmd.keywords}`, q)
    );
    selectedIndex = 0;
    renderCommands();
  });

  cmdClose.addEventListener("click", closePalette);
  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop) closePalette();
  });

  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (backdrop.hidden) openPalette();
      else closePalette();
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

  // =========================================================================
  // Stage 4: Cached GitHub API Repo Loader (30-min sessionStorage TTL + Fallback)
  // =========================================================================
  const reposGrid = document.getElementById("repos-grid");
  const reposStatus = document.getElementById("repos-status");

  if (reposGrid && reposStatus) {
    const CACHE_KEY = "ak_elshamy_repos_v1";
    const TTL_MS = 30 * 60 * 1000;
    const API_URL = "https://api.github.com/users/AK-Elshamy/repos?sort=updated&per_page=6";

    const renderRepos = (repos, sourceLabel) => {
      if (!Array.isArray(repos) || repos.length === 0) return;
      reposGrid.innerHTML = "";
      repos.slice(0, 6).forEach((repo) => {
        const a = document.createElement("a");
        a.className = "repo-mini";
        a.href = repo.html_url || "https://github.com/AK-Elshamy";
        a.target = "_blank";
        a.rel = "noopener noreferrer";

        const desc = repo.description || "Public repository on GitHub.";
        const lang = repo.language || "Code";
        const stars = typeof repo.stargazers_count === "number" ? `★ ${repo.stargazers_count}` : "GitHub ↗";

        a.innerHTML = `
          <div>
            <p class="repo-mini-name">${escapeHtml(repo.name || "repository")}</p>
            <p class="repo-mini-desc">${escapeHtml(desc)}</p>
          </div>
          <div class="repo-mini-meta"><span>${escapeHtml(lang)}</span><span>${escapeHtml(stars)}</span></div>
        `;
        reposGrid.appendChild(a);
      });
      reposStatus.textContent = sourceLabel;
    };

    const loadRepos = async () => {
      try {
        const cachedRaw = sessionStorage.getItem(CACHE_KEY);
        if (cachedRaw) {
          const cached = JSON.parse(cachedRaw);
          if (cached && Date.now() - cached.ts < TTL_MS && Array.isArray(cached.data)) {
            renderRepos(cached.data, "Cached · GitHub API (30m TTL)");
            return;
          }
        }
      } catch {
        // Ignore cache read error
      }

      const staticFallbackHtml = reposGrid.innerHTML;
      reposStatus.textContent = "Fetching live repos...";
      reposGrid.innerHTML = '<div class="repo-skeleton"></div><div class="repo-skeleton"></div><div class="repo-skeleton"></div>';

      try {
        const res = await fetch(API_URL, { headers: { Accept: "application/vnd.github+json" } });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = await res.json();
        const filtered = Array.isArray(data) ? data.filter((r) => !r.fork).slice(0, 6) : [];
        if (filtered.length === 0) throw new Error("Empty repository list");

        try {
          sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), data: filtered }));
        } catch {
          // Ignore storage quota
        }
        renderRepos(filtered, "Live · GitHub API");
      } catch {
        reposGrid.innerHTML = staticFallbackHtml;
        reposStatus.textContent = "Static fallback · github.com/AK-Elshamy";
      }
    };

    loadRepos();
  }
})();
