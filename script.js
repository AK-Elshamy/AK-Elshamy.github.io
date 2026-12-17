(() => {
  "use strict";

  document.documentElement.classList.add("js-enabled");

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Collapse hero code panel on mobile by default
  const codePanel = document.getElementById("hero-code-panel");
  if (codePanel && window.innerWidth <= 760) {
    codePanel.removeAttribute("open");
  }

  // Clipboard helper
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

  // Theme toggle (Dark Plum default <-> Light)
  const toggleTheme = () => {
    const cur = document.documentElement.getAttribute("data-theme") || "dark";
    const next = cur === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("theme", next);
    } catch {
      // Ignore storage restrictions
    }
  };

  const themeBtn = document.getElementById("theme-toggle");
  if (themeBtn) themeBtn.addEventListener("click", toggleTheme);

  // =========================================================================
  // Stage 5: Lenis + GSAP ScrollTrigger Motion (Disabled on Reduced Motion)
  // =========================================================================
  const hasGSAP = typeof window.gsap !== "undefined";
  const hasScrollTrigger = typeof window.ScrollTrigger !== "undefined";
  if (hasGSAP && hasScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);
  }

  let lenis = null;
  if (!prefersReducedMotion && typeof window.Lenis === "function") {
    try {
      lenis = new window.Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 0.95 });
      if (hasScrollTrigger) {
        lenis.on("scroll", window.ScrollTrigger.update);
      }
      if (hasGSAP) {
        window.gsap.ticker.add((time) => lenis.raf(time * 1000));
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

  const pauseScroll = () => { if (lenis) lenis.stop(); };
  const resumeScroll = () => { if (lenis) lenis.start(); };

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (event) => {
      const href = anchor.getAttribute("href");
      if (!href || href === "#") return;
      if (href === "#top") {
        event.preventDefault();
        if (lenis) lenis.scrollTo(0);
        else window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
        return;
      }
      const target = document.querySelector(href);
      if (!target) return;
      if (lenis) {
        event.preventDefault();
        lenis.scrollTo(target, { offset: -80 });
      }
    });
  });

  if (!prefersReducedMotion && hasGSAP && hasScrollTrigger) {
    // 500–700ms ease-out section reveals, play once
    window.gsap.utils.toArray(".section, .case-section").forEach((sec) => {
      window.gsap.fromTo(
        sec,
        { opacity: 0, y: 18 },
        {
          opacity: 1,
          y: 0,
          duration: 0.6,
          ease: "power2.out",
          scrollTrigger: { trigger: sec, start: "top 88%", once: true }
        }
      );
    });

    // Subtle scroll shift/scale on project interactive visuals
    window.gsap.utils.toArray("[data-parallax]").forEach((el) => {
      window.gsap.fromTo(
        el,
        { y: 12, scale: 0.985 },
        {
          y: -12,
          scale: 1,
          ease: "none",
          scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true }
        }
      );
    });
  }

  // Desktop-only custom cursor dot -> "Try" / "Open" pill (never hides focus outlines)
  if (hasFinePointer && !prefersReducedMotion) {
    const cursor = document.createElement("div");
    cursor.className = "v2-cursor";
    cursor.setAttribute("aria-hidden", "true");
    document.body.appendChild(cursor);

    document.addEventListener("pointermove", (e) => {
      cursor.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      cursor.classList.add("is-visible");
      const target = e.target && e.target.closest ? e.target.closest("[data-cursor]") : null;
      if (target) {
        cursor.textContent = target.getAttribute("data-cursor") || "";
        cursor.classList.add("is-pill");
      } else {
        cursor.textContent = "";
        cursor.classList.remove("is-pill");
      }
    }, { passive: true });

    document.addEventListener("pointerleave", () => {
      cursor.classList.remove("is-visible", "is-pill");
      cursor.textContent = "";
    });
  }

  // Mobile navigation & scrim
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
      if (menuToggle.getAttribute("aria-expanded") === "true") closeMobileMenu();
      else openMobileMenu();
    });

    if (mobileScrim) mobileScrim.addEventListener("click", closeMobileMenu);
    mobileNav.querySelectorAll("a").forEach((a) => a.addEventListener("click", closeMobileMenu));

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !mobileNav.hidden) {
        closeMobileMenu();
        menuToggle.focus();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 960 && !mobileNav.hidden) closeMobileMenu();
    });
  }

  // =========================================================================
  // Home-Only Initializers (Guarded so project pages & 404 skip this work)
  // =========================================================================
  const runBtn = document.getElementById("sim-run");
  if (runBtn) {
    const modeUnlockedBtn = document.getElementById("mode-unlocked");
    const modeLockedBtn = document.getElementById("mode-locked");
    const buyerBtns = Array.from(document.querySelectorAll("[data-buyers]"));
    const resetBtn = document.getElementById("sim-reset");
    const buyersLabel = document.getElementById("buyers-label");
    const buyersGrid = document.getElementById("buyers-grid");
    const lockGate = document.getElementById("lock-gate");
    const lockGateTitle = document.getElementById("lock-gate-title");
    const lockGateSub = document.getElementById("lock-gate-sub");
    const stockVault = document.getElementById("stock-vault");
    const stockCount = document.getElementById("stock-count");
    const stockStatus = document.getElementById("stock-status");
    const pillSucceeded = document.getElementById("pill-succeeded");
    const pillRejected = document.getElementById("pill-rejected");
    const simVerdict = document.getElementById("sim-verdict");
    const codeLines = Array.from(document.querySelectorAll("#hero-code-panel .code-line"));

    if (resetBtn && buyersGrid && stockCount) {
    let lockedMode = false;
    let totalBuyers = 8;
    let timers = [];
    let isRunning = false;

    const clearTimers = () => {
      timers.forEach((id) => window.clearTimeout(id));
      timers = [];
      isRunning = false;
      runBtn.disabled = false;
    };

    const schedule = (fn, ms) => {
      const id = window.setTimeout(fn, ms);
      timers.push(id);
    };

    const highlightCode = (step, kind) => {
      codeLines.forEach((line) => {
        const s = line.getAttribute("data-step");
        line.classList.remove("is-active", "is-reject", "is-commit", "is-skipped");
        if (!lockedMode && s === "lock") line.classList.add("is-skipped");
        if (s === step) {
          if (kind === "reject") line.classList.add("is-reject");
          else if (kind === "commit") line.classList.add("is-commit");
          else line.classList.add("is-active");
        }
      });
    };

    const renderBuyers = () => {
      const visibleCount = totalBuyers === 8 ? 8 : 16;
      buyersGrid.innerHTML = "";
      for (let i = 1; i <= visibleCount; i++) {
        const dot = document.createElement("span");
        dot.className = "buyer-dot";
        dot.textContent = `B${i}`;
        buyersGrid.appendChild(dot);
      }
      if (totalBuyers > visibleCount) {
        const more = document.createElement("span");
        more.className = "buyer-more";
        more.textContent = `+${totalBuyers - visibleCount} more`;
        buyersGrid.appendChild(more);
      }
      if (buyersLabel) {
        buyersLabel.textContent =
          totalBuyers === 8
            ? "8 Concurrent Buyers (CI test)"
            : `${totalBuyers} Concurrent Buyers (illustration)`;
      }
    };

    const updateGate = () => {
      if (!lockGate || !lockGateTitle || !lockGateSub) return;
      lockGate.classList.toggle("is-locked", lockedMode);
      lockGateTitle.textContent = lockedMode ? "FOR UPDATE" : "UNLOCKED";
      lockGateSub.textContent = lockedMode ? "Queued 1 at a time" : "Parallel reads";
    };

    const setCounters = (okCount, failCount, mode) => {
      if (pillSucceeded) {
        pillSucceeded.textContent = `✓ Succeeded: ${okCount}`;
        pillSucceeded.className = "sim-pill" + (okCount > 0 ? (mode === "broken" ? " sim-pill-fail" : " sim-pill-ok") : "");
      }
      if (pillRejected) {
        pillRejected.textContent = `✕ 409 Rejected: ${failCount}`;
        pillRejected.className = "sim-pill" + (failCount > 0 ? " sim-pill-fail" : "");
      }
    };

    const resetSim = () => {
      clearTimers();
      renderBuyers();
      updateGate();
      stockCount.textContent = "1";
      if (stockStatus) stockStatus.textContent = "1 unit available";
      if (stockVault) stockVault.classList.remove("is-broken", "is-safe", "is-shaking");
      setCounters(0, 0, "idle");
      highlightCode(null, null);
      if (simVerdict) {
        simVerdict.innerHTML = lockedMode
          ? "Lock enabled (<code>SELECT ... FOR UPDATE</code>). Click <strong>Buy at the same time</strong> to watch requests queue safely."
          : "No lock enabled (failure illustration). Click <strong>Buy at the same time</strong> to try to break inventory.";
      }
    };

    const runSimulation = () => {
      if (isRunning) return;
      resetSim();
      isRunning = true;
      runBtn.disabled = true;

      const dots = Array.from(buyersGrid.querySelectorAll(".buyer-dot"));
      const illustrationNote = totalBuyers === 8 ? "" : " (illustration)";

      if (!lockedMode) {
        const oversoldBuyers = totalBuyers;
        const finalStock = 1 - oversoldBuyers;

        if (prefersReducedMotion) {
          dots.forEach((d) => { d.classList.add("is-fail"); d.textContent = "✕"; });
          stockCount.textContent = String(finalStock);
          if (stockStatus) stockStatus.textContent = "✕ OVERSOLD (negative stock)";
          if (stockVault) stockVault.classList.add("is-broken");
          setCounters(oversoldBuyers, 0, "broken");
          highlightCode("commit", "reject");
          if (simVerdict) {
            simVerdict.textContent = `✕ Oversold (failure illustration): All ${totalBuyers} buyers read stock = 1 concurrently. ${oversoldBuyers} orders succeeded and stock dropped to ${finalStock}.`;
          }
          isRunning = false;
          runBtn.disabled = false;
          return;
        }

        highlightCode("check", "active");
        dots.forEach((d) => d.classList.add("is-active"));
        if (simVerdict) simVerdict.textContent = `All ${totalBuyers} buyers read stock = 1 simultaneously with no row lock...`;

        const steps = 10;
        const stepMs = 170;
        for (let s = 1; s <= steps; s++) {
          schedule(() => {
            const currentSucceeded = Math.round((oversoldBuyers * s) / steps);
            const currentStock = 1 - currentSucceeded;
            stockCount.textContent = String(currentStock);
            setCounters(currentSucceeded, 0, "broken");
            highlightCode("commit", "reject");

            const marked = Math.ceil((dots.length * s) / steps);
            for (let i = 0; i < marked; i++) {
              dots[i].classList.remove("is-active");
              dots[i].classList.add("is-fail");
              dots[i].textContent = "✕";
            }

            if (currentStock < 0 && stockVault) {
              stockVault.classList.add("is-broken");
              if (s === 2) stockVault.classList.add("is-shaking");
              if (stockStatus) stockStatus.textContent = "✕ OVERSOLD (negative stock)";
            }
          }, 700 + s * stepMs);
        }

        schedule(() => {
          if (stockVault) stockVault.classList.remove("is-shaking");
          if (simVerdict) {
            simVerdict.textContent = `✕ Oversold (failure illustration): All ${totalBuyers} buyers read stock = 1 concurrently. ${oversoldBuyers} orders succeeded and stock dropped to ${finalStock}.`;
          }
          isRunning = false;
          runBtn.disabled = false;
        }, 700 + steps * stepMs + 200);
      } else {
        const rejectedCount = totalBuyers - 1;

        if (prefersReducedMotion) {
          if (dots[0]) { dots[0].classList.add("is-ok"); dots[0].textContent = "✓"; }
          dots.slice(1).forEach((d) => { d.classList.add("is-fail"); d.textContent = "409"; });
          stockCount.textContent = "0";
          if (stockStatus) stockStatus.textContent = "✓ SAFE · Stock = 0";
          if (stockVault) stockVault.classList.add("is-safe");
          setCounters(1, rejectedCount, "safe");
          highlightCode("reject", "reject");
          if (simVerdict) {
            simVerdict.textContent = `✓ Consistent${illustrationNote}: 1 buyer succeeded (201 Created), ${rejectedCount} received 409 Insufficient Stock, and stock ended at 0.`;
          }
          isRunning = false;
          runBtn.disabled = false;
          return;
        }

        dots.forEach((d) => d.classList.add("is-queued"));
        highlightCode("lock", "active");
        if (simVerdict) simVerdict.textContent = `${totalBuyers} requests queued behind PostgreSQL SELECT ... FOR UPDATE...`;

        schedule(() => {
          if (dots[0]) { dots[0].classList.remove("is-queued"); dots[0].classList.add("is-active"); }
          highlightCode("check", "active");
        }, 500);

        schedule(() => {
          if (dots[0]) { dots[0].classList.remove("is-active"); dots[0].classList.add("is-ok"); dots[0].textContent = "✓"; }
          stockCount.textContent = "0";
          if (stockVault) stockVault.classList.add("is-safe");
          if (stockStatus) stockStatus.textContent = "✓ SAFE · Stock = 0";
          setCounters(1, 0, "safe");
          highlightCode("commit", "commit");
        }, 1050);

        const remainingDots = dots.slice(1);
        const perDotMs = Math.max(95, Math.floor(1400 / Math.max(remainingDots.length, 1)));

        remainingDots.forEach((dot, idx) => {
          schedule(() => {
            dot.classList.remove("is-queued");
            dot.classList.add("is-fail");
            dot.textContent = "409";
            highlightCode("reject", "reject");
            const currentRejected = Math.round(((idx + 1) / remainingDots.length) * rejectedCount);
            setCounters(1, currentRejected, "safe");
          }, 1350 + idx * perDotMs);
        });

        schedule(() => {
          setCounters(1, rejectedCount, "safe");
          if (simVerdict) {
            simVerdict.textContent = `✓ Consistent${illustrationNote}: 1 buyer succeeded (201 Created), ${rejectedCount} received 409 Insufficient Stock, and stock ended at 0.`;
          }
          isRunning = false;
          runBtn.disabled = false;
        }, 1350 + remainingDots.length * perDotMs + 150);
      }
    };

    if (modeUnlockedBtn && modeLockedBtn) {
      modeUnlockedBtn.addEventListener("click", () => {
        lockedMode = false;
        modeUnlockedBtn.setAttribute("aria-pressed", "true");
        modeLockedBtn.setAttribute("aria-pressed", "false");
        resetSim();
      });
      modeLockedBtn.addEventListener("click", () => {
        lockedMode = true;
        modeLockedBtn.setAttribute("aria-pressed", "true");
        modeUnlockedBtn.setAttribute("aria-pressed", "false");
        resetSim();
      });
    }

    buyerBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        totalBuyers = Number(btn.getAttribute("data-buyers")) || 8;
        buyerBtns.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        resetSim();
      });
    });

    runBtn.addEventListener("click", runSimulation);
    resetBtn.addEventListener("click", resetSim);
    resetSim();
    }

    // 3a. Cartify Idempotency Replay
  const replayBtn = document.getElementById("cartify-replay-btn");
  const replayLog = document.getElementById("cartify-replay-log");
  if (replayBtn && replayLog) {
    let attempts = 0;
    replayBtn.addEventListener("click", () => {
      attempts++;
      replayLog.classList.remove("is-ok", "is-fail");
      replayLog.classList.add("is-ok");
      if (attempts === 1) {
        replayLog.textContent = "✓ Attempt #1 → 201 Created · TXN-89F2A1C4-91B · 1 payment row written.";
      } else {
        replayLog.textContent = `✓ Attempt #${attempts} (duplicate key) → Returned existing TXN-89F2A1C4-91B · Still 1 payment row (0 duplicate charges).`;
      }
    });
  }

  // 3b. PayFlow Opposite Transfers (Deadlock vs min/max ID Order)
  const pfUnordered = document.getElementById("pf-unordered");
  const pfOrdered = document.getElementById("pf-ordered");
  const pfTx1 = document.getElementById("pf-tx1");
  const pfTx2 = document.getElementById("pf-tx2");
  const pfLog = document.getElementById("pf-log");

  if (pfUnordered && pfOrdered && pfTx1 && pfTx2 && pfLog) {
    const setPayFlowMode = (ordered) => {
      pfUnordered.setAttribute("aria-pressed", String(!ordered));
      pfOrdered.setAttribute("aria-pressed", String(ordered));
      pfTx1.className = `tx-box ${ordered ? "is-clean" : "is-deadlock"}`;
      pfTx2.className = `tx-box ${ordered ? "is-clean" : "is-deadlock"}`;
      pfLog.className = `demo-log ${ordered ? "is-ok" : "is-fail"}`;

      if (ordered) {
        pfTx1.innerHTML = "<strong>Tx1 (W1 → W2)</strong><br/>1. Locks min(1,2) = W1<br/>2. Locks W2 → Commits ✓";
        pfTx2.innerHTML = "<strong>Tx2 (W2 → W1)</strong><br/>1. Waits for min(2,1) = W1<br/>2. Acquires W1, W2 → Commits ✓";
        pfLog.textContent = "✓ SUCCESS: Both transactions acquire locks in min/max ID order. Zero deadlocks; DEBIT + CREDIT ledger rows written atomically.";
      } else {
        pfTx1.innerHTML = "<strong>Tx1 (W1 → W2)</strong><br/>1. Locks W1<br/>2. Waits for W2… ✕";
        pfTx2.innerHTML = "<strong>Tx2 (W2 → W1)</strong><br/>1. Locks W2<br/>2. Waits for W1… ✕";
        pfLog.textContent = "✕ DEADLOCK: Circular wait between Tx1 and Tx2. MySQL aborts one transaction.";
      }
    };

    pfUnordered.addEventListener("click", () => setPayFlowMode(false));
    pfOrdered.addEventListener("click", () => setPayFlowMode(true));
  }

  // 3c. WorkFlow Role & Membership Switcher
  const wfRoleBtns = Array.from(document.querySelectorAll("[data-wf-role]"));
  const wfPermList = document.getElementById("wf-perm-list");

  if (wfRoleBtns.length > 0 && wfPermList) {
    const permsByRole = {
      owner: [
        { ep: "GET /api/projects/3", ok: true, status: "✓ 200 OK" },
        { ep: "GET /api/projects/3/tasks", ok: true, status: "✓ 200 OK" },
        { ep: "PATCH /api/tasks/12/assignee", ok: true, status: "✓ 200 OK" },
        { ep: "DELETE /api/tasks/12", ok: true, status: "✓ 204 No Content" }
      ],
      member: [
        { ep: "GET /api/projects/3", ok: true, status: "✓ 200 OK" },
        { ep: "GET /api/projects/3/tasks", ok: true, status: "✓ 200 OK" },
        { ep: "PATCH /api/tasks/12/assignee", ok: false, status: "✕ 403 Forbidden" },
        { ep: "DELETE /api/tasks/12", ok: false, status: "✕ 403 Forbidden" }
      ],
      outsider: [
        { ep: "GET /api/projects/3", ok: false, status: "✕ 403 Forbidden" },
        { ep: "GET /api/projects/3/tasks", ok: false, status: "✕ 403 Forbidden" },
        { ep: "PATCH /api/tasks/12/assignee", ok: false, status: "✕ 403 Forbidden" },
        { ep: "DELETE /api/tasks/12", ok: false, status: "✕ 403 Forbidden" }
      ]
    };

    wfRoleBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const role = btn.getAttribute("data-wf-role") || "owner";
        wfRoleBtns.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        const rows = permsByRole[role] || permsByRole.owner;
        wfPermList.innerHTML = rows
          .map(
            (r) =>
              `<li class="perm-row"><span>${r.ep}</span><span class="perm-badge ${r.ok ? "is-allow" : "is-deny"}">${r.status}</span></li>`
          )
          .join("");
      });
    });
  }
  } // End Home-Only Initializers

  // =========================================================================
  // Stage 4: Copy Email Chip + Toast + Case Study Inspector Tabs & Code Copy
  // =========================================================================
  let toastEl = null;
  let toastTimer = null;
  const showToast = (message) => {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "toast-banner";
      toastEl.setAttribute("role", "status");
      toastEl.setAttribute("aria-live", "polite");
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = message;
    toastEl.classList.add("is-visible");
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.classList.remove("is-visible");
    }, 2200);
  };

  const copyEmailBtn = document.getElementById("copy-email-btn");
  const copyStatus = document.getElementById("copy-status");

  if (copyEmailBtn) {
    const labelEl = copyEmailBtn.querySelector(".copy-label");
    const iconCopy = copyEmailBtn.querySelector(".icon-copy");
    const iconCheck = copyEmailBtn.querySelector(".icon-check");
    let resetTimer = null;
    copyEmailBtn.addEventListener("click", async () => {
      const email = copyEmailBtn.getAttribute("data-email") || "eng.aalshami@gmail.com";
      const ok = await copyText(email);
      if (ok) {
        copyEmailBtn.classList.add("is-copied");
        if (iconCopy) iconCopy.setAttribute("hidden", "");
        if (iconCheck) iconCheck.removeAttribute("hidden");
        if (labelEl) labelEl.textContent = "Copied!";
        if (copyStatus) copyStatus.textContent = "Copied eng.aalshami@gmail.com to clipboard.";
        showToast("Copied eng.aalshami@gmail.com");
        if (resetTimer) window.clearTimeout(resetTimer);
        resetTimer = window.setTimeout(() => {
          copyEmailBtn.classList.remove("is-copied");
          if (iconCopy) iconCopy.removeAttribute("hidden");
          if (iconCheck) iconCheck.setAttribute("hidden", "");
          if (labelEl) labelEl.textContent = "Copy";
          if (copyStatus) copyStatus.textContent = "";
        }, 2000);
      }
    });
  }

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
        if (timer) window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          btn.classList.remove("is-copied");
          btn.textContent = "Copy";
        }, 2000);
      }
    });
  });

  // =========================================================================
  // Hidden-Until-Opened Command Palette (Ctrl+K / Cmd+K)
  // =========================================================================
  const isProjectPage = window.location.pathname.includes("/projects/");
  const rootPrefix = isProjectPage ? "../" : "";

  const commands = [
    { label: "Cartify - Case Study", meta: "Case Study", action: () => { window.location.href = `${rootPrefix}projects/cartify.html`; } },
    { label: "PayFlow - Case Study", meta: "Case Study", action: () => { window.location.href = `${rootPrefix}projects/payflow.html`; } },
    { label: "WorkFlow - Case Study", meta: "Case Study", action: () => { window.location.href = `${rootPrefix}projects/workflow.html`; } },
    { label: "Cartify Live Swagger UI", meta: "Render", action: () => { window.open("https://cartify-api-jizl.onrender.com/swagger-ui/index.html", "_blank", "noopener,noreferrer"); } },
    { label: "Toggle Dark / Light Theme", meta: "Theme", action: toggleTheme },
    { label: "Copy Email (eng.aalshami@gmail.com)", meta: "Clipboard", action: async () => { if (await copyText("eng.aalshami@gmail.com")) showToast("Copied eng.aalshami@gmail.com"); } },
    { label: "Download CV (PDF)", meta: "Google Drive", action: () => { window.open("https://drive.google.com/file/d/1iVeqgBYILhu2Z1srJO-H15Vs2WQBSg6Z/view", "_blank", "noopener,noreferrer"); } },
    { label: "GitHub - AK-Elshamy", meta: "External", action: () => { window.open("https://github.com/AK-Elshamy", "_blank", "noopener,noreferrer"); } },
    { label: "LinkedIn - a-elshamy", meta: "External", action: () => { window.open("https://www.linkedin.com/in/a-elshamy", "_blank", "noopener,noreferrer"); } }
  ];

  const backdrop = document.createElement("div");
  backdrop.className = "cmd-backdrop";
  backdrop.id = "cmd-palette";
  backdrop.hidden = true;
  backdrop.innerHTML = `
    <div class="cmd-dialog" role="dialog" aria-modal="true" aria-label="Command palette">
      <div class="cmd-input-row">
        <input type="text" class="cmd-input" id="cmd-input" placeholder="Jump to a case study, toggle theme, or copy email..." aria-label="Filter commands" autocomplete="off" />
        <button type="button" class="cmd-close" id="cmd-close" aria-label="Close command palette">ESC</button>
      </div>
      <ul class="cmd-list" id="cmd-list" role="listbox" aria-label="Commands"></ul>
    </div>
  `;
  document.body.appendChild(backdrop);

  const cmdDialog = backdrop.querySelector(".cmd-dialog");
  const cmdInput = backdrop.querySelector("#cmd-input");
  const cmdClose = backdrop.querySelector("#cmd-close");
  const cmdList = backdrop.querySelector("#cmd-list");
  let filtered = commands.slice();
  let selectedIdx = 0;
  let lastFocus = null;

  const renderPalette = () => {
    cmdList.innerHTML = "";
    filtered.forEach((c, idx) => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `cmd-item${idx === selectedIdx ? " is-selected" : ""}`;
      btn.innerHTML = `<span>${c.label}</span><span class="cmd-item-meta">${c.meta}</span>`;
      btn.addEventListener("click", () => { closePalette(); c.action(); });
      li.appendChild(btn);
      cmdList.appendChild(li);
    });
  };

  const openPalette = () => {
    closeMobileMenu();
    pauseScroll();
    lastFocus = document.activeElement;
    filtered = commands.slice();
    selectedIdx = 0;
    cmdInput.value = "";
    renderPalette();
    backdrop.hidden = false;
    cmdInput.focus();
  };

  const closePalette = () => {
    if (backdrop.hidden) return;
    backdrop.hidden = true;
    resumeScroll();
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  };

  cmdInput.addEventListener("input", () => {
    const q = cmdInput.value.trim().toLowerCase();
    filtered = commands.filter((c) => c.label.toLowerCase().includes(q));
    selectedIdx = 0;
    renderPalette();
  });

  cmdClose.addEventListener("click", closePalette);
  backdrop.addEventListener("click", (e) => { if (e.target === backdrop) closePalette(); });

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (backdrop.hidden) openPalette();
      else closePalette();
      return;
    }
    if (backdrop.hidden) return;
    if (e.key === "Escape") { e.preventDefault(); closePalette(); return; }
    if (e.key === "ArrowDown" && filtered.length) { e.preventDefault(); selectedIdx = (selectedIdx + 1) % filtered.length; renderPalette(); return; }
    if (e.key === "ArrowUp" && filtered.length) { e.preventDefault(); selectedIdx = (selectedIdx - 1 + filtered.length) % filtered.length; renderPalette(); return; }
    if (e.key === "Enter" && document.activeElement === cmdInput && filtered[selectedIdx]) {
      e.preventDefault();
      const target = filtered[selectedIdx];
      closePalette();
      target.action();
      return;
    }
    if (e.key === "Tab") {
      const focusable = Array.from(cmdDialog.querySelectorAll("input, button:not([disabled])"));
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
})();
