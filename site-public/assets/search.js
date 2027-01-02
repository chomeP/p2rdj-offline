(function() {
  var utils = window.P2RDJ_UTILS;
  var escapeHtml = utils.escapeHtml;
  var createTextMatcher = utils.createTextMatcher;
  var findNextMatch = utils.findNextMatch;
  var loadScriptOnce = utils.loadScriptOnce;

  var INDEX_SRC = 'assets/search-index.js';
  var DEBOUNCE_MS = 150;
  var NARROW_VIEWPORT_WIDTH = 860;
  var DEFAULT_PAGE_SIZE_NARROW = 10;
  var DEFAULT_PAGE_SIZE_WIDE = 20;
  var SNIPPET_LENGTH = 95;
  var SNIPPET_LEAD = 30;
  var SNIPPET_TAIL = 65;

  var CATEGORY_ALIASES = {
    '呪文': 'spell',
    'spell': 'spell',
    'spells': 'spell',
    '特技': 'feat',
    'feat': 'feat',
    'feats': 'feat',
    '技能': 'skill',
    'skill': 'skill',
    'skills': 'skill',
    'アクション': 'action',
    '活動': 'action',
    'action': 'action',
    'actions': 'action',
    'クラス': 'class',
    'class': 'class',
    'アーキタイプ': 'archetype',
    'archetype': 'archetype',
    '装備': 'equipment',
    'アイテム': 'equipment',
    'equipment': 'equipment',
    'item': 'equipment',
    'items': 'equipment',
    '状態': 'condition',
    'condition': 'condition',
    'conditions': 'condition',
    '特性': 'trait',
    'trait': 'trait',
    'traits': 'trait',
    '祖先': 'ancestry',
    '出自': 'ancestry',
    'ancestry': 'ancestry',
    '来歴': 'background',
    'background': 'background',
    'クリーチャー': 'creature',
    'モンスター': 'creature',
    'creature': 'creature',
    'creatures': 'creature'
  };

  var CATEGORY_LABELS = {
    feat: '特技',
    spell: '呪文',
    skill: '技能',
    skill_action: '技能アクション',
    background: '来歴',
    equipment: '装備・アイテム',
    condition: '状態',
    creature: 'クリーチャー',
    trait: '特性',
    class: 'クラス',
    archetype: 'アーキタイプ',
    ancestry: '祖先・出自'
  };

  var searchInput = document.getElementById('q');
  var resultsContainer = document.getElementById('results');
  var countEl = document.getElementById('count');
  var moreButton = document.getElementById('more');
  var showAllButton = document.getElementById('all');
  var pageSizeButtons = document.querySelectorAll('#pills button[data-n]');

  var pageSize = (window.innerWidth && window.innerWidth <= NARROW_VIEWPORT_WIDTH)
    ? DEFAULT_PAGE_SIZE_NARROW
    : DEFAULT_PAGE_SIZE_WIDE;
  var shownCount = 0;
  var renderedCount = 0;
  var lastHits = null;
  var currentQuery = null;
  var highlightPatterns = [];
  var firstSnippetMatcher = null;
  var searchTimer = null;

  function parseQuery(rawQuery) {
    var section = [];
    var cats = [];
    var terms = [];
    var phrases = [];
    var tokens = rawQuery.match(/"[^"]+"|\S+/g) || [];

    tokens.forEach(function(token) {
      var head = token.charAt(0);
      if (head === ':' || head === '：') {
        token.slice(1).split(/[:：]/).forEach(function(segment) {
          if (segment) {
            section.push(segment.toLowerCase());
          }
        });
      } else if (head === '@' || head === '＠') {
        var key = token.slice(1);
        var category = CATEGORY_ALIASES[key] || CATEGORY_ALIASES[key.toLowerCase()];
        if (category) {
          cats.push(category);
        } else {
          terms.push(key.toLowerCase());
        }
      } else if (token.length > 1 && head === '"' && token.charAt(token.length - 1) === '"') {
        var phrase = token.slice(1, -1).trim().toLowerCase();
        if (phrase) {
          phrases.push(phrase);
        }
      } else {
        terms.push(token.toLowerCase());
      }
    });

    return {
      section: section,
      cats: cats,
      terms: terms,
      phrases: phrases
    };
  }

  function matchesSection(page, section) {
    if (!section.length) {
      return true;
    }
    var segments = page.t.split('/').map(function(segment) {
      return segment.toLowerCase();
    });
    for (var i = 0; i + section.length <= segments.length; i++) {
      var matched = true;
      for (var j = 0; j < section.length; j++) {
        if (segments[i + j] !== section[j]) {
          matched = false;
          break;
        }
      }
      if (matched) {
        return true;
      }
    }
    return false;
  }

  function highlightAndEscape(text, patterns) {
    if (!patterns.length) {
      return escapeHtml(text);
    }

    var lower = text.toLowerCase();
    var outHtml = '';
    var pos = 0;

    while (pos < text.length) {
      var match = findNextMatch(lower, patterns, pos);
      if (!match) {
        outHtml += escapeHtml(text.slice(pos));
        break;
      }
      outHtml += escapeHtml(text.slice(pos, match.index))
        + '<mark>' + escapeHtml(text.slice(match.index, match.index + match.length)) + '</mark>';
      pos = match.index + match.length;
    }

    return outHtml;
  }

  function buildResultHtml(hit, query, snippetMatcher) {
    var page = hit[1];
    var matchedEntries = hit[2];

    var hitPos = snippetMatcher ? snippetMatcher.find(page.x) : -1;
    var rawSnippet = hitPos < 0
      ? page.x.slice(0, SNIPPET_LENGTH)
      : page.x.slice(Math.max(0, hitPos - SNIPPET_LEAD), hitPos + SNIPPET_TAIL);
    var prefix = hitPos > SNIPPET_LEAD ? '…' : '';
    var suffix = (hitPos >= 0 && hitPos + SNIPPET_TAIL < page.x.length) ? '…' : '';
    var snippet = prefix + rawSnippet.replace(/\s+/g, ' ') + suffix;

    // Pass ?q= before any fragment so common.js can highlight matches on arrival.
    var handoffTerms = (query.terms || []).concat(query.phrases || []).join(' ');
    var queryString = handoffTerms ? ('?q=' + encodeURIComponent(handoffTerms)) : '';
    var link = page.u + queryString;
    var title = page.t;
    var meta = [];

    if (matchedEntries && matchedEntries.length) {
      title = matchedEntries[0].n;
      if (matchedEntries[0].a) {
        link = page.u + queryString + '#' + matchedEntries[0].a;
      }
      if (matchedEntries[0].c && CATEGORY_LABELS[matchedEntries[0].c]) {
        meta.push(CATEGORY_LABELS[matchedEntries[0].c]);
      }
      if (matchedEntries.length > 1) {
        meta.push('他' + (matchedEntries.length - 1) + '件の見出しに一致');
      }
    } else if (page.pc && page.pc.length && CATEGORY_LABELS[page.pc[0]]) {
      meta.push(CATEGORY_LABELS[page.pc[0]]);
    }

    if (page.b) {
      meta.push(page.b);
    }

    var metaHtml = meta.length
      ? '<div class="r-meta">' + escapeHtml(meta.join('・')) + '</div>'
      : '';

    return '<div class="result">'
      + '<a href="' + escapeHtml(link) + '">' + escapeHtml(title) + '</a>'
      + metaHtml
      + '<div class="snippet">' + highlightAndEscape(snippet, highlightPatterns) + '</div>'
      + '</div>';
  }

  function render(appendOnly) {
    if (!lastHits) {
      resultsContainer.innerHTML = '';
      renderedCount = 0;
      return;
    }

    shownCount = Math.min(shownCount, lastHits.length);
    var suffix = shownCount < lastHits.length
      ? '（' + shownCount + '件を表示中）'
      : '';
    countEl.textContent = lastHits.length + ' 件' + suffix;

    if (appendOnly && renderedCount > 0 && renderedCount <= shownCount) {
      if (renderedCount < shownCount) {
        var extraHtml = lastHits.slice(renderedCount, shownCount).map(function(hit) {
          return buildResultHtml(hit, currentQuery, firstSnippetMatcher);
        }).join('');
        resultsContainer.insertAdjacentHTML('beforeend', extraHtml);
        renderedCount = shownCount;
      }
    } else {
      resultsContainer.innerHTML = lastHits.slice(0, shownCount).map(function(hit) {
        return buildResultHtml(hit, currentQuery, firstSnippetMatcher);
      }).join('');
      renderedCount = shownCount;
    }

    if (moreButton) {
      moreButton.disabled = shownCount >= lastHits.length;
    }
    if (showAllButton) {
      showAllButton.disabled = shownCount >= lastHits.length;
    }
  }

  function executeSearch() {
    var query = parseQuery(searchInput.value.trim());
    if (!query.section.length && !query.cats.length &&
        !query.terms.length && !query.phrases.length) {
      lastHits = null;
      currentQuery = null;
      highlightPatterns = [];
      firstSnippetMatcher = null;
      countEl.textContent = '';
      render(false);
      return;
    }

    var textMatchers = query.terms.concat(query.phrases).map(createTextMatcher);
    var firstTerm = query.terms[0] || query.phrases[0] || '';
    var snippetMatcher = firstTerm ? textMatchers[0] : null;
    var hasCats = query.cats.length > 0;

    var hits = [];
    var index = window.P2RDJ_INDEX || [];
    for (var i = 0; i < index.length; i++) {
      var page = index[i];
      if (!matchesSection(page, query.section)) {
        continue;
      }

      var matchedEntries = null;
      if (hasCats) {
        matchedEntries = (page.en || []).filter(function(entry) {
          var entryCats = entry.c || [];
          for (var c = 0; c < entryCats.length; c++) {
            if (query.cats.indexOf(entryCats[c]) >= 0) {
              return true;
            }
          }
          return false;
        });
        var pageCats = page.pc || [];
        var hasPageCategory = false;
        for (var pc = 0; pc < pageCats.length; pc++) {
          if (query.cats.indexOf(pageCats[pc]) >= 0) {
            hasPageCategory = true;
            break;
          }
        }
        if (!matchedEntries.length && !hasPageCategory) {
          continue;
        }
        if (!matchedEntries.length) {
          matchedEntries = page.en || [];
        }
      }

      var titleText = page.e ? (page.t + ' ' + page.e) : page.t;
      var bodyText = page.x;
      var score = 0;
      var matchedAll = true;

      for (var m = 0; m < textMatchers.length; m++) {
        var matcher = textMatchers[m];
        if (matcher.test(titleText)) {
          score += 10;
        } else if (matcher.test(bodyText)) {
          score += 1;
        } else {
          matchedAll = false;
          break;
        }
      }

      if (!matchedAll) {
        continue;
      }
      if (hasCats) {
        score += 5;
      }
      hits.push([score, page, matchedEntries]);
    }

    hits.sort(function(a, b) {
      return b[0] - a[0] || a[1].t.localeCompare(b[1].t, 'ja');
    });

    lastHits = hits;
    currentQuery = query;
    highlightPatterns = (query.phrases || []).concat(query.terms || [])
      .filter(Boolean)
      .sort(function(a, b) {
        return b.length - a.length;
      });
    firstSnippetMatcher = snippetMatcher;
    shownCount = pageSize;
    render(false);
  }

  function ensureIndex(callback) {
    if (window.P2RDJ_INDEX) {
      if (callback) {
        callback();
      }
      return;
    }
    loadScriptOnce(INDEX_SRC, callback, function() {
      countEl.textContent = '検索索引の読み込みに失敗しました';
    });
  }

  function scheduleSearch() {
    if (searchTimer) {
      clearTimeout(searchTimer);
    }
    searchTimer = setTimeout(function() {
      if (!searchInput.value.trim()) {
        executeSearch();
        return;
      }
      if (window.P2RDJ_INDEX) {
        executeSearch();
        return;
      }
      countEl.textContent = '検索索引を読み込み中…';
      ensureIndex(function() {
        executeSearch();
      });
    }, DEBOUNCE_MS);
  }

  pageSizeButtons.forEach(function(button) {
    button.classList.toggle('on', parseInt(button.dataset.n, 10) === pageSize);
    button.addEventListener('click', function() {
      pageSize = parseInt(button.dataset.n, 10) || DEFAULT_PAGE_SIZE_WIDE;
      pageSizeButtons.forEach(function(other) {
        other.classList.toggle('on', other === button);
      });
      shownCount = pageSize;
      render(false);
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
      shownCount = lastHits ? lastHits.length : 0;
      render(true);
    });
  }

  searchInput.addEventListener('focus', function() {
    ensureIndex(null);
  });
  searchInput.addEventListener('input', scheduleSearch);

  if (window.innerWidth > NARROW_VIEWPORT_WIDTH) {
    searchInput.focus();
  }

  var initialQuery = new URLSearchParams(location.search).get('q');
  if (initialQuery) {
    searchInput.value = initialQuery;
    scheduleSearch();
  }
})();
