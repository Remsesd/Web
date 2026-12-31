/* Đám Này auxiliary icon set — geometric, science/tech flavoured line icons.
   24×24 grid, 1.6 stroke, round joins. Inline SVG only (CSP-safe, no <style>).
   Usage: DN.icon("ai") → <svg class="icon" ...>…</svg>. */
window.DN = window.DN || {};

(function () {
  const ICONS = {
    /* Navigation & areas */
    home: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="M4 10h16M10 4v16"/><circle cx="10" cy="10" r="1.25" fill="currentColor" stroke="none"/><path d="M13 14.5h4M13 17h2.5"/>',
    games: '<rect x="2.8" y="7.2" width="18.4" height="10.6" rx="4.4"/><path d="M7.2 10.8v3.4M5.5 12.5h3.4"/><circle cx="15.2" cy="11.4" r="1" fill="currentColor" stroke="none"/><circle cx="17.6" cy="13.6" r="1" fill="currentColor" stroke="none"/>',
    ai: '<circle cx="12" cy="12" r="2.1"/><ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(32 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(-32 12 12)"/><circle cx="19.1" cy="7.1" r="1.15" fill="currentColor" stroke="none"/>',
    community: '<circle cx="12" cy="6.2" r="2.3"/><circle cx="5.2" cy="16.6" r="2.1"/><circle cx="18.8" cy="16.6" r="2.1"/><circle cx="12" cy="13.2" r="1.9"/><path d="M12 8.5v2.8M10.3 13.6l-3 1.8M13.7 13.6l3 1.8"/>',
    projects: '<path d="M12 3.4 20.6 8 12 12.6 3.4 8 12 3.4Z"/><path d="m3.4 12 8.6 4.6 8.6-4.6"/><path d="m3.4 16 8.6 4.6 8.6-4.6"/>',
    updates: '<circle cx="12" cy="12" r="8.5"/><path d="M7.4 12h2.1l1.5-3.5 2.1 7 1.4-3.5h2.1"/>',
    memes: '<rect x="3.5" y="5" width="17" height="14" rx="2.6"/><circle cx="9" cy="10" r="1.5"/><path d="m4.5 17 4.6-3.8 3.8 3 2.6-1.9 4 3.2"/><path d="M17.6 3.6v2.4M16.4 4.8h2.4"/>',
    audio: '<rect x="3.5" y="4" width="17" height="16" rx="3.2"/><path d="M8 14v-4M11.3 16V8M14.7 15v-6M18 13.5v-3"/>',
    video: '<rect x="3" y="5.5" width="13" height="13" rx="2.6"/><path d="m16 10 5-2.7v9.4l-5-2.7"/><path d="m8.6 9.6 3.4 2.4-3.4 2.4v-4.8Z" fill="currentColor" stroke="none"/>',
    terminal: '<rect x="3" y="4.5" width="18" height="15" rx="2.8"/><path d="m7.2 9 3 3-3 3M12.5 15H17"/>',
    code: '<path d="m8.5 8-4.2 4 4.2 4M15.5 8l4.2 4-4.2 4M13.6 5.5l-3.2 13"/>',
    core: '<path d="M12 2.8 19.8 7.4v9.2L12 21.2 4.2 16.6V7.4L12 2.8Z"/><circle cx="12" cy="12" r="2.3"/><path d="M12 4.6v3M12 16.4v3M5.7 8.4l2.6 1.5M15.7 14.1l2.6 1.5M18.3 8.4l-2.6 1.5M8.3 14.1l-2.6 1.5"/>',
    spark: '<path d="M12 3.5c.6 4.7 2.4 6.5 7.1 7.1-4.7.6-6.5 2.4-7.1 7.1-.6-4.7-2.4-6.5-7.1-7.1 4.7-.6 6.5-2.4 7.1-7.1Z"/><path d="M18.4 16.2v2.8M17 17.6h2.8"/>',
    cpu: '<rect x="6.5" y="6.5" width="11" height="11" rx="2.2"/><rect x="10" y="10" width="4" height="4" rx=".8"/><path d="M9.5 3.5v3M14.5 3.5v3M9.5 17.5v3M14.5 17.5v3M3.5 9.5h3M3.5 14.5h3M17.5 9.5h3M17.5 14.5h3"/>',
    shield: '<path d="M12 3 19 5.8v5.5c0 4.3-2.9 7.7-7 9.6-4.1-1.9-7-5.3-7-9.6V5.8L12 3Z"/><path d="m8.8 11.9 2.3 2.3 4.2-4.5"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.4 3.8 5.2 3.8 8.5s-1.3 6.1-3.8 8.5c-2.5-2.4-3.8-5.2-3.8-8.5S9.5 5.9 12 3.5Z"/>',
    bolt: '<path d="M13.2 3 5.6 13h5.2l-.9 8 7.5-10.2h-5.2L13.2 3Z"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1.6"/><rect x="13" y="4" width="7" height="7" rx="1.6"/><rect x="4" y="13" width="7" height="7" rx="1.6"/><circle cx="16.5" cy="16.5" r="2.4"/>',

    /* Chrome & controls */
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    panel: '<rect x="3" y="4.5" width="18" height="15" rx="2.8"/><path d="M9 4.5v15M11.8 9h6.2M11.8 12.5h4.4"/>',
    search: '<circle cx="11" cy="11" r="6.4"/><path d="m15.8 15.8 4.4 4.4"/><circle cx="11" cy="11" r="2" fill="currentColor" stroke="none"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    external: '<path d="M13 5h6v6M19 5l-8 8"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>',
    play: '<path d="M8 5.5v13l10.5-6.5L8 5.5Z" fill="currentColor" stroke="none"/>',
    send: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
    download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M4.5 19h15"/>',
    copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2.2"/><path d="M15.5 8.5V6.2A2.2 2.2 0 0 0 13.3 4H6.2A2.2 2.2 0 0 0 4 6.2v7.1a2.2 2.2 0 0 0 2.2 2.2h2.3"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5"/><circle cx="12" cy="8" r=".95" fill="currentColor" stroke="none"/>',
    dots: '<circle cx="5.5" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none"/><circle cx="18.5" cy="12" r="1.3" fill="currentColor" stroke="none"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.4"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><circle cx="12" cy="15.2" r="1.2" fill="currentColor" stroke="none"/>',
    file: '<path d="M7 3h7l4 4v14H7V3Z"/><path d="M14 3v4h4"/><path d="M9.5 12h5M9.5 15.5h3.5"/>',
    filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
    reset: '<path d="M4 4v5h5"/><path d="M4.5 9a8 8 0 1 1 1.8 8.4"/>',
    refresh: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3L19.5 9"/><path d="M19.5 4v5h-5"/>',
    attach: '<path d="M15.2 7.6 8.4 14.4a2.8 2.8 0 0 0 4 4l7.2-7.2a4.8 4.8 0 0 0-6.8-6.8L5.6 11.6a6.8 6.8 0 0 0 9.6 9.6l5.3-5.3"/>',
    sliders: '<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>',
    pin: '<path d="m9 4 6 0-.6 5.2 3.1 3.1v1.7h-4.4V20l-.1 1-.1-1v-6H8.5v-1.7l3.1-3.1L9 4Z"/>',
    edit: '<path d="M14.5 5.5 18.5 9.5 8 20H4v-4L14.5 5.5Z"/><path d="m12.5 7.5 4 4"/>',
    trash: '<path d="M4.5 7h15M9.5 7V4.8h5V7M6.8 7l.9 12.2h8.6L17.2 7"/><path d="M10 11v4.5M14 11v4.5"/>',
    stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="2.4" fill="currentColor" stroke="none"/>',
    share: '<path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 12v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>',
    bookmark: '<path d="M6.5 4.5h11v15l-5.5-3.6-5.5 3.6v-15Z"/>',
    heart: '<path d="M12 20s-7-4.4-7-9.6A4 4 0 0 1 12 7.8a4 4 0 0 1 7 2.6C19 15.6 12 20 12 20Z"/>',
    comment: '<path d="M20 15a2 2 0 0 1-2 2H8l-4 3V5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10Z"/><path d="M8 9h8M8 12h5"/>',
    thumbsUp: '<path d="M7 10.5 10.8 4c1.6.2 2.4 1.2 2.4 2.8V10h4.5a2 2 0 0 1 2 2.3l-1 5.4a2 2 0 0 1-2 1.6H7"/><rect x="3.5" y="10.5" width="3.5" height="9" rx="1"/>',
    thumbsDown: '<path d="M17 13.5 13.2 20c-1.6-.2-2.4-1.2-2.4-2.8V14H6.3a2 2 0 0 1-2-2.3l1-5.4a2 2 0 0 1 2-1.6H17"/><rect x="17" y="4.5" width="3.5" height="9" rx="1"/>',

    /* Settings, account & appearance */
    gear: '<circle cx="12" cy="12" r="3.1"/><path d="M19.4 13.5a7.7 7.7 0 0 0 0-3l1.7-1.3-1.9-3.3-2 .8a7.6 7.6 0 0 0-2.6-1.5L14.3 3h-4.6l-.3 2.2A7.6 7.6 0 0 0 6.8 6.7l-2-.8-1.9 3.3 1.7 1.3a7.7 7.7 0 0 0 0 3l-1.7 1.3 1.9 3.3 2-.8a7.6 7.6 0 0 0 2.6 1.5l.3 2.2h4.6l.3-2.2a7.6 7.6 0 0 0 2.6-1.5l2 .8 1.9-3.3-1.7-1.3Z"/>',
    user: '<circle cx="12" cy="8.2" r="3.6"/><path d="M4.8 20c.7-3.6 3.5-5.6 7.2-5.6s6.5 2 7.2 5.6"/>',
    logout: '<path d="M10 4.5H6.2A2.2 2.2 0 0 0 4 6.7v10.6a2.2 2.2 0 0 0 2.2 2.2H10"/><path d="M15 8l4 4-4 4M19 12H9"/>',
    eye: '<path d="M2.8 12S6.2 6.2 12 6.2 21.2 12 21.2 12 17.8 17.8 12 17.8 2.8 12 2.8 12Z"/><circle cx="12" cy="12" r="2.7"/>',
    eyeOff: '<path d="M4 4l16 16"/><path d="M9.6 5.6A9.6 9.6 0 0 1 12 5.3c5.8 0 9.2 5.8 9.2 5.8a16 16 0 0 1-2.6 3.4M6.4 7.4A16.5 16.5 0 0 0 2.8 11.1s3.4 5.8 9.2 5.8a9 9 0 0 0 3.2-.6"/><path d="M10.1 10.1a2.7 2.7 0 0 0 3.8 3.8"/>',
    database: '<ellipse cx="12" cy="6" rx="7.5" ry="3"/><path d="M4.5 6v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6"/><path d="M4.5 12v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-6"/>',
    key: '<circle cx="8.2" cy="15.8" r="3.8"/><path d="m11 13 8.2-8.2M16.4 7.6l2.2 2.2M14.2 9.8l2.2 2.2"/>',
    sun: '<circle cx="12" cy="12" r="3.8"/><path d="M12 2.8v2.4M12 18.8v2.4M4.4 4.4l1.7 1.7M17.9 17.9l1.7 1.7M2.8 12h2.4M18.8 12h2.4M4.4 19.6l1.7-1.7M17.9 6.1l1.7-1.7"/>',
    moon: '<path d="M19.4 14.6A7.8 7.8 0 1 1 9.4 4.6a6.3 6.3 0 0 0 10 10Z"/>',
    monitor: '<rect x="3.5" y="4.5" width="17" height="12" rx="2.2"/><path d="M9 20h6M12 16.5V20"/>',
    volume: '<path d="M4 9.8v4.4h3.4l4.2 3.4V6.4L7.4 9.8H4Z"/><path d="M15.4 9.2a4 4 0 0 1 0 5.6M17.8 6.8a7.4 7.4 0 0 1 0 10.4"/>'
  };

  function icon(name, cls) {
    return (
      '<svg class="' + (cls || "icon") + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" ' +
      'stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
      (ICONS[name] || "") +
      "</svg>"
    );
  }

  window.DN.icons = ICONS;
  window.DN.icon = icon;
})();
