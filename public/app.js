(function () {
  var tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
  var current = 'home';
  var SCREENS = ['home', 'join', 'gallery'];

  function syncTg() {
    if (!tg) return;
    try {
      if (current === 'home') { tg.BackButton.hide(); tg.MainButton.hide(); }
      else { tg.BackButton.show(); tg.MainButton.hide(); }
      if (current === 'join') {
        tg.MainButton.setText(document.querySelector('[data-i18n="cta"]').textContent);
        tg.MainButton.show();
      }
    } catch (e) {}
  }

  function go(name, push) {
    current = SCREENS.indexOf(name) >= 0 ? name : 'home';
    document.querySelectorAll('.screen').forEach(function (s) {
      s.classList.toggle('active', s.getAttribute('data-screen') === current);
    });
    document.querySelectorAll('.tab').forEach(function (t) {
      t.classList.toggle('is-active', t.getAttribute('data-go') === current);
    });
    if (push !== false) history.replaceState(null, '', '#' + current);
    window.scrollTo(0, 0);
    if (tg) { try { tg.HapticFeedback.impactOccurred('light'); } catch (e) {} }
    syncTg();
  }

  document.addEventListener('DOMContentLoaded', function () {
    window.BV_I18N.init();

    if (tg) {
      try {
        tg.ready();
        tg.expand();
        tg.setHeaderColor('#060b16');
        tg.setBackgroundColor('#060b16');
        if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
        tg.BackButton.onClick(function () { go('home'); });
        tg.MainButton.onClick(function () { tg.openTelegramLink('https://t.me/BV_army'); });
      } catch (e) {}
    }

    document.querySelectorAll('.tab').forEach(function (t) {
      t.addEventListener('click', function () { go(t.getAttribute('data-go')); });
    });

    var copy = document.getElementById('copy-server');
    if (copy) copy.addEventListener('click', function () {
      var addr = 'arma-russian.ru';
      var done = function () {
        var old = copy.textContent;
        copy.textContent = window.BV_I18N.t('join.copied');
        if (tg) { try { tg.HapticFeedback.notificationOccurred('success'); } catch (e) {} }
        setTimeout(function () { copy.textContent = window.BV_I18N.t('join.copy'); }, 1500);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(addr).then(done, done);
      else done();
    });

    document.querySelectorAll('.lang-btn').forEach(function (b) {
      b.addEventListener('click', function () { setTimeout(syncTg, 0); });
    });

    var h = (location.hash || '').replace('#', '');
    go(h, false);
  });
})();
