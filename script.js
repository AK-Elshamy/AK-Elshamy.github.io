(() => {
  "use strict";

  document.documentElement.classList.add("js-enabled");

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Collapse hero code panel on mobile by default
  const codePanel = document.getElementById("hero-code-panel");
  if (codePanel && window.innerWidth <= 760) {
    codePanel.removeAttribute("open");
  }

  // Theme toggle (Dark Plum default <-> Light)
  const themeBtn = document.getElementById("theme-toggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme") || "dark";
      const next = cur === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try {
        localStorage.setItem("theme", next);
      } catch {
        // Ignore storage restrictions
      }
    });
  }

  // Mobile navigation & scrim
  const menuToggle = document.querySelector(".menu-toggle");
  const mobileNav = document.getElementById("mobile-nav");
  const mobileScrim = document.getElementById("mobile-nav-scrim");

  if (menuToggle && mobileNav) {
    const closeMenu = () => {
      mobileNav.hidden = true;
      menuToggle.setAttribute("aria-expanded", "false");
      if (mobileScrim) mobileScrim.classList.remove("is-open");
    };

    const openMenu = () => {
      mobileNav.hidden = false;
      menuToggle.setAttribute("aria-expanded", "true");
      if (mobileScrim) mobileScrim.classList.add("is-open");
    };

    menuToggle.addEventListener("click", () => {
      if (menuToggle.getAttribute("aria-expanded") === "true") closeMenu();
      else openMenu();
    });

    if (mobileScrim) mobileScrim.addEventListener("click", closeMenu);
    mobileNav.querySelectorAll("a").forEach((a) => a.addEventListener("click", closeMenu));

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !mobileNav.hidden) {
        closeMenu();
        menuToggle.focus();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 960 && !mobileNav.hidden) closeMenu();
    });
  }

  // =========================================================================
  // Stage 2: Interactive Hero Concurrency Simulation + Synced Checkout Code
  // =========================================================================
  const modeUnlockedBtn = document.getElementById("mode-unlocked");
  const modeLockedBtn = document.getElementById("mode-locked");
  const buyerBtns = Array.from(document.querySelectorAll("[data-buyers]"));
  const runBtn = document.getElementById("sim-run");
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

  if (runBtn && resetBtn && buyersGrid && stockCount) {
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
        if (!lockedMode && s === "lock") {
          line.classList.add("is-skipped");
        }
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
        simVerdict.innerHTML =
          lockedMode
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
        // UNLOCKED FAILURE ILLUSTRATION: parallel reads -> dramatic oversell below 0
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
            simVerdict.textContent = `✕ Oversold (failure illustration): All ${totalBuyers} buyers read stock = 1 at the same time. ${oversoldBuyers} orders succeeded and stock plunged to ${finalStock}.`;
          }
          isRunning = false;
          runBtn.disabled = false;
          return;
        }

        // Phase 1 (0–700ms): all buyers rush past unlocked gate reading stock = 1
        highlightCode("check", "active");
        dots.forEach((d) => d.classList.add("is-active"));
        if (simVerdict) {
          simVerdict.textContent = `All ${totalBuyers} buyers read stock = 1 simultaneously with no row lock...`;
        }

        // Phase 2 (700–2500ms): stock plunges below zero in dramatic ticks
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

        // Finish (~2.6s)
        schedule(() => {
          if (stockVault) stockVault.classList.remove("is-shaking");
          if (simVerdict) {
            simVerdict.textContent = `✕ Oversold (failure illustration): All ${totalBuyers} buyers read stock = 1 concurrently. ${oversoldBuyers} orders succeeded and stock dropped to ${finalStock}.`;
          }
          isRunning = false;
          runBtn.disabled = false;
        }, 700 + steps * stepMs + 200);
      } else {
        // LOCKED MODE: SELECT ... FOR UPDATE queues requests; 1 succeeds, rest get 409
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

        // Phase 1 (0–450ms): All buyers line up in queue at the lock gate
        dots.forEach((d) => d.classList.add("is-queued"));
        highlightCode("lock", "active");
        if (simVerdict) {
          simVerdict.textContent = `${totalBuyers} requests queued behind PostgreSQL SELECT ... FOR UPDATE...`;
        }

        // Phase 2 (500–1250ms): Buyer 1 acquires lock, checks stock = 1, commits stock = 0
        schedule(() => {
          if (dots[0]) {
            dots[0].classList.remove("is-queued");
            dots[0].classList.add("is-active");
          }
          highlightCode("check", "active");
        }, 500);

        schedule(() => {
          if (dots[0]) {
            dots[0].classList.remove("is-active");
            dots[0].classList.add("is-ok");
            dots[0].textContent = "✓";
          }
          stockCount.textContent = "0";
          if (stockVault) stockVault.classList.add("is-safe");
          if (stockStatus) stockStatus.textContent = "✓ SAFE · Stock = 0";
          setCounters(1, 0, "safe");
          highlightCode("commit", "commit");
        }, 1050);

        // Phase 3 (1350–2750ms): Remaining buyers pass one by one and hit 409 Insufficient Stock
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
})();
