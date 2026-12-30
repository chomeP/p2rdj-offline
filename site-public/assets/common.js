(function() {
  var THEME_STORAGE_KEY = 'p2rdj-theme';
  var HEADINGS_SRC = 'assets/headings.js';
  var TOOLTIPS_SRC = 'assets/tooltips.js';
  var MAX_HEADING_RESULTS = 12;
  var HEADING_DEBOUNCE_MS = 100;
  var MAX_HIGHLIGHT_MARKS = 1000;
  var TOOLTIP_MARGIN = 8;
  var HIGHLIGHT_SKIP_TAGS = {
    A: 1,
    SCRIPT: 1,
    STYLE: 1,
    TEXTAREA: 1,
    INPUT: 1,
    BUTTON: 1,
    MARK: 1,
    NAV: 1
  };

  var LINK_ANCHOR_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ' +
    'aria-hidden="true">' +
    '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>' +
    '<path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>' +
    '</svg>';

  var HTML_ESCAPE_MAP = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    '\'': '&#39;'
  };

  // Shared helpers exposed for page scripts (search.js, glossary.js, toc.js).
  // Kept on common.js so no HTML changes are needed across generated pages.
  var scriptLoadStates = {};

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function(ch) {
      return HTML_ESCAPE_MAP[ch];
    });
  }

  function escapeRegExp(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function hasCaseFolding(value) {
    return value.toLowerCase() !== value.toUpperCase();
  }

  // Case-insensitive matcher without allocating lowercased copies of
  // large target strings: non-cased terms (e.g. Japanese) use indexOf
  // directly; cased terms use a case-insensitive RegExp.
  function createTextMatcher(term) {
    var needle = String(term);
    if (!hasCaseFolding(needle)) {
      return {
        test: function(text) {
          return text.indexOf(needle) >= 0;
        },
        find: function(text) {
          return text.indexOf(needle);
        }
      };
    }
    var regex = new RegExp(escapeRegExp(needle), 'i');
    return {
      test: function(text) {
        return regex.test(text);
      },
      find: function(text) {
        return text.search(regex);
      }
    };
  }

  function findNextMatch(lowerText, lowerPatterns, startPos) {
    var hitIndex = -1;
    var hitLen = 0;
    for (var i = 0; i < lowerPatterns.length; i++) {
      var pattern = lowerPatterns[i];
      var found = lowerText.indexOf(pattern, startPos);
      if (found >= 0 && (hitIndex < 0 || found < hitIndex ||
          (found === hitIndex && pattern.length > hitLen))) {
        hitIndex = found;
        hitLen = pattern.length;
      }
    }
    return hitIndex < 0 ? null : { index: hitIndex, length: hitLen };
  }

  function loadScriptOnce(src, onLoad, onError) {
    var entry = scriptLoadStates[src];
    if (!entry) {
      entry = { state: 0, loadWaiters: [], errorWaiters: [] };
      scriptLoadStates[src] = entry;
    }

    if (entry.state === 2) {
      if (onLoad) {
        onLoad();
      }
      return;
    }
    if (onLoad) {
      entry.loadWaiters.push(onLoad);
    }
    if (onError) {
      entry.errorWaiters.push(onError);
    }
    if (entry.state === 1) {
      return;
    }

    entry.state = 1;
    var script = document.createElement('script');
    script.src = src;
    script.onload = function() {
      entry.state = 2;
      var waiters = entry.loadWaiters;
      entry.loadWaiters = [];
      entry.errorWaiters = [];
      waiters.forEach(function(fn) {
        fn();
      });
    };
    script.onerror = function() {
      entry.state = 0;
      var waiters = entry.errorWaiters;
      entry.loadWaiters = [];
      entry.errorWaiters = [];
      waiters.forEach(function(fn) {
        fn();
      });
    };
    document.head.appendChild(script);
  }

  window.P2RDJ_UTILS = {
    escapeHtml: escapeHtml,
    createTextMatcher: createTextMatcher,
    findNextMatch: findNextMatch,
    loadScriptOnce: loadScriptOnce
  };

  // Apply stored theme before DOMContentLoaded to avoid theme flash.
  try {
    var savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    if (savedTheme) {
      document.documentElement.dataset.theme = savedTheme;
    }
  } catch (e) {}

  // Hide default subject-index rows while a non-default URL hash filter/tab
  // waits for subject.js at the end of the large HTML document.
  (function() {
    var rawHash = (location.hash || '').replace(/^#/, '');
    if (!rawHash || rawHash === 'cat=feat') {
      return;
    }
    // Match both .html paths (local/offline) and extensionless Clean URLs (Cloudflare Pages).
    var path = location.pathname || '';
    if (path.indexOf('subject-index') < 0 && path.indexOf('spell-list') < 0) {
      return;
    }
    if (/(?:^|&)(?:cat|cls|feat|farch|spell|equip|esub|ekind|gsub|bg|ctype|ctrait|clvr|clvnone|flvr|ftrait|srank|strait|elvr|epr|frar|srar|erar|etrait|wcat|wgrp|wtype|whands|wdmg|acat|sdeity|src_|sort_|fsort|ssort|esort|csort|q=|en=)/.test(rawHash)) {
      var catMatch = /(?:^|&)cat=([^&]+)/.exec(rawHash);
      var pendingCat = path.indexOf('spell-list') >= 0
        ? 'spell'
        : (catMatch ? decodeURIComponent(catMatch[1]) : 'feat');
      document.documentElement.dataset.pendingCat = pendingCat;
      document.documentElement.classList.add('subj-pending');
      window.addEventListener('load', function() {
        document.documentElement.classList.remove('subj-pending');
        delete document.documentElement.dataset.pendingCat;
      });
    }
  })();

  // Delegate theme and sidebar toggles on document immediately so header
  // controls work even before DOMContentLoaded finishes on huge pages.
  function setupEarlyHeaderControls() {
    document.addEventListener('click', function(event) {
      var target = event.target;
      if (!target || !target.closest) {
        return;
      }
      if (target.closest('#theme')) {
        var root = document.documentElement;
        var nextTheme = root.dataset.theme === 'dark' ? 'light' : 'dark';
        root.dataset.theme = nextTheme;
        try {
          localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
        } catch (e) {}
        return;
      }
      if (target.closest('#toc-toggle') && document.body) {
        document.body.classList.toggle('toc-open');
      }
    });
  }

  setupEarlyHeaderControls();

  // Right-edge TOC tab: open/close the in-page outline panel.  Closing
  // is explicit: the tab again, the panel's close button, or a link.
  function setupOutlinePanel() {
    var tabButton = document.getElementById('toc-tab');
    var panel = document.getElementById('outline-panel');
    if (!tabButton || !panel) {
      return;
    }

    function markCurrentItem() {
      panel.querySelectorAll('ul li').forEach(function(item) {
        var link = item.querySelector('a');
        var isNow = !!(link && location.hash && link.getAttribute('href') === location.hash);
        item.classList.toggle('now', isNow);
      });
    }

    function setPanelOpen(isOpen) {
      panel.classList.toggle('open', isOpen);
      tabButton.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      if (isOpen) {
        markCurrentItem();
      }
    }

    tabButton.addEventListener('click', function() {
      setPanelOpen(!panel.classList.contains('open'));
    });
    panel.addEventListener('click', function(event) {
      if (event.target.tagName === 'A') {
        setPanelOpen(false);
      }
    });
    var closeButton = document.getElementById('outline-close');
    if (closeButton) {
      closeButton.addEventListener('click', function() {
        setPanelOpen(false);
      });
    }
    window.addEventListener('hashchange', markCurrentItem);
  }

  // Sidebar heading search: the heading index is loaded lazily on first
  // focus, then candidates drop down (bold heading word over its grey
  // breadcrumb path), as in the PRD Web edition's sidebar.
  function setupSidebarHeadingSearch() {
    var input = document.getElementById('side-q');
    if (!input) {
      return;
    }

    var listEl = document.getElementById('side-q-list');
    var formEl = document.getElementById('side-search-form');
    var base = window.P2RDJ_BASE || '';
    var headings = null;
    var isLoading = false;
    var candidates = [];
    var selectedIndex = -1;
    var updateTimer = null;

    function renderCandidates() {
      listEl.innerHTML = '';
      candidates.forEach(function(item, index) {
        var link = document.createElement('a');
        link.href = base + item[1];
        if (index === selectedIndex) {
          link.className = 'sel';
        }
        var labelEl = document.createElement('span');
        labelEl.className = 'q-label';
        labelEl.textContent = item[0];
        var pathEl = document.createElement('span');
        pathEl.className = 'q-path';
        pathEl.textContent = item[2].split('/').join(' ▶ ');
        link.appendChild(labelEl);
        link.appendChild(pathEl);
        listEl.appendChild(link);
      });
      listEl.classList.toggle('open', candidates.length > 0);
    }

    function updateCandidates() {
      var query = input.value.trim();
      candidates = [];
      if (!query || !headings) {
        listEl.classList.remove('open');
        listEl.innerHTML = '';
        selectedIndex = -1;
        return;
      }
      var matcher = createTextMatcher(query);
      for (var i = 0; i < headings.length && candidates.length < MAX_HEADING_RESULTS; i++) {
        if (matcher.test(headings[i][0])) {
          candidates.push(headings[i]);
        }
      }
      selectedIndex = candidates.length ? 0 : -1;
      renderCandidates();
    }

    function scheduleUpdateCandidates() {
      if (updateTimer) {
        clearTimeout(updateTimer);
      }
      updateTimer = setTimeout(updateCandidates, HEADING_DEBOUNCE_MS);
    }

    function ensureHeadings() {
      if (headings || isLoading) {
        return;
      }
      isLoading = true;
      loadScriptOnce(
        base + HEADINGS_SRC,
        function() {
          headings = window.P2RDJ_HEADINGS || [];
          updateCandidates();
        },
        function() {
          headings = [];
        }
      );
    }

    input.addEventListener('focus', ensureHeadings);
    input.addEventListener('input', function() {
      ensureHeadings();
      scheduleUpdateCandidates();
    });
    input.addEventListener('keydown', function(event) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        if (!candidates.length) {
          return;
        }
        var delta = event.key === 'ArrowDown' ? 1 : -1;
        selectedIndex = (selectedIndex + delta + candidates.length) % candidates.length;
        renderCandidates();
      } else if (event.key === 'Escape') {
        listEl.classList.remove('open');
      }
    });
    listEl.addEventListener('mousedown', function(event) {
      event.preventDefault();
    });
    document.addEventListener('click', function(event) {
      if (!formEl.contains(event.target)) {
        listEl.classList.remove('open');
      }
    });
    if (formEl) {
      formEl.addEventListener('submit', function(event) {
        event.preventDefault();
        if (selectedIndex >= 0 && candidates[selectedIndex]) {
          location.href = base + candidates[selectedIndex][1];
        }
      });
    }
  }

  // Search-term hand-off: result links carry ?q=<terms>. On arrival,
  // matches in <main> are wrapped in <mark> and, only when the URL has
  // no fragment, the first match is scrolled into view. The query is
  // untrusted and only matched/inserted via text nodes. The search page
  // (#q) and pages without <main> are skipped.
  function highlightSearchTerms() {
    var queryParam = null;
    try {
      queryParam = new URLSearchParams(location.search).get('q');
    } catch (e) {}
    if (!queryParam || document.getElementById('q')) {
      return;
    }

    var mainEl = document.querySelector('main');
    var words = queryParam.split(/\s+/).filter(Boolean)
      .filter(function(word, index, arr) {
        return arr.indexOf(word) === index;
      })
      .sort(function(a, b) {
        return b.length - a.length;
      });
    if (!mainEl || !words.length) {
      return;
    }

    var lowerWords = words.map(function(word) {
      return word.toLowerCase();
    });
    var walker = document.createTreeWalker(
      mainEl,
      NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
      {
        acceptNode: function(node) {
          if (node.nodeType === 1) {
            return HIGHLIGHT_SKIP_TAGS[node.tagName]
              ? NodeFilter.FILTER_REJECT
              : NodeFilter.FILTER_SKIP;
          }
          if (!node.nodeValue || !node.nodeValue.trim()) {
            return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );

    var textNodes = [];
    while (walker.nextNode()) {
      textNodes.push(walker.currentNode);
    }

    var markCount = 0;
    var firstMark = null;
    textNodes.forEach(function(node) {
      if (markCount >= MAX_HIGHLIGHT_MARKS) {
        return;
      }
      var text = node.nodeValue;
      var lowerText = text.toLowerCase();
      var fragment = null;
      var pos = 0;

      while (pos < text.length) {
        var match = findNextMatch(lowerText, lowerWords, pos);
        if (!match) {
          break;
        }
        if (!fragment) {
          fragment = document.createDocumentFragment();
        }
        if (match.index > pos) {
          fragment.appendChild(document.createTextNode(text.slice(pos, match.index)));
        }
        var markEl = document.createElement('mark');
        markEl.textContent = text.slice(match.index, match.index + match.length);
        fragment.appendChild(markEl);
        if (!firstMark) {
          firstMark = markEl;
        }
        markCount++;
        pos = match.index + match.length;
        if (markCount >= MAX_HIGHLIGHT_MARKS) {
          break;
        }
      }

      if (fragment) {
        if (pos < text.length) {
          fragment.appendChild(document.createTextNode(text.slice(pos)));
        }
        node.parentNode.replaceChild(fragment, node);
      }
    });

    if (firstMark && !location.hash) {
      firstMark.scrollIntoView({ block: 'center' });
    }
  }

  // Anchor marks on content headings. At h4/h5, only entry headings
  // (.entry-h) receive anchors; in-prose subheads are excluded.
  function injectHeadingAnchors() {
    var selector = '.content h2[id],.content h3[id],.content h4[id].entry-h,.content h5[id].entry-h';
    document.querySelectorAll(selector).forEach(function(heading) {
      if (heading.querySelector('.h-anchor')) {
        return;
      }
      var anchor = document.createElement('a');
      anchor.className = 'h-anchor';
      anchor.href = '#' + heading.id;
      anchor.setAttribute('aria-label', 'この見出しへのリンク');
      anchor.innerHTML = LINK_ANCHOR_SVG;
      heading.insertBefore(anchor, heading.firstChild);
    });
  }

  // Arriving at index.html#toc-... : open the target tree section and its
  // ancestors so the jumped-to section is actually visible.  The
  // __p2rdjTocJump flag tells the full-contents behaviour below that
  // the toggle events fired by these programmatic opens are not a
  // reader opening a book, so the deep link still lands on its target.
  function handleTocDeepLink() {
    if (location.hash.indexOf('#toc-') !== 0) {
      return;
    }
    var target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!target) {
      return;
    }
    window.__p2rdjTocJump = true;
    var node = target;
    while (node) {
      if (node.tagName === 'DETAILS') {
        node.open = true;
      }
      node = node.parentElement;
    }
    target.scrollIntoView();
    setTimeout(function() {
      window.__p2rdjTocJump = false;
    }, 0);
  }

  // Index page, full table of contents: the same behaviour as the
  // sidebar tree (and the PRD edition's contents) — opening a book
  // closes the other books, the opened book moves to the head of the
  // contents, and the view scrolls back to the contents heading.
  function setupFullTocAccordion() {
    var fullToc = document.querySelector('.full-toc');
    if (!fullToc) {
      return;
    }
    fullToc.querySelectorAll('details.book-node').forEach(function(bookNode) {
      bookNode.addEventListener('toggle', function() {
        if (!bookNode.open || window.__p2rdjTocJump) {
          return;
        }
        fullToc.querySelectorAll('details.book-node').forEach(function(other) {
          if (other !== bookNode) {
            other.open = false;
          }
        });
        var first = fullToc.querySelector('details.book-node');
        if (first && first !== bookNode) {
          fullToc.insertBefore(bookNode, first);
        }
        var heading = fullToc.previousElementSibling;
        if (heading) {
          heading.scrollIntoView({ block: 'start' });
        }
      });
    });
  }

  // Hover preview tooltips: trait-chip links and condition links carry
  // data-tip="page_id#anchor"; the summaries live in the single shared
  // assets/tooltips.js, loaded lazily on first use.  The popover is
  // pointer-events:none and only activates on devices with a real
  // hover, so taps and navigation are never disturbed.
  function setupTooltips() {
    var popoverEl = null;
    var tooltipData = null;
    var isLoading = false;
    var activeTarget = null;
    var armedTarget = null;
    var hideTimer = null;
    /* Issue #11: an index-link footer in the popover, gated by
       the localStorage flag p2rdj-tip-links (default on).  With
       the flag off, no footer is built and the popover keeps the
       pointer-events:none, close-at-once behaviour described
       above.  The trait dictionary the footer reads is appended
       to tooltips.js; when it is missing (older cached copy) the
       popover behaves exactly as before. */
    var tipLinksOn = true;
    try {
      tipLinksOn = localStorage.getItem('p2rdj-tip-links') !== 'off';
    } catch (e) {
      tipLinksOn = true;
    }

    function tipLinksActive() {
      return tipLinksOn
        && typeof window.P2RDJ_TRAIT_INDEX !== 'undefined'
        && !!window.P2RDJ_TRAIT_INDEX;
    }

    var BRIDGE_HIDE_MS = 160;

    function cancelHideTimer() {
      if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = null;
      }
    }

    function hideTooltipSoon(delayMs) {
      cancelHideTimer();
      hideTimer = setTimeout(function() {
        hideTimer = null;
        hideTooltip();
      }, delayMs || 180);
    }

    function isInPopoverBridge(event) {
      if (!popoverEl || !popoverEl.classList.contains('tip-interactive')) {
        return false;
      }
      var rect = popoverEl.getBoundingClientRect();
      return event.clientY < rect.top || event.clientY > rect.bottom;
    }

    var TRAIT_INDEX_CATS = [
      ['f', 'feat', 'ftrait', '特技'],
      ['s', 'spell', 'strait', '呪文'],
      ['e', 'equipment', 'etrait', 'アイテム'],
      ['c', 'creature', 'ctrait', 'クリーチャー']
    ];

    /* The footer: "索引: 特技(142) · 呪文(318)" as ordinary
       anchors into subject-index.html, carrying the same hash
       state subject.js itself saves.  The dictionary is keyed
       by the trait's display name (the chip's own text); a
       value-carrying chip ("致命的：d8") falls back to the part
       before the colon when the full string is not a key. */
    function buildIndexFooter(el) {
      var index = window.P2RDJ_TRAIT_INDEX;
      var key = (el.textContent || '').replace(/\s+/g, ' ').trim();
      /* Issue #20: fold a variant spelling to the canonical
         label the index facets speak (the alias map rides in
         tooltips.js as P2RDJ_TRAIT_ALIASES; absent on older
         cached copies, where the chip text is used as-is). */
      var aliases = window.P2RDJ_TRAIT_ALIASES || null;
      if (aliases && aliases[key]) {
        key = aliases[key];
      }
      var hit = null;
      if (index[key]) {
        hit = [key, index[key]];
      } else {
        var base = key.split(/[：:]/)[0];
        if (aliases && base && aliases[base]) {
          base = aliases[base];
        }
        if (base && base !== key && index[base]) {
          hit = [base, index[base]];
        }
      }
      if (!hit) {
        return null;
      }
      var isSubjectIndex = (location.pathname || '').indexOf('subject-index') >= 0;
      var indexBase = isSubjectIndex
        ? ''
        : ((window.P2RDJ_BASE || '') + 'subject-index.html');
      var links = [];
      TRAIT_INDEX_CATS.forEach(function(cat) {
        var count = hit[1][cat[0]];
        if (!count) {
          return;
        }
        var a = document.createElement('a');
        a.href = indexBase + '#cat='
          + cat[1] + '&' + cat[2] + '=' + encodeURIComponent(hit[0]);
        a.textContent = cat[3] + '(' + count + ')';
        a.addEventListener('click', hideTooltip);
        links.push(a);
      });
      if (!links.length) {
        return null;
      }
      var box = document.createElement('div');
      box.className = 'tip-idx';
      box.appendChild(document.createTextNode('索引: '));
      links.forEach(function(a, i) {
        if (i) {
          box.appendChild(document.createTextNode(' · '));
        }
        box.appendChild(a);
      });
      return box;
    }

    /* The footer's styling rides in a script-injected style
       element: the canonical stylesheet (#tip-pop and its
       .tip-en line) stays untouched, and with the flag off
       nothing is injected at all.  Issue #14 adds the .tip-en
       link and .tip-name rules here: they only matter on a
       card the same change made interactive. */
    function ensureFooterStyle() {
      if (document.getElementById('tip-idx-style')) {
        return;
      }
      var style = document.createElement('style');
      style.id = 'tip-idx-style';
      style.textContent = '#tip-pop.open.tip-interactive{pointer-events:auto}'
        + '#tip-pop.open.tip-interactive::before{content:"";position:absolute;'
        + 'left:0;right:0;top:-' + TOOLTIP_MARGIN + 'px;'
        + 'height:' + TOOLTIP_MARGIN + 'px}'
        + '#tip-pop.open.tip-interactive.tip-above::before{top:auto;'
        + 'bottom:-' + TOOLTIP_MARGIN + 'px}'
        + '#tip-pop .tip-idx{border-top:1px solid var(--line);'
        + 'margin-top:6px;padding-top:4px;font-size:.76rem;'
        + 'color:var(--muted)}'
        + '#tip-pop .tip-idx a{color:var(--muted);text-decoration:none}'
        + '#tip-pop .tip-idx a:hover,#tip-pop .tip-idx a:focus-visible'
        + '{color:var(--link);text-decoration:underline}'
        + '#tip-pop .tip-en a{color:inherit;text-decoration:none}'
        + '#tip-pop .tip-en a:hover,#tip-pop .tip-en a:focus-visible'
        + '{color:var(--link);text-decoration:underline}'
        + '#tip-pop .tip-name{display:block;font-weight:600}';
      document.head.appendChild(style);
    }

    /* Issue #14: the dictionary hit for a chip that has no
       data-tip of its own — [key, slot] when the trait
       dictionary carries an English name or an AoN path for
       the chip's label (the traits that have no description
       entry: the size traits and friends, registered in
       trait-nodesc-links.json on the generator side), else
       null.  The key derivation mirrors buildIndexFooter's. */
    function tipDictHit(el) {
      if (!tipLinksActive()) {
        return null;
      }
      var index = window.P2RDJ_TRAIT_INDEX;
      var key = (el.textContent || '').replace(/\s+/g, ' ').trim();
      var aliases = window.P2RDJ_TRAIT_ALIASES || null;
      if (aliases && aliases[key]) {
        key = aliases[key];
      }
      var slot = index[key] || null;
      if (!slot) {
        var base = key.split(/[：:]/)[0];
        if (aliases && base && aliases[base]) {
          base = aliases[base];
        }
        if (base && base !== key && index[base]) {
          key = base;
          slot = index[base];
        }
      }
      if (!slot || (!slot.en && !slot.u)) {
        return null;
      }
      return [key, slot];
    }

    function isInteractivePopover() {
      return !!popoverEl
        && popoverEl.classList.contains('tip-interactive');
    }

    function showTooltip(el) {
      cancelHideTimer();
      var entry = tooltipData && tooltipData[el.getAttribute('data-tip')];
      var dictHit = null;
      if (!entry) {
        /* Issue #14: a chip without data-tip (its trait has no
           description entry) still gets a mini card when the
           trait dictionary knows its English name / AoN path:
           the name line, the English name as an AoN link, and
           the index footer.  Chips the dictionary does not
           know keep showing nothing. */
        if (!el.classList || !el.classList.contains('tchip')) {
          return;
        }
        dictHit = tipDictHit(el);
        if (!dictHit) {
          return;
        }
      }
      /* Tooltip data is {t: excerpt, e: English name, u: AoN
         short path}; plain strings are still accepted for
         compatibility with cached tooltips.js. */
      var text = '';
      var englishName = '';
      var aonPath = '';
      if (entry) {
        text = (typeof entry === 'string') ? entry : (entry.t || '');
        englishName = (typeof entry === 'string') ? '' : (entry.e || '');
        aonPath = (typeof entry === 'string') ? '' : (entry.u || '');
        if (!text && !englishName) {
          return;
        }
      } else {
        englishName = dictHit[1].en || '';
        aonPath = dictHit[1].u || '';
      }

      if (!popoverEl) {
        popoverEl = document.createElement('div');
        popoverEl.id = 'tip-pop';
        popoverEl.addEventListener('mousemove', function(event) {
          if (!isInteractivePopover()
              || !popoverEl.classList.contains('open')) {
            return;
          }
          if (isInPopoverBridge(event)) {
            if (!hideTimer) {
              hideTooltipSoon(BRIDGE_HIDE_MS);
            }
          } else {
            cancelHideTimer();
          }
        });
        document.body.appendChild(popoverEl);
      }
      popoverEl.textContent = '';
      if (dictHit) {
        var nameEl = document.createElement('span');
        nameEl.className = 'tip-name';
        nameEl.textContent = dictHit[0];
        popoverEl.appendChild(nameEl);
      }
      if (englishName) {
        var enSpan = document.createElement('span');
        enSpan.className = 'tip-en';
        enSpan.lang = 'en';
        if (aonPath) {
          var enLink = document.createElement('a');
          enLink.href = 'https://2e.aonprd.com/' + aonPath;
          enLink.target = '_blank';
          enLink.rel = 'noopener';
          enLink.textContent = englishName;
          enSpan.appendChild(enLink);
        } else {
          enSpan.textContent = englishName;
        }
        popoverEl.appendChild(enSpan);
      }
      popoverEl.appendChild(document.createTextNode(text));
      var footer = tipLinksActive() ? buildIndexFooter(el) : null;
      if (footer) {
        popoverEl.appendChild(footer);
      }
      /* Interactive when the card carries anything clickable:
         the index footer, or (Issue #14) the AoN name link —
         a link that cannot be reached would be broken, so the
         AoN link alone also makes the popover hoverable. */
      var interactive = !!footer || !!aonPath;
      if (interactive) {
        ensureFooterStyle();
      }
      popoverEl.classList.toggle('tip-interactive', interactive);
      popoverEl.classList.add('open');

      var rect = el.getBoundingClientRect();
      var width = popoverEl.offsetWidth;
      var height = popoverEl.offsetHeight;
      var maxLeft = Math.max(TOOLTIP_MARGIN, window.innerWidth - width - TOOLTIP_MARGIN);
      var left = Math.min(Math.max(TOOLTIP_MARGIN, rect.left), maxLeft);
      var top = rect.bottom + TOOLTIP_MARGIN;
      var above = false;
      if (top + height > window.innerHeight - TOOLTIP_MARGIN) {
        top = Math.max(TOOLTIP_MARGIN, rect.top - height - TOOLTIP_MARGIN);
        above = true;
      }
      popoverEl.classList.toggle('tip-above', above);
      popoverEl.style.left = left + 'px';
      popoverEl.style.top = top + 'px';
    }

    function hideTooltip() {
      activeTarget = null;
      armedTarget = null;
      cancelHideTimer();
      if (popoverEl) {
        popoverEl.classList.remove('open');
      }
    }

    function ensureTooltipData(el) {
      if (tooltipData) {
        showTooltip(el);
        return;
      }
      if (isLoading) {
        return;
      }
      isLoading = true;
      loadScriptOnce(
        (window.P2RDJ_BASE || '') + TOOLTIPS_SRC,
        function() {
          tooltipData = window.P2RDJ_TIPS || {};
          if (activeTarget) {
            showTooltip(activeTarget);
          }
        },
        function() {
          tooltipData = {};
        }
      );
    }

    if (window.matchMedia && matchMedia('(hover: hover)').matches) {
      document.addEventListener('mouseover', function(event) {
        /* With the footer active the popover itself is
           hoverable: moving the pointer from the chip onto the
           card keeps it open (the 180ms grace in hideTooltipSoon
           covers the gap between the two), and leaving both
           closes it.  With the flag off none of this runs and
           the popover closes at once, as before. */
        if (isInteractivePopover() && event.target
            && popoverEl.contains(event.target)) {
          if (isInPopoverBridge(event)) {
            if (!hideTimer) {
              hideTooltipSoon(BRIDGE_HIDE_MS);
            }
          } else {
            cancelHideTimer();
          }
          return;
        }
        var target = event.target.closest ? event.target.closest('[data-tip],.tchip') : null;
        if (target) {
          cancelHideTimer();
          if (target === activeTarget) {
            return;
          }
          activeTarget = target;
          ensureTooltipData(target);
          return;
        }
        activeTarget = null;
        if (isInteractivePopover()) {
          if (popoverEl.classList.contains('open')
              && !hideTimer) {
            hideTooltipSoon();
          }
          return;
        }
        hideTooltip();
      });
      document.addEventListener('focusin', function(event) {
        var target = event.target.closest ? event.target.closest('[data-tip],.tchip') : null;
        if (!target) {
          if (isInteractivePopover() && event.target
              && popoverEl.contains(event.target)) {
            cancelHideTimer();
          }
          return;
        }
        activeTarget = target;
        cancelHideTimer();
        ensureTooltipData(target);
      });
      document.addEventListener('focusout', function(event) {
        if (isInteractivePopover() && event.relatedTarget
            && popoverEl.contains(event.relatedTarget)) {
          return;
        }
        hideTooltip();
      });
      window.addEventListener('scroll', hideTooltip, { passive: true });
      document.addEventListener('keydown', function(event) {
        if (event.key === 'Escape') {
          hideTooltip();
        }
      });
      window.addEventListener('hashchange', hideTooltip);
    } else if (window.matchMedia && matchMedia('(hover: none)').matches) {
      /* Touch devices: the first tap on a preview link shows its summary
         instead of navigating; a second tap on the same link follows it.
         Tapping anywhere else, or scrolling, dismisses the preview, so
         navigation is never blocked beyond the one preview tap. */
      document.addEventListener('click', function(event) {
        // Keep popover open while tapping footer links inside it.
        if (tipLinksActive() && popoverEl && event.target
            && popoverEl.contains(event.target)) {
          return;
        }
        var target = event.target.closest ? event.target.closest('[data-tip]') : null;
        if (target && target.tagName === 'A' && target !== armedTarget) {
          event.preventDefault();
          armedTarget = target;
          activeTarget = target;
          ensureTooltipData(target);
          if (tooltipData) {
            showTooltip(target);
          }
          return;
        }
        if (target !== armedTarget) {
          hideTooltip();
        }
      }, true);
      window.addEventListener('scroll', hideTooltip, { passive: true });
      window.addEventListener('hashchange', hideTooltip);
    }
  }

  document.addEventListener('DOMContentLoaded', function() {
    setupOutlinePanel();
    setupSidebarHeadingSearch();
    highlightSearchTerms();
    injectHeadingAnchors();
    handleTocDeepLink();
    setupFullTocAccordion();
    setupTooltips();
  });
})();
