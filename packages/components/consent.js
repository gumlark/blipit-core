// All markup is fixed. Neither storage nor analytics belongs to this component.
export function consentMarkup({ mode = "counts", preview = false } = {}) {
  const recording = mode === "recording";
  return `<section class="blipit-consent ph-no-capture ph-mask" role="region" aria-labelledby="question-title" data-testid="recording-question">
<button type="button" aria-label="Close" data-answer="no"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M6 18L18 6"/></svg></button>
<div class="consent-words"><h2 id="question-title">${recording ? "Can we record your visit?" : "Can we count your visits?"}</h2>
<p>${preview ? "Preview only. Nothing is counted or recorded." : recording ? "Your taps and scrolling show us what works. A cookie remembers you across BlipIt sports games. Names and typing stay hidden. Change it in Settings. Under 16? Choose No thanks." : "With OK, we count visits and game actions with PostHog. No thanks or Close sends no counts. No recordings, names or typing. Change your answer in Settings."}</p>
<p id="recording-counts" hidden>${recording ? "We count visits, clicks and errors even if you choose No thanks." : "OK applies only to counts for this game in this browser. No thanks or Close sends no counts."} Don’t count me stops counting across BlipIt sports games.</p>
</div><div class="consent-answers"><div class="consent-links">
<a href="https://gumlark.com/privacy" target="_blank" rel="noopener noreferrer">Privacy policy</a>
<button type="button" aria-expanded="false" aria-controls="recording-counts">What we count</button>
<button type="button" data-answer="off">Don’t count me</button>
</div>
<button type="button" data-answer="no">No thanks</button>
<button type="button" data-answer="yes">OK</button>
</div>
</section>`;
}

export function bindConsent(root, answer) {
  const panel = root.querySelector(".blipit-consent");
  if (!panel) throw new Error("Mount consentMarkup before binding");
  root.classList.add("blipit-consent-host");
  const details = panel.querySelector("[aria-controls]");
  const counts = panel.querySelector("#recording-counts");
  function click(event) {
    const button = event.target.closest("button");
    if (!button || !panel.contains(button)) return;
    if (button === details) {
      counts.hidden = !counts.hidden;
      details.setAttribute("aria-expanded", String(!counts.hidden));
      if (!counts.hidden) counts.scrollIntoView?.({ block: "nearest" });
      return;
    }
    const value = button.dataset.answer;
    if (value === "yes" || value === "no" || value === "off") answer(value);
  }
  panel.addEventListener("click", click);
  return () => {
    panel.removeEventListener("click", click);
    root.classList.remove("blipit-consent-host");
  };
}
