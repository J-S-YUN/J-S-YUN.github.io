/* =========================================================
   오늘의 픽 — page behaviour
   데이터는 data/products.json 하나만 고치면 됩니다.
   items 배열이 비어 있으면 기본 안내 카드가 그대로 남습니다.
   ========================================================= */
(function () {
  "use strict";

  var DATA_URL = "data/products.json";

  /* ---------- helpers ---------- */
  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function koreanDate(date) {
    var days = ["일", "월", "화", "수", "목", "금", "토"];
    return date.getFullYear() + "년 " + (date.getMonth() + 1) + "월 " + date.getDate() +
      "일 " + days[date.getDay()] + "요일";
  }

  /* 안전한 링크만 허용 (http/https) */
  function safeUrl(url) {
    if (!url) return "";
    try {
      var u = new URL(String(url), window.location.href);
      if (u.protocol === "http:" || u.protocol === "https:") return u.href;
    } catch (e) { /* ignore */ }
    return "";
  }

  /* ---------- date + year ---------- */
  var today = new Date();
  var todayEl = document.getElementById("today-date");
  if (todayEl) todayEl.textContent = koreanDate(today);

  var yearEl = document.getElementById("footer-year");
  if (yearEl) yearEl.textContent = String(today.getFullYear());

  /* ---------- theme toggle ---------- */
  var STORAGE_KEY = "todaypick-theme";
  var root = document.documentElement;
  var toggle = document.getElementById("theme-toggle");

  try {
    var savedTheme = localStorage.getItem(STORAGE_KEY);
    if (savedTheme === "dark" || savedTheme === "light") {
      root.setAttribute("data-theme", savedTheme);
    }
  } catch (e) { /* storage blocked */ }

  function isDarkNow() {
    var explicit = root.getAttribute("data-theme");
    if (explicit === "dark") return true;
    if (explicit === "light") return false;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  }

  function syncToggle() {
    if (!toggle) return;
    var dark = isDarkNow();
    toggle.setAttribute("aria-pressed", dark ? "true" : "false");
    toggle.setAttribute("aria-label", dark ? "라이트 모드로 전환" : "다크 모드로 전환");
  }

  if (toggle) {
    syncToggle();
    toggle.addEventListener("click", function () {
      var next = isDarkNow() ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem(STORAGE_KEY, next); } catch (e) { /* ignore */ }
      syncToggle();
    });
  }

  /* ---------- product cards ---------- */
  var grid = document.getElementById("pick-grid");
  var metaEl = document.getElementById("pick-meta");

  function cardHtml(item, index) {
    var rank = pad(index + 1);
    var name = esc(item.name || "상품명");
    var category = esc(item.category || "추천");
    var summary = esc(item.summary || item.desc || "");
    var priceNote = esc(item.price_note || "");
    var url = safeUrl(item.url);
    var image = safeUrl(item.image);

    var thumb = image
      ? '<div class="pick-thumb"><img src="' + esc(image) + '" alt="' + name + ' 이미지" loading="lazy" decoding="async" onerror="this.parentNode.classList.add(\'is-empty\');this.remove();"></div>'
      : '<div class="pick-thumb is-empty" aria-hidden="true"></div>';

    var body = [
      '<div class="pick-body">',
      '  <p class="pick-cat">' + category + "</p>",
      '  <h3 class="pick-name">' + name + "</h3>",
      summary ? '  <p class="pick-desc">' + summary + "</p>" : "",
      priceNote ? '  <p class="pick-price">' + priceNote + "</p>" : "",
      url
        ? '  <p class="pick-link"><a href="' + esc(url) + '" target="_blank" rel="nofollow sponsored noopener noreferrer">판매처에서 보기 <span aria-hidden="true">↗</span></a></p>'
        : "",
      "</div>"
    ].join("\n");

    return '<article class="pick-card' + (index === 0 ? " is-featured" : "") + '">' +
      '<div class="pick-num">' + rank + "</div>" +
      thumb +
      body +
      "</article>";
  }

  function render(data) {
    var items = Array.isArray(data && data.items) ? data.items.slice(0, 5) : [];
    if (!grid || items.length === 0) {
      if (metaEl && data && data.note) metaEl.textContent = data.note;
      return;
    }

    grid.innerHTML = items.map(cardHtml).join("\n");
    grid.classList.add("is-filled");

    if (metaEl) {
      if (data.updated) {
        var d = new Date(data.updated);
        var label = isNaN(d.getTime())
          ? esc(data.updated)
          : koreanDate(d) + " 업데이트";
        metaEl.textContent = label + " · " + (data.note || "매일 오전 새로운 5개 추천 상품이 업데이트됩니다.");
      } else if (data.note) {
        metaEl.textContent = data.note;
      }
    }

  }

  if (grid) {
    fetch(DATA_URL + "?v=" + Date.now(), { cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(render)
      .catch(function () {
        /* 데이터가 없거나 열 수 없으면 기본 안내 카드를 유지합니다. */
      });
  }
})();
