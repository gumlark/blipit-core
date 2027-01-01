/** The host decides where to mount the notice and when its session needs attention. */
export function createStagingBanner(doc: Document) {
  const element = doc.createElement("aside");
  element.className = "staging-label";
  element.setAttribute("aria-label", "Environment");
  element.setAttribute("aria-live", "polite");
  element.tabIndex = -1;
  element.textContent = "Staging · Test saves stay on this site";

  const link = doc.createElement("a");
  link.textContent = "Sign in for updates (new tab)";
  link.target = "_blank";
  link.rel = "noopener noreferrer";

  function setSignIn(path: string | null): void {
    if (path === null) {
      if (doc.activeElement === link) element.focus({ preventScroll: true });
      link.remove();
      return;
    }
    const url = new URL(path, doc.URL);
    if (
      !path.startsWith("/") ||
      url.origin !== doc.location.origin ||
      url.username ||
      url.password
    ) {
      throw new TypeError("Staging sign-in needs a local path");
    }
    link.href = url.href;
    if (!link.parentNode) element.append(link);
  }

  return { element, setSignIn };
}
