(function() {
  var COLS_STORAGE_KEY = 'p2rdj-idx-cols';
  var SEARCH_DEBOUNCE_MS = 150;
  var INITIAL_CHUNK_SIZE = 100;
  var OFFDOM_CHUNK_SIZE = 300;
  var SUBJECT_DATA_PREFIX = 'assets/subject-data-';
  var AON_LINK_TITLE = 'Archives of Nethys でこのエントリを開く';
  var SRC_SHORT_LABELS = {
    'Player Core': 'PC',
    'Player Core 2': 'PC2',
    'Howl of the Wild': 'HotW',
    'Treasure Vault': 'TV',
    'Battlecry!': 'B!',
    'Impossible Magic': 'IM',
    'GM Core': 'GMC',
    'Monster Core': 'MC'
  };
  var PRICE_IN_GP = { pp: 10, gp: 1, sp: 0.1, cp: 0.01 };
  var RARITY_LABELS = {
    common: '通常',
    uncommon: 'アンコモン',
    rare: 'レア',
    unique: 'ユニーク'
  };
  var SORT_DEFS = {
    feat: { attr: 'data-flv', type: 'num', num: 'data-flv' },
    spell: { attr: 'data-sord', type: 'num', num: 'data-sord' },
    equipment: { attr: 'data-elv', type: 'num', num: 'data-elv' },
    creature: { attr: 'data-kana', type: 'kana', num: 'data-clv' }
  };
  var CAT_ICONS = {
    feat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><g transform="rotate(-14 12 12)"><path d="M6 11V7.6a1.4 1.4 0 0 1 2.8 0V10"/><path d="M8.8 10V6.6a1.4 1.4 0 0 1 2.8 0V10"/><path d="M11.6 10V6.6a1.4 1.4 0 0 1 2.8 0V10"/><path d="M14.4 10V7.6a1.4 1.4 0 0 1 2.8 0V12"/><path d="M17.2 11.4h.9a1.4 1.4 0 0 1 1.4 1.4v1.4c0 3-2 4.8-4.7 5.4V21H8.8v-1.5C6.9 18.8 6 17 6 14.6V11"/><path d="M6 11.4h6a1.6 1.6 0 0 1 1.6 1.6v.3a1.6 1.6 0 0 1-1.6 1.6H8.8"/></g></svg>',
    spell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 20.5L13.5 10.5"/><path d="M10.8 11.2l2 2"/><path d="M16.5 2l1.4 3.8L21.7 7.2l-3.8 1.4-1.4 3.8-1.4-3.8-3.8-1.4 3.8-1.4L16.5 2z" fill="currentColor" stroke="none"/><path d="M7.5 3.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z" fill="currentColor" stroke="none"/><path d="M18.8 13l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2z" fill="currentColor" stroke="none"/></svg>',
    action: '<svg viewBox="-70 -70 1164 1164" fill="currentColor"><path fill-rule="evenodd" d="M516 0L1024 509L509 1024L0 518ZM297 387L406 496L297 605L188 496ZM875 501L516 142L392 266L637 512L386 763L499 876Z"/></svg>',
    background: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><g transform="rotate(-10 12 12)"><path d="M5 4.5C5 3.4 6 2.8 7.5 2.8H19v14.8H7.5C6 17.6 5 18.2 5 19.3V4.5z"/><path d="M5 19.3C5 20.4 6 21 7.5 21H19v-3.4"/><path d="M8.5 3.2v14.4"/><path d="M11.2 7.2h5.2M11.2 10.2h4"/><path d="M7.5 19.3h10.5"/></g></svg>',
    equipment: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="M2.6 10.6l.9 6.2 5.6 3.4 11.3-3.2 1-6.6"/><path d="M2.6 10.6l6.2 2.8 5.1-1.2M16.7 11.5l4.7-1.1"/><path d="M8.8 13.4l.3 6.8"/><path d="M2.6 10.6c.2-4 2.9-5.2 5-3.8 1 .7 1.2 3.4 1.2 6.6"/><path d="M5.4 6.1l11.4-2.5c2.7 0 4.5 3 4.6 6.8"/><path d="M9.4 5.2c1.8.4 2.6 3.3 2.6 7.4l.1 6.8M15.6 3.9c2 .4 2.9 3.3 2.9 7.2l-.6 6.6"/><path d="M13.9 11.1l2.8-.7v3.4l-1.4.8-1.4-.5v-3z"/></svg>',
    condition: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="18.2 2.5 7 12.2 12.2 13.4 5.8 21.5 17.5 11.4 12.4 10.2 18.2 2.5"/></svg>',
    creature: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6.8 8.3C5 6.7 4.5 4.3 5.6 2.6c.9 1.7 2.2 2.7 3.9 3.1"/><path d="M17.2 8.3c1.8-1.6 2.3-4 1.2-5.7-.9 1.7-2.2 2.7-3.9 3.1"/><path d="M6.8 8.3c1.5-.8 3.3-1.2 5.2-1.2s3.7.4 5.2 1.2l1.4 2.5-1.3 3.2c-.7 2.7-2.3 4.8-5.3 5.8-3-1-4.6-3.1-5.3-5.8L5.4 10.8l1.4-2.5z"/><path d="M8.8 11.6l1.9 1M15.2 11.6l-1.9 1"/><path d="M9.3 16.1l1 1.6 1.7-1.3 1.7 1.3 1-1.6"/><path d="M5.6 13.8l-3.3-.6M6.1 15.8l-3.1.9M18.4 13.8l3.3-.6M17.9 15.8l3.1.9"/></svg>',
    trait: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><circle cx="7" cy="7" r="1.5" fill="currentColor" stroke="none"/></svg>'
  };

  var tabs = document.querySelectorAll('.subj-tabs button');
  var secs = document.querySelectorAll('.subj-sec');
  var searchInput = document.getElementById('subj-q');
  if (searchInput) {
    searchInput.placeholder = 'キーワード検索';
  }
  var enCheckbox = document.getElementById('subj-en');
  var enPill = document.getElementById('en-pill');
  if (enCheckbox) {
    enCheckbox.checked = false;
  }
  if (enPill) {
    enPill.hidden = true;
  }
  var toolsEl = document.querySelector('.subj-tools');
  var toolsClearBtn = null;
  if (toolsEl) {
    toolsClearBtn = document.createElement('button');
    toolsClearBtn.type = 'button';
    toolsClearBtn.className = 'subj-clear';
    toolsClearBtn.textContent = '条件全クリア';
    toolsClearBtn.setAttribute('aria-label', '条件をすべてクリア');
    toolsClearBtn.disabled = true;
    toolsEl.appendChild(toolsClearBtn);
  }

  var subjTabsEl = document.querySelector('.subj-tabs');
  tabs.forEach(function(button) {
    var cat = button.dataset.cat || '';
    var rawText = button.textContent.trim();
    var m = rawText.match(/^(.+?)[（(](\d+)[）)]$/);
    var label = m ? m[1] : rawText;
    var icon = CAT_ICONS[cat] || '';
    button.innerHTML =
      (icon ? '<span class="cat-ic" aria-hidden="true">' + icon + '</span>' : '') +
      '<span class="cat-lbl"></span>';
    var lblEl = button.querySelector('.cat-lbl');
    if (lblEl) {
      lblEl.textContent = label;
    }
    button.setAttribute('title', rawText);
  });
  if (subjTabsEl) {
    subjTabsEl.classList.add('tabs-ready');
  }

  var SEC_HELP_TEXTS = {
    feat: {
      lead: [
        '出典ルールブック・特技の種別（複数選択可）と、「詳細条件」（クラス・アーキタイプ・レベル範囲・レアリティ・特性）で絞り込めます。'
      ],
      items: [
        ['収録範囲', 'クラス特技は特性にクラス名を持つ特技と各クラスの特技ページから収録しています。アーキタイプ特技の割り当ては各アーキタイプページに基づきます。'],
        ['表示項目', '前提条件はデータブロックの表記そのまま、利益は本文冒頭の抜粋です。'],
        ['並び替え', '特技名・原語・レベルで切り替えられます（PC は見出しクリック、スマホは並び替えメニュー）。']
      ]
    },
    spell: {
      lead: [
        '出典ルールブック・体系や種別（複数選択可）と、「詳細条件」（ランク範囲〔キャントリップは 0〕・レアリティ・特性・神格）で絞り込めます。'
      ],
      items: [
        ['体系の対応付け', '各呪文の体系表記と書籍の呪文リストページから対応付けています。いずれにも該当しない呪文は「すべて」でのみ表示されます。'],
        ['表示項目', '概要は本文冒頭の抜粋です。'],
        ['並び替え', '呪文名・原語・ランクで切り替えられます（PC は見出しクリック、スマホは並び替えメニュー）。']
      ]
    },
    action: {
      lead: [
        '技能に属するアクションと基本アクションを、所属技能ごとにまとめています。複数の技能で使うアクションは「一般」に収録しています。',
        '技能そのものの説明は目次から参照できます。'
      ]
    },
    background: {
      lead: [
        '出典ルールブックと能力値ブースト（複数選択可）で絞り込めます。',
        '能力値ブーストは各来歴の記述から抽出しており、選択した能力値が候補に含まれる来歴を表示します（自由ブースト分は対象外です）。抽出できなかった 2 件は空欄にしています。'
      ]
    },
    equipment: {
      lead: [
        '出典ルールブック・アイテム分類／細分類（複数選択可）と、「詳細条件」（レベル・価格〔gp 換算〕・レアリティ・特性・武器／防具の詳細・ダメージ種別）で絞り込めます。並び替えはアイテム名・原語・レベル・価格に対応しています。'
      ],
      items: [
        ['分類と細分類', '各書籍の装備章を主根拠に、特性や使用方法で補完しています。武器・防具は「通常／魔法／その他」に細分類でき、錬金アイテムは爆弾・霊薬・毒・道具などに分けられます。'],
        ['基礎武器・防具・盾', '各書籍の装備表から基礎武器 102 件・基礎防具／盾 16 件を収録しています（「通常」で一覧表示、主要スペックを名称下に併記）。武器の分類情報は Archives of Nethys のデータで補完しています（2026-12-20 取得）。'],
        ['冒険用装備', 'Player Core の装備表から 113 件を収録しています（レベル表記なしは 0 レベル、原語名なしは空欄）。'],
        ['絞り込みの注意点', '価格は市価表記があるもののみ表示されます。特性で絞り込むと特性を持たない装備は対象外になり、防具カテゴリは基礎防具・盾のみ対象です。']
      ]
    },
    condition: {
      lead: [
        '状態そのもののエントリ（Player Core 付録の「〜状態」）を収録しています。',
        '状態に関するルール解説は「見出し検索」や「全文検索」から参照できます。'
      ]
    },
    creature: {
      lead: [
        '出典ルールブックと、「詳細条件」（種別・レベル範囲〔不明を含む切替可〕・特性）で絞り込めます。',
        '並び替えはクリーチャー名・原語・レベルで切り替えられます（PC は見出しクリック、スマホは並び替えメニュー）。'
      ]
    },
    trait: {
      lead: [
        '特性そのものの説明エントリを収録しています。キーワード検索と出典ルールブックで絞り込めます。'
      ]
    }
  };

  (function setupHelpToggles() {
    var mainEl = document.querySelector('main');
    if (mainEl) {
      var introP = mainEl.querySelector(':scope > p.muted');
      if (introP) {
        introP.hidden = true;
      }
    }
    secs.forEach(function(secEl) {
      var secKey = secEl.dataset.sec || '';
      var h2 = secEl.querySelector(':scope > h2');
      var ps = Array.prototype.slice.call(secEl.querySelectorAll(':scope > p.muted'));
      var spec = SEC_HELP_TEXTS[secKey];
      if (!h2 || (!ps.length && !spec)) {
        return;
      }
      var helpBody = document.createElement('div');
      helpBody.className = 'sec-help-body';
      helpBody.hidden = true;
      h2.parentNode.insertBefore(helpBody, h2.nextSibling);
      if (spec) {
        ps.forEach(function(p) {
          p.remove();
        });
        (spec.lead || []).forEach(function(text) {
          var p = document.createElement('p');
          p.textContent = text;
          helpBody.appendChild(p);
        });
        if (spec.items && spec.items.length) {
          var ul = document.createElement('ul');
          ul.className = 'sec-help-list';
          spec.items.forEach(function(pair) {
            var li = document.createElement('li');
            var strong = document.createElement('strong');
            strong.textContent = pair[0] + '：';
            li.appendChild(strong);
            li.appendChild(document.createTextNode(pair[1]));
            ul.appendChild(li);
          });
          helpBody.appendChild(ul);
        }
      } else {
        ps.forEach(function(p) {
          helpBody.appendChild(p);
        });
      }
      var titleSpan = document.createElement('span');
      titleSpan.className = 'sec-h2-title';
      titleSpan.textContent = h2.textContent.trim();
      h2.textContent = '';
      h2.classList.add('sec-h2-bar');
      h2.appendChild(titleSpan);
      var secBtn = document.createElement('button');
      secBtn.type = 'button';
      secBtn.className = 'sec-help-btn';
      secBtn.setAttribute('aria-expanded', 'false');
      secBtn.setAttribute('aria-label', titleSpan.textContent + 'の説明を表示');
      secBtn.setAttribute('title', '説明を表示');
      secBtn.textContent = '? 説明';
      h2.appendChild(secBtn);
      secBtn.addEventListener('click', function() {
        var willOpen = helpBody.hidden;
        helpBody.hidden = !willOpen;
        secBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        secBtn.classList.toggle('on', willOpen);
      });
    });
  })();

  (function adjustDefaultColWidths() {
    var overrides = {
      feat: { lv: 7.5, sum: 19.5 },
      spell: { rank: 8, sum: 28 },
      equipment: { lv: 7.5, traits: 28.5 },
      creature: { lv: 7.5, traits: 38.5 }
    };
    Object.keys(overrides).forEach(function(sec) {
      var map = overrides[sec];
      if (window.IDXCOLS && window.IDXCOLS[sec]) {
        window.IDXCOLS[sec].forEach(function(def) {
          if (map[def[0]] !== undefined) {
            def[1] = map[def[0]];
          }
        });
      }
      var secEl = document.querySelector('.subj-sec[data-sec="' + sec + '"]');
      if (!secEl) {
        return;
      }
      Object.keys(map).forEach(function(colKey) {
        var col = secEl.querySelector('col[data-col="' + colKey + '"]');
        if (col && !col.classList.contains('col-off')) {
          col.style.width = map[colKey] + '%';
        }
      });
    });
  })();

  var isInitializing = true;
  var secCache = {};
  var secOrder = [];
  var dirtySecs = {};
  var activeCat = '';
  var appliedQuery = '';
  secs.forEach(function(secEl) {
    var secKey = secEl.dataset.sec;
    if (!secKey) {
      return;
    }
    var box = secEl.querySelector('.filters-box');
    var countEl = box ? box.querySelector('.filters-count') : null;
    if (!box) {
      var tbl = secEl.querySelector('table.idx-table');
      if (tbl) {
        var resBar = document.createElement('div');
        resBar.className = 'idx-result-bar';
        countEl = document.createElement('span');
        countEl.className = 'filters-count';
        countEl.setAttribute('aria-live', 'polite');
        resBar.appendChild(countEl);
        tbl.parentNode.insertBefore(resBar, tbl);
      }
    }
    var tbody = secEl.querySelector('tbody');
    var tableEl = tbody ? tbody.parentNode : null;
    var loadBarEl = null;
    var loadMsgEl = null;
    var loadNumEl = null;
    var loadFillEl = null;
    if (tableEl && tableEl.parentNode) {
      var loadAnchorEl = document.createElement('div');
      loadAnchorEl.className = 'subj-load-anchor';
      loadBarEl = document.createElement('div');
      loadBarEl.className = 'subj-load-bar';
      loadBarEl.setAttribute('role', 'status');
      loadBarEl.setAttribute('aria-live', 'polite');
      loadBarEl.hidden = true;
      loadBarEl.innerHTML =
        '<div class="subj-load-row">' +
          '<span class="subj-load-msg"></span>' +
          '<span class="subj-load-num"></span>' +
        '</div>' +
        '<div class="subj-load-track"><div class="subj-load-fill"></div></div>';
      loadMsgEl = loadBarEl.querySelector('.subj-load-msg');
      loadNumEl = loadBarEl.querySelector('.subj-load-num');
      loadFillEl = loadBarEl.querySelector('.subj-load-fill');
      loadAnchorEl.appendChild(loadBarEl);
      tableEl.parentNode.insertBefore(loadAnchorEl, tableEl);
    }
    var hasInlineRows = !!(tbody && tbody.rows && tbody.rows.length > 0);
    secCache[secKey] = {
      key: secKey,
      el: secEl,
      tbody: tbody,
      box: box,
      toggleBtn: box ? box.querySelector('.filters-toggle') : null,
      countEl: countEl,
      wrapEl: box ? box.querySelector('.active-filters') : null,
      clearBtn: box ? box.querySelector('.filters-clear') : null,
      loadBarEl: loadBarEl,
      loadMsgEl: loadMsgEl,
      loadNumEl: loadNumEl,
      loadFillEl: loadFillEl,
      mobApplyBtn: null,
      mobClearBtn: null,
      items: null,
      parsed: false,
      loaded: hasInlineRows,
      loading: false,
      renderedAll: false,
      needsSort: false,
      hasEngSort: !!secEl.querySelector('th[data-sort="data-engkey"]')
    };
    secOrder.push(secKey);
    dirtySecs[secKey] = true;
    if (!activeCat && secEl.classList.contains('on')) {
      activeCat = secKey;
    }
  });
  if (!activeCat && secOrder.length) {
    activeCat = secOrder[0];
  }

  var featKeys = [];
  var featClass = '';
  var featArch = 'all';
  var spellKeys = [];
  var equipKeys = [];
  var equipSubs = [];
  var equipKinds = [];
  var equipGsubs = [];
  var bgKeys = [];
  var creatureTypes = [];
  var creatureTraits = [];
  var creatureLvMin = null;
  var creatureLvMax = null;
  var creatureLvNone = false;
  var featLvMin = null;
  var featLvMax = null;
  var featTraits = [];
  var spellRankMin = null;
  var spellRankMax = null;
  var spellTraits = [];
  var equipLvMin = null;
  var equipLvMax = null;
  var equipPriceMin = null;
  var equipPriceMax = null;
  var equipPriceUnit = 'gp';
  var featRarities = [];
  var spellRarities = [];
  var equipRarities = [];
  var equipTraits = [];
  var spellDeities = [];
  var weaponCats = [];
  var weaponTypes = [];
  var weaponHands = [];
  var weaponGroups = [];
  var armorCats = [];
  var weaponDmgs = [];
  var sourceFilters = {};
  var secAvailBooks = {};
  var allSourceBooks = [];
  var srcBar = null;
  var srcChipsWrap = null;
  var srcAllBtn = null;
  var srcBookButtons = {};
  var subBars = {};

  function getSourceList(sec) {
    var key = sec || activeCat;
    if (!key) {
      return [];
    }
    if (!sourceFilters[key]) {
      sourceFilters[key] = [];
    }
    return sourceFilters[key];
  }

  function createFoldBar(titleText, regionLabel, extraClass) {
    var bar = document.createElement('div');
    bar.className = 'fold-bar' + (extraClass ? (' ' + extraClass) : '');
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', regionLabel || titleText);

    var foldBtn = document.createElement('button');
    foldBtn.type = 'button';
    foldBtn.className = 'fold-btn';
    foldBtn.innerHTML =
      '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true">' +
      '<line x1="3.5" y1="8" x2="12.5" y2="8"/>' +
      '<line class="fold-v" x1="8" y1="3.5" x2="8" y2="12.5"/>' +
      '</svg>';

    var labelBtn = document.createElement('button');
    labelBtn.type = 'button';
    labelBtn.className = 'fold-label';
    labelBtn.hidden = true;
    var titleSpan = document.createElement('span');
    titleSpan.className = 'fold-title';
    titleSpan.textContent = titleText;
    var summarySpan = document.createElement('span');
    summarySpan.className = 'fold-summary';
    summarySpan.hidden = true;
    labelBtn.appendChild(titleSpan);
    labelBtn.appendChild(summarySpan);

    var body = document.createElement('div');
    body.className = 'fold-body';

    bar.appendChild(foldBtn);
    bar.appendChild(labelBtn);
    bar.appendChild(body);

    var folded = false;
    function setFolded(next) {
      folded = !!next;
      bar.classList.toggle('folded', folded);
      foldBtn.setAttribute('aria-expanded', folded ? 'false' : 'true');
      var foldTitle = folded ? (titleText + 'を展開') : (titleText + 'を折りたたむ');
      foldBtn.setAttribute('title', foldTitle);
      foldBtn.setAttribute('aria-label', foldTitle);
      labelBtn.hidden = !folded;
      body.hidden = folded;
    }

    foldBtn.addEventListener('click', function() {
      setFolded(!folded);
    });
    labelBtn.addEventListener('click', function() {
      setFolded(false);
    });
    setFolded(false);

    return {
      el: bar,
      body: body,
      setFolded: setFolded,
      isFolded: function() { return folded; },
      setSummary: function(text) {
        if (text) {
          summarySpan.textContent = text;
          summarySpan.hidden = false;
        } else {
          summarySpan.textContent = '';
          summarySpan.hidden = true;
        }
      }
    };
  }

  function registerSourceBook(name) {
    if (!name) {
      return;
    }
    if (allSourceBooks.indexOf(name) < 0) {
      allSourceBooks.push(name);
      if (srcChipsWrap && !srcBookButtons[name]) {
        appendSourceBookButton(name);
      }
    }
  }

  function appendSourceBookButton(name) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'src-chip';
    btn.dataset.srcVal = name;
    var fullSpan = document.createElement('span');
    fullSpan.className = 'src-lbl-full';
    fullSpan.textContent = name;
    var shortSpan = document.createElement('span');
    shortSpan.className = 'src-lbl-short';
    shortSpan.setAttribute('aria-hidden', 'true');
    shortSpan.textContent = SRC_SHORT_LABELS[name] || name;
    btn.appendChild(fullSpan);
    btn.appendChild(shortSpan);
    btn.setAttribute('aria-label', name);
    btn.setAttribute('aria-pressed', 'false');
    btn.addEventListener('click', function() {
      if (btn.disabled) {
        return;
      }
      toggleVal(getSourceList(activeCat), name);
      syncSrcBar(activeCat);
      apply(activeCat);
      saveHash();
    });
    srcChipsWrap.appendChild(btn);
    srcBookButtons[name] = btn;
  }

  function syncSrcBar(sec) {
    if (!srcBar) {
      return;
    }
    var targetSec = sec || activeCat;
    var avail = targetSec ? secAvailBooks[targetSec] : null;
    var selList = targetSec ? getSourceList(targetSec) : [];
    var hasSel = selList.length > 0;
    if (srcAllBtn) {
      srcAllBtn.classList.toggle('on', !hasSel);
      srcAllBtn.setAttribute('aria-pressed', !hasSel ? 'true' : 'false');
    }
    allSourceBooks.forEach(function(name) {
      var btn = srcBookButtons[name];
      if (!btn) {
        return;
      }
      var isAvail = !!(avail && avail[name]);
      var isSel = isAvail && selList.indexOf(name) >= 0;
      btn.disabled = !isAvail;
      btn.classList.toggle('src-unavail', !isAvail);
      btn.classList.toggle('on', isSel);
      btn.setAttribute('aria-pressed', isSel ? 'true' : 'false');
      if (!isAvail) {
        btn.title = !avail
          ? (name + '（読み込み中）')
          : (name + '（このカテゴリには収録なし）');
      } else {
        btn.removeAttribute('title');
      }
    });
    srcBar.setSummary(
      hasSel
        ? (selList.length === 1
          ? selList[0]
          : (selList[0] + ' ほか' + (selList.length - 1) + '冊'))
        : ''
    );
  }

  function mountSrcBar(sec) {
    if (!srcBar) {
      return;
    }
    var info = sec ? secCache[sec] : null;
    if (!info || !info.el) {
      return;
    }
    syncSrcBar(sec);
    var h2 = info.el.querySelector(':scope > h2');
    var helpBody = info.el.querySelector(':scope > .sec-help-body');
    var anchor = helpBody || h2;
    if (anchor) {
      anchor.parentNode.insertBefore(srcBar.el, anchor.nextSibling);
    } else {
      info.el.insertBefore(srcBar.el, info.el.firstChild);
    }
  }

  (function initGlobalSourceBar() {
    var tocTree = window.P2RDJ_TOC_TREE;
    if (tocTree && tocTree.d) {
      var seq = tocTree.o || tocTree.d.map(function(_, idx) { return ['d', idx]; });
      seq.forEach(function(entry) {
        if (entry[0] === 'd' && tocTree.d[entry[1]]) {
          registerSourceBook(tocTree.d[entry[1]][0]);
        }
      });
    }

    document.querySelectorAll('.combo[data-combo="src"][data-sec]').forEach(function(el) {
      var sec = el.getAttribute('data-sec');
      if (!secAvailBooks[sec]) {
        secAvailBooks[sec] = {};
      }
      el.querySelectorAll('input[type=checkbox]').forEach(function(box) {
        var val = box.value;
        if (val) {
          secAvailBooks[sec][val] = true;
          registerSourceBook(val);
        }
      });
      var line = el.closest ? el.closest('.cfilter-line') : null;
      if (line) {
        line.hidden = true;
        line.classList.add('src-migrated-line');
      }
    });

    secs.forEach(function(secEl) {
      var box = secEl.querySelector('.filters-box');
      if (!box) {
        return;
      }
      var panel = box.querySelector('.filters-panel');
      if (!panel) {
        return;
      }
      var remainingLines = Array.prototype.filter.call(
        panel.querySelectorAll('.cfilter-line'),
        function(line) { return !line.classList.contains('src-migrated-line'); }
      );
      if (remainingLines.length === 0) {
        box.classList.add('filters-box-empty');
      }
    });

    srcBar = createFoldBar('出典ルールブック', '出典ルールブック絞り込み', 'src-bar');
    srcChipsWrap = document.createElement('div');
    srcChipsWrap.className = 'src-chips';

    srcAllBtn = document.createElement('button');
    srcAllBtn.type = 'button';
    srcAllBtn.className = 'src-chip src-all on';
    srcAllBtn.textContent = 'すべて';
    srcAllBtn.title = 'すべての出典ルールブックを対象にする';
    srcAllBtn.setAttribute('aria-pressed', 'true');
    srcAllBtn.addEventListener('click', function() {
      var selList = getSourceList(activeCat);
      if (!selList.length) {
        return;
      }
      selList.length = 0;
      syncSrcBar(activeCat);
      apply(activeCat);
      saveHash();
    });
    srcChipsWrap.appendChild(srcAllBtn);

    allSourceBooks.forEach(appendSourceBookButton);
    srcBar.body.appendChild(srcChipsWrap);
  })();

  function toggleVal(arr, value) {
    var index = arr.indexOf(value);
    if (index >= 0) {
      arr.splice(index, 1);
    } else {
      arr.push(value);
    }
  }

  function summarizeLabels(labels, unit) {
    if (!labels.length) {
      return '';
    }
    if (labels.length === 1) {
      return labels[0];
    }
    return labels[0] + ' ほか' + (labels.length - 1) + (unit || '件');
  }

  function parseCsvKeys(csv) {
    if (!csv || csv === 'all') {
      return [];
    }
    return csv.split(',').filter(function(item) {
      return item && item !== 'all';
    });
  }

  function debounce(fn, ms) {
    var timer = null;
    return function() {
      clearTimeout(timer);
      timer = setTimeout(fn, ms);
    };
  }

  function inRange(value, minVal, maxVal) {
    if (minVal === null && maxVal === null) {
      return true;
    }
    if (value === null || isNaN(value)) {
      return false;
    }
    if (minVal !== null && value < minVal) {
      return false;
    }
    if (maxVal !== null && value > maxVal) {
      return false;
    }
    return true;
  }

  function fmtNum(value) {
    return (Math.round(value * 100) / 100).toString();
  }

  var renderToken = 0;
  var pendingRafId = 0;
  var pendingTimerId = 0;
  var busySec = '';
  var parserTbody = document.createElement('table').appendChild(document.createElement('tbody'));

  function cancelPendingRender() {
    renderToken++;
    if (pendingRafId && window.cancelAnimationFrame) {
      window.cancelAnimationFrame(pendingRafId);
      pendingRafId = 0;
    }
    if (pendingTimerId) {
      clearTimeout(pendingTimerId);
      pendingTimerId = 0;
    }
    if (busySec) {
      setBusyState(busySec, false);
    }
  }

  function setBusyState(sec, isBusy, allowSearch) {
    var info = sec ? secCache[sec] : null;
    if (isBusy) {
      if (busySec && busySec !== sec) {
        setBusyState(busySec, false);
      }
      busySec = sec;
      document.body.classList.add('subj-busy');
      document.body.classList.toggle('subj-busy-search-ok', !!allowSearch);
      if (info) {
        info.el.setAttribute('aria-busy', 'true');
        if (info.loadBarEl) {
          info.loadBarEl.hidden = false;
        }
      }
      return;
    }
    if (info) {
      info.el.removeAttribute('aria-busy');
      if (info.loadBarEl) {
        info.loadBarEl.hidden = true;
        info.loadBarEl.classList.remove('is-indet');
      }
    }
    if (!sec || busySec === sec) {
      busySec = '';
      document.body.classList.remove('subj-busy', 'subj-busy-search-ok');
    }
  }

  function updateLoadProgress(info, msg, done, total, indet) {
    if (!info || !info.loadBarEl) {
      return;
    }
    info.loadBarEl.classList.toggle('is-indet', !!indet);
    if (info.loadMsgEl) {
      info.loadMsgEl.textContent = msg;
    }
    if (info.loadNumEl) {
      info.loadNumEl.textContent = indet
        ? ''
        : (done.toLocaleString() + ' / ' + total.toLocaleString() + '件');
    }
    if (info.loadFillEl) {
      var pct = indet ? 35 : (total > 0 ? Math.min(100, Math.round(done * 100 / total)) : 100);
      info.loadFillEl.style.width = pct + '%';
    }
  }

  function scheduleNextFrame(fn) {
    if (window.requestAnimationFrame) {
      pendingRafId = window.requestAnimationFrame(function() {
        pendingRafId = 0;
        fn();
      });
    } else {
      pendingTimerId = setTimeout(function() {
        pendingTimerId = 0;
        fn();
      }, 16);
    }
  }

  function setCat(cat) {
    var exists = false;
    tabs.forEach(function(tab) {
      if (tab.dataset.cat === cat) {
        exists = true;
      }
    });
    if (!exists) {
      if (!tabs.length) {
        return;
      }
      cat = tabs[0].dataset.cat;
    }
    var prevCat = activeCat;
    cancelPendingRender();
    // Detach heavy inactive tables so returning renders Frame 1 without a full-table relayout stall.
    if (prevCat && prevCat !== cat) {
      var prevInfo = secCache[prevCat];
      if (prevInfo && prevInfo.tbody && prevInfo.items && prevInfo.items.length > INITIAL_CHUNK_SIZE) {
        prevInfo.tbody.textContent = '';
        prevInfo.renderedAll = false;
        dirtySecs[prevCat] = true;
      }
    }
    tabs.forEach(function(tab) {
      tab.classList.toggle('on', tab.dataset.cat === cat);
    });
    secs.forEach(function(sec) {
      sec.classList.toggle('on', sec.dataset.sec === cat);
    });
    activeCat = cat;
    mountSrcBar(cat);
    closeMobileFilterSheet();
    updateToolsClearBtn();
    if (!isInitializing && (dirtySecs[cat] || (secCache[cat] && !secCache[cat].renderedAll))) {
      applySection(cat);
    }
  }

  tabs.forEach(function(button) {
    button.addEventListener('click', function() {
      setCat(button.dataset.cat);
      saveHash();
    });
  });

  var featButtons = document.querySelectorAll('.feat-tabs button');
  var featClassButtons = Array.prototype.slice.call(
    document.querySelectorAll('.feat-tabs button[data-fcls]')
  );
  var clsBtn = null;
  var clsPanel = null;
  var clsOpts = [];
  var clsQuery = null;

  (function migrateFeatClassAndArchToFilters() {
    var featFilters = document.querySelector('.feat-filters');
    if (!featFilters) {
      return;
    }
    if (featClassButtons.length) {
      var line = document.createElement('div');
      line.className = 'cfilter-line';
      var nameSpan = document.createElement('span');
      nameSpan.className = 'cfilter-name';
      nameSpan.textContent = 'クラス';
      var combo = document.createElement('span');
      combo.className = 'combo cls-combo';
      clsBtn = document.createElement('button');
      clsBtn.type = 'button';
      clsBtn.className = 'combo-btn';
      clsBtn.setAttribute('aria-haspopup', 'true');
      clsBtn.setAttribute('aria-expanded', 'false');
      clsBtn.textContent = 'すべてのクラス ▾';
      clsPanel = document.createElement('span');
      clsPanel.className = 'combo-panel';
      clsPanel.hidden = true;
      var searchWrap = document.createElement('span');
      searchWrap.className = 'combo-search';
      clsQuery = document.createElement('input');
      clsQuery.type = 'search';
      clsQuery.className = 'cls-q';
      clsQuery.placeholder = 'クラス名で絞り込み';
      clsQuery.setAttribute('aria-label', 'クラス名で絞り込み');
      searchWrap.appendChild(clsQuery);
      clsPanel.appendChild(searchWrap);

      function addClsOpt(val, label) {
        var opt = document.createElement('button');
        opt.type = 'button';
        opt.className = 'combo-opt arch-opt cls-opt' + (val === '' ? ' on' : '');
        opt.dataset.clsVal = val;
        var nm = document.createElement('span');
        nm.className = 'arch-name';
        nm.textContent = label;
        opt.appendChild(nm);
        clsPanel.appendChild(opt);
        clsOpts.push(opt);
      }

      addClsOpt('', 'すべて');
      featClassButtons.forEach(function(btn) {
        btn.classList.add('feat-cls-migrated');
        addClsOpt(btn.dataset.fcls || '', btn.textContent.trim());
      });
      combo.appendChild(clsBtn);
      combo.appendChild(clsPanel);
      line.appendChild(nameSpan);
      line.appendChild(combo);
      featFilters.insertBefore(line, featFilters.firstChild);
    }

    var archRowEl = document.querySelector('.feat-archrow');
    var archComboEl = archRowEl ? archRowEl.querySelector('.arch-combo') : null;
    if (archComboEl) {
      var archLine = document.createElement('div');
      archLine.className = 'cfilter-line';
      var archName = document.createElement('span');
      archName.className = 'cfilter-name';
      archName.textContent = 'アーキタイプ';
      archLine.appendChild(archName);
      archLine.appendChild(archComboEl);
      var firstLine = featFilters.firstChild;
      if (firstLine && firstLine.nextSibling) {
        featFilters.insertBefore(archLine, firstLine.nextSibling);
      } else {
        featFilters.appendChild(archLine);
      }
      archRowEl.hidden = true;
      archRowEl.style.display = 'none';
    }
  })();

  function markFeat() {
    var activeLabels = [];
    featButtons.forEach(function(button) {
      if (button.classList.contains('feat-cls-migrated')) {
        button.classList.toggle('on', !!featClass && button.dataset.fcls === featClass);
        return;
      }
      var ftab = button.dataset.ftab || 'all';
      var isOn = !featClass && (ftab === 'all' ? !featKeys.length : featKeys.indexOf(ftab) >= 0);
      button.classList.toggle('on', !!isOn);
      button.setAttribute('aria-pressed', isOn ? 'true' : 'false');
      if (isOn && ftab !== 'all') {
        activeLabels.push(button.textContent.trim());
      }
    });
    if (clsBtn) {
      clsBtn.textContent = (featClass ? featClass : 'すべてのクラス') + ' ▾';
      clsBtn.classList.toggle('on', !!featClass);
    }
    clsOpts.forEach(function(opt) {
      opt.classList.toggle('on', (opt.dataset.clsVal || '') === featClass);
    });
    if (subBars.feat) {
      subBars.feat.setSummary(
        featClass ? ('クラス: ' + featClass) : summarizeLabels(activeLabels, '件')
      );
    }
  }

  function setFeat(keys, cls) {
    featKeys = Array.isArray(keys)
      ? keys.filter(function(k) { return k && k !== 'all'; })
      : parseCsvKeys(keys);
    featClass = cls || '';
    if (featClass || featKeys.indexOf('archetype') < 0) {
      featArch = 'all';
    }
    markFeat();
    markFarch();
    apply('feat');
  }

  if (clsBtn && clsPanel) {
    clsBtn.addEventListener('click', function() {
      var willOpen = clsPanel.hidden;
      document.querySelectorAll('.combo-panel').forEach(function(panel) {
        panel.hidden = true;
      });
      document.querySelectorAll('.combo-btn').forEach(function(btn) {
        btn.setAttribute('aria-expanded', 'false');
      });
      if (willOpen) {
        if (clsQuery) {
          clsQuery.value = '';
        }
        clsOpts.forEach(function(opt) {
          opt.style.display = '';
        });
      }
      clsPanel.hidden = !willOpen;
      clsBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    });
  }

  clsOpts.forEach(function(opt) {
    opt.addEventListener('click', function() {
      setFeat('all', opt.dataset.clsVal || '');
      saveHash();
      if (clsPanel) {
        clsPanel.hidden = true;
      }
      if (clsBtn) {
        clsBtn.setAttribute('aria-expanded', 'false');
      }
    });
  });

  if (clsQuery) {
    clsQuery.addEventListener('input', function() {
      var value = clsQuery.value.trim();
      clsOpts.forEach(function(opt) {
        if (!opt.dataset.clsVal) {
          opt.style.display = '';
          return;
        }
        var nameEl = opt.querySelector('.arch-name');
        opt.style.display = (!value || (nameEl && nameEl.textContent.indexOf(value) >= 0))
          ? ''
          : 'none';
      });
    });
    clsQuery.addEventListener('keydown', function(event) {
      if (event.key === 'Enter') {
        event.preventDefault();
      }
    });
  }

  featButtons.forEach(function(button) {
    button.addEventListener('click', function() {
      if (button.dataset.fcls) {
        setFeat([], button.dataset.fcls);
      } else {
        var ftab = button.dataset.ftab || 'all';
        if (ftab === 'all') {
          if (!featKeys.length && !featClass) {
            return;
          }
          setFeat([], '');
        } else {
          if (featClass) {
            featClass = '';
            featKeys = [ftab];
          } else {
            toggleVal(featKeys, ftab);
          }
          if (featKeys.indexOf('archetype') < 0) {
            featArch = 'all';
          }
          markFeat();
          markFarch();
          apply('feat');
        }
      }
      saveHash();
    });
  });

  var archCombo = document.querySelector('.arch-combo');
  var archBtn = archCombo ? archCombo.querySelector('.combo-btn') : null;
  var archPanel = archCombo ? archCombo.querySelector('.combo-panel') : null;
  var archOpts = archCombo
    ? Array.prototype.slice.call(archCombo.querySelectorAll('.arch-opt'))
    : [];
  var archQuery = archCombo ? archCombo.querySelector('.arch-q') : null;

  function markFarch() {
    var label = 'すべて';
    var countText = '';
    archOpts.forEach(function(opt) {
      var isOn = (opt.dataset.farch || 'all') === featArch;
      opt.classList.toggle('on', isOn);
      if (isOn) {
        var nameEl = opt.querySelector('.arch-name');
        var countEl = opt.querySelector('.cnt');
        if (nameEl) {
          label = nameEl.textContent;
        }
        if (countEl) {
          countText = countEl.textContent;
        }
      }
    });
    if (archBtn) {
      archBtn.textContent = (featArch === 'all' ? 'すべてのアーキタイプ' : label) +
        (countText ? '（' + countText + '）' : '') + ' ▾';
      archBtn.classList.toggle('on', featArch !== 'all');
    }
  }

  if (archBtn && archPanel) {
    archBtn.addEventListener('click', function() {
      var willOpen = archPanel.hidden;
      document.querySelectorAll('.combo-panel').forEach(function(panel) {
        panel.hidden = true;
      });
      document.querySelectorAll('.combo-btn').forEach(function(btn) {
        btn.setAttribute('aria-expanded', 'false');
      });
      if (willOpen) {
        if (archQuery) {
          archQuery.value = '';
        }
        archOpts.forEach(function(opt) {
          opt.style.display = '';
        });
      }
      archPanel.hidden = !willOpen;
      archBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    });
  }

  archOpts.forEach(function(opt) {
    opt.addEventListener('click', function() {
      featArch = opt.dataset.farch || 'all';
      if (featArch !== 'all') {
        if (featKeys.indexOf('archetype') < 0) {
          featKeys.push('archetype');
        }
        featClass = '';
      }
      markFeat();
      markFarch();
      apply('feat');
      saveHash();
      if (archPanel) {
        archPanel.hidden = true;
      }
      if (archBtn) {
        archBtn.setAttribute('aria-expanded', 'false');
      }
    });
  });

  if (archQuery) {
    archQuery.addEventListener('input', function() {
      var value = archQuery.value.trim();
      archOpts.forEach(function(opt) {
        if (opt.dataset.farch === 'all') {
          opt.style.display = '';
          return;
        }
        var nameEl = opt.querySelector('.arch-name');
        opt.style.display = (!value || (nameEl && nameEl.textContent.indexOf(value) >= 0))
          ? ''
          : 'none';
      });
    });
    archQuery.addEventListener('keydown', function(event) {
      if (event.key === 'Enter') {
        event.preventDefault();
      }
    });
  }

  var spellButtons = document.querySelectorAll('.spell-tabs button');

  function markSpell() {
    var activeLabels = [];
    spellButtons.forEach(function(button) {
      var stab = button.dataset.stab || 'all';
      var isOn = stab === 'all' ? !spellKeys.length : spellKeys.indexOf(stab) >= 0;
      button.classList.toggle('on', isOn);
      button.setAttribute('aria-pressed', isOn ? 'true' : 'false');
      if (isOn && stab !== 'all') {
        activeLabels.push(button.textContent.trim());
      }
    });
    if (subBars.spell) {
      subBars.spell.setSummary(summarizeLabels(activeLabels, '件'));
    }
  }

  spellButtons.forEach(function(button) {
    button.addEventListener('click', function() {
      var stab = button.dataset.stab || 'all';
      if (stab === 'all') {
        if (!spellKeys.length) {
          return;
        }
        spellKeys.length = 0;
      } else {
        toggleVal(spellKeys, stab);
      }
      markSpell();
      apply('spell');
      saveHash();
    });
  });

  var equipButtons = document.querySelectorAll('.equip-tabs button');
  var equipSubButtons = document.querySelectorAll('.equip-subtabs button');
  var equipSubRow = document.querySelector('.equip-subtabs');
  var equipKindButtons = document.querySelectorAll('.equip-kindtabs button');
  var equipKindRow = document.querySelector('.equip-kindtabs');
  var equipGsubButtons = document.querySelectorAll('.equip-gsubtabs button');
  var equipGsubRow = document.querySelector('.equip-gsubtabs');
  var equipSubSlotEmpty = null;

  (function buildEquipSubSlot() {
    var equipTabsEl = document.querySelector('.equip-tabs');
    if (!equipTabsEl || (!equipSubRow && !equipKindRow && !equipGsubRow)) {
      return;
    }
    var slot = document.createElement('div');
    slot.className = 'equip-subslot';
    equipSubSlotEmpty = document.createElement('span');
    equipSubSlotEmpty.className = 'equip-subslot-empty';
    equipSubSlotEmpty.textContent = '細分類（武器・防具・魔法・錬金タブで表示）';
    slot.appendChild(equipSubSlotEmpty);
    if (equipKindRow) {
      slot.appendChild(equipKindRow);
    }
    if (equipSubRow) {
      slot.appendChild(equipSubRow);
    }
    if (equipGsubRow) {
      slot.appendChild(equipGsubRow);
    }
    equipTabsEl.parentNode.insertBefore(slot, equipTabsEl.nextSibling);
  })();

  var kindCountsCache = null;
  var gsubCountsCache = null;

  function getKindCounts() {
    var equipInfo = secCache['equipment'];
    if (!equipInfo || !equipInfo.loaded) {
      return {
        weapon: { all: 0, normal: 0, magic: 0, other: 0 },
        armor: { all: 0, normal: 0, magic: 0, other: 0 }
      };
    }
    if (kindCountsCache) {
      return kindCountsCache;
    }
    ensureSectionParsed(equipInfo);
    kindCountsCache = {
      weapon: { all: 0, normal: 0, magic: 0, other: 0 },
      armor: { all: 0, normal: 0, magic: 0, other: 0 }
    };
    var items = equipInfo.items || [];
    for (var i = 0; i < items.length; i++) {
      var meta = items[i];
      var bucket = kindCountsCache[meta.etabs];
      if (!bucket) {
        continue;
      }
      bucket.all++;
      if (meta.ekind === 'normal' || meta.ekind === 'magic' || meta.ekind === 'other') {
        bucket[meta.ekind]++;
      }
    }
    return kindCountsCache;
  }

  function getGsubCounts() {
    var equipInfo = secCache['equipment'];
    if (!equipInfo || !equipInfo.loaded) {
      return { all: 0 };
    }
    if (gsubCountsCache) {
      return gsubCountsCache;
    }
    ensureSectionParsed(equipInfo);
    gsubCountsCache = { all: 0 };
    var items = equipInfo.items || [];
    for (var i = 0; i < items.length; i++) {
      var meta = items[i];
      if (meta.etabs !== 'alchemy') {
        continue;
      }
      gsubCountsCache.all++;
      var g = meta.gsub || 'plain';
      gsubCountsCache[g] = (gsubCountsCache[g] || 0) + 1;
    }
    return gsubCountsCache;
  }

  function isEquipOnlyMagic() {
    return equipKeys.length === 1 && equipKeys[0] === 'magic';
  }

  function isEquipOnlyWeaponArmor() {
    return equipKeys.length > 0 && equipKeys.every(function(k) {
      return k === 'weapon' || k === 'armor';
    });
  }

  function isEquipOnlyAlchemy() {
    return equipKeys.length === 1 && equipKeys[0] === 'alchemy';
  }

  function updateEquipSubSummary() {
    if (!subBars.equipment) {
      return;
    }
    if (!equipKeys.length) {
      subBars.equipment.setSummary('');
      return;
    }
    var mainLabels = [];
    equipButtons.forEach(function(btn) {
      if (btn.dataset.etab && equipKeys.indexOf(btn.dataset.etab) >= 0) {
        mainLabels.push(btn.textContent.trim());
      }
    });
    var subLabels = [];
    if (isEquipOnlyMagic() && equipSubs.length) {
      equipSubButtons.forEach(function(btn) {
        if (btn.dataset.esub && equipSubs.indexOf(btn.dataset.esub) >= 0) {
          subLabels.push(btn.textContent.trim());
        }
      });
    } else if (isEquipOnlyWeaponArmor() && equipKinds.length) {
      equipKindButtons.forEach(function(btn) {
        if (btn.dataset.ekind && equipKinds.indexOf(btn.dataset.ekind) >= 0) {
          subLabels.push(btn.textContent.replace(/（[^）]*）\s*$/, '').trim());
        }
      });
    } else if (isEquipOnlyAlchemy() && equipGsubs.length) {
      equipGsubButtons.forEach(function(btn) {
        if (btn.dataset.gsub && equipGsubs.indexOf(btn.dataset.gsub) >= 0) {
          subLabels.push(btn.textContent.replace(/（[^）]*）\s*$/, '').trim());
        }
      });
    }
    var mainText = summarizeLabels(mainLabels, '件');
    var subText = summarizeLabels(subLabels, '件');
    subBars.equipment.setSummary(subText ? (mainText + ' / ' + subText) : mainText);
  }

  function markKind() {
    equipKindButtons.forEach(function(button) {
      var ek = button.dataset.ekind || 'all';
      var isOn = ek === 'all' ? !equipKinds.length : equipKinds.indexOf(ek) >= 0;
      button.classList.toggle('on', isOn);
      button.setAttribute('aria-pressed', isOn ? 'true' : 'false');
    });
    if (!equipKindRow) {
      updateEquipSubSummary();
      return;
    }
    var showKind = isEquipOnlyWeaponArmor();
    equipKindRow.style.display = showKind ? '' : 'none';
    if (!showKind) {
      updateEquipSubSummary();
      return;
    }

    var allCounts = getKindCounts();
    var counts = { all: 0, normal: 0, magic: 0, other: 0 };
    equipKeys.forEach(function(key) {
      var bucket = allCounts[key];
      if (!bucket) {
        return;
      }
      counts.all += bucket.all || 0;
      counts.normal += bucket.normal || 0;
      counts.magic += bucket.magic || 0;
      counts.other += bucket.other || 0;
    });
    equipKindRow.querySelectorAll('[data-ekind-n]').forEach(function(span) {
      span.textContent = counts[span.dataset.ekindN] || 0;
    });
    updateEquipSubSummary();
  }

  function markGsub() {
    equipGsubButtons.forEach(function(button) {
      var gs = button.dataset.gsub || 'all';
      var isOn = gs === 'all' ? !equipGsubs.length : equipGsubs.indexOf(gs) >= 0;
      button.classList.toggle('on', isOn);
      button.setAttribute('aria-pressed', isOn ? 'true' : 'false');
    });
    if (!equipGsubRow) {
      updateEquipSubSummary();
      return;
    }

    var showGsub = isEquipOnlyAlchemy();
    equipGsubRow.style.display = showGsub ? '' : 'none';
    if (!showGsub) {
      updateEquipSubSummary();
      return;
    }
    var counts = getGsubCounts();
    equipGsubRow.querySelectorAll('[data-gsub-n]').forEach(function(span) {
      span.textContent = counts[span.dataset.gsubN] || 0;
    });
    updateEquipSubSummary();
  }

  function markEquip() {
    var equipSec = document.querySelector('.subj-sec[data-sec="equipment"]');
    var showMagic = isEquipOnlyMagic();
    var showKind = isEquipOnlyWeaponArmor();
    var showAlchemy = isEquipOnlyAlchemy();
    if (equipSec) {
      equipSec.dataset.etabNow = showMagic ? 'magic' : (equipKeys.length === 1 ? equipKeys[0] : 'all');
    }
    equipButtons.forEach(function(button) {
      var etab = button.dataset.etab || 'all';
      var isOn = etab === 'all' ? !equipKeys.length : equipKeys.indexOf(etab) >= 0;
      button.classList.toggle('on', isOn);
      button.setAttribute('aria-pressed', isOn ? 'true' : 'false');
    });
    equipSubButtons.forEach(function(button) {
      var esub = button.dataset.esub || 'all';
      var isOn = esub === 'all' ? !equipSubs.length : equipSubs.indexOf(esub) >= 0;
      button.classList.toggle('on', isOn);
      button.setAttribute('aria-pressed', isOn ? 'true' : 'false');
    });
    if (equipSubRow) {
      equipSubRow.style.display = showMagic ? '' : 'none';
    }
    if (equipSubSlotEmpty) {
      equipSubSlotEmpty.hidden = showMagic || showKind || showAlchemy;
    }
    markKind();
    markGsub();
  }

  equipButtons.forEach(function(button) {
    button.addEventListener('click', function() {
      var etab = button.dataset.etab || 'all';
      if (etab === 'all') {
        if (!equipKeys.length && !equipSubs.length && !equipKinds.length && !equipGsubs.length) {
          return;
        }
        equipKeys.length = 0;
        equipSubs.length = 0;
        equipKinds.length = 0;
        equipGsubs.length = 0;
      } else {
        toggleVal(equipKeys, etab);
      }
      markEquip();
      apply('equipment');
      saveHash();
    });
  });

  equipSubButtons.forEach(function(button) {
    button.addEventListener('click', function() {
      var esub = button.dataset.esub || 'all';
      if (esub === 'all') {
        if (!equipSubs.length) {
          return;
        }
        equipSubs.length = 0;
      } else {
        toggleVal(equipSubs, esub);
      }
      markEquip();
      apply('equipment');
      saveHash();
    });
  });

  equipKindButtons.forEach(function(button) {
    button.addEventListener('click', function() {
      var ek = button.dataset.ekind || 'all';
      if (ek === 'all') {
        if (!equipKinds.length) {
          return;
        }
        equipKinds.length = 0;
      } else {
        toggleVal(equipKinds, ek);
      }
      markKind();
      apply('equipment');
      saveHash();
    });
  });

  equipGsubButtons.forEach(function(button) {
    button.addEventListener('click', function() {
      var gs = button.dataset.gsub || 'all';
      if (gs === 'all') {
        if (!equipGsubs.length) {
          return;
        }
        equipGsubs.length = 0;
      } else {
        toggleVal(equipGsubs, gs);
      }
      markGsub();
      apply('equipment');
      saveHash();
    });
  });

  var bgButtons = document.querySelectorAll('.bg-tabs button');

  function markBg() {
    var activeLabels = [];
    bgButtons.forEach(function(button) {
      var btab = button.dataset.btab || 'all';
      var isOn = btab === 'all' ? !bgKeys.length : bgKeys.indexOf(btab) >= 0;
      button.classList.toggle('on', isOn);
      button.setAttribute('aria-pressed', isOn ? 'true' : 'false');
      if (isOn && btab !== 'all') {
        activeLabels.push(button.textContent.trim());
      }
    });
    if (subBars.background) {
      subBars.background.setSummary(summarizeLabels(activeLabels, '件'));
    }
  }

  (function wrapSubCategoryBars() {
    var defs = [
      { sec: 'feat', sel: '.feat-tabs', title: '特技の種別' },
      { sec: 'spell', sel: '.spell-tabs', title: '呪文の体系・種別' },
      { sec: 'equipment', sel: '.equip-tabs', extraSel: '.equip-subslot', title: 'アイテム分類' },
      { sec: 'background', sel: '.bg-tabs', title: '能力値ブースト' }
    ];
    defs.forEach(function(def) {
      var secEl = secCache[def.sec] ? secCache[def.sec].el : null;
      if (!secEl) {
        return;
      }
      var mainTabs = secEl.querySelector(def.sel);
      if (!mainTabs) {
        return;
      }
      var extraEl = def.extraSel ? secEl.querySelector(def.extraSel) : null;
      var bar = createFoldBar(def.title, def.title, 'sub-bar' + (extraEl ? ' sub-bar-stack' : ''));
      mainTabs.parentNode.insertBefore(bar.el, mainTabs);
      bar.body.appendChild(mainTabs);
      if (extraEl) {
        bar.body.appendChild(extraEl);
      }
      subBars[def.sec] = bar;
    });

    var allTooltips = [
      ['.feat-tabs button[data-ftab="all"]', 'すべての種別の特技を対象にする'],
      ['.spell-tabs button[data-stab="all"]', 'すべての体系・種別の呪文を対象にする'],
      ['.equip-tabs button[data-etab="all"]', 'すべての分類のアイテムを対象にする'],
      ['.equip-kindtabs button[data-ekind="all"]', '通常・魔法・その他すべてを対象にする'],
      ['.equip-subtabs button[data-esub="all"]', 'すべての魔法のアイテムを対象にする'],
      ['.equip-gsubtabs button[data-gsub="all"]', 'すべての錬金アイテムを対象にする'],
      ['.bg-tabs button[data-btab="all"]', 'すべての能力値ブーストの来歴を対象にする']
    ];
    allTooltips.forEach(function(pair) {
      var btn = document.querySelector(pair[0]);
      if (btn) {
        btn.title = pair[1];
      }
    });
  })();

  bgButtons.forEach(function(button) {
    button.addEventListener('click', function() {
      var btab = button.dataset.btab || 'all';
      if (btab === 'all') {
        if (!bgKeys.length) {
          return;
        }
        bgKeys.length = 0;
      } else {
        toggleVal(bgKeys, btab);
      }
      markBg();
      apply('background');
      saveHash();
    });
  });

  var creatureTypeButtons = document.querySelectorAll('[data-ctype]');

  function markCfilters() {
    creatureTypeButtons.forEach(function(button) {
      button.classList.toggle('on', creatureTypes.indexOf(button.dataset.ctype) >= 0);
    });
  }

  creatureTypeButtons.forEach(function(button) {
    button.addEventListener('click', function() {
      toggleVal(creatureTypes, button.dataset.ctype);
      markCfilters();
      apply('creature');
      saveHash();
    });
  });

  document.querySelectorAll(
    '[data-allfor],[data-clearfor],[data-call],[data-cclear],[data-combo-all]'
  ).forEach(function(button) {
    button.remove();
  });

  (function buildSpellRankRange() {
    var firstSrvf = document.querySelector('.spell-filters [data-srvf]');
    var chipsEl = firstSrvf ? firstSrvf.parentNode : null;
    if (!chipsEl) {
      return;
    }
    var rangeBox = document.createElement('span');
    rangeBox.className = 'range-box';
    rangeBox.innerHTML =
      '<input type="number" id="spell-rk-min" min="0" max="10" inputmode="numeric" aria-label="ランクの下限">' +
      '～' +
      '<input type="number" id="spell-rk-max" min="0" max="10" inputmode="numeric" aria-label="ランクの上限">' +
      '<span class="range-presets">' +
      '<button type="button" data-spreset="0,0">キャントリップ</button>' +
      '<button type="button" data-spreset="1,3">低（1–3）</button>' +
      '<button type="button" data-spreset="4,6">中（4–6）</button>' +
      '<button type="button" data-spreset="7,10">高（7–10）</button>' +
      '</span>';
    chipsEl.parentNode.replaceChild(rangeBox, chipsEl);
  })();

  var chipArrs = {
    frarf: featRarities,
    srarf: spellRarities,
    erarf: equipRarities,
    wcatf: weaponCats,
    wtypef: weaponTypes,
    whandsf: weaponHands,
    acatf: armorCats,
    wdmgf: weaponDmgs
  };
  var chipSecs = {
    frarf: 'feat',
    srarf: 'spell',
    erarf: 'equipment',
    wcatf: 'equipment',
    wtypef: 'equipment',
    whandsf: 'equipment',
    acatf: 'equipment',
    wdmgf: 'equipment'
  };
  var chipMarks = {};

  function wireChips(attr) {
    var buttons = document.querySelectorAll('[data-' + attr + ']');
    var targetSec = chipSecs[attr];
    var mark = function() {
      buttons.forEach(function(button) {
        button.classList.toggle('on', chipArrs[attr].indexOf(button.dataset[attr]) >= 0);
      });
    };
    chipMarks[attr] = mark;
    buttons.forEach(function(button) {
      button.addEventListener('click', function() {
        toggleVal(chipArrs[attr], button.dataset[attr]);
        mark();
        apply(targetSec);
        saveHash();
      });
    });
  }

  Object.keys(chipArrs).forEach(wireChips);

  var comboState = {
    ftrait: featTraits,
    strait: spellTraits,
    etrait: equipTraits,
    ctrait: creatureTraits,
    sdeity: spellDeities,
    wgrp: weaponGroups
  };
  var comboSecs = {
    ftrait: 'feat',
    strait: 'spell',
    etrait: 'equipment',
    ctrait: 'creature',
    sdeity: 'spell',
    wgrp: 'equipment'
  };
  var comboSync = {};

  function comboBoxLabel(el, value) {
    var boxes = el.querySelectorAll('input[type=checkbox]');
    for (var i = 0; i < boxes.length; i++) {
      if (boxes[i].value === value) {
        var span = boxes[i].parentNode.querySelector('span');
        return span ? span.textContent : value;
      }
    }
    return value;
  }

  function comboLabelFor(key, value) {
    var el = document.querySelector('.combo[data-combo="' + key + '"]');
    return el ? comboBoxLabel(el, value) : value;
  }

  function wireCombo(el) {
    if (el.getAttribute('data-combo') === 'src') {
      return;
    }
    var key = el.getAttribute('data-combo');
    var targetSec = comboSecs[key];
    var arr = comboState[key];
    if (!arr) {
      return;
    }
    var btn = el.querySelector('.combo-btn');
    var panel = el.querySelector('.combo-panel');
    if (!btn || !panel) {
      return;
    }
    var boxes = Array.prototype.slice.call(panel.querySelectorAll('input[type=checkbox]'));

    var cq = panel.querySelector('.combo-q');
    var comboOpts = cq
      ? Array.prototype.slice.call(panel.querySelectorAll('.combo-opt')).map(function(opt) {
          var label = opt.querySelector('span');
          return {
            el: opt,
            text: label ? label.textContent : ''
          };
        })
      : [];

    function resetComboSearch() {
      if (!cq) {
        return;
      }
      cq.value = '';
      comboOpts.forEach(function(item) {
        item.el.style.display = '';
      });
    }

    if (cq) {
      cq.addEventListener('input', function() {
        var value = cq.value.trim();
        comboOpts.forEach(function(item) {
          item.el.style.display = (!value || item.text.indexOf(value) >= 0) ? '' : 'none';
        });
      });
      cq.addEventListener('keydown', function(event) {
        if (event.key === 'Enter') {
          event.preventDefault();
        }
      });
    }

    function sync() {
      boxes.forEach(function(box) {
        box.checked = arr.indexOf(box.value) >= 0;
      });
      btn.classList.toggle('on', arr.length > 0);
      if (!arr.length) {
        btn.textContent = el.getAttribute('data-empty') || 'すべて';
      } else if (arr.length === 1) {
        btn.textContent = comboBoxLabel(el, arr[0]);
      } else {
        btn.textContent = comboBoxLabel(el, arr[0]) + ' ほか' + (arr.length - 1) + '件';
      }
    }

    comboSync[key] = sync;

    btn.addEventListener('click', function() {
      var willOpen = panel.hidden;
      if (willOpen) {
        resetComboSearch();
      }
      document.querySelectorAll('.combo-panel').forEach(function(otherPanel) {
        otherPanel.hidden = true;
      });
      document.querySelectorAll('.combo-btn').forEach(function(otherBtn) {
        otherBtn.setAttribute('aria-expanded', 'false');
      });
      panel.hidden = !willOpen;
      btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    });

    panel.querySelectorAll('[data-combo-clear]').forEach(function(clearBtn) {
      clearBtn.addEventListener('click', function() {
        arr.length = 0;
        sync();
        apply(targetSec);
        saveHash();
      });
    });

    boxes.forEach(function(box) {
      box.addEventListener('change', function() {
        var index = arr.indexOf(box.value);
        if (box.checked && index < 0) {
          arr.push(box.value);
        }
        if (!box.checked && index >= 0) {
          arr.splice(index, 1);
        }
        sync();
        apply(targetSec);
        saveHash();
      });
    });

    sync();
  }

  document.querySelectorAll('.combo').forEach(wireCombo);

  document.querySelectorAll('.subj-sec[data-sec="equipment"] .cfilter-name').forEach(function(el) {
    if (el.textContent.trim() === '武器ダメージ種別') {
      el.textContent = 'ダメージ種別';
    }
  });

  document.addEventListener('click', function(event) {
    document.querySelectorAll('.combo').forEach(function(el) {
      if (!el.contains(event.target)) {
        var panel = el.querySelector('.combo-panel');
        if (panel) {
          panel.hidden = true;
        }
        var btn = el.querySelector('.combo-btn');
        if (btn) {
          btn.setAttribute('aria-expanded', 'false');
        }
      }
    });
  });

  document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape') {
      document.querySelectorAll('.combo-panel').forEach(function(panel) {
        panel.hidden = true;
      });
    }
  });

  var colState = {};
  try {
    var savedCols = JSON.parse(localStorage.getItem(COLS_STORAGE_KEY) || '{}');
    if (savedCols && typeof savedCols === 'object') {
      colState = savedCols;
    }
  } catch (e) {}

  function saveCols() {
    try {
      localStorage.setItem(COLS_STORAGE_KEY, JSON.stringify(colState));
    } catch (e) {}
  }

  var colAppliedCustom = {};
  var colVisMap = {};
  var colRev = {};

  function syncRowCols(sec, tr) {
    var visMap = colVisMap[sec];
    var rev = colRev[sec] || 0;
    if (!visMap || tr._colRev === rev) {
      return;
    }
    tr.querySelectorAll('td[data-col]').forEach(function(cell) {
      var key = cell.getAttribute('data-col');
      cell.classList.toggle('col-off', !visMap[key]);
    });
    tr._colRev = rev;
  }

  function applyCols(sec) {
    var defs = (window.IDXCOLS || {})[sec];
    if (!defs) {
      return;
    }
    var secEl = secCache[sec] ? secCache[sec].el : document.querySelector('.subj-sec[data-sec="' + sec + '"]');
    if (!secEl) {
      return;
    }
    var enabled = colState[sec] || [];
    // Initial HTML ships optional columns as .col-off; skip full scan while default.
    if (!enabled.length && !colAppliedCustom[sec]) {
      return;
    }
    colAppliedCustom[sec] = enabled.length > 0;

    var visMap = {};
    defs.forEach(function(colDef) {
      visMap[colDef[0]] = !colDef[3] || enabled.indexOf(colDef[0]) >= 0;
    });

    function isVisible(colDef) {
      return !!visMap[colDef[0]];
    }

    var widths = {};
    var needed = 0;
    defs.forEach(function(colDef) {
      widths[colDef[0]] = colDef[1];
      if (colDef[3] && enabled.indexOf(colDef[0]) >= 0) {
        needed += colDef[1];
      }
    });

    function take(list, floor, remaining) {
      if (remaining <= 0) {
        return 0;
      }
      var available = 0;
      list.forEach(function(colDef) {
        available += Math.max(0, widths[colDef[0]] - floor);
      });
      if (available <= 0) {
        return remaining;
      }
      var used = Math.min(remaining, available);
      list.forEach(function(colDef) {
        var room = Math.max(0, widths[colDef[0]] - floor);
        if (room > 0) {
          widths[colDef[0]] -= used * room / available;
        }
      });
      return remaining - used;
    }

    if (needed > 0) {
      var remaining = needed;
      remaining = take(defs.filter(function(c) { return c[2] && isVisible(c); }), 8, remaining);
      remaining = take(defs.filter(function(c) { return c[0] === 'name'; }), 18, remaining);
      remaining = take(defs.filter(function(c) { return !c[2] && isVisible(c) && c[0] !== 'name'; }), 4, remaining);
      if (remaining > 0) {
        var total = 0;
        defs.forEach(function(colDef) {
          if (isVisible(colDef)) {
            total += widths[colDef[0]];
          }
        });
        defs.forEach(function(colDef) {
          if (isVisible(colDef)) {
            widths[colDef[0]] *= 100 / total;
          }
        });
      }
      var sum = 0;
      defs.forEach(function(colDef) {
        if (isVisible(colDef)) {
          widths[colDef[0]] = Math.round(widths[colDef[0]] * 10) / 10;
          sum += widths[colDef[0]];
        }
      });
      var drift = Math.round((100 - sum) * 10) / 10;
      if (drift) {
        var best = null;
        defs.forEach(function(colDef) {
          if (isVisible(colDef) && colDef[2] && (!best || widths[colDef[0]] > widths[best])) {
            best = colDef[0];
          }
        });
        if (best) {
          widths[best] = Math.round((widths[best] + drift) * 10) / 10;
        }
      }
    }

    colVisMap[sec] = visMap;
    colRev[sec] = (colRev[sec] || 0) + 1;

    secEl.querySelectorAll('col[data-col]').forEach(function(col) {
      var key = col.getAttribute('data-col');
      var vis = !!visMap[key];
      col.classList.toggle('col-off', !vis);
      col.style.width = vis ? widths[key] + '%' : '';
    });
    secEl.querySelectorAll('th[data-col]').forEach(function(cell) {
      var key = cell.getAttribute('data-col');
      cell.classList.toggle('col-off', !visMap[key]);
    });
    var info = secCache[sec];
    if (info && info.tbody) {
      var mounted = info.tbody.rows;
      for (var r = 0; r < mounted.length; r++) {
        syncRowCols(sec, mounted[r]);
      }
    }
  }

  function wireColMenu(el) {
    var sec = el.getAttribute('data-colmenu');
    var btn = el.querySelector('.combo-btn');
    var panel = el.querySelector('.combo-panel');
    if (!btn || !panel) {
      return;
    }
    var boxes = panel.querySelectorAll('input[type=checkbox]');

    function sync() {
      var enabled = colState[sec] || [];
      boxes.forEach(function(box) {
        box.checked = enabled.indexOf(box.value) >= 0;
      });
    }

    btn.addEventListener('click', function() {
      document.querySelectorAll('.combo-panel').forEach(function(otherPanel) {
        if (otherPanel !== panel) {
          otherPanel.hidden = true;
        }
      });
      panel.hidden = !panel.hidden;
      btn.setAttribute('aria-expanded', panel.hidden ? 'false' : 'true');
    });

    boxes.forEach(function(box) {
      box.addEventListener('change', function() {
        var enabled = (colState[sec] || []).slice();
        var index = enabled.indexOf(box.value);
        if (box.checked && index < 0) {
          enabled.push(box.value);
        }
        if (!box.checked && index >= 0) {
          enabled.splice(index, 1);
        }
        colState[sec] = enabled;
        saveCols();
        applyCols(sec);
      });
    });

    var allBtn = panel.querySelector('[data-col-all]');
    var clearBtn = panel.querySelector('[data-col-clear]');
    if (allBtn) {
      allBtn.addEventListener('click', function() {
        colState[sec] = Array.prototype.map.call(boxes, function(box) {
          return box.value;
        });
        sync();
        saveCols();
        applyCols(sec);
      });
    }
    if (clearBtn) {
      clearBtn.addEventListener('click', function() {
        colState[sec] = [];
        sync();
        saveCols();
        applyCols(sec);
      });
    }

    sync();
    applyCols(sec);
  }

  document.querySelectorAll('[data-colmenu]').forEach(wireColMenu);

  function readRange(minInput, maxInput) {
    function readInput(el) {
      if (!el) {
        return null;
      }
      var raw = el.value.trim();
      if (raw === '') {
        return null;
      }
      var num = parseFloat(raw);
      if (isNaN(num)) {
        return null;
      }
      var lo = el.getAttribute('min');
      var hi = el.getAttribute('max');
      if (lo !== null && num < parseFloat(lo)) {
        num = parseFloat(lo);
      }
      if (hi !== null && num > parseFloat(hi)) {
        num = parseFloat(hi);
      }
      return num;
    }

    var minVal = readInput(minInput);
    var maxVal = readInput(maxInput);
    if (minVal !== null && maxVal !== null && minVal > maxVal) {
      var tmp = minVal;
      minVal = maxVal;
      maxVal = tmp;
    }
    return [minVal, maxVal];
  }

  function setRangeInputs(minInput, maxInput, minVal, maxVal) {
    if (minInput) {
      minInput.value = minVal === null ? '' : minVal;
    }
    if (maxInput) {
      maxInput.value = maxVal === null ? '' : maxVal;
    }
  }

  function wireRange(minId, maxId, targetSec, applyFn) {
    var minInput = document.getElementById(minId);
    var maxInput = document.getElementById(maxId);
    if (!minInput || !maxInput) {
      return null;
    }
    var commit = debounce(function() {
      var range = readRange(minInput, maxInput);
      setRangeInputs(minInput, maxInput, range[0], range[1]);
      applyFn(range[0], range[1]);
      apply(targetSec);
      saveHash();
    });
    minInput.addEventListener('input', commit);
    maxInput.addEventListener('input', commit);
    return {
      set: function(minVal, maxVal) {
        setRangeInputs(minInput, maxInput, minVal, maxVal);
        applyFn(minVal, maxVal);
      }
    };
  }

  var featRange = wireRange('feat-lv-min', 'feat-lv-max', 'feat', function(minVal, maxVal) {
    featLvMin = minVal;
    featLvMax = maxVal;
  });
  var spellRankRange = wireRange('spell-rk-min', 'spell-rk-max', 'spell', function(minVal, maxVal) {
    spellRankMin = minVal;
    spellRankMax = maxVal;
  });
  var equipRange = wireRange('equip-lv-min', 'equip-lv-max', 'equipment', function(minVal, maxVal) {
    equipLvMin = minVal;
    equipLvMax = maxVal;
  });
  var creatureRange = wireRange('creature-lv-min', 'creature-lv-max', 'creature', function(minVal, maxVal) {
    creatureLvMin = minVal;
    creatureLvMax = maxVal;
  });

  function wirePresets(attr, range, targetSec) {
    document.querySelectorAll('[data-' + attr + ']').forEach(function(button) {
      button.addEventListener('click', function() {
        var parts = button.getAttribute('data-' + attr).split(',');
        var minVal = parts[0] === '' ? null : parseFloat(parts[0]);
        var maxVal = parts[1] === '' ? null : parseFloat(parts[1]);
        if (range) {
          range.set(minVal, maxVal);
        }
        apply(targetSec);
        saveHash();
      });
    });
  }

  wirePresets('fpreset', featRange, 'feat');
  wirePresets('spreset', spellRankRange, 'spell');
  wirePresets('epreset-lv', equipRange, 'equipment');
  wirePresets('cpreset', creatureRange, 'creature');

  var creatureLvNoneEl = document.getElementById('creature-lv-none');
  if (creatureLvNoneEl) {
    creatureLvNoneEl.addEventListener('change', function() {
      creatureLvNone = creatureLvNoneEl.checked;
      apply('creature');
      saveHash();
    });
  }

  var priceMinEl = document.getElementById('equip-pr-min');
  var priceMaxEl = document.getElementById('equip-pr-max');
  var priceUnitEl = document.getElementById('equip-pr-unit');
  var priceConvEl = document.getElementById('equip-pr-conv');

  function priceConvText() {
    if (!priceConvEl) {
      return;
    }
    priceConvEl.textContent = (equipPriceMin === null && equipPriceMax === null)
      ? ''
      : ('gp換算 ' + (equipPriceMin === null ? '' : fmtNum(equipPriceMin)) +
         '～' + (equipPriceMax === null ? '' : fmtNum(equipPriceMax)));
  }

  function priceCommit() {
    if (!priceMinEl) {
      return;
    }
    function readNumber(el) {
      var raw = el.value.trim();
      if (raw === '') {
        return null;
      }
      var num = parseFloat(raw);
      return isNaN(num) ? null : num;
    }
    var minRaw = readNumber(priceMinEl);
    var maxRaw = readNumber(priceMaxEl);
    var factor = PRICE_IN_GP[equipPriceUnit] || 1;
    equipPriceMin = minRaw === null ? null : minRaw * factor;
    equipPriceMax = maxRaw === null ? null : maxRaw * factor;
    if (equipPriceMin !== null && equipPriceMax !== null && equipPriceMin > equipPriceMax) {
      var tmp = equipPriceMin;
      equipPriceMin = equipPriceMax;
      equipPriceMax = tmp;
      priceMinEl.value = fmtNum(equipPriceMin / factor);
      priceMaxEl.value = fmtNum(equipPriceMax / factor);
    }
    priceConvText();
    apply('equipment');
    saveHash();
  }

  var priceDebounced = debounce(priceCommit, 250);
  if (priceMinEl) {
    priceMinEl.addEventListener('input', priceDebounced);
    priceMaxEl.addEventListener('input', priceDebounced);
  }
  if (priceUnitEl) {
    priceUnitEl.addEventListener('change', function() {
      equipPriceUnit = priceUnitEl.value;
      var factor = PRICE_IN_GP[equipPriceUnit] || 1;
      if (equipPriceMin !== null) {
        priceMinEl.value = fmtNum(equipPriceMin / factor);
      }
      if (equipPriceMax !== null) {
        priceMaxEl.value = fmtNum(equipPriceMax / factor);
      }
      priceCommit();
    });
  }

  document.querySelectorAll('[data-epreset-pr]').forEach(function(button) {
    button.addEventListener('click', function() {
      var parts = button.getAttribute('data-epreset-pr').split(',');
      equipPriceMin = parts[0] === '' ? null : parseFloat(parts[0]);
      equipPriceMax = parts[1] === '' ? null : parseFloat(parts[1]);
      equipPriceUnit = 'gp';
      if (priceUnitEl) {
        priceUnitEl.value = 'gp';
      }
      if (priceMinEl) {
        priceMinEl.value = equipPriceMin === null ? '' : equipPriceMin;
      }
      if (priceMaxEl) {
        priceMaxEl.value = equipPriceMax === null ? '' : equipPriceMax;
      }
      priceConvText();
      apply('equipment');
      saveHash();
    });
  });

  function clearPrice() {
    equipPriceMin = null;
    equipPriceMax = null;
    if (priceMinEl) {
      priceMinEl.value = '';
    }
    if (priceMaxEl) {
      priceMaxEl.value = '';
    }
    priceConvText();
  }

  function isMobileViewport() {
    return window.innerWidth <= 860;
  }

  function closeMobileFilterSheet() {
    document.body.classList.remove('mob-filter-open');
    document.querySelectorAll('.filters-box.mob-filter-active').forEach(function(box) {
      box.classList.remove('mob-filter-active');
      var panel = box.querySelector('.filters-panel');
      var toggle = box.querySelector('.filters-toggle');
      if (panel) {
        panel.hidden = true;
      }
      if (toggle) {
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  document.querySelectorAll('.filters-box').forEach(function(box) {
    var toggle = box.querySelector('.filters-toggle');
    var panel = box.querySelector('.filters-panel');
    var sec = box.getAttribute('data-fbox') || '';
    var info = secCache[sec];
    if (!toggle || !panel) {
      return;
    }

    var bodyWrap = document.createElement('div');
    bodyWrap.className = 'mob-filter-body';
    while (panel.firstChild) {
      bodyWrap.appendChild(panel.firstChild);
    }

    var secTitleEl = info && info.el
      ? (info.el.querySelector('.sec-h2-title') || info.el.querySelector('h2'))
      : null;
    var secTitle = secTitleEl ? secTitleEl.textContent.trim() : '';

    var sheetHead = document.createElement('div');
    sheetHead.className = 'mob-filter-head';
    var headTitle = document.createElement('span');
    headTitle.className = 'mob-filter-title';
    headTitle.textContent = secTitle ? ('詳細条件（' + secTitle + '）') : '詳細条件';
    var headClose = document.createElement('button');
    headClose.type = 'button';
    headClose.className = 'mob-filter-close';
    headClose.setAttribute('aria-label', '詳細条件を閉じる');
    headClose.textContent = '×';
    sheetHead.appendChild(headTitle);
    sheetHead.appendChild(headClose);

    var sheetFoot = document.createElement('div');
    sheetFoot.className = 'mob-filter-foot';
    var mobClear = document.createElement('button');
    mobClear.type = 'button';
    mobClear.className = 'mob-filter-clear';
    mobClear.textContent = '条件をクリア';
    mobClear.disabled = true;
    var mobApply = document.createElement('button');
    mobApply.type = 'button';
    mobApply.className = 'mob-filter-apply';
    mobApply.textContent = '結果を表示';
    sheetFoot.appendChild(mobClear);
    sheetFoot.appendChild(mobApply);

    panel.appendChild(sheetHead);
    panel.appendChild(bodyWrap);
    panel.appendChild(sheetFoot);

    if (info) {
      info.mobApplyBtn = mobApply;
      info.mobClearBtn = mobClear;
    }

    headClose.addEventListener('click', closeMobileFilterSheet);
    mobApply.addEventListener('click', closeMobileFilterSheet);
    mobClear.addEventListener('click', function() {
      var list = activeFor(sec);
      list.forEach(function(item) {
        item.clear();
      });
      apply(sec);
      saveHash();
    });

    toggle.addEventListener('click', function() {
      var willOpen = panel.hidden;
      if (isMobileViewport()) {
        if (willOpen) {
          closeMobileFilterSheet();
          panel.hidden = false;
          box.classList.add('mob-filter-active');
          document.body.classList.add('mob-filter-open');
          toggle.setAttribute('aria-expanded', 'true');
        } else {
          closeMobileFilterSheet();
        }
        return;
      }
      panel.hidden = !willOpen;
      toggle.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      updateFilterToggleLabel(sec);
    });
  });

  document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape' && document.body.classList.contains('mob-filter-open')) {
      closeMobileFilterSheet();
    }
  });

  window.addEventListener('resize', function() {
    if (!isMobileViewport() && document.body.classList.contains('mob-filter-open')) {
      closeMobileFilterSheet();
    }
  });

  function updateFilterToggleLabel(sec) {
    var info = secCache[sec];
    if (!info || !info.toggleBtn || !info.box) {
      return;
    }
    var panel = info.box.querySelector('.filters-panel');
    var isOpen = !!(panel && !panel.hidden && !isMobileViewport());
    var count = activeFor(sec).length;
    info.toggleBtn.classList.toggle('has-active', count > 0);
    info.toggleBtn.classList.toggle('is-open', isOpen);
    info.toggleBtn.innerHTML =
      '<span class="ft-label">詳細条件</span>' +
      '<span class="ft-badge' + (count === 0 ? ' is-zero' : '') + '">' + count + '</span>' +
      '<svg class="ft-chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3.5 6 8 10.5 12.5 6"/></svg>';
  }

  function chipLabel(attr, value) {
    var button = document.querySelector('[data-' + attr + '="' + value + '"]');
    return button ? button.textContent.replace(/（[^）]*）\s*$/, '') : value;
  }

  function rangeLabel(name, minVal, maxVal) {
    return name + ': ' + (minVal === null ? '' : minVal) + '～' + (maxVal === null ? '' : maxVal);
  }

  function collectFeatActive(push) {
    if (featClass) {
      push('クラス: ' + featClass, function() {
        featClass = '';
        markFeat();
      });
    }
    if (featKeys.indexOf('archetype') >= 0 && !featClass && featArch && featArch !== 'all') {
      var archLabel = featArch === '__other' ? 'その他' : featArch;
      push('アーキタイプ: ' + archLabel, function() {
        featArch = 'all';
        markFarch();
      });
    }
    featRarities.forEach(function(val) {
      push('レアリティ: ' + (RARITY_LABELS[val] || val), function() {
        toggleVal(featRarities, val);
        chipMarks['frarf']();
      });
    });
    featTraits.forEach(function(val) {
      push('特性: ' + val, function() {
        toggleVal(featTraits, val);
        if (comboSync['ftrait']) {
          comboSync['ftrait']();
        }
      });
    });
    if (featLvMin !== null || featLvMax !== null) {
      push(rangeLabel('レベル', featLvMin, featLvMax), function() {
        featLvMin = null;
        featLvMax = null;
        if (featRange) {
          featRange.set(null, null);
        }
      });
    }
  }

  function collectSpellActive(push) {
    if (spellRankMin !== null || spellRankMax !== null) {
      var rankLabel = (spellRankMin === 0 && spellRankMax === 0)
        ? 'ランク: キャントリップ'
        : rangeLabel('ランク', spellRankMin, spellRankMax);
      push(rankLabel, function() {
        spellRankMin = null;
        spellRankMax = null;
        if (spellRankRange) {
          spellRankRange.set(null, null);
        }
      });
    }
    spellRarities.forEach(function(val) {
      push('レアリティ: ' + (RARITY_LABELS[val] || val), function() {
        toggleVal(spellRarities, val);
        chipMarks['srarf']();
      });
    });
    spellTraits.forEach(function(val) {
      push('特性: ' + val, function() {
        toggleVal(spellTraits, val);
        if (comboSync['strait']) {
          comboSync['strait']();
        }
      });
    });
    spellDeities.forEach(function(val) {
      push('神格: ' + val, function() {
        toggleVal(spellDeities, val);
        if (comboSync['sdeity']) {
          comboSync['sdeity']();
        }
      });
    });
  }

  function collectEquipmentActive(push) {
    equipRarities.forEach(function(val) {
      push('レアリティ: ' + (RARITY_LABELS[val] || val), function() {
        toggleVal(equipRarities, val);
        chipMarks['erarf']();
      });
    });
    equipTraits.forEach(function(val) {
      push('特性: ' + val, function() {
        toggleVal(equipTraits, val);
        if (comboSync['etrait']) {
          comboSync['etrait']();
        }
      });
    });
    if (equipLvMin !== null || equipLvMax !== null) {
      push(rangeLabel('レベル', equipLvMin, equipLvMax), function() {
        equipLvMin = null;
        equipLvMax = null;
        if (equipRange) {
          equipRange.set(null, null);
        }
      });
    }
    if (equipPriceMin !== null || equipPriceMax !== null) {
      var priceText = '価格: ' +
        (equipPriceMin === null ? '' : fmtNum(equipPriceMin)) + '～' +
        (equipPriceMax === null ? '' : fmtNum(equipPriceMax)) + 'gp';
      push(priceText, clearPrice);
    }
    weaponCats.forEach(function(val) {
      push('武器カテゴリ: ' + chipLabel('wcatf', val), function() {
        toggleVal(weaponCats, val);
        chipMarks['wcatf']();
      });
    });
    weaponGroups.forEach(function(val) {
      push('武器グループ: ' + comboLabelFor('wgrp', val), function() {
        toggleVal(weaponGroups, val);
        if (comboSync['wgrp']) {
          comboSync['wgrp']();
        }
      });
    });
    weaponTypes.forEach(function(val) {
      push('種別: ' + chipLabel('wtypef', val), function() {
        toggleVal(weaponTypes, val);
        chipMarks['wtypef']();
      });
    });
    weaponHands.forEach(function(val) {
      push('持ち手: ' + chipLabel('whandsf', val), function() {
        toggleVal(weaponHands, val);
        chipMarks['whandsf']();
      });
    });
    armorCats.forEach(function(val) {
      push('防具カテゴリ: ' + chipLabel('acatf', val), function() {
        toggleVal(armorCats, val);
        chipMarks['acatf']();
      });
    });
    weaponDmgs.forEach(function(val) {
      push('ダメージ: ' + val, function() {
        toggleVal(weaponDmgs, val);
        chipMarks['wdmgf']();
      });
    });
  }

  function collectCreatureActive(push) {
    creatureTypes.forEach(function(val) {
      push('種別: ' + val, function() {
        toggleVal(creatureTypes, val);
        markCfilters();
      });
    });
    creatureTraits.forEach(function(val) {
      push('特性: ' + val, function() {
        toggleVal(creatureTraits, val);
        if (comboSync['ctrait']) {
          comboSync['ctrait']();
        }
      });
    });
    if (creatureLvMin !== null || creatureLvMax !== null) {
      push(rangeLabel('レベル', creatureLvMin, creatureLvMax), function() {
        creatureLvMin = null;
        creatureLvMax = null;
        if (creatureRange) {
          creatureRange.set(null, null);
        }
      });
    }
    if (creatureLvNone && (creatureLvMin !== null || creatureLvMax !== null)) {
      push('レベル: 不明を含む', function() {
        creatureLvNone = false;
        if (creatureLvNoneEl) {
          creatureLvNoneEl.checked = false;
        }
      });
    }
  }

  function activeFor(sec) {
    var list = [];
    function push(label, clear) {
      list.push({ label: label, clear: clear });
    }

    if (sec === 'feat') {
      collectFeatActive(push);
    } else if (sec === 'spell') {
      collectSpellActive(push);
    } else if (sec === 'equipment') {
      collectEquipmentActive(push);
    } else if (sec === 'creature') {
      collectCreatureActive(push);
    }
    return list;
  }

  function refreshBar(sec, visibleCount) {
    var info = secCache[sec];
    if (!info) {
      return;
    }
    if (info.countEl) {
      info.countEl.textContent = '結果 ' + visibleCount + '件';
    }
    if (!info.box) {
      return;
    }

    var list = activeFor(sec);
    updateFilterToggleLabel(sec);
    if (info.mobApplyBtn) {
      info.mobApplyBtn.textContent = visibleCount + '件を表示';
    }
    if (info.mobClearBtn) {
      info.mobClearBtn.disabled = list.length === 0;
    }
    if (info.wrapEl) {
      info.wrapEl.innerHTML = '';
      list.forEach(function(item) {
        var chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'active-chip';
        chip.textContent = item.label + ' ×';
        chip.setAttribute('aria-label', item.label + ' を解除');
        chip.addEventListener('click', function() {
          item.clear();
          apply(sec);
          saveHash();
        });
        info.wrapEl.appendChild(chip);
      });
    }

    if (info.clearBtn) {
      info.clearBtn.hidden = list.length === 0;
      info.clearBtn.onclick = function() {
        list.forEach(function(item) {
          item.clear();
        });
        apply(sec);
        saveHash();
      };
    }
  }

  var sortState = {};
  Object.keys(SORT_DEFS).forEach(function(sec) {
    sortState[sec] = {
      attr: SORT_DEFS[sec].attr,
      type: SORT_DEFS[sec].type,
      dir: 1
    };
  });

  function metaSortVal(meta, attr, type) {
    if (attr === 'data-kana') {
      return meta.kana || '';
    }
    if (attr === 'data-engkey') {
      return meta.engkey ? meta.engkey : null;
    }
    if (attr === 'data-flv') {
      return meta.flv === undefined ? null : meta.flv;
    }
    if (attr === 'data-sord') {
      return meta.sord === undefined ? null : meta.sord;
    }
    if (attr === 'data-elv') {
      return meta.elv === undefined ? null : meta.elv;
    }
    if (attr === 'data-eprice') {
      return meta.eprice === undefined ? null : meta.eprice;
    }
    if (attr === 'data-clv') {
      return meta.clv === undefined ? null : meta.clv;
    }
    return type === 'kana' ? '' : null;
  }

  function cmpFor(sec) {
    var st = sortState[sec];
    return function(a, b) {
      var va = metaSortVal(a, st.attr, st.type);
      var vb = metaSortVal(b, st.attr, st.type);
      if (va === null && vb !== null) {
        return 1;
      }
      if (vb === null && va !== null) {
        return -1;
      }
      if (va !== null && vb !== null) {
        var diff = (typeof va === 'string')
          ? (va < vb ? -1 : (va > vb ? 1 : 0))
          : (va - vb);
        if (diff) {
          return diff * st.dir;
        }
      }
      var ka = a.kana || '';
      var kb = b.kana || '';
      if (ka < kb) {
        return -1;
      }
      if (ka > kb) {
        return 1;
      }
      var na = metaSortVal(a, SORT_DEFS[sec].num, 'num');
      var nb = metaSortVal(b, SORT_DEFS[sec].num, 'num');
      if (na === null && nb !== null) {
        return 1;
      }
      if (nb === null && na !== null) {
        return -1;
      }
      if (na !== null && nb !== null) {
        return na - nb;
      }
      return 0;
    };
  }

  var mobSortControls = {};

  (function setupMobileSortControls() {
    Object.keys(SORT_DEFS).forEach(function(sec) {
      var info = secCache[sec];
      if (!info || !info.box) {
        return;
      }
      var bar = info.box.querySelector('.filters-bar');
      var ths = info.el.querySelectorAll('th[data-sort]');
      if (!bar || !ths.length) {
        return;
      }
      var wrap = document.createElement('span');
      wrap.className = 'mob-sort-wrap';
      var sel = document.createElement('select');
      sel.className = 'mob-sort-sel';
      sel.setAttribute('aria-label', '並び順');
      ths.forEach(function(th) {
        var opt = document.createElement('option');
        opt.value = th.getAttribute('data-sort') || '';
        var clone = th.cloneNode(true);
        var ind = clone.querySelector('.sort-ind');
        if (ind) {
          ind.remove();
        }
        opt.textContent = clone.textContent.trim();
        sel.appendChild(opt);
      });
      var dirBtn = document.createElement('button');
      dirBtn.type = 'button';
      dirBtn.className = 'mob-sort-dir';
      dirBtn.setAttribute('aria-label', '昇順・降順を切替');
      dirBtn.textContent = '▲';

      sel.addEventListener('change', function() {
        var attr = sel.value;
        var st = sortState[sec];
        var th = info.el.querySelector('th[data-sort="' + attr + '"]');
        if (!st || !th) {
          return;
        }
        st.attr = attr;
        st.type = th.getAttribute('data-sorttype') || 'num';
        st.dir = 1;
        sortSectionRows(sec);
        saveHash();
      });

      dirBtn.addEventListener('click', function() {
        var st = sortState[sec];
        if (!st) {
          return;
        }
        st.dir = -st.dir;
        sortSectionRows(sec);
        saveHash();
      });

      wrap.appendChild(sel);
      wrap.appendChild(dirBtn);
      var colsSlot = bar.querySelector('.cols-slot');
      if (colsSlot) {
        bar.insertBefore(wrap, colsSlot);
      } else {
        bar.appendChild(wrap);
      }
      mobSortControls[sec] = { sel: sel, dirBtn: dirBtn };
    });
  })();

  function markSortHeads(sec) {
    var st = sortState[sec];
    if (!st) {
      return;
    }
    document.querySelectorAll('.subj-sec[data-sec="' + sec + '"] th[data-sort]').forEach(function(th) {
      var ind = th.querySelector('.sort-ind');
      if (!ind) {
        ind = document.createElement('span');
        ind.className = 'sort-ind';
        ind.setAttribute('aria-hidden', 'true');
        th.appendChild(ind);
      }
      var isOn = th.getAttribute('data-sort') === st.attr;
      ind.textContent = isOn ? (st.dir > 0 ? '▲' : '▼') : '⇅';
      ind.classList.toggle('on', isOn);
      if (isOn) {
        th.setAttribute('aria-sort', st.dir > 0 ? 'ascending' : 'descending');
      } else {
        th.removeAttribute('aria-sort');
      }
    });
    if (mobSortControls[sec]) {
      mobSortControls[sec].sel.value = st.attr;
      mobSortControls[sec].dirBtn.textContent = st.dir > 0 ? '▲' : '▼';
      mobSortControls[sec].dirBtn.setAttribute('title', st.dir > 0 ? '昇順（タップで降順）' : '降順（タップで昇順）');
    }
  }

  function sortSectionRows(sec) {
    var info = secCache[sec];
    if (!info) {
      return;
    }
    if (!info.loaded) {
      info.needsSort = true;
      markSortHeads(sec);
      return;
    }
    ensureSectionParsed(info);
    if (info.items) {
      info.items.sort(cmpFor(sec));
    }
    markSortHeads(sec);
    dirtySecs[sec] = true;
    if (!isInitializing && sec === activeCat) {
      applySection(sec);
    }
  }

  function applySortKey(sec, attr) {
    var st = sortState[sec];
    if (!st) {
      return;
    }
    var th = document.querySelector('.subj-sec[data-sec="' + sec + '"] th[data-sort="' + attr + '"]');
    if (!th) {
      return;
    }
    if (st.attr === attr) {
      st.dir = -st.dir;
    } else {
      st.attr = attr;
      st.type = th.getAttribute('data-sorttype') || 'num';
      st.dir = 1;
    }
    sortSectionRows(sec);
    saveHash();
  }

  document.querySelectorAll('.subj-sec th[data-sort]').forEach(function(th) {
    var secEl = th.closest ? th.closest('.subj-sec') : null;
    if (!secEl) {
      return;
    }
    var sec = secEl.dataset.sec;
    if (!sortState[sec]) {
      return;
    }
    th.addEventListener('click', function() {
      applySortKey(sec, th.getAttribute('data-sort'));
    });
    th.addEventListener('keydown', function(event) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        applySortKey(sec, th.getAttribute('data-sort'));
      }
    });
  });

  var ENTITY_MAP = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: '\''
  };
  var OPEN_ATTR_RE = /\b(class|data-[a-z0-9-]+)="([^"]*)"/g;
  var ENG_CELL_RE = /<td\b[^>]*\bclass="[^"]*\bc-eng\b[^"]*"[^>]*>([\s\S]*?)<\/td>/;

  function decodeEntities(str) {
    if (!str || str.indexOf('&') < 0) {
      return str || '';
    }
    return str.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, function(m, code) {
      if (code.charAt(0) === '#') {
        var cp = (code.charAt(1) === 'x' || code.charAt(1) === 'X')
          ? parseInt(code.slice(2), 16)
          : parseInt(code.slice(1), 10);
        return isNaN(cp) ? m : String.fromCharCode(cp);
      }
      return ENTITY_MAP[code] || m;
    });
  }

  function populateSectionMeta(sec, meta, d) {
    meta.en = d.en === '1';
    meta.src = d.src || '';
    meta.kana = d.kana || '';

    if (sec === 'feat') {
      meta.hasFtabs = d.ftabs !== undefined;
      if (meta.hasFtabs) {
        meta.ftabs = d.ftabs ? d.ftabs.split(' ') : [];
        meta.fcls = d.fcls ? d.fcls.split(' ') : [];
        meta.farchs = d.farchs ? d.farchs.split(' ').filter(Boolean) : [];
        var fv = parseInt(d.flv, 10);
        meta.flv = isNaN(fv) ? null : fv;
        meta.ftraits = d.ftraits ? d.ftraits.split('｜') : [];
        meta.frar = d.frar;
      }
    } else if (sec === 'spell') {
      meta.hasStabs = d.stabs !== undefined;
      if (meta.hasStabs) {
        meta.stabs = d.stabs ? d.stabs.split(' ') : [];
      }
      var sv = parseFloat(d.sord);
      meta.sord = isNaN(sv) ? null : sv;
      meta.hasSrank = d.srank !== undefined;
      if (meta.hasSrank) {
        var srMatch = d.srank ? d.srank.match(/\d+/) : null;
        meta.srankNum = srMatch ? parseInt(srMatch[0], 10) : null;
        meta.straits = d.straits ? d.straits.split('｜') : [];
        meta.srar = d.srar;
        meta.sdeities = d.sdeities ? d.sdeities.split('｜') : [];
      }
    } else if (sec === 'equipment') {
      meta.hasEtabs = d.etabs !== undefined;
      if (meta.hasEtabs) {
        meta.etabs = d.etabs;
        meta.esub = d.esub || '';
        meta.ekind = d.ekind || '';
        meta.gsub = d.gsub || 'plain';
        var ev = parseInt(d.elv, 10);
        meta.elv = isNaN(ev) ? null : ev;
        var epv = parseFloat(d.eprice);
        meta.eprice = isNaN(epv) ? null : epv;
        meta.erar = d.erar;
        meta.etraits = d.etraits ? d.etraits.split('｜') : [];
        meta.hasWeapon = d.wcat !== undefined ||
          d.wgrp !== undefined ||
          d.wtype !== undefined ||
          d.whands !== undefined;
        meta.wcat = d.wcat;
        meta.wgrp = d.wgrp ? d.wgrp.split(' ') : [];
        meta.wtype = d.wtype ? d.wtype.split(' ') : [];
        meta.whands = d.whands;
        meta.wdmg = d.wdmg ? d.wdmg.split(' ').filter(Boolean) : [];
        meta.acat = d.acat;
      }
    } else if (sec === 'background') {
      meta.hasBabs = d.babs !== undefined;
      if (meta.hasBabs) {
        meta.babs = d.babs ? d.babs.split(' ') : [];
      }
    } else if (sec === 'creature') {
      meta.hasCtypes = d.ctypes !== undefined;
      if (meta.hasCtypes) {
        meta.ctypes = d.ctypes ? d.ctypes.split(' ').filter(Boolean) : [];
        meta.ctraits = d.ctraits ? d.ctraits.split('｜') : [];
        var cv = (d.clv === undefined || d.clv === '') ? null : parseInt(d.clv, 10);
        meta.clv = (cv === null || isNaN(cv)) ? null : cv;
      }
    }
  }

  function parseRowHtmlMeta(sec, html, hasEngSort) {
    var gt = html.indexOf('>');
    var openTag = gt >= 0 ? html.slice(0, gt) : html;
    var d = {};
    var cls = '';
    OPEN_ATTR_RE.lastIndex = 0;
    var m;
    while ((m = OPEN_ATTR_RE.exec(openTag)) !== null) {
      if (m[1] === 'class') {
        cls = m[2];
      } else {
        d[m[1].slice(5)] = decodeEntities(m[2]);
      }
    }
    var isGroup = !!cls && /\bgrp\b/.test(cls);
    var meta = {
      tr: null,
      html: html,
      isGroup: isGroup,
      engkey: ''
    };
    if (isGroup) {
      return meta;
    }
    populateSectionMeta(sec, meta, d);
    if (hasEngSort) {
      var engMatch = ENG_CELL_RE.exec(html);
      if (engMatch) {
        meta.engkey = decodeEntities(engMatch[1].replace(/<[^>]+>/g, '')).trim().toLowerCase();
      }
    }
    return meta;
  }

  function parseSectionFromHtml(info, htmlStr) {
    var raw = htmlStr || '';
    var parts = raw.split('</tr>');
    var items = [];
    var avail = {};
    for (var i = 0; i < parts.length; i++) {
      var chunk = parts[i];
      var trIdx = chunk.indexOf('<tr');
      if (trIdx < 0) {
        continue;
      }
      var rowHtml = chunk.slice(trIdx) + '</tr>';
      var meta = parseRowHtmlMeta(info.key, rowHtml, info.hasEngSort);
      items.push(meta);
      if (!meta.isGroup && meta.src) {
        avail[meta.src] = true;
        registerSourceBook(meta.src);
      }
    }
    info.items = items;
    info.parsed = true;
    secAvailBooks[info.key] = avail;
    if (info.key === activeCat) {
      syncSrcBar(activeCat);
    }
  }

  function hydrateSection(info, htmlStr) {
    if (!info || !info.tbody || info.loaded) {
      return;
    }
    parseSectionFromHtml(info, htmlStr);
    info.loaded = true;
    info.loading = false;
    info.renderedAll = false;
    info.el.classList.remove('sec-loading', 'sec-load-err');
    if (info.key === 'equipment') {
      kindCountsCache = null;
      gsubCountsCache = null;
      markKind();
      markGsub();
    }
    if ((colState[info.key] || []).length > 0) {
      applyCols(info.key);
    }
    if (info.needsSort) {
      info.needsSort = false;
      info.items.sort(cmpFor(info.key));
      markSortHeads(info.key);
    }
    dirtySecs[info.key] = true;
  }

  function ensureSectionLoaded(sec, onReady) {
    var info = secCache[sec];
    if (!info || !info.tbody || info.loaded) {
      if (onReady) {
        onReady();
      }
      return true;
    }
    var rowsMap = window.P2RDJ_SUBJECT_ROWS;
    if (rowsMap && Object.prototype.hasOwnProperty.call(rowsMap, sec)) {
      hydrateSection(info, rowsMap[sec]);
      if (onReady) {
        onReady();
      }
      return true;
    }
    var utils = window.P2RDJ_UTILS;
    if (!utils || !utils.loadScriptOnce) {
      info.loaded = true;
      if (onReady) {
        onReady();
      }
      return true;
    }
    info.loading = true;
    info.el.classList.remove('sec-load-err');
    info.el.classList.add('sec-loading');
    var src = (window.P2RDJ_BASE || '')
      + SUBJECT_DATA_PREFIX + encodeURIComponent(sec) + '.js';
    utils.loadScriptOnce(
      src,
      function() {
        var map = window.P2RDJ_SUBJECT_ROWS;
        if (map && Object.prototype.hasOwnProperty.call(map, sec)) {
          hydrateSection(info, map[sec]);
        } else {
          info.loading = false;
          info.el.classList.remove('sec-loading');
          info.el.classList.add('sec-load-err');
        }
        if (onReady) {
          onReady();
        }
      },
      function() {
        info.loading = false;
        info.el.classList.remove('sec-loading');
        info.el.classList.add('sec-load-err');
        if (onReady) {
          onReady();
        }
      }
    );
    return false;
  }

  function ensureAonTitle(event) {
    var target = event.target;
    var link = target && target.closest
      ? target.closest('.idx-table .c-eng a, .idx-table .c-eng-inline a')
      : null;
    if (link && !link.title) {
      link.title = AON_LINK_TITLE;
    }
  }
  document.addEventListener('mouseover', ensureAonTitle);
  document.addEventListener('focusin', ensureAonTitle);

  function legacySort(sec, attr) {
    // Support legacy hash sort keys (fsort/ssort/esort/csort).
    var st = sortState[sec];
    if (!st) {
      return;
    }
    var th = document.querySelector('.subj-sec[data-sec="' + sec + '"] th[data-sort="' + attr + '"]');
    if (!th) {
      return;
    }
    st.attr = attr;
    st.type = th.getAttribute('data-sorttype') || 'num';
    st.dir = 1;
    sortSectionRows(sec);
  }

  function parseRowMeta(sec, tr, hasEngSort) {
    var isGroup = tr.classList.contains('grp');
    var meta = {
      tr: tr,
      html: null,
      isGroup: isGroup,
      engkey: ''
    };
    if (isGroup) {
      return meta;
    }
    populateSectionMeta(sec, meta, tr.dataset);
    if (hasEngSort) {
      var cell = tr.querySelector('.c-eng');
      meta.engkey = cell ? cell.textContent.trim().toLowerCase() : '';
    }
    return meta;
  }

  function ensureSectionParsed(info) {
    if (info.parsed || !info.tbody) {
      return;
    }
    var rows = info.tbody.rows;
    var items = new Array(rows.length);
    var avail = {};
    for (var i = 0; i < rows.length; i++) {
      var tr = rows[i];
      var meta = parseRowMeta(info.key, tr, info.hasEngSort);
      items[i] = meta;
      if (!meta.isGroup && meta.src) {
        avail[meta.src] = true;
        registerSourceBook(meta.src);
      }
    }
    info.items = items;
    info.parsed = true;
    secAvailBooks[info.key] = avail;
    if (info.key === activeCat) {
      syncSrcBar(activeCat);
    }
  }

  function matchesFeat(meta) {
    if (!meta.hasFtabs) {
      return true;
    }
    if (featClass) {
      if (meta.fcls.indexOf(featClass) < 0) {
        return false;
      }
    } else if (featKeys.length) {
      var matchedTab = featKeys.some(function(key) {
        if (meta.ftabs.indexOf(key) < 0) {
          return false;
        }
        if (key === 'archetype' && featArch !== 'all') {
          return featArch === '__other'
            ? meta.farchs.length === 0
            : meta.farchs.indexOf(featArch) >= 0;
        }
        return true;
      });
      if (!matchedTab) {
        return false;
      }
    }
    if (featLvMin !== null || featLvMax !== null) {
      if (!inRange(meta.flv, featLvMin, featLvMax)) {
        return false;
      }
    }
    if (featTraits.length) {
      var rowFeatTraits = meta.ftraits;
      if (!featTraits.some(function(val) { return rowFeatTraits.indexOf(val) >= 0; })) {
        return false;
      }
    }
    if (featRarities.length && featRarities.indexOf(meta.frar) < 0) {
      return false;
    }
    return true;
  }

  function matchesSpell(meta) {
    if (meta.hasStabs && spellKeys.length) {
      if (!spellKeys.some(function(key) { return meta.stabs.indexOf(key) >= 0; })) {
        return false;
      }
    }
    if (!meta.hasSrank) {
      return true;
    }
    if (spellRankMin !== null || spellRankMax !== null) {
      if (!inRange(meta.srankNum, spellRankMin, spellRankMax)) {
        return false;
      }
    }
    if (spellTraits.length) {
      var rowSpellTraits = meta.straits;
      if (!spellTraits.some(function(val) { return rowSpellTraits.indexOf(val) >= 0; })) {
        return false;
      }
    }
    if (spellRarities.length && spellRarities.indexOf(meta.srar) < 0) {
      return false;
    }
    if (spellDeities.length) {
      var rowDeities = meta.sdeities;
      if (!spellDeities.some(function(val) { return rowDeities.indexOf(val) >= 0; })) {
        return false;
      }
    }
    return true;
  }

  function matchesEquipment(meta) {
    if (!meta.hasEtabs) {
      return true;
    }
    if (equipKeys.length && equipKeys.indexOf(meta.etabs) < 0) {
      return false;
    }
    if (isEquipOnlyMagic() && equipSubs.length && equipSubs.indexOf(meta.esub) < 0) {
      return false;
    }
    if (isEquipOnlyWeaponArmor() && equipKinds.length && equipKinds.indexOf(meta.ekind) < 0) {
      return false;
    }
    if (isEquipOnlyAlchemy() && equipGsubs.length && equipGsubs.indexOf(meta.gsub) < 0) {
      return false;
    }
    if (equipLvMin !== null || equipLvMax !== null) {
      if (!inRange(meta.elv, equipLvMin, equipLvMax)) {
        return false;
      }
    }
    if (equipPriceMin !== null || equipPriceMax !== null) {
      if (!inRange(meta.eprice, equipPriceMin, equipPriceMax)) {
        return false;
      }
    }
    if (equipRarities.length && equipRarities.indexOf(meta.erar) < 0) {
      return false;
    }
    if (equipTraits.length) {
      var rowEquipTraits = meta.etraits;
      if (!equipTraits.some(function(val) { return rowEquipTraits.indexOf(val) >= 0; })) {
        return false;
      }
    }
    if (weaponCats.length || weaponTypes.length || weaponHands.length || weaponGroups.length) {
      if (!meta.hasWeapon) {
        return false;
      }
      if (weaponCats.length &&
          (meta.wcat === undefined || weaponCats.indexOf(meta.wcat) < 0)) {
        return false;
      }
      if (weaponGroups.length) {
        var rowGroups = meta.wgrp;
        if (!weaponGroups.some(function(val) { return rowGroups.indexOf(val) >= 0; })) {
          return false;
        }
      }
      if (weaponTypes.length) {
        var rowTypes = meta.wtype;
        if (!weaponTypes.some(function(val) { return rowTypes.indexOf(val) >= 0; })) {
          return false;
        }
      }
      if (weaponHands.length &&
          (meta.whands === undefined || weaponHands.indexOf(meta.whands) < 0)) {
        return false;
      }
    }
    if (weaponDmgs.length) {
      var rowDmgs = meta.wdmg;
      if (!rowDmgs.some(function(val) { return weaponDmgs.indexOf(val) >= 0; })) {
        return false;
      }
    }
    if (armorCats.length &&
        (meta.acat === undefined || armorCats.indexOf(meta.acat) < 0)) {
      return false;
    }
    return true;
  }

  function matchesBackground(meta) {
    if (!meta.hasBabs) {
      return true;
    }
    return !bgKeys.length || bgKeys.some(function(key) {
      return meta.babs.indexOf(key) >= 0;
    });
  }

  function matchesCreature(meta) {
    if (!meta.hasCtypes) {
      return true;
    }
    if (creatureTypes.length) {
      var rowCreatureTypes = meta.ctypes;
      if (!rowCreatureTypes.some(function(type) { return creatureTypes.indexOf(type) >= 0; })) {
        return false;
      }
    }
    if (creatureTraits.length) {
      var rowCreatureTraits = meta.ctraits;
      if (!creatureTraits.some(function(val) { return rowCreatureTraits.indexOf(val) >= 0; })) {
        return false;
      }
    }
    if (creatureLvMin !== null || creatureLvMax !== null) {
      if (meta.clv === null) {
        return creatureLvNone;
      }
      return inRange(meta.clv, creatureLvMin, creatureLvMax);
    }
    return true;
  }

  function getSectionMatcher(sec) {
    if (sec === 'feat') {
      return matchesFeat;
    }
    if (sec === 'spell') {
      return matchesSpell;
    }
    if (sec === 'equipment') {
      return matchesEquipment;
    }
    if (sec === 'background') {
      return matchesBackground;
    }
    if (sec === 'creature') {
      return matchesCreature;
    }
    return null;
  }

  function getMetaSearchText(meta) {
    if (meta.searchText === undefined) {
      if (meta.tr) {
        meta.searchText = meta.tr.textContent.toLowerCase();
      } else if (meta.html) {
        var gt = meta.html.indexOf('>');
        var inner = gt >= 0 ? meta.html.slice(gt + 1) : meta.html;
        meta.searchText = decodeEntities(inner.replace(/<[^>]+>/g, '')).toLowerCase();
      } else {
        meta.searchText = '';
      }
    }
    return meta.searchText;
  }

  function appendMaterializedRange(sec, list, startIdx, endIdx, targetFrag) {
    var needBuild = [];
    var htmlChunks = [];
    for (var i = startIdx; i < endIdx; i++) {
      if (!list[i].tr && list[i].html) {
        needBuild.push(list[i]);
        htmlChunks.push(list[i].html);
      }
    }
    if (needBuild.length) {
      parserTbody.innerHTML = htmlChunks.join('');
      for (var j = 0; j < needBuild.length; j++) {
        var built = parserTbody.firstElementChild;
        if (built) {
          parserTbody.removeChild(built);
          needBuild[j].tr = built;
          needBuild[j].html = null;
        }
      }
      parserTbody.textContent = '';
    }
    for (var k = startIdx; k < endIdx; k++) {
      var item = list[k];
      if (!item.tr) {
        continue;
      }
      if (!item.isGroup) {
        item.tr.classList.toggle('zebra', !!item._zebraEven);
      }
      syncRowCols(sec, item.tr);
      targetFrag.appendChild(item.tr);
    }
  }

  function applySection(sec, opts) {
    var info = secCache[sec];
    if (!info || !info.tbody) {
      return;
    }
    cancelPendingRender();
    var allowSearch = !!(opts && opts.fromSearch);

    if (!info.loaded) {
      var loadToken = ++renderToken;
      updateLoadProgress(info, 'データを読み込み中…', 0, 0, true);
      setBusyState(sec, true, allowSearch);
      ensureSectionLoaded(sec, function() {
        if (renderToken !== loadToken || activeCat !== sec) {
          return;
        }
        if (info.loaded) {
          applySection(sec, opts);
        } else {
          setBusyState(sec, false);
        }
      });
      return;
    }
    ensureSectionParsed(info);

    var textQuery = searchInput ? searchInput.value.trim().toLowerCase() : '';
    var srcArr = sourceFilters[sec];
    var hasSrc = !!(srcArr && srcArr.length);
    var secMatcher = getSectionMatcher(sec);

    var items = info.items;
    var matched = [];
    var visibleCount = 0;
    var zebraCount = 0;
    var pendingGroup = null;

    for (var i = 0; i < items.length; i++) {
      var meta = items[i];
      if (meta.isGroup) {
        pendingGroup = meta;
        continue;
      }

      var visible =
        (!textQuery || getMetaSearchText(meta).indexOf(textQuery) >= 0) &&
        (!hasSrc || srcArr.indexOf(meta.src) >= 0) &&
        (!secMatcher || secMatcher(meta));

      if (visible) {
        if (pendingGroup) {
          matched.push(pendingGroup);
          pendingGroup = null;
        }
        visibleCount++;
        zebraCount++;
        meta._zebraEven = (zebraCount % 2 === 0);
        matched.push(meta);
      }
    }

    var tableEl = info.tbody.parentNode;
    if (tableEl && tableEl.classList) {
      tableEl.classList.add('js-ready');
    }

    dirtySecs[sec] = false;
    refreshBar(sec, visibleCount);

    var initialCount = Math.min(INITIAL_CHUNK_SIZE, matched.length);
    var firstFrag = document.createDocumentFragment();
    appendMaterializedRange(sec, matched, 0, initialCount, firstFrag);
    info.tbody.textContent = '';
    info.tbody.appendChild(firstFrag);

    if (matched.length <= INITIAL_CHUNK_SIZE) {
      info.renderedAll = true;
      setBusyState(sec, false);
      return;
    }

    info.renderedAll = false;
    var myToken = ++renderToken;
    updateLoadProgress(info, '一覧を展開中…', initialCount, matched.length, false);
    setBusyState(sec, true, allowSearch);

    var restFrag = document.createDocumentFragment();
    var cursor = initialCount;

    function buildNextChunk() {
      if (renderToken !== myToken || activeCat !== sec) {
        return;
      }
      var nextEnd = Math.min(cursor + OFFDOM_CHUNK_SIZE, matched.length);
      appendMaterializedRange(sec, matched, cursor, nextEnd, restFrag);
      cursor = nextEnd;
      updateLoadProgress(info, '一覧を展開中…', cursor, matched.length, false);

      if (cursor < matched.length) {
        scheduleNextFrame(buildNextChunk);
        return;
      }
      // Yield one frame so 100% progress paints before the single final tbody commit.
      scheduleNextFrame(function() {
        if (renderToken !== myToken || activeCat !== sec) {
          return;
        }
        info.tbody.appendChild(restFrag);
        info.renderedAll = true;
        setBusyState(sec, false);
      });
    }

    // Wait two frames so Frame 1 (tab + top 100 rows + progress bar) paints before off-DOM work.
    scheduleNextFrame(function() {
      if (renderToken !== myToken || activeCat !== sec) {
        return;
      }
      scheduleNextFrame(buildNextChunk);
    });
  }

  function hasActiveCondition(sec) {
    if (searchInput && searchInput.value.trim()) {
      return true;
    }
    if (sec && sourceFilters[sec] && sourceFilters[sec].length) {
      return true;
    }
    if (sec === 'feat') {
      if (featClass || featKeys.length ||
          (featKeys.indexOf('archetype') >= 0 && featArch && featArch !== 'all')) {
        return true;
      }
    } else if (sec === 'spell') {
      if (spellKeys.length) {
        return true;
      }
    } else if (sec === 'equipment') {
      if (equipKeys.length ||
          (isEquipOnlyMagic() && equipSubs.length) ||
          (isEquipOnlyWeaponArmor() && equipKinds.length) ||
          (isEquipOnlyAlchemy() && equipGsubs.length)) {
        return true;
      }
    } else if (sec === 'background') {
      if (bgKeys.length) {
        return true;
      }
    }
    return sec ? activeFor(sec).length > 0 : false;
  }

  function updateToolsClearBtn() {
    if (!toolsClearBtn) {
      return;
    }
    toolsClearBtn.disabled = !hasActiveCondition(activeCat);
  }

  function clearActiveTabConditions() {
    var sec = activeCat;
    var clearedCommon = !!(searchInput && searchInput.value);
    if (searchInput) {
      searchInput.value = '';
    }
    if (sec && sourceFilters[sec] && sourceFilters[sec].length) {
      sourceFilters[sec].length = 0;
      syncSrcBar(sec);
    }
    if (sec === 'feat') {
      featKeys.length = 0;
      featClass = '';
      featArch = 'all';
      markFeat();
      markFarch();
    } else if (sec === 'spell') {
      spellKeys.length = 0;
      markSpell();
    } else if (sec === 'equipment') {
      equipKeys.length = 0;
      equipSubs.length = 0;
      equipKinds.length = 0;
      equipGsubs.length = 0;
      markEquip();
    } else if (sec === 'background') {
      bgKeys.length = 0;
      markBg();
    } else if (sec === 'creature') {
      creatureLvNone = false;
      if (creatureLvNoneEl) {
        creatureLvNoneEl.checked = false;
      }
    }
    if (sec) {
      activeFor(sec).forEach(function(item) {
        item.clear();
      });
    }
    if (clearedCommon) {
      apply();
    } else {
      apply(sec);
    }
    saveHash();
  }

  if (toolsClearBtn) {
    toolsClearBtn.addEventListener('click', clearActiveTabConditions);
  }

  function apply(targetSec, opts) {
    if (isInitializing) {
      return;
    }
    appliedQuery = searchInput ? searchInput.value : '';
    updateToolsClearBtn();

    if (targetSec && secCache[targetSec]) {
      dirtySecs[targetSec] = true;
      if (targetSec === activeCat) {
        applySection(targetSec, opts);
      }
      return;
    }

    for (var i = 0; i < secOrder.length; i++) {
      dirtySecs[secOrder[i]] = true;
    }
    if (activeCat && secCache[activeCat]) {
      applySection(activeCat, opts);
    }
  }

  function pushCsvParam(parts, key, arr) {
    if (arr.length) {
      parts.push(key + '=' + encodeURIComponent(arr.join(',')));
    }
  }

  function pushRangeParam(parts, key, minVal, maxVal, formatFn) {
    if (minVal === null && maxVal === null) {
      return;
    }
    var fmt = formatFn || function(v) { return v; };
    parts.push(key + '=' + (minVal === null ? '' : fmt(minVal)) + ',' + (maxVal === null ? '' : fmt(maxVal)));
  }

  function saveHash() {
    var parts = [];
    var activeTab = document.querySelector('.subj-tabs button.on');
    var sec = activeTab ? activeTab.dataset.cat : activeCat;
    if (activeTab) {
      parts.push('cat=' + encodeURIComponent(sec));
    }
    if (searchInput && searchInput.value.trim()) {
      parts.push('q=' + encodeURIComponent(searchInput.value.trim()));
    }

    if (sec === 'feat') {
      if (featClass) {
        parts.push('cls=' + encodeURIComponent(featClass));
      } else {
        pushCsvParam(parts, 'feat', featKeys);
      }
      if (featKeys.indexOf('archetype') >= 0 && !featClass && featArch && featArch !== 'all') {
        parts.push('farch=' + encodeURIComponent(featArch));
      }
      pushRangeParam(parts, 'flvr', featLvMin, featLvMax);
      pushCsvParam(parts, 'ftrait', featTraits);
      pushCsvParam(parts, 'frar', featRarities);
    } else if (sec === 'spell') {
      pushCsvParam(parts, 'spell', spellKeys);
      pushRangeParam(parts, 'srkr', spellRankMin, spellRankMax);
      pushCsvParam(parts, 'strait', spellTraits);
      pushCsvParam(parts, 'srar', spellRarities);
      pushCsvParam(parts, 'sdeity', spellDeities);
    } else if (sec === 'equipment') {
      pushCsvParam(parts, 'equip', equipKeys);
      if (isEquipOnlyMagic()) {
        pushCsvParam(parts, 'esub', equipSubs);
      }
      if (isEquipOnlyWeaponArmor()) {
        pushCsvParam(parts, 'ekind', equipKinds);
      }
      if (isEquipOnlyAlchemy()) {
        pushCsvParam(parts, 'gsub', equipGsubs);
      }
      pushRangeParam(parts, 'elvr', equipLvMin, equipLvMax);
      pushRangeParam(parts, 'epr', equipPriceMin, equipPriceMax, fmtNum);
      pushCsvParam(parts, 'erar', equipRarities);
      pushCsvParam(parts, 'etrait', equipTraits);
      pushCsvParam(parts, 'wcat', weaponCats);
      pushCsvParam(parts, 'wgrp', weaponGroups);
      pushCsvParam(parts, 'wtype', weaponTypes);
      pushCsvParam(parts, 'whands', weaponHands);
      pushCsvParam(parts, 'wdmg', weaponDmgs);
      pushCsvParam(parts, 'acat', armorCats);
    } else if (sec === 'background') {
      pushCsvParam(parts, 'bg', bgKeys);
    } else if (sec === 'creature') {
      pushCsvParam(parts, 'ctype', creatureTypes);
      pushCsvParam(parts, 'ctrait', creatureTraits);
      pushRangeParam(parts, 'clvr', creatureLvMin, creatureLvMax);
      if (creatureLvNone) {
        parts.push('clvnone=1');
      }
    }

    if (sec && sourceFilters[sec]) {
      pushCsvParam(parts, 'src_' + sec, sourceFilters[sec]);
    }

    if (sec && sortState[sec]) {
      var st = sortState[sec];
      var def = SORT_DEFS[sec];
      if (st.attr !== def.attr || st.type !== def.type || st.dir !== 1) {
        var dirLabel = st.dir > 0 ? 'asc' : 'desc';
        parts.push('sort_' + sec + '=' + encodeURIComponent(st.attr.replace(/^data-/, '') + ':' + dirLabel));
      }
    }

    var url = parts.length ? ('#' + parts.join('&')) : (location.pathname + location.search);
    try {
      history.replaceState(null, '', url);
    } catch (e) {
      try {
        location.hash = parts.join('&');
      } catch (e2) {}
    }
  }

  function restoreHash() {
    var rawHash = location.hash.replace(/^#/, '');
    if (!rawHash) {
      return;
    }
    var kv = {};
    rawHash.split('&').forEach(function(pair) {
      var eqIndex = pair.indexOf('=');
      if (eqIndex > 0) {
        try {
          kv[pair.slice(0, eqIndex)] = decodeURIComponent(pair.slice(eqIndex + 1));
        } catch (e) {}
      }
    });

    if (kv.cat) {
      setCat(kv.cat);
    }
    if (searchInput && kv.q !== undefined) {
      searchInput.value = kv.q;
    }
    if (kv.cls) {
      setFeat([], kv.cls);
    } else if (kv.feat) {
      setFeat(parseCsvKeys(kv.feat), '');
    }
    if (kv.farch) {
      featArch = kv.farch;
      markFarch();
    }
    if (kv.spell) {
      spellKeys = parseCsvKeys(kv.spell);
      markSpell();
    }
    if (kv.equip) {
      equipKeys = parseCsvKeys(kv.equip);
    }
    if (kv.esub) {
      equipSubs = parseCsvKeys(kv.esub);
    }
    if (kv.ekind) {
      equipKinds = parseCsvKeys(kv.ekind);
    }
    if (kv.gsub) {
      equipGsubs = parseCsvKeys(kv.gsub).filter(function(g) { return g !== 'plain'; });
    }
    if (kv.equip || kv.esub || kv.ekind || kv.gsub) {
      markEquip();
    }
    if (kv.bg) {
      bgKeys = parseCsvKeys(kv.bg);
      markBg();
    }
    if (kv.ctype) {
      creatureTypes = kv.ctype.split(',');
      markCfilters();
    }

    function setArr(arr, csv) {
      arr.length = 0;
      csv.split(',').forEach(function(item) {
        arr.push(item);
      });
    }

    function parseRange(csv) {
      var parts = (csv || '').split(',');
      function parseBound(raw) {
        if (raw === undefined || raw === '') {
          return null;
        }
        var num = parseFloat(raw);
        return isNaN(num) ? null : num;
      }
      return [parseBound(parts[0]), parseBound(parts[1])];
    }

    function restoreCsvParam(key, arr, syncFn) {
      if (!kv[key]) {
        return;
      }
      setArr(arr, kv[key]);
      if (syncFn) {
        syncFn();
      }
    }

    if (kv.flvr) {
      var fRange = parseRange(kv.flvr);
      featLvMin = fRange[0];
      featLvMax = fRange[1];
      if (featRange) {
        featRange.set(fRange[0], fRange[1]);
      }
    }
    restoreCsvParam('ftrait', featTraits, comboSync['ftrait']);
    if (kv.srkr) {
      var sRange = parseRange(kv.srkr);
      spellRankMin = sRange[0];
      spellRankMax = sRange[1];
      if (spellRankRange) {
        spellRankRange.set(sRange[0], sRange[1]);
      }
    } else if (kv.srank) {
      // Legacy #srank=c0,s1,... hash compatibility.
      var legacyNums = kv.srank.split(',').map(function(v) {
        var m = v.match(/\d+/);
        return m ? parseInt(m[0], 10) : NaN;
      }).filter(function(n) { return !isNaN(n); });
      if (legacyNums.length) {
        spellRankMin = Math.min.apply(null, legacyNums);
        spellRankMax = Math.max.apply(null, legacyNums);
        if (spellRankRange) {
          spellRankRange.set(spellRankMin, spellRankMax);
        }
      }
    }
    restoreCsvParam('strait', spellTraits, comboSync['strait']);
    if (kv.elvr) {
      var eRange = parseRange(kv.elvr);
      equipLvMin = eRange[0];
      equipLvMax = eRange[1];
      if (equipRange) {
        equipRange.set(eRange[0], eRange[1]);
      }
    }
    if (kv.epr) {
      var pRange = parseRange(kv.epr);
      equipPriceMin = pRange[0];
      equipPriceMax = pRange[1];
      equipPriceUnit = 'gp';
      if (priceUnitEl) {
        priceUnitEl.value = 'gp';
      }
      if (priceMinEl) {
        priceMinEl.value = equipPriceMin === null ? '' : fmtNum(equipPriceMin);
      }
      if (priceMaxEl) {
        priceMaxEl.value = equipPriceMax === null ? '' : fmtNum(equipPriceMax);
      }
      priceConvText();
    }
    if (kv.clvr) {
      var cRange = parseRange(kv.clvr);
      creatureLvMin = cRange[0];
      creatureLvMax = cRange[1];
      if (creatureRange) {
        creatureRange.set(cRange[0], cRange[1]);
      }
    }
    if (kv.clvnone) {
      creatureLvNone = true;
      if (creatureLvNoneEl) {
        creatureLvNoneEl.checked = true;
      }
    }
    restoreCsvParam('frar', featRarities, chipMarks['frarf']);
    restoreCsvParam('srar', spellRarities, chipMarks['srarf']);
    restoreCsvParam('erar', equipRarities, chipMarks['erarf']);
    restoreCsvParam('etrait', equipTraits, comboSync['etrait']);
    restoreCsvParam('ctrait', creatureTraits, comboSync['ctrait']);
    restoreCsvParam('wcat', weaponCats, chipMarks['wcatf']);
    restoreCsvParam('wgrp', weaponGroups, comboSync['wgrp']);
    restoreCsvParam('wtype', weaponTypes, chipMarks['wtypef']);
    restoreCsvParam('whands', weaponHands, chipMarks['whandsf']);
    restoreCsvParam('wdmg', weaponDmgs, chipMarks['wdmgf']);
    restoreCsvParam('acat', armorCats, chipMarks['acatf']);
    restoreCsvParam('sdeity', spellDeities, comboSync['sdeity']);

    Object.keys(kv).forEach(function(key) {
      if (key.indexOf('src_') === 0 && kv[key]) {
        var sec = key.slice(4);
        setArr(getSourceList(sec), kv[key]);
      }
    });
    if (kv.src && activeCat && !getSourceList(activeCat).length) {
      setArr(getSourceList(activeCat), kv.src);
    }
    syncSrcBar(activeCat);

    Object.keys(kv).forEach(function(key) {
      if (key.indexOf('sort_') === 0) {
        var sec = key.slice(5);
        if (sortState[sec]) {
          var parts = kv[key].split(':');
          var attr = 'data-' + parts[0];
          var th = document.querySelector('.subj-sec[data-sec="' + sec + '"] th[data-sort="' + attr + '"]');
          if (th) {
            sortState[sec].attr = attr;
            sortState[sec].type = th.getAttribute('data-sorttype') || 'num';
            sortState[sec].dir = parts[1] === 'desc' ? -1 : 1;
            sortSectionRows(sec);
          }
        }
      }
    });

    if (kv.fsort === 'kana') {
      legacySort('feat', 'data-kana');
    }
    if (kv.ssort === 'kana') {
      legacySort('spell', 'data-kana');
    }
    if (kv.esort === 'kana') {
      legacySort('equipment', 'data-kana');
    }
    if (kv.csort === 'level') {
      legacySort('creature', 'data-clv');
    }
  }

  if (searchInput) {
    var debouncedSearch = debounce(function() {
      apply(null, { fromSearch: true });
      saveHash();
    }, SEARCH_DEBOUNCE_MS);
    searchInput.addEventListener('input', function() {
      updateToolsClearBtn();
      debouncedSearch();
    });
  }

  // replaceState does not fire hashchange; this handles in-page hash navigation.
  function resetFacets() {
    if (searchInput) {
      searchInput.value = '';
    }
    featKeys.length = 0;
    featClass = '';
    featArch = 'all';
    spellKeys.length = 0;
    equipKeys.length = 0;
    equipSubs.length = 0;
    equipKinds.length = 0;
    equipGsubs.length = 0;
    bgKeys.length = 0;
    [creatureTypes, creatureTraits, featTraits,
     spellTraits, equipTraits, featRarities, spellRarities,
     equipRarities, spellDeities, weaponCats, weaponTypes,
     weaponHands, weaponGroups, armorCats, weaponDmgs].forEach(
      function(arr) { arr.length = 0; });
    Object.keys(sourceFilters).forEach(function(sec) {
      sourceFilters[sec].length = 0;
    });
    syncSrcBar(activeCat);
    featLvMin = featLvMax = null;
    spellRankMin = spellRankMax = null;
    equipLvMin = equipLvMax = null;
    equipPriceMin = equipPriceMax = null;
    equipPriceUnit = 'gp';
    creatureLvMin = creatureLvMax = null;
    creatureLvNone = false;
    if (featRange) {
      featRange.set(null, null);
    }
    if (spellRankRange) {
      spellRankRange.set(null, null);
    }
    if (equipRange) {
      equipRange.set(null, null);
    }
    if (creatureRange) {
      creatureRange.set(null, null);
    }
    if (priceUnitEl) {
      priceUnitEl.value = 'gp';
    }
    if (priceMinEl) {
      priceMinEl.value = '';
    }
    if (priceMaxEl) {
      priceMaxEl.value = '';
    }
    if (priceMinEl) {
      priceConvText();
    }
    if (creatureLvNoneEl) {
      creatureLvNoneEl.checked = false;
    }
    markFeat();
    markFarch();
    markSpell();
    markEquip();
    markBg();
    markCfilters();
    Object.keys(chipMarks).forEach(function(key) {
      chipMarks[key]();
    });
    Object.keys(comboSync).forEach(function(key) {
      comboSync[key]();
    });
  }

  window.addEventListener('hashchange', function() {
    isInitializing = true;
    resetFacets();
    restoreHash();
    isInitializing = false;
    apply();
  });

  function preloadMissingAvailSecs() {
    secOrder.forEach(function(sec) {
      if (secAvailBooks[sec] || !secCache[sec] || secCache[sec].loaded) {
        return;
      }
      ensureSectionLoaded(sec, function() {
        if (secCache[sec] && secCache[sec].loaded) {
          ensureSectionParsed(secCache[sec]);
        }
      });
    });
  }

  function finishInitialLoad() {
    document.documentElement.classList.remove('subj-pending');
    delete document.documentElement.dataset.pendingCat;
    setTimeout(preloadMissingAvailSecs, 120);
  }

  window._p2rdjSubjBooted = true;
  markFeat();
  markFarch();
  Object.keys(sortState).forEach(function(sec) {
    markSortHeads(sec);
  });
  restoreHash();
  mountSrcBar(activeCat);
  isInitializing = false;
  window.addEventListener('pageshow', function(event) {
    if (event.persisted) {
      isInitializing = true;
      restoreHash();
      isInitializing = false;
      apply();
      finishInitialLoad();
      return;
    }
    var curQuery = searchInput ? searchInput.value : '';
    if (curQuery !== appliedQuery) {
      apply();
    }
  });
  var initInfo = activeCat ? secCache[activeCat] : null;
  if (initInfo && !initInfo.loaded) {
    ensureSectionLoaded(activeCat, function() {
      if (activeCat && secCache[activeCat] && secCache[activeCat].loaded) {
        apply();
      }
      finishInitialLoad();
    });
  } else {
    apply();
    finishInitialLoad();
  }
})();
