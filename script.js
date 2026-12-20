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
    rsvpForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!rsvpForm.reportValidity()) return;

      const formData = new FormData(rsvpForm);
      const guestName = String(formData.get("guestName") || "").trim();
      const guestEmail = String(formData.get("guestEmail") || "").trim();
      const attendance = String(formData.get("attendance") || "");
      const guestCount = String(formData.get("guestCount") || "1");
      const guestMessage = String(formData.get("guestMessage") || "").trim();

      const subject = `Wedding RSVP - ${guestName}`;
      const body = [
        "RSVP for Jamil & Khadija",
        "",
        `Name: ${guestName}`,
        `Email: ${guestEmail}`,
        `Attendance: ${attendance}`,
        `Number of guests: ${guestCount}`,
        `Message: ${guestMessage || "No additional message"}`
      ].join("\\n");

      const mailto = `mailto:maccidokhadija02@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      const status = document.querySelector("#rsvp-status");
      status.textContent = "Opening your email app with your RSVP details. Please send the prepared email to confirm.";
      window.location.href = mailto;
    });
  }
