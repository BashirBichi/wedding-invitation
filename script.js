document.addEventListener("DOMContentLoaded", () => {
  const heroImage = document.querySelector(".hero-image");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const waxOpening = document.querySelector("#wax-opening");
  const waxVideo = document.querySelector("#wax-opening-video");
  const waxTrigger = document.querySelector("#wax-seal-trigger");

  // Guided tour: advance through each major invitation section every 3 seconds.
  // Manual scrolling remains available and resets the countdown from the section reached.
  const tourSections = Array.from(document.querySelectorAll(
    "#home, #invitation, .details, #programme, .quote, #rsvp"
  ));
  let tourTimer = null;
  let programmaticScroll = false;
  let programmaticScrollTimer = null;
  let activeTourIndex = 0;

  const findCurrentTourIndex = () => {
    const viewportAnchor = window.scrollY + Math.min(window.innerHeight * 0.35, 260);
    let current = 0;
    tourSections.forEach((section, index) => {
      if (section.offsetTop <= viewportAnchor) current = index;
    });
    return current;
  };

  const stopTourTimer = () => {
    if (tourTimer !== null) {
      window.clearTimeout(tourTimer);
      tourTimer = null;
    }
  };

  const scheduleTourStep = () => {
    stopTourTimer();
    if (!document.body.classList.contains("invitation-unlocked")) return;
    if (activeTourIndex >= tourSections.length - 1) return;

    tourTimer = window.setTimeout(() => {
      activeTourIndex = Math.min(activeTourIndex + 1, tourSections.length - 1);
      programmaticScroll = true;
      tourSections[activeTourIndex].scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "start"
      });
      window.clearTimeout(programmaticScrollTimer);
      programmaticScrollTimer = window.setTimeout(() => {
        programmaticScroll = false;
      }, prefersReducedMotion ? 100 : 1100);

      // Stop at RSVP so guests have time to read and complete the form.
      if (activeTourIndex < tourSections.length - 1) scheduleTourStep();
    }, 3000);
  };

  window.addEventListener("scroll", () => {
    if (programmaticScroll || !document.body.classList.contains("invitation-unlocked")) return;
    activeTourIndex = findCurrentTourIndex();
    scheduleTourStep();
  }, { passive: true });

  window.addEventListener("wheel", () => {
    if (programmaticScroll) return;
    stopTourTimer();
  }, { passive: true });

  window.addEventListener("touchstart", () => {
    if (programmaticScroll) return;
    stopTourTimer();
  }, { passive: true });

  if (waxOpening && waxVideo && waxTrigger) {
    // Keep the invitation hidden until the guest deliberately breaks the seal.
    document.body.classList.add("invitation-locked");
    waxVideo.pause();
    waxVideo.currentTime = 0;

    const startInvitationOpening = async () => {
      if (waxTrigger.disabled) return;
      waxTrigger.disabled = true;
      waxOpening.classList.add("is-opening");
      waxVideo.currentTime = 0;
      waxVideo.muted = true;
      waxVideo.playsInline = true;
      waxVideo.addEventListener("ended", () => {
        waxOpening.classList.add("is-complete");
        document.body.classList.add("invitation-unlocked");
        window.setTimeout(() => {
          waxOpening.remove();
          document.querySelector("#home")?.scrollIntoView({
            behavior: prefersReducedMotion ? "auto" : "smooth"
          });
          activeTourIndex = 0;
          scheduleTourStep();
        }, prefersReducedMotion ? 0 : 1100);
      }, { once: true });
      waxVideo.addEventListener("error", () => {
        waxTrigger.disabled = false;
        waxOpening.classList.remove("is-opening");
        waxOpening.classList.add("video-error");
        const hint = waxOpening.querySelector(".wax-seal-hint");
        if (hint) hint.textContent = "Video could not load. Tap to try again.";
      }, { once: true });
      try {
        await waxVideo.play();
      } catch (error) {
        waxTrigger.disabled = false;
        waxOpening.classList.remove("is-opening");
        const hint = waxOpening.querySelector(".wax-seal-hint");
        if (hint) hint.textContent = "Tap the wax seal to play the invitation";
      }
    };

    waxTrigger.addEventListener("click", startInvitationOpening);

    // Backup hit-testing uses the actual rendered video frame, not viewport guesses.
    // The wax seal is centered horizontally and sits at about 45% of the source frame.
    waxOpening.addEventListener("click", (event) => {
      if (event.target === waxTrigger || waxTrigger.disabled) return;
      const frame = waxVideo.getBoundingClientRect();
      const sourceWidth = waxVideo.videoWidth || frame.width;
      const sourceHeight = waxVideo.videoHeight || frame.height;
      const scale = Math.min(frame.width / sourceWidth, frame.height / sourceHeight);
      const renderedWidth = sourceWidth * scale;
      const renderedHeight = sourceHeight * scale;
      const left = frame.left + (frame.width - renderedWidth) / 2;
      const top = frame.top + (frame.height - renderedHeight) / 2;
      const sealX = left + renderedWidth * 0.5;
      const sealY = top + renderedHeight * 0.455;
      const hitRadius = Math.max(64, Math.min(118, renderedWidth * 0.18));
      const distance = Math.hypot(event.clientX - sealX, event.clientY - sealY);
      if (distance <= hitRadius) startInvitationOpening();
    });
  }

  // Reveal every meaningful text element as it enters the viewport.
  const motionText = document.querySelectorAll(
    "h1, h2, h3, p, label, button, blockquote, cite, small, .detail-icon"
  );

  if (!prefersReducedMotion && "IntersectionObserver" in window) {
    document.body.classList.add("motion-ready");
    const textObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });

    motionText.forEach((element, index) => {
      element.dataset.textMotion = "true";
      element.style.setProperty("--text-delay", `${Math.min(index % 5, 4) * 75}ms`);
      textObserver.observe(element);
    });
  }

  if (heroImage && !prefersReducedMotion) {
    window.addEventListener("scroll", () => {
      const offset = Math.min(window.scrollY * 0.08, 28);
      heroImage.style.transform = `scale(1.02) translateY(${offset}px)`;
    }, { passive: true });
  }

  const revealItems = document.querySelectorAll(".detail-card, .gallery-grid figure");
  if ("IntersectionObserver" in window && !prefersReducedMotion) {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.animate(
          [{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "translateY(0)" }],
          { duration: 650, easing: "cubic-bezier(.2,.7,.2,1)", fill: "forwards" }
        );
        obs.unobserve(entry.target);
      });
    }, { threshold: .12 });
    revealItems.forEach(item => observer.observe(item));
  }
});

  const rsvpForm = document.querySelector("#rsvp-form");
  if (rsvpForm) {
    const submitButton = rsvpForm.querySelector('button[type="submit"]');
    const status = document.querySelector("#rsvp-status");

    rsvpForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!rsvpForm.reportValidity() || submitButton.disabled) return;

      const formData = new FormData(rsvpForm);
      const payload = {
        guestName: String(formData.get("guestName") || "").trim(),
        attendance: String(formData.get("attendance") || ""),
        shortMessage: String(formData.get("shortMessage") || "").trim(),
        website: String(formData.get("website") || "")
      };

      submitButton.disabled = true;
      submitButton.textContent = "Sending...";
      status.textContent = "Sending your RSVP securely...";

      try {
        const response = await fetch("/api/rsvp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          credentials: "same-origin"
        });
        const result = await response.json().catch(() => ({}));

        if (!response.ok || !result.success) {
          throw new Error(result.error || "We could not send your RSVP. Please try again.");
        }

        status.textContent = result.message || "Your RSVP has been sent successfully. Thank you!";
        status.dataset.state = "success";
        rsvpForm.reset();
      } catch (error) {
        status.textContent = error instanceof Error ? error.message : "Something went wrong. Please try again.";
        status.dataset.state = "error";
      } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Send RSVP";
      }
    });
  }
