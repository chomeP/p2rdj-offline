(function() {
  var DATA_SRC = 'assets/glossary-data.js';
  var DEFAULT_PAGE_SIZE = 100;
  var DEBOUNCE_MS = 150;

  var HTML_ESCAPE_MAP = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    '\'': '&#39;'
  };

  // Row tuple layout in window.P2RDJ_GLOSSARY:
  // [0] englishName, [1] japaneseName, [2] categoryCsv,
  // [3] categoryLabel, [4] href, [5] isEditorTranslation (1 when true)
  var searchInput = document.getElementById('gq');
  var resultsContainer = document.getElementById('gresults');
  var countEl = document.getElementById('gcount');
  var categoryTabs = document.querySelectorAll('#gtabs button');
  var pageSizeButtons = document.querySelectorAll('#gpills button[data-n]');
  var moreButton = document.getElementById('gmore');
  var showAllButton = document.getElementById('gall');

  var currentCategory = 'all';
  var matchedRows = null;
  var pageSize = DEFAULT_PAGE_SIZE;
  var shownCount = 0;

  // Data loading state: 0 = idle, 1 = loading, 2 = loaded
  var dataState = 0;
  var dataWaiters = [];
  var searchTimer = null;

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function(ch) {
      return HTML_ESCAPE_MAP[ch];
    });
  }

  function normalizeText(value) {
    return String(value).toLowerCase().replace(/[\s〈〉《》【】「」]/g, '');
  }

  function matchesCategory(row) {
    if (currentCategory === 'all') {
      return true;
    }
    if (currentCategory === 'editor') {
      return row[5] === 1;
    }
    if (row[5] === 1) {
      return false;
    }
    if (currentCategory === 'general') {
      return !row[2];
    }
    return row[2].split(',').indexOf(currentCategory) >= 0;
  }

  function render() {
    if (!matchedRows) {
      resultsContainer.innerHTML = '';
      return;
    }

    shownCount = Math.min(shownCount, matchedRows.length);
    var suffix = shownCount < matchedRows.length
      ? '（' + shownCount + '件を表示中）'
      : '';
    countEl.textContent = matchedRows.length + ' 件' + suffix;

    var rowsHtml = matchedRows.slice(0, shownCount).map(function(row, index) {
      var nameHtml = row[4]
        ? '<a href="' + escapeHtml(row[4]) + '">' + escapeHtml(row[1]) + '</a>'
        : escapeHtml(row[1]);
      var badgeHtml = row[5] === 1
        ? '<span class="editor-badge">編者判断</span>'
        : '';
      var rowClass = index % 2 === 1 ? ' class="zebra"' : '';

      return '<tr' + rowClass + '>'
        + '<td class="c-en">' + escapeHtml(row[0]) + '</td>'
        + '<td class="c-name">' + nameHtml + badgeHtml + '</td>'
        + '<td class="c-meta muted">' + escapeHtml(row[3]) + '</td>'
        + '</tr>';
    }).join('');

    resultsContainer.innerHTML =
      '<table class="idx-table gloss-table">'
      + '<thead><tr><th>英語名</th><th>日本語名</th><th>カテゴリ</th></tr></thead>'
      + '<tbody>' + rowsHtml + '</tbody>'
      + '</table>';

    if (moreButton) {
      moreButton.disabled = shownCount >= matchedRows.length;
    }
    if (showAllButton) {
      showAllButton.disabled = shownCount >= matchedRows.length;
    }
  }

  function filterAndRender() {
    var terms = searchInput.value.trim().split(/\s+/).filter(Boolean).map(normalizeText);
    var glossary = window.P2RDJ_GLOSSARY || [];

    matchedRows = glossary.filter(function(row) {
      if (!matchesCategory(row)) {
        return false;
      }
      var en = normalizeText(row[0]);
      var jp = normalizeText(row[1]);
      return terms.every(function(term) {
        return en.indexOf(term) >= 0 || jp.indexOf(term) >= 0;
      });
    });

    shownCount = pageSize;
    render();
    saveStateToHash();
  }

  /* The glossary data (assets/glossary-data.js) is loaded lazily the
     first time the box is focused or a query is typed, like the
     full-text search index, and keystrokes are debounced. */
  function ensureData(callback) {
    if (window.P2RDJ_GLOSSARY) {
      if (callback) {
        callback();
      }
      return;
    }
    if (callback) {
      dataWaiters.push(callback);
    }
    if (dataState) {
      return;
    }

    dataState = 1;
    var script = document.createElement('script');
    script.src = DATA_SRC;
    script.onload = function() {
      dataState = 2;
      var waiters = dataWaiters;
      dataWaiters = [];
      waiters.forEach(function(waiter) {
        waiter();
      });
    };
    script.onerror = function() {
      dataState = 0;
      dataWaiters = [];
      countEl.textContent = '対訳表データの読み込みに失敗しました';
    };
    document.head.appendChild(script);
  }

  function scheduleSearch() {
    if (searchTimer) {
      clearTimeout(searchTimer);
    }
    searchTimer = setTimeout(function() {
      if (window.P2RDJ_GLOSSARY) {
        filterAndRender();
        return;
      }
      countEl.textContent = '対訳表を読み込み中…';
      ensureData(function() {
        filterAndRender();
      });
    }, DEBOUNCE_MS);
  }

  function saveStateToHash() {
    var hash = '#cat=' + encodeURIComponent(currentCategory);
    var query = searchInput.value.trim();
    if (query) {
      hash += '&q=' + encodeURIComponent(query);
    }
    history.replaceState(null, '', hash);
  }

  function restoreStateFromHash() {
    var match = /#cat=([^&]+)(?:&q=([^&]+))?/.exec(location.hash || '');
    if (!match) {
      return;
    }
    var category = decodeURIComponent(match[1]);
    categoryTabs.forEach(function(tab) {
      var isActive = tab.dataset.cat === category;
      tab.classList.toggle('on', isActive);
      if (isActive) {
        currentCategory = category;
      }
    });
    if (match[2]) {
      searchInput.value = decodeURIComponent(match[2]);
    }
  }

  pageSizeButtons.forEach(function(button) {
    button.addEventListener('click', function() {
      pageSize = parseInt(button.dataset.n, 10) || DEFAULT_PAGE_SIZE;
      pageSizeButtons.forEach(function(other) {
        other.classList.toggle('on', other === button);
      });
      shownCount = pageSize;
      render();
    });
  });

  if (moreButton) {
    moreButton.addEventListener('click', function() {
      shownCount += pageSize;
      render();
    });
  }

  if (showAllButton) {
    showAllButton.addEventListener('click', function() {
      shownCount = matchedRows ? matchedRows.length : 0;
      render();
    });
  }

  categoryTabs.forEach(function(tab) {
    tab.addEventListener('click', function() {
      currentCategory = tab.dataset.cat;
      categoryTabs.forEach(function(other) {
        other.classList.toggle('on', other === tab);
      });
      scheduleSearch();
    });
  });

  searchInput.addEventListener('focus', function() {
    ensureData(null);
  });
  searchInput.addEventListener('input', scheduleSearch);

  window.addEventListener('pageshow', function(event) {
    if (event.persisted) {
      restoreStateFromHash();
      scheduleSearch();
    }
  });

  restoreStateFromHash();
  scheduleSearch();
})();
