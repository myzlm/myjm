/* ============================================================
   case.js — 勘 驗
   ------------------------------------------------------------
   当班那张纸底下压着一本旧册子。
   你翻开它，第一页不是账，是一桩案子。

   淳祐七年，冬十一月，北门外河埠头。
   米铺伙计周阿九死了。同铺的孙七招了。
   卷宗里有尸格五条、供词三份、批注两行。

   而你手里只有五听 ——
     辞、色、气、耳、目。
   《周礼》上说，以此五者听狱讼，求民情。
   郑玄给它做了注：不直则烦、则赧然、则喘、则惑、则眊然。

   一千五百年后，这套东西还在用。它叫测谎。
   它也还在冤枉人。

   所以这卷宗里真正要紧的那一行，不在供词上。
   在尸格第三行：「按其腹，无水自口鼻出。」
   —— 溺死的人，按下去是要出水的。
   ============================================================ */
(function (global) {
  'use strict';

  const { $, wait, Toast } = global.G;
  const S = () => global.State;
  const sy = () => { const s = S(); s.sys = s.sys || {}; return s.sys; };

  const CANDLE = 6;

  /* ============================================================
     尸 格
     ------------------------------------------------------------
     仵作曹五写的。五条。批注两行。
     批注是人写的，所以批注会错。
     ============================================================ */
  const GE = [
    {
      id: 'wound', k: '一',
      t: '后脑偏左一处，斜长二寸三分。皮破不深，血止皮下，颅骨无损。',
      n: '伤轻，不足毙命。',
    },
    {
      id: 'neck', k: '二',
      t: '项下一道白痕，宽如线，围颈几一周。起于左，止于右。',
      n: '验系旧疤，不足论。',
    },
    {
      id: 'water', k: '三',
      t: '按其腹，无水自口鼻出。十指甲缝嵌青泥。',
      n: '—',
    },
    {
      id: 'coat', k: '四',
      t: '前襟干净。下摆与后背尽湿。',
      n: '—',
    },
    {
      id: 'shoe', k: '五',
      t: '左足底泥厚三分，右足底几净。',
      n: '—',
    },
  ];

  /* ============================================================
     三 个 人
     ------------------------------------------------------------
     孙七：招了。手是废的。
     王阿大：答得干净。绳是新换的。
     沈氏：扣了他二百文，因为他说船上的米少了半石。
     ============================================================ */
  const PEOPLE = [
    {
      id: 'sunqi',
      name: '孙 七', meta: '二十一 · 米鋪夥計 · 左手三指蜷曲不能用',
      tag: '已 招',
      song: [
        '（堂上问：可是你杀的。）「是。」',
        '那夜初更，我与他争工钱。他骂我废人，说我这只手连袋米都提不动。',
        '我夺了他手里的砖，砸了他一下。他倒了。我怕。我把他推到水里。是我杀的。',
        '（三处涂改。末尾一行小字，笔画很轻：求早断。）',
      ],
      hear: {
        ci: ['（你把「是我」那两个字数了数：一共说了四遍。）',
             '（第一遍最响。往后一遍比一遍轻，最后一遍几乎是顺着气出来的——像在背一句别人教过的话。）'],
        se: ['（问到那块砖，他耳根先红，脸才白。）',
             '（红是先上来的。白是后到的。人慌的时候，血先往耳朵跑。）'],
        qi: ['（他吸气短，呼气长。一口气分两半用，中间断一次。）',
             '（你说「慢些」，他反而更急。他不是在忍痛。他是在忍话。）'],
        er: ['（你唤他名字。）',
             '（他没应你。他先看了你身后一眼——看那儿有没有人——才回头。）'],
        mu: ['（他一直看着自己那只左手。）',
             '（不是看你，不是看卷宗。看那只手，像看一个替他认了罪的人。）'],
      },
    },
    {
      id: 'wang',
      name: '王 阿 大', meta: '四十六 · 船戶 · 運米船一隻，泊北門埠',
      tag: '證 人',
      song: [
        '（堂上问：你看见什么。）',
        '初更我在船头看水。听见岸上有人争。我探头看了一眼，是孙七和周阿九。孙七手里有块砖。',
        '后来扑通一声。我喊了一声，没人应。我就睡了。',
        '船上那根纤绳是新换的。旧的那根烂了，前月在埠头烧了。',
      ],
      hear: {
        ci: ['（他答得短。）',
             '（每一句都正好答完。不多一个字，也不少一个字。像量过。）'],
        se: ['（他的脸一直是那个颜色。）',
             '（灯下的红退了以后，就没再上来过。你问第二遍，还是那个颜色。）'],
        qi: ['（呼吸很匀。）',
             '（比你匀。你听着听着，自己倒换了一口气。）'],
        er: ['（你唤他。）',
             '（他应得比你快。应完，他把手在裤子上擦了一下——手是干的，他还是擦了。）'],
        mu: ['（他不看你，也不看纸上的名字。）',
             '（他看你的手。看你的笔落在哪一行。）'],
      },
    },
    {
      id: 'shen',
      name: '沈 氏', meta: '五十一 · 米鋪東家 · 夫亡，掌鋪十一年',
      tag: '證 人',
      song: [
        '（堂上问：那夜你在何处。）',
        '那夜我在铺里算账。初更到二更，伙计都散了，只我一人。',
        '周阿九那月的工钱我扣了二百文。因他说船上的米少了半石，要我去问船户。我没去。',
        '孙七那孩子老实。就是手不方便，做事慢。',
      ],
      hear: {
        ci: ['（说到「初更」，她停了一停。）',
             '（停得很短。短到堂上没人记。可那一停，像在数一样东西。）'],
        se: ['（她脸上什么也没有。）',
             '（像一面刚擦过的柜台。你甚至看不出她有没有在听。）'],
        qi: ['（听不见。）',
             '（她呼吸轻得像是怕把算盘珠子吹动。）'],
        er: ['（你唤她。）',
             '（她应了。眼睛没离开你手里那支笔。）'],
        mu: ['（她看的不是人。）',
             '（她看卷宗边上那道折角——折起来的那一页，记着船。）'],
      },
    },
  ];

  const FA = [
    { id: 'ci', ch: '辞', full: '辭 聽', zh: '觀其出言，不直則煩' },
    { id: 'se', ch: '色', full: '色 聽', zh: '觀其顏色，不直則赧然' },
    { id: 'qi', ch: '气', full: '氣 聽', zh: '觀其氣息，不直則喘' },
    { id: 'er', ch: '耳', full: '耳 聽', zh: '觀其聽聆，不直則惑' },
    { id: 'mu', ch: '目', full: '目 聽', zh: '觀其眸子，不直則眊然' },
  ];

  /* ============================================================
     判 词
     ============================================================ */
  const VERDICT = {
    snow: {
      t: '雪 冤',
      seal: '雪',
      body: [
        '驗得周阿九項下白痕，寬如線，圍頸幾一周，起於左，止於右。',
        '此係索勒，非溺。索起手處必深，其人立於身後，以右手為之。',
        '既死而後入水，故前襟不濕，下擺與背盡濕；左足泥厚，右足幾淨，是執一足拖行者。',
        '孫七左手三指蜷曲，不能自左至右勒人。',
        '船戶王阿大，右手，船上纖繩新換。擬斬，候報。孫七釋。',
      ],
      after: [
        '孙七出来那天，没人接他。他在县前站了一个时辰，然后往南走了。',
        '沈氏赔了他二百文。他没要。他说，我要的不是这个数。',
        '王阿大的船充了公。仓里那半石米，后来谁也没再提。',
        '（县尉李惇把你的判词抄了一份，压在案头。他不说为什么。）',
      ],
    },
    half: {
      t: '中 而 不 明',
      seal: '疑',
      body: [
        '驗得按腹無水，是入水前已死，非溺。',
        '王阿大可疑，然致死之由，格目未明，不能定讞。',
        '孫七暫釋，聽候再勘。',
      ],
      after: [
        '孙七放了。放了以后他又回来过两回。',
        '两回都问同一句：那我这三年，算什么。',
        '没人答他。案卷上写着「疑」，一个字。',
        '（你在那页边上添了一行小字。写完又划掉了。）',
      ],
    },
    sun: {
      t: '依 原 判',
      seal: '決',
      body: [
        '孫七與周阿九爭工錢，以磚擊其腦後，推入水中溺死。',
        '孫七已招，情罪相符。擬絞，秋後。',
      ],
      after: [
        '你在判词上落了印。印是干的，按下去没有声音。',
        '孙七被带走的时候，回头看了你一眼。不是恨。是那种「果然」。',
        '（四年后，另一本册子上有过他一次。押品那一栏写着：三年。）',
      ],
    },
    shen: {
      t: '擬 沈 氏',
      seal: '笞',
      body: [
        '沈氏知情不告，擬笞四十，贖。',
        '孫七依原判。',
      ],
      after: [
        '孙七死了。王阿大还在河上。',
        '沈氏交了赎金，铺子照开。她从此不在初更算账。',
        '（她改在二更。二更的时候，河埠头没有人。）',
      ],
    },
    hold: {
      t: '存 疑 不 結',
      seal: '存',
      body: [
        '屍格與供不符者三，此獄存疑。',
        '囚繫待勘，不得遽決。',
      ],
      after: [
        '孙七没死。也没放。他在县狱里又待了两年。',
        '两年后新知县到任，翻了旧卷。他在第八页边上看见一行小字。',
        '那行字是你写的。只有四个字：按之无水。',
        '（他把你那行字看了很久。然后把卷宗合上了。）',
      ],
    },
  };

  /* ============================================================
     Case
     ============================================================ */
  const Case = {
    stage: 'read',        // read | verdict | done
    candle: CANDLE,
    sel: 'sunqi',
    heard: {},            // id -> { ci:1, ... }
    order: [],            // ['sunqi.ci', ...]
    pick: null,
    verdict: null,

    /* ---------------- 读写 ---------------- */
    data() {
      const s = sy();
      s.ancient = s.ancient || {};
      const a = s.ancient;
      if (!a.heard) a.heard = {};
      if (!a.order) a.order = [];
      return a;
    },
    save() {
      const a = this.data();
      a.candle = this.candle;
      a.pick = this.pick;
      a.verdict = this.verdict;
      if (global.Save) { try { global.Save.touch(); } catch (e) {} }
    },
    restore() {
      const a = this.data();
      this.candle = (a.candle === undefined) ? CANDLE : a.candle;
      this.heard = a.heard || {};
      this.order = a.order || [];
      this.pick = a.pick || null;
      this.verdict = a.verdict || null;
      this.stage = this.verdict ? 'done' : 'read';
    },

    done() { return !!this.data().verdict; },
    tried() { return (this.order || []).length > 0; },

    /* ---------------- 进入 ---------------- */
    async start(opts) {
      this.from = (opts && opts.from) || 'duty';
      this.restore();
      const old = document.body.classList.contains('paper-view');
      this._oldPaper = old;
      document.body.classList.add('paper-view');

      if (!document.getElementById('screen-case')) {
        const sec = document.createElement('section');
        sec.className = 'screen';
        sec.id = 'screen-case';
        sec.dataset.screen = 'case';
        sec.innerHTML =
          '<div class="cs-wrap">' +
          '<div class="cs-file" id="cs-file">' +

          '<div class="cs-hd">' +
          '<div class="cs-hd-l">' +
          '<div class="cs-hd-t">勘 驗 卷 宗</div>' +
          '<div class="cs-hd-c">淳祐七年 · 冬十一月 · 初九 · 北門外河埠頭</div>' +
          '</div>' +
          '<div class="cs-hd-m">' +
          '<span>縣尉 李惇</span><span>仵作 曹五</span><span>第 三 十 六 號</span>' +
          '</div>' +
          '<div class="cs-seal">縣</div>' +
          '</div>' +

          '<div class="cs-line">' +
          '<b>原 判</b>' +
          '<span>孫七與周阿九爭工錢，以磚擊其腦後，推入水中溺死。孫七已招。擬絞，秋後。</span>' +
          '</div>' +

          '<div class="cs-body">' +
          '<div class="cs-col cs-ge-col">' +
          '<div class="cs-k">尸 格 · 五 條</div>' +
          '<div id="cs-ge"></div>' +
          '<div class="cs-ge-sig">曹 五 押 · 淳祐七年十一月十日</div>' +
          '<div class="cs-k2" id="cs-ge-tip">（点一条，作你的据。）</div>' +
          '</div>' +
          '<div class="cs-col cs-p-col">' +
          '<div class="cs-k">供 · 三 人<i class="cs-k-i">（点一个，再听）</i></div>' +
          '<div id="cs-people"></div>' +
          '</div>' +
          '</div>' +

          '<div class="cs-foot">' +
          '<div class="cs-f1">' +
          '<div class="cs-cd" id="cs-cd"></div>' +
          '<div class="cs-hear" id="cs-hear"></div>' +
          '<button class="cs-judge" id="cs-judge">落 判</button>' +
          '</div>' +
          '<div class="cs-tip" id="cs-tip"></div>' +
          '</div>' +

          '<div class="cs-ver" id="cs-ver"></div>' +
          '</div></div>';
        document.body.appendChild(sec);
      }

      /* 五听 的落点 */
      const file = $('#cs-file');
      file.addEventListener('click', (e) => {
        const g = e.target.closest('[data-ge]');
        if (g) { this.takeGe(g.dataset.ge); return; }
        const m = e.target.closest('[data-m]');
        if (m) { this.listen(this.sel, m.dataset.m); return; }
        const j = e.target.closest('[data-j]');
        if (j) { this.land(j.dataset.j); return; }
        const c = e.target.closest('#cs-judge');
        if (c) { this.openVerdict(); return; }
        const b = e.target.closest('#cs-back');
        if (b) { this.close(); return; }
        const pc = e.target.closest('[data-p]');
        if (pc) { this.select(pc.dataset.p); return; }
      });
      file.addEventListener('pointerover', (e) => {
        if (e.target.closest('[data-m], [data-ge], #cs-judge, [data-j]')) {
          if (global.Snd) { try { global.Snd.hover(); } catch (err) {} }
        }
      });

      if (global.App) global.App.show('case');
      else {
        document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === 'screen-case'));
      }
      document.body.classList.add('case-open');

      this.render();
      if (this.stage === 'done') this.showResult(this.verdict, true);
    },

    close() {
      document.body.classList.remove('case-open');
      if (!this._oldPaper) document.body.classList.remove('paper-view');
      if (this.from === 'duty' && global.Duty) {
        if (global.App) global.App.show('duty');
        global.Duty.showNote();
      } else if (global.App) {
        global.App.show('counter');
      }
    },

    /* ---------------- 指 据 ---------------- */
    takeGe(id) {
      if (this.stage === 'done') return;
      if (global.Snd) { try { global.Snd.click(); } catch (e) {} }
      if (this.pick === id) { this.pick = null; }
      else {
        this.pick = id;
        if (global.Psy) global.Psy.mark('ge');
      }
      this.save();
      this.render();
    },

    /* ---------------- 选 人 ---------------- */
    select(id) {
      if (this.sel === id) return;
      if (global.Snd) { try { global.Snd.click(); } catch (e) {} }
      this.sel = id;
      this.render();
    },

    /* ---------------- 五 听 ----------------
       每听一次，烧一格烛。
       同一层不重复烧。 */
    listen(pid, fa) {
      if (this.stage === 'done') return;
      const p = PEOPLE.find((x) => x.id === pid);
      if (!p) return;
      const h = this.heard[pid] = this.heard[pid] || {};
      if (h[fa]) {
        if (global.Snd) { try { global.Snd.click(); } catch (e) {} }
        this.tipLine('（这一层你已经听过了。烛没有再烧。）');
        return;
      }
      if (this.candle <= 0) {
        if (global.Snd) { try { global.Snd.deny(); } catch (e) {} }
        this.tipLine('（烛尽了。天要亮了。）');
        return;
      }
      this.candle--;
      h[fa] = 1;
      this.order.push(pid + '.' + fa);
      if (global.Snd) { try { global.Snd.pluckSfx ? global.Snd.pluckSfx(520, 0.4, 0.05) : global.Snd.click(); } catch (e) {} }
      if (global.Psy) { try { global.Psy.mark('listen'); } catch (e) {} }
      this.save();
      this.render();
      this.tipLine(this.tipOf(pid, fa));
    },

    /* 烛火说话：不是提示，是替你把话说破一点 */
    tipOf(pid, fa) {
      const L = {
        sunqi: {
          ci: '（他把话说得像背过的。可背话的人，往往只是被人教过怎么说自己。）',
          se: '（耳根先红。血往上跑，是怕，不一定是愧。）',
          qi: '（吸气短。这不是心虚，这是憋着。）',
          er: '（他先看身后。一个总在挨打的人，进门先看有没有人。）',
          mu: '（他看自己的手。那只手替他认了罪。）',
        },
        wang: {
          ci: '（答得干净。太干净了——像早就在心里答过一遍。）',
          se: '（颜色不变。水上讨生活的人，脸是不动的。）',
          qi: '（匀。这种人你听不出东西来。）',
          er: '（手是干的，他还是擦了。擦手这件事，比手本身要紧。）',
          mu: '（他看你的笔。他不怕你这个人，他怕你落笔。）',
        },
        shen: {
          ci: '（她停了一下。那一停，是她在心里划掉了一句本想说出口的话。）',
          se: '（什么也没有。有些人一辈子都在柜台后面，脸早就不归自己了。）',
          qi: '（听不见。她把呼吸也管起来了。）',
          er: '（她应你，可眼睛盯着你的笔。她怕的不是问，是记。）',
          mu: '（她看那道折角。折起来那一页，记着船。）',
        },
      };
      return (L[pid] && L[pid][fa]) || '';
    },

    tipLine(t) {
      const el = $('#cs-tip');
      if (!el) return;
      el.textContent = t;
      el.classList.remove('on');
      void el.offsetWidth;
      el.classList.add('on');
    },

    /* ---------------- 渲 染 ---------------- */
    render() {
      const geBox = $('#cs-ge');
      const pBox = $('#cs-people');
      if (!geBox || !pBox) return;

      geBox.innerHTML = GE.map((g) =>
        '<div class="cs-ge' + (this.pick === g.id ? ' on' : '') + '" data-ge="' + g.id + '">' +
        '<span class="cs-ge-k">' + g.k + '</span>' +
        '<span class="cs-ge-t">' + g.t + '</span>' +
        '<span class="cs-ge-n">批：' + g.n + '</span>' +
        '</div>').join('');

      pBox.innerHTML = PEOPLE.map((p) => {
        const h = this.heard[p.id] || {};
        const n = Object.keys(h).length;
        const obs = this.order
          .filter((k) => k.indexOf(p.id + '.') === 0)
          .map((k) => {
            const fa = k.split('.')[1];
            const lines = (p.hear[fa] || []).join('');
            return '<div class="cs-o"><i>' + (FA.find((x) => x.id === fa) || {}).ch + '</i>' +
              '<p>' + lines + '</p></div>';
          }).join('');

        return '<div class="cs-p' + (n ? ' has' : '') + (this.sel === p.id ? ' on' : '') +
          '" data-p="' + p.id + '">' +
          '<div class="cs-p-h">' +
          '<b>' + p.name + '</b>' +
          '<i>' + p.meta + '</i>' +
          '<em>' + p.tag + '</em>' +
          '</div>' +
          '<div class="cs-p-s">' + p.song.map((x) => '<p>' + x + '</p>').join('') + '</div>' +
          '<div class="cs-p-m">已 听 ' + n + ' / 5' +
          (this.sel === p.id ? '<span class="cs-p-cur">正在听此人</span>' : '') + '</div>' +
          (obs ? '<div class="cs-p-o">' + obs + '</div>' : '') +
          '</div>';
      }).join('');

      /* 五法：现在听谁 */
      const hb = $('#cs-hear');
      if (hb) {
        const p = PEOPLE.find((x) => x.id === this.sel) || PEOPLE[0];
        const h = this.heard[p.id] || {};
        const out = this.candle <= 0 || this.stage === 'done';
        hb.innerHTML =
          '<span class="cs-hear-k">現 在 聽</span>' +
          '<b class="cs-hear-n">' + p.name + '</b>' +
          FA.map((f) =>
            '<button class="cs-fa' + (h[f.id] ? ' had' : '') + '" data-m="' + f.id + '"' +
            ' title="' + f.full + '　' + f.zh + '　·　燃一格燭"' +
            (out ? ' disabled' : '') + '>' + f.ch + '</button>').join('');
      }

      /* 烛 */
      const cd = $('#cs-cd');
      if (cd) {
        let h = '';
        for (let i = 0; i < CANDLE; i++) {
          h += '<i class="' + (i < this.candle ? 'lit' : 'out') + '"></i>';
        }
        cd.innerHTML = '<span class="cs-cd-k">燭</span>' + h +
          '<span class="cs-cd-n">' + this.candle + '</span>';
        cd.dataset.state = this.candle <= 0 ? 'out' : (this.candle <= 2 ? 'low' : 'ok');
      }

      /* 落判 */
      const jb = $('#cs-judge');
      if (jb) {
        jb.disabled = this.stage === 'done';
        jb.textContent = this.stage === 'done' ? '已 結' : '落 判';
      }

      /* 指据提示 */
      const gt = $('#cs-ge-tip');
      if (gt) {
        if (this.pick) {
          const g = GE.find((x) => x.id === this.pick);
          gt.textContent = '据：第' + g.k + '条。';
          gt.classList.add('on');
        } else {
          gt.textContent = '（点一条，作你的据。）';
          gt.classList.remove('on');
        }
      }

      /* 听满了的禁令 */
      const file = $('#cs-file');
      if (file) file.dataset.stage = this.stage;
    },

    /* ---------------- 落 判 ---------------- */
    openVerdict() {
      if (this.stage === 'done') return;
      if (global.Snd) { try { global.Snd.ok(); } catch (e) {} }
      const ver = $('#cs-ver');
      if (!ver) return;
      const opt = [
        { k: 'sunqi', t: '依 原 判', s: '孫七鬥毆，推周阿九入水，擬絞。' },
        { k: 'wang', t: '改 判', s: '另有其人。孫七釋，別擬。' },
        { k: 'shen', t: '擬 沈 氏', s: '沈氏知情不告，擬笞四十，贖。' },
        { k: 'hold', t: '存 疑 不 結', s: '屍格與供不符，囚繫待勘。' },
      ];
      ver.innerHTML =
        '<div class="cs-ver-in">' +
        '<div class="cs-ver-k">判 詞</div>' +
        '<div class="cs-ver-l">' +
        opt.map((o) =>
          '<button class="cs-vo" data-j="' + o.k + '"><b>' + o.t + '</b><i>' + o.s + '</i></button>').join('') +
        '</div>' +
        '<div class="cs-ver-n">（判词落印，墨不干。你还有 ' + this.candle + ' 格烛。）</div>' +
        '</div>';
      ver.classList.add('on');
    },

    land(which) {
      const ver = $('#cs-ver');
      if (ver) ver.classList.remove('on');
      if (global.Snd) { try { global.Snd.stamp ? global.Snd.stamp() : global.Snd.ok(); } catch (e) {} }

      let key;
      if (which === 'hold') key = 'hold';
      else if (which === 'shen') key = 'shen';
      else if (which === 'sunqi') key = 'sun';
      else key = (this.pick && this.pick !== 'wound') ? 'snow' : 'half';

      this.verdict = key;
      this.stage = 'done';
      const a = this.data();
      a.verdict = key;
      a.pick = this.pick;
      a.at = Date.now();
      a.by = which;
      this.save();

      this.render();
      this.showResult(key, false);
    },

    /* ---------------- 结 果 ---------------- */
    showResult(key, replay) {
      const v = VERDICT[key];
      if (!v) return;
      const ver = $('#cs-ver');
      if (!ver) return;
      const echo = this.echoLine(key);
      ver.innerHTML =
        '<div class="cs-res">' +
        '<div class="cs-res-h"><span class="cs-res-t">' + v.t + '</span>' +
        '<span class="cs-res-seal">' + v.seal + '</span></div>' +
        '<div class="cs-res-b">' + v.body.map((x) => '<p>' + x + '</p>').join('') + '</div>' +
        '<div class="cs-res-a">' + v.after.map((x) => '<p>' + x + '</p>').join('') + '</div>' +
        (echo ? '<div class="cs-res-e">' + echo.map((x) => '<p>' + x + '</p>').join('') + '</div>' : '') +
        ((!replay && this.from === 'duty')
          ? '<div class="cs-res-n">（后面还有很多页。都是别人的字。<br>' +
            '最后一页是空白的，等着今晚。）</div>'
          : '') +
        '<div class="cs-res-f">' +
        '<button class="cs-back" id="cs-back">' + (replay ? '合 上 卷 宗' : '合 上 卷 宗') + '</button>' +
        '</div>' +
        '</div>';
      ver.classList.add('on');

      /* 卷宗后面还有很多页 */
      if (!replay && global.Psy) {
        try { global.Psy.touch && global.Psy.touch(); } catch (e) {}
      }
    },

    /* 观察者看完你听人的方式，留一行 */
    echoLine(key) {
      const n = this.order.length;
      const cnt = { sunqi: 0, wang: 0, shen: 0 };
      this.order.forEach((k) => { const p = k.split('.')[0]; if (cnt[p] !== undefined) cnt[p]++; });
      const first = this.order[0] ? this.order[0].split('.')[0] : null;
      const nameOf = { sunqi: '孙七', wang: '王阿大', shen: '沈氏' };

      const out = [];
      if (!n) {
        out.push('（你一次也没听人。你只看了一具尸体。）');
        out.push('（旁边有人翻了一页，笔尖停了停。他在这一栏底下写：此人只听死的。）');
        return out;
      }
      if (key === 'snow' && cnt.sunqi >= 3) {
        out.push('（你在孙七身上烧了 ' + cnt.sunqi + ' 格烛。在王阿大身上烧了 ' + cnt.wang + ' 格。）');
        out.push('（五听指向他。尸格指向别处。你最后信了尸格——这一点，你自己可能都没察觉。）');
        return out;
      }
      if (key === 'sun') {
        out.push('（你听了 ' + n + ' 次。五条，四条对上孙七。）');
        out.push('（所以你就那样写了。不是偷懒。是所有人都会这样写。）');
        return out;
      }
      if (first === 'wang') {
        out.push('（你先听的是王阿大。不是孙七。）');
        out.push('（先听谁，很要紧。可这一栏我不写结论，我只记下这个次序。）');
        return out;
      }
      if (this.candle === 0) {
        out.push('（六格烛，一格没剩。你听到天亮。）');
        out.push('（天亮的时候，人是会变的。变回他平时的样子。）');
        return out;
      }
      if (cnt.shen === 0) {
        out.push('（三个人，你只听了一个半。）');
        out.push('（没听的那个，往往是最不该放过的那个。）');
        return out;
      }
      out.push('（你听了 ' + n + ' 次。' +
        Object.keys(cnt).filter((k) => cnt[k]).map((k) => nameOf[k] + ' ' + cnt[k]).join('，') + '。）');
      return out;
    },

    /* ============================================================
       档案册 · 勘验页
       ============================================================ */
    archiveHTML() {
      const a = this.data();
      let h = '';

      h += '<div class="ar-sec">五 聽</div>' +
        '<div class="cs-q">' +
        '<p class="cs-q-l">一曰辭聽。<em>觀其出言，不直則煩。</em></p>' +
        '<p class="cs-q-l">二曰色聽。<em>觀其顏色，不直則赧然。</em></p>' +
        '<p class="cs-q-l">三曰氣聽。<em>觀其氣息，不直則喘。</em></p>' +
        '<p class="cs-q-l">四曰耳聽。<em>觀其聽聆，不直則惑。</em></p>' +
        '<p class="cs-q-l">五曰目聽。<em>觀其眸子，不直則眊然。</em></p>' +
        '<p class="cs-q-s">——《周禮 · 秋官 · 小司寇》，鄭玄注</p>' +
        '</div>' +
        '<div class="ar-note">这五条写在书上，像五把钥匙。<br>' +
        '可它开的不是锁，是人心里那一点慌。<br><br>' +
        '慌的人不一定有罪。有的人只是怕。<br>' +
        '（所以还得有尸格。死人不会慌。）</div>' +
        '<div class="ar-note">「獄事莫重於大辟，大辟莫重於初情，初情莫重於檢驗。」<br>' +
        '——《洗冤集錄 · 序》<br><br>' +
        '他写这句话的时候，五听已经用了一千五百年。</div>';

      if (!a.verdict) {
        h += '<div class="ar-empty">柜台上压着一本旧册子。第一页不是账。<br>' +
          (a.candle !== undefined && a.candle < CANDLE
            ? '（你翻过一角，又合上了。烛还剩 ' + a.candle + ' 格。）'
            : '（当班那张纸底下。你还没翻开。）') + '</div>';
        return h;
      }

      const v = VERDICT[a.verdict] || {};
      h += '<div class="ar-sec">已 勘 · ' + (v.t || '—') + '</div>';
      h += '<div class="cs-ar-v">' + (v.body || []).map((x) => '<p>' + x + '</p>').join('') + '</div>';

      /* 你听人的方式 */
      const order = a.order || [];
      const cnt = { sunqi: 0, wang: 0, shen: 0 };
      const faC = { ci: 0, se: 0, qi: 0, er: 0, mu: 0 };
      order.forEach((k) => {
        const q = k.split('.');
        if (cnt[q[0]] !== undefined) cnt[q[0]]++;
        if (faC[q[1]] !== undefined) faC[q[1]]++;
      });
      const nameOf = { sunqi: '孙七', wang: '王阿大', shen: '沈氏' };
      const faOf = { ci: '辞', se: '色', qi: '气', er: '耳', mu: '目' };

      h += '<div class="ar-sec">你 听 人 的 方 式</div>';
      if (!order.length) {
        h += '<div class="ar-empty">一段也没听。你只翻了尸格。</div>' +
          '<div class="ar-note">这不一定是坏事。<br>只是往后你再判人，手上就没有别的东西了。</div>';
      } else {
        h += '<div class="ar-count">共 ' + order.length + ' 次　·　烧了 ' +
          (CANDLE - (a.candle === undefined ? CANDLE : a.candle)) + ' 格烛</div>';
        h += '<div class="cs-ar-row">' +
          Object.keys(cnt).map((k) =>
            '<span class="cs-ar-p"><b>' + nameOf[k] + '</b><i>' + cnt[k] + '</i></span>').join('') +
          '</div>';
        h += '<div class="cs-ar-row small">' +
          Object.keys(faC).map((k) =>
            '<span class="cs-ar-f">' + faOf[k] + '<i>' + faC[k] + '</i></span>').join('') +
          '</div>';

        const best = Object.keys(cnt).sort((x, y) => cnt[y] - cnt[x])[0];
        const bestFa = Object.keys(faC).sort((x, y) => faC[y] - faC[x])[0];
        let tail = '你听得最多的是' + nameOf[best] + '，用得最多的是' + faOf[bestFa] + '听。';
        if (cnt.sunqi > cnt.wang) tail += '<br>五听会把你的眼睛拉到那个最慌的人身上。这几乎是不可避免的。';
        else if (cnt.wang > cnt.sunqi) tail += '<br>你没有先看那个最慌的。这一点不太常见。';
        else tail += '<br>你在两个之间来回。来回的人，通常还在犹豫该信哪一边。';
        h += '<div class="ar-note">' + tail + '</div>';
      }

      return h;
    },
  };

  /* 自检用：这一页的内脏。不挂在界面上。 */
  Case._data = { CANDLE, GE, PEOPLE, FA, VERDICT };

  global.Case = Case;
  if (global.G) global.G.Case = Case;
})(window);
