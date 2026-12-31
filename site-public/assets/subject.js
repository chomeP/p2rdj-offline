(function() {
  var COLS_STORAGE_KEY = 'p2rdj-idx-cols';
  var SEARCH_DEBOUNCE_MS = 150;
  var SUBJECT_DATA_PREFIX = 'assets/subject-data-';
  var AON_LINK_TITLE = 'Archives of Nethys でこのエントリを開く';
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

  var tabs = document.querySelectorAll('.subj-tabs button');
  var secs = document.querySelectorAll('.subj-sec');
  var searchInput = document.getElementById('subj-q');
  var enCheckbox = document.getElementById('subj-en');
  var enPill = document.getElementById('en-pill');
  var toolsEl = document.querySelector('.subj-tools');
  var toolsClearBtn = null;
  if (toolsEl) {
    toolsClearBtn = document.createElement('button');
    toolsClearBtn.type = 'button';
    toolsClearBtn.className = 'subj-clear';
    toolsClearBtn.textContent = '条件をクリア';
    toolsClearBtn.disabled = true;
    toolsEl.appendChild(toolsClearBtn);
  }

  // Section cache and lazy apply state
  var isInitializing = true;
  var secCache = {};
  var secOrder = [];
  var dirtySecs = {};
  var activeCat = '';
  var appliedQuery = '';
  var appliedEn = false;
  secs.forEach(function(secEl) {
    var secKey = secEl.dataset.sec;
    if (!secKey) {
      return;
    }
    var box = secEl.querySelector('.filters-box');
    var tbody = secEl.querySelector('tbody');
    var hasInlineRows = !!(tbody && tbody.rows && tbody.rows.length > 0);
    secCache[secKey] = {
      key: secKey,
      el: secEl,
      tbody: tbody,
      box: box,
      countEl: box ? box.querySelector('.filters-count') : null,
      wrapEl: box ? box.querySelector('.active-filters') : null,
      clearBtn: box ? box.querySelector('.filters-clear') : null,
      items: null,
      parsed: false,
      loaded: hasInlineRows,
      loading: false,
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

  // Filter state
  var featKey = 'all';
  var featClass = '';
  var featArch = 'all';
  var spellKey = 'all';
  var equipKey = 'all';
  var equipSub = 'all';
  var equipKind = 'all';
  var equipGsub = 'all';
  var bgKey = 'all';
  var creatureTypes = [];
  var creatureTraits = [];
  var creatureLvMin = null;
  var creatureLvMax = null;
  var creatureLvNone = false;
  var featLvMin = null;
  var featLvMax = null;
  var featTraits = [];
  var spellRanks = [];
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

  function toggleVal(arr, value) {
    var index = arr.indexOf(value);
    if (index >= 0) {
      arr.splice(index, 1);
    } else {
      arr.push(value);
    }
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

  // Category tabs
  function setCat(cat) {
    // Fall back to the first tab if a hash names an unknown category.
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
    tabs.forEach(function(tab) {
      tab.classList.toggle('on', tab.dataset.cat === cat);
    });
    secs.forEach(function(sec) {
      sec.classList.toggle('on', sec.dataset.sec === cat);
    });
    activeCat = cat;
    updateToolsClearBtn();
    if (!isInitializing && dirtySecs[cat]) {
      applySection(cat);
    }
  }

  tabs.forEach(function(button) {
    button.addEventListener('click', function() {
      setCat(button.dataset.cat);
      saveHash();
    });
  });

  // Feat tabs
  var featButtons = document.querySelectorAll('.feat-tabs button');

  function markFeat() {
    featButtons.forEach(function(button) {
      var isOn = featClass
        ? (button.dataset.fcls === featClass)
        : (button.dataset.fcls === undefined && (button.dataset.ftab || 'all') === featKey);
      button.classList.toggle('on', !!isOn);
    });
  }

  function setFeat(key, cls) {
    featKey = key || 'all';
    featClass = cls || '';
    markFeat();
    markFarch();
    apply('feat');
  }

  featButtons.forEach(function(button) {
    button.addEventListener('click', function() {
      if (button.dataset.fcls) {
        setFeat('all', button.dataset.fcls);
      } else {
        setFeat(button.dataset.ftab || 'all', '');
      }
      saveHash();
    });
  });

  // Single-select archetype combobox shown only under the アーキタイプ tab.
  var archCombo = document.querySelector('.arch-combo');
  var archBtn = archCombo ? archCombo.querySelector('.combo-btn') : null;
  var archPanel = archCombo ? archCombo.querySelector('.combo-panel') : null;
  var archOpts = archCombo
    ? Array.prototype.slice.call(archCombo.querySelectorAll('.arch-opt'))
    : [];
  var archQuery = archCombo ? archCombo.querySelector('.arch-q') : null;
  var archRow = document.querySelector('.feat-archrow');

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
      archBtn.textContent = 'アーキタイプ: ' + label +
        (countText ? '（' + countText + '）' : '') + ' ▾';
    }
    if (archRow) {
      archRow.style.display = (featKey === 'archetype' && !featClass) ? '' : 'none';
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

  // Spell tabs
  var spellButtons = document.querySelectorAll('.spell-tabs button');

  function markSpell() {
    spellButtons.forEach(function(button) {
      button.classList.toggle('on', (button.dataset.stab || 'all') === spellKey);
    });
  }

  spellButtons.forEach(function(button) {
    button.addEventListener('click', function() {
      spellKey = button.dataset.stab || 'all';
      markSpell();
      apply('spell');
      saveHash();
    });
  });

  // Equipment tabs
  var equipButtons = document.querySelectorAll('.equip-tabs button');
  // Equipment sub-tabs (kept separate from other control groups).
  var equipSubButtons = document.querySelectorAll('.equip-subtabs button');
  var equipSubRow = document.querySelector('.equip-subtabs');
  var equipKindButtons = document.querySelectorAll('.equip-kindtabs button');
  var equipKindRow = document.querySelector('.equip-kindtabs');
  var equipGsubButtons = document.querySelectorAll('.equip-gsubtabs button');
  var equipGsubRow = document.querySelector('.equip-gsubtabs');

  var kindCountsCache = null;
  var gsubCountsCache = null;

  function getKindCounts() {
    var equipInfo = secCache['equipment'];
    if (equipInfo && !equipInfo.loaded) {
      return {
        weapon: { all: 0, normal: 0, magic: 0, other: 0 },
        armor: { all: 0, normal: 0, magic: 0, other: 0 }
      };
    }
    if (kindCountsCache) {
      return kindCountsCache;
    }
    kindCountsCache = {
      weapon: { all: 0, normal: 0, magic: 0, other: 0 },
      armor: { all: 0, normal: 0, magic: 0, other: 0 }
    };
    if (equipInfo && equipInfo.tbody) {
      var rows = equipInfo.tbody.rows;
      for (var i = 0; i < rows.length; i++) {
        var tr = rows[i];
        var bucket = kindCountsCache[tr.dataset.etabs];
        if (!bucket) {
          continue;
        }
        bucket.all++;
        var ekind = tr.dataset.ekind;
        if (ekind === 'normal' || ekind === 'magic' || ekind === 'other') {
          bucket[ekind]++;
        }
      }
    }
    return kindCountsCache;
  }

  function getGsubCounts() {
    var equipInfo = secCache['equipment'];
    if (equipInfo && !equipInfo.loaded) {
      return { all: 0 };
    }
    if (gsubCountsCache) {
      return gsubCountsCache;
    }
    gsubCountsCache = { all: 0 };
    if (equipInfo && equipInfo.tbody) {
      var rows = equipInfo.tbody.rows;
      for (var i = 0; i < rows.length; i++) {
        var tr = rows[i];
        if (tr.dataset.etabs !== 'alchemy') {
          continue;
        }
        gsubCountsCache.all++;
        var g = tr.dataset.gsub || 'plain';
        gsubCountsCache[g] = (gsubCountsCache[g] || 0) + 1;
      }
    }
    return gsubCountsCache;
  }

  function markKind() {
    equipKindButtons.forEach(function(button) {
      button.classList.toggle('on', (button.dataset.ekind || 'all') === equipKind);
    });
    if (!equipKindRow) {
      return;
    }
    var showKind = (equipKey === 'weapon' || equipKey === 'armor');
    equipKindRow.style.display = showKind ? '' : 'none';
    if (!showKind) {
      return;
    }

    // Counts are derived from rows of the active weapon/armor tab
    // (every row carries normal, magic, or other).
    var counts = getKindCounts()[equipKey] || { all: 0 };
    equipKindRow.querySelectorAll('[data-ekind-n]').forEach(function(span) {
      span.textContent = counts[span.dataset.ekindN] || 0;
    });
  }

  function markGsub() {
    equipGsubButtons.forEach(function(button) {
      button.classList.toggle('on', (button.dataset.gsub || 'all') === equipGsub);
    });
    if (!equipGsubRow) {
      return;
    }

    // Alchemy sub-category row; counts come from alchemy rows only.
    var showGsub = equipKey === 'alchemy';
    equipGsubRow.style.display = showGsub ? '' : 'none';
    if (!showGsub) {
      return;
    }
    var counts = getGsubCounts();
    equipGsubRow.querySelectorAll('[data-gsub-n]').forEach(function(span) {
      span.textContent = counts[span.dataset.gsubN] || 0;
    });
  }

  function markEquip() {
    var equipSec = document.querySelector('.subj-sec[data-sec="equipment"]');
    if (equipSec) {
      equipSec.dataset.etabNow = equipKey;
    }
    equipButtons.forEach(function(button) {
      button.classList.toggle('on', (button.dataset.etab || 'all') === equipKey);
    });
    equipSubButtons.forEach(function(button) {
      button.classList.toggle('on', (button.dataset.esub || 'all') === equipSub);
    });
    if (equipSubRow) {
      equipSubRow.style.display = equipKey === 'magic' ? '' : 'none';
    }
    markKind();
    markGsub();
  }

  equipButtons.forEach(function(button) {
    button.addEventListener('click', function() {
      equipKey = button.dataset.etab || 'all';
      markEquip();
      apply('equipment');
      saveHash();
    });
  });

  equipSubButtons.forEach(function(button) {
    button.addEventListener('click', function() {
      equipSub = button.dataset.esub || 'all';
      markEquip();
      apply('equipment');
      saveHash();
    });
  });

  equipKindButtons.forEach(function(button) {
    button.addEventListener('click', function() {
      equipKind = button.dataset.ekind || 'all';
      markKind();
      apply('equipment');
      saveHash();
    });
  });

  equipGsubButtons.forEach(function(button) {
    button.addEventListener('click', function() {
      equipGsub = button.dataset.gsub || 'all';
      markGsub();
      apply('equipment');
      saveHash();
    });
  });

  // Background tabs
  var bgButtons = document.querySelectorAll('.bg-tabs button');

  function markBg() {
    bgButtons.forEach(function(button) {
      button.classList.toggle('on', (button.dataset.btab || 'all') === bgKey);
    });
  }

  bgButtons.forEach(function(button) {
    button.addEventListener('click', function() {
      bgKey = button.dataset.btab || 'all';
      markBg();
      apply('background');
      saveHash();
    });
  });

  // Creature type filters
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

  document.querySelectorAll('[data-call]').forEach(function(button) {
    button.addEventListener('click', function() {
      creatureTypes = [];
      creatureTypeButtons.forEach(function(typeBtn) {
        creatureTypes.push(typeBtn.dataset.ctype);
      });
      markCfilters();
      apply('creature');
      saveHash();
    });
  });

  document.querySelectorAll('[data-cclear]').forEach(function(button) {
    button.addEventListener('click', function() {
      creatureTypes = [];
      markCfilters();
      apply('creature');
      saveHash();
    });
  });

  // Slim chip filters shared by the feat / spell / equipment lists:
  // multi-select chips (OR within a group), wired by data attribute
  // name; 全 selects every chip of the group, 解 clears it.  The
  // trait filters are checkbox comboboxes instead (the trait
  // vocabulary is far too large for chips) — see wireCombo below.
  // Numeric facets (levels, price) are range combos — see
  // wireRange below.
  var chipArrs = {
    srvf: spellRanks,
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
    srvf: 'spell',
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

  document.querySelectorAll('[data-allfor]').forEach(function(button) {
    button.addEventListener('click', function() {
      var key = button.dataset.allfor;
      chipArrs[key].length = 0;
      document.querySelectorAll('[data-' + key + ']').forEach(function(chip) {
        chipArrs[key].push(chip.dataset[key]);
      });
      chipMarks[key]();
      apply(chipSecs[key]);
      saveHash();
    });
  });

  document.querySelectorAll('[data-clearfor]').forEach(function(button) {
    button.addEventListener('click', function() {
      var key = button.dataset.clearfor;
      chipArrs[key].length = 0;
      chipMarks[key]();
      apply(chipSecs[key]);
      saveHash();
    });
  });

  // Multi-select checkbox comboboxes (OR matching within each facet).
  // Hash values are comma-joined under each facet's parameter name.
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

  document.querySelectorAll('.combo[data-sec]').forEach(function(el) {
    var sec = el.getAttribute('data-sec');
    if (!sourceFilters[sec]) {
      sourceFilters[sec] = [];
    }
    comboState['src:' + sec] = sourceFilters[sec];
  });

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

  function srcLabel(sec, value) {
    var el = document.querySelector('.combo[data-sec="' + sec + '"]');
    return el ? comboBoxLabel(el, value) : value;
  }

  function comboLabelFor(key, value) {
    var el = document.querySelector('.combo[data-combo="' + key + '"]');
    return el ? comboBoxLabel(el, value) : value;
  }

  function wireCombo(el) {
    var sec = el.getAttribute('data-sec');
    var key = sec ? ('src:' + sec) : el.getAttribute('data-combo');
    var targetSec = sec || comboSecs[key];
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

    // Panel-top name filter (.combo-search, the part the archetype
    // combo carries): narrows the option rows by label substring.
    // Display only — it never touches the checked state, the hash
    // or the matching, and a checked row hidden by the filter
    // stays selected (the button summary and the active-filter
    // chips keep it visible).  Opening the panel resets it, like
    // the archetype combo's input.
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

    panel.querySelectorAll('[data-combo-all]').forEach(function(allBtn) {
      allBtn.addEventListener('click', function() {
        arr.length = 0;
        boxes.forEach(function(box) {
          arr.push(box.value);
        });
        sync();
        apply(targetSec);
        saveHash();
      });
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

  // Optional column menu: reads column definitions from window.IDXCOLS
  // and persists reader preferences in localStorage (kept out of hash).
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
    // Initial HTML already ships with optional columns hidden (.col-off);
    // skip scanning tens of thousands of cells while still in default state.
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
      // flexible columns first (特性 / 概要 — they hold the slack),
      // then the name column down to its 18% floor, then the other
      // permanent columns down to 4%; if even that is not enough,
      // scale every visible column proportionally.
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
      // round to 0.1 and let the widest visible flexible column
      // absorb the drift, so the row always sums to 100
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

    secEl.querySelectorAll('col[data-col]').forEach(function(col) {
      var key = col.getAttribute('data-col');
      var vis = !!visMap[key];
      col.classList.toggle('col-off', !vis);
      col.style.width = vis ? widths[key] + '%' : '';
    });
    secEl.querySelectorAll('th[data-col],td[data-col]').forEach(function(cell) {
      var key = cell.getAttribute('data-col');
      cell.classList.toggle('col-off', !visMap[key]);
    });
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

  // Numeric range inputs: non-numeric values are ignored, values clamp
  // to min/max attributes, reversed pairs swap, and input is debounced.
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

  // Price range: the inputs are in the unit the reader picked
  // (gp/pp/sp/cp); the state is always the gp equivalent, and the
  // note next to the inputs shows that conversion.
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

  // Collapsible filter panels and active-filter bar (shows result
  // count and removable chips for applied panel filters).
  document.querySelectorAll('.filters-box').forEach(function(box) {
    var toggle = box.querySelector('.filters-toggle');
    var panel = box.querySelector('.filters-panel');
    if (!toggle || !panel) {
      return;
    }
    toggle.addEventListener('click', function() {
      var willOpen = panel.hidden;
      panel.hidden = !willOpen;
      toggle.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      toggle.textContent = willOpen ? '絞り込み（閉じる）' : '絞り込み';
    });
  });

  function chipLabel(attr, value) {
    var button = document.querySelector('[data-' + attr + '="' + value + '"]');
    return button ? button.textContent.replace(/（[^）]*）\s*$/, '') : value;
  }

  function rangeLabel(name, minVal, maxVal) {
    return name + ' ' + (minVal === null ? '' : minVal) + '～' + (maxVal === null ? '' : maxVal);
  }

  function collectSourceActive(sec, push) {
    if (!sourceFilters[sec] || !sourceFilters[sec].length) {
      return;
    }
    sourceFilters[sec].slice().forEach(function(val) {
      push('出典: ' + srcLabel(sec, val), function() {
        toggleVal(sourceFilters[sec], val);
        if (comboSync['src:' + sec]) {
          comboSync['src:' + sec]();
        }
      });
    });
  }

  function collectFeatActive(push) {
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
    spellRanks.forEach(function(val) {
      push('ランク: ' + chipLabel('srvf', val), function() {
        toggleVal(spellRanks, val);
        chipMarks['srvf']();
      });
    });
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
      var priceText = '価格 ' +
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
      push('不明を含む', function() {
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

    collectSourceActive(sec, push);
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
    if (!info || !info.box) {
      return;
    }
    if (info.countEl) {
      info.countEl.textContent = '結果 ' + visibleCount + '件';
    }

    var list = activeFor(sec);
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

  // Header-click sorting: clicking a th[data-sort] sorts its section;
  // clicking again reverses direction. Ties fall back to kana ascending,
  // then the section's numeric key ascending. Missing values stay last
  // in both directions. The ▲/▼ indicator is positioned out of flow so
  // active headers do not widen.
  var sortState = {};
  Object.keys(SORT_DEFS).forEach(function(sec) {
    sortState[sec] = {
      attr: SORT_DEFS[sec].attr,
      type: SORT_DEFS[sec].type,
      dir: 1
    };
  });

  function sortVal(tr, attr, type) {
    var raw = tr.getAttribute(attr);
    if (type === 'num') {
      if (raw === null || raw === '') {
        return null;
      }
      var num = parseFloat(raw);
      return isNaN(num) ? null : num;
    }
    if (type === 'str') {
      return (raw === null || raw === '') ? null : raw;
    }
    return raw || '';
  }

  function cmpFor(sec) {
    var st = sortState[sec];
    return function(a, b) {
      var va = sortVal(a, st.attr, st.type);
      var vb = sortVal(b, st.attr, st.type);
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
      var ka = a.dataset.kana || '';
      var kb = b.dataset.kana || '';
      if (ka < kb) {
        return -1;
      }
      if (ka > kb) {
        return 1;
      }
      var na = sortVal(a, SORT_DEFS[sec].num, 'num');
      var nb = sortVal(b, SORT_DEFS[sec].num, 'num');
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
        ind.style.cssText =
          'position:absolute;right:3px;top:50%;' +
          'transform:translateY(-50%);font-size:.78em;line-height:1;' +
          'pointer-events:none';
        th.appendChild(ind);
      }
      var isOn = th.getAttribute('data-sort') === st.attr;
      ind.textContent = isOn ? (st.dir > 0 ? '▲' : '▼') : '';
      if (isOn) {
        th.setAttribute('aria-sort', st.dir > 0 ? 'ascending' : 'descending');
      } else {
        th.removeAttribute('aria-sort');
      }
    });
  }

  function sortSectionRows(sec) {
    var info = secCache[sec];
    if (info && !info.loaded) {
      info.needsSort = true;
      markSortHeads(sec);
      return;
    }
    var tbody = info ? info.tbody : document.querySelector('.subj-sec[data-sec="' + sec + '"] tbody');
    if (!tbody) {
      return;
    }
    var rows = Array.prototype.slice.call(tbody.rows);
    rows.sort(cmpFor(sec));
    var frag = document.createDocumentFragment();
    for (var i = 0; i < rows.length; i++) {
      frag.appendChild(rows[i]);
    }
    tbody.appendChild(frag);
    if (info && info.parsed) {
      info.items = rows.map(function(tr) {
        return tr._rowMeta;
      });
    }
    markSortHeads(sec);
    if (!isInitializing) {
      stripeSection(sec);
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

  // Precompute lowercased English sort keys from .c-eng cells.
  function precomputeEngKeys(info) {
    if (!info || !info.hasEngSort || !info.tbody) {
      return;
    }
    var rows = info.tbody.rows;
    for (var i = 0; i < rows.length; i++) {
      var tr = rows[i];
      var cell = tr.querySelector('.c-eng');
      tr.dataset.engkey = cell ? cell.textContent.trim().toLowerCase() : '';
    }
  }

  secOrder.forEach(function(secKey) {
    if (secCache[secKey].loaded) {
      precomputeEngKeys(secCache[secKey]);
    }
  });

  // Issue #5 (Option A): hydrate empty <tbody> sections from per-tab JS
  // files (assets/subject-data-<sec>.js -> window.P2RDJ_SUBJECT_ROWS[sec]).
  // Inline sections (spell-list.html and pre-split HTML) start loaded=true.
  function hydrateSection(info, htmlStr) {
    if (!info || !info.tbody || info.loaded) {
      return;
    }
    info.tbody.innerHTML = htmlStr || '';
    info.loaded = true;
    info.loading = false;
    info.parsed = false;
    info.items = null;
    info.el.classList.remove('sec-loading', 'sec-load-err');
    precomputeEngKeys(info);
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
      sortSectionRows(info.key);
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

  // Issue #5 (Option B-2): lazily populate the standard AoN tooltip title on
  // hover/focus instead of repeating the identical title attribute on every link.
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

  // Zebra striping counts visible rows only: nth-child would also
  // count rows the filters hid (and group heading rows), leaving two
  // same-background rows in a row.
  function stripeSection(sec) {
    var info = secCache[sec];
    if (!info || !info.tbody) {
      return;
    }
    var count = 0;
    var items = info.items;
    if (items) {
      for (var i = 0; i < items.length; i++) {
        var meta = items[i];
        if (meta.isGroup) {
          continue;
        }
        if (meta.hidden) {
          meta.tr.classList.remove('zebra');
          continue;
        }
        count++;
        meta.tr.classList.toggle('zebra', count % 2 === 0);
      }
      return;
    }
    var rows = info.tbody.rows;
    for (var j = 0; j < rows.length; j++) {
      var tr = rows[j];
      if (tr.classList.contains('grp')) {
        continue;
      }
      if (tr.style.display === 'none') {
        tr.classList.remove('zebra');
        continue;
      }
      count++;
      tr.classList.toggle('zebra', count % 2 === 0);
    }
  }

  function parseRowMeta(sec, tr) {
    var isGroup = tr.classList.contains('grp');
    var meta = {
      tr: tr,
      isGroup: isGroup,
      hidden: tr.style.display === 'none'
    };
    if (isGroup) {
      return meta;
    }
    var d = tr.dataset;
    meta.en = d.en === '1';
    meta.src = d.src || '';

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
      meta.hasSrank = d.srank !== undefined;
      if (meta.hasSrank) {
        meta.srank = d.srank;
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
    return meta;
  }

  function ensureSectionParsed(info) {
    if (info.parsed || !info.tbody) {
      return;
    }
    var rows = info.tbody.rows;
    var items = new Array(rows.length);
    for (var i = 0; i < rows.length; i++) {
      var tr = rows[i];
      var meta = parseRowMeta(info.key, tr);
      tr._rowMeta = meta;
      items[i] = meta;
    }
    info.items = items;
    info.parsed = true;
  }

  function matchesFeat(meta) {
    if (!meta.hasFtabs) {
      return true;
    }
    if (featClass) {
      if (meta.fcls.indexOf(featClass) < 0) {
        return false;
      }
    } else if (featKey !== 'all') {
      if (meta.ftabs.indexOf(featKey) < 0) {
        return false;
      }
      if (featKey === 'archetype' && featArch !== 'all') {
        var archOk = featArch === '__other'
          ? meta.farchs.length === 0
          : meta.farchs.indexOf(featArch) >= 0;
        if (!archOk) {
          return false;
        }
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
    if (meta.hasStabs && spellKey !== 'all') {
      if (meta.stabs.indexOf(spellKey) < 0) {
        return false;
      }
    }
    if (!meta.hasSrank) {
      return true;
    }
    if (spellRanks.length && spellRanks.indexOf(meta.srank) < 0) {
      return false;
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
    if (equipKey === 'magic') {
      if (meta.etabs !== 'magic' ||
          (equipSub !== 'all' && meta.esub !== equipSub)) {
        return false;
      }
    } else if (equipKey !== 'all' && meta.etabs !== equipKey) {
      return false;
    }
    if ((equipKey === 'weapon' || equipKey === 'armor') &&
        equipKind !== 'all' && meta.ekind !== equipKind) {
      return false;
    }
    if (equipKey === 'alchemy' &&
        equipGsub !== 'all' && meta.gsub !== equipGsub) {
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
    return bgKey === 'all' || meta.babs.indexOf(bgKey) >= 0;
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

  function setMetaHidden(meta, hidden) {
    if (meta.hidden !== hidden) {
      meta.hidden = hidden;
      meta.tr.style.display = hidden ? 'none' : '';
    }
  }

  // Lazily cache lowercased row text so repeated filtering avoids
  // rebuilding temporary strings from DOM textContent on every call.
  function getRowSearchText(tr) {
    if (tr._searchText === undefined) {
      tr._searchText = tr.textContent.toLowerCase();
    }
    return tr._searchText;
  }

  function applySection(sec) {
    var info = secCache[sec];
    if (!info || !info.tbody) {
      return;
    }
    if (!info.loaded) {
      ensureSectionLoaded(sec, function() {
        if (info.loaded && activeCat === sec) {
          applySection(sec);
        }
      });
      return;
    }
    ensureSectionParsed(info);

    var textQuery = searchInput ? searchInput.value.trim().toLowerCase() : '';
    var onlyEn = !!(enCheckbox && enCheckbox.checked);
    var srcArr = sourceFilters[sec];
    var hasSrc = !!(srcArr && srcArr.length);
    var secMatcher = getSectionMatcher(sec);

    var items = info.items;
    var visibleCount = 0;
    var zebraCount = 0;
    var groupMeta = null;
    var groupHasVisible = false;

    for (var i = 0; i < items.length; i++) {
      var meta = items[i];
      if (meta.isGroup) {
        if (groupMeta) {
          setMetaHidden(groupMeta, !groupHasVisible);
        }
        groupMeta = meta;
        groupHasVisible = false;
        continue;
      }

      var visible =
        (!textQuery || getRowSearchText(meta.tr).indexOf(textQuery) >= 0) &&
        (!onlyEn || meta.en) &&
        (!hasSrc || srcArr.indexOf(meta.src) >= 0) &&
        (!secMatcher || secMatcher(meta));

      setMetaHidden(meta, !visible);
      if (visible) {
        visibleCount++;
        zebraCount++;
        groupHasVisible = true;
        meta.tr.classList.toggle('zebra', zebraCount % 2 === 0);
      } else {
        meta.tr.classList.remove('zebra');
      }
    }

    if (groupMeta) {
      setMetaHidden(groupMeta, !groupHasVisible);
    }

    var tableEl = info.tbody.parentNode;
    if (tableEl && tableEl.classList) {
      tableEl.classList.add('js-ready');
    }

    dirtySecs[sec] = false;
    refreshBar(sec, visibleCount);
  }

  function hasActiveCondition(sec) {
    if (searchInput && searchInput.value.trim()) {
      return true;
    }
    if (enCheckbox && enCheckbox.checked) {
      return true;
    }
    if (sec === 'feat') {
      if (featClass || (featKey && featKey !== 'all') ||
          (featKey === 'archetype' && featArch && featArch !== 'all')) {
        return true;
      }
    } else if (sec === 'spell') {
      if (spellKey && spellKey !== 'all') {
        return true;
      }
    } else if (sec === 'equipment') {
      if ((equipKey && equipKey !== 'all') ||
          (equipKey === 'magic' && equipSub && equipSub !== 'all') ||
          ((equipKey === 'weapon' || equipKey === 'armor') && equipKind && equipKind !== 'all') ||
          (equipKey === 'alchemy' && equipGsub && equipGsub !== 'all')) {
        return true;
      }
    } else if (sec === 'background') {
      if (bgKey && bgKey !== 'all') {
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
    var clearedCommon = !!(searchInput && searchInput.value) ||
      !!(enCheckbox && enCheckbox.checked);
    if (searchInput) {
      searchInput.value = '';
    }
    if (enCheckbox) {
      enCheckbox.checked = false;
    }
    if (sec === 'feat') {
      featKey = 'all';
      featClass = '';
      featArch = 'all';
      markFeat();
      markFarch();
    } else if (sec === 'spell') {
      spellKey = 'all';
      markSpell();
    } else if (sec === 'equipment') {
      equipKey = 'all';
      equipSub = 'all';
      equipKind = 'all';
      equipGsub = 'all';
      markEquip();
    } else if (sec === 'background') {
      bgKey = 'all';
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

  // Apply active filters to the visible section immediately and mark
  // inactive sections dirty so they update lazily on tab switch.
  function apply(targetSec) {
    if (isInitializing) {
      return;
    }
    var onlyEn = !!(enCheckbox && enCheckbox.checked);
    appliedQuery = searchInput ? searchInput.value : '';
    appliedEn = onlyEn;
    if (enPill) {
      enPill.classList.toggle('off', !onlyEn);
    }
    updateToolsClearBtn();

    if (targetSec && secCache[targetSec]) {
      dirtySecs[targetSec] = true;
      if (targetSec === activeCat) {
        applySection(targetSec);
      }
      return;
    }

    for (var i = 0; i < secOrder.length; i++) {
      dirtySecs[secOrder[i]] = true;
    }
    if (activeCat && secCache[activeCat]) {
      applySection(activeCat);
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

  // Store active tab and its filter state (plus common q/en) in location.hash
  // via replaceState so browser Back and shared URLs stay clean and scoped to
  // the visible tab while inactive tabs keep their state in memory.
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
    if (enCheckbox && enCheckbox.checked) {
      parts.push('en=1');
    }

    if (sec === 'feat') {
      if (featClass) {
        parts.push('cls=' + encodeURIComponent(featClass));
      } else if (featKey && featKey !== 'all') {
        parts.push('feat=' + encodeURIComponent(featKey));
      }
      if (featKey === 'archetype' && !featClass && featArch && featArch !== 'all') {
        parts.push('farch=' + encodeURIComponent(featArch));
      }
      pushRangeParam(parts, 'flvr', featLvMin, featLvMax);
      pushCsvParam(parts, 'ftrait', featTraits);
      pushCsvParam(parts, 'frar', featRarities);
    } else if (sec === 'spell') {
      if (spellKey && spellKey !== 'all') {
        parts.push('spell=' + encodeURIComponent(spellKey));
      }
      pushCsvParam(parts, 'srank', spellRanks);
      pushCsvParam(parts, 'strait', spellTraits);
      pushCsvParam(parts, 'srar', spellRarities);
      pushCsvParam(parts, 'sdeity', spellDeities);
    } else if (sec === 'equipment') {
      if (equipKey && equipKey !== 'all') {
        parts.push('equip=' + encodeURIComponent(equipKey));
      }
      if (equipKey === 'magic' && equipSub && equipSub !== 'all') {
        parts.push('esub=' + encodeURIComponent(equipSub));
      }
      if ((equipKey === 'weapon' || equipKey === 'armor') && equipKind && equipKind !== 'all') {
        parts.push('ekind=' + encodeURIComponent(equipKind));
      }
      if (equipKey === 'alchemy' && equipGsub && equipGsub !== 'all') {
        parts.push('gsub=' + encodeURIComponent(equipGsub));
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
      if (bgKey && bgKey !== 'all') {
        parts.push('bg=' + encodeURIComponent(bgKey));
      }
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
    if (enCheckbox && kv.en === '1') {
      enCheckbox.checked = true;
    }
    if (kv.cls) {
      setFeat('all', kv.cls);
    } else if (kv.feat) {
      setFeat(kv.feat, '');
    }
    if (kv.farch) {
      featArch = kv.farch;
      markFarch();
    }
    if (kv.spell) {
      spellKey = kv.spell;
      markSpell();
    }
    if (kv.equip) {
      equipKey = kv.equip;
    }
    if (kv.esub) {
      equipSub = kv.esub;
    }
    if (kv.ekind) {
      equipKind = kv.ekind;
    }
    if (kv.gsub && kv.gsub !== 'plain') {
      equipGsub = kv.gsub;
    }
    if (kv.equip || kv.esub || kv.ekind || kv.gsub) {
      markEquip();
    }
    if (kv.bg) {
      bgKey = kv.bg;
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
    restoreCsvParam('srank', spellRanks, chipMarks['srvf']);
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
      if (key.indexOf('src_') === 0) {
        var sec = key.slice(4);
        if (!sourceFilters[sec]) {
          sourceFilters[sec] = [];
        }
        setArr(sourceFilters[sec], kv[key]);
        if (comboSync['src:' + sec]) {
          comboSync['src:' + sec]();
        }
      }
    });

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
      apply();
      saveHash();
    }, SEARCH_DEBOUNCE_MS);
    searchInput.addEventListener('input', function() {
      updateToolsClearBtn();
      debouncedSearch();
    });
  }
  if (enCheckbox) {
    enCheckbox.addEventListener('change', function() {
      apply();
      saveHash();
    });
  }

  // Trait-footer links (issue #11) navigate by hash alone, also
  // from inside the index page itself: reset every facet to its
  // default and restore from the new hash, reproducing the state
  // a fresh load of that URL would show, without a reload.
  // saveHash writes with replaceState, which never fires
  // hashchange, so ordinary filter edits do not pass through here.
  function resetFacets() {
    if (searchInput) {
      searchInput.value = '';
    }
    if (enCheckbox) {
      enCheckbox.checked = false;
    }
    featKey = 'all';
    featClass = '';
    featArch = 'all';
    spellKey = 'all';
    equipKey = 'all';
    equipSub = 'all';
    equipKind = 'all';
    equipGsub = 'all';
    bgKey = 'all';
    [creatureTypes, creatureTraits, featTraits, spellRanks,
     spellTraits, equipTraits, featRarities, spellRarities,
     equipRarities, spellDeities, weaponCats, weaponTypes,
     weaponHands, weaponGroups, armorCats, weaponDmgs].forEach(
      function(arr) { arr.length = 0; });
    Object.keys(sourceFilters).forEach(function(sec) {
      sourceFilters[sec].length = 0;
    });
    featLvMin = featLvMax = null;
    equipLvMin = equipLvMax = null;
    equipPriceMin = equipPriceMax = null;
    equipPriceUnit = 'gp';
    creatureLvMin = creatureLvMax = null;
    creatureLvNone = false;
    if (featRange) {
      featRange.set(null, null);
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

  function finishInitialLoad() {
    document.documentElement.classList.remove('subj-pending');
    delete document.documentElement.dataset.pendingCat;
  }

  window._p2rdjSubjBooted = true;
  Object.keys(sortState).forEach(function(sec) {
    markSortHeads(sec);
  });
  restoreHash();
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
    var curEn = !!(enCheckbox && enCheckbox.checked);
    if (curQuery !== appliedQuery || curEn !== appliedEn) {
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
