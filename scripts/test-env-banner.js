(function() {
  var STYLE_ID = 'p2rdj-test-env-style';
  var STYLE_TEXT =
    '.utility-bar{position:relative}' +
    '.utility-bar .util-actions{position:relative}' +
    '.env-test-badge{position:absolute;right:calc(2rem + 64px);top:50%;' +
    'transform:translateY(-50%);padding:1px 6px;font-size:.72rem;' +
    'font-weight:700;line-height:1.45;letter-spacing:.04em;color:#fff;' +
    'background:#c45500;border-radius:2px;pointer-events:none;' +
    'user-select:none;white-space:nowrap;z-index:5}' +
    '@media(max-width:860px){.env-test-badge{top:100%;right:8px;transform:none;' +
    'margin-top:2px;font-size:.62rem;padding:0 5px}}';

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
    var header = document.querySelector('.utility-bar');
    if (header && !header.querySelector('.env-test-badge')) {
      var badge = document.createElement('span');
      badge.className = 'env-test-badge';
      badge.textContent = 'TEST';
      badge.setAttribute('aria-label', 'テスト環境');
      header.appendChild(badge);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountTestEnvBadge);
  } else {
    mountTestEnvBadge();
  }
})();
