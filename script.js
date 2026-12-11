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

  // Interactive FAQ Accordion (accessible, single-open behavior)
  const faqTriggers = Array.from(document.querySelectorAll(".faq-trigger"));

  faqTriggers.forEach((trigger) => {
    trigger.addEventListener("click", () => {
      const item = trigger.closest(".faq-item");
      const panel = item ? item.querySelector(".faq-panel") : null;
      if (!item || !panel) return;

      const isOpen = trigger.getAttribute("aria-expanded") === "true";

      // Close other open FAQ items for a clean, focused reading flow
      faqTriggers.forEach((otherTrigger) => {
        if (otherTrigger !== trigger) {
          const otherItem = otherTrigger.closest(".faq-item");
          const otherPanel = otherItem ? otherItem.querySelector(".faq-panel") : null;
          otherTrigger.setAttribute("aria-expanded", "false");
          if (otherItem) otherItem.classList.remove("is-open");
          if (otherPanel) otherPanel.hidden = true;
        }
      });

      trigger.setAttribute("aria-expanded", String(!isOpen));
      item.classList.toggle("is-open", !isOpen);
      panel.hidden = isOpen;
    });
  });

  // One-click copy email with Clipboard API + fallback
  const copyBtn = document.getElementById("copy-email-btn");
  const copyFeedback = document.getElementById("copy-feedback");

  if (copyBtn) {
    const labelEl = copyBtn.querySelector(".copy-label");
    let resetTimer = null;

    const showCopiedState = () => {
      copyBtn.classList.add("is-copied");
      if (labelEl) labelEl.textContent = "Copied!";
      if (copyFeedback) {
        copyFeedback.textContent = "Email address copied to clipboard.";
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

  // Highlight active section in sticky navigation
  const navLinks = Array.from(document.querySelectorAll(".site-nav .nav-link"));
  const sections = navLinks
    .map((link) => {
      const id = link.getAttribute("href");
      return id && id.startsWith("#") ? document.querySelector(id) : null;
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
      { rootMargin: "-30% 0px -60% 0px", threshold: 0 }
    );

    sections.forEach((section) => observer.observe(section));
  }
})();
