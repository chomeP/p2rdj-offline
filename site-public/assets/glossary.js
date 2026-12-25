(function() {
  var utils = window.P2RDJ_UTILS;
  var escapeHtml = utils.escapeHtml;
  var loadScriptOnce = utils.loadScriptOnce;

  var DATA_SRC = 'assets/glossary-data.js';
  var DEFAULT_PAGE_SIZE = 100;
  var DEBOUNCE_MS = 150;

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
  var normalizedRows = null;
  var pageSize = DEFAULT_PAGE_SIZE;
  var shownCount = 0;
  var renderedCount = 0;
  var searchTimer = null;

  function normalizeText(value) {
    return String(value).toLowerCase().replace(/[\s〈〉《》【】「」]/g, '');
  }

  function ensureNormalizedRows() {
    var glossary = window.P2RDJ_GLOSSARY || [];
    if (normalizedRows && normalizedRows.length === glossary.length) {
      return normalizedRows;
    }
    normalizedRows = glossary.map(function(row) {
      return {
        row: row,
        en: normalizeText(row[0]),
        jp: normalizeText(row[1]),
        cats: row[2] ? (',' + row[2] + ',') : ''
      };
    });
    return normalizedRows;
  }

  function matchesCategory(entry, catToken) {
    var row = entry.row;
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
      return !entry.cats;
    }
    return entry.cats.indexOf(catToken) >= 0;
  }

  function buildRowsHtml(rows, startIndex) {
    return rows.map(function(row, offset) {
      var index = startIndex + offset;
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
  }

  function render(appendOnly) {
    if (!matchedRows) {
      resultsContainer.innerHTML = '';
      renderedCount = 0;
      return;
    }

    shownCount = Math.min(shownCount, matchedRows.length);
    var suffix = shownCount < matchedRows.length
      ? '（' + shownCount + '件を表示中）'
      : '';
    countEl.textContent = matchedRows.length + ' 件' + suffix;

    var tbody = appendOnly ? resultsContainer.querySelector('tbody') : null;
    if (tbody && renderedCount > 0 && renderedCount <= shownCount) {
      if (renderedCount < shownCount) {
        var extraHtml = buildRowsHtml(
          matchedRows.slice(renderedCount, shownCount),
          renderedCount
        );
        tbody.insertAdjacentHTML('beforeend', extraHtml);
        renderedCount = shownCount;
      }
    } else {
      var rowsHtml = buildRowsHtml(matchedRows.slice(0, shownCount), 0);
      resultsContainer.innerHTML =
        '<table class="idx-table gloss-table">'
        + '<thead><tr><th>英語名</th><th>日本語名</th><th>カテゴリ</th></tr></thead>'
        + '<tbody>' + rowsHtml + '</tbody>'
        + '</table>';
      renderedCount = shownCount;
    }

    if (moreButton) {
      moreButton.disabled = shownCount >= matchedRows.length;
    }
    if (showAllButton) {
      showAllButton.disabled = shownCount >= matchedRows.length;
    }
  }

  function filterAndRender() {
    var terms = searchInput.value.trim().split(/\s+/).filter(Boolean).map(normalizeText);
    var entries = ensureNormalizedRows();
    var catToken = ',' + currentCategory + ',';
    var nextRows = [];

    for (var i = 0; i < entries.length; i++) {
      var entry = entries[i];
      if (!matchesCategory(entry, catToken)) {
        continue;
      }
      var allMatched = true;
      for (var t = 0; t < terms.length; t++) {
        var term = terms[t];
        if (entry.en.indexOf(term) < 0 && entry.jp.indexOf(term) < 0) {
          allMatched = false;
          break;
        }
      }
      if (allMatched) {
        nextRows.push(entry.row);
      }
    }

    matchedRows = nextRows;
    shownCount = pageSize;
    render(false);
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
    loadScriptOnce(DATA_SRC, callback, function() {
      countEl.textContent = '対訳表データの読み込みに失敗しました';
    });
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
      render(true);
    });
  }

  if (showAllButton) {
    showAllButton.addEventListener('click', function() {
      shownCount = matchedRows ? matchedRows.length : 0;
      render(true);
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
