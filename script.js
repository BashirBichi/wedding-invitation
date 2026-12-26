document.addEventListener("DOMContentLoaded", () => {
  const heroImage = document.querySelector(".hero-image");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const waxOpening = document.querySelector("#wax-opening");
  const waxVideo = document.querySelector("#wax-opening-video");
  const waxTrigger = document.querySelector("#wax-seal-trigger");

  if (waxOpening && waxVideo && waxTrigger) {
    // Keep the invitation hidden until the guest deliberately breaks the seal.
    document.body.classList.add("invitation-locked");
    waxVideo.pause();
    waxVideo.currentTime = 0;

    waxTrigger.addEventListener("click", async () => {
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
