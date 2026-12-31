(function() {
  var STYLE_ID = 'p2rdj-test-env-style';
  var STYLE_TEXT =
    '.utility-bar .util-actions{position:relative}' +
    '.env-test-badge{position:absolute;right:calc(100% + 8px);top:50%;' +
    'transform:translateY(-50%);padding:1px 6px;font-size:.72rem;' +
    'font-weight:700;line-height:1.45;letter-spacing:.04em;color:#fff;' +
    'background:#c45500;border-radius:2px;pointer-events:none;' +
    'user-select:none;white-space:nowrap}' +
    '@media(max-width:860px){.env-test-badge{right:auto;left:calc(100% + 8px)}}';

  function mountTestEnvBadge() {
    if (document.title && document.title.indexOf('[TEST] ') !== 0) {
      document.title = '[TEST] ' + document.title;
    }
    if (!document.getElementById(STYLE_ID)) {
      var style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent = STYLE_TEXT;
      document.head.appendChild(style);
    }
    var actions = document.querySelector('.utility-bar .util-actions');
    if (actions && !actions.querySelector('.env-test-badge')) {
      var badge = document.createElement('span');
      badge.className = 'env-test-badge';
      badge.textContent = 'TEST';
      badge.setAttribute('aria-label', 'テスト環境');
      actions.appendChild(badge);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountTestEnvBadge);
  } else {
    mountTestEnvBadge();
  }
})();
