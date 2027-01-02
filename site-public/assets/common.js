(function() {
  var THEME_STORAGE_KEY = 'p2rdj-theme';
  var HEADINGS_SRC = 'assets/headings.js';
  var TOOLTIPS_SRC = 'assets/tooltips.js';
  var MAX_HEADING_RESULTS = 12;
  var HEADING_DEBOUNCE_MS = 100;
  var MAX_HIGHLIGHT_MARKS = 1000;
  var TOOLTIP_MARGIN = 8;
  var TOOLTIP_GAP = 5;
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
    '<svg viewBox="4.5 0.5 15 23" fill="none" stroke="currentColor" ' +
    'stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" ' +
    'aria-hidden="true"><g transform="rotate(-24 12 12)">' +
    '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>' +
    '<path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>' +
    '</g></svg>';

  var MOB_ICONS = {
    more:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">' +
      '<line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>',
    chevron:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<polyline points="6 9 12 15 18 9"/></svg>',
    toc:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M12 7.2C9.7 3.9 6.0 3.1 2.5 4.9v12.2c3.5-1.6 7.2-.8 9.5 2.0"/>' +
      '<path d="M12 7.2c2.3-3.3 6.0-4.1 9.5-2.3v12.2c-3.5-1.6-7.2-.8-9.5 2.0"/>' +
      '<path d="M12 7.2v11.9"/>' +
      '<path d="M1.8 19.6c3.7-1.1 7.4-.5 10.2 1.6 2.8-2.1 6.5-2.7 10.2-1.6" stroke-width="1.5"/></svg>',
    outline:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true">' +
      '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/>' +
      '<circle cx="4" cy="6" r="1" fill="currentColor"/><circle cx="4" cy="12" r="1" fill="currentColor"/><circle cx="4" cy="18" r="1" fill="currentColor"/></svg>',
    search:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16" y2="16"/></svg>',
    fulltext:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h6"/><path d="M14 2v5h5"/><line x1="8" y1="9" x2="12" y2="9"/><line x1="8" y1="13" x2="11" y2="13"/>' +
      '<circle cx="16.5" cy="16.5" r="3.5"/><line x1="21" y1="21" x2="19" y2="19"/></svg>',
    subject:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<rect x="3" y="4" width="7.5" height="7" rx="1"/><rect x="13.5" y="4" width="7.5" height="7" rx="1"/>' +
      '<rect x="3" y="13.5" width="7.5" height="6.5" rx="1"/><rect x="13.5" y="13.5" width="7.5" height="6.5" rx="1"/></svg>',
    top:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<line x1="5" y1="5" x2="19" y2="5"/><polyline points="7 13 12 8 17 13"/><line x1="12" y1="8" x2="12" y2="20"/></svg>',
    theme:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>' +
      '<line x1="4.2" y1="4.2" x2="5.6" y2="5.6"/><line x1="18.4" y1="18.4" x2="19.8" y2="19.8"/>' +
      '<line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/></svg>'
  };

  var HTML_ESCAPE_MAP = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    '\'': '&#39;'
  };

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

  // Hide static subject-index sections until subject.js enhances controls and loads data.
  (function() {
    // Match both .html paths (local) and extensionless Clean URLs (Cloudflare Pages).
    var path = location.pathname || '';
    if (path.indexOf('subject-index') < 0 && path.indexOf('spell-list') < 0) {
      return;
    }
    var rawHash = (location.hash || '').replace(/^#/, '');
    var catMatch = /(?:^|&)cat=([^&]+)/.exec(rawHash);
    var pendingCat = path.indexOf('spell-list') >= 0
      ? 'spell'
      : (catMatch ? decodeURIComponent(catMatch[1]) : 'feat');
    document.documentElement.dataset.pendingCat = pendingCat;
    document.documentElement.classList.add('subj-pending');
    window.addEventListener('load', function() {
      if (!window._p2rdjSubjBooted) {
        document.documentElement.classList.remove('subj-pending');
        delete document.documentElement.dataset.pendingCat;
      }
    });
  })();

  function isDarkThemeActive() {
    var rootTheme = document.documentElement.dataset.theme;
    if (rootTheme) {
      return rootTheme === 'dark';
    }
    return !!(window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  }

  function syncThemeControls() {
    var stateEl = document.getElementById('mob-theme-state');
    if (stateEl) {
      stateEl.textContent = isDarkThemeActive() ? 'ダーク' : 'ライト';
    }
  }

  function toggleTheme() {
    var nextTheme = isDarkThemeActive() ? 'light' : 'dark';
    document.documentElement.dataset.theme = nextTheme;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch (e) {}
    syncThemeControls();
  }

  // Delegate early so header controls work before DOMContentLoaded on large pages.
  function setupEarlyHeaderControls() {
    document.addEventListener('click', function(event) {
      var target = event.target;
      if (!target || !target.closest) {
        return;
      }
      if (target.closest('#theme') || target.closest('#mob-theme-btn')) {
        toggleTheme();
        return;
      }
      if (target.closest('#toc-toggle') && document.body) {
        document.body.classList.toggle('toc-open');
      }
    });
  }

  setupEarlyHeaderControls();

  var outlineApi = null;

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
      if (window._p2rdjSyncMobileOverlay) {
        window._p2rdjSyncMobileOverlay();
      }
    }

    outlineApi = {
      isOpen: function() {
        return panel.classList.contains('open');
      },
      setOpen: setPanelOpen
    };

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

  function buildAnchorUrl(id) {
    return location.href.split('#')[0].split('?')[0] + '#' + id;
  }

  function fallbackCopyInput(inputEl) {
    try {
      inputEl.focus({ preventScroll: true });
      inputEl.select();
      inputEl.setSelectionRange(0, inputEl.value.length);
      return !!document.execCommand('copy');
    } catch (e) {
      return false;
    }
  }

  function copyAnchorValue(inputEl, onDone) {
    var text = inputEl.value;
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function() {
        onDone(true);
      }, function() {
        onDone(fallbackCopyInput(inputEl));
      });
      return;
    }
    onDone(fallbackCopyInput(inputEl));
  }

  function injectHeadingAnchors() {
    var selector = '.content h2[id],.content h3[id],.content h4[id].entry-h,.content h5[id].entry-h';
    var dialog = null;
    var activeAnchor = null;
    var copyResetTimer = null;

    function closeAnchorDialog(restoreFocus) {
      if (copyResetTimer) {
        clearTimeout(copyResetTimer);
        copyResetTimer = null;
      }
      if (dialog && dialog.parentNode) {
        dialog.parentNode.removeChild(dialog);
      }
      dialog = null;
      var prev = activeAnchor;
      activeAnchor = null;
      if (prev) {
        prev.classList.remove('anchor-open');
        prev.setAttribute('aria-expanded', 'false');
        if (restoreFocus && prev.focus) {
          prev.focus({ preventScroll: true });
        }
      }
    }

    function openAnchorDialog(anchor, heading) {
      if (activeAnchor === anchor && dialog) {
        closeAnchorDialog(false);
        return;
      }
      closeAnchorDialog(false);

      var card = document.createElement('div');
      card.id = 'anchor-dialog';
      card.className = 'anchor-dialog';
      card.setAttribute('role', 'dialog');
      card.setAttribute('aria-label', 'アンカーURL');

      var input = document.createElement('input');
      input.type = 'text';
      input.className = 'anchor-dlg-input';
      input.value = buildAnchorUrl(heading.id);
      input.setAttribute('aria-label', 'アンカーURL');
      input.spellcheck = false;

      var copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'anchor-dlg-copy';
      copyBtn.textContent = 'コピー';

      var closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'anchor-dlg-close';
      closeBtn.textContent = '×';
      closeBtn.setAttribute('aria-label', '閉じる');

      card.appendChild(input);
      card.appendChild(copyBtn);
      card.appendChild(closeBtn);
      document.body.appendChild(card);

      var rect = heading.getBoundingClientRect();
      var dlgW = card.offsetWidth;
      var dlgH = card.offsetHeight;
      var margin = 8;
      var left = rect.left + window.scrollX;
      var maxLeft = window.scrollX + window.innerWidth - dlgW - margin;
      if (left > maxLeft) {
        left = Math.max(window.scrollX + margin, maxLeft);
      }
      var top = rect.top >= dlgH + margin + 4
        ? rect.top + window.scrollY - dlgH - 4
        : rect.bottom + window.scrollY + 4;
      card.style.left = Math.round(left) + 'px';
      card.style.top = Math.round(top) + 'px';

      dialog = card;
      activeAnchor = anchor;
      anchor.classList.add('anchor-open');
      anchor.setAttribute('aria-expanded', 'true');

      input.focus({ preventScroll: true });
      input.select();

      copyBtn.addEventListener('click', function() {
        copyAnchorValue(input, function(ok) {
          if (!ok) {
            return;
          }
          copyBtn.textContent = 'コピー済';
          copyBtn.classList.add('copied');
          if (copyResetTimer) {
            clearTimeout(copyResetTimer);
          }
          copyResetTimer = setTimeout(function() {
            copyBtn.textContent = 'コピー';
            copyBtn.classList.remove('copied');
            copyResetTimer = null;
          }, 1500);
        });
      });

      closeBtn.addEventListener('click', function() {
        closeAnchorDialog(true);
      });
    }

    function wrapHeadingText(heading) {
      if (heading.querySelector('.h-text')) {
        return;
      }
      var keep = [];
      var insertBeforeNode = null;
      Array.prototype.slice.call(heading.childNodes).forEach(function(node) {
        if (node.nodeType === 1 && node.classList &&
            (node.classList.contains('h-anchor') ||
             node.classList.contains('anchor-alias') ||
             node.classList.contains('aon') ||
             node.classList.contains('entry-right'))) {
          if (!insertBeforeNode &&
              (node.classList.contains('aon') || node.classList.contains('entry-right'))) {
            insertBeforeNode = node;
          }
          return;
        }
        keep.push(node);
      });
      if (!keep.length) {
        return;
      }
      var span = document.createElement('span');
      span.className = 'h-text';
      keep.forEach(function(node) {
        span.appendChild(node);
      });
      heading.insertBefore(span, insertBeforeNode);
    }

    document.querySelectorAll(selector).forEach(function(heading) {
      if (!heading.querySelector('.h-anchor')) {
        var anchor = document.createElement('a');
        anchor.className = 'h-anchor';
        anchor.href = '#' + heading.id;
        anchor.setAttribute('aria-label', 'アンカーURLを表示');
        anchor.setAttribute('aria-expanded', 'false');
        anchor.title = 'アンカーURLを表示';
        anchor.innerHTML = LINK_ANCHOR_SVG;
        anchor.addEventListener('click', function(event) {
          if (event.button !== 0 || event.metaKey || event.ctrlKey ||
              event.shiftKey || event.altKey) {
            return;
          }
          event.preventDefault();
          event.stopPropagation();
          openAnchorDialog(anchor, heading);
        });
        heading.insertBefore(anchor, heading.firstChild);
      }
      wrapHeadingText(heading);
    });

    var content = document.querySelector('.content');
    if (content) {
      content.addEventListener('click', function(event) {
        if (event.defaultPrevented || event.button !== 0 ||
            event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
          return;
        }
        var target = event.target;
        if (!target || !target.closest) {
          return;
        }
        if (target.closest('a, button, input, select, textarea, label, #anchor-dialog')) {
          return;
        }
        var hText = target.closest('.h-text');
        if (!hText) {
          return;
        }
        var heading = hText.closest(selector);
        if (!heading || !heading.id) {
          return;
        }
        if (window.getSelection && window.getSelection().toString()) {
          return;
        }
        var targetHash = '#' + heading.id;
        if (location.hash === targetHash) {
          heading.scrollIntoView({ block: 'start' });
        } else {
          location.hash = targetHash;
        }
      });
    }

    document.addEventListener('click', function(event) {
      if (!dialog) {
        return;
      }
      var target = event.target;
      if (target && target.closest &&
          (target.closest('#anchor-dialog') || target.closest('.h-anchor'))) {
        return;
      }
      closeAnchorDialog(false);
    });

    document.addEventListener('keydown', function(event) {
      if (event.key === 'Escape' && dialog) {
        closeAnchorDialog(true);
      }
    });

    window.addEventListener('hashchange', function() {
      closeAnchorDialog(false);
    });
  }

  function handleTocDeepLink() {
    if (location.hash.indexOf('#toc-') !== 0) {
      return;
    }
    var target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!target) {
      if (!document.querySelector('.full-toc')) {
        location.replace((window.P2RDJ_BASE || '') + 'toc.html' + location.hash);
      }
      return;
    }
    // Suppress the full-toc accordion listener during programmatic opens.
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

  // Redirect static pages' "総目次" and "#toc-" links to the separated toc.html page.
  function rewriteFullTocLinks() {
    var base = window.P2RDJ_BASE || '';
    document.querySelectorAll('.utility-bar nav a').forEach(function(link) {
      if (link.textContent.trim() === '総目次') {
        link.setAttribute('href', base + 'toc.html');
      }
    });
    document.querySelectorAll('.breadcrumbs a[href*="index.html#toc-"]').forEach(function(link) {
      var href = link.getAttribute('href') || '';
      link.setAttribute('href', href.replace('index.html#toc-', 'toc.html#toc-'));
    });
  }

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

  function setupTooltips() {
    var popoverEl = null;
    var tooltipData = null;
    var isLoading = false;
    var activeTarget = null;
    var armedTarget = null;
    var hideTimer = null;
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

    function resolveTraitIndexHit(el) {
      var index = window.P2RDJ_TRAIT_INDEX;
      var key = (el.textContent || '').replace(/\s+/g, ' ').trim();
      var aliases = window.P2RDJ_TRAIT_ALIASES || null;
      if (aliases && aliases[key]) {
        key = aliases[key];
      }
      if (index[key]) {
        return [key, index[key]];
      }
      var base = key.split(/[：:]/)[0];
      if (aliases && base && aliases[base]) {
        base = aliases[base];
      }
      if (base && base !== key && index[base]) {
        return [base, index[base]];
      }
      var numBase = key.replace(/[0-9０-９]+$/, '');
      if (aliases && numBase && aliases[numBase]) {
        numBase = aliases[numBase];
      }
      if (numBase && numBase !== key && index[numBase]) {
        return [numBase, index[numBase]];
      }
      return null;
    }

    function buildIndexFooter(el) {
      var hit = resolveTraitIndexHit(el);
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

    function ensureFooterStyle() {
      if (document.getElementById('tip-idx-style')) {
        return;
      }
      var style = document.createElement('style');
      style.id = 'tip-idx-style';
      style.textContent = '#tip-pop.open.tip-interactive{pointer-events:auto}'
        + '#tip-pop.open.tip-interactive::before{content:"";position:absolute;'
        + 'left:0;right:0;top:-' + TOOLTIP_GAP + 'px;'
        + 'height:' + TOOLTIP_GAP + 'px}'
        + '#tip-pop.open.tip-interactive.tip-above::before{top:auto;'
        + 'bottom:-' + TOOLTIP_GAP + 'px}'
        + '#tip-pop .tip-idx{border-top:1px solid var(--line);'
        + 'margin-top:6px;padding-top:4px;font-size:.76rem;'
        + 'color:var(--muted)}'
        + '#tip-pop .tip-idx a{color:var(--muted);text-decoration:none}'
        + '#tip-pop .tip-idx a:hover,#tip-pop .tip-idx a:focus-visible'
        + '{color:var(--link);text-decoration:underline}'
        + '#tip-pop .tip-en a{color:inherit;text-decoration:none}'
        + '#tip-pop .tip-en a:hover,#tip-pop .tip-en a:focus-visible'
        + '{color:var(--link);text-decoration:underline}';
      document.head.appendChild(style);
    }

    function tipDictHit(el) {
      if (!tipLinksActive()) {
        return null;
      }
      var hit = resolveTraitIndexHit(el);
      if (!hit || (!hit[1].en && !hit[1].u)) {
        return null;
      }
      return hit;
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
        if (!el.classList || !el.classList.contains('tchip')) {
          hideTooltip();
          return;
        }
        dictHit = tipDictHit(el);
        if (!dictHit) {
          hideTooltip();
          return;
        }
      }
      // Also accept legacy string entries from cached tooltips.js.
      var text = '';
      var englishName = '';
      var aonPath = '';
      if (entry) {
        text = (typeof entry === 'string') ? entry : (entry.t || '');
        englishName = (typeof entry === 'string') ? '' : (entry.e || '');
        aonPath = (typeof entry === 'string') ? '' : (entry.u || '');
        if (!text && !englishName) {
          hideTooltip();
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
      var interactive = !!footer || !!(englishName && aonPath);
      if (interactive) {
        ensureFooterStyle();
      }
      popoverEl.classList.toggle('tip-interactive', interactive);
      popoverEl.style.left = '0px';
      popoverEl.style.top = '0px';
      popoverEl.classList.add('open');

      var rect = el.getBoundingClientRect();
      var width = popoverEl.offsetWidth;
      var height = popoverEl.offsetHeight;
      var maxLeft = Math.max(TOOLTIP_MARGIN, window.innerWidth - width - TOOLTIP_MARGIN);
      var left = Math.min(Math.max(TOOLTIP_MARGIN, rect.left), maxLeft);
      var top = rect.bottom + TOOLTIP_GAP;
      var above = false;
      if (top + height > window.innerHeight - TOOLTIP_MARGIN) {
        top = Math.max(TOOLTIP_MARGIN, rect.top - height - TOOLTIP_GAP);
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

    function hasTooltipContent(el) {
      if (!tooltipData) {
        return true;
      }
      var entry = tooltipData[el.getAttribute('data-tip')];
      if (entry) {
        return typeof entry === 'string' ? !!entry : !!(entry.t || entry.e);
      }
      return !!(el.classList && el.classList.contains('tchip') && tipDictHit(el));
    }

    if (window.matchMedia && matchMedia('(hover: hover)').matches) {
      document.addEventListener('mouseover', function(event) {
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
      // Touch devices: first tap previews; second tap navigates links or closes non-links.
      document.addEventListener('click', function(event) {
        if (isInteractivePopover() && popoverEl.classList.contains('open')
            && event.target && popoverEl.contains(event.target)) {
          return;
        }
        var target = event.target.closest ? event.target.closest('[data-tip],.tchip') : null;
        if (!target) {
          hideTooltip();
          return;
        }
        if (target.tagName === 'A') {
          if (target !== armedTarget && hasTooltipContent(target)) {
            event.preventDefault();
            armedTarget = target;
            activeTarget = target;
            ensureTooltipData(target);
          }
          return;
        }
        if (target === activeTarget && popoverEl && popoverEl.classList.contains('open')) {
          hideTooltip();
          return;
        }
        armedTarget = null;
        activeTarget = target;
        ensureTooltipData(target);
      }, true);
      window.addEventListener('scroll', hideTooltip, { passive: true });
      window.addEventListener('hashchange', hideTooltip);
    }
  }

  function styleBreadcrumbSeparators(root) {
    if (!root) {
      return;
    }
    var nodes = Array.prototype.slice.call(root.childNodes);
    nodes.forEach(function(node) {
      if (node.nodeType !== 3 || node.nodeValue.indexOf('›') === -1) {
        return;
      }
      var parts = node.nodeValue.split('›');
      var frag = document.createDocumentFragment();
      parts.forEach(function(part, idx) {
        if (idx > 0) {
          var sep = document.createElement('span');
          sep.className = 'crumb-sep';
          sep.setAttribute('aria-hidden', 'true');
          sep.textContent = '›';
          frag.appendChild(sep);
        }
        if (part) {
          frag.appendChild(document.createTextNode(part));
        }
      });
      root.replaceChild(frag, node);
    });
  }

  function setupMobileNavigation() {
    var header = document.querySelector('.utility-bar');
    if (!header || !document.body) {
      return;
    }

    var base = window.P2RDJ_BASE || '';
    var path = decodeURIComponent(location.pathname || '');
    function isPage(slug) {
      return new RegExp('(?:^|/)' + slug + '(?:\\.html)?$').test(path);
    }

    var crumbsEl = document.createElement('div');
    crumbsEl.className = 'mob-crumbs';
    var srcCrumbs = document.querySelector('.content > .breadcrumbs');
    if (srcCrumbs) {
      styleBreadcrumbSeparators(srcCrumbs);
      crumbsEl.innerHTML = srcCrumbs.innerHTML;
      var firstLink = crumbsEl.querySelector('a');
      if (firstLink) {
        firstLink.classList.add('mob-home');
      }
    } else {
      var homeLink = header.querySelector('.util-home');
      var cloneHome = document.createElement('a');
      cloneHome.className = 'mob-home';
      cloneHome.href = homeLink ? homeLink.getAttribute('href') : (base + 'index.html');
      cloneHome.textContent = homeLink ? homeLink.textContent : 'p2rdj オフライン版';
      crumbsEl.appendChild(cloneHome);
    }

    var crumbsToggle = document.createElement('button');
    crumbsToggle.type = 'button';
    crumbsToggle.id = 'mob-crumbs-toggle';
    crumbsToggle.setAttribute('aria-label', 'パンくずを展開');
    crumbsToggle.setAttribute('aria-expanded', 'false');
    crumbsToggle.innerHTML = MOB_ICONS.chevron;

    var moreBtn = document.createElement('button');
    moreBtn.type = 'button';
    moreBtn.id = 'mob-more-btn';
    moreBtn.setAttribute('aria-label', 'その他メニュー・設定');
    moreBtn.setAttribute('aria-expanded', 'false');
    moreBtn.setAttribute('aria-controls', 'mob-more-menu');
    moreBtn.innerHTML = MOB_ICONS.more;

    header.appendChild(crumbsEl);
    header.appendChild(crumbsToggle);
    header.appendChild(moreBtn);

    function setCrumbsOpen(isOpen) {
      header.classList.toggle('crumbs-open', isOpen);
      crumbsToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      crumbsToggle.setAttribute('aria-label', isOpen ? 'パンくずを閉じる' : 'パンくずを展開');
    }

    function updateCrumbsOverflow() {
      var wasOpen = header.classList.contains('crumbs-open');
      if (wasOpen) {
        header.classList.remove('crumbs-open');
      }
      var hasOverflow = crumbsEl.clientWidth > 0
        && crumbsEl.scrollWidth > crumbsEl.clientWidth + 2;
      header.classList.toggle('crumbs-overflow', hasOverflow);
      if (wasOpen && hasOverflow) {
        header.classList.add('crumbs-open');
      } else if (!hasOverflow) {
        setCrumbsOpen(false);
      }
    }

    crumbsToggle.addEventListener('click', function() {
      setCrumbsOpen(!header.classList.contains('crumbs-open'));
    });

    crumbsEl.addEventListener('click', function(event) {
      if (event.target.closest && event.target.closest('a')) {
        return;
      }
      if (header.classList.contains('crumbs-overflow')) {
        setCrumbsOpen(!header.classList.contains('crumbs-open'));
      }
    });

    window.addEventListener('resize', updateCrumbsOverflow);
    if (window.requestAnimationFrame) {
      window.requestAnimationFrame(updateCrumbsOverflow);
    } else {
      updateCrumbsOverflow();
    }

    var backdrop = document.createElement('div');
    backdrop.id = 'mob-more-backdrop';
    var moreMenu = document.createElement('nav');
    moreMenu.id = 'mob-more-menu';
    moreMenu.setAttribute('aria-label', 'その他メニュー・設定');
    moreMenu.innerHTML =
      '<div class="mob-menu-group">' +
        '<a href="' + base + 'glossary.html"' + (isPage('glossary') ? ' class="on" aria-current="page"' : '') + '>対訳表</a>' +
        '<a href="' + base + 'splash-index.html"' + (isPage('splash-index') ? ' class="on" aria-current="page"' : '') + '>見出し一覧</a>' +
        '<a href="' + base + 'toc.html"' + (isPage('toc') ? ' class="on" aria-current="page"' : '') + '>総目次</a>' +
        '<a href="' + base + 'license.html"' + (isPage('license') ? ' class="on" aria-current="page"' : '') + '>出典・ライセンス</a>' +
      '</div>' +
      '<div class="mob-menu-group mob-menu-settings">' +
        '<button type="button" id="mob-theme-btn">' +
          '<span class="mob-menu-item-left">' + MOB_ICONS.theme + '<span>明暗切替</span></span>' +
          '<span id="mob-theme-state" class="mob-theme-state"></span>' +
        '</button>' +
      '</div>';
    document.body.appendChild(backdrop);
    document.body.appendChild(moreMenu);
    syncThemeControls();

    var hasOutline = !!outlineApi;
    var hasSidebar = !!document.querySelector('.sidebar');
    var hasHeadingSearch = !!document.getElementById('side-q');
    var bar = document.createElement('nav');
    bar.id = 'mob-bar';
    bar.setAttribute('aria-label', 'モバイル操作メニュー');
    bar.innerHTML =
      '<button type="button" class="mob-bar-btn" data-mob-action="toc"' + (hasSidebar ? '' : ' disabled') + '>' +
        MOB_ICONS.toc + '<span>目次</span></button>' +
      '<button type="button" class="mob-bar-btn" data-mob-action="outline"' + (hasOutline ? '' : ' disabled') + '>' +
        MOB_ICONS.outline + '<span>見出し</span></button>' +
      '<button type="button" class="mob-bar-btn" data-mob-action="search"' + (hasHeadingSearch ? '' : ' disabled') + '>' +
        MOB_ICONS.search + '<span>検索</span></button>' +
      '<a class="mob-bar-btn' + (isPage('search') ? ' on' : '') + '" href="' + base + 'search.html">' +
        MOB_ICONS.fulltext + '<span>全文</span></a>' +
      '<a class="mob-bar-btn' + ((isPage('subject-index') || isPage('spell-list')) ? ' on' : '') + '" href="' + base + 'subject-index.html">' +
        MOB_ICONS.subject + '<span>索引</span></a>' +
      '<button type="button" class="mob-bar-btn mob-bar-top" data-mob-action="top" aria-label="ページ上部へ戻る">' +
        MOB_ICONS.top + '<span>上部</span></button>';

    var closeBar = document.createElement('button');
    closeBar.type = 'button';
    closeBar.id = 'mob-close-bar';
    closeBar.textContent = '閉じる';

    var pcScrollTop = document.createElement('button');
    pcScrollTop.type = 'button';
    pcScrollTop.id = 'pc-scroll-top';
    pcScrollTop.setAttribute('aria-label', 'ページ上部へ戻る');
    pcScrollTop.title = 'ページ上部へ戻る';
    pcScrollTop.innerHTML = MOB_ICONS.top + '<span>上部</span>';
    pcScrollTop.addEventListener('click', function() {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    document.body.appendChild(bar);
    document.body.appendChild(closeBar);
    document.body.appendChild(pcScrollTop);

    var tocBtn = bar.querySelector('[data-mob-action="toc"]');
    var outlineBtn = bar.querySelector('[data-mob-action="outline"]');
    var searchBtn = bar.querySelector('[data-mob-action="search"]');

    function setMoreOpen(isOpen) {
      moreMenu.classList.toggle('open', isOpen);
      backdrop.classList.toggle('open', isOpen);
      moreBtn.classList.toggle('on', isOpen);
      moreBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    }

    function syncOverlayState() {
      var tocOn = document.body.classList.contains('toc-open');
      var searchOn = document.body.classList.contains('mob-search-open');
      var outlineOn = !!(outlineApi && outlineApi.isOpen());
      var anyOpen = tocOn || searchOn || outlineOn;
      document.body.classList.toggle('mob-overlay-open', anyOpen);
      if (tocBtn) {
        tocBtn.classList.toggle('on', tocOn);
      }
      if (outlineBtn) {
        outlineBtn.classList.toggle('on', outlineOn);
      }
      if (searchBtn) {
        searchBtn.classList.toggle('on', searchOn);
      }
    }

    window._p2rdjSyncMobileOverlay = syncOverlayState;

    function closeAllOverlays() {
      document.body.classList.remove('toc-open', 'mob-search-open');
      if (outlineApi && outlineApi.isOpen()) {
        outlineApi.setOpen(false);
      }
      setMoreOpen(false);
      setCrumbsOpen(false);
      syncOverlayState();
    }

    moreBtn.addEventListener('click', function() {
      var nextOpen = !moreMenu.classList.contains('open');
      if (nextOpen) {
        closeAllOverlays();
      }
      setMoreOpen(nextOpen);
    });

    backdrop.addEventListener('click', function() {
      setMoreOpen(false);
    });

    bar.addEventListener('click', function(event) {
      var btn = event.target.closest ? event.target.closest('[data-mob-action]') : null;
      if (!btn || btn.disabled) {
        return;
      }
      var action = btn.getAttribute('data-mob-action');
      if (action === 'top') {
        closeAllOverlays();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setMoreOpen(false);
      if (action === 'toc') {
        var nextToc = !document.body.classList.contains('toc-open');
        closeAllOverlays();
        if (nextToc) {
          document.body.classList.add('toc-open');
          syncOverlayState();
          var currentLink = document.querySelector('#toc-tree a.current');
          if (currentLink && currentLink.scrollIntoView) {
            currentLink.scrollIntoView({ block: 'center' });
          }
        }
      } else if (action === 'outline' && outlineApi) {
        var nextOutline = !outlineApi.isOpen();
        closeAllOverlays();
        if (nextOutline) {
          outlineApi.setOpen(true);
        }
      } else if (action === 'search') {
        var nextSearch = !document.body.classList.contains('mob-search-open');
        closeAllOverlays();
        if (nextSearch) {
          document.body.classList.add('mob-search-open');
          syncOverlayState();
        }
      }
    });

    closeBar.addEventListener('click', closeAllOverlays);

    var sideList = document.getElementById('side-q-list');
    if (sideList) {
      sideList.addEventListener('click', function(event) {
        if (event.target.closest && event.target.closest('a')) {
          closeAllOverlays();
        }
      });
    }

    var tocTree = document.getElementById('toc-tree');
    if (tocTree) {
      tocTree.addEventListener('click', function(event) {
        if (event.target.closest && event.target.closest('a')) {
          closeAllOverlays();
        }
      });
    }

    document.addEventListener('keydown', function(event) {
      if (event.key === 'Escape') {
        closeAllOverlays();
      }
    });
    window.addEventListener('hashchange', closeAllOverlays);
  }

  document.addEventListener('DOMContentLoaded', function() {
    rewriteFullTocLinks();
    setupOutlinePanel();
    setupSidebarHeadingSearch();
    setupMobileNavigation();
    highlightSearchTerms();
    injectHeadingAnchors();
    handleTocDeepLink();
    window.addEventListener('hashchange', handleTocDeepLink);
    setupFullTocAccordion();
    setupTooltips();
  });
})();
