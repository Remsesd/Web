/* Brand identity configuration.
   Name, tagline, marks, stage wording and external links live here so they can
   be replaced independently of layout (main.css), strings (i18n.js) and content (data.js). */
window.DAMNAY_BRAND = {
  name: "Đám Này",
  tagline: {
    vi: "Hệ sinh thái công nghệ độc lập",
    en: "An independent technology ecosystem"
  },
  description: {
    vi: "Game, AI, cộng đồng, dự án và cập nhật trong một hệ sinh thái đang được xây dựng.",
    en: "Games, AI, community, projects and updates in one ecosystem being built."
  },
  stage: {
    vi: "Đang chuẩn bị & phát triển",
    en: "In preparation & development"
  },
  founder: "NinhChimTo",
  mark: "logo/mark.svg",
  favicon: "logo/mark.svg",
  icons: {
    "192": "logo/icon-192.png",
    "512": "logo/icon-512.png"
  },
  links: {
    discord: "https://discord.gg/Zbd288JtP7",
    github: "https://github.com/Remsesd/Web"
  }
};

/* Lightweight hardware capability flag for low-end CPUs (Celeron/Pentium,
   old phones, Data Saver). Keeps animation-heavy extras optional without
   changing functionality. All scripts read window.DN.lowPower. */
(function () {
  var nav = window.navigator || {};
  var cores = Number(nav.hardwareConcurrency) || 8;
  var memory = Number(nav.deviceMemory) || 4;
  var conn = nav.connection || null;
  var saveData = Boolean(conn && (conn.saveData || /(^|-)[2]g$/.test(conn.effectiveType || "")));
  var lowPower = cores <= 4 || memory <= 2 || saveData;
  var DN = (window.DN = window.DN || {});
  DN.lowPower = lowPower;
  if (lowPower && document.documentElement) {
    document.documentElement.setAttribute("data-low-power", "1");
  }
})();
