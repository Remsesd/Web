/* Mockup-only DOM additions for the "Engineering Blueprint" proposal.
   Trong production, các khối này sẽ nằm tĩnh trong index.html và template
   renderHome() của app.js (kèm khóa i18n), không chèn bằng JS. */
(function () {
  function el(html) {
    var t = document.createElement("template");
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }

  if (document.body.classList.contains("landing")) {
    var actions = document.querySelector(".lp-hero__actions");
    if (actions && !document.querySelector(".lp-spec")) {
      actions.insertAdjacentElement(
        "afterend",
        el(
          '<ul class="lp-spec" aria-label="Thông số kỹ thuật">' +
            "<li>Static site</li><li>CDN + SRI</li><li>VI / EN</li><li>Local data</li>" +
            "</ul>"
        )
      );
    }
    var specs = [
      ['.lp-group[data-group="dev"] .lp-group__copy', "01", "Development"],
      ['.lp-group[data-group="community"] .lp-group__copy', "02", "Community"]
    ];
    specs.forEach(function (row) {
      var host = document.querySelector(row[0]);
      if (host && !host.querySelector(".lp-eyebrow")) {
        host.insertAdjacentElement(
          "afterbegin",
          el('<p class="lp-eyebrow"><span class="lp-eyebrow__idx">' + row[1] + "</span>" + row[2] + "</p>")
        );
      }
    });
    var about = document.querySelector(".lp-about__copy");
    if (about && !about.querySelector(".lp-eyebrow")) {
      about.insertAdjacentElement(
        "afterbegin",
        el('<p class="lp-eyebrow"><span class="lp-eyebrow__idx">03</span>About</p>')
      );
    }
    var contact = document.querySelector(".lp-contact > div:first-child");
    if (contact && !contact.querySelector(".lp-eyebrow")) {
      contact.insertAdjacentElement(
        "afterbegin",
        el('<p class="lp-eyebrow"><span class="lp-eyebrow__idx">04</span>Contact</p>')
      );
    }
  }

  if (document.body.classList.contains("dashboard")) {
    var heroActions = document.querySelector(".hero__actions");
    if (heroActions && !document.querySelector(".hero__spec")) {
      heroActions.insertAdjacentElement(
        "afterend",
        el(
          '<ul class="lp-spec hero__spec" aria-label="System info">' +
            "<li>System overview</li><li>Local-first</li><li>CDN + SRI</li><li>VI / EN</li>" +
            "</ul>"
        )
      );
    }
  }
})();
