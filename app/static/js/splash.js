/* iDrive startup modal: app.js dismisses it when the requested page has rendered. */
(function () {
  var el = document.getElementById("splash");
  if (!el) return;
  document.documentElement.classList.add("splashing");
  var fit = function () {
    try { var b = document.getElementById("sword").getBBox(); var L = 18, R = b.x + b.width + 4;
      document.getElementById("slock").setAttribute("viewBox", L + " 4 " + (R - L) + " 142"); } catch (e) {}
  };
  fit();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
})();
