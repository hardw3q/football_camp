(function () {
  "use strict";

  const scheduleByDay = {
    "05": [
      { time: "08:00", title: "Breakfast" },
      { time: "09:00 – 11:00", title: "Technical session" },
      { time: "12:30", title: "Lunch" },
      { time: "15:00 – 17:00", title: "Small-sided games" },
    ],
    "06": [
      { time: "08:00", title: "Breakfast" },
      { time: "09:30 – 11:30", title: "Physical testing" },
      { time: "14:00 – 16:00", title: "Tactical block" },
      { time: "18:00", title: "Video analysis" },
    ],
    "07": [
      { time: "08:00", title: "Breakfast" },
      { time: "09:00 – 11:00", title: "Position training" },
      { time: "12:30", title: "Lunch" },
      { time: "16:00 – 18:00", title: "Match with analysis" },
    ],
    "08": [
      { time: "08:00", title: "Breakfast" },
      { time: "10:00 – 12:00", title: "Recovery & mobility" },
      { time: "14:00", title: "Individual meetings" },
      { time: "17:00", title: "Team meeting" },
    ],
    "09": [
      { time: "08:00", title: "Breakfast" },
      { time: "09:00 – 11:30", title: "High-intensity drills" },
      { time: "15:00", title: "Scrimmage" },
      { time: "19:00", title: "Parent webinar" },
    ],
    "10": [
      { time: "08:00", title: "Breakfast" },
      { time: "09:00 – 12:00", title: "Tournament day" },
      { time: "14:00", title: "Awards & feedback" },
    ],
    "11": [
      { time: "07:00", title: "Checkout" },
      { time: "09:00", title: "Departure transfer" },
    ],
  };

  const splash = document.getElementById("splash");
  const yearEl = document.getElementById("year");
  const scheduleList = document.getElementById("schedule-list");
  const contactForm = document.getElementById("contact-form");
  const formStatus = document.getElementById("form-status");
  const applyModal = document.getElementById("apply-modal");
  const applyForm = document.getElementById("apply-form");
  const applyStatus = document.getElementById("apply-status");

  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  window.addEventListener("load", () => {
    setTimeout(() => {
      document.body.classList.add("is-loaded");
      if (splash) splash.setAttribute("aria-hidden", "true");
    }, 1500);
  });

  function renderSchedule(day) {
    if (!scheduleList) return;
    const items = scheduleByDay[day] || scheduleByDay["07"];
    scheduleList.innerHTML = items
      .map(
        (item) => `
      <li>
        <time>${item.time}</time>
        <span>${item.title}</span>
        <button type="button" class="btn btn--small btn--primary" data-open-apply>Join</button>
      </li>`
      )
      .join("");
    bindApplyButtons();
  }

  document.querySelectorAll(".date-picker__day").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".date-picker__day").forEach((b) => {
        b.classList.remove("is-active");
        b.removeAttribute("aria-selected");
      });
      btn.classList.add("is-active");
      btn.setAttribute("aria-selected", "true");
      renderSchedule(btn.dataset.day);
    });
  });

  renderSchedule("07");

  const revealEls = document.querySelectorAll(".reveal");
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );
  revealEls.forEach((el) => revealObserver.observe(el));

  const sections = document.querySelectorAll("main section[id], header#home");
  const navLinks = document.querySelectorAll(".nav__links a");

  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id;
        navLinks.forEach((link) => {
          link.classList.toggle("is-active", link.getAttribute("href") === `#${id}`);
        });
      });
    },
    { threshold: 0.35 }
  );
  sections.forEach((s) => sectionObserver.observe(s));

  function openApplyModal() {
    if (applyModal && typeof applyModal.showModal === "function") {
      applyModal.showModal();
    }
  }

  function bindApplyButtons() {
    document.querySelectorAll("[data-open-apply]").forEach((btn) => {
      if (btn.dataset.bound) return;
      btn.dataset.bound = "1";
      btn.addEventListener("click", openApplyModal);
    });
  }
  bindApplyButtons();

  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => applyModal?.close());
  });

  function validateForm(form) {
    if (!form.checkValidity()) {
      form.reportValidity();
      return false;
    }
    return true;
  }

  function showStatus(el, message, ok) {
    if (!el) return;
    el.textContent = message;
    el.classList.toggle("is-success", ok);
    el.classList.toggle("is-error", !ok);
  }

  function getAccessKey() {
    const key = window.SITE_CONFIG?.web3formsAccessKey;
    if (!key || key === "YOUR_ACCESS_KEY_HERE") return null;
    return key;
  }

  async function sendToEmail(form, extra = {}) {
    const accessKey = getAccessKey();
    if (!accessKey) {
      return {
        ok: false,
        message:
          "Укажите ключ Web3Forms в файле js/site-config.js (см. инструкцию на web3forms.com).",
      };
    }

    const payload = {
      access_key: accessKey,
      ...Object.fromEntries(new FormData(form)),
      ...extra,
    };

    if (payload.player && !payload.name) {
      payload.name = payload.player;
    }

    const response = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json();
    if (!response.ok || !result.success) {
      return {
        ok: false,
        message: result.message || "Не удалось отправить. Попробуйте позже.",
      };
    }

    return { ok: true, message: "Сообщение отправлено на почту." };
  }

  function setSubmitting(form, isSubmitting) {
    const btn = form.querySelector('button[type="submit"]');
    if (!btn) return;
    if (!btn.dataset.defaultText) btn.dataset.defaultText = btn.textContent;
    btn.disabled = isSubmitting;
    btn.textContent = isSubmitting ? "Отправка…" : btn.dataset.defaultText;
  }

  async function handleFormSubmit(form, statusEl, options = {}) {
    if (!validateForm(form)) {
      showStatus(statusEl, "Проверьте поля формы.", false);
      return;
    }

    setSubmitting(form, true);
    showStatus(statusEl, "", true);

    try {
      const result = await sendToEmail(form, options.extraFields || {});
      if (!result.ok) {
        showStatus(statusEl, result.message, false);
        return;
      }
      showStatus(
        statusEl,
        options.successMessage || "Заявка отправлена. Мы свяжемся с вами в течение 24 часов.",
        true
      );
      form.reset();
      options.onSuccess?.();
    } catch {
      showStatus(statusEl, "Ошибка сети. Проверьте интернет и попробуйте снова.", false);
    } finally {
      setSubmitting(form, false);
    }
  }

  if (contactForm) {
    contactForm.addEventListener("submit", (e) => {
      e.preventDefault();
      handleFormSubmit(contactForm, formStatus, {
        extraFields: {
          subject: "Elite Football Camp — Contact form",
          from_name: "EFC Website",
        },
      });
    });
  }

  if (applyForm) {
    applyForm.addEventListener("submit", (e) => {
      e.preventDefault();
      handleFormSubmit(applyForm, applyStatus, {
        extraFields: {
          subject: "Elite Football Camp — Apply to camp",
          from_name: "EFC Website",
        },
        successMessage: "Заявка отправлена! Мы ответим на указанный email.",
        onSuccess: () => {
          setTimeout(() => applyModal?.close(), 1200);
        },
      });
    });
  }

})();
