const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

function asset(value) {
  if (
    typeof value !== "string" ||
    !value ||
    !/^https?:$/.test(new URL(value, "https://blipit.net").protocol)
  )
    throw new TypeError("Use a web URL or relative path for artwork and destinations.");
  return escape(value);
}
const variables = [
  "accent",
  "deep",
  "ink",
  "cream",
  "focus",
  "font",
  "display",
  "radius",
  "position",
  "phonePosition",
  "logoWidth",
  "logoRatio",
  "logoFit",
];
/** Theme tokens work in a server-rendered page, a framework component or a live DOM. */
export function themeTokens(theme) {
  return Object.fromEntries(
    variables.flatMap((key) => {
      const value = theme[key];
      if (value == null) return [];
      if (
        typeof value !== "string" ||
        !/^[A-Za-z0-9 #%,.()_+\-/'"]+$/.test(value) ||
        /url\s*\(/i.test(value)
      )
        throw new TypeError("Invalid theme value for " + key);
      return [["--blipit-" + key.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase()), value]];
    }),
  );
}
function attributes(config) {
  const css = Object.entries(themeTokens(config.theme ?? {}))
    .map(([key, value]) => key + ":" + value)
    .join(";");
  return 'data-game="' + escape(config.id) + '" style="' + escape(css) + '"';
}

export function renderBrand(config) {
  const art = config.art;
  const crest = art.crest ? '<img class="blipit-crest" src="' + asset(art.crest) + '" alt="">' : "";
  return (
    '<span class="blipit-brand" ' +
    attributes(config) +
    ">" +
    crest +
    '<span class="blipit-stamp"><img src="' +
    asset(art.wordmark) +
    '" alt="' +
    escape(config.name) +
    '"></span></span>'
  );
}

export function renderSportCard(config) {
  const { art } = config;
  const small = art.phone
    ? '<source media="(max-width: 560px)" srcset="' + asset(art.phone) + '">'
    : "";
  return (
    '<article class="blipit-card" ' +
    attributes(config) +
    ">" +
    "<picture>" +
    small +
    '<img class="blipit-scene" src="' +
    asset(art.scene) +
    '" alt=""></picture>' +
    '<div class="blipit-copy"><h2>' +
    renderBrand(config) +
    "</h2>" +
    "<p>" +
    escape(config.tagline) +
    "</p>" +
    '<a class="blipit-action" href="' +
    asset(config.url) +
    '">' +
    escape(config.action || "Play " + config.sport) +
    '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></a></div></article>'
  );
}
