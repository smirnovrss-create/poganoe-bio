(function () {
  var titleEl = document.getElementById('ep-title');
  var numEl = document.getElementById('ep-num');
  var descEl = document.getElementById('ep-desc');
  var coverEl = document.getElementById('ep-cover');

  function bindPrepositions(str) {
    return str.replace(
      /(^|[\s\u00A0])([авкносуяАВКНОСУЯ]|во|до|за|из|ко|на|не|но|об|от|по|со|при|без|для|над|под|про)\s+/g,
      '$1$2\u00A0'
    );
  }

  function cleanSummary(raw, maxLen) {
    var s = String(raw || '').replace(/\s+/g, ' ').trim();
    if (!s) return '';
    var wasTrimmed = /\.\.\.$/.test(s);
    if (wasTrimmed) s = s.replace(/\.\.\.$/, '').trim();
    if (s.length > maxLen) {
      s = s.slice(0, maxLen);
      wasTrimmed = true;
    }
    if (wasTrimmed) {
      var comma = s.lastIndexOf(', ');
      if (comma >= Math.floor(maxLen * 0.45)) {
        s = s.slice(0, comma);
      } else {
        var cut = s.lastIndexOf(' ');
        if (cut > 32) s = s.slice(0, cut);
      }
      s = s.replace(/\s+(а|и|в|во|к|на|о|об|от|по|с|у|из|за|до|для|без)$/i, '');
      s = s.replace(/[.,:;\u2014\u2013-]+$/, '').trim() + '...';
    }
    return bindPrepositions(s);
  }

  var stageEl = document.getElementById('studio-stage');
  var storyImg = document.getElementById('story-anim');
  if (stageEl && storyImg) {
    function toggleStageMotion() {
      var paused = stageEl.classList.toggle('is-paused');
      storyImg.src = paused ? storyImg.dataset.static : storyImg.dataset.anim;
    }
    stageEl.addEventListener('click', toggleStageMotion);
    stageEl.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        toggleStageMotion();
      }
    });
  }

  var epLink = document.getElementById('ep-link');
  var spotifyLink = document.querySelector('a[href*="open.spotify.com/show/"]');
  var ua = navigator.userAgent || '';
  var isAndroid = /Android/i.test(ua);
  var isIOS = /iPhone|iPad|iPod/i.test(ua);
  var isInApp = /Instagram|FBAN|FBAV|Telegram|Barcelona/i.test(ua);

  function bindNativeHandoff(el, androidIntentUrl, iosSchemeUrl) {
    if (!el) return;
    var webUrl = el.href;
    if (isAndroid || isIOS) {
      el.removeAttribute('target');
    }
    if (isAndroid) {
      el.addEventListener('click', function (ev) {
        ev.preventDefault();
        var fallback = encodeURIComponent(webUrl);
        window.location.href = androidIntentUrl + ';S.browser_fallback_url=' + fallback + ';end';
      });
    } else if (isIOS && isInApp) {
      el.addEventListener('click', function (ev) {
        ev.preventDefault();
        var leftPage = false;
        var onHide = function () {
          if (document.hidden) leftPage = true;
        };
        document.addEventListener('visibilitychange', onHide, { once: true });
        window.location.href = iosSchemeUrl;
        setTimeout(function () {
          document.removeEventListener('visibilitychange', onHide);
          if (!leftPage && !document.hidden) {
            window.location.href = webUrl;
          }
        }, 1400);
      });
    }
  }

  bindNativeHandoff(
    epLink,
    'intent://music.yandex.ru/album/40491527#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;package=ru.yandex.music',
    'yandexmusic://album/40491527'
  );
  bindNativeHandoff(
    spotifyLink,
    'intent://open.spotify.com/show/1anuuaDix6LPfMKXji1vwN#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;package=com.spotify.music',
    'spotify:show:1anuuaDix6LPfMKXji1vwN'
  );

  fetch('https://social.qv9node.win/api/latest-episode', { cache: 'no-store' })
    .then(function (resp) {
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      return resp.json();
    })
    .then(function (ep) {
      if (!ep || !ep.title) return;
      var fullTitle = String(ep.title);
      var numMatch = fullTitle.match(/#\d+/);
      if (numEl && numMatch) numEl.textContent = numMatch[0];
      var titleBody = fullTitle.replace(/^#\d+\s+/, '');
      var maxTitleLen = window.innerWidth < 400 ? 60 : 68;
      if (titleEl) {
        var displayTitle = titleBody.length > maxTitleLen ? cleanSummary(titleBody, maxTitleLen) : bindPrepositions(titleBody);
        titleEl.textContent = displayTitle;
      }
      if (descEl && ep.summary) descEl.textContent = cleanSummary(ep.summary, 76);
      if (coverEl && ep.cover) coverEl.src = ep.cover;
    })
    .catch(function () {
      // Fallback markup stays intact cleanly if RSS endpoint is temporarily unreachable.
    });
})();
