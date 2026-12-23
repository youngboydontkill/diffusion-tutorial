(function () {
  "use strict";

  // 1. Theme toggle
  var root = document.documentElement;
  var themeToggle = document.getElementById("themeToggle");
  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("dt-theme", next); } catch (e) {}
    });
  }

  // 2. Mobile sidebar drawer
  var sidebar = document.getElementById("sidebar");
  var menuBtn = document.getElementById("menuBtn");
  var backdrop = document.getElementById("backdrop");
  function closeSidebar() {
    if (sidebar) sidebar.classList.remove("open");
    if (backdrop) backdrop.classList.remove("open");
  }
  if (menuBtn && sidebar && backdrop) {
    menuBtn.addEventListener("click", function () {
      sidebar.classList.toggle("open");
      backdrop.classList.toggle("open");
    });
    backdrop.addEventListener("click", closeSidebar);
  }

  // 3. Scroll progress bar
  var progressBar = document.getElementById("progressBar");
  function updateProgress() {
    if (!progressBar) return;
    var scrollTop = window.scrollY || root.scrollTop;
    var docHeight = document.documentElement.scrollHeight - window.innerHeight;
    var pct = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
    progressBar.style.width = pct.toFixed(2) + "%";
  }
  window.addEventListener("scroll", updateProgress, { passive: true });
  updateProgress();

  // 4. Expand / collapse all <details>
  var toggleAllBtn = document.getElementById("toggleAllDetails");
  if (toggleAllBtn) {
    var allExpanded = false;
    toggleAllBtn.addEventListener("click", function () {
      var list = document.querySelectorAll("details.study-details");
      allExpanded = !allExpanded;
      list.forEach(function (d) { d.open = allExpanded; });
      toggleAllBtn.querySelector("span").textContent = allExpanded ? "折叠习题" : "展开习题";
    });
  }

  // 5. Wrap tables for mobile horizontal scrolling
  document.querySelectorAll(".prose table").forEach(function (tbl) {
    if (tbl.parentElement && tbl.parentElement.classList.contains("table-wrap")) return;
    var wrap = document.createElement("div");
    wrap.className = "table-wrap";
    tbl.parentNode.insertBefore(wrap, tbl);
    wrap.appendChild(tbl);
  });

  // 6. Render KaTeX formulas
  function renderMath() {
    if (typeof window.katex === "undefined") return;
    document.querySelectorAll(".math-display[data-tex]").forEach(function (el) {
      var tex = el.getAttribute("data-tex");
      try {
        window.katex.render(tex, el, {
          displayMode: true,
          throwOnError: false,
          strict: false
        });
      } catch (e) {}
    });
    document.querySelectorAll(".math-inline[data-tex]").forEach(function (el) {
      var tex = el.getAttribute("data-tex");
      try {
        window.katex.render(tex, el, {
          displayMode: false,
          throwOnError: false,
          strict: false
        });
      } catch (e) {}
    });
  }

  // 7. Highlight code + copy buttons
  function enhanceCodeBlocks() {
    document.querySelectorAll(".prose pre").forEach(function (pre) {
      var code = pre.querySelector("code");
      if (code && typeof window.hljs !== "undefined") {
        try { window.hljs.highlightElement(code); } catch (e) {}
      }
      if (pre.parentElement && pre.parentElement.classList.contains("code-block-wrap")) return;
      var wrap = document.createElement("div");
      wrap.className = "code-block-wrap";
      pre.parentNode.insertBefore(wrap, pre);
      wrap.appendChild(pre);

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "copy-btn";
      btn.textContent = "复制";
      btn.addEventListener("click", function () {
        var text = (code || pre).innerText;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            btn.textContent = "已复制";
            setTimeout(function () { btn.textContent = "复制"; }, 1400);
          });
        }
      });
      wrap.appendChild(btn);
    });
  }

  // Run after defer scripts ready
  renderMath();
  enhanceCodeBlocks();

  // 8. Right TOC scroll spy
  var tocLinks = Array.from(document.querySelectorAll(".toc-list a"));
  if (tocLinks.length && "IntersectionObserver" in window) {
    var headingMap = new Map();
    tocLinks.forEach(function (a) {
      var id = decodeURIComponent(a.getAttribute("href").slice(1));
      var el = document.getElementById(id);
      if (el) headingMap.set(el, a);
    });
    var activeLink = null;
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          if (activeLink) activeLink.classList.remove("active");
          activeLink = headingMap.get(entry.target);
          if (activeLink) activeLink.classList.add("active");
        }
      });
    }, { rootMargin: "-72px 0px -70% 0px", threshold: 0 });
    headingMap.forEach(function (_, el) { observer.observe(el); });
  }

  // 9. Instant search modal
  var searchModal = document.getElementById("searchModal");
  var searchInput = document.getElementById("searchInput");
  var searchResults = document.getElementById("searchResults");
  var searchTrigger = document.getElementById("searchTrigger");
  var mobileSearchBtn = document.getElementById("mobileSearchBtn");
  var searchClose = document.getElementById("searchClose");
  var indexData = Array.isArray(window.SEARCH_INDEX) ? window.SEARCH_INDEX : [];

  function renderResults(q) {
    if (!searchResults) return;
    var query = (q || "").trim().toLowerCase();
    var matches = query
      ? indexData.filter(function (item) {
          return (
            item.title.toLowerCase().includes(query) ||
            item.desc.toLowerCase().includes(query) ||
            item.num.toLowerCase().includes(query)
          );
        })
      : indexData.filter(function (item) { return item.type === "page"; });

    matches = matches.slice(0, 24);
    if (!matches.length) {
      searchResults.innerHTML = '<div class="search-empty">未找到匹配的章节或标题</div>';
      return;
    }
    searchResults.innerHTML = matches
      .map(function (item) {
        var tag = item.type === "page" ? item.group + " · " + item.num : item.desc;
        return (
          '<a class="search-item" href="' + item.slug + '">' +
          "<strong>" + escapeHtml(item.title) + "</strong>" +
          "<small>" + escapeHtml(tag) + "</small>" +
          "</a>"
        );
      })
      .join("");
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function openSearch() {
    if (!searchModal) return;
    searchModal.hidden = false;
    closeSidebar();
    renderResults(searchInput ? searchInput.value : "");
    if (searchInput) {
      setTimeout(function () { searchInput.focus(); }, 20);
    }
  }

  function closeSearch() {
    if (searchModal) searchModal.hidden = true;
  }

  if (searchTrigger) searchTrigger.addEventListener("click", openSearch);
  if (mobileSearchBtn) mobileSearchBtn.addEventListener("click", openSearch);
  if (searchClose) searchClose.addEventListener("click", closeSearch);
  if (searchModal) {
    searchModal.addEventListener("click", function (e) {
      if (e.target === searchModal) closeSearch();
    });
  }
  if (searchInput) {
    searchInput.addEventListener("input", function () {
      renderResults(searchInput.value);
    });
  }
  document.addEventListener("keydown", function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      openSearch();
    } else if (e.key === "Escape") {
      closeSearch();
      closeSidebar();
    }
  });
})();
