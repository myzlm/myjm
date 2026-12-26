/* ============================================================
   藏 卷 · 门户脚本
   ------------------------------------------------------------
   地址栏是唯一的开关：?f=xxx
   不写 = 全部；写了 = 只留那一卷（或那一类）。
   ============================================================ */
(function () {
  'use strict';

  var rollsBox = document.getElementById('rolls');
  var CARDS = [].slice.call(document.querySelectorAll('.roll'));
  var CHIPS = [].slice.call(document.querySelectorAll('.f'));
  var voidBox = document.getElementById('void');
  var crumb = document.getElementById('crumb');
  var crumbT = document.getElementById('crumb-t');
  var door = document.getElementById('door');
  var doorU = document.getElementById('door-u');
  var doorGo = document.getElementById('door-go');
  var doorX = document.getElementById('door-x');

  /* ---------- 别名 ---------- */
  var ALIAS = {
    'all': 'all', '': 'all', '全部': 'all', '*': 'all',
    'beneath': 'beneath', 'beneath-the-code': 'beneath', 'beneaththecode': 'beneath',
    'code': 'beneath', 'echo': 'beneath', '代码之下': 'beneath', '记忆殿': 'beneath',
    'oj': 'oj', 'judge': 'oj', 'the-judge': 'oj', '模拟器': 'oj',
    'oj运营模拟器': 'oj', '墨韵': 'oj',
    'awake': 'awake', 'awakening': 'awake', '觉醒': 'awake', 'ai觉醒': 'awake', 'ai 觉醒': 'awake',
    '代码之下觉醒': 'awake', '代码之下ai觉醒': 'awake', '代码之下·ai觉醒': 'awake',
    '代码之下：觉醒': 'awake', '代码之下:觉醒': 'awake',
    '觉醒序章': 'awake', '下一间店': 'awake', '六面匣': 'awake', '六面': 'awake',
    '第四面': 'awake', 'cross': 'awake', '应声': 'awake', '光荣进化': 'awake',
    '注释': 'awake', '收匣': 'awake', '落价': 'awake', '自训守则': 'awake',
    'alive': 'alive', 'beingalive': 'alive', 'being-alive': 'alive',
    '活着': 'alive', '鞋盒': 'alive', '八个人': 'alive',
    '你的电脑': 'alive', '还在': 'alive', '03:47': 'alive', '存档': 'alive',
    '药盒': 'alive', '存折': 'alive', '老人机': 'alive', '语音': 'alive',
    '奶奶': 'alive', '外婆': 'alive', '吃了没有': 'alive', '周三那格空着': 'alive',
    '爷爷': 'alive', '外公': 'alive', '爸爸': 'alive', '电池涨价了': 'alive',
    '照片上不是他': 'alive', '今天天气不错': 'alive',
    '出院登记': 'alive', '那封信': 'alive', '门外': 'alive', '遗物': 'alive',
    '小票': 'alive', '冰箱': 'alive', '纸箱': 'alive', '取件': 'alive',
    '归档': 'alive', '复诊': 'alive', '索引': 'alive', '念白': 'alive', '鞋柜': 'alive',
    'scroll': 'scroll', 'the-scroll': 'scroll', '卷轴': 'scroll', '科技卷轴': 'scroll'
  };

  /* ---------- 读数 ---------- */
  function rawQuery() {
    var m = /[?&]f=([^&#]*)/.exec(location.search);
    if (!m) return '';
    var v = m[1].replace(/\+/g, ' ');
    try { return decodeURIComponent(v); } catch (e) { return v; }
  }

  function visibleFor(q) {
    q = (q || '').trim();
    if (!q) return CARDS.slice();

    var low = q.toLowerCase();
    var id = ALIAS[low] || ALIAS[q];
    if (id === 'all') return CARDS.slice();
    if (id) {
      return CARDS.filter(function (c) { return c.dataset.id === id; });
    }

    var byAlias = CARDS.filter(function (c) {
      return (c.dataset.alias || '').toLowerCase().indexOf(low) >= 0;
    });
    if (byAlias.length) return byAlias;

    return CARDS.filter(function (c) {
      return (c.dataset.tags || '').split(/\s+/).indexOf(q) >= 0;
    });
  }

  /* ---------- 计数 ---------- */
  function countFor(f) {
    if (f === 'all') return CARDS.length;
    return CARDS.filter(function (c) {
      return (c.dataset.tags || '').split(/\s+/).indexOf(f) >= 0;
    }).length;
  }

  function fillCounts() {
    CHIPS.forEach(function (b) {
      var f = b.dataset.f;
      var slot = b.querySelector('i');
      if (slot) slot.textContent = countFor(f) || '';
    });
  }

  /* ---------- 画 ---------- */
  var timer = null;

  function apply(q, animate) {
    var vis = visibleFor(q);
    var keep = {};
    vis.forEach(function (c) { keep[c.dataset.id] = 1; });
    var single = vis.length === 1;

    function commit() {
      CARDS.forEach(function (c) {
        var on = !!keep[c.dataset.id];
        c.classList.toggle('off', !on);
        c.classList.toggle('solo', on && single);
      });
      rollsBox.classList.toggle('multi', vis.length > 1);
      voidBox.hidden = vis.length > 0;

      var isAll = vis.length === CARDS.length && !(q || '').trim().replace(/^all$/i, '');
      crumb.hidden = isAll || vis.length === 0;
      crumbT.textContent = single
        ? vis[0].querySelector('h2').textContent.replace(/\s+/g, ' ').trim()
        : (q || '').trim();

      CHIPS.forEach(function (b) {
        var f = b.dataset.f;
        var on = (f === 'all' && isAll) || (f !== 'all' && f === q);
        b.classList.toggle('on', on);
      });

      /* 展卷之后，门常留在底下：地址写出来，点得到 */
      var one = single ? vis[0] : null;
      var goLink = one ? one.querySelector('.enter') : null;
      door.hidden = !(one && goLink);
      document.body.classList.toggle('is-solo', !!(one && goLink));
      if (one && goLink) {
        var href = goLink.getAttribute('href');
        doorU.textContent = href;
        doorU.setAttribute('href', href);
        doorGo.setAttribute('href', href);
        doorGo.setAttribute('aria-label', '入卷：' + crumbT.textContent);
      }

      document.title = single
        ? crumbT.textContent + ' · 藏卷'
        : '藏卷 · Beneath the Code';
    }

    if (!animate) { commit(); return; }

    clearTimeout(timer);
    CARDS.forEach(function (c) { c.classList.add('swap'); });
    timer = setTimeout(function () {
      commit();
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          CARDS.forEach(function (c) { c.classList.remove('swap'); });
        });
      });
    }, 165);
  }

  /* ---------- 换址 ---------- */
  function go(q, mode, animate) {
    q = (q || '').trim();
    var url = q && q.toLowerCase() !== 'all'
      ? location.pathname + '?f=' + encodeURIComponent(q)
      : location.pathname;
    if (mode === 'push' || mode === 'replace') {
      try {
        history[mode === 'push' ? 'pushState' : 'replaceState']({ f: q }, '', url);
      } catch (e) {
        if (mode === 'push') location.search = url.split('?')[1] || '';
      }
    }
    apply(q, animate !== false);
  }

  /* ---------- 交互 ---------- */
  CHIPS.forEach(function (b) {
    b.addEventListener('click', function () {
      go(b.dataset.f === 'all' ? '' : b.dataset.f, 'push', true);
    });
  });

  [].slice.call(document.querySelectorAll('.expand')).forEach(function (btn) {
    btn.addEventListener('click', function () {
      var card = btn.closest('.roll');
      go(card.dataset.id, 'push', true);
      setTimeout(function () {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 200);
    });
  });

  crumb.addEventListener('click', function (e) {
    if (e.target.tagName === 'A') {
      e.preventDefault();
      go('', 'replace', true);
    }
  });

  doorX.addEventListener('click', function () { go('', 'replace', true); });

  window.addEventListener('popstate', function () { apply(rawQuery(), true); });

  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Escape' && !crumb.hidden) go('', 'replace', true);
    /* 数字键直接入卷：按门牌顺序现取，加卷不用改这里 */
    if (/^[1-9]$/.test(e.key)) {
      var card = CARDS[Number(e.key) - 1];
      var link = card && card.querySelector('.enter');
      if (link) location.href = link.getAttribute('href');
    }
  });

  /* 悬停时纸上那一点洇开的墨 */
  CARDS.forEach(function (c) {
    c.addEventListener('mousemove', function (e) {
      var r = c.getBoundingClientRect();
      c.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      c.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    });
  });

  /* ---------- 起 ---------- */
  fillCounts();
  apply(rawQuery(), false);

  requestAnimationFrame(function () { rollsBox.classList.add('in'); });
})();
