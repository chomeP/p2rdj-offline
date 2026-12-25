(function() {
  var COLS_STORAGE_KEY = 'p2rdj-idx-cols';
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
    // A stale hash can name a tab that no longer exists (the skills
    // tab was folded into the skill-actions tab in 2026-12-20-c, C):
    // fall back to the first tab instead of showing nothing.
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
    apply();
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

  // Archetype facet (design review 2026-12-21-c, 課題3): the
  // second-tier archetype tabs are the .combo component's
  // single-select variant — one button reading the current
  // choice, a panel listing every archetype with its count, and
  // a filter input narrowing the panel by name.  The state is
  // the same farch value the tabs carried (the hash parameter
  // is unchanged), and markFarch keeps its old contract: setFeat
  // and restoreHash call it, and it also shows or hides the row,
  // which appears only under the アーキタイプ type tab.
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
      apply();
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
      apply();
      saveHash();
    });
  });

  // Equipment tabs
  var equipButtons = document.querySelectorAll('.equip-tabs button');
  // The sub-tab buttons keep their own variable (batch #10): this
  // used to share the name esbtns with the sort-toggle buttons
  // further down, so markEquip — run on every equipment tab click
  // — toggled the 'on' class on BOTH sort buttons (neither carries
  // data-esub, so both matched the default 'all') and every tab
  // click lit the whole sort row.  The sort toggles are gone now
  // (header sorting), and the names stay distinct.
  var equipSubButtons = document.querySelectorAll('.equip-subtabs button');
  var equipSubRow = document.querySelector('.equip-subtabs');
  var equipKindButtons = document.querySelectorAll('.equip-kindtabs button');
  var equipKindRow = document.querySelector('.equip-kindtabs');
  var equipGsubButtons = document.querySelectorAll('.equip-gsubtabs button');
  var equipGsubRow = document.querySelector('.equip-gsubtabs');

  function markKind() {
    equipKindButtons.forEach(function(button) {
      button.classList.toggle('on', (button.dataset.ekind || 'all') === equipKind);
    });
    if (!equipKindRow) {
      return;
    }
    equipKindRow.style.display = (equipKey === 'weapon' || equipKey === 'armor') ? '' : 'none';

    // The kind row serves both the weapon and the armor tab, so its
    // counts are counted off the rows of the active top tab.  Every
    // weapon/armor row carries one of normal / magic / other
    // (undecided rows are その他 since batch #10), so the three
    // counts sum to the tab's total.
    var counts = { all: 0, normal: 0, magic: 0, other: 0 };
    document.querySelectorAll('.subj-sec[data-sec="equipment"] tbody tr').forEach(function(tr) {
      if (tr.dataset.etabs !== equipKey) {
        return;
      }
      counts.all++;
      if (tr.dataset.ekind === 'normal') {
        counts.normal++;
      } else if (tr.dataset.ekind === 'magic') {
        counts.magic++;
      } else if (tr.dataset.ekind === 'other') {
        counts.other++;
      }
    });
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

    // Batch #10: the row belongs to the alchemy tab only.  Under
    // 冒険用装備 every row is non-alchemical by construction (the
    // non-plain rows are promoted to the alchemy tab), so the row
    // offered nothing there but a lone 錬金以外 button — and that
    // button is gone entirely.  Counts come off the alchemy rows
    // (the markKind pattern).
    equipGsubRow.style.display = equipKey === 'alchemy' ? '' : 'none';
    var counts = { all: 0 };
    document.querySelectorAll('.subj-sec[data-sec="equipment"] tbody tr').forEach(function(tr) {
      if (tr.dataset.etabs !== 'alchemy') {
        return;
      }
      counts.all++;
      var g = tr.dataset.gsub || 'plain';
      counts[g] = (counts[g] || 0) + 1;
    });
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
      apply();
      saveHash();
    });
  });

  equipSubButtons.forEach(function(button) {
    button.addEventListener('click', function() {
      equipSub = button.dataset.esub || 'all';
      markEquip();
      apply();
      saveHash();
    });
  });

  equipKindButtons.forEach(function(button) {
    button.addEventListener('click', function() {
      equipKind = button.dataset.ekind || 'all';
      markKind();
      apply();
      saveHash();
    });
  });

  equipGsubButtons.forEach(function(button) {
    button.addEventListener('click', function() {
      equipGsub = button.dataset.gsub || 'all';
      markGsub();
      apply();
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
      apply();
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
      apply();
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
      apply();
      saveHash();
    });
  });

  document.querySelectorAll('[data-cclear]').forEach(function(button) {
    button.addEventListener('click', function() {
      creatureTypes = [];
      markCfilters();
      apply();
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
  var chipMarks = {};

  function wireChips(attr) {
    var buttons = document.querySelectorAll('[data-' + attr + ']');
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
        apply();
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
      apply();
      saveHash();
    });
  });

  document.querySelectorAll('[data-clearfor]').forEach(function(button) {
    button.addEventListener('click', function() {
      var key = button.dataset.clearfor;
      chipArrs[key].length = 0;
      chipMarks[key]();
      apply();
      saveHash();
    });
  });

  // Checkbox comboboxes (design review 2026-12-20-b, B): the
  // facets that used single-value selects — 出典 per section,
  // the weapon-group filter, the feat / spell trait filters and
  // the spell deity filter — share one component: a compact
  // button opening a checkbox panel.  State is an array of
  // values per facet (any-of matching), and the button label
  // reads the selection back ("value" alone, "first ほかN件"
  // for several).  Hash values stay comma-joined under the same
  // parameter names the selects used, so a hash saved by the
  // select version (one value) still parses.
  var comboState = {
    ftrait: featTraits,
    strait: spellTraits,
    sdeity: spellDeities,
    wgrp: weaponGroups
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
        apply();
        saveHash();
      });
    });

    panel.querySelectorAll('[data-combo-clear]').forEach(function(clearBtn) {
      clearBtn.addEventListener('click', function() {
        arr.length = 0;
        sync();
        apply();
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
        apply();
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

  // Column menu (design review 2026-12-21-b, 課題1): the 列
  // combobox in a section's filter bar adds the section's
  // non-permanent filter facets as table columns.  The column
  // definitions (order, widths, which are flexible / optional)
  // are generated by the converter from its one INDEX_COLUMNS
  // table and arrive as window.IDXCOLS; the choice itself is a
  // reader preference, so it persists in localStorage — the
  // theme key's established pattern — and deliberately stays
  // out of location.hash, which carries filter state only.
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

  function applyCols(sec) {
    var defs = (window.IDXCOLS || {})[sec];
    if (!defs) {
      return;
    }
    var secEl = document.querySelector('.subj-sec[data-sec="' + sec + '"]');
    if (!secEl) {
      return;
    }
    var enabled = colState[sec] || [];

    function isVisible(colDef) {
      return !colDef[3] || enabled.indexOf(colDef[0]) >= 0;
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
      var vis = defs.some(function(colDef) { return colDef[0] === key && isVisible(colDef); });
      col.classList.toggle('col-off', !vis);
      col.style.width = vis ? widths[key] + '%' : '';
    });
    secEl.querySelectorAll('th[data-col],td[data-col]').forEach(function(cell) {
      var key = cell.getAttribute('data-col');
      var vis = defs.some(function(colDef) { return colDef[0] === key && isVisible(colDef); });
      cell.classList.toggle('col-off', !vis);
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

  // Range combos (design review 2026-12-20, P1): min/max number
  // inputs with validation — non-numeric input is dropped, values
  // clamp to the inputs' own min/max attributes, a reversed pair
  // is swapped, and an empty side means unbounded.  Input is
  // debounced so typing does not refilter per keystroke.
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

  function wireRange(minId, maxId, applyFn) {
    var minInput = document.getElementById(minId);
    var maxInput = document.getElementById(maxId);
    if (!minInput || !maxInput) {
      return null;
    }
    var commit = debounce(function() {
      var range = readRange(minInput, maxInput);
      setRangeInputs(minInput, maxInput, range[0], range[1]);
      applyFn(range[0], range[1]);
      apply();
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

  var featRange = wireRange('feat-lv-min', 'feat-lv-max', function(minVal, maxVal) {
    featLvMin = minVal;
    featLvMax = maxVal;
  });
  var equipRange = wireRange('equip-lv-min', 'equip-lv-max', function(minVal, maxVal) {
    equipLvMin = minVal;
    equipLvMax = maxVal;
  });
  var creatureRange = wireRange('creature-lv-min', 'creature-lv-max', function(minVal, maxVal) {
    creatureLvMin = minVal;
    creatureLvMax = maxVal;
  });

  function wirePresets(attr, range) {
    document.querySelectorAll('[data-' + attr + ']').forEach(function(button) {
      button.addEventListener('click', function() {
        var parts = button.getAttribute('data-' + attr).split(',');
        var minVal = parts[0] === '' ? null : parseFloat(parts[0]);
        var maxVal = parts[1] === '' ? null : parseFloat(parts[1]);
        if (range) {
          range.set(minVal, maxVal);
        }
        apply();
        saveHash();
      });
    });
  }

  wirePresets('fpreset', featRange);
  wirePresets('epreset-lv', equipRange);
  wirePresets('cpreset', creatureRange);

  var creatureLvNoneEl = document.getElementById('creature-lv-none');
  if (creatureLvNoneEl) {
    creatureLvNoneEl.addEventListener('change', function() {
      creatureLvNone = creatureLvNoneEl.checked;
      apply();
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
    apply();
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
      apply();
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

  // Collapsible filter panels + the always-visible active-filter
  // bar (design review 2026-12-20, P1): the bar shows the result
  // count and one removable chip per applied panel filter, so the
  // current narrowing is visible without opening the panel.  The
  // sections' tabs and sort toggles live outside the panel and are
  // not listed here.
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

  function activeFor(sec) {
    var list = [];
    function push(label, clear) {
      list.push({ label: label, clear: clear });
    }

    if (sourceFilters[sec] && sourceFilters[sec].length) {
      sourceFilters[sec].slice().forEach(function(val) {
        push('出典: ' + srcLabel(sec, val), function() {
          toggleVal(sourceFilters[sec], val);
          if (comboSync['src:' + sec]) {
            comboSync['src:' + sec]();
          }
        });
      });
    }

    if (sec === 'feat') {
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

    if (sec === 'spell') {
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

    if (sec === 'equipment') {
      equipRarities.forEach(function(val) {
        push('レアリティ: ' + (RARITY_LABELS[val] || val), function() {
          toggleVal(equipRarities, val);
          chipMarks['erarf']();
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

    if (sec === 'creature') {
      creatureTypes.forEach(function(val) {
        push('種別: ' + val, function() {
          toggleVal(creatureTypes, val);
          markCfilters();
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

    return list;
  }

  function refreshBars() {
    document.querySelectorAll('.filters-box').forEach(function(box) {
      var secEl = box.closest ? box.closest('.subj-sec') : null;
      if (!secEl) {
        return;
      }
      var sec = secEl.dataset.sec;
      var countEl = box.querySelector('.filters-count');
      var visibleCount = 0;
      secEl.querySelectorAll('tbody tr').forEach(function(tr) {
        if (!tr.classList.contains('grp') && tr.style.display !== 'none') {
          visibleCount++;
        }
      });
      if (countEl) {
        countEl.textContent = '結果 ' + visibleCount + '件';
      }

      var list = activeFor(sec);
      var wrap = box.querySelector('.active-filters');
      if (wrap) {
        wrap.innerHTML = '';
        list.forEach(function(item) {
          var chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'active-chip';
          chip.textContent = item.label + ' ×';
          chip.setAttribute('aria-label', item.label + ' を解除');
          chip.addEventListener('click', function() {
            item.clear();
            apply();
            saveHash();
          });
          wrap.appendChild(chip);
        });
      }

      var clearBtn = box.querySelector('.filters-clear');
      if (clearBtn) {
        clearBtn.hidden = list.length === 0;
        clearBtn.onclick = function() {
          list.forEach(function(item) {
            item.clear();
          });
          apply();
          saveHash();
        };
      }
    });
  }

  // Header-click sorting (mage 2026-12-23, batch #10): the sort
  // toggles are gone — every sortable column header (data-sort)
  // sorts its section on click, clicking the same header again
  // reverses the direction, and the active header carries an
  // ▲/▼ indicator (a span this code appends, so the header text
  // itself stays the plain column label) plus aria-sort.  The
  // served order is each section's default state, so nothing
  // moves until the reader asks.  Ties fall back to name (kana)
  // ascending, then the section's numeric key ascending; rows
  // without a numeric value stay last in BOTH directions — a
  // missing level is not a level of 0 or of infinity either way.
  // Batch #11 (same day): the indicator span is absolutely
  // positioned over the header's right edge, out of the text
  // flow, so an active sort no longer widens the header text
  // (the in-flow span wrapped narrow labels to two lines), and
  // the 原語 column sorts too — by the row's English name,
  // precomputed into data-engkey at wiring time, with nameless
  // rows last in both directions like missing numbers.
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
    var tbody = document.querySelector('.subj-sec[data-sec="' + sec + '"] tbody');
    if (!tbody) {
      return;
    }
    var rows = Array.prototype.slice.call(tbody.querySelectorAll('tr'));
    rows.sort(cmpFor(sec));
    rows.forEach(function(tr) {
      tbody.appendChild(tr);
    });
    markSortHeads(sec);
    stripeAll();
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

  // 原語 sort keys (batch #11): the English name lives in the
  // row's .c-eng cell (a link's text when the row links to AoN —
  // textContent is the name either way); copy it, lowercased,
  // into data-engkey once, so comparisons never re-read the DOM.
  document.querySelectorAll('.subj-sec').forEach(function(secEl) {
    if (!secEl.querySelector('th[data-sort="data-engkey"]')) {
      return;
    }
    secEl.querySelectorAll('tbody tr').forEach(function(tr) {
      var cell = tr.querySelector('.c-eng');
      tr.dataset.engkey = cell ? cell.textContent.trim().toLowerCase() : '';
    });
  });

  function legacySort(sec, attr) {
    // Hash values from the toggle era: the non-default choices
    // (kana for feat / spell / equipment, level for creature) map
    // onto the same header sorts; the defaults need no action.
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
  // same-background rows in a row.  Called at the end of apply(), so
  // every tab / filter / sort change re-stripes what is on screen.
  function stripeAll() {
    document.querySelectorAll('.subj-sec tbody').forEach(function(tbody) {
      var count = 0;
      tbody.querySelectorAll('tr').forEach(function(tr) {
        if (tr.classList.contains('grp')) {
          return;
        }
        if (tr.style.display === 'none') {
          tr.classList.remove('zebra');
          return;
        }
        count++;
        tr.classList.toggle('zebra', count % 2 === 0);
      });
    });
  }

  // Apply all active filters to rows
  function apply() {
    var textQuery = searchInput ? searchInput.value.trim().toLowerCase() : '';
    var onlyEn = !!(enCheckbox && enCheckbox.checked);

    document.querySelectorAll('.subj-sec tbody tr').forEach(function(tr) {
      if (tr.classList.contains('grp')) {
        return;
      }

      var okText = !textQuery || tr.textContent.toLowerCase().indexOf(textQuery) >= 0;
      var okEn = !onlyEn || tr.dataset.en === '1';

      var okFeat = true;
      if (tr.dataset.ftabs !== undefined) {
        if (featClass) {
          okFeat = (tr.dataset.fcls || '').split(' ').indexOf(featClass) >= 0;
        } else if (featKey !== 'all') {
          okFeat = (tr.dataset.ftabs || '').split(' ').indexOf(featKey) >= 0;
          if (okFeat && featKey === 'archetype' && featArch !== 'all') {
            var archList = (tr.dataset.farchs || '').split(' ').filter(function(s) {
              return !!s;
            });
            okFeat = featArch === '__other'
              ? archList.length === 0
              : archList.indexOf(featArch) >= 0;
          }
        }
        if (okFeat && (featLvMin !== null || featLvMax !== null)) {
          var fv = parseInt(tr.dataset.flv, 10);
          okFeat = inRange(isNaN(fv) ? null : fv, featLvMin, featLvMax);
        }
        if (okFeat && featTraits.length) {
          var rowFeatTraits = (tr.dataset.ftraits || '').split('｜');
          okFeat = featTraits.some(function(val) {
            return rowFeatTraits.indexOf(val) >= 0;
          });
        }
        if (okFeat && featRarities.length) {
          okFeat = featRarities.indexOf(tr.dataset.frar) >= 0;
        }
      }

      var okSpell = true;
      if (tr.dataset.stabs !== undefined) {
        okSpell = spellKey === 'all' ||
          (tr.dataset.stabs || '').split(' ').indexOf(spellKey) >= 0;
      }
      if (okSpell && tr.dataset.srank !== undefined) {
        if (spellRanks.length) {
          okSpell = spellRanks.indexOf(tr.dataset.srank) >= 0;
        }
        if (okSpell && spellTraits.length) {
          var rowSpellTraits = (tr.dataset.straits || '').split('｜');
          okSpell = spellTraits.some(function(val) {
            return rowSpellTraits.indexOf(val) >= 0;
          });
        }
        if (okSpell && spellRarities.length) {
          okSpell = spellRarities.indexOf(tr.dataset.srar) >= 0;
        }
        if (okSpell && spellDeities.length) {
          var rowDeities = (tr.dataset.sdeities || '').split('｜');
          okSpell = spellDeities.some(function(val) {
            return rowDeities.indexOf(val) >= 0;
          });
        }
      }

      var okEquip = true;
      if (tr.dataset.etabs !== undefined) {
        if (equipKey === 'all') {
          okEquip = true;
        } else if (equipKey === 'magic') {
          okEquip = tr.dataset.etabs === 'magic' &&
            (equipSub === 'all' || (tr.dataset.esub || '') === equipSub);
        } else {
          okEquip = tr.dataset.etabs === equipKey;
        }
        if (okEquip && (equipKey === 'weapon' || equipKey === 'armor') && equipKind !== 'all') {
          okEquip = (tr.dataset.ekind || '') === equipKind;
        }
        if (okEquip && equipKey === 'alchemy' && equipGsub !== 'all') {
          okEquip = (tr.dataset.gsub || 'plain') === equipGsub;
        }
        if (okEquip && (equipLvMin !== null || equipLvMax !== null)) {
          var ev = parseInt(tr.dataset.elv, 10);
          okEquip = inRange(isNaN(ev) ? null : ev, equipLvMin, equipLvMax);
        }
        if (okEquip && (equipPriceMin !== null || equipPriceMax !== null)) {
          var epv = parseFloat(tr.dataset.eprice);
          okEquip = inRange(isNaN(epv) ? null : epv, equipPriceMin, equipPriceMax);
        }
        if (okEquip && equipRarities.length) {
          okEquip = equipRarities.indexOf(tr.dataset.erar) >= 0;
        }
        if (okEquip && (weaponCats.length || weaponTypes.length || weaponHands.length || weaponGroups.length)) {
          var hasWeapon = tr.dataset.wcat !== undefined ||
            tr.dataset.wgrp !== undefined ||
            tr.dataset.wtype !== undefined ||
            tr.dataset.whands !== undefined;
          if (!hasWeapon) {
            okEquip = false;
          }
          if (okEquip && weaponCats.length) {
            okEquip = tr.dataset.wcat !== undefined && weaponCats.indexOf(tr.dataset.wcat) >= 0;
          }
          if (okEquip && weaponGroups.length) {
            var rowGroups = (tr.dataset.wgrp || '').split(' ');
            okEquip = weaponGroups.some(function(val) {
              return rowGroups.indexOf(val) >= 0;
            });
          }
          if (okEquip && weaponTypes.length) {
            var rowTypes = (tr.dataset.wtype || '').split(' ');
            okEquip = rowTypes.some(function(val) {
              return weaponTypes.indexOf(val) >= 0;
            });
          }
          if (okEquip && weaponHands.length) {
            okEquip = tr.dataset.whands !== undefined && weaponHands.indexOf(tr.dataset.whands) >= 0;
          }
        }
        if (okEquip && weaponDmgs.length) {
          var rowDmgs = (tr.dataset.wdmg || '').split(' ').filter(function(s) {
            return !!s;
          });
          okEquip = rowDmgs.some(function(val) {
            return weaponDmgs.indexOf(val) >= 0;
          });
        }
        if (okEquip && armorCats.length) {
          okEquip = tr.dataset.acat !== undefined && armorCats.indexOf(tr.dataset.acat) >= 0;
        }
      }

      var okBg = true;
      if (tr.dataset.babs !== undefined) {
        okBg = bgKey === 'all' || (tr.dataset.babs || '').split(' ').indexOf(bgKey) >= 0;
      }

      var okCreature = true;
      if (tr.dataset.ctypes !== undefined) {
        if (creatureTypes.length) {
          var rowCreatureTypes = (tr.dataset.ctypes || '').split(' ').filter(function(s) {
            return !!s;
          });
          okCreature = rowCreatureTypes.some(function(type) {
            return creatureTypes.indexOf(type) >= 0;
          });
        }
        if (okCreature && (creatureLvMin !== null || creatureLvMax !== null)) {
          var cv = (tr.dataset.clv === undefined || tr.dataset.clv === '')
            ? null
            : parseInt(tr.dataset.clv, 10);
          if (cv === null || isNaN(cv)) {
            okCreature = creatureLvNone;
          } else {
            okCreature = inRange(cv, creatureLvMin, creatureLvMax);
          }
        }
      }

      var okSrc = true;
      var secEl = tr.closest ? tr.closest('.subj-sec') : null;
      var secKey = secEl ? secEl.dataset.sec : '';
      if (secKey && sourceFilters[secKey] && sourceFilters[secKey].length) {
        okSrc = sourceFilters[secKey].indexOf(tr.dataset.src || '') >= 0;
      }

      tr.style.display = (okText && okEn && okFeat && okSpell && okEquip && okBg && okCreature && okSrc)
        ? ''
        : 'none';
    });

    document.querySelectorAll('.subj-sec tbody').forEach(function(tbody) {
      var groupRow = null;
      var hasVisible = false;
      tbody.querySelectorAll('tr').forEach(function(tr) {
        if (tr.classList.contains('grp')) {
          if (groupRow) {
            groupRow.style.display = hasVisible ? '' : 'none';
          }
          groupRow = tr;
          hasVisible = false;
        } else if (tr.style.display !== 'none') {
          hasVisible = true;
        }
      });
      if (groupRow) {
        groupRow.style.display = hasVisible ? '' : 'none';
      }
    });

    if (enPill) {
      enPill.classList.toggle('off', !onlyEn);
    }
    stripeAll();
    refreshBars();
  }

  // Tab state lives in location.hash so following an entry link and
  // coming back with the browser's Back button restores the
  // selected tabs and filters.  replaceState keeps the history
  // clean; restore runs on load and again on a bfcache pageshow.
  // The range facets use new parameter names (flvr/elvr/epr/clvr)
  // since the 2026-12-20 design pass replaced the level / price
  // chip sets; old chip parameters in a stale hash are ignored.
  function saveHash() {
    var parts = [];
    var activeTab = document.querySelector('.subj-tabs button.on');
    if (activeTab) {
      parts.push('cat=' + encodeURIComponent(activeTab.dataset.cat));
    }
    if (featClass) {
      parts.push('cls=' + encodeURIComponent(featClass));
    } else if (featKey && featKey !== 'all') {
      parts.push('feat=' + encodeURIComponent(featKey));
    }
    if (featKey === 'archetype' && !featClass && featArch && featArch !== 'all') {
      parts.push('farch=' + encodeURIComponent(featArch));
    }
    if (spellKey && spellKey !== 'all') {
      parts.push('spell=' + encodeURIComponent(spellKey));
    }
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
    if (bgKey && bgKey !== 'all') {
      parts.push('bg=' + encodeURIComponent(bgKey));
    }
    if (creatureTypes.length) {
      parts.push('ctype=' + encodeURIComponent(creatureTypes.join(',')));
    }
    if (creatureLvMin !== null || creatureLvMax !== null) {
      parts.push('clvr=' + (creatureLvMin === null ? '' : creatureLvMin) + ',' + (creatureLvMax === null ? '' : creatureLvMax));
    }
    if (creatureLvNone) {
      parts.push('clvnone=1');
    }
    if (featLvMin !== null || featLvMax !== null) {
      parts.push('flvr=' + (featLvMin === null ? '' : featLvMin) + ',' + (featLvMax === null ? '' : featLvMax));
    }
    if (featTraits.length) {
      parts.push('ftrait=' + encodeURIComponent(featTraits.join(',')));
    }
    if (spellRanks.length) {
      parts.push('srank=' + encodeURIComponent(spellRanks.join(',')));
    }
    if (spellTraits.length) {
      parts.push('strait=' + encodeURIComponent(spellTraits.join(',')));
    }
    if (equipLvMin !== null || equipLvMax !== null) {
      parts.push('elvr=' + (equipLvMin === null ? '' : equipLvMin) + ',' + (equipLvMax === null ? '' : equipLvMax));
    }
    if (equipPriceMin !== null || equipPriceMax !== null) {
      parts.push('epr=' + (equipPriceMin === null ? '' : fmtNum(equipPriceMin)) + ',' + (equipPriceMax === null ? '' : fmtNum(equipPriceMax)));
    }
    if (featRarities.length) {
      parts.push('frar=' + encodeURIComponent(featRarities.join(',')));
    }
    if (spellRarities.length) {
      parts.push('srar=' + encodeURIComponent(spellRarities.join(',')));
    }
    if (equipRarities.length) {
      parts.push('erar=' + encodeURIComponent(equipRarities.join(',')));
    }
    if (weaponCats.length) {
      parts.push('wcat=' + encodeURIComponent(weaponCats.join(',')));
    }
    if (weaponGroups.length) {
      parts.push('wgrp=' + encodeURIComponent(weaponGroups.join(',')));
    }
    if (weaponTypes.length) {
      parts.push('wtype=' + encodeURIComponent(weaponTypes.join(',')));
    }
    if (weaponHands.length) {
      parts.push('whands=' + encodeURIComponent(weaponHands.join(',')));
    }
    if (weaponDmgs.length) {
      parts.push('wdmg=' + encodeURIComponent(weaponDmgs.join(',')));
    }
    if (armorCats.length) {
      parts.push('acat=' + encodeURIComponent(armorCats.join(',')));
    }
    if (spellDeities.length) {
      parts.push('sdeity=' + encodeURIComponent(spellDeities.join(',')));
    }

    Object.keys(sourceFilters).forEach(function(key) {
      if (sourceFilters[key] && sourceFilters[key].length) {
        parts.push('src_' + key + '=' + encodeURIComponent(sourceFilters[key].join(',')));
      }
    });

    Object.keys(sortState).forEach(function(sec) {
      var st = sortState[sec];
      var def = SORT_DEFS[sec];
      if (st.attr !== def.attr || st.type !== def.type || st.dir !== 1) {
        var dirLabel = st.dir > 0 ? 'asc' : 'desc';
        parts.push('sort_' + sec + '=' + encodeURIComponent(st.attr.replace(/^data-/, '') + ':' + dirLabel));
      }
    });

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

    if (kv.flvr) {
      var fRange = parseRange(kv.flvr);
      featLvMin = fRange[0];
      featLvMax = fRange[1];
      if (featRange) {
        featRange.set(fRange[0], fRange[1]);
      }
    }
    if (kv.ftrait) {
      setArr(featTraits, kv.ftrait);
      if (comboSync['ftrait']) {
        comboSync['ftrait']();
      }
    }
    if (kv.srank) {
      setArr(spellRanks, kv.srank);
      chipMarks['srvf']();
    }
    if (kv.strait) {
      setArr(spellTraits, kv.strait);
      if (comboSync['strait']) {
        comboSync['strait']();
      }
    }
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
    if (kv.frar) {
      setArr(featRarities, kv.frar);
      chipMarks['frarf']();
    }
    if (kv.srar) {
      setArr(spellRarities, kv.srar);
      chipMarks['srarf']();
    }
    if (kv.erar) {
      setArr(equipRarities, kv.erar);
      chipMarks['erarf']();
    }
    if (kv.wcat) {
      setArr(weaponCats, kv.wcat);
      chipMarks['wcatf']();
    }
    if (kv.wgrp) {
      setArr(weaponGroups, kv.wgrp);
      if (comboSync['wgrp']) {
        comboSync['wgrp']();
      }
    }
    if (kv.wtype) {
      setArr(weaponTypes, kv.wtype);
      chipMarks['wtypef']();
    }
    if (kv.whands) {
      setArr(weaponHands, kv.whands);
      chipMarks['whandsf']();
    }
    if (kv.wdmg) {
      setArr(weaponDmgs, kv.wdmg);
      chipMarks['wdmgf']();
    }
    if (kv.acat) {
      setArr(armorCats, kv.acat);
      chipMarks['acatf']();
    }
    if (kv.sdeity) {
      setArr(spellDeities, kv.sdeity);
      if (comboSync['sdeity']) {
        comboSync['sdeity']();
      }
    }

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

    apply();
  }

  if (searchInput) {
    searchInput.addEventListener('input', apply);
  }
  if (enCheckbox) {
    enCheckbox.addEventListener('change', apply);
  }

  Object.keys(sortState).forEach(function(sec) {
    markSortHeads(sec);
  });
  restoreHash();
  window.addEventListener('pageshow', function(event) {
    if (event.persisted) {
      restoreHash();
    }
  });
  apply();
})();
