(function() {
  var TOC_DATA_SRC = 'assets/toc-data.js';

  function onReady(callback) {
    if (document.readyState !== 'loading') {
      callback();
    } else {
      document.addEventListener('DOMContentLoaded', callback);
    }
  }

  function getSequence(node) {
    if (node.o) {
      return node.o;
    }
    var dirs = (node.d || []).map(function(_, index) {
      return ['d', index];
    });
    var pages = (node.p || []).map(function(_, index) {
      return ['p', index];
    });
    return dirs.concat(pages);
  }

  function initToc(host, tree) {
    var base = window.P2RDJ_BASE || '';
    var currentPath = decodeURIComponent(location.pathname);

    function isCurrent(relPath) {
      return currentPath.endsWith('/' + relPath);
    }

    // Book order is a pure function of state (mage 2026-12-21):
    // the open book — the one being browsed — sits at the head, and
    // every other book always keeps its load-time (release) order,
    // so closing a book returns it to its own slot instead of
    // leaving the order permuted by browsing history.  The reorder
    // changes node order only: it never touches a class, attribute
    // or style, and no toc rule is order-dependent, so gaps and the
    // colour bars cannot drift as the order changes.
    function restoreOrder() {
      var list = host.querySelector(':scope > ul');
      if (!list) {
        return;
      }
      var items = Array.prototype.slice.call(list.children);
      items.sort(function(a, b) {
        var aOrder = a.classList.contains('toc-open') ? 0 : 1;
        var bOrder = b.classList.contains('toc-open') ? 0 : 1;
        if (aOrder !== bOrder) {
          return aOrder - bOrder;
        }
        return (a._ord || 0) - (b._ord || 0);
      });
      items.forEach(function(item) {
        list.appendChild(item);
      });
    }

    function ensureKids(item) {
      if (item._kidsBuilt || !item._kidsData) {
        return;
      }
      item._kidsBuilt = true;
      item.appendChild(buildList(item._kidsData, item._kidsLevel));
    }

    function setOpen(item, isOpen) {
      if (isOpen) {
        ensureKids(item);
      }
      item.classList.toggle('toc-open', isOpen);
      var chip = item.querySelector(':scope > .toc-row .toc-chip');
      if (chip) {
        chip.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        chip.textContent = isOpen ? '：' : '…';
      }

      // Book level is an exclusive accordion (the PRD edition's table
      // of contents behaves this way): opening one book closes the
      // others, so the sidebar never grows into several open books.
      // The opened book sits at the head of the tree and the sidebar
      // scrolls back to the top (the PRD edition's accordion does the
      // same), so the book being browsed is always the first one;
      // restoreOrder() puts every other book back in release order,
      // and closing the open book restores the full release order.
      if (isOpen && item.classList.contains('toc-top')) {
        host.querySelectorAll('.toc-top.toc-open').forEach(function(other) {
          if (other !== item) {
            setOpen(other, false);
          }
        });
        var sidebar = host.closest ? host.closest('.sidebar') : null;
        if (sidebar) {
          sidebar.scrollTop = 0;
        }
      }
      if (item.classList.contains('toc-top')) {
        restoreOrder();
      }

      // Section-level exclusivity (design review 2026-12-20, P1):
      // within one book, opening a section closes the other open
      // sections, so a long book (Monster Core above all) never turns
      // into one endless list.
      if (isOpen && item.classList.contains('lvl1')) {
        var siblings = item.parentNode ? item.parentNode.children : [];
        for (var i = 0; i < siblings.length; i++) {
          var sibling = siblings[i];
          if (sibling !== item && sibling.classList &&
              sibling.classList.contains('toc-branch')) {
            setOpen(sibling, false);
          }
        }
      }
    }

    function buildList(node, level) {
      var list = document.createElement('ul');
      if (level > 0) {
        list.className = 'toc-kids';
      }

      getSequence(node).forEach(function(entry) {
        if (entry[0] === 'd') {
          var dir = node.d[entry[1]];
          var branchData = dir[1];
          var item = document.createElement('li');
          item.className = 'toc-branch lvl' + level + (level === 0 ? ' toc-top' : '');
          item._node = branchData;
          if (branchData.c) {
            item.style.setProperty('--book-color', branchData.c);
          }

          var row = document.createElement('div');
          row.className = 'toc-row';

          var nameEl;
          if (branchData.u) {
            nameEl = document.createElement('a');
            nameEl.className = 'toc-name';
            nameEl.href = base + branchData.u;
            if (isCurrent(branchData.u)) {
              nameEl.classList.add('current');
              nameEl.setAttribute('aria-current', 'page');
              item.classList.add('toc-current');
            }
          } else {
            nameEl = document.createElement('span');
            nameEl.className = 'toc-name';
          }
          nameEl.textContent = dir[0];
          nameEl.title = dir[0];
          row.appendChild(nameEl);

          // Every branch carries the … chip and starts closed, at every
          // level and whatever its child count (design review 2026-12-21,
          // 課題3-R3): the initial state is one rule — only the path to
          // the current page opens (see findPath below).  The earlier
          // exception (lists of three or fewer children shown in full
          // with no toggle, "toc-fixed") read as a bug — sections the
          // reader never opened standing open — and was the root of the
          // Treasure Vault stuck-open failures, so it is gone entirely.
          // Lazy rendering (design review 2026-12-20, P1): a closed
          // branch's children are not built at all until the branch is
          // first opened; the tree's job is to show where the reader
          // is, and movement belongs to heading search and the indexes.
          item._kidsData = branchData;
          item._kidsLevel = level + 1;
          item._kidsBuilt = false;

          var chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'toc-chip';
          chip.textContent = '…';
          chip.setAttribute('aria-expanded', 'false');
          chip.setAttribute('aria-label', dir[0] + 'の子項目を開閉');
          row.appendChild(chip);

          item.appendChild(row);
          list.appendChild(item);
        } else {
          var page = node.p[entry[1]];
          var leaf = document.createElement('li');
          leaf.className = 'toc-leaf lvl' + level;
          var link = document.createElement('a');
          link.href = base + page[1];
          link.textContent = page[0];
          link.title = page[0];
          if (isCurrent(page[1])) {
            link.className = 'current';
            link.setAttribute('aria-current', 'page');
            leaf.classList.add('toc-current');
          }
          leaf.appendChild(link);
          list.appendChild(leaf);
        }
      });

      return list;
    }

    function findPath(node, trail) {
      var sequence = getSequence(node);
      for (var i = 0; i < sequence.length; i++) {
        var entry = sequence[i];
        if (entry[0] === 'p') {
          if (isCurrent(node.p[entry[1]][1])) {
            return trail;
          }
        } else {
          var dir = node.d[entry[1]];
          var branchData = dir[1];
          if (branchData.u && isCurrent(branchData.u)) {
            return trail.concat([branchData]);
          }
          var found = findPath(branchData, trail.concat([branchData]));
          if (found) {
            return found;
          }
        }
      }
      return null;
    }

    host.appendChild(buildList(tree, 0));

    // Record the load-time (release) order of the books;
    // restoreOrder() keeps every non-open book in this order.
    Array.prototype.forEach.call(
      host.querySelector(':scope > ul').children,
      function(item, index) {
        item._ord = index;
      }
    );

    // Book-level guarantee, independent of how the tree data is shaped:
    // every book row carries a working chip.  buildList() already arranges
    // this, but the invariant is what the accordion and the click
    // handler rely on, so it is enforced here over the finished tree
    // rather than trusted to one branch condition while the tree is
    // being built.
    host.querySelectorAll('.toc-top').forEach(function(item) {
      var row = item.querySelector(':scope > .toc-row');
      if (row && !row.querySelector('.toc-chip')) {
        var chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'toc-chip';
        chip.textContent = '…';
        chip.setAttribute(
          'aria-expanded',
          item.classList.contains('toc-open') ? 'true' : 'false'
        );
        var nameEl = row.querySelector('.toc-name');
        chip.setAttribute(
          'aria-label',
          (nameEl ? nameEl.textContent : '') + 'の子項目を開閉'
        );
        row.appendChild(chip);
      }
    });

    host.addEventListener('click', function(event) {
      var target = event.target;
      if (target.tagName === 'A') {
        return;
      }
      if (!target.classList ||
          !(target.classList.contains('toc-chip') || target.classList.contains('toc-name'))) {
        return;
      }
      var branch = target.closest('.toc-branch');
      if (branch) {
        setOpen(branch, !branch.classList.contains('toc-open'));
      }
    });

    // Open only the path to the current page.  Under lazy rendering
    // the current leaf may not exist in the DOM yet, so the path is
    // found in the tree data first and each branch on it is opened
    // (which builds its children) in turn.
    var path = findPath(tree, []);
    if (!path) {
      return;
    }

    var currentList = host.querySelector('ul');
    path.forEach(function(nodeData) {
      if (!currentList) {
        return;
      }
      var targetItem = null;
      for (var i = 0; i < currentList.children.length; i++) {
        var child = currentList.children[i];
        if (child._node === nodeData) {
          targetItem = child;
          break;
        }
      }
      if (!targetItem) {
        currentList = null;
        return;
      }
      setOpen(targetItem, true);
      currentList = targetItem.querySelector(':scope > ul.toc-kids');
    });

    var currentLink = host.querySelector('a.current');
    if (currentLink && currentLink.scrollIntoView) {
      currentLink.scrollIntoView({ block: 'nearest' });
    }
  }

  onReady(function() {
    var host = document.getElementById('toc-tree');
    if (!host) {
      return;
    }
    if (window.P2RDJ_TOC_TREE) {
      initToc(host, window.P2RDJ_TOC_TREE);
      return;
    }
    var script = document.createElement('script');
    script.src = (window.P2RDJ_BASE || '') + TOC_DATA_SRC;
    script.onload = function() {
      if (window.P2RDJ_TOC_TREE) {
        initToc(host, window.P2RDJ_TOC_TREE);
      }
    };
    script.onerror = function() {};
    document.head.appendChild(script);
  });
})();
