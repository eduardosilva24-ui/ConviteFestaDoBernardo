(() => {
  "use strict";

  const CONFIG = {
    eventName: "Aniversário do Bernardo",
    appsScriptUrl:
      "https://script.google.com/macros/s/AKfycbxXebgp_yJpuE1ZAsinfbJqYcCsjLdm795FOTww8Tj3-ABTI0SufTFYNAKAIfjQqlTKNA/exec",
    sheetUrl:
      "https://docs.google.com/spreadsheets/d/12ADBYpx8PHh0lCksW5GAVH9zV9XXltCbjyYg1ovoQpk/edit?usp=sharing",
    storageKey: "bernardo-pokemon-rsvp-v1",
    version: "pokemon-bernardo-2026-06-22",
  };

  const doc = document;
  const body = doc.body;
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const qs = (selector, root = doc) => root.querySelector(selector);
  const qsa = (selector, root = doc) => Array.from(root.querySelectorAll(selector));

  const elements = {
    intro: qs("#intro"),
    startExperience: qs("#startExperience"),
    startQuiet: qs("#startQuiet"),
    soundToggle: qs("#soundToggle"),
    heroVideo: qs("#heroVideo"),
    rsvpForm: qs("#rsvpForm"),
    attendanceInput: qs("#attendanceInput"),
    partySize: qs("#partySize"),
    partySizeField: qs("#partySizeField"),
    formStatus: qs("#formStatus"),
    submitRsvp: qs("#submitRsvp"),
    shareInvite: qs("#shareInvite"),
    energyCanvas: qs("#energyCanvas"),
    primaryAction: qs(".primary-button"),
  };

  const state = {
    started: false,
    soundEnabled: false,
    selectedAttendance: "yes",
    scrollFrame: 0,
  };

  class EnergyCanvas {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas?.getContext("2d");
      this.width = 0;
      this.height = 0;
      this.dpr = 1;
      this.particles = [];
      this.lastTime = 0;
      this.ambientClock = 0;
      this.running = false;
      this.palette = ["#ffd43b", "#ffffff", "#2dd4bf", "#1677ff", "#e53636"];

      if (!this.canvas || !this.ctx || prefersReducedMotion) {
        return;
      }

      this.resize = this.resize.bind(this);
      this.tick = this.tick.bind(this);
      this.handlePointer = this.handlePointer.bind(this);

      this.resize();
      window.addEventListener("resize", this.resize, { passive: true });
      window.addEventListener("pointermove", this.handlePointer, { passive: true });
      doc.addEventListener("visibilitychange", () => {
        if (doc.hidden) {
          this.running = false;
        } else {
          this.start();
        }
      });
    }

    start() {
      if (!this.ctx || this.running || prefersReducedMotion) {
        return;
      }
      this.running = true;
      this.lastTime = performance.now();
      requestAnimationFrame(this.tick);
    }

    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }

    handlePointer(event) {
      if (!state.started || this.particles.length > 150) {
        return;
      }

      this.spawn(event.clientX, event.clientY, 2, 0.38, ["#ffd43b", "#ffffff"]);
    }

    spawn(x, y, amount = 12, force = 1, palette = this.palette) {
      if (!this.ctx || prefersReducedMotion) {
        return;
      }

      const maxParticles = 220;
      const safeAmount = Math.min(amount, maxParticles - this.particles.length);

      for (let index = 0; index < safeAmount; index += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (1.2 + Math.random() * 5.8) * force;
        const life = 420 + Math.random() * 760;

        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 1.4 + Math.random() * 3.8,
          life,
          maxLife: life,
          spin: Math.random() * Math.PI,
          spinSpeed: -0.18 + Math.random() * 0.36,
          color: palette[Math.floor(Math.random() * palette.length)],
          type: Math.random() > 0.65 ? "slash" : "spark",
        });
      }
    }

    burstFromElement(element, palette) {
      if (!element) {
        return;
      }

      const rect = element.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      this.spawn(x, y, 70, 1.15, palette);
    }

    tick(now) {
      if (!this.running || !this.ctx) {
        return;
      }

      const dt = Math.min(32, now - this.lastTime);
      this.lastTime = now;
      this.ambientClock += dt;

      this.ctx.clearRect(0, 0, this.width, this.height);
      this.ctx.save();
      this.ctx.globalCompositeOperation = "lighter";

      if (state.started && this.ambientClock > 120 && this.particles.length < 150) {
        this.ambientClock = 0;
        const x = Math.random() * this.width;
        const y = this.height + 8;
        this.spawn(x, y, 1, 0.72, ["#2dd4bf", "#ffd43b", "#ffffff"]);
        const particle = this.particles[this.particles.length - 1];
        if (particle) {
          particle.vy = -Math.abs(particle.vy) - 1.6;
        }
      }

      this.particles = this.particles.filter((particle) => {
        particle.life -= dt;
        if (particle.life <= 0) {
          return false;
        }

        const progress = 1 - particle.life / particle.maxLife;
        particle.x += particle.vx * (dt / 16);
        particle.y += particle.vy * (dt / 16);
        particle.vy += 0.035 * (dt / 16);
        particle.vx *= 0.992;
        particle.spin += particle.spinSpeed;

        const alpha = Math.sin((1 - progress) * Math.PI) * 0.95;
        this.ctx.globalAlpha = alpha;
        this.ctx.strokeStyle = particle.color;
        this.ctx.fillStyle = particle.color;
        this.ctx.lineWidth = Math.max(1, particle.size * 0.44);

        if (particle.type === "slash") {
          this.ctx.save();
          this.ctx.translate(particle.x, particle.y);
          this.ctx.rotate(particle.spin);
          this.ctx.beginPath();
          this.ctx.moveTo(-particle.size * 2.4, 0);
          this.ctx.lineTo(particle.size * 2.4, 0);
          this.ctx.stroke();
          this.ctx.restore();
        } else {
          this.ctx.beginPath();
          this.ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
          this.ctx.fill();
        }

        return true;
      });

      this.ctx.restore();
      requestAnimationFrame(this.tick);
    }
  }

  class SoundDirector {
    constructor() {
      this.context = null;
      this.master = null;
      this.enabled = false;
    }

    async enable() {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) {
        this.enabled = false;
        return false;
      }

      if (!this.context) {
        this.context = new AudioContext();
        this.master = this.context.createGain();
        this.master.gain.value = 0.16;
        this.master.connect(this.context.destination);
      }

      if (this.context.state === "suspended") {
        await this.context.resume();
      }

      this.enabled = true;
      return true;
    }

    setEnabled(enabled) {
      this.enabled = enabled;
      if (this.master) {
        this.master.gain.setTargetAtTime(enabled ? 0.16 : 0.0001, this.context.currentTime, 0.04);
      }
    }

    tone({ frequency, duration, delay = 0, type = "square", gain = 0.6, slideTo = null }) {
      if (!this.enabled || !this.context || !this.master) {
        return;
      }

      const now = this.context.currentTime + delay;
      const oscillator = this.context.createOscillator();
      const envelope = this.context.createGain();

      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, now);
      if (slideTo) {
        oscillator.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      }

      envelope.gain.setValueAtTime(0.0001, now);
      envelope.gain.exponentialRampToValueAtTime(gain, now + 0.018);
      envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      oscillator.connect(envelope);
      envelope.connect(this.master);
      oscillator.start(now);
      oscillator.stop(now + duration + 0.04);
    }

    playStart() {
      this.tone({ frequency: 196, duration: 0.12, type: "triangle", gain: 0.34 });
      this.tone({ frequency: 392, duration: 0.14, delay: 0.08, type: "square", gain: 0.28 });
      this.tone({ frequency: 784, duration: 0.16, delay: 0.17, type: "square", gain: 0.25 });
      this.tone({ frequency: 1174, duration: 0.32, delay: 0.28, type: "triangle", gain: 0.18 });
    }

    playTap() {
      this.tone({ frequency: 620, duration: 0.08, type: "square", gain: 0.22, slideTo: 920 });
    }

    playSuccess() {
      [523, 659, 784, 1046].forEach((frequency, index) => {
        this.tone({ frequency, duration: 0.14, delay: index * 0.085, type: "triangle", gain: 0.24 });
      });
    }

    playError() {
      this.tone({ frequency: 220, duration: 0.16, type: "sawtooth", gain: 0.18, slideTo: 146 });
    }
  }

  const energy = new EnergyCanvas(elements.energyCanvas);
  const sound = new SoundDirector();

  function createScreenFlash() {
    const flash = doc.createElement("div");
    flash.className = "screen-flash";
    flash.setAttribute("aria-hidden", "true");
    body.appendChild(flash);
    return flash;
  }

  const screenFlash = createScreenFlash();

  function triggerFlash() {
    screenFlash.classList.remove("is-active");
    window.requestAnimationFrame(() => {
      screenFlash.classList.add("is-active");
    });
  }

  function vibrate(pattern) {
    if ("vibrate" in navigator) {
      navigator.vibrate(pattern);
    }
  }

  async function startExperience({ withSound }) {
    if (state.started) {
      return;
    }

    state.started = true;
    state.soundEnabled = Boolean(withSound);
    body.classList.add("experience-started");
    elements.intro?.setAttribute("aria-hidden", "true");
    energy.start();
    triggerFlash();
    vibrate([30, 40, 55]);

    if (withSound) {
      try {
        await sound.enable();
        sound.playStart();
      } catch {
        state.soundEnabled = false;
      }
    }

    setSoundState(state.soundEnabled);
    playHeroVideo();

    window.requestAnimationFrame(() => {
      elements.primaryAction?.focus({ preventScroll: true });
    });

    if (elements.startExperience) {
      energy.burstFromElement(elements.startExperience, ["#ffd43b", "#ffffff", "#2dd4bf", "#e53636"]);
    }
  }

  function setSoundState(enabled) {
    state.soundEnabled = Boolean(enabled);
    sound.setEnabled(state.soundEnabled);

    if (elements.soundToggle) {
      elements.soundToggle.setAttribute("aria-pressed", String(state.soundEnabled));
      const soundLabel = qs(".sr-only", elements.soundToggle);
      if (soundLabel) {
        soundLabel.textContent = state.soundEnabled ? "Desativar som" : "Ativar som";
      }
    }

    if (elements.heroVideo) {
      elements.heroVideo.muted = !state.soundEnabled;
      elements.heroVideo.volume = state.soundEnabled ? 0.28 : 0;
    }
  }

  function playHeroVideo() {
    if (!elements.heroVideo) {
      return;
    }

    elements.heroVideo.play().catch(() => {
      elements.heroVideo.muted = true;
      elements.heroVideo.play().catch(() => undefined);
    });
  }

  function setupRevealObserver() {
    const revealTargets = qsa(".reveal");

    if (!("IntersectionObserver" in window) || prefersReducedMotion) {
      revealTargets.forEach((target) => target.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.16 },
    );

    revealTargets.forEach((target) => observer.observe(target));
  }

  function setupTiltCards() {
    if (prefersReducedMotion) {
      return;
    }

    qsa("[data-tilt]").forEach((stage) => {
      const card = qs(".trainer-card", stage);
      if (!card) {
        return;
      }

      stage.addEventListener(
        "pointermove",
        (event) => {
          const rect = stage.getBoundingClientRect();
          const x = (event.clientX - rect.left) / rect.width - 0.5;
          const y = (event.clientY - rect.top) / rect.height - 0.5;
          card.style.transform = `rotateX(${(-y * 9).toFixed(2)}deg) rotateY(${(x * 11).toFixed(2)}deg) translateY(-4px)`;
        },
        { passive: true },
      );

      stage.addEventListener("pointerleave", () => {
        card.style.transform = "";
      });
    });
  }

  function setupParallax() {
    if (prefersReducedMotion) {
      return;
    }

    const floats = qsa(".pokemon-float");
    if (!floats.length) {
      return;
    }

    const update = () => {
      state.scrollFrame = 0;
      const y = window.scrollY;
      floats.forEach((element, index) => {
        const depth = 0.04 + index * 0.018;
        element.style.translate = `0 ${Math.min(34, y * depth)}px`;
      });
    };

    window.addEventListener(
      "scroll",
      () => {
        if (!state.scrollFrame) {
          state.scrollFrame = window.requestAnimationFrame(update);
        }
      },
      { passive: true },
    );
  }

  function setupAttendanceControls() {
    qsa(".attendance-option").forEach((button) => {
      button.addEventListener("click", () => {
        const attendance = button.dataset.attendance === "no" ? "no" : "yes";
        state.selectedAttendance = attendance;
        elements.attendanceInput.value = attendance;

        qsa(".attendance-option").forEach((option) => {
          const isSelected = option === button;
          option.classList.toggle("is-selected", isSelected);
          option.setAttribute("aria-pressed", String(isSelected));
        });

        const isGoing = attendance === "yes";
        elements.partySize.disabled = !isGoing;
        elements.partySize.required = isGoing;
        elements.partySize.value = isGoing ? elements.partySize.value || "1" : "1";
        elements.partySizeField.classList.toggle("is-disabled", !isGoing);
        sound.playTap();
      });
    });
  }

  function clearFieldState(input) {
    const field = input.closest(".field");
    input.setCustomValidity("");
    input.removeAttribute("aria-invalid");
    field?.classList.remove("is-invalid");
  }

  function markFieldInvalid(input, message) {
    const field = input.closest(".field");
    input.setCustomValidity(message);
    input.setAttribute("aria-invalid", "true");
    field?.classList.add("is-invalid");
  }

  function sanitizePhone(value) {
    return value.replace(/\D+/g, "");
  }

  function validateRsvpForm(form) {
    const name = qs("#guestName", form);
    const phone = qs("#guestPhone", form);
    const partySize = qs("#partySize", form);
    const message = qs("#guestMessage", form);

    [name, phone, partySize, message].forEach(clearFieldState);

    if (name.value.trim().length < 2) {
      markFieldInvalid(name, "Digite o nome do convidado.");
    }

    const phoneDigits = sanitizePhone(phone.value);
    if (phoneDigits.length < 10 || phoneDigits.length > 13) {
      markFieldInvalid(phone, "Digite um WhatsApp válido com DDD.");
    }

    if (state.selectedAttendance === "yes") {
      const count = Number.parseInt(partySize.value, 10);
      if (!Number.isInteger(count) || count < 1 || count > 6) {
        markFieldInvalid(partySize, "Escolha a quantidade de pessoas.");
      }
    }

    if (message.value.length > 240) {
      markFieldInvalid(message, "O recado precisa ter até 240 caracteres.");
    }

    const isValid = form.checkValidity();
    if (!isValid) {
      form.reportValidity();
    }

    return isValid;
  }

  function getTransmissionId() {
    if (window.crypto?.randomUUID) {
      return window.crypto.randomUUID();
    }

    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  }

  function buildPayload(form) {
    const data = new FormData(form);
    const attendance = data.get("attendance") === "no" ? "no" : "yes";
    const phoneDigits = sanitizePhone(String(data.get("phone") || ""));
    const guestName = String(data.get("guest_name") || "").trim();
    const partySize = attendance === "yes" ? String(data.get("party_size") || "1") : "0";
    const message = String(data.get("message") || "").trim();

    return {
      transmission_id: getTransmissionId(),
      event_name: CONFIG.eventName,
      attendance,
      attendance_label: attendance === "yes" ? "Vai participar" : "Não poderá participar",
      guest_name: guestName,
      phone: phoneDigits,
      party_size: partySize,
      message,
      created_at: new Date().toISOString(),
      invite_version: CONFIG.version,
      page_url: window.location.href,
      user_agent: navigator.userAgent,
    };
  }

  async function postToAppsScript(payload) {
    const bodyParams = new URLSearchParams(payload);

    await fetch(CONFIG.appsScriptUrl, {
      method: "POST",
      mode: "no-cors",
      body: bodyParams,
      keepalive: true,
    });

    return { ok: true, verifiedByBrowser: false };
  }

  function persistSubmission(payload) {
    try {
      localStorage.setItem(
        CONFIG.storageKey,
        JSON.stringify({
          guest_name: payload.guest_name,
          attendance: payload.attendance,
          party_size: payload.party_size,
          created_at: payload.created_at,
        }),
      );
    } catch {
      // Local persistence is a convenience only; the Apps Script request remains the source of truth.
    }
  }

  function setStatus(message, type = "neutral") {
    if (!elements.formStatus) {
      return;
    }

    elements.formStatus.textContent = message;
    elements.formStatus.classList.toggle("is-success", type === "success");
    elements.formStatus.classList.toggle("is-error", type === "error");
  }

  function setSubmitting(isSubmitting) {
    elements.rsvpForm.classList.toggle("is-submitting", isSubmitting);
    elements.submitRsvp.disabled = isSubmitting;
    qsa("input, select, textarea, .attendance-option", elements.rsvpForm).forEach((control) => {
      if (control.id === "partySize" && state.selectedAttendance === "no") {
        control.disabled = true;
        return;
      }
      control.disabled = isSubmitting;
    });
  }

  function setupRsvpForm() {
    if (!elements.rsvpForm) {
      return;
    }

    setStatus("Sua resposta será enviada para a planilha oficial da festa.", "neutral");

    qsa("input, select, textarea", elements.rsvpForm).forEach((input) => {
      input.addEventListener("input", () => clearFieldState(input));
    });

    elements.rsvpForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      if (!validateRsvpForm(elements.rsvpForm)) {
        setStatus("Revise os campos destacados para enviar a confirmação.", "error");
        sound.playError();
        vibrate([30, 35, 30]);
        return;
      }

      const payload = buildPayload(elements.rsvpForm);
      setSubmitting(true);
      setStatus("Enviando sua resposta para o Apps Script...", "neutral");

      try {
        await postToAppsScript(payload);
        persistSubmission(payload);
        setStatus("Resposta enviada para a lista. Obrigado por confirmar!", "success");
        sound.playSuccess();
        vibrate([35, 40, 70]);
        energy.burstFromElement(elements.submitRsvp, ["#18a957", "#ffd43b", "#ffffff", "#2dd4bf"]);
      } catch (error) {
        setStatus("Não consegui enviar agora. Confira sua conexão e tente novamente.", "error");
        sound.playError();
        vibrate([40, 45, 40]);
      } finally {
        setSubmitting(false);
      }
    });
  }

  async function toggleGlobalSound() {
    if (!state.soundEnabled) {
      await sound.enable().catch(() => false);
      setSoundState(true);
      sound.playTap();
      playHeroVideo();
      return;
    }

    setSoundState(false);
  }

  function setupShare() {
    if (!elements.shareInvite) {
      return;
    }

    elements.shareInvite.addEventListener("click", async () => {
      sound.playTap();
      const shareData = {
        title: "Convite Pokémon do Bernardo",
        text: "Você recebeu uma missão especial para o aniversário do Bernardo.",
        url: window.location.href,
      };

      try {
        if (navigator.share && window.isSecureContext) {
          await navigator.share(shareData);
          return;
        }

        if (navigator.clipboard) {
          await navigator.clipboard.writeText(window.location.href);
          elements.shareInvite.textContent = "Link copiado";
          setTimeout(() => {
            elements.shareInvite.textContent = "Compartilhar convite";
          }, 1800);
        }
      } catch {
        elements.shareInvite.textContent = "Compartilhar convite";
      }
    });
  }

  function setupInitialState() {
    window.requestAnimationFrame(() => {
      elements.startExperience?.focus({ preventScroll: true });
    });

    if (elements.startExperience) {
      elements.startExperience.addEventListener("click", () => startExperience({ withSound: true }));
    }

    if (elements.startQuiet) {
      elements.startQuiet.addEventListener("click", () => startExperience({ withSound: false }));
    }

    if (elements.soundToggle) {
      elements.soundToggle.addEventListener("click", toggleGlobalSound);
    }

    doc.addEventListener(
      "pointerdown",
      (event) => {
        if (!state.started || prefersReducedMotion) {
          return;
        }
        const target = event.target;
        if (target instanceof Element && target.closest("button, a, input, select, textarea")) {
          return;
        }
        energy.spawn(event.clientX, event.clientY, 14, 0.82);
      },
      { passive: true },
    );

    setSoundState(false);
  }

  setupInitialState();
  setupRevealObserver();
  setupTiltCards();
  setupParallax();
  setupAttendanceControls();
  setupRsvpForm();
  setupShare();
})();
