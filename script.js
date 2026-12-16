(() => {
  "use strict";

  // Keep footer year accurate
  const yearEl = document.getElementById("year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // Mobile navigation toggle & backdrop scrim
  const menuToggle = document.querySelector(".menu-toggle");
  const mobileNav = document.getElementById("mobile-nav");
  const mobileScrim = document.getElementById("mobile-nav-scrim");

  if (menuToggle && mobileNav) {
    const openMenu = () => {
      mobileNav.hidden = false;
      menuToggle.setAttribute("aria-expanded", "true");
      if (mobileScrim) mobileScrim.classList.add("is-open");
    };

    const closeMenu = () => {
      mobileNav.hidden = true;
      menuToggle.setAttribute("aria-expanded", "false");
      if (mobileScrim) mobileScrim.classList.remove("is-open");
    };

    menuToggle.addEventListener("click", () => {
      const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
      if (isExpanded) {
        closeMenu();
      } else {
        openMenu();
      }
    });

    if (mobileScrim) {
      mobileScrim.addEventListener("click", closeMenu);
    }

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !mobileNav.hidden) {
        closeMenu();
        menuToggle.focus();
      }
    });

    mobileNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMenu);
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 760 && !mobileNav.hidden) {
        closeMenu();
      }
    });
  }

  // One-click copy email with Clipboard API + fallback
  const copyBtn = document.getElementById("copy-email-btn");
  const copyFeedback = document.getElementById("copy-feedback");

  if (copyBtn) {
    const labelEl = copyBtn.querySelector(".copy-label");
    let resetTimer = null;

    const showCopiedState = () => {
      copyBtn.classList.add("is-copied");
      if (labelEl) labelEl.textContent = "Copied";
      if (copyFeedback) {
        copyFeedback.textContent = "Copied eng.aalshami@gmail.com to clipboard.";
      }

      if (resetTimer) window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        copyBtn.classList.remove("is-copied");
        if (labelEl) labelEl.textContent = "Copy Email";
        if (copyFeedback) copyFeedback.textContent = "";
      }, 2500);
    };

    copyBtn.addEventListener("click", async () => {
      const email = copyBtn.getAttribute("data-email") || "eng.aalshami@gmail.com";

      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(email);
          showCopiedState();
          return;
        }
      } catch {
        // Fall through to legacy copy fallback
      }

      const textarea = document.createElement("textarea");
      textarea.value = email;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand("copy");
        showCopiedState();
      } catch {
        if (copyFeedback) {
          copyFeedback.textContent = "Copy unavailable — please copy eng.aalshami@gmail.com manually.";
        }
      } finally {
        document.body.removeChild(textarea);
      }
    });
  }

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
