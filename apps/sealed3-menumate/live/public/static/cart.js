// Shows the cart badge from the Flask session cookie (base64 JSON before the first dot).
(function () {
  function session() {
    var m = document.cookie.match(/(?:^|; )session=([^;]*)/);
    if (!m) return {};
    try {
      var raw = m[1].replace(/^\./, "").split(".")[0].replace(/-/g, "+").replace(/_/g, "/");
      return JSON.parse(atob(raw));
    } catch (e) {
      return {};
    }
  }
  var cart = session().cart || [];
  var badge = document.getElementById("cart-count");
  if (badge && cart.length) badge.textContent = cart.length + " in cart";
  document.querySelectorAll("[data-add]").forEach(function (b) {
    b.addEventListener("click", function () {
      fetch("/cart/add", { method: "POST", headers: { "X-CSRFToken": document.querySelector("meta[name=csrf]")?.content || "" }, body: new URLSearchParams({ item: b.dataset.add }) }).then(function () { location.reload(); });
    });
  });
})();
