// The invite page's "Copy code" button (src/pages/i/[code].astro). Added only
// where the clipboard works; built here rather than hidden in the page,
// because .button sets display and would override a `hidden` attribute. It
// copies the code already on the page and sends nothing anywhere.
(function () {
  "use strict";
  var row = document.getElementById("invite-actions");
  var shown = document.getElementById("invite-code");
  if (!row || !shown || !navigator.clipboard || !navigator.clipboard.writeText) return;
  var code = shown.textContent || "";
  if (!/^[0-9A-Z]{5}-[0-9A-Z]{5}$/.test(code)) return;
  var button = document.createElement("button");
  button.type = "button";
  button.className = "button";
  button.textContent = "Copy code";
  button.addEventListener("click", function () {
    navigator.clipboard.writeText(code).then(function () { button.textContent = "Copied"; }, function () {});
  });
  row.appendChild(button);
})();
