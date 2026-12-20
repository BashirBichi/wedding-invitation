document.addEventListener("DOMContentLoaded", () => {
  const heroImage = document.querySelector(".hero-image");
  const openInvitation = document.querySelector("#open-invitation");
  const invitationReveal = document.querySelector("#invitation-reveal");

  if (openInvitation && invitationReveal) {
    openInvitation.addEventListener("click", () => {
      if (openInvitation.disabled) return;
      openInvitation.disabled = true;
      invitationReveal.setAttribute("aria-hidden", "false");
      invitationReveal.classList.add("is-active");

      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const revealDuration = reducedMotion ? 450 : 3900;
      window.setTimeout(() => {
        invitationReveal.classList.remove("is-active");
        invitationReveal.setAttribute("aria-hidden", "true");
        document.querySelector("#invitation")?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth" });
        window.setTimeout(() => { openInvitation.disabled = false; }, 500);
      }, revealDuration);
    });
  }
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
        guestEmail: String(formData.get("guestEmail") || "").trim(),
        attendance: String(formData.get("attendance") || ""),
        guestCount: Number(formData.get("guestCount") || 1),
        guestMessage: String(formData.get("guestMessage") || "").trim(),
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
