(function() {
  var INDEX_SRC = 'assets/search-index.js';
  var DEBOUNCE_MS = 150;
  var NARROW_VIEWPORT_WIDTH = 860;
  var DEFAULT_PAGE_SIZE_NARROW = 10;
  var DEFAULT_PAGE_SIZE_WIDE = 20;
  var SNIPPET_LENGTH = 95;
  var SNIPPET_LEAD = 30;
  var SNIPPET_TAIL = 65;

  var HTML_ESCAPE_MAP = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    '\'': '&#39;'
  };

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

  /* Default result count: 10 on narrow (phone) viewports, 20 on
     desktop (design review 2026-12-20, P0); the pills below can
     still change it. */
  var pageSize = (window.innerWidth && window.innerWidth <= NARROW_VIEWPORT_WIDTH)
    ? DEFAULT_PAGE_SIZE_NARROW
    : DEFAULT_PAGE_SIZE_WIDE;
  var shownCount = 0;
  var lastHits = null;
  var currentQuery = null;

  // Index loading state: 0 = idle, 1 = loading, 2 = loaded
  var indexState = 0;
  var indexWaiters = [];
  var searchTimer = null;

  function escapeHtml(text) {
    return text.replace(/[&<>"']/g, function(ch) {
      return HTML_ESCAPE_MAP[ch];
    });
  }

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

  /* Escape text, wrapping query terms/phrases in <mark>. */
  function highlightAndEscape(text, query) {
    var patterns = (query.phrases || []).concat(query.terms || [])
      .filter(Boolean)
      .sort(function(a, b) {
        return b.length - a.length;
      });
    if (!patterns.length) {
      return escapeHtml(text);
    }

    var lower = text.toLowerCase();
    var outHtml = '';
    var pos = 0;

    while (pos < text.length) {
      var hitIndex = -1;
      var hitLen = 0;
      for (var k = 0; k < patterns.length; k++) {
        var found = lower.indexOf(patterns[k], pos);
        if (found >= 0 && (hitIndex < 0 || found < hitIndex ||
            (found === hitIndex && patterns[k].length > hitLen))) {
          hitIndex = found;
          hitLen = patterns[k].length;
        }
      }
      if (hitIndex < 0) {
        outHtml += escapeHtml(text.slice(pos));
        break;
      }
      outHtml += escapeHtml(text.slice(pos, hitIndex))
        + '<mark>' + escapeHtml(text.slice(hitIndex, hitIndex + hitLen)) + '</mark>';
      pos = hitIndex + hitLen;
    }

    return outHtml;
  }

  function buildResultHtml(hit, query) {
    var page = hit[1];
    var matchedEntries = hit[2];

    /* Fixed card format (design review 2026-12-20, P0): title,
       one meta line (category / source book / extra heading hits),
       and a snippet of at most ~2 lines with the query terms
       highlighted.  The old format listed up to a dozen matched
       headings and a 220-character snippet, which made results
       five or six lines tall each. */
    var firstTerm = query.terms[0] || query.phrases[0] || '';
    var hitPos = firstTerm ? page.x.toLowerCase().indexOf(firstTerm) : -1;
    var rawSnippet = hitPos < 0
      ? page.x.slice(0, SNIPPET_LENGTH)
      : page.x.slice(Math.max(0, hitPos - SNIPPET_LEAD), hitPos + SNIPPET_TAIL);
    var prefix = hitPos > SNIPPET_LEAD ? '…' : '';
    var suffix = (hitPos >= 0 && hitPos + SNIPPET_TAIL < page.x.length) ? '…' : '';
    var snippet = prefix + rawSnippet.replace(/\s+/g, ' ') + suffix;

    /* Search-term hand-off (design review round 8, 2026-12-23,
       課題3 alternative): the result link carries the searched
       terms as ?q=, before any fragment, so the landing page can
       highlight the matches in its body (see common.js).  Only
       terms and phrases are handed over — section / category
       operators have nothing to highlight. */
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
      + '<div class="snippet">' + highlightAndEscape(snippet, query) + '</div>'
      + '</div>';
  }

  function render() {
    if (!lastHits) {
      resultsContainer.innerHTML = '';
      return;
    }

    shownCount = Math.min(shownCount, lastHits.length);
    var suffix = shownCount < lastHits.length
      ? '（' + shownCount + '件を表示中）'
      : '';
    countEl.textContent = lastHits.length + ' 件' + suffix;

    resultsContainer.innerHTML = lastHits.slice(0, shownCount).map(function(hit) {
      return buildResultHtml(hit, currentQuery);
    }).join('');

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
      countEl.textContent = '';
      render();
      return;
    }

    var hits = [];
    (window.P2RDJ_INDEX || []).forEach(function(page) {
      if (!matchesSection(page, query.section)) {
        return;
      }

      var matchedEntries = null;
      if (query.cats.length) {
        matchedEntries = (page.en || []).filter(function(entry) {
          return (entry.c || []).some(function(cat) {
            return query.cats.indexOf(cat) >= 0;
          });
        });
        var hasPageCategory = (page.pc || []).some(function(cat) {
          return query.cats.indexOf(cat) >= 0;
        });
        if (!matchedEntries.length && !hasPageCategory) {
          return;
        }
        if (!matchedEntries.length) {
          matchedEntries = page.en || [];
        }
      }

      var titleText = (page.t + ' ' + (page.e || '')).toLowerCase();
      var bodyText = page.x.toLowerCase();
      var score = 0;
      var matchedAll = true;

      query.terms.forEach(function(term) {
        if (titleText.indexOf(term) >= 0) {
          score += 10;
        } else if (bodyText.indexOf(term) >= 0) {
          score += 1;
        } else {
          matchedAll = false;
        }
      });

      query.phrases.forEach(function(phrase) {
        if (titleText.indexOf(phrase) >= 0) {
          score += 10;
        } else if (bodyText.indexOf(phrase) >= 0) {
          score += 1;
        } else {
          matchedAll = false;
        }
      });

      if (!matchedAll) {
        return;
      }
      if (query.cats.length) {
        score += 5;
      }
      hits.push([score, page, matchedEntries]);
    });

    hits.sort(function(a, b) {
      return b[0] - a[0] || a[1].t.localeCompare(b[1].t, 'ja');
    });

    lastHits = hits;
    currentQuery = query;
    shownCount = pageSize;
    render();
  }

  /* The full-text index (assets/search-index.js) is large, so it is
     no longer loaded with the page: it is fetched lazily the first
     time the box is focused or a query is typed, and keystrokes are
     debounced so a phone CPU does not rescan the index per character.
     Until the index arrives, the count line reports the loading. */
  function ensureIndex(callback) {
    if (window.P2RDJ_INDEX) {
      if (callback) {
        callback();
      }
      return;
    }
    if (callback) {
      indexWaiters.push(callback);
    }
    if (indexState) {
      return;
    }

    indexState = 1;
    var script = document.createElement('script');
    script.src = INDEX_SRC;
    script.onload = function() {
      indexState = 2;
      var waiters = indexWaiters;
      indexWaiters = [];
      waiters.forEach(function(waiter) {
        waiter();
      });
    };
    script.onerror = function() {
      indexState = 0;
      indexWaiters = [];
      countEl.textContent = '検索索引の読み込みに失敗しました';
    };
    document.head.appendChild(script);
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
      shownCount = lastHits ? lastHits.length : 0;
      render();
    });
  }

  searchInput.addEventListener('focus', function() {
    ensureIndex(null);
  });
  searchInput.addEventListener('input', scheduleSearch);

  var initialQuery = new URLSearchParams(location.search).get('q');
  if (initialQuery) {
    searchInput.value = initialQuery;
    scheduleSearch();
  }
})();
