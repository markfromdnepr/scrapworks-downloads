const choices = document.querySelectorAll(".languages a");
const requestedLanguage = new URLSearchParams(location.search).get("lang");
const language = requestedLanguage === "ru" ? "ru" : "uk";

document.documentElement.lang = language;
if (language === "ru") {
  const cover = document.querySelector(".cover-art img");
  cover.alt = cover.dataset.altRu;
}
document.querySelector(".languages").setAttribute("aria-label", language === "ru" ? "Язык" : "Мова");
for (const link of choices) {
  if (link.lang === language) link.setAttribute("aria-current", "true");
  else link.removeAttribute("aria-current");
}
for (const element of document.querySelectorAll("[data-uk]")) {
  element.textContent = element.dataset[language];
}

async function showRelease() {
  try {
    const response = await fetch("./latest.json", { cache: "no-store" });
    if (!response.ok) return;
    const release = await response.json();
    if (!/^\d+\.\d+\.\d+$/.test(release.version)) return;
    document.querySelector("#version").textContent = release.version;
    document.querySelector(".build").hidden = false;
    if (Number.isFinite(release.size_bytes)) {
      const size = new Intl.NumberFormat(language === "ru" ? "ru-RU" : "uk-UA", {
        maximumFractionDigits: 1
      }).format(release.size_bytes / 1048576);
      document.querySelector("#size").textContent = `· ${size} МБ`;
    }
  } catch {
    // The download link remains usable if reading the version fails.
  }
}

void showRelease();
