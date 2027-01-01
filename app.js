(function () {
  "use strict";
  // 資料(2026-12-22 按課程拆檔第一輪):首頁只載 data/index.js(各課摘要,約 13 KB)。每門課先是「摘要殼」(_stub),
  // 進那門課(或搜尋)時 ensureCourse 才載 data/<課>.js,把完整資料併進同一個物件。舊的整包 data.js 有載到就照舊直接用
  var D = window.SITE_DATA || fromIndex(window.SITE_INDEX) || { courses: [] };
  window.SITE_DATA = D;   // 同一個物件(主控台、測試直接讀改;課程載入後就是完整資料)
  // 摘要殼:steps 先用 learningPath(章號、標題和完整資料的 steps 一一對應,build 端相同來源),notes 先只有標題,
  // 首頁進度、側欄、別課連結的代號(stepTok / noteTok)不用等完整資料;例題數、術語數看 counts
  function fromIndex(ix) {
    if (!ix || !ix.courses || !ix.courses.length) return null;
    return { generated: ix.generated, courseCount: ix.courseCount, crossMap: ix.crossMap, courses: ix.courses.map(function (x) {
      var c = {}; for (var k in x) if (Object.prototype.hasOwnProperty.call(x, k)) c[k] = x[k];
      c._stub = true;
      c.steps = (x.learningPath || []).map(function (s) { return { step: s.step, title: s.title }; });
      c.notes = (x.noteTitles || []).map(function (t) { return { title: t }; });
      return c;
    }) };
  }
  // 私人論文對照:只有本機 site/private.js 存在時才有(gitignore、不發布;公開版沒有任何論文資料或登入入口)
  var PRIV = window.PRIVATE || null;
  var main = document.getElementById("main");
  var nav = document.getElementById("course-nav");
  var search = document.getElementById("search");
  var genEl = document.getElementById("gen");
  // 資料產出時間:data.js 和 data/index.js 取比較新的(worktree 裡 data.js 會還原成 commit 版,index.js 才是剛 build 的;格式 "YYYY-MM-DD HH:MM" 可以直接比字串)
  if (genEl) genEl.textContent = "資料產出 " + ([D.generated, window.SITE_INDEX && window.SITE_INDEX.generated].filter(Boolean).sort().pop() || "");

  /* ---------- helpers ---------- */
  function esc(s) { return String(s).replace(/[&<>]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]; }); }
  // 先把 $$..$$ / \[..\] / \(..\) / $..$ 換成佔位符,避免 marked 吃掉反斜線與底線,渲染後再放回給 MathJax
  var MATH_RE = /\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$(?![\s$])[^$\n]+?\$/g;
  // 粗體結尾是全形標點、後面直接接中文時(「是**強化機制（strengthening mechanism）**中」),CommonMark 不算結尾,** 會原樣露出;
  // marked 也會把「**鋼…%**；**鑄鐵…%**」配錯對。marked 之前把同一行裡成對的 **X** 換成 <strong>X</strong>(裡面照樣解析 markdown,輸出和原本的粗體一樣)。
  // 不碰:``` / ~~~ 程式碼區塊、`行內程式碼`、網址、***、跳脫的 \**、頭尾是空白的 ** x **(公式在呼叫前已換成佔位符)
  function cjkStrong(s) {
    if (s.indexOf("**") < 0) return s;
    var keep = [], hide = function (m) { keep.push(m); return "\uE020" + (keep.length - 1) + "\uE021"; };
    s = s.replace(/^ {0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?(?:\n {0,3}\1[`~]*[ \t]*(?=\n|(?![\s\S]))|(?![\s\S]))/gm, hide)
      .replace(/(`+)(?!`)[\s\S]*?[^`]\1(?!`)/g, hide)
      .replace(/https?:\/\/[^\s<>()\uE020]+/g, hide);
    // 第二行以後行首的 <strong> 會被 marked 當成 HTML 區塊、切斷清單:那種位置只在 CommonMark 會失敗時才換(結尾 ** 前是標點、後面接文字;
    // 裡面夾著單個 *,如 r*),前面補一個零寬空白讓它不在行首;其他位置一律換(輸出和 marked 原本的粗體一樣,配錯對的也會修好)
    var P = /[!-\/:-@\[-`{-~\u00a1-\u00bf\u2010-\u2027\u2030-\u205e\u2190-\u2bff\u3000-\u303f\uff01-\uff0f\uff1a-\uff20\uff3b-\uff40\uff5b-\uff65]/;
    s = s.replace(/(^|[^*\\])\*\*(?![\s*])([^\n]*?[^\s*\\])\*\*(?!\*)/g, function (m, a, x, at, str) {
      var k = at + a.length;
      if (k === 0 || !/(^|\n)[ \t]*$/.test(str.slice(0, k))) return a + "<strong>" + x + "</strong>";
      var nx = str.charAt(at + m.length), x1 = x.charAt(x.length - 1);
      var bad = (P.test(x1) && nx && !/\s/.test(nx) && !P.test(nx)) || (x.replace(/\*\*/g, "").split("*").length % 2 === 0);
      return bad ? a + "\u200b<strong>" + x + "</strong>" : m;
    });
    return s.replace(/\uE020(\d+)\uE021/g, function (m, i) { return keep[+i]; });
  }
  // 刪除線只認 ~~兩個~~(巡檢 12-27 22:47):marked 預設(GFM)單個 ~x~ 也算,「M0~M499;保持 M500~M1023」中間會被劃掉、兩個 ~ 不見。
  //   不符合時回 undefined(不是 false):false 會退回 marked 內建規則,又把單個 ~ 當刪除線;undefined 時 ~ 照一般文字輸出
  var TILDE_DEL = /^~~(?=[^\s~])([\s\S]*?[^\s~])~~(?=[^~]|$)/;
  if (window.marked && marked.use) try {
    marked.use({ tokenizer: { del: function (src) {
      var x = TILDE_DEL.exec(src);
      if (x) return { type: "del", raw: x[0], text: x[1], tokens: this.lexer.inlineTokens(x[1]) };
    } } });
  } catch (e) {}
  function md(t, br) {
    if (!t) return "";
    var maths = [], s = String(t).replace(MATH_RE, function (m) { maths.push(m); return "@@MATH" + (maths.length - 1) + "@@"; });
    s = cjkStrong(s);
    var html = null;
    try { if (window.marked) html = marked.parse ? marked.parse(s, br ? { breaks: true } : undefined) : marked(s); } catch (e) {}
    if (html === null) html = "<pre>" + esc(s) + "</pre>";
    // 短括號註記(「一致（正確）」)不拆成「（正」/「確）」兩行:標籤之間的文字裡 6 字以內的全形括號包成不斷行的 .pnb
    html = html.replace(/>([^<]+)</g, function (m, x) { return ">" + x.replace(/（[^（）\s<>@]{1,6}）/g, '<span class="pnb">$&</span>') + "<"; });
    // 圖片延後載入(marked 產生的 <img> 沒有 loading)
    html = html.replace(/<img(?![^>]*\bloading=)/g, '<img loading="lazy"');
    if (html.indexOf('href="#/c/') >= 0) html = curLinks(html);
    // 勘誤框(build.py errata_box 輸出的引用框,第一行「勘誤（日期 核對）」):換成專屬樣式,跟「專業說法」等一般引用框分得開(巡檢 12-27 14:47)
    if (html.indexOf("勘誤（") >= 0) html = html.replace(/<blockquote>(\s*)<p><strong>勘誤（/g, function (m, sp) {
      return '<blockquote class="errata">' + sp + '<p class="errata-h"><strong>' + ico("pen") + "勘誤（";
    });
    // 筆記裡手寫的 <details>(自我測驗的參考答案)也用同一個 chevron,不用瀏覽器的 ▸
    return html.replace(/@@MATH(\d+)@@/g, function (_, i) { return esc(maths[+i]); }).replace(/<summary>/g, function () { return "<summary>" + sumChev(); });
  }
  // MathJax 排版(效能):全部排隊執行、每批約 40 個公式後讓出主執行緒,大頁面不再一次凍住數秒;
  // 帶 tex2jax_ignore 的區塊先跳過,等 typesetLazy() 捲到附近才排
  var mjq = Promise.resolve();
  // 還沒排版的公式先藏起來(不露出「$M = 10$」原始碼):只把 $…$ 那一小段文字包進 span.tex-pending(visibility:hidden),
  // 題目文字、按鈕、「我會了」照常顯示,Tab / 報讀器 / 頁內搜尋都找得到;排完那一批就拆掉 span,
  // MathJax 載入失敗或 20 秒還沒好,全部拆掉、照原文顯示(不能整塊消失)
  var mjFail = false, TEX_SKIP = "code,pre,script,style,textarea,mjx-container,.tex-pending";
  function texPend(els) {
    if (mjFail) return;
    els.forEach(function (el) {
      if (!el.ownerDocument || !mcount(el)) return;
      var tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false), ts = [], t;
      while ((t = tw.nextNode())) if (/[$\\]/.test(t.nodeValue) && !(t.parentNode.closest && t.parentNode.closest(TEX_SKIP))) ts.push(t);
      ts.forEach(function (t) {
        var s = t.nodeValue, re = new RegExp(MATH_RE.source, "g"), m, last = 0, f = null;
        while ((m = re.exec(s))) {
          f = f || document.createDocumentFragment();
          if (m.index > last) f.appendChild(document.createTextNode(s.slice(last, m.index)));
          var sp = document.createElement("span"); sp.className = "tex-pending"; sp.textContent = m[0]; f.appendChild(sp);
          last = re.lastIndex;
        }
        if (!f) return;
        if (last < s.length) f.appendChild(document.createTextNode(s.slice(last)));
        t.parentNode.replaceChild(f, t);
      });
    });
  }
  function texUnwrap(xs) {
    var ps = [];
    xs.forEach(function (x) { var p = x.parentNode; if (!p) return; while (x.firstChild) p.insertBefore(x.firstChild, x); p.removeChild(x); if (ps.indexOf(p) < 0) ps.push(p); });
    ps.forEach(function (p) { p.normalize(); });   // 拆開的文字接回同一個節點(mjNowrap 看公式後面緊接的文字)
  }
  function texDone(el) {
    if (!el || !el.querySelectorAll || (el.closest && el.closest(".tex2jax_ignore"))) return;
    texUnwrap([].filter.call(el.querySelectorAll(".tex-pending"), function (x) { return !x.closest(".tex2jax_ignore"); }));   // 延後排版(捲到附近才排)的還留著
  }
  function texFail() { mjFail = true; texUnwrap([].slice.call(document.querySelectorAll(".tex-pending"))); mjWatch(); }
  // MathJax 晚到(逾時之後才載完):等 startup.promise 完成,mjFail 設回 false,把還是原文的公式重排一次;script 載入失敗(404)就不等
  // 最多等 120 次 × 0.5 秒(約 60 秒):MathJax 卡住又沒觸發 error 就停止輪詢,畫面維持原文;script 的 load 監聽只加一次(mjChk 指向目前這輪的 chk)
  var mjWatching = false, mjChk = null, MJ_TRIES = 120;
  function mjWatch() {
    if (mjWatching || !mjS) return;   // 沒有 script(還沒載 / 失敗已移除):沒東西可等,下次 typeset 會重插
    mjWatching = true;
    var n = 0, t = setInterval(chk, 500);
    function stop() { clearInterval(t); mjWatching = false; mjChk = null; }
    function chk() {
      if (!mjWatching || mjChk !== chk) return;
      if (!mjS || ++n > MJ_TRIES) { stop(); return; }
      var st = window.MathJax && MathJax.startup;
      if (!st || !st.promise) return;
      clearInterval(t); mjChk = null;
      st.promise.then(mjBack, function () { mjWatching = false; });
    }
    mjChk = chk;
    if (mjS && !mjS.__mjHooked) { mjS.__mjHooked = 1; mjS.addEventListener("load", function () { setTimeout(function () { if (mjChk) mjChk(); else if (mjFail) mjWatch(); }, 0); }); }   // 輪詢已經停了(弱網 69 秒後才載完):重新啟動,找到 startup.promise 就補排
  }
  function mjBack() {
    mjWatching = false;
    if (!mjReady()) return;
    mjFail = false;
    typeset(document.body);   // 還是原文的區塊先藏原始碼(texPend)再排;畫面外延後排版的卡照舊等捲到附近
  }
  // MathJax(約 690 KB)只在頁面真的有公式時才下載:首頁、沒有公式的頁面不載(巡檢 12-23);第一次 typeset 到公式才插入 script
  // 載入失敗(404 / 斷線):立刻顯示原文,移除這個 script;下一次 typeset 到公式再插一次(網址加 ?r=N,避開壞掉的快取)
  var mjS = null, mjTry = 0;
  function mjLoad() {
    if (mjS) return;
    var me = mjS = document.createElement("script"); me.id = "MathJax-script"; me.async = true; me.src = "mathjax-tex-svg.js" + (mjTry ? "?r=" + mjTry : "");
    function bad() {
      window.__mjErr = 1;
      if (mjS === me) { mjS = null; mjTry++; if (me.parentNode) me.parentNode.removeChild(me); }
      texFail();
    }
    me.addEventListener("error", bad);
    // 弱網下載到一半斷掉:截斷的檔照樣 onload(語法錯誤、什麼都沒定義;同 ensureCourse 的檢查)。MathJax 跑完會把 window.MathJax 換成有 version 的物件
    me.addEventListener("load", function () { if (!(window.MathJax && MathJax.version)) bad(); });
    document.head.appendChild(me);
  }
  function mjReady() { return !!(window.MathJax && MathJax.typesetPromise); }
  function whenMJ() {
    if (mjReady()) return Promise.resolve();
    mjLoad();
    return new Promise(function (r) {
      var t = setInterval(function () { if (mjReady() || mjFail) { clearInterval(t); r(); } }, 100);
      setTimeout(function () { clearInterval(t); r(); }, 9000);   // 9 秒還沒到就先顯示原文(texFail),MathJax 晚到再補排(mjWatch)
    });
  }
  function mcount(el) { return (el.textContent.match(/\$|\\\(|\\\[/g) || []).length; }
  function directText(el) { for (var n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && /\S/.test(n.nodeValue)) return true; return false; }
  function mathUnits(el, out) {
    if (el.classList && el.classList.contains("tex2jax_ignore")) return out;
    var k = mcount(el);
    if (!k) return out;
    if ((k > 60 || el.querySelector(".tex2jax_ignore")) && el.children.length && !directText(el)) [].forEach.call(el.children, function (c) { mathUnits(c, out); });   // 裡面有延後排版的卡:拆開,只排其他的
    else out.push(el);
    return out;
  }
  function typeset(el) {
    if (!el) return Promise.resolve();
    var u0 = mathUnits(el, []);
    if (!u0.length && !mjReady()) {   // 沒有公式:不下載 MathJax,只做表格 / 寬度提示
      mjq = mjq.then(function () { if (el.isConnected) { mjNowrap(el); xsScan(el); mxOv(el); } });
      return mjq;
    }
    texPend(u0);
    mjq = mjq.then(whenMJ).then(function () {
      if (!mjReady()) { texFail(); return; }
      if (!el.isConnected) return;
      var units = mathUnits(el, []), i = 0;
      function next() {
        if (i >= units.length || !el.isConnected) return;
        var batch = [], n = 0;
        while (i < units.length && n < 40) { var u = units[i++]; batch.push(u); n += mcount(u); }
        return MathJax.typesetPromise(batch).then(function () { batch.forEach(texDone); return new Promise(function (r) { setTimeout(r, 0); }); }).then(next);
      }
      return next();
    }).then(function () { texDone(el); if (el.isConnected) { mjNowrap(el); xsScan(el); mxOv(el); symColor(el); } }).catch(function () { texDone(el); });   // 排版出錯也要顯示原文
    return mjq;
  }
  // 行內公式和緊接的標點包在一起不換行(句點不會單獨掉到下一行);display 公式不動
  // 公式後面的短括號註記(「（正確）」)也一起包:不然手機上「（」可以斷行,「（正確）」掉到下一行開頭
  var MJ_PUNCT = /^(?:[.,;:!?、，。；：！？）)」』]|（[^（）\s]{1,6}）)+/;
  function mjWrap(c) {
    if (c.parentNode.classList.contains("mjx-nb")) return c.parentNode;
    var w = document.createElement("span"); w.className = "mjx-nb";
    c.parentNode.insertBefore(w, c); w.appendChild(c);
    return w;
  }
  function mjNowrap(el) {
    if (!el.querySelectorAll) return;
    [].forEach.call(el.querySelectorAll('mjx-container:not([display="true"])'), function (c) {
      if (c.parentNode.classList.contains("mjx-nb")) return;
      var w = null, n, m;
      while ((n = (w || c).nextSibling)) {   // 緊接的標點、md() 包好的短括號註記 .pnb 都一起包
        if (n.nodeType === 3 && (m = MJ_PUNCT.exec(n.nodeValue))) { if (m[0].length < n.nodeValue.length) n.splitText(m[0].length); }
        else if (!(n.nodeType === 1 && n.classList.contains("pnb"))) break;
        (w = w || mjWrap(c)).appendChild(n);
      }
      // 包好的後面留一個斷行點:「公式（2）、公式（2）、…」一段接一段都不斷行時,Firefox 在兩個 nowrap 之間不斷行,整串撐出版面
      if (w && !(w.nextSibling && w.nextSibling.nodeName === "WBR")) w.parentNode.insertBefore(document.createElement("wbr"), w.nextSibling);
    });
  }
  // 題目裡比題卡寬的公式(手機):只讓那個公式自己左右滑,右緣淡出提示,捲到底就拿掉
  function xsHint(el) { el.classList.toggle("xs", el.scrollWidth > el.clientWidth + 1 && el.scrollLeft + el.clientWidth < el.scrollWidth - 2); }
  var XS = ".prob-q, .prob-sol, .prob-plain, .prob-hints li, .unit .markdown-body, .step-body .markdown-body, #notebody, .formula .feq";   // 題目、詳解(含答案與常見錯誤)、白話、提示;MIT 單元頁和練習卷的內文與解答;筆記內文(筆記 12「I_base=…=3.375」在手機上撐寬整篇)
  function xsScan(root) {
    if (!root || !root.querySelectorAll) return;
    var qs = root.matches(XS) ? [root] : [].slice.call(root.querySelectorAll(XS)), wide = [], boxes = [];
    if (!qs.length && root.closest && root.closest(XS)) qs = [root];   // 範圍裡面的收合區塊 / 解答(打開時傳進來的是 details、.ugated 本身):量它裡面的公式
    qs.forEach(function (q) {
      if (!q.offsetParent) return;
      [].forEach.call(q.querySelectorAll('mjx-container:not([display="true"])'), function (c) {   // 先全部量完再改 class
        var b = c.parentNode.classList.contains("mjx-nb") ? c.parentNode : c, blk = c.closest(".ut-v,p,li,td,th," + XS);   // 卡片(.utable 手機)的值欄比 td 窄(左邊有欄名),量 .ut-v
        if (getComputedStyle(blk).display === "inline") blk = blk.parentElement.closest("li,td,th," + XS);   // 白話的 <p> 是 inline,寬度要量外層
        var w = b.classList.contains("mx-x") ? b.scrollWidth > b.clientWidth + 1 : b.offsetWidth > blk.clientWidth + 1, bs = getComputedStyle(blk);
        // 沒比題卡寬、只是從行中間開始又不換行(Firefox 不在不換行的 span 前斷行)而超出右緣
        wide.push([c, w, !w && b.getBoundingClientRect().right > blk.getBoundingClientRect().right - parseFloat(bs.paddingRight) - parseFloat(bs.borderRightWidth) + 1]);
      });
      [].push.apply(boxes, q.querySelectorAll('mjx-container[display="true"], table'));   // 手機上表格也會左右滑(style.css),一樣淡出右緣提示
    });
    // mx-x:比題卡寬,自己左右滑;mx-b:改成 inline-block,前面一定可以斷行,整段換到下一行(加了就不拿掉,免得 resize 時來回跳)
    wide.forEach(function (w) { var b = w[1] || w[2] ? mjWrap(w[0]) : w[0].parentNode; if (b.classList.contains("mjx-nb")) { b.classList.toggle("mx-x", w[1]); if (w[2]) b.classList.add("mx-b"); } if (w[1]) boxes.push(b); });
    qs.forEach(function (q) { [].forEach.call(q.querySelectorAll(".mjx-nb.xs:not(.mx-x)"), function (b) { b.classList.remove("xs"); }); });
    boxes.forEach(xsHint);
  }
  document.addEventListener("scroll", function (e) { var t = e.target; if (t.matches && t.matches(".mx-x, mjx-container, table") && t.closest(XS)) xsHint(t); }, true);
  // 真的比版面寬、會左右滑的展開式算式與超寬行內公式標 mx-ov:style.css 在底部畫一整條淡色軌道
  // (手機瀏覽器的捲軸浮在內容上、不畫軌道色,只剩半條滑塊懸在算式下面像底線);先全部量完再改 class
  function mxOv(root) {
    if (!root || !root.querySelectorAll) return;
    var els = [].slice.call(root.querySelectorAll('mjx-container[display="true"], .mjx-nb.mx-x'));
    els.map(function (m) { return m.scrollWidth > m.clientWidth + 1; }).forEach(function (o, i) { els[i].classList.toggle("mx-ov", o); });
    tblHint(root);   // 筆記表格的右緣提示跟算式軌道同一批時機重量(排版完、寬度變、字體縮放、打開收合區塊)
  }
  // 筆記內文的表格(手機上左右滑,卡片化的 .utable 除外):還能往右滑就淡出右緣(同題卡公式的 .xs),捲到底拿掉;
  // 超寬的表格下面加一行「左右滑看更多」(只靠淡出,360 寬整欄被切看不出來),不超寬就藏起來
  function tblHint(root) {
    if (!root || !root.querySelectorAll) return;
    var ts = [].slice.call(root.querySelectorAll("#notebody table:not(.utable)")), ov = ts.map(function (t) { return t.scrollWidth > t.clientWidth + 1; });   // 先全部量完再改
    ts.forEach(function (t, i) {
      xsHint(t);
      var n = t.nextElementSibling, has = n && n.classList.contains("tbl-more");
      if (ov[i] && !has) { n = document.createElement("p"); n.className = "tbl-more"; n.textContent = "左右滑看更多"; t.parentNode.insertBefore(n, t.nextSibling); has = true; }
      if (has) n.hidden = !ov[i];
    });
  }
  document.addEventListener("scroll", function (e) { var t = e.target; if (t.matches && t.matches("#notebody table:not(.utable)")) xsHint(t); }, true);
  document.addEventListener("toggle", function (e) { if (e.target.open) { xsScan(e.target); mxOv(e.target); } }, true);   // 收合區塊裡的公式打開後才量得到
  // 寬度變了才重量公式;iOS 捲動時網址列伸縮只改高度,也會一直觸發 resize
  var rzW = document.documentElement.clientWidth, rzT;
  window.addEventListener("resize", function () {
    clearTimeout(rzT);
    rzT = setTimeout(function () { var w = document.documentElement.clientWidth; if (w === rzW) return; rzW = w; xsScan(document.getElementById("main")); mxOv(document.getElementById("main")); }, 150);
  });
  // 只排版捲到畫面附近的區塊(其餘標 tex2jax_ignore 先跳過);after(el) 在該區塊排完後呼叫
  function typesetLazy(root, sel, after) {
    var els = [].slice.call(root.querySelectorAll(sel));
    if (!els.length || !("IntersectionObserver" in window))
      return typeset(root).then(function () { if (after) els.forEach(after); });
    els.forEach(function (e) { e.classList.add("tex2jax_ignore"); });
    texPend(els);   // 捲到附近才排版的區塊:只藏公式原始碼,文字和按鈕照常可見、可 Tab
    function wake(t) {
      if (!t.classList.contains("tex2jax_ignore")) return;
      io.unobserve(t); t.classList.remove("tex2jax_ignore");
      typeset(t).then(function () { if (after) after(t); });
    }
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) { if (en.isIntersecting) wake(en.target); });
    }, { rootMargin: "600px 0px" });
    els.forEach(function (e) { io.observe(e); });
    // 鍵盤 Tab 進到還沒排版的卡(畫面外)、或按了卡裡的按鈕(Safari 點按鈕不給焦點):馬上排那張
    function wakeEv(ev) { var t = ev.target.closest && ev.target.closest(sel); if (t && els.indexOf(t) >= 0) wake(t); }
    root.addEventListener("focusin", wakeEv);
    root.addEventListener("click", wakeEv, true);
    return typeset(root);
  }
  // 收合區塊:內容用 fn() 產生,第一次展開才組 HTML、放進頁面並排版
  var LAZY = {}, lazySeq = 0;
  function lazyDetails(cls, summary, fn) {
    var id = "lz" + (++lazySeq); LAZY[id] = fn;
    return '<details class="' + cls + '" data-lazy="' + id + '"><summary>' + summary + "</summary></details>";
  }
  function bindLazyDetails(root, sel, onFill) {
    [].forEach.call(root.querySelectorAll("details[data-lazy]"), function (d) {
      d.addEventListener("toggle", function () {
        var fn = LAZY[d.dataset.lazy];
        if (!d.open || !fn) return;
        delete LAZY[d.dataset.lazy];
        d.insertAdjacentHTML("beforeend", fn());
        if (onFill) onFill(d);
        typesetLazy(d, sel);
      });
    });
  }
  function attr(s) { return esc(s).replace(/"/g, "&quot;"); }
  /* 線條圖示:節錄自 Lucide(https://lucide.dev),ISC License, Copyright (c) Lucide Contributors。
     viewBox 24、stroke=currentColor,大小跟著文字(.ic = 1.15em),深色模式自動變色 */
  var ICONS = {
    menu: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    sunmoon: '<path d="M12 8a2.83 2.83 0 0 0 4 4 4 4 0 1 1-4-4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.9 4.9 1.4 1.4"/><path d="m17.7 17.7 1.4 1.4"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.3 17.7-1.4 1.4"/><path d="m19.1 4.9-1.4 1.4"/>',
    ext: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    "zoom-in": '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="M11 8v6"/><path d="M8 11h6"/>',   // Lucide zoom-in:講義原圖縮圖角落,看得出能放大
    check: '<path d="M20 6 9 17l-5-5"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    cap: '<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',
    copy: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    "chev-l": '<path d="m15 18-6-6 6-6"/>',
    "arr-l": '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
    "arr-r": '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
    "chev-r": '<path d="m9 18 6-6-6-6"/>',
    "chev-d": '<path d="m6 9 6 6 6-6"/>',
    msg: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
    bulb: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
    pen: '<path d="M12 20h9"/><path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z"/><path d="m15 5 3 3"/>',
    book: '<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>'
  };
  function ico(n) { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[n] + "</svg>"; }
  function sumChev() { return '<span class="sum-chev">' + ico("chev-d") + "</span>"; }   // 收合標題前的箭頭(取代瀏覽器的 ▸)
  [].forEach.call(document.querySelectorAll("[data-ic]"), function (el) { el.innerHTML = ico(el.dataset.ic); });  // index.html 的固定按鈕
  var EXT = " " + ico("ext");  // 外部連結
  // LINE 內建瀏覽器:開的是聊天裡貼的網址,而且 Claude / ChatGPT 的 Google 登入會被擋 → 提示改用預設瀏覽器
  var IS_LINE = /\bLine\//i.test(navigator.userAgent), TGT = IS_LINE ? "" : ' target="_blank" rel="noopener"',   // LINE 內建瀏覽器沒有分頁:同一頁開,用完按上一頁
    LINE_MSG = "在 LINE 裡有些功能受限（例如 AI 網站可能無法登入），建議改用手機的瀏覽器開啟",
    LINE_TIP = "LINE 內 AI 無法登入";   // 提示列用短句,390px 手機上一行、和按鈕同一列(長句留給「問 AI」選單)
  // 目前網址加 openExternalBrowser=1(LINE 看到會改用外部瀏覽器開),hash 保留
  function lineExtUrl() { var u = new URL(location.href); u.searchParams.set("openExternalBrowser", "1"); return u.href; }
  (function lineTip() {
    var el = document.getElementById("line-tip"), app = document.getElementById("app"), off = false;
    try { off = localStorage.getItem("stust_line_tip") === "off"; } catch (e) {}
    if (!IS_LINE || off || !el) return;
    el.innerHTML = ico("info") + '<span class="lt-t"><span class="lt-m">' + LINE_TIP + '</span><a class="lt-go" href="#">' + ico("ext") + " 用瀏覽器開啟</a></span>" +
      '<button class="lt-x" aria-label="關閉提示">' + ico("x") + "</button>";
    el.classList.remove("hidden"); app.classList.add("line-on");
    var go = el.querySelector(".lt-go"); go.href = lineExtUrl();
    go.addEventListener("click", function () { go.href = lineExtUrl(); });   // 切分頁用 replaceState 不會觸發 hashchange,按下當下再取一次
    window.addEventListener("hashchange", function () { go.href = lineExtUrl(); });
    el.querySelector(".lt-x").addEventListener("click", function () {
      el.classList.add("hidden"); app.classList.remove("line-on");
      try { localStorage.setItem("stust_line_tip", "off"); } catch (e) {}
    });
  })();
  // 私人對照的標籤可能自帶 emoji,顯示前拿掉(資料本身不動)
  // 和 ANCHOR_RE 一樣執行時才建:不支援 u 旗標的舊瀏覽器解析 /…/u 字面整支檔案會失敗;備援用代理對寫同一個範圍
  var NOEMO_RE; try { NOEMO_RE = new RegExp("[\\u{1F000}-\\u{1FAFF}\\u{2600}-\\u{27BF}\\u{2B00}-\\u{2BFF}\\u{FE0F}]\\s*", "gu"); } catch (e) { NOEMO_RE = /(?:\ud83c[\udc00-\udfff]|\ud83d[\udc00-\udfff]|\ud83e[\udc00-\udeff]|[\u2600-\u27bf\u2b00-\u2bff\ufe0f])\s*/g; }
  function noEmo(s) { return String(s).replace(NOEMO_RE, "").trim(); }
  function byId(id) { for (var i = 0; i < D.courses.length; i++) if (D.courses[i].id === id) return D.courses[i]; return null; }
  // 摘要殼的數量(首頁課卡):完整資料到了就直接數
  function cnt(c, k) { return c._stub ? +((c.counts || {})[k] || 0) : null; }
  var $ = function (s, r) { return (r || document).querySelector(s); };

  /* ---------- progress (localStorage) ---------- */
  // 進度用章號(s.step)當鍵,不用陣列位置:課程前面插一章(VIBRATION 第 0 章)時,已勾的章不會錯一格。
  // v2(12-10 公開版)是陣列位置;第一次讀 v3 時搬一次:位置照舊排法對回那一章(legStep),寫進 v3。v3 存在就是「搬過了」的旗標,v2 留著不動
  var PKEY = "stust_prog_v3", PKEY_V2 = "stust_prog_v2";
  function migrateProg() {
    var old = {}, out = {};
    try { old = JSON.parse(localStorage.getItem(PKEY_V2) || "{}") || {}; } catch (e) {}
    Object.keys(old).forEach(function (cid) {
      var c = byId(cid), o = old[cid] || {}; out[cid] = {};
      Object.keys(o).forEach(function (k) {
        if (!o[k] || !/^\d+$/.test(k)) return;
        var s = c && c.steps && c.steps[legStep(c, +k)];
        out[cid][s ? s.step : +k + 1] = 1;   // 沒有這門課的資料:舊版每門課都從第 1 章起排,位置 + 1 就是章號
      });
    });
    return out;
  }
  function allProg() {
    try {
      var raw = localStorage.getItem(PKEY);
      if (raw === null) { var m = migrateProg(); saveProg(m); return m; }
      return JSON.parse(raw) || {};
    } catch (e) { return {}; }
  }
  function saveProg(p) { try { localStorage.setItem(PKEY, JSON.stringify(p)); } catch (e) {} }
  function stepKey(cid, i) { var c = byId(cid), s = c && c.steps && c.steps[i]; return s ? String(s.step) : null; }
  function isDone(cid, i) { var p = allProg(), k = stepKey(cid, i); return k !== null && !!(p[cid] && p[cid][k]); }
  function setDone(cid, i, v) { var p = allProg(), k = stepKey(cid, i); if (k === null) return; p[cid] = p[cid] || {}; if (v) p[cid][k] = 1; else delete p[cid][k]; saveProg(p); }
  function courseProg(c) {
    var total = (c.steps && c.steps.length) || 0, p = allProg()[c.id] || {};
    var done = (c.steps || []).filter(function (s) { return p[s.step]; }).length;   // 只算現在還有的章
    return { done: done, total: total, pct: total ? Math.round(done / total * 100) : 0 };
  }

  /* ---------- 網址裡的章與筆記 ---------- */
  // 新網址用穩定代號:學習路徑/例題 /steps/ch<章號>、筆記 /notes/ch<標題的「NN ·」>(沒編號的用 n<位置>,第 0 篇總筆記仍是 0)。
  // 純數字是舊網址(12-10 公開版、LINE 裡分享過的):照當時的排法解讀。LEGACY 記哪些課之後在前面插了東西
  var LEGACY = { VIBRATION: { steps: 1, notes: 1, notesFrom: 1 } };   // 2026-12-14 加第 0 章:學習路徑每章後移 1;筆記第 1 篇起後移 1(第 0 篇總筆記不動)
  function clampI(n, len) { return Math.max(0, Math.min(n, (len || 1) - 1)); }
  function legStep(c, n) { var L = LEGACY[c.id]; return n + (L ? L.steps : 0); }
  function legNote(c, n) { var L = LEGACY[c.id]; return L && n >= L.notesFrom ? n + L.notes : n; }
  function stepTok(c, i) { var s = c.steps && c.steps[i]; return s ? "ch" + s.step : String(i); }
  function stepIdx(c, t) {
    var m = /^ch(\d+)$/.exec(t || ""), n = (c.steps || []).length;
    if (m) { for (var i = 0; i < n; i++) if (+c.steps[i].step === +m[1]) return i; return -1; }   // 找不到(steps/ch99、steps/n3):-1,呼叫端回 firstMain
    return /^\d+$/.test(t || "") ? clampI(legStep(c, +t), n) : -1;   // 舊網址的純數字照舊夾在範圍內
  }
  function noteNo(n) { var m = /^(\d+) ·/.exec((n && n.title) || ""); return m ? +m[1] : null; }
  function noteTok(c, i) {
    var k = noteNo(c.notes[i]);
    if (k !== null && c.notes.filter(function (n) { return noteNo(n) === k; }).length === 1) return "ch" + k;
    return "n" + i;   // 第 0 篇也用 n0(和 build 端 sitedata.note_tok 一致);舊網址 notes/0 由 noteIdx 照舊解讀
  }
  function noteIdx(c, t) {
    var m = /^(ch|n)?(\d+)$/.exec(t || ""), n = (c.notes || []).length;
    if (!m) return -1;
    if (m[1] === "n") return +m[2] < n ? +m[2] : -1;
    if (m[1] === "ch") { for (var i = 0; i < n; i++) if (noteNo(c.notes[i]) === +m[2]) return i; return -1; }   // 找不到:-1,呼叫端回第 0 篇總筆記
    return clampI(legNote(c, +m[2]), n);
  }
  function isTok(t) { return /^(?:ch|n)?\d+$/.test(t || ""); }
  // 資料裡的站內連結(build.py 的「下一章」)是用現在的位置算的:換成穩定代號,才不會被當成舊網址再位移一次
  function curLinks(html) {
    return html.replace(/href="#\/c\/([^/"]+)\/(steps|notes|probs)\/(\d+)(?=["/])/g, function (m, cid, t, n) {
      var c = byId(decodeURIComponent(cid)); if (!c) return m;
      if (t === "notes") return c.notes && c.notes[+n] ? 'href="#/c/' + cid + "/notes/" + noteTok(c, +n) : m;
      return c.steps && c.steps[+n] ? 'href="#/c/' + cid + "/" + t + "/" + stepTok(c, +n) : m;
    });
  }

  /* ---------- lightbox ---------- */
  var LB = { list: [], idx: 0 };
  var lb = document.getElementById("lightbox"), lbImg = document.createElement("img"), lbCap = document.getElementById("lb-cap");
  lbImg.id = "lb-img"; lbImg.alt = ""; lb.insertBefore(lbImg, document.getElementById("lb-next"));  // 開燈箱才設 src(HTML 裡不放沒有 src 的 <img>)
  var lbOpen = document.getElementById("lb-open"); lbOpen.innerHTML = ico("ext") + "開原圖";   // 新分頁看原尺寸(手機燈箱裡的相圖小字看不清)
  function lbShow() { var it = LB.list[LB.idx]; if (!it) return; var n = LB.list.length; lb.classList.toggle("single", n < 2);
    lbImg.src = it.url; lbImg.alt = it.alt || it.caption || ""; lbOpen.href = it.url;
    lbCap.textContent = [it.caption, ((it.src || "") + (it.page ? " p." + it.page : "")).trim()].filter(Boolean).join(" — ") + (n > 1 ? "  (" + (LB.idx + 1) + "/" + n + ")" : "");   // 空的部分不留破折號,單張不顯示 (1/1)
  }
  // 燈箱、手機選單開著時鎖住背景捲動:只鎖 html(style.css)。以前連 body 一起 overflow:hidden,body 是 height:100%,
  // 等於變成一個畫面高的裁切框,背景頁會跳回最頂端(iOS / LINE 關掉後不一定捲得回去)。開的時候記下位置,關的時候位置不對就捲回去
  var LOCKY = {};
  function pageLock(cls, on) {
    var h = document.documentElement; if (on === h.classList.contains(cls)) return;
    if (on) { LOCKY[cls] = window.scrollY; h.classList.add(cls); return; }
    h.classList.remove(cls); var y = LOCKY[cls]; LOCKY[cls] = null;
    if (y != null && Math.abs(window.scrollY - y) > 1) window.scrollTo(window.scrollX, y);
  }
  // 開燈箱時 pushState 一筆 {lb:1, y}:手機返回鍵(popstate)先關燈箱,不換背景頁;用按鈕 / Esc 關的就 history.back() 把那一筆退掉。
  // history.back() 是非同步的:退回進行中(LB.backing)又打開燈箱,要等那次 popstate 到了才再 push,不然那次 popstate 會把新開的燈箱關掉
  function lbPush() { try { history.pushState({ lb: 1, y: window.scrollY }, "", location.href); LB.pushed = true; } catch (e) {} }
  function openLB(list, idx, back) {
    LB.list = list; LB.idx = idx; LB.back = back || document.activeElement; lb.classList.remove("hidden"); pageLock("lb-lock", true); lbShow(); document.getElementById("lb-close").focus({ preventScroll: true });
    if (LB.backing) LB.repush = true; else if (!LB.pushed && history.pushState) lbPush();
  }
  function closeLB(fromHistory) {
    if (lb.classList.contains("hidden")) return;
    lb.classList.add("hidden"); lbImg.removeAttribute("src"); LB.repush = false;
    if (LB.back && LB.back.focus) LB.back.focus({ preventScroll: true }); LB.back = null;   // 焦點還給點開燈箱的元素(不捲動,位置由 pageLock 還原)
    pageLock("lb-lock", false);
    if (LB.pushed) { LB.pushed = false; if (!fromHistory && history.state && history.state.lb) { LB.backing = true; history.back(); } }
  }
  // 記住「現在停在哪一筆」(state + 網址):popstate 時才知道剛剛離開的是哪一筆。
  // pushState / replaceState 包一層,換分頁、換篇、捲動標記改網址後也跟著更新,不會拿舊的值去判斷
  function lbMark() { LB.prevState = history.state; LB.prevHref = location.href; }
  ["pushState", "replaceState"].forEach(function (k) {
    var f = history[k]; if (!f) return;
    history[k] = function () { var r = f.apply(history, arguments); lbMark(); return r; };
  });
  function lbPop(e) {
    var st = e.state || {}, prev = LB.prevState || {}, prevHref = LB.prevHref;
    lbMark();
    // 剛剛離開的是重新整理留下的那一筆({lbStale}),落在同一個網址(原本那一筆):同學看起來「按返回沒反應」,幫他多退一次
    if (!LB.backing && prev.lbStale && !st.lb && lb.classList.contains("hidden") && location.href === prevHref) { history.back(); return; }
    if (LB.backing) {   // 自己 history.back() 的那一次:不做事;退回途中又開了燈箱就補 push
      LB.backing = false;
      if (LB.repush && !lb.classList.contains("hidden")) { LB.repush = false; lbPush(); }
      return;
    }
    if (!lb.classList.contains("hidden")) { closeLB(true); return; }   // 燈箱開著按返回:只關燈箱
    if (st.lb) {   // 停在沒有燈箱的 {lb} 那一筆(燈箱開著時換了 hash 後按返回、或用返回關掉後按前進):再退一筆,回原頁原位置
      LB.skipY = st.y; LB.pushed = false; history.back(); return;
    }
    if (LB.skipY != null) {   // 跳過那一筆後落地:等原頁畫完再捲回開燈箱時的位置
      var y = LB.skipY; LB.skipY = null;
      requestAnimationFrame(function () { window.scrollTo(0, y); setTimeout(function () { if (Math.abs(window.scrollY - y) > 1) window.scrollTo(0, y); }, 400); });
    }
  }
  window.addEventListener("popstate", lbPop);
  // 重新整理時停在開燈箱推的那一筆({lb},燈箱已經沒開):載入時不自動導航(只有一筆紀錄時 back() 沒反應、也不會有 popstate),
  // 把那一筆改記成 {lbStale};之後真的從這一筆退出、落在同一個網址時,lbPop 才幫他多退一次
  if (history.state && history.state.lb) { try { history.replaceState({ lbStale: 1 }, "", location.href); } catch (e) {} } else lbMark();
  window.addEventListener("hashchange", lbMark);
  window.addEventListener("pageshow", function (e) { if (e.persisted) lbMark(); });   // 從 bfcache 回來(LINE 內建瀏覽器開外連再返回):記住的那一筆重新對齊
  window.addEventListener("hashchange", function () { closeLB(true); });   // 燈箱開著時換頁:先關掉;留下的 {lb} 那一筆在返回時由 lbPop 跳過
  function lbStep(d) { if (!LB.list.length) return; LB.idx = (LB.idx + d + LB.list.length) % LB.list.length; lbShow(); }
  document.getElementById("lb-close").onclick = function () { closeLB(); };   // 不能直接給 closeLB:click 事件會被當成 fromHistory
  document.getElementById("lb-prev").onclick = function () { lbStep(-1); };
  document.getElementById("lb-next").onclick = function () { lbStep(1); };
  lb.addEventListener("click", function (e) { if (e.target === lb) closeLB(); });
  // 手機左右滑換張:水平移動超過 50px、而且比垂直移動多
  (function lbSwipe() {
    var x0 = null, y0 = 0;
    lb.addEventListener("touchstart", function (e) { if (e.touches.length === 1) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; } else x0 = null; }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      if (x0 === null || !e.changedTouches.length) return;
      if (window.visualViewport && window.visualViewport.scale > 1.01) { x0 = null; return; }   // 捏放大後左右拖是在看細節,不換張
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) lbStep(dx < 0 ? 1 : -1);
    }, { passive: true });
  })();
  document.addEventListener("keydown", function (e) {
    if (lb.classList.contains("hidden")) return;
    if (e.key === "Tab") {   // focus trap:Tab / Shift+Tab 只在燈箱的按鈕間循環
      var fs = [].filter.call(lb.querySelectorAll("button, a[href]"), function (x) { return x.getClientRects().length > 0; });
      var i = fs.indexOf(document.activeElement);
      e.preventDefault(); if (fs.length) fs[(i < 0 ? 0 : i + (e.shiftKey ? fs.length - 1 : 1)) % fs.length].focus();
      return;
    }
    if (e.key === "Escape") { closeLB(); e.stopImmediatePropagation(); }   // 只關燈箱,AI 助教面板留著
    else if (e.key === "ArrowLeft") { e.preventDefault(); lbStep(-1); } else if (e.key === "ArrowRight") { e.preventDefault(); lbStep(1); }   // 不讓背景頁跟著左右捲
  });

  /* ---------- 講義原圖(MIT 單元段落、分步筆記共用):有 anchor 的圖插在引用它的那一行正下方,點開燈箱 ---------- */
  function figWhere(f) { return (f.src || f.doc || "") + (f.page ? " p." + f.page : ""); }
  function figData(f) {   // 燈箱用的資料:放在縮圖按鈕或隱藏的 .ufig-i 上
    var cap = f.caption || figWhere(f);
    return 'data-url="' + attr(f.url || f.img) + '" data-cap="' + attr(cap + (f.credit ? " · " + f.credit : "")) + '" data-alt="' + attr(f.alt || cap) + '" data-src="' + attr(f.src || f.doc || "") + '" data-page="' + attr(f.page || "") + '"';
  }
  // 一張縮圖:一律用小圖(urlSm)、不給 srcset(DPR 3 會選大圖);大圖(url)只在點開燈箱時才載入
  function isTallFig(f) { return +f.h > 1.18 * +f.w; }
  // 圖列的 class(取代 style.css 的 :has(),舊瀏覽器也排得對):一張 → ufig-row-1(單欄置中);有直圖 → ufig-row-tall(單欄、直圖一個畫面)
  // 欄數也由張數決定(桌機):2、4 張 → 兩欄(4 張排 2×2,不會 3+1 落單);3 張以上其他 → 三欄,落單的最後一張自己一列置中(style.css)
  function figRowCls(figs) {
    var n = figs.length;
    return (n === 1 ? " ufig-row-1" : n === 2 || n === 4 ? " ufig-row-c2" : " ufig-row-c3") + (figs.some(isTallFig) ? " ufig-row-tall" : "");
  }
  function figHtml(f) {
    var cap = f.caption || figWhere(f), url = f.url || f.img, wh = figWhere(f);
    var cr = f.credit ? '<span class="ufig-cr">' + (f.href ? '<a href="' + attr(f.href) + '" target="_blank" rel="noopener">' + esc(f.credit) + EXT + "</a>" : esc(f.credit)) + "</span>" : "";
    // 原圖比寬高 1.18 倍以上(直的密集表格,如 u10 p.5 振動標準表 1277×1535 = 1.20):桌機佔一整列、最高一個畫面,兩張並排字會小到讀不出來(style.css .ufig-tall);
    // 只是略高的(u11 p.11 頻譜圖 1280×1492 = 1.17)照一般圖並排,不放大到超過一個螢幕
    // --ar(寬/高):style.css 用它算圖框寬,圖高剛好一個畫面;不靠縮到內容寬(延遲載入的圖還沒有大小,會縮成 26px)
    var tall = isTallFig(f);
    var ar = +f.w && +f.h ? ' style="--ar:' + (+f.w / +f.h).toFixed(4) + '"' : "";   // 直圖和落單那張的圖框寬都用它算
    return '<figure class="ufig' + (tall ? " ufig-tall" : "") + '"' + ar + '><button type="button" class="ufig-b ufig-i" aria-haspopup="dialog" ' + figData(f) + ">" +
      '<img src="' + attr(f.urlSm || url) + '" width="' + (+(f.urlSm ? f.wSm : f.w) || +f.w || "") + '" height="' + (+(f.urlSm ? f.hSm : f.h) || +f.h || "") + '" alt="' + attr(f.alt || cap) + '" loading="lazy">' +
      '<span class="ufig-z" aria-hidden="true">' + ico("zoom-in") + '</span><span class="sr-only">（放大）</span></button>' +
      "<figcaption>" + esc(cap) + (cap !== wh && wh ? '<span class="ufig-w">' + esc(wh) + "</span>" : "") + cr + "</figcaption></figure>";
  }
  // 12-04 使用者:圖要跟在「文字提到它的那一行」後面。f.anchor = 引用句裡的一小段純文字;找最內層含這段字的段落 / 清單項 / 標題,
  // 圖插在它正下方(清單項就放在項目裡;表格就放在表格後面)。同一句的幾張排成一列(桌機並排、手機上下)。找不到的回到 rest
  // 圖要插在哪:回 [參考節點, "after" | "before"](參考節點不會因為插了圖而改變,同一處的幾張才會排進同一列;"before" 參考是 null = 放在 li 最後)
  // 表格裡的引用 → 整張表後面;引用句以「：」結尾、下面緊接表格 / 清單 / 程式碼(li 就看它所在清單的下一個) → 插在那一塊後面,不卡在冒號和表格中間;
  // li 裡有子清單 → 插在第一個子清單前面;其他 → 緊接在那一段後面
  function figSpot(hit) {
    var t = hit.closest("table"); if (t) return [t.closest(".utable-w") || t, "after"];
    if (hit.tagName === "DD" || hit.tagName === "DT") {   // dl 底下只能放 dt / dd:圖放在 dd 裡面最後(命中 dt 就放進它後面的 dd)
      var dd = hit.tagName === "DT" && hit.nextElementSibling && hit.nextElementSibling.tagName === "DD" ? hit.nextElementSibling : hit; return [dd, "append"];
    }
    var sub = hit.tagName === "LI" ? [].filter.call(hit.children, function (x) { return x.tagName === "UL" || x.tagName === "OL"; })[0] : null;
    if (/[：:]\s*$/.test(ownText(hit))) {   // 只看自己的字(不含子清單),子清單末項以冒號結尾不會誤觸發
      if (sub) return [sub, "after"];   // 「條件：」接子清單:圖放在子清單後面
      // li 只有是清單最後一項時,才往清單後面找;不然圖會被丟到整個清單(和後面的表格)之後
      var base = hit.tagName === "LI" ? (hit === hit.parentNode.lastElementChild ? hit.parentNode : null) : hit, nx = base && base.nextElementSibling, last = null;
      if (nx && (/^(TABLE|UL|OL|PRE)$/.test(nx.tagName) || nx.classList.contains("utable-w"))) return [nx, "after"];
      // 冒號後面是獨立公式(只有 $$…$$ / \[…\] 的段落,可能連著幾個):圖放在公式後面
      while (nx && nx.tagName === "P" && /^\s*(\$\$[\s\S]*\$\$|\\\[[\s\S]*\\\])\s*$/.test(nx.textContent)) { last = nx; nx = nx.nextElementSibling; }
      if (last) return [last, "after"];
    }
    if (hit.tagName === "LI") return sub ? [sub, "before"] : [hit, "append"];
    return [hit, "after"];
  }
  function ownText(el) { return [].map.call(el.childNodes, function (x) { return x.nodeType === 1 && (x.tagName === "UL" || x.tagName === "OL") ? "" : x.textContent; }).join(""); }
  function placeFigs(html, imgs) {
    var anc = imgs.filter(function (f) { return f.anchor; });
    if (!anc.length) return { html: html, rest: imgs, placed: 0 };
    var box = document.createElement("div"); box.innerHTML = html;
    var norm = function (x) { return String(x).replace(/\s+/g, ""); }, rows = [], rest = [], placed = 0;
    var els = [].slice.call(box.querySelectorAll("p, li, h1, h2, h3, h4, h5, h6, td, th, dd, dt, blockquote, summary"));   // 跟 units.py 的 anchor 判斷一致
    imgs.forEach(function (f) {
      if (!f.anchor) { rest.push(f); return; }
      var a = norm(f.anchor), hit = els.filter(function (e) { return norm(e.textContent).indexOf(a) >= 0; });
      hit = hit.filter(function (e) { return !hit.some(function (o) { return o !== e && e.contains(o); }); })[0];   // 最內層
      if (!hit) { rest.push(f); return; }
      var sp = figSpot(hit), row = null;
      var rr = null; rows.forEach(function (r) { if (r.ref === sp[0] && r.mode === sp[1]) { row = r.el; rr = r; } });
      if (!row) {
        row = document.createElement("div"); row.className = "ufig-row";
        if (sp[1] === "append") sp[0].appendChild(row); else sp[0].parentNode.insertBefore(row, sp[1] === "after" ? sp[0].nextSibling : sp[0]);
        rows.push(rr = { ref: sp[0], mode: sp[1], el: row, figs: [] });
      }
      rr.figs.push(f);
      row.insertAdjacentHTML("beforeend", figHtml(f)); placed++;
    });
    rows.forEach(function (r) { r.el.className = "ufig-row" + figRowCls(r.figs); });
    return { html: box.innerHTML, rest: rest, placed: placed };
  }
  // 收合的 <details> 裡(summary 以外)看不到:Firefox 這種內容的 getClientRects 不一定是空的,要自己往上找
  function inClosedDetails(x) {
    for (var d = x.closest("details"); d; d = d.parentElement && d.parentElement.closest("details")) {
      var sm = d.querySelector(":scope > summary"); if (!d.open && !(sm && sm.contains(x))) return true;
    }
    return false;
  }
  // 點講義原圖(或「另有 N 張」):整頁看得到的區塊裡的原圖排成一組放大(收合、隱藏的區塊不算;只給連結的不算),左右鍵 / 左右滑換張,關掉焦點回到按下的那顆
  document.addEventListener("click", function (e) {
    var bt = e.target.closest && e.target.closest(".ufig-b, .ufig-more-b"); if (!bt) return;
    // 看得到的才排進來:收合的 details、隱藏的區塊裡的圖不算;右欄收起來的(hidden 的 .ufig-i)看它所在的圖欄
    var all = [].filter.call(document.querySelectorAll("#main .ufig-i"), function (x) { var k = x.hidden ? x.closest(".ufigs") : x; return k && k.getClientRects().length > 0 && !inClosedDetails(k); });
    var start = bt.classList.contains("ufig-more-b") ? all.indexOf(bt.closest(".ufigs").querySelectorAll(".ufig-i")[+bt.dataset.k]) : all.indexOf(bt);
    openLB(all.map(function (x) { return { url: x.dataset.url, caption: x.dataset.cap, alt: x.dataset.alt, src: x.dataset.src, page: x.dataset.page }; }), Math.max(0, start), bt);
  });
  // 分步筆記內文:筆記有 figs 就照 anchor 插圖;找不到位置(或沒有 anchor)的放在筆記最後一列
  // 筆記內文的表格也跟單元頁一樣用 mdCards:手機排成卡片,不必左右滑(12-09 巡檢:筆記 09「不平衡類型」第 4 欄被切)
  function noteMd(n) {
    var imgs = ((n && n.figs) || []).filter(function (f) { return f && !f.linkOnly && (f.url || f.img); }), h = mdCards(md((n && n.content) || ""), true);   // 筆記:小表保留原表(mdCards keepSmall)
    if (!imgs.length) return h;
    var pl = placeFigs(h, imgs);
    return pl.html + (pl.rest.length ? '<div class="ufig-row' + figRowCls(pl.rest) + '">' + pl.rest.map(figHtml).join("") + "</div>" : "");
  }

  /* ---------- sidebar ---------- */
  function renderNav() {
    nav.innerHTML = D.courses.map(function (c) {
      var pr = courseProg(c), tag = pr.total ? '<span class="mini-prog">' + pr.pct + "%</span>" : "";
      return '<a class="cnav" href="#/c/' + encodeURIComponent(c.id) + '" data-id="' + attr(c.id) + '"><span class="dot s-' + c.status + '"></span>' + esc(c.title) + tag + "</a>";
    }).join("");
  }
  function highlight() {
    var m = location.hash.match(/^#\/c\/([^/]+)/), id = m ? decodeURIComponent(m[1]) : null;
    [].forEach.call(document.querySelectorAll(".cnav"), function (a) { a.classList.toggle("active", a.dataset.id === id); });
  }

  /* 手機:選單鈕開關側欄抽屜 */
  var sidebar = document.getElementById("sidebar"), menuBtn = document.getElementById("menu-btn"), searchBtn = document.getElementById("search-btn");
  // 選單抽屜開著:半透明遮罩蓋住頁面、背景不能捲;搜尋模式不遮(結果顯示在主內容)
  var lineTip = document.getElementById("line-tip");
  var mask = document.createElement("div"); mask.id = "drawer-mask"; mask.className = "hidden"; document.body.appendChild(mask);
  function setMenu(open, searching) {
    var m = !!(open && !searching);
    if (m) pageLock("menu-lock", true);   // 先記位置再展開抽屜(抽屜撐高頂列,捲動錨點會把 scrollY 往下推)
    sidebar.classList.toggle("open", open); sidebar.classList.toggle("searchmode", !!(open && searching));
    menuBtn.setAttribute("aria-expanded", open && !searching); searchBtn.setAttribute("aria-expanded", !!(open && searching));
    mask.classList.toggle("hidden", !m); if (!m) pageLock("menu-lock", false);
    main.inert = m; lineTip.inert = m;     // 選單抽屜開著:Tab 不會跑到背後的頁面與 LINE 提示列
    if (open && T.open) tutorShow(false);  // AI 面板(z-index 較高)會蓋住抽屜,先收起
  }
  mask.addEventListener("click", function () { setMenu(false); menuBtn.focus(); });
  // 抽屜開著時視窗變寬(旋轉平板):桌機版沒有選單鈕,要先關掉,不然 main 一直是 inert
  var narrow = matchMedia("(max-width:820px)"), onNarrow = function (e) { if (!e.matches) setMenu(false); };
  if (narrow.addEventListener) narrow.addEventListener("change", onNarrow); else narrow.addListener(onNarrow);
  document.addEventListener("keydown", function (e) {   // Esc 關抽屜,焦點回到打開它的鈕
    if (e.key !== "Escape" || !sidebar.classList.contains("open") || !matchMedia("(max-width:820px)").matches) return;
    var s = searchOpen(); setMenu(false); (s ? searchBtn : menuBtn).focus();
  });
  function searchOpen() { return sidebar.classList.contains("open") && sidebar.classList.contains("searchmode"); }
  menuBtn.addEventListener("click", function () { setMenu(!sidebar.classList.contains("open") || searchOpen()); });
  // 手機頂部列的搜尋鈕:打開抽屜但只留搜尋框;再按一下關閉
  searchBtn.addEventListener("click", function () { if (searchOpen()) { search.blur(); setMenu(false); } else { setMenu(true, true); search.focus(); } });

  /* ---------- routing ---------- */
  function route() { setMenu(false); render(); }
  // 分頁標題「頁名 · 課名 · stustclass」:LINE 分享、瀏覽紀錄、分頁列分得出是哪一頁
  var TITLE0 = document.title;
  function setTitle(parts) { parts = (parts || []).filter(Boolean); document.title = parts.length ? parts.concat("stustclass").join(" · ") : TITLE0; }
  // 麵包屑:<nav aria-label="麵包屑">,分隔用 chevron 圖示(課名本身有「/」);items = [[href 或 null, 已跳脫的文字], …],最後一項是目前頁
  function crumbHtml(items) {
    var sep = '<span class="crumb-sep" aria-hidden="true">' + ico("chev-r") + "</span>";
    return '<nav class="crumb" aria-label="麵包屑"><a href="#/">首頁</a>' + items.map(function (x, i) {
      return sep + (i === items.length - 1 ? '<span aria-current="page">' + x[1] + "</span>" : '<a href="' + x[0] + '">' + x[1] + "</a>");
    }).join("") + "</nav>";
  }
  // 網址裡壞掉的 % 編碼(例如 #/c/x/%E0%A4):decodeURIComponent 會丟例外,tutorSync / highlight / renderCourse 都會用到
  function hashOK() { try { decodeURIComponent(location.hash); return true; } catch (e) { return false; } }
  function render() {  // 重畫目前網址的頁面(不動抽屜;搜尋字數不足時用它還原)
    inSearch = false; searchWait = false; slowClear();
    if (!hashOK()) history.replaceState(null, "", "#/");
    document.documentElement.classList.toggle("d1", isD1(location.hash));
    var sm = location.hash.match(/^#\/search\/(.*)$/);   // 搜尋結果頁:上一頁回來時把字填回搜尋框再搜一次
    if (sm) {
      var sq = decodeURIComponent(sm[1]).trim();
      if (canSearch(searchQuery(trimPunct(sq)))) { tutorSync(); search.value = sq; doSearch(); return; }
      history.replaceState(null, "", "#/");
    }
    // 這門課還只有摘要:先載 data/<課>.js(和 PI 資料庫),到了再畫;中途換頁就不畫舊的那頁
    var lm = location.hash.match(/^#\/c\/([^/]+)/), lc = lm && byId(decodeURIComponent(lm[1]));
    if (lc && lc._stub) {
      var want = location.hash, gen = ++loadGen;   // gen:重試(render 再跑一次)之後,舊那次的成功 / 失敗都不算
      setTitle([lc.title]);
      // 不在這裡預載 MathJax:慢網路下它(約 660 KB gzip)會和課程檔搶頻寬,內容晚出現;第一次排到公式時才下載(typeset → whenMJ → mjLoad)
      main.innerHTML = '<p class="boot" role="status">' + esc(lc.title) + "：課程資料下載中…</p>";
      highlight(); tutorIdle();   // 助教鈕不沿用上一頁;載完 render() → tutorSync() 再顯示
      // 連線卡住(onload/onerror 都不來)時 15 秒給重試;重試先丟掉卡住的那次,換網址 ?r=N 重抓
      slowArm(function () { return location.hash === want && lc._stub; }, function () { resetLoads(lc); render(); });
      // 成功:不管是哪一次(重試後,被移除的舊 script 仍可能先 onload 把資料併進來),網址還是這頁就重畫;失敗才看是不是最新這次
      ensureCourse(lc).then(function () { if (location.hash === want) render(); }, function () {
        if (gen === loadGen && lc._stub && location.hash === want) { slowClear(); uLoadFail(main, "課程資料沒有下載成功", render); }
      });
      return;
    }
    tutorSync();
    var um = location.hash.match(/^#\/c\/([^/]+)\/u\/(\d+)(?:\/([\w.-]+))?/), uc = um && byId(decodeURIComponent(um[1]));
    if (uc) { renderUnit(uc, parseInt(um[2], 10), um[3] || ""); highlight(); return; }   // MIT 式單元頁
    var rm = location.hash.match(/^#\/c\/([^/]+)\/review\/(\d+)/), rc = rm && byId(decodeURIComponent(rm[1]));
    if (rc) { renderReview(rc, parseInt(rm[2], 10)); highlight(); return; }   // 練習卷
    // #/c/<課>/<分頁>/<數字 或 題目 id>/<數字>;第 3 段不是數字就當題目 id(例題深連結)
    var m = location.hash.match(/^#\/c\/([^/]+)(?:\/(\w+))?(?:\/([^/]+))?(?:\/(\d+))?/);
    var a3 = m && m[3] ? decodeURIComponent(m[3]) : "", num = isTok(a3), rc2 = m && byId(decodeURIComponent(m[1])), t2 = m && (m[2] || "steps");
    // 章、筆記的代號換成現在的位置(chN 穩定代號;純數字是舊網址,照舊排法對)
    var ai = !num ? 0 : rc2 && (t2 === "steps" || t2 === "probs") ? stepIdx(rc2, a3) : rc2 && t2 === "notes" ? noteIdx(rc2, a3) : parseInt(a3.replace(/^\D+/, ""), 10);
    // 不存在的章/筆記代號:網址改回分頁本身(學習路徑展開 firstMain、停在頂端;筆記開第 0 篇總筆記;例題不定位),不開很長的第 0 章
    if (ai < 0) { history.replaceState(null, "", "#/c/" + encodeURIComponent(rc2.id) + "/" + t2); ai = 0; num = false; a3 = ""; }
    if (m) renderCourse(decodeURIComponent(m[1]), t2, ai, m[4] ? parseInt(m[4], 10) : null, num ? null : a3 || null);
    else renderHome();
    highlight();
  }

  var LOGO = (document.querySelector(".brand .logo") || {}).outerHTML || "";  // 與側欄同一份 SVG

  /* ---------- D1 工程製圖(第一步:首頁、振動學習路徑、學習站 5-1;其他頁 html 沒有 d1,樣子不變) ---------- */
  function isD1(h) { return !h || h === "#" || h === "#/" || /^#\/c\/VIBRATION(?:\/steps(?:\/[^/]*)?)?\/?$/.test(h); }
  var CCODE = { VIBRATION: "VIB", "Nano-positioning": "NPS", PHYSICAL: "PMT", NANOMATERIALS: "XRD", SEMINAR_ETHICS: "ETH", MECHATRONICS_PLC: "PLC" };
  function ccode(c) { return CCODE[c.id] || String(c.id).slice(0, 3).toUpperCase(); }
  // 閱讀紀錄(首頁「你在第幾站」):使用者自己打開(或用網址指定)某一章時記下課與章號;只存這台裝置
  var LKEY = "stust_last";
  function lastGet() { try { var o = JSON.parse(lsGet(LKEY) || "null"); return o && byId(o.cid) ? o : null; } catch (e) { return null; } }
  function lastSet(c, i) { var s = c.steps && c.steps[i]; if (s) lsSet(LKEY, JSON.stringify({ cid: c.id, step: s.step, at: Date.now() })); }
  // 學習站(lab/)上次做到的課:lab.js 存在 stust_lab_v1.last
  function labLast() { try { var o = JSON.parse(lsGet("stust_lab_v1") || "null"); return o && o.last && /^#\/ch\/\d+\/l\/\d+$/.test(o.last.href) ? o.last : null; } catch (e) { return null; } }
  function stationHtml() {
    var L = lastGet(), c = L ? byId(L.cid) : byId("VIBRATION") || D.courses[0], i = -1, ll = labLast();
    if (!c || !c.steps || !c.steps.length) return "";
    if (L) c.steps.forEach(function (s, k) { if (+s.step === +L.step) i = k; });
    var fresh = i < 0; if (fresh) i = firstMain(c);
    var s = c.steps[i], p = allProg()[c.id] || {}, pr = courseProg(c);
    var line = '<ol class="st-line" aria-label="' + attr(c.title) + "：共 " + c.steps.length + " 章，完成 " + pr.done + ' 章">' + c.steps.map(function (x, k) {
      return '<li class="' + (k === i ? "now" : p[x.step] ? "done" : "") + '" title="第 ' + x.step + " 章 " + attr(x.title) + '"><span></span></li>';
    }).join("") + "</ol>";
    var href = "#/c/" + encodeURIComponent(c.id) + "/steps/" + stepTok(c, i);
    return '<section class="d1-station" aria-labelledby="st-h"><div><h2 id="st-h">' + (fresh ? "從這裡開始" : "你在") + "</h2>" +
      '<p class="st-where">' + esc(c.title) + " 第 " + s.step + " 章（第 " + (i + 1) + " 站／共 " + c.steps.length + ' 站）<small>' + esc(s.title) + "</small></p>" + line +
      '<p class="st-meta">' + (fresh ? "還沒有閱讀紀錄：打開任何一章，這裡就會記住你讀到哪。" : "已完成 " + pr.done + " / " + pr.total + " 章（在每章的「完成」打勾）。紀錄只存在這台裝置。") + "</p></div>" +
      '<div class="st-acts"><a class="st-go" href="' + href + '">' + (fresh ? "開始讀" : "繼續讀") + " " + ico("arr-r") + "</a>" +
      (ll && c.id === "VIBRATION" ? '<a class="st-go ghost" href="lab/' + attr(ll.href) + '">互動練習：接著上次</a>' : "") + "</div></section>";
  }
  // MathJax 排好的 SVG:M、K、C(含 C_c、K_r 的主體,不含下標)和後面接 ( 的 f 標上 data-sym,CSS 依 D4 固定上色
  var SYMC = { "1D440": "M", "1D43E": "K", "1D436": "C", "1D453": "f" };
  function capNb(e) {   // 旁邊緊接一個大寫字母(斜體 1D434–1D44D 或正體 41–5A)的 mi
    var u = e && e.getAttribute && e.getAttribute("data-mml-node") === "mi" && e.querySelectorAll("use").length === 1 && e.querySelector("use"), c = u && parseInt(u.getAttribute("data-c"), 16);
    return !!c && ((c >= 0x1D434 && c <= 0x1D44D) || (c >= 0x41 && c <= 0x5A));
  }
  function capSide(g, dir) {   // 往左/右找相鄰的字:跳過 \! 這種 mspace;鄰居是 A_r 這種 msub 就看它的主體(M\!A_r 是一個符號)
    var e = g[dir];
    while (e && e.getAttribute && (e.getAttribute("data-mml-node") === "mspace" || (e.getAttribute("data-mml-node") === "mstyle" && !e.querySelector("use")))) e = e[dir];   // \! 排出來是空的 mstyle
    if (e && e.getAttribute && /^(msub|msup|msubsup)$/.test(e.getAttribute("data-mml-node") || "")) e = e.firstElementChild;
    return capNb(e);
  }
  var SYM_OFF = { VIBRATION: { 13: 1 } };   // 這些章的 M/K/C 不是質量/剛性/阻尼,不上色也不顯示圖例
  function symOff(c, s) { return !!(SYM_OFF[c.id] && s && SYM_OFF[c.id][s.step]); }
  // 「a=…,\quad b=…」這種頂層用逗號串起來的多式,切成幾段(手機排不下時換行);括號、\begin…\end 裡面不切
  function texParts(t) {
    var out = [], d = 0, env = 0, st = 0, re = /\\(begin|end|left|right)\b|[{}]|,\s*(\\quad|\\qquad|\\ )\s*/g, m;
    while ((m = re.exec(t))) {
      if (m[1] === "begin" || m[1] === "left") env++; else if (m[1] === "end" || m[1] === "right") env--;
      else if (m[0] === "{") d++; else if (m[0] === "}") d--;
      else if (m[2] && !d && !env) { out.push({ t: t.slice(st, m.index) + ",", sep: m[2] }); st = m.index + m[0].length; }
    }
    out.push({ t: t.slice(st), sep: "" });
    return out.filter(function (x) { return x.t.replace(/[\s,]/g, ""); });
  }
  function symColor(root) {
    if (!root || !document.documentElement.classList.contains("d1")) return;
    [].forEach.call(root.querySelectorAll('mjx-container g[data-mml-node="mi"]'), function (g) {
      var u = g.querySelector("use"), k = u && SYMC[u.getAttribute("data-c")];
      if (!k || g.querySelectorAll("use").length !== 1) return;
      if (g.closest("[data-nosym]")) return;   // 這一章的 M、K、C 是別的意思(第 13 章峰度 K、電容 C…)
      for (var e = g; e.parentNode && e.parentNode !== root && e.parentNode.getAttribute; e = e.parentNode) {   // 下標、上標裡(像 ω_K、M_{C1})不上色:往上逐層看
        if (/^(msub|msup|msubsup)$/.test(e.parentNode.getAttribute("data-mml-node") || "") && e.parentNode.firstElementChild !== e) return;
        if (e.parentNode.tagName === "mjx-container" || e.parentNode.tagName === "MJX-CONTAINER") break;
      }
      var inFrac = g.parentNode && g.parentNode.getAttribute && g.parentNode.getAttribute("data-mml-node") === "mfrac";   // C/C_c、K/M:分子分母不是「相鄰的字」
      if (!inFrac && (capSide(g, "previousElementSibling") || capSide(g, "nextElementSibling"))) return;   // CF(峰值因子)、M\!A_r 這種大寫縮寫不是質量/阻尼
      if (k === "f") {   // 只有外力 f(t) 上色;f(\theta)、f(0) 這種一般函數不上色
        var n = g.nextElementSibling, a = n && n.nextElementSibling, b = a && a.nextElementSibling;
        if (!n || n.getAttribute("data-mml-node") !== "mo" || !n.querySelector('use[data-c="28"]')) return;
        if (!a || a.getAttribute("data-mml-node") !== "mi" || a.querySelectorAll("use").length !== 1 || !a.querySelector('use[data-c="1D461"]')) return;
        if (!b || b.getAttribute("data-mml-node") !== "mo" || !b.querySelector('use[data-c="29"], use[data-c="2212"]')) return;   // f(t)、卷積的 f(t−τ)
      }
      g.setAttribute("data-sym", k);
    });
  }
  // 筆記:「## 2-1. 標題」的節號變圖號框;「### 白話」「### 專業說法」和後面到下一個標題的段落包成框
  function d1Note(body) {
    if (!body || !document.documentElement.classList.contains("d1")) return;
    [].forEach.call(body.querySelectorAll("h2"), function (h) {
      var m = /^(\d+-\d+)\.\s*/.exec(h.textContent);
      if (m && h.firstChild && h.firstChild.nodeType === 3 && h.firstChild.nodeValue.indexOf(m[0]) === 0) {
        h.firstChild.nodeValue = h.firstChild.nodeValue.slice(m[0].length);
        var sp = document.createElement("span"); sp.className = "secno"; sp.textContent = m[1]; h.insertBefore(sp, h.firstChild);
      }
    });
    [].forEach.call(body.querySelectorAll("h3"), function (h) {
      var t = h.textContent.trim(), kind = /^白話/.test(t) ? "plain" : /^專業說法/.test(t) ? "pro" : "";
      if (!kind || h.parentNode.classList.contains("d1-box")) return;
      var box = document.createElement("div"); box.className = "d1-box " + kind;
      h.parentNode.insertBefore(box, h);
      var n = h; while (n && !(n !== h && /^H[1-3]$/.test(n.nodeName))) { var nx = n.nextSibling; box.appendChild(n); n = nx; }
    });
  }
  function renderHome() {
    if (!D.courses.length) {   // data.js 沒載到(逾時或被擋):跟 index.html 的 15 秒提示同一段訊息
      if (window.stustBootFail) window.stustBootFail(); else main.innerHTML = '<div class="boot-fail" role="alert"><h2>載入失敗</h2><p>請重新整理。</p></div>';
      return;
    }
    setTitle([]);
    main.innerHTML =
      '<header class="chead"><p class="d1-sheet d1-lbl">SHEET 00 · 圖紙目錄 · 六門課</p><h1 class="home-h1"><span class="hk">' + LOGO + 'st</span>ust<b>class</b> 互動學習網站</h1><p class="sub home-sub"><span class="hs">' + ["六門課程", "學習路徑", "原教材例題專業詳解", "術語註釋", "互動測驗"].map(function (t) { return '<span class="nw">' + t + "</span>"; }).join("") + '</span></p></header>' + stationHtml() +
      '<div class="cards">' + D.courses.map(function (c) {
        var pr = courseProg(c);
        var prog = pr.total ? '<div class="progwrap"><div class="progbar" style="width:' + pr.pct + '%"></div></div><div class="progtxt">學習進度 ' + pr.done + "/" + pr.total + "（" + pr.pct + "%）</div>" : "";
        var np = c._stub ? cnt(c, "problems") : allProblems(c).length;
        var lab = labHomeLink(c);
        return (lab ? '<div class="card-cell">' : "") +
          '<a class="card" href="#/c/' + encodeURIComponent(c.id) + '"><div class="card-top"><h3>' + esc(c.title) + '</h3><span class="ccode" aria-hidden="true">' + ccode(c) + "</span></div><p>" + esc(c.summary) + "</p>" + prog +
          (np ? '<div class="progtxt pt-gl"><span class="pt-in"><span class="pt-a">例題 ' + np + " 題（原教材 " + (c._stub ? cnt(c, "probOrig") : allProblems(c).filter(function (x) { return x.p.origin === "原教材"; }).length) + "&nbsp;· 其餘依講義改編）</span><span class=\"nw\">" + (c._stub ? cnt(c, "glossary") : (c.glossary || []).length) + " 條術語註釋</span></span></div>" : "") +
          '<div class="chips">' + c.topics.slice(0, 3).map(function (t) { return '<span class="chip">' + esc(t) + "</span>"; }).join("") +
          (c.topics.length > 3 ? '<span class="chip more">+' + (c.topics.length - 3) + "</span>" : "") + "</div></a>" +
          (lab ? lab + "</div>" : "");
      }).join("") + "</div>" +
      '<section class="xmap"><h2>跨課程關聯</h2>' + (D.crossMap || []).map(function (x) {
        return '<div class="xrow"><b>' + x.between.join(" ↔ ") + "</b><span>" + esc(x.why) + "</span></div>";
      }).join("") + "</section>" +
      '<p class="ulic">' + ULIC + "</p>";   // 首頁頁尾:授權與下架說明(第 1 包)
  }

  /* ---------- course ---------- */
  // 課程頁的分頁標題:筆記是那篇的標題、深連結的章節是那章,其他是分頁名(去掉「例題練習 22」後面的數量)
  function courseTitle(c, t, tabBtn, arg) {
    var page = tabBtn ? tabBtn.textContent.replace(/\s*\d+$/, "").trim() : "";
    if (t === "notes" && c.notes && c.notes.length) { var n = c.notes[Math.min(arg || 0, c.notes.length - 1)]; if (n) page = n.title; }
    else if (t === "steps" && /\/steps\/(?:ch)?\d+$/.test(location.hash) && c.steps && c.steps[arg]) page = c.steps[arg].title;
    setTitle([page, c.title]);
  }
  function renderCourse(id, tab, arg, arg2, pid) {
    var c = byId(id); if (!c) return renderHome();
    var tabs = [["steps", "學習路徑"]];
    if (unitsInfo(c)) tabs.push(["cal", "行事曆"]);   // 有 MIT 式單元的課
    var np = allProblems(c).length;
    if (np) tabs.push(["probs", '例題練習 <span class="tab-n">' + np + "</span>"]);
    if (c.quiz) tabs.push(["quiz", "測驗"]);
    if (c.embeds && c.embeds.length) tabs.push(["embed", "互動工具"]);
    if (c.notes && c.notes.length) tabs.push(["notes", "筆記"]);
    if (thesisFor(c)) tabs.push(["thesis", "我的論文"]);
    if (libFor(c).length) tabs.push(["lib", 'PI 資料庫 <span class="tab-n">' + libFor(c).length + "</span>"]);
    
    // 這門課沒有的分頁(例如沒有互動工具的課開 /embed):改到學習路徑,上方說一聲,不默默跳走
    var TABN = { embed: "互動工具", quiz: "測驗", notes: "筆記", probs: "例題", thesis: "論文", lib: "PI 資料庫", cal: "行事曆" }, missing = null;
    if (tab !== "overview" && !tabs.some(function (t) { return t[0] === tab; })) { missing = TABN[tab] || null; tab = "steps"; arg = 0; arg2 = pid = null; }
    main.innerHTML =
      '<header class="chead">' + crumbHtml([[null, esc(c.title)]]) +
      "<h1>" + esc(c.title) + "</h1><p class='sub'>" + esc(c.subtitle || "") + "</p></header>" +
      '<div class="tabwrap"><div class="tabbar" role="tablist" aria-label="課程分頁" tabindex="-1">' + tabs.map(function (t) { return '<button class="tab" role="tab" id="tab-' + t[0] + '" aria-controls="tabc" aria-selected="false" tabindex="-1" data-t="' + t[0] + '">' + t[1] + "</button>"; }).join("") +
      '</div></div><div id="tabc" role="tabpanel"></div>';
    var tabc = document.getElementById("tabc");
    var bar = main.querySelector(".tabbar");
    function show(t) {
      if (t !== tab) { tab = t; arg = 0; arg2 = pid = null; }   // 換分頁:網址只剩 /<分頁>,不沿用上一個分頁的編號
      // roving tabindex:Tab 只停在選中的分頁一次,其餘用 ← →
      var bs = [].slice.call(main.querySelectorAll(".tab")), cur = bs.filter(function (b) { return b.dataset.t === t; })[0];
      bs.forEach(function (b) { var on = b === cur; b.classList.toggle("active", on); b.setAttribute("aria-selected", on ? "true" : "false"); b.tabIndex = on || (!cur && b === bs[0]) ? 0 : -1; });
      // 沒有對應按鈕的分頁(舊連結 #/c/<課>/overview):不指向不存在的 tab-<t>
      if (cur) { tabc.setAttribute("aria-labelledby", cur.id); tabc.removeAttribute("aria-label"); }
      else { tabc.removeAttribute("aria-labelledby"); tabc.setAttribute("aria-label", t === "overview" ? "課程總覽" : "課程內容"); }
      courseTitle(c, t, cur, arg);
      if ((location.hash.match(/^#\/c\/[^/]+\/(\w+)/) || [])[1] !== t) history.replaceState(null, "", "#/c/" + encodeURIComponent(c.id) + "/" + t);
      embStop();   // 離開互動工具分頁:舊 iframe 的 ResizeObserver 一起停掉
      if (t === "overview") tabc.innerHTML = tabOverview(c);
      else if (t === "notes") { tabc.innerHTML = tabNotes(c, arg); bindNotes(c); termsAfter(tabc, document.getElementById("notebody"), c); }
      else if (t === "quiz") { tabc.innerHTML = tabQuiz(c); bindQuiz(c); }
      else if (t === "probs") { tabc.innerHTML = tabProblems(c); var dl = /\/probs\/[^/]+(\/\d+)?$/.test(location.hash); bindProblemTab(c, dl && !pid ? arg : null, dl ? arg2 : null, dl ? pid : null); }
      else if (t === "embed") { tabc.innerHTML = tabEmbed(c); EMB_CUR = { c: c, el: tabc }; embAutoH(tabc); }
      else if (t === "thesis" && thesisFor(c)) { tabc.innerHTML = tabThesis(c); bindThesis(tabc); typeset(tabc); focusThesis(/\/thesis\/\d+$/.test(location.hash) ? arg : null); }
      else if (t === "lib") { tabc.innerHTML = tabLib(c); bindLib(c); }
      else if (t === "mat") tabc.innerHTML = tabMat(c);
      else if (t === "cal" && unitsInfo(c)) { tabc.innerHTML = tabCal(c); bindCal(c, pid === "demo"); }
      else { tabc.innerHTML = (missing ? '<p class="tab-missing" role="status">這門課沒有' + esc(missing) + "，先看學習路徑。</p>" : "") + tabSteps(c); missing = null; var pick = /\/steps\/[^/]+$/.test(location.hash); bindSteps(c, pick ? arg : firstMain(c), !pick); typeset(tabc); }
      // 手機:選中的分頁在畫面外、或被兩端「› ‹」漸層(style.css .tabwrap.more::after / .less::before,52px)蓋到,就捲到完整露出。
      // 要在內容畫好之後才算:內容一長頁面出現捲軸,分頁列會變窄
      tabEndPad();   // 選中的分頁是粗體、會變寬:尾端留白重算
      var a = bar.querySelector(".tab.active"), fade = bar.scrollWidth > bar.clientWidth ? TAB_FADE : 0;
      if (a && (a.offsetLeft + a.offsetWidth > bar.scrollLeft + bar.clientWidth - fade || a.offsetLeft < bar.scrollLeft + (bar.scrollLeft > 4 ? fade : 0))) bar.scrollLeft = a.offsetLeft - fade;
    }
    // 點到已選中的分頁不重畫:否則 /notes/3 會畫回第 0 篇、網址卻還是 /notes/3(筆記換篇只改網址,不改 arg)
    bar.addEventListener("click", function (e) { var b = e.target.closest(".tab"); if (b && b.dataset.t !== tab) show(b.dataset.t); });
    bar.addEventListener("keydown", function (e) {   // 分頁列:← → Home End 只移焦點,Enter/Space(button 原生 click)才切換(手動啟用,不會每按一下就重畫和重排公式)
      var bs = [].slice.call(bar.querySelectorAll(".tab")), i = bs.indexOf(document.activeElement), j;
      if (i < 0) return;
      j = e.key === "ArrowRight" ? (i + 1) % bs.length : e.key === "ArrowLeft" ? (i - 1 + bs.length) % bs.length : e.key === "Home" ? 0 : e.key === "End" ? bs.length - 1 : -1;
      if (j < 0) return;
      e.preventDefault(); bs[j].focus();
    });
    bar.addEventListener("scroll", tabMore);
    show(tab);
    tabMore();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { tabEndPad(); tabMore(); });   // 字型載入後分頁變寬,補白要重算
    window.scrollTo(0, 0);
  }

  function tabOverview(c) {
    var pr = courseProg(c);
    var h = '<p class="lead">' + esc(c.summary) + "</p>";
    if (pr.total) h += '<div class="progwrap"><div class="progbar" style="width:' + pr.pct + '%"></div></div><div class="progtxt">學習進度 ' + pr.done + "/" + pr.total + "（" + pr.pct + "%）</div>";
    h += scopeHtml(c);
    h += "<h3>主題</h3><div class='chips big'>" + c.topics.map(function (t) { return '<span class="chip">' + esc(t) + "</span>"; }).join("") + "</div>";
    if (c.crossLinks && c.crossLinks.length) h += "<h3>跨課關聯</h3><div class='chips'>" + c.crossLinks.map(function (x) { var t = byId(x); return '<a class="chip link" href="#/c/' + encodeURIComponent(x) + '">' + esc(t ? t.title : x) + "</a>"; }).join("") + "</div>";
    if (c.appliesTo) h += '<p class="note">' + ico("info") + " " + esc(c.appliesTo) + "</p>";
    if (c.todo) h += '<p class="note warn">' + ico("alert") + " " + esc(c.todo) + "</p>";
    return h;
  }

  // 教材涵蓋範圍(資料 courses[].scope,公開版也有;沒有就不顯示):講清楚哪些單元還沒有教材
  function scopeHtml(c) {
    if (!c.scope) return "";
    var id = "scope-" + String(c.id).replace(/[^\w-]/g, "");
    return '<section class="note scope" aria-labelledby="' + id + '"><h2 class="scope-t" id="' + id + '">' + ico("book") + " 教材涵蓋範圍</h2><p>" + esc(c.scope) + "</p></section>";
  }

  /* ---- interactive learning path ---- */
  function tabSteps(c) {
    if (!c.steps || !c.steps.length) return '<p class="empty">此課尚無學習路徑。</p>';
    var pr = courseProg(c);
    var nF = 0;
    c.steps.forEach(function (s) { nF += (s.formulas || []).length; });
    var h = '<div class="course-head"><p class="lead">' + esc(c.summary) + "</p>" +
      (c.appliesTo ? '<p class="note">' + ico("info") + " " + esc(c.appliesTo) + "</p>" : "") +
      (c.todo ? '<p class="note warn">' + ico("alert") + " " + esc(c.todo) + "</p>" : "") +
      scopeHtml(c) +
      '<div class="progtxt" id="stepprog">學習進度 ' + pr.done + "/" + pr.total + "（" + pr.pct + '%）</div><div class="progwrap"><div class="progbar" id="stepbar" style="width:' + pr.pct + '%"></div></div>' +
      labCtaHtml(c);
    if (nF) {
      h += lazyDetails("cheat", sumChev() + "公式速查（" + nF + " 式，附符號說明）", function () {
        return c.steps.map(function (s) {
          if (!s.formulas || !s.formulas.length) return "";
          return '<div class="fgroup"' + (symOff(c, s) ? " data-nosym" : "") + '><div class="fg-t">第 ' + s.step + " 章 · " + esc(s.title) + "</div>" + s.formulas.map(function (f) { return formulaHtml(f, "", isD1(location.hash)); }).join("") + "</div>";
        }).join("");
      });
      var nSym = {};
      c.steps.forEach(function (s) { (s.formulas || []).forEach(function (f) { (f.vars || []).forEach(function (v) { nSym[String(v.s).replace(/\s+/g, "")] = 1; }); }); });
      if (Object.keys(nSym).length) h += lazyDetails("cheat symidx", sumChev() + "全課符號總表（" + Object.keys(nSym).length + " 個符號）", function () {
        var full = symbolIndexHtml(c);
        return full.slice(full.indexOf("</summary>") + 10, full.lastIndexOf("</details>"));
      });
    }
    h += "</div>";
    h += '<div class="steps">' + c.steps.map(function (s, i) {
      var done = isDone(c.id, i);
      var hasImg = s.images && s.images.length;
      var meta = [s.noteIndex >= 0 ? "筆記" : "", s.problems && s.problems.length ? "例題 ×" + s.problems.length : "", hasImg ? "投影片 ×" + s.images.length : ""].filter(Boolean).join(" · ");
      return '<div class="step' + (done ? " done" : "") + '" data-i="' + i + '">' +
        // .step-head 是點擊區;鍵盤 / 讀屏的按鈕只包章號與標題,「完成」勾選框在按鈕外面
        '<div class="step-head"><div class="step-hb" role="button" tabindex="0" aria-expanded="false" aria-controls="sb' + i + '"><span class="step-no">' + (done ? ico("check") : s.step) + "</span>" +
        '<span class="step-title">' + esc(s.title) + '<span class="step-meta">' + meta + "</span></span></div>" +
        '<label class="step-chk"><input type="checkbox" ' + (done ? "checked" : "") + ' data-chk="' + i + '"> 完成</label>' +
        '<span class="step-toggle" aria-hidden="true">' + ico("chev-d") + "</span></div>" +
        '<div class="step-body collapsed" id="sb' + i + '"></div></div>';
    }).join("") + "</div>";
    h += '<p class="ulic">' + ULIC + "</p>";   // 學習路徑頁尾:授權與下架說明(第 1 包)
    return h;
  }
  // 縮圖用 build 產生的小圖(urlSm,手機流量少很多),寫上寬高避免載入時版面跳動;點開燈箱仍用原圖 url
  function whAttr(o) {
    var w = +(o.urlSm ? o.wSm : o.w) || +o.w, h = +(o.urlSm ? o.hSm : o.h) || +o.h;
    return w && h ? ' width="' + w + '" height="' + h + '"' : "";
  }
  // LINE 內建瀏覽器(特別是 Android)不顯示 PDF、下載沒作用:加 openExternalBrowser=1,LINE 會直接改用手機瀏覽器開
  // 參數要加在 # 前面(x.pdf#page=3 → x.pdf?openExternalBrowser=1#page=3),已有 ? 時用 &(同 index.html 的寫法)
  function pdfHref(rel) {
    if (!IS_LINE) return rel;
    var i = rel.indexOf("#"), u = i < 0 ? rel : rel.slice(0, i), h = i < 0 ? "" : rel.slice(i);
    return u + (u.indexOf("?") < 0 ? "?" : "&") + "openExternalBrowser=1" + h;
  }
  function galleryHtml(title, arr, gal) {
    if (!arr || !arr.length) return "";
    return '<div class="slides"><div class="sl-t">' + title + '</div><div class="thumbs">' +
      arr.map(function (im, k) {
        var cap = im.caption ? im.caption : (im.page ? "講義第 " + im.page + " 頁" : "講義投影片");   // 沒有說明不顯示原始檔名
        return '<div class="thumb" tabindex="0" role="button" aria-label="放大：' + attr(cap) + '" data-gal="' + gal + '" data-k="' + k + '"><img loading="lazy" src="' + attr(im.urlSm || im.url) + '"' + whAttr(im) + ' alt=""><div class="cap">' + esc(cap) + "</div></div>";
      }).join("") + "</div></div>";
  }
  function inl(t) { return md(t).replace(/^<p>|<\/p>\s*$/g, ""); }
  // 最後一行不要只剩一兩個字(桌機 u10 O3 的「例。」):結尾 4 個純文字字元包成不斷行。結尾是標籤、實體或公式(\ $)就不動
  function keepTail(h) { var m = /[^<>&;\s\\$]{4}$/.exec(h); return m ? h.slice(0, m.index) + '<span class="nobr">' + m[0] + "</span>" : h; }
  // 公式 + 白話 + 符號說明表
  function formulaHtml(f, no, split) {   // no:D1 章節頁的式號「(2.1)」(公式速查、單元頁不傳);split:D1 頁把逗號串起來的多式切段,手機可換行
    var hv = f.vars && f.vars.length, parts = split ? texParts(f.tex || "") : [];
    var h = '<div class="formula' + (hv ? " has-vars" : "") + '"><span class="flabel">' + (no ? "<span>" + esc(f.label) + '</span><span class="fno">式 ' + esc(no) + "</span>" : esc(f.label)) + '</span>' + (parts.length > 1 ? '<span class="feq multi ' + (parts[0].sep === "\\quad" ? "gq" : parts[0].sep === "\\qquad" ? "gqq" : "gs") + '">' + parts.map(function (p) { return '<span class="fpart">\\[' + esc(p.t) + "\\]</span>"; }).join("") + "</span>" : '<span class="feq">\\[' + esc(f.tex) + '\\]</span>');  // esc:TeX 裡的 < 會被當成 HTML 標籤
    if (f.plain) h += '<div class="fplain">' + inl(f.plain) + "</div>";
    if (f.vars && f.vars.length) h += '<table class="fvars"><tbody>' + f.vars.map(function (v) {
      return '<tr><td class="fs">\\(' + esc(v.s) + '\\)</td><td class="fname">' + inl(v.name || "") +
        (v.note ? '<div class="fnote">' + ico("alert") + " " + inl(v.note) + "</div>" : "") + '</td><td class="funit">' + esc(v.unit || "") + "</td></tr>";
    }).join("") + "</tbody></table>";
    // 出處(每張公式卡都有 src):講義頁碼照寫「出處：…」,本站自己補的寫「本站補充（依…）」
    if (f.src) h += '<div class="fsrc">' + (/^本站補充/.test(f.src) ? "" : "出處：") + esc(f.src) + "</div>";
    return h + "</div>";
  }
  // 全課符號總表:同一符號在不同章意思不同時分開列
  function coreName(n) { return String(n || "").replace(/[（(].*$/, "").replace(/\s*=.*$/, "").replace(/\s+[A-Za-z].*$/, "").trim(); }
  function symbolIndexHtml(c) {
    var map = {}, order = [];
    c.steps.forEach(function (s) {
      (s.formulas || []).forEach(function (f) {
        (f.vars || []).forEach(function (v) {
          var k = String(v.s).replace(/\s+/g, ""), m = map[k];
          if (!m) { m = map[k] = { s: v.s, defs: [] }; order.push(k); }
          // 同義只是寫法不同(「質量 mass」vs「質量」)就合併,顯示寫得最完整的那個
          var d = null, cv = coreName(v.name);
          for (var i = 0; i < m.defs.length; i++) {
            var cd = coreName(m.defs[i].name);
            if (cd === cv) d = m.defs[i];
          }
          if (d && (v.name || "").length > d.name.length) d.name = v.name;
          if (!d) { d = { name: v.name || "", unit: v.unit || "", note: v.note || "", steps: [] }; m.defs.push(d); }
          if (d.steps.indexOf(s.step) < 0) d.steps.push(s.step);
          if (!d.note && v.note) d.note = v.note;
        });
      });
    });
    if (!order.length) return "";
    function key(k) { return (/^\\[a-zA-Z]/.test(k) ? "1" : "0") + k.replace(/[\\{}_^]/g, "").toLowerCase(); }
    order.sort(function (a, b) { return key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0; });
    return '<details class="cheat symidx"><summary>' + sumChev() + '全課符號總表（' + order.length + ' 個符號）</summary>' +
      '<input class="sym-q" type="search" aria-label="搜尋符號總表" placeholder="找符號或中文，例如 阻尼、omega、質量">' +
      '<table class="fvars"><thead><tr><th>符號</th><th>意思</th><th>單位</th><th>章</th></tr></thead>' +
      order.map(function (k) {
        var m = map[k], multi = m.defs.length > 1, q = k.toLowerCase();
        m.defs.forEach(function (d) { q += " " + d.name + " " + d.note; });
        return '<tbody data-q="' + attr(q.toLowerCase()) + '">' + m.defs.map(function (d, i) {
          return "<tr>" + (i === 0 ? '<td class="fs" rowspan="' + m.defs.length + '">\\(' + esc(m.s) + "\\)" + (multi ? '<div class="fmulti">一符多義</div>' : "") + "</td>" : "") +
            '<td class="fname">' + inl(d.name) + (d.note ? '<div class="fnote">' + ico("alert") + " " + inl(d.note) + "</div>" : "") + "</td>" +
            '<td class="funit">' + esc(d.unit) + '</td><td class="fstep">' + d.steps.join("、") + "</td></tr>";
        }).join("") + "</tbody>";
      }).join("") + "</table></details>";
  }
  /* ---- 我的論文(私人,只在本機) ---- */
  function thesisFor(c) { return PRIV && PRIV.courses && c ? PRIV.courses[c.id] || null : null; }
  function findFormula(c, st, label) {
    var s = c.steps[st];
    if (!s) return null;
    for (var i = 0; i < (s.formulas || []).length; i++) if (s.formulas[i].label === label) return s.formulas[i];
    return null;
  }
  function stepChip(c, si) {
    var s = c.steps[si];
    return s ? '<a class="chip link" href="#/c/' + encodeURIComponent(c.id) + "/steps/" + stepTok(c, si) + '">第 ' + s.step + " 章 · " + esc(s.title) + "</a>" : "";
  }
  function inferredTag(x) { return x ? '<span class="th-inf" title="論文沒有明寫，由對照者推定">推定</span>' : ""; }
  function tabThesis(c) {
    var P = thesisFor(c), LB = P.labels || {}, h = "";
    h += '<div class="th-head"><div class="th-lock">作者專用：只在本機顯示，不會發布到公開網站</div>' +
      "<h2>" + inl(P.title || "我的論文") + "</h2>" + (P.oneLine ? '<p class="sub">' + inl(P.oneLine) + "</p>" : "") + "</div>";
    if (P.overview) h += lazyDetails("th-fold th-ovf", sumChev() + "總覽：這份論文在做什麼、這門課扮演什麼角色", function () { return '<div class="markdown-body">' + md(P.overview, true) + "</div>"; });
    var secs = P.sections || [];
    // 各節已收合成標題列,不再另列目錄
    if (secs.length) h += '<div class="th-all"><button class="btn ghost" data-thall="1">展開全部章節</button><button class="btn ghost" data-thall="0">收合全部</button></div>';
    if (P.symbolDiffs && P.symbolDiffs.length) {
      h += '<details class="cheat th-diff"><summary>' + sumChev() + ico("alert") + ' 論文寫法 ≠ 課程寫法（' + P.symbolDiffs.length + ")</summary>" +
        '<table class="fvars"><thead><tr><th>論文</th><th>課程</th><th>意思</th><th>出現在</th></tr></thead><tbody>' +
        P.symbolDiffs.map(function (d) {
          return "<tr><td>" + inl(d.thesis) + "</td><td>" + inl(d.course) + "</td><td>" + inl(d.meaning || "") + "</td><td>" + inl(d.where || "") + "</td></tr>";
        }).join("") + "</tbody></table></details>";
    }
    secs.forEach(function (x, i) {
      // 整節收合:預設只顯示標題,點開才產生內容(裡面的 5 顆收合也是點開才產生)
      var lid = "lz" + (++lazySeq);
      h += '<details class="th-sec" id="th-' + i + '" data-lazy="' + lid + '"><summary class="th-st"><span class="th-ref">' + esc(x.thesisRef || x.id) + "</span>" +
        "<b>" + inl(x.concept || "") + "</b>" + inferredTag(x.inferred) + "</summary></details>";
      LAZY[lid] = function () {
      var h = "";
      if (x.summary) h += '<p class="th-sum">' + inl(x.summary) + "</p>";
      if (x.steps && x.steps.length) h += '<div class="chips">對應課程：' + x.steps.map(function (si) { return stepChip(c, si); }).join("") + "</div>";
      else h += '<p class="note">' + ico("info") + ' 此節不在本課範圍。</p>';
      // 細節全部收合:按了才產生內容並排版(手機上一節不再捲十幾個畫面)
      var fs = (x.formulas || []).filter(function (fr) { return findFormula(c, fr.step, fr.label); });
      if (fs.length) h += lazyDetails("th-fold", sumChev() + "用到的課程公式（" + fs.length + "）", function () {
        return fs.map(function (fr) {
          return '<div class="th-f">' + formulaHtml(findFormula(c, fr.step, fr.label)) + (fr.use ? '<div class="th-use"><b>在你的論文裡：</b>' + inl(fr.use) + "</div>" : "") + "</div>";
        }).join("");
      });
      if (x.symbols && x.symbols.length) h += lazyDetails("th-fold", sumChev() + "符號與數值（" + x.symbols.length + "）", function () {
        return '<table class="fvars th-sym"><thead><tr><th>符號</th><th>課程意思</th><th>在你的論文裡</th><th>數值</th></tr></thead><tbody>' +
          x.symbols.map(function (v) {
            return '<tr><td class="fs">' + inl(v.s) + "</td><td>" + inl(v.course || "") + "</td><td>" + inl(v.thesis || "") + inferredTag(v.inferred) +
              (v.diff ? '<div class="fnote">' + ico("alert") + " " + inl(v.diff) + "</div>" : "") + "</td><td>" + inl(v.value || "—") + (v.unit ? " " + esc(v.unit) : "") + "</td></tr>";
          }).join("") + "</tbody></table>";
      });
      if (x.physics) h += lazyDetails("th-fold th-phy", sumChev() + esc(noEmo(LB.physics || "物理意義（白話）")), function () { return '<div class="markdown-body">' + md(x.physics, true) + "</div>"; });
      if (x.check) h += lazyDetails("th-fold th-chk", sumChev() + esc(noEmo(LB.check || "數值合不合理")), function () { return '<div class="markdown-body">' + md(x.check, true) + "</div>"; });
      if (x.notes) h += lazyDetails("th-fold th-nt", sumChev() + "資料來源與推定說明", function () { return '<p class="note">' + ico("info") + " " + inl(x.notes) + "</p>"; });
      return h;
      };
    });
    if (P.openQuestions && P.openQuestions.length) h += '<div class="th-box th-q"><div class="th-bt">值得再確認的地方</div><ul>' +
      P.openQuestions.map(function (q) { return "<li>" + inl(q) + "</li>"; }).join("") + "</ul></div>";
    return h;
  }
  var TH_SEL = ".th-f, tbody tr, .markdown-body > *";
  function bindThesis(root) {
    function nest(d) { bindLazyDetails(d, TH_SEL, nest); }  // 節裡面的收合按鈕也要綁
    bindLazyDetails(root, TH_SEL, nest);
    root.addEventListener("click", function (e) {
      var b = e.target.closest("[data-thall]"); if (!b) return;
      var open = b.dataset.thall === "1";
      [].forEach.call(root.querySelectorAll("details.th-sec"), function (d) { d.open = open; });
    });
  }
  function focusThesis(i) {
    if (i == null) return;
    var el = document.getElementById("th-" + i);
    if (!el) return;
    if (el.tagName === "DETAILS") el.open = true;
    setTimeout(function () { el.scrollIntoView({ block: "start" }); el.classList.add("flash"); setTimeout(function () { el.classList.remove("flash"); }, 1600); }, 60);
  }
  // 每章結尾:這章對應論文哪裡
  function thesisLinkHtml(c, si) {
    var P = thesisFor(c);
    if (!P) return "";
    var hit = [];
    (P.sections || []).forEach(function (x, i) { if ((x.steps || []).indexOf(si) >= 0) hit.push([x, i]); });
    if (!hit.length) return "";
    return '<div class="th-link"><div class="th-bt">這章對應你論文的：</div>' + hit.map(function (p) {
      return '<a href="#/c/' + encodeURIComponent(c.id) + "/thesis/" + p[1] + '"><span class="th-ref">' + esc(p[0].thesisRef || p[0].id) + "</span> " + inl(p[0].concept || "") + " " + ico("arr-r") + "</a>";
    }).join("") + "</div>";
  }
  /* ---- 延伸資源(雙佐證:GPT 上網搜尋 → Claude 逐筆開頁核對,只收核對通過的項目) ---- */
  function resItem(r) {
    var tag = [r.lang === "zh" ? "中文" : r.lang === "en" ? "英文" : "", r.level].filter(Boolean).join("・");
    return '<li class="res-item"><a href="' + attr(r.url) + '" target="_blank" rel="noopener">' + esc(r.title) + EXT + "</a>" +
      (tag ? '<span class="res-tag">' + esc(tag) + "</span>" : "") +
      (r.covers ? '<div class="res-d">' + esc(r.covers) + (r.why ? '<span class="res-why">　' + esc(r.why) + "</span>" : "") + "</div>" : "") + "</li>";
  }
  function resData(d) {
    var tag = [d.dataset, d.id].filter(Boolean).join(" ");
    return '<li class="res-item"><a href="' + attr(d.url) + '" target="_blank" rel="noopener">' + esc(d.title) + EXT + "</a>" +
      (tag ? '<span class="res-tag">' + esc(tag) + "</span>" : "") +
      (d.what ? '<div class="res-d">' + esc(d.what) + "</div>" : "") +
      (d.exercise ? '<div class="res-ex">練習：' + esc(d.exercise) + "</div>" : "") +
      (d.license ? '<div class="res-lic">授權：' + esc(d.license) + "</div>" : "") + "</li>";
  }
  function resourcesHtml(s) {
    var R = s.resources; if (!R) return "";
    var n = (R.top || []).length + (R.more || []).length + (R.data || []).length;
    if (!n) return "";
    return lazyDetails("res-box", sumChev() + "延伸資源（" + n + "）· 外部講解與真實數據", function () {
      var h = "";
      if (R.top && R.top.length) h += '<div class="res-h">最推薦</div><ul class="res-list">' + R.top.map(resItem).join("") + "</ul>";
      if (R.data && R.data.length) h += '<div class="res-h">真實數據（可下載）</div><ul class="res-list">' + R.data.map(resData).join("") + "</ul>";
      if (R.more && R.more.length) h += lazyDetails("res-more", sumChev() + "更多資源（" + R.more.length + "）", function () {
        return '<ul class="res-list">' + R.more.map(resItem).join("") + "</ul>";
      });
      return h + '<p class="res-src">來源經「雙佐證」：GPT 上網搜尋 → Claude 逐筆開頁核對，只收錄核對通過的項目。</p>';
    });
  }
  function nestLazy(d) { bindLazyDetails(d, ".res-item", nestLazy); }  // 收合裡還有收合(更多資源)
  // 步驟結尾:去例題分頁第 N 章練習
  function practiceCtaHtml(c, s, si) {
    if (!s.problems || !s.problems.length) return "";
    var got = s.problems.filter(function (p) { return probGot(c.id, p.id); }).length;
    return '<a class="practice-cta" href="#/c/' + encodeURIComponent(c.id) + "/probs/" + stepTok(c, si) + '">' +
      '<span class="pc-t"><b>讀完了?去例題練習第 ' + s.step + " 章</b>" +
      '<span class="pc-sub">本章 ' + s.problems.length + " 題 · 我會了 " + got + " 題 · 白話翻譯 → 提示 → 詳解</span></span>" +
      '<span class="pc-go">開始練習 ' + ico("arr-r") + "</span></a>";
  }
  function stepBodyHtml(c, s, si) {
    // D1 章首(只有 html.d1 時顯示):D2 的大章號+製圖圖號
    var h = '<div class="ch-open"><span class="ch-no" aria-hidden="true">' + (s.step < 10 ? "0" : "") + s.step + '</span><p class="d1-lbl">' + ccode(c) + "-" + (s.step < 10 ? "0" : "") + s.step + " · 第 " + s.step + ' 章</p><div><p class="ch-t">' + esc(s.title) + '</p><p class="ch-meta d1-lbl">' +
      [(s.formulas || []).length ? "式 " + s.formulas.length + " 條" : "", (s.problems || []).length ? "例題 " + s.problems.length + " 題" : "", s.ref ? esc(s.ref) : ""].filter(Boolean).map(function (x) { return "<span>" + x + "</span>"; }).join("") + "</p></div></div>";
    h += hasUnit(c, s.step) ? '<div class="ucta"><a class="btn" href="' + unitHref(c, s.step) + '">打開完整單元頁</a><span>這一章的目標、講課、練習、小考和閱讀，一頁讀完</span></div>' : "";
    if (s.formulas && s.formulas.length) {
      h += '<div class="formulas"><div class="ft">重點公式（表格是每個符號的意思）</div>' +
        (symOff(c, s) ? "" : '<p class="d1-legend" aria-hidden="true">符號顏色：<span class="lm"><i>M</i>質量</span><span class="lk"><i>K</i>剛性</span><span class="lc"><i>C</i>阻尼</span><span class="lf"><i>f</i>(t) 外力</span></p>') +
        s.formulas.map(function (f, k) { return formulaHtml(f, "(" + s.step + "." + (k + 1) + ")", isD1(location.hash)); }).join("") + "</div>";
    }
    if (s.noteIndex >= 0 && c.notes[s.noteIndex]) h += '<div class="markdown-body">' + noteMd(c.notes[s.noteIndex]) + "</div>";
    else h += '<p class="note">' + ico("info") + ' 本步驟重點見課程主筆記（見「筆記」分頁）。</p>';
    h += galleryHtml("PDF 原圖（點圖放大，附說明）", s.figures, "fig");
    h += galleryHtml("投影片頁（點圖放大）", s.images, "img");
    if (s.pdfs && s.pdfs.length) {
      h += '<div class="pdfref"><div class="sl-t">參考投影片 PDF' + (IS_LINE ? "" : '（開啟 / <span class="pdfprev-t">預覽 / </span>下載）') + "</div>";
      s.pdfs.forEach(function (p) {
        h += '<div class="pdfrow"><span class="pdfname">' + esc(p.title) + "</span>" +
          // LINE:「開啟」「下載」都只是跳到手機瀏覽器,合成一顆,免得「下載」字樣誤導
          (IS_LINE ? '<a class="btn ghost pdf-ext" href="' + attr(pdfHref(p.rel)) + '">用瀏覽器開啟</a>'
            : '<a class="btn ghost" href="' + attr(p.rel) + '"' + TGT + ">開啟" + EXT + "</a>" +
              '<a class="btn ghost" href="' + attr(p.rel) + '" download>下載</a>') +
          // 預覽 iframe:Android LINE 空白、iOS 只看到第一頁 → LINE 不放;窄螢幕由 style.css 藏起來
          (IS_LINE ? "" : '<button class="btn ghost pdfprev" aria-expanded="false" data-rel="' + attr(p.rel) + '" data-title="' + attr(p.title) + '">預覽</button>') + "</div>" +
          '<div class="pdfframe hidden"></div>';
      });
      if (IS_LINE) h += '<p class="pdf-line">LINE 裡看不到 PDF：按「用瀏覽器開啟」改用手機的瀏覽器看或下載。</p>';
      h += "</div>";
    }
    h += resourcesHtml(s);
    h += practiceCtaHtml(c, s, si);
    h += embedCtaHtml(c, si);
    h += thesisLinkHtml(c, si);
    h += '<div class="stepnav">' + (si > 0 ? '<button class="btn ghost" data-go="' + (si - 1) + '">' + ico("arr-l") + " 上一步</button>" : "<span></span>") +
      '<button class="btn" data-finish="' + si + '">完成這步' + (si < c.steps.length - 1 ? "，下一步 " + ico("arr-r") : "") + "</button></div>";
    return h;
  }
  // 預設展開的章:第一個章號 ≥ 1 的(前導的第 0 章留給想複習數學的人自己點開)
  function firstMain(c) { for (var i = 0; i < (c.steps || []).length; i++) if (+c.steps[i].step >= 1) return i; return 0; }
  function bindSteps(c, openIdx, stay) {   // stay:網址沒指定章(預設展開 firstMain),頁面留在頂端不捲過去
    var cont = main.querySelector(".steps"); if (!cont) return;
    bindLazyDetails(main.querySelector(".course-head"), ".formula, .symidx tbody", function (d) {
      var sq = d.querySelector(".sym-q");
      if (sq) sq.addEventListener("input", function () {
        var q = sq.value.trim().toLowerCase();
        [].forEach.call(d.querySelectorAll("tbody"), function (tb) { tb.style.display = !q || tb.getAttribute("data-q").indexOf(q) >= 0 ? "" : "none"; });
      });
    });
    function refreshProg() {
      var pr = courseProg(c);
      var t = document.getElementById("stepprog"), b = document.getElementById("stepbar");
      if (t) t.textContent = "學習進度 " + pr.done + "/" + pr.total + "（" + pr.pct + "%）";
      if (b) b.style.width = pr.pct + "%";
      renderNav();
    }
    function setExp(i, open) { var h = cont.querySelector('.step[data-i="' + i + '"] .step-hb'); if (h) h.setAttribute("aria-expanded", open); }
    function toggle(stepEl, i) {
      var body = document.getElementById("sb" + i);
      if (body.classList.contains("collapsed")) { if (!body.innerHTML) fill(body, i); body.classList.remove("collapsed"); setExp(i, true); lastSet(c, i); }
      else { body.classList.add("collapsed"); setExp(i, false); }
    }
    function fill(body, i) {
      body.innerHTML = stepBodyHtml(c, c.steps[i], i);
      body.toggleAttribute("data-nosym", symOff(c, c.steps[i]));
      d1Note(body.querySelector(".markdown-body"));
      bindLazyDetails(body, ".res-item", nestLazy);
      bindThumbs(body, c.steps[i]).then(function () { annotateTerms(body.querySelector(".markdown-body"), c); });
    }
    function openStep(i) {
      var st = cont.querySelector('.step[data-i="' + i + '"]'), body = document.getElementById("sb" + i); if (!st) return;
      if (!body.innerHTML) fill(body, i);
      body.classList.remove("collapsed"); setExp(i, true); lastSet(c, i);
      st.scrollIntoView({ behavior: scrollBeh(), block: "start" });
    }
    cont.addEventListener("click", function (e) {
      var go = e.target.closest("[data-go]");
      if (go) { openStep(parseInt(go.getAttribute("data-go"), 10)); return; }
      var fin = e.target.closest("[data-finish]");
      if (fin) {
        var fi = parseInt(fin.getAttribute("data-finish"), 10), box = cont.querySelector('input[data-chk="' + fi + '"]');
        if (box && !box.checked) { box.checked = true; setDone(c.id, fi, true); var se = cont.querySelector('.step[data-i="' + fi + '"]'); se.classList.add("done"); se.querySelector(".step-no").innerHTML = ico("check"); refreshProg(); }
        document.getElementById("sb" + fi).classList.add("collapsed"); setExp(fi, false);
        if (fi < c.steps.length - 1) openStep(fi + 1);
        return;
      }
      var chk = e.target.closest("input[data-chk]");
      if (chk) { var ci = parseInt(chk.getAttribute("data-chk"), 10); setDone(c.id, ci, chk.checked); var st = cont.querySelector('.step[data-i="' + ci + '"]'); st.classList.toggle("done", chk.checked); st.querySelector(".step-no").innerHTML = chk.checked ? ico("check") : c.steps[ci].step; refreshProg(); return; }
      var head = e.target.closest(".step-head");
      if (head && !e.target.closest(".step-body, .step-chk")) { var i = parseInt(head.parentNode.getAttribute("data-i"), 10); toggle(head.parentNode, i); }
    });
    cont.addEventListener("keydown", function (e) {  // 鍵盤:步驟標題 Enter / Space 展開收合
      if ((e.key !== "Enter" && e.key !== " ") || !e.target.classList.contains("step-hb")) return;
      var st = e.target.closest(".step"); e.preventDefault(); toggle(st, parseInt(st.getAttribute("data-i"), 10));
    });
    // 預設展開網址指定的那一章;沒指定就是 firstMain(第 0 章這種前導章很長,手機上一展開整頁好幾萬 px)
    var first = openIdx || 0;
    var fb = document.getElementById("sb" + first);
    if (fb) { fill(fb, first); fb.classList.remove("collapsed"); setExp(first, true); if (!stay) lastSet(c, first); }
    if (first > 0 && !stay) setTimeout(function () { openStep(first); }, 0);  // 等 renderCourse 的 scrollTo(0,0) 之後
  }
  function bindThumbs(body, s) {
    [].forEach.call(body.querySelectorAll(".thumb"), function (el) {
      el.addEventListener("click", function () {
        var gal = el.getAttribute("data-gal"), k = parseInt(el.getAttribute("data-k"), 10);
        openLB(gal === "fig" ? s.figures : s.images, k, el);   // 關燈箱後焦點回到這張縮圖
      });
      el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); el.click(); } });
    });
    [].forEach.call(body.querySelectorAll(".pdfprev"), function (btn) {
      btn.addEventListener("click", function () {
        var frame = btn.closest(".pdfrow").nextElementSibling;
        if (frame.classList.contains("hidden")) {
          if (!frame.innerHTML) frame.innerHTML = '<iframe src="' + attr(btn.getAttribute("data-rel")) + '" title="' + attr("PDF 預覽：" + (btn.getAttribute("data-title") || "")) + '"></iframe>';   // getAttribute 已解碼,要再 attr() 一次
          frame.classList.remove("hidden"); btn.textContent = "收合"; btn.setAttribute("aria-expanded", "true");
        } else { frame.classList.add("hidden"); btn.textContent = "預覽"; btn.setAttribute("aria-expanded", "false"); }
      });
    });
    return typeset(body);
  }

  /* ---- 原教材例題 · 專業詳解 (v3) ---- */
  var QKEY = "stust_prob_v3";
  function probGot(cid, pid) { try { var p = JSON.parse(localStorage.getItem(QKEY) || "{}"); return !!(p[cid] && p[cid][pid]); } catch (e) { return false; } }
  function setProbGot(cid, pid, v) {
    try {
      var p = JSON.parse(localStorage.getItem(QKEY) || "{}"); p[cid] = p[cid] || {};
      if (v) p[cid][pid] = 1; else delete p[cid][pid];
      localStorage.setItem(QKEY, JSON.stringify(p));
    } catch (e) {}
  }
  function allProblems(c) {
    var out = [];
    (c.steps || []).forEach(function (s, si) { (s.problems || []).forEach(function (p) { out.push({ p: p, si: si }); }); });
    return out;
  }
  function findProblem(c, pid) {
    var all = allProblems(c);
    for (var i = 0; i < all.length; i++) if (all[i].p.id === pid) return all[i];
    return null;
  }
  function linkList(arr) {
    return (arr || []).map(function (l) { return '<a href="' + attr(l.url) + '" target="_blank" rel="noopener">' + esc(l.label) + EXT + "</a>"; }).join("");
  }
  function probCardHtml(c, p, si) {
    var got = probGot(c.id, p.id), hints = p.hints || [];
    var src = p.source && p.source.label ? p.source.label : (p.source && p.source.path ? p.source.path.split("/").pop() + (p.source.page ? " p." + p.source.page : "") : "");
    var h = '<div class="prob' + (got ? " got" : "") + '" data-pid="' + attr(p.id) + '" data-si="' + si + '">' +
      '<div class="prob-head"><span class="lv lv-' + attr(p.level || "基礎") + '">' + esc(p.level || "基礎") + "</span>" +
      '<span class="org org-' + attr(p.origin || "自編") + '">' + esc(p.origin || "自編") + "</span>" +
      '<span class="prob-title"><span class="pid">' + esc(p.id) + "</span> " + esc(p.title || "") + "</span>" +
      (src ? '<span class="prob-src">' + esc(src) + "</span>" : "") +
      '<label class="prob-got" title="勾起來 = 我已經會解這題"><input type="checkbox" data-got ' + (got ? "checked" : "") + '> <span class="got-t">' + ico("check") + "我會了</span></label></div>" +
      '<div class="prob-q markdown-body">' + md(p.q, true) + "</div>" +
      '<div class="prob-acts">' +
      (p.plain ? '<button class="pbtn" data-act="plain" aria-expanded="false">白話<span class="bl">翻譯</span></button>' : "") +
      (hints.length ? '<button class="pbtn" data-act="hint">提示 <span class="hcnt">0/' + hints.length + "</span></button>" : "") +
      '<button class="pbtn main" data-act="sol" aria-expanded="false"><span class="bl">專業</span>詳解</button>' +
      (p.img || p.pdf ? '<button class="pbtn" data-act="orig" aria-expanded="false"><span class="bl">看</span>原題<span class="bl">頁</span></button>' : "") +
      // AI 三顆收成「問 AI」選單,手機一列放得下
      '<details class="pai"><summary class="pbtn pai-btn">' + ico("msg") + " 問 AI" + ico("chev-d") + "</summary>" +
      '<div class="pai-menu"><button class="pbtn" data-act="claude">問 Claude</button><button class="pbtn" data-act="chatgpt">問 ChatGPT</button>' +
      '<button class="pbtn" data-act="copy" title="複製給 AI 的提示詞">' + ico("copy") + " 複製提示詞</button>" +
      (IS_LINE ? '<p class="pai-note">' + LINE_MSG + "</p>" : "") + "</div></details></div>" +
      (p.plain ? '<div class="prob-plain hidden"></div>' : "") +
      '<ol class="prob-hints"></ol>' +
      '<div class="prob-orig hidden">' + (p.img ? '<img loading="lazy" src="' + attr(p.urlSm || p.img) + '"' + whAttr({ urlSm: p.urlSm, wSm: p.wSm, hSm: p.hSm, w: p.w, h: p.h }) + ' data-full="' + attr(p.img) + '" alt="原題頁" tabindex="0" role="button" aria-label="放大原題頁">' : "") +
      (p.pdf ? '<a class="btn ghost" href="' + attr(pdfHref(p.pdf)) + '"' + TGT + ">" + (IS_LINE ? "用瀏覽器開啟原 PDF 該頁" : "開啟原 PDF 該頁" + EXT) + "</a>" : "") + "</div>" +
      '<div class="prob-sol hidden"></div></div>';
    return h;
  }
  // 詳解內容(點「專業詳解」才產生,減少頁面元素)
  function probSolHtml(p) {
    var h = '<div class="markdown-body">' + md(p.solution, true) + "</div>";
    if (p.answer) h += '<div class="prob-ans"><b>' + ico("check") + ' 答案</b>　' + md(p.answer).replace(/^<p>|<\/p>\s*$/g, "") + "</div>";
    if (p.pitfalls && p.pitfalls.length) h += '<div class="prob-pit"><b>' + ico("alert") + ' 常見錯誤</b><ul>' + p.pitfalls.map(function (x) { return "<li>" + md(x).replace(/^<p>|<\/p>\s*$/g, "") + "</li>"; }).join("") + "</ul></div>";
    if (p.notes && p.notes.length) h += '<div class="prob-notes"><b>術語註釋</b><dl>' + p.notes.map(function (n) {
      return "<dt>" + esc(n.term) + (n.url ? ' <a href="' + attr(n.url) + '" target="_blank" rel="noopener" aria-label="延伸閱讀">' + ico("ext") + '</a>' : "") + "</dt><dd>" + md(n.def).replace(/^<p>|<\/p>\s*$/g, "") + "</dd>";
    }).join("") + "</dl></div>";
    if (p.links && p.links.length) h += '<div class="prob-links"><b>延伸閱讀</b> ' + linkList(p.links) + "</div>";
    return h;
  }
  // ---- md strip begin(snip_test.js 從這裡取到 end)
  // 成對的強調底線 _x_、__x__ 才拿掉(巡檢 12-18 06:47):
  //   公式 $…$、程式碼 ```…```/`…`、網址先換成佔位字保護,不動裡面的底線($\dot{x}_{1}$、`a_b`、/_x_/);
  //   外側只認行首行尾、空白、( （ 「 『 [ 與 ) ） 」 』 ] 標點(06_比例阻尼_FRF 這種檔名的中文不算外側);__init__ 這種 dunder 保留
  var MD_KEEP = /```[\s\S]*?```|`[^`\n]*`|\$\$[\s\S]*?\$\$|\$[^$\n]+\$|https?:\/\/[^\s`<>"'、，。；：！？（）「」『』]+/g;
  var MD_EMPH = /(^|[\s(（「『\[、，。：；！？])(__?)(?=\S)([^_\n]*?[^_\s])\2(?=$|[\s)）」』\].,;:!?、。，；：！？])/gm;
  // 成對的 * 強調:外側不是英數、開頭前不是 ^(\Delta G^*_{het}…G^*_{hom} 的 * 是上標),內側緊貼文字(5 * 3 的 * 前後有空白)
  //   ** *** 可以夾在字中間(word**粗體**),單個 * 外側不能是英數(2*3*4 是乘號)
  var MD_STAR2 = /(^|[^^*\\])(\*{2,3})(?=[^\s*])([^*\n]*?[^\s*\\^])\2(?!\*)/gm;
  var MD_STAR = /(^|[^\w^*\\])(\*)(?=[^\s*])([^*\n]*?[^\s*\\^])\2(?![\w*])/gm;
  function mdEmph(t) {
    var keep = [];
    return String(t || "").replace(MD_KEEP, function (m) { keep.push(m); return "\uE020" + (keep.length - 1) + "\uE021"; })
      .replace(MD_EMPH, function (m, a, d, x) { return d === "__" && /^[\w.]+$/.test(x) ? m : a + x; })   // __init__、__init.py__ 這種 dunder 保留(12-18 14:47)
      .replace(MD_STAR2, "$1$3").replace(MD_STAR, "$1$3")   // 成對 * 強調也在公式受保護時處理(**週期 $T$** 的結尾 ** 前面不會變成空白)
      .replace(/\uE020(\d+)\uE021/g, function (m, i) { return keep[+i]; });
  }
  // 公式和網址整段保留($G^*_{het}$ 的 *),程式碼只拿掉反引號;其餘只刪行首的 markdown 標記(成對 * 在 mdEmph 已處理)
  function mdChars(t) {
    var keep = [];
    return String(t || "").replace(/!\[[^\]]*\]\([^)]*\)/g, "[圖]")
      .replace(MD_KEEP, function (m) { keep.push(m.charAt(0) === "`" ? m.replace(/`/g, "") : m); return "\uE020" + (keep.length - 1) + "\uE021"; })
      .replace(/`/g, "")
      // 只刪 markdown 標記,一般文字的 x>y、C#、5 * 3、A^* 保留(巡檢 12-18 14:47)
      .replace(/^[ \t]*>[ \t>]*/gm, "")                     // 行首引用 > 
      .replace(/^[ \t]{0,3}#{1,6}(?=[ \t]|$)[ \t]*/gm, "")   // 行首標題 ## 
      .replace(/^[ \t]*(?:\*[ \t]*){3,}$/gm, "")             // 分隔線 *** 與 * * *
      .replace(/^([ \t]*)\*[ \t]+/gm, "$1")                  // 行首清單 * 
      .replace(/\uE020(\d+)\uE021/g, function (m, i) { return keep[+i]; }).trim();
  }
  function stripMd(t) { return mdChars(mdEmph(t)); }
  // ---- md strip end
  function aiPrompt(c, p, si) {
    var st = c.steps[si] || {};
    var q = stripMd(p.q); if (q.length > 1400) q = q.slice(0, 1400) + "…";
    return "我是南臺科大學生，正在學「" + c.title + "」的「" + (st.title || "") + "」。\n" +
      "請用繁體中文，以考試寫法（已知 / 求 / 觀念 / 逐步計算含單位 / 檢查）帶我解下面這題，並解釋每一步為什麼要這樣做、對應課本上的哪個專業觀念。" +
      "請先只給第一步提示，等我回覆後再繼續。\n\n【題目】" + q +
      (p.answer ? "\n\n【參考答案（請幫我確認並解釋）】" + stripMd(p.answer) : "") + "\n\n【我卡住的地方】";
  }
  function copyText(t, btn) {
    function ok() {   // 連點:原文只在第一次記,計時器重來,不會把「已複製」記成原文
      if (!btn) return;
      if (btn._cpT) clearTimeout(btn._cpT); else btn._cpO = btn.innerHTML;
      btn.innerHTML = ico("check") + " 已複製";
      btn._cpT = setTimeout(function () { btn.innerHTML = btn._cpO; btn._cpT = 0; }, 1400);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, fallback); else fallback();
    // 備援:textarea 固定在畫面頂端、透明、唯讀(不跳頁、不叫出鍵盤;16px 免 iOS 放大),iOS 要 setSelectionRange 才選得到
    function fallback() {
      var ta = document.createElement("textarea"), back = document.activeElement, done = false;
      ta.value = t; ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;padding:0;border:0;opacity:0;font-size:16px";
      document.body.appendChild(ta);
      try { ta.focus({ preventScroll: true }); ta.select(); ta.setSelectionRange(0, t.length); done = document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(ta);
      if (back && back.focus) back.focus({ preventScroll: true });
      if (done) ok(); else copyBox(t, btn);
    }
  }
  function copyBox(t, from) {   // 自動複製失敗:底部卡片放唯讀文字,讓使用者長按複製
    var b = document.getElementById("copybox");
    if (!b) {
      b = document.createElement("div"); b.id = "copybox"; b.setAttribute("role", "dialog"); b.setAttribute("aria-label", "手動複製");
      b.innerHTML = '<div class="cb-h"><b>自動複製失敗，請長按複製</b><button class="cb-x" aria-label="關閉">' + ico("x") + "</button></div><textarea readonly></textarea>";
      document.body.appendChild(b);
      b.querySelector(".cb-x").addEventListener("click", copyBoxClose);
    }
    var ta = b.querySelector("textarea");
    if (b.classList.contains("hidden") || !b._back) b._back = from || document.activeElement;   // Safari 點按鈕不會給焦點,所以直接傳按鈕
    ta.value = t; b.classList.remove("hidden");
    // 先全選(桌機直接 Ctrl+C);選取方向往回 = 游標在開頭,畫面停在第一行(下一格再拉回一次,Firefox 會捲到選取尾端)
    ta.focus({ preventScroll: true }); ta.select(); ta.setSelectionRange(0, t.length, "backward"); ta.scrollTop = 0;
    requestAnimationFrame(function () { ta.scrollTop = 0; });
  }
  function copyBoxClose() {   // ×、Esc、換頁都關;焦點還給原本的按鈕
    var b = document.getElementById("copybox"); if (!b || b.classList.contains("hidden")) return;
    b.classList.add("hidden");
    var t = b._back, d = t && t.closest && t.closest("details:not([open])");   // 按鈕在收起的「問 AI」選單裡 → 改給選單按鈕
    if (d) t = d.querySelector("summary");
    if (t && t.focus && document.contains(t)) t.focus({ preventScroll: true });
    b._back = null;
  }
  function askAI(which, c, p, si) {
    var t = aiPrompt(c, p, si), enc = encodeURIComponent(t);
    var url = which === "claude" ? "https://claude.ai/new?q=" + enc : "https://chatgpt.com/?q=" + enc;
    copyText(t);   // 備援:若網站沒吃到預填,直接貼上即可
    window.open(url, "_blank", "noopener");
  }
  // 題目、詳解裡的圖(相圖等):可用 Tab 選到,Enter / Space / 點擊開燈箱
  var ZOOM_IMG = ".prob-orig img, .prob-q img, .prob-sol img";
  function zoomImgs(root) {
    [].forEach.call(root.querySelectorAll(".prob-q img, .prob-sol img"), function (im) {
      if (im.hasAttribute("tabindex")) return;
      im.tabIndex = 0; im.setAttribute("role", "button"); im.setAttribute("aria-label", "放大" + (im.alt ? "：" + im.alt : "圖片"));
    });
  }
  function bindProblems(root, c) {
    if (!root || root._probBound) return; root._probBound = true;
    zoomImgs(root);
    root.addEventListener("change", function (e) {
      var g = e.target.closest("input[data-got]"); if (!g) return;
      var card = g.closest(".prob"); setProbGot(c.id, card.dataset.pid, g.checked); card.classList.toggle("got", g.checked);
      var sum = document.getElementById("probsum"); if (sum) sum.textContent = probSummary(c);
    });
    root.addEventListener("click", function (e) {
      var b = e.target.closest(".pbtn"); if (!b || b.tagName === "SUMMARY") return;
      var card = b.closest(".prob"), f = findProblem(c, card.dataset.pid); if (!f) return;
      var p = f.p, act = b.dataset.act;
      function tog(sel) { var el = card.querySelector(sel); if (!el) return null; el.classList.toggle("hidden"); var on = !el.classList.contains("hidden"); b.classList.toggle("on", on); b.setAttribute("aria-expanded", on ? "true" : "false"); return el; }   // 螢幕報讀器也知道開了沒
      if (act === "plain") { var pl = tog(".prob-plain"); if (pl && !pl.innerHTML) { pl.innerHTML = ico("book") + " " + md(p.plain, true); typeset(pl); } }
      else if (act === "hint") {
        var ol = card.querySelector(".prob-hints"), n = ol.children.length, hs = p.hints || [];
        if (n < hs.length) { var li = document.createElement("li"); li.innerHTML = ico("bulb") + " " + (/^[\s*_]*提示/.test(hs[n]) ? "" : '<b class="cl">提示 ' + (n + 1) + "</b> ") + md(hs[n]).replace(/^<p>|<\/p>\s*$/g, ""); ol.appendChild(li); typeset(li); n++; }
        b.querySelector(".hcnt").textContent = n + "/" + hs.length;
        if (n >= hs.length) b.classList.add("on");
      }
      else if (act === "sol") { var so = tog(".prob-sol"); if (so && !so.innerHTML) { so.innerHTML = probSolHtml(p); zoomImgs(so); typeset(so).then(function () { annotateTerms(so.querySelector(".markdown-body"), c); }); } }
      else if (act === "orig") tog(".prob-orig");
      else if (act === "claude" || act === "chatgpt") askAI(act, c, p, f.si);
      else if (act === "copy") copyText(aiPrompt(c, p, f.si), b);
    });
    root.addEventListener("click", function (e) {
      var im = e.target.closest(ZOOM_IMG); if (!im) return;
      openLB([{ url: im.getAttribute("data-full") || im.getAttribute("src"), caption: im.closest(".prob-orig") ? "原題頁" : im.alt, src: "", page: 0 }], 0, im);   // 關燈箱後焦點回到這張圖
    });
    root.addEventListener("keydown", function (e) {
      var im = e.target.closest && e.target.closest(ZOOM_IMG);
      if (im && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); im.click(); }
    });
  }
  function probSummary(c) {
    var all = allProblems(c), got = all.filter(function (x) { return probGot(c.id, x.p.id); }).length;
    return "共 " + all.length + " 題 · 我會了 " + got + " 題";
  }
  function tabProblems(c) {
    var all = allProblems(c);
    if (!all.length) return '<p class="empty">此課尚無例題。</p>';
    var h = '<div class="pfilter"><span id="probsum" class="progtxt">' + probSummary(c) + "</span>" +
      '<select id="pf-step" aria-label="篩選章節"><option value="">全部章節</option>' + c.steps.map(function (s, i) {
        return (s.problems && s.problems.length) ? '<option value="' + i + '">第 ' + s.step + " 章 " + esc(s.title) + "（" + s.problems.length + "）</option>" : "";
      }).join("") + "</select>" +
      '<select id="pf-lv" aria-label="篩選難度"><option value="">全部難度</option><option>基礎</option><option>考試</option><option>進階</option></select>' +
      '<label class="pf-chk"><input type="checkbox" id="pf-todo"> 只看還不會的</label></div>';
    if (c.glossary && c.glossary.length) h += '<details class="cheat gloss"><summary>' + sumChev() + '全課術語註釋（' + c.glossary.length + ' 條）</summary><dl>' +
      c.glossary.map(function (g) {
        return "<dt>" + esc(g.term) + (g.alias && g.alias.length ? ' <span class="alias">' + esc(g.alias.join(" / ")) + "</span>" : "") +
          (g.url ? ' <a href="' + attr(g.url) + '" target="_blank" rel="noopener" aria-label="延伸閱讀">' + ico("ext") + '</a>' : "") + "</dt><dd>" + esc(g.def) + "</dd>";
      }).join("") + "</dl></details>";
    h += '<div id="plist">' + c.steps.map(function (s, i) {
      if (!s.problems || !s.problems.length) return "";
      return '<div class="pgroup" data-si="' + i + '"><h3>第 ' + s.step + " 章 · " + esc(s.title) +
        ' <a class="pg-back" href="#/c/' + encodeURIComponent(c.id) + "/steps/" + stepTok(c, i) + '">' + ico("arr-l") + " 回本章筆記</a></h3>" +
        s.problems.map(function (p) { return probCardHtml(c, p, i); }).join("") + "</div>";
    }).join("") + "</div>";
    // 篩選沒有結果:一行說明 + 清除篩選(role=status 一直在 DOM 裡,換文字時讀屏才會念)
    h += '<div class="pf-empty"><p id="pf-msg" class="pf-msg" role="status"></p><button type="button" class="btn ghost hidden" id="pf-clear">清除篩選</button></div>' +
      '<div id="pf-undo" class="pf-undo" role="status"></div>';   // 「只看還不會的」時按「我會了」:題卡收起來的說明和「復原」(巡檢 12-28 06:47)
    return h;
  }
  function bindProblemTab(c, si, k, pid) {
    var list = document.getElementById("plist"); if (!list) return;
    bindProblems(list, c);
    function apply() {
      var st = $("#pf-step").value, lv = $("#pf-lv").value, todo = $("#pf-todo").checked, n = 0;
      [].forEach.call(list.querySelectorAll(".pgroup"), function (g) {
        var any = false;
        [].forEach.call(g.querySelectorAll(".prob"), function (card) {
          var f = findProblem(c, card.dataset.pid), show = true;
          if (st !== "" && String(f.si) !== st) show = false;
          if (lv && (f.p.level || "基礎") !== lv) show = false;
          if (todo && probGot(c.id, f.p.id)) show = false;
          card.style.display = show ? "" : "none"; if (show) any = true;
        });
        g.style.display = any ? "" : "none"; if (any) n++;
      });
      var why = [];
      if (st !== "") { var so = $("#pf-step").selectedOptions[0]; why.push(so ? so.textContent.replace(/（\d+）$/, "") : ""); }
      if (lv) why.push(lv);
      if (todo) why.push("只看還不會的");
      $("#pf-msg").textContent = n ? "" : "沒有符合篩選條件的例題（" + why.join("、") + "）。";
      $("#pf-clear").classList.toggle("hidden", !!n);
      xsScan(list); mxOv(list);   // 原本藏起來的題卡現在才量得到寬度
    }
    // 「只看還不會的」勾著時按「我會了」:題卡照篩選收起來(原本留在畫面上,勾之前 5 張、之後還是 5 張;巡檢 12-28 06:47)。
    //   焦點移到下一張還看得到的題卡(沒有就到「沒有符合」的說明或篩選勾選框);畫面底部留一行說明和「復原」。沒勾篩選時不變
    var undo = document.getElementById("pf-undo"), undoT = 0;
    function undoClear() { clearTimeout(undoT); if (undo) undo.innerHTML = ""; }
    function vis(el) { return el.offsetParent !== null; }
    list.addEventListener("change", function (e) {   // bindProblems 先註冊,進度已經存好
      var g = e.target.closest("input[data-got]"); if (!g || !g.checked || !$("#pf-todo").checked) return;
      var card = g.closest(".prob"), cards = [].slice.call(list.querySelectorAll(".prob")), i = cards.indexOf(card), id = card.dataset.pid;
      apply();
      var next = cards.slice(i + 1).filter(vis)[0], to = next;
      if (!to) to = $("#pf-msg").textContent ? $("#pf-msg") : $("#pf-todo");
      if (to !== $("#pf-todo")) to.setAttribute("tabindex", "-1");
      to.focus();
      if (!undo) return;
      clearTimeout(undoT);
      undo.innerHTML = "<span>" + esc(id) + " 已標成「我會了」，先從清單收起來。</span>" + '<button type="button" class="btn ghost">復原</button>';
      undo.querySelector("button").addEventListener("click", function () {
        setProbGot(c.id, id, false); g.checked = false; card.classList.remove("got");
        var sum = document.getElementById("probsum"); if (sum) sum.textContent = probSummary(c);
        apply(); g.focus();
        undo.innerHTML = "<span>已復原：" + esc(id) + " 回到清單。</span>";
        // 這句不用一直黏在底部蓋住題目:讀屏念完(role=status)約 4 秒後清掉(巡檢 12-28 14:47);還能按「復原」的那條不自動消失
        clearTimeout(undoT); var said = undo.innerHTML;
        undoT = setTimeout(function () { if (undo.innerHTML === said) undo.innerHTML = ""; }, 4000);
      });
    });
    ["#pf-step", "#pf-lv", "#pf-todo"].forEach(function (s) { $(s).addEventListener("change", function () { undoClear(); apply(); }); });
    $("#pf-clear").addEventListener("click", function () { undoClear(); $("#pf-step").value = ""; $("#pf-lv").value = ""; $("#pf-todo").checked = false; apply(); $("#pf-step").focus(); });
    var hit = pid ? findProblem(c, pid) : null;  // 搜尋結果 /probs/<題目 id>:篩到該章
    if (hit) si = hit.si;
    if (si !== null && si !== undefined && c.steps[si] && c.steps[si].problems && c.steps[si].problems.length) { $("#pf-step").value = String(si); apply(); }
    var card = hit ? [].find.call(list.querySelectorAll(".prob"), function (x) { return x.dataset.pid === pid; })
      : k != null ? list.querySelectorAll('.pgroup[data-si="' + si + '"] .prob')[k] : null;  // 舊連結 /probs/<章>/<第幾題>:照位置找
    if (card) {
      var go = function () { card.scrollIntoView({ block: "start" }); };
      setTimeout(function () { go(); card.classList.add("flash"); setTimeout(function () { card.classList.remove("flash"); }, 1600); }, 0);  // 等 renderCourse 的 scrollTo(0,0)
      setTimeout(go, 900);  // 上方題卡公式排版完高度會變,再對一次
    }
    typesetLazy(list, ".prob", function (card) { annotateTerms(card.querySelector(".prob-q"), c); });
  }

  /* ---- 術語自動註解:筆記中每個術語第一次出現 → 虛線底 + 浮動說明 + 外部連結 ---- */
  function reEsc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  // 排版完才標術語虛線;MathJax 晚到時,連換幾篇的 typeset 會一起完成:只有畫面上還是這一篇、而且還沒標過才標(巡檢 12-27 「自由度」標 3 次)
  var termSeq = 0;
  function termsAfter(tsEl, nb, c) {
    if (!nb) return;
    var v = String(++termSeq); nb.dataset.tv = v; delete nb.dataset.termed;
    typeset(tsEl).then(function () {
      if (!nb.isConnected || nb.dataset.tv !== v || nb.dataset.termed) return;
      nb.dataset.termed = "1"; annotateTerms(nb, c);
    });
  }
  function annotateTerms(el, c) {
    var G = c.glossary; if (!el || !G || !G.length) return;
    var map = {}, keys = [];
    G.forEach(function (g, gi) {
      [g.term].concat(g.alias || []).forEach(function (k) {
        if (!k || k.length < 2) return; var lk = k.toLowerCase();
        if (!(lk in map)) { map[lk] = gi; keys.push(k); }
      });
    });
    if (!keys.length) return;
    keys.sort(function (a, b) { return b.length - a.length; });
    var re = new RegExp(keys.map(reEsc).join("|"), "gi"), used = {};
    var SKIP = /^(PRE|CODE|A|SCRIPT|STYLE|MJX-CONTAINER|H[1-6]|BUTTON|TEXTAREA|SELECT|DT|SUMMARY|FIGCAPTION)$/;
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        for (var p = n.parentNode; p && p !== el; p = p.parentNode) {
          if (SKIP.test(p.nodeName) || (p.classList && (p.classList.contains("term") || p.classList.contains("prob-acts")))) return NodeFilter.FILTER_REJECT;
        }
        return /\$|\\\(|\\\[|@@MATH/.test(n.nodeValue) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(function (node) {
      var text = node.nodeValue, m, last = 0, frag = null; re.lastIndex = 0;
      while ((m = re.exec(text))) {
        var gi = map[m[0].toLowerCase()];
        if (gi === undefined || used[gi]) continue;
        used[gi] = true; frag = frag || document.createDocumentFragment();
        frag.appendChild(document.createTextNode(text.slice(last, m.index)));
        var g = G[gi], sp = document.createElement("span");
        sp.className = "term"; sp.tabIndex = 0; sp.textContent = m[0];
        var tip = document.createElement("span"); tip.className = "tip";
        tip.innerHTML = "<b>" + esc(g.term) + "</b>" + (g.alias && g.alias.length ? ' <i>' + esc(g.alias.join(" / ")) + "</i>" : "") +
          "<br>" + esc(g.def) + (g.url ? '<br><a href="' + attr(g.url) + '" target="_blank" rel="noopener">延伸閱讀' + EXT + '</a>' : "");
        sp.appendChild(tip); frag.appendChild(sp); last = m.index + m[0].length;
      }
      if (frag) { frag.appendChild(document.createTextNode(text.slice(last))); node.parentNode.replaceChild(frag, node); }
    });
  }

  /* ---- notes ---- */
  function tabNotes(c, idx) {
    if (!c.notes.length) return '<p class="empty">此課尚無可顯示的筆記。</p>';
    idx = Math.min(idx || 0, c.notes.length - 1);
    return '<div class="noteswrap"><div class="nlwrap"><button type="button" class="nl-arr nl-prev" aria-label="往前捲" hidden>' + ico("chev-l") + '</button><button type="button" class="nl-arr nl-next" aria-label="往後捲" hidden>' + ico("chev-r") + '</button><div class="notelist">' + c.notes.map(function (n, i) {
      return '<button class="noteitem ' + (i === idx ? "active" : "") + '" data-i="' + i + '" title="' + attr(n.title) + '">' + esc(n.title) + (n.primary ? ' <span class="pill">主要</span>' : "") + "</button>";
    }).join("") + '</div></div><article class="markdown-body" id="notebody">' + noteMd(c.notes[idx]) + "</article></div>";
  }
  // 手機的筆記清單是橫捲:選中項在畫面外就只橫向捲過去(不動整頁)
  function noteItemShow(list, b) {
    if (!b || list.scrollWidth <= list.clientWidth) return;
    var d = b.getBoundingClientRect().left - list.getBoundingClientRect().left;
    // 兩端有捲動鍵時,選中的那顆從按鈕實色區外再空 2px 開始(同 nlScroll 的停點);按鈕底色在按鈕寬度收邊,不再往外漸層,左框不會被吃掉
    var pad = nlBtnW(list) + 2;
    if (d < (list.scrollLeft > 4 ? pad : 0) || d + b.offsetWidth > list.clientWidth - pad) list.scrollLeft += d - pad;
    nlMore(list);
  }
  // 手機筆記膠囊列:左右還有膠囊時,兩端是兩顆真的按鈕(‹ ›,40px 寬、整顆實色底):點了只捲動,不會點到底下露一半的膠囊而換篇
  // 「減少動態效果」開著就直接跳,不做平滑捲動(步驟展開、膠囊列按鈕共用)
  function scrollBeh() { return matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"; }
  function nlMore(list) {
    var w = list && list.parentNode; if (!w || !w.classList.contains("nlwrap")) return;
    var nx = w.querySelector(".nl-next"), pv = w.querySelector(".nl-prev");
    var showN = list.scrollLeft + list.clientWidth < list.scrollWidth - 4, showP = list.scrollLeft > 4;
    // 鍵盤/讀螢幕的焦點停在要藏起來的那顆按鈕上:先移到另一顆按鈕(還看得到的話)或選中的膠囊,焦點不會掉回 body
    var ae = document.activeElement, lose = (ae === nx && nx && !showN) || (ae === pv && pv && !showP);
    if (lose) {
      var to = ae === nx ? (showP ? pv : null) : (showN ? nx : null);
      if (to) to.hidden = false;
      else to = list.querySelector(".noteitem.active") || list.querySelector(".noteitem");
      if (to) {
        to.focus({ preventScroll: true });
        // 落到膠囊上:把它捲進畫面,焦點框看得到(按鈕本來就在畫面內,不用捲)
        if (to.classList.contains("noteitem")) to.scrollIntoView({ inline: "nearest", block: "nearest", behavior: scrollBeh() });
      }
    }
    if (nx) nx.hidden = !showN;
    if (pv) pv.hidden = !showP;
  }
  // 按「›」:右邊第一顆沒露完整的膠囊,捲到它的左緣停在左按鈕實色區右邊;按「‹」:左邊第一顆沒露完整的,捲到它的右緣停在右按鈕實色區左邊。
  // 停在膠囊的邊界,不會切一半(找不到就退回捲 80% 寬)
  // 按鈕寬:量看得到的那顆(和 style.css .nl-arr 的 width 一致);兩顆都藏(不會發生在按鈕被點時)才用預設 40
  var NL_BTN = 40;
  function nlBtnW(list) { var b = list.parentNode.querySelector(".nl-arr:not([hidden])"); return (b && b.offsetWidth) || NL_BTN; }
  function nlScroll(list, dir) {
    var L = list.getBoundingClientRect(), its = [].slice.call(list.querySelectorAll(".noteitem")), to = null, bw = nlBtnW(list);
    // 停的位置:那顆膠囊從 bw + 2(按鈕實色寬 + 膠囊間距)開始,前一顆的外框整個藏在實色裡,不露殘框
    if (dir > 0) { var n = its.filter(function (x) { return x.getBoundingClientRect().right > L.right - bw + 1; })[0]; if (n) to = list.scrollLeft + n.getBoundingClientRect().left - L.left - (bw + 2); }
    else { var p = its.filter(function (x) { return x.getBoundingClientRect().left < L.left + bw - 1; }).pop(); if (p) to = list.scrollLeft + p.getBoundingClientRect().right - L.right + (bw + 2); }
    if (to === null) to = list.scrollLeft + dir * list.clientWidth * 0.8;
    list.scrollTo({ left: Math.max(0, to), behavior: scrollBeh() });
  }
  var nlRzT = 0;
  window.addEventListener("resize", function () { if (!nlRzT) nlRzT = requestAnimationFrame(function () { nlRzT = 0; nlMore(main.querySelector(".notelist")); }); });   // 一個畫格最多算一次
  function bindNotes(c) {
    var list = main.querySelector(".notelist"); if (!list) return;
    var nlT = 0;
    list.addEventListener("scroll", function () { if (!nlT) nlT = requestAnimationFrame(function () { nlT = 0; nlMore(list); }); }, { passive: true });   // 一個畫格最多算一次
    [].forEach.call(list.parentNode.querySelectorAll(".nl-arr"), function (b) {
      b.addEventListener("click", function () { nlScroll(list, b.classList.contains("nl-next") ? 1 : -1); });
    });
    noteItemShow(list, list.querySelector(".noteitem.active"));   // #/c/<課>/notes/<i> 深連結
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { nlMore(list); });
    list.addEventListener("click", function (e) {
      var b = e.target.closest(".noteitem"); if (!b) return;
      [].forEach.call(list.querySelectorAll(".noteitem"), function (x) { x.classList.remove("active"); });
      b.classList.add("active"); noteItemShow(list, b);
      history.replaceState(null, "", "#/c/" + encodeURIComponent(c.id) + "/notes/" + noteTok(c, parseInt(b.dataset.i, 10)));
      courseTitle(c, "notes", null, parseInt(b.dataset.i, 10));   // 重新整理、分享都停在這篇;replaceState 不觸發 hashchange
      var nb = document.getElementById("notebody");
      nb.innerHTML = noteMd(c.notes[parseInt(b.dataset.i, 10)]);
      termsAfter(nb, nb, c);
      window.scrollTo(0, 0);
    });
  }
  // 筆記目錄的 #錨點:不交給 hashchange(會被當成路由畫回首頁),直接捲到標題
  // 比對用:只留字母與數字(錨點產生器對 emoji、標點、空白的處理不一致,兩邊都去掉才對得上)
  // \p{} 不能寫成字面:舊版 LINE 內建瀏覽器(iOS 11.3 以前的 WebKit)解析整支 app.js 就 SyntaxError,整站打不開。執行時才建,不支援就用常見文字範圍
  var ANCHOR_RE; try { ANCHOR_RE = new RegExp("[^\\p{L}\\p{N}]", "gu"); } catch (e) { ANCHOR_RE = /[^0-9a-z\u00c0-\u024f\u0370-\u03ff\u0400-\u04ff\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af\uff10-\uff19\uff21-\uff3a\uff41-\uff5a]/g; }
  function anchorKey(t) { return String(t).toLowerCase().replace(ANCHOR_RE, ""); }
  main.addEventListener("click", function (e) {
    var a = e.target.closest('#notebody a[href^="#"]:not([href^="#/"])'); if (!a) return;
    e.preventDefault();
    var id = a.getAttribute("href").slice(1); try { id = decodeURIComponent(id); } catch (x) {}
    var nb = document.getElementById("notebody"), t = null;
    [].some.call(nb.querySelectorAll("[id]"), function (x) { if (x.id === id) { t = x; return true; } });
    if (t && !t.textContent.trim()) {   // <a id="1"></a> 這種空錨點:跳到後面的標題
      var n = t.closest("p") || t; while (n && n !== nb && !/^H[1-6]$/.test(n.tagName)) n = n.nextElementSibling;
      if (n && n !== nb) t = n;
    }
    if (!t) {
      var k = anchorKey(id), hs = [].slice.call(nb.querySelectorAll("h1,h2,h3,h4,h5,h6"));
      t = hs.filter(function (h) { return anchorKey(h.textContent) === k; })[0];
      if (!t && k.length >= 4) {   // 標題後來補了字(「13. 紅綠燈實例 ⭐(期中/練習核心)」):只有一個標題以錨點開頭才跳
        var pre = hs.filter(function (h) { return anchorKey(h.textContent).indexOf(k) === 0; });
        if (pre.length === 1) t = pre[0];
      }
    }
    if (!t) return;
    t.scrollIntoView({ block: "start" });
    if (!t.hasAttribute("tabindex")) t.setAttribute("tabindex", "-1");   // 焦點跟著到標題,不留在目錄
    t.focus({ preventScroll: true });
  });

  /* ---- quiz ---- */
  // 選項每次隨機排列(題庫正解常集中在 A);data-k 保留原始索引供判分
  function shuffled(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function tabQuiz(c) {
    var q = c.quiz; if (!q || !q.items) return '<p class="empty">無測驗。</p>';
    // 課名放不下用省略號,分數不換行(手機上「得分」被拆成兩行;巡檢 12-28 14:47)
    var h = '<div class="qscore" id="qscore"><span class="qs-t">' + esc(q.title || "互動測驗") + '</span>　<span class="qs-n" id="qscore-n">得分 0 / ' + q.items.length + "</span></div>" +
      '<p class="sr-only" id="qlive" aria-live="polite"></p>';   // 作答結果念給螢幕閱讀器(一直在,只換內容)
    if (q.note) h += '<p class="progtxt" style="margin:6px 2px">' + esc(q.note) + "</p>";
    h += '<div class="quiz">' + q.items.map(function (it, i) {
      return '<div class="qcard" data-i="' + i + '"><div class="qq"><span class="qn">Q' + (i + 1) + ".</span>" + esc(it.q) + "</div>" +
        shuffled(it.options.map(function (o, k) { return '<button class="qopt" data-k="' + k + '">' + esc(o) + "</button>"; })).join("") +
        '<div class="qexp hidden"></div></div>';
    }).join("") + "</div>";
    return h;
  }
  function bindQuiz(c) {
    var q = c.quiz, answered = {}, score = 0;
    var wrap = main.querySelector(".quiz"); if (!wrap) return;
    wrap.addEventListener("click", function (e) {
      var opt = e.target.closest(".qopt"); if (!opt) return;
      var card = opt.closest(".qcard"), i = parseInt(card.dataset.i, 10);
      if (answered[i]) return;
      answered[i] = true;
      var k = parseInt(opt.dataset.k, 10), correct = q.items[i].a;
      [].forEach.call(card.querySelectorAll(".qopt"), function (b) {
        var bk = parseInt(b.dataset.k, 10);
        b.classList.add("disabled"); b.setAttribute("aria-disabled", "true");   // 不用 disabled 屬性:按下的鈕會失去焦點,鍵盤使用者回到頁首
        if (bk === correct) b.classList.add("correct");
        if (bk === k && k !== correct) b.classList.add("wrong");
      });
      if (k === correct) score++;
      var exp = card.querySelector(".qexp"); exp.innerHTML = (k === correct ? ico("check") + " 正確。" : ico("x") + " 正解是「" + esc(q.items[i].options[correct]) + "」。") + esc(q.items[i].explain || ""); exp.classList.remove("hidden");
      document.getElementById("qscore-n").textContent = "得分 " + score + " / " + q.items.length;
      document.getElementById("qlive").textContent = "第 " + (i + 1) + " 題" + exp.textContent + " 得分 " + score + " / " + q.items.length;
    });
  }

  /* ---- embed ---- */
  // 手機直放(≤820 寬)或橫放(≤500 高,844×390 內嵌只剩一小條):不內嵌,改成卡片 + 開新視窗;轉向、縮放跨過門檻就重畫
  var EMB_MQ = window.matchMedia ? matchMedia("(max-width:820px), (max-height:500px)") : null, EMB_CUR = null;
  // 只做「卡片 → 內嵌」:桌機暫時變矮(放大 200%、分割畫面)時,不把正在用的 iframe 拆成卡片,使用者的操作才不會不見
  function embedRedraw() {
    if (EMB_CUR && document.body.contains(EMB_CUR.el) && EMB_CUR.el.querySelector(".embed-card") && !(EMB_MQ && EMB_MQ.matches)) { EMB_CUR.el.innerHTML = tabEmbed(EMB_CUR.c); embAutoH(EMB_CUR.el); }
  }
  // 手機直接內嵌的本站模擬頁:iframe 高度 = 內容高度(同源才量得到),頁面只有一層捲軸;內容變高變矮(換分頁、展開)跟著改
  // 量不到(file:// 預覽、讀 contentDocument 丟錯)時維持 CSS 的 70vh 且可捲;第一次量到才關掉 iframe 自己的捲軸
  var EMB_ROS = [];
  function embStop() { EMB_ROS.forEach(function (f) { if (f._ro) { f._ro.disconnect(); f._ro = null; } }); EMB_ROS = []; }
  function embAutoH(root) {
    embStop();
    [].forEach.call(root.querySelectorAll("iframe.emb-auto"), function (f) {
      function fit() {
        try {
          var d = f.contentDocument; if (!d || !d.body) return false;
          // 量 <html> 本身的高度(內容決定);scrollHeight 不會小於 iframe,內容變矮時縮不回來。上限:萬一內容用 vh 跟著 iframe 長高,不會無限長
          var h = Math.min(Math.ceil(d.documentElement.getBoundingClientRect().height), 8000);
          if (!(h > 0)) return false;
          if (Math.abs(f.offsetHeight - h) > 2) f.style.height = h + "px";
          if (f.getAttribute("scrolling") !== "no") f.setAttribute("scrolling", "no");
          return true;
        } catch (e) { return false; }   // 量不到:維持 CSS 高度,iframe 保持可捲
      }
      f.addEventListener("load", function () {
        if (f._ro) { f._ro.disconnect(); f._ro = null; }   // 重新載入(例如模擬頁內換網址):先停掉舊的
        if (!fit()) return;
        try {
          if (window.ResizeObserver) { f._ro = new ResizeObserver(fit); f._ro.observe(f.contentDocument.body); if (EMB_ROS.indexOf(f) < 0) EMB_ROS.push(f); }
        } catch (e) {}
      });
    });
  }
  if (EMB_MQ) { if (EMB_MQ.addEventListener) EMB_MQ.addEventListener("change", embedRedraw); else if (EMB_MQ.addListener) EMB_MQ.addListener(embedRedraw); }
  function tabEmbed(c) {
    var narrow = !!(EMB_MQ && EMB_MQ.matches);
    var card = function (e) { return narrow && !e.mobileOk; };   // mobileOk(資料標記手機排得下,例如振動模擬):手機也直接內嵌
    // LINE 內建瀏覽器沒有分頁:同一頁開啟,用完按上一頁。其他瀏覽器另開分頁,關掉分頁或按上一頁都能回來
    // (還是卡片的工具,例如晶體 App,頁面上沒有「回課程」,所以不提它)
    var why = IS_LINE ? "這些互動工具需要整個畫面，手機上請點按鈕開啟，可以橫放；用完按上一頁就會回到這裡。"
      : "這些互動工具需要整個畫面，手機上會另開分頁，可以橫放；用完關掉那個分頁，或按上一頁，就會回到這裡。";
    return labCtaHtml(c) + (c.embeds.some(card) ? '<p class="embed-why">' + why + "</p>" : "") + c.embeds.map(function (e) {
      var meta = e.external ? '<div class="embed-meta">' + (e.desc ? esc(e.desc) + "<br>" : "") +
        "外部網站（非本站製作）· 作者 " + esc(e.author || "—") + (e.license ? " · 授權 " + esc(e.license) : "") +
        (e.source ? ' · <a href="' + attr(e.source) + '"' + TGT + ">原始碼" + (IS_LINE ? "" : EXT) + "</a>" : "") + "</div>" : "";
      var desc = !e.external && e.desc ? '<p class="embed-d">' + esc(e.desc) + "</p>" : "";   // 本站工具的說明:卡片、桌機、手機內嵌都放
      // 手機(≤820,多半從 LINE 開):不內嵌,3D 畫布和控制面板在 390 寬會疊在一起、右邊被切;改成一張卡 + 開新視窗的大按鈕
      if (card(e)) return '<div class="embedwrap embed-card"><h3>' + esc(e.title) + "</h3>" + meta + desc +
        '<a class="btn embed-big" href="' + attr(e.rel) + '"' + TGT + ' aria-label="' + attr((IS_LINE ? "開啟：" : "開新視窗：") + e.title + (IS_LINE ? "" : "（另開分頁）")) + '">' + ico("ext") + (IS_LINE ? " 開啟" : " 開新視窗") + "</a></div>";
      // 手機內嵌:高度跟著內容(embAutoH 量到後才關 iframe 捲軸),只有整頁一層捲軸;外層不再加框和內距
      // 「開新視窗」不放進 <h3>(報讀器會把它念進標題);h3 用 inline,連結照舊緊接在標題最後一行後面(巡檢 12-19 14:47)
      return '<div class="embedwrap' + (narrow && !e.external ? " emb-inline" : "") + '"><div class="emb-head"><h3>' + esc(e.title) + '</h3><a class="embed-open" href="' + attr(e.rel) + '"' + TGT + ">" + (IS_LINE ? "開啟" : "開新視窗" + EXT) + "</a></div>" + meta + desc + '<iframe src="' + attr(e.rel) + '" loading="lazy" title="' + attr(e.title) + '"' +
        (narrow && !e.external ? ' class="emb-auto"' : "") + "></iframe></div>";
    }).join("");
  }
  // 互動學習站(site/lab/,目前只有振動課):學習路徑開頭和互動工具分頁開頭各一張卡;學習站首頁與每週頁有連回這門課
  function labCtaHtml(c) {
    var L = c.lab;
    if (!L || !L.href) return "";
    // 學習站是另一條「16 週」練習路線,和本課「第 0–13 章」的學習進度分開記(巡檢 12-21 22:47:卡片寫 16 週、下方寫 0/14,同學會以為對不上)
    var cov = labChapters(L.chapters);
    return '<a class="practice-cta lab-cta" href="' + attr(L.href) + '">' +
      '<span class="pc-t"><b>互動學習站：' + L.weeks + " 週練習路線</b><span class=\"pc-sub\">" +
      L.lessons + " 課、" + L.questions + " 題" +
      (cov ? "，涵蓋本課" + cov : "") + "。<span class=\"pc-keep\">進度另外記，不算進上面本課各章的學習進度。</span></span></span>" +
      '<span class="pc-go">開始學習 ' + ico("arr-r") + "</span></a>";
  }
  // [0,2,3,4,7,8,10,13] → 「第 0、2–4、7、8、10、13 章」
  function labChapters(a) {
    if (!a || !a.length) return "";
    var out = [], i = 0;
    while (i < a.length) {
      var j = i;
      while (j + 1 < a.length && a[j + 1] === a[j] + 1) j++;
      out.push(j - i >= 2 ? a[i] + "–" + a[j] : j > i ? a[i] + "、" + a[j] : String(a[i]));
      i = j + 1;
    }
    return "第 " + out.join("、") + " 章";
  }
  // 首頁課卡:有學習站的課,卡片下方多一個文字連結(卡片本身是 <a>,連結不能放在裡面)
  function labHomeLink(c) {
    if (!c.lab || !c.lab.href) return "";
    return '<a class="home-lab" href="' + attr(c.lab.href) + '">' +
      "互動學習站（" + c.lab.weeks + " 週練習）" + ico("arr-r") + "</a>";
  }
  // 章末:這一步有對應的互動工具就提示去玩
  function embedCtaHtml(c, si) {
    return (c.embeds || []).filter(function (e) { return e.steps && e.steps.indexOf(si) >= 0; }).map(function (e) {
      return '<a class="practice-cta embed-cta" href="#/c/' + encodeURIComponent(c.id) + '/embed">' +
        '<span class="pc-t"><b>動手玩：' + esc(e.title) + "</b>" + (e.desc ? '<span class="pc-sub">' + esc(e.desc) + "</span>" : "") + "</span>" +
        '<span class="pc-go">打開互動工具 ' + ico("arr-r") + "</span></a>";
    }).join("");
  }

  /* ---------- MIT 式單元頁(第 1 期原型):#/c/<課>/u/<步>[/<段>];行事曆分頁 #/c/<課>/cal[/demo] ----------
     資料(2026-11-17 起每單元一個檔):data/index.js 的 SITE_INDEX.courses[].units = {file, v, steps, demo?};
     那個 file 是小檔 SITE_UNITS[課] = {calendar, units:{n:{…, file, v, en?}}, reviews:{n:{…, file, v, en?}}},行事曆只要它;
     單元頁再載 SITE_UNIT["<課>/<n>"]、練習卷再載 SITE_REVIEW["<課>/<n>"],英文原文(SITE_UNIT_EN / SITE_REVIEW_EN)按開關才下載。
     檔名和版本一律從小檔拿,不自己拼。所有資料文字都跳脫後才顯示,連結一律新分頁 + noopener */
  var USEC = [["goals", "目標"], ["lecture", "講課"], ["recitation", "習題課"], ["check", "檢測"], ["hw", "作業"], ["quiz", "小考"], ["reading", "閱讀"], ["sources", "出處"]];
  var USEC_H = { goals: "單元目標", lecture: "講課重點", recitation: "習題課", check: "概念檢測", hw: "作業", quiz: "小考", reading: "閱讀", sources: "出處與授權" };
  var UINTRO = {   // 段首固定說明(規格 §2:網站樣板提供,單元檔不寫)
    check: "看完講課重點、寫作業之前，自己一個人作答。答錯的題先弄懂，再開始寫作業。",
    hw: "先自己寫。卡住時看提示。寫完按「我已經自己寫過」再對解答。可以和同學討論，但要自己寫一遍。",
    quiz: "計時作答，先寫符號式再代數字。寫完按「我已經自己寫過」再看參考答案和評分標準，自己找出會被扣分的地方。"
  };
  var UHOURS = [["lecture", "講課"], ["recitation", "習題課"], ["concept", "概念檢測"], ["homework", "作業"], ["quiz", "小考"], ["reading", "閱讀"]];
  var UCLS = { stust: "STUST 講義", mit: "MIT 衍生", own: "本站自編", ext: "技術文件／論文" };   // ext:廠商技術文件、期刊論文(規格 §11,著作權屬原公司、原出版社)
  var UWEIGHT = ["補充", "重要", "必會"];
  function unitsInfo(c) {
    var cs = (window.SITE_INDEX && window.SITE_INDEX.courses) || [];
    for (var i = 0; i < cs.length; i++) if (cs[i].id === c.id) return cs[i].units || null;
    return null;
  }
  function hasUnit(c, step) { var u = unitsInfo(c); return !!(u && (u.steps || []).indexOf(step) >= 0); }
  function hrs(n) { return "約 " + Math.round(+n || 0) + " 小時"; }   // 單元頁和行事曆同一種寫法(行事曆的時數是六項加總四捨五入)
  function unitHref(c, step, sec) { return "#/c/" + encodeURIComponent(c.id) + "/u/" + step + (sec ? "/" + sec : ""); }
  function reviewHref(c, n) { return "#/c/" + encodeURIComponent(c.id) + "/review/" + n; }
  // 有單元頁就連單元頁,沒有(或 draft)就連學習路徑那一步
  function stepHref(c, step, draft, sec) {
    if (!draft && hasUnit(c, step)) return unitHref(c, step, sec);
    var si = -1; c.steps.forEach(function (s, i) { if (s.step === step) si = i; });
    return "#/c/" + encodeURIComponent(c.id) + "/steps" + (si >= 0 ? "/" + stepTok(c, si) : "");
  }
  // 題目裡 (a)(b)…、(i)(ii)… 開頭的行各自成段(原本只是換行,手機上小題黏在一起)
  function uSubparts(q) { return String(q || "").replace(/\n(?=\((?:[a-h]|i{1,3}|iv|vi{0,3}|ix|x)\)\s?)/g, "\n\n"); }
  var dataLoads = {}, dataTry = {}, loadGen = 0;
  // 網址:?v=版本;重試過就加 r=次數(弱網截斷的檔可能還在快取裡,換網址才會重新下載)
  function dataSrc(f) { var q = []; if (f.v) q.push("v=" + encodeURIComponent(f.v)); if (dataTry[f.file]) q.push("r=" + dataTry[f.file]); return f.file + (q.length ? "?" + q.join("&") : ""); }
  function loadData(f) {   // f = {file, v}:插 <script>,同一檔只下載一次;失敗可以重試
    if (!f || !f.file || !/^data\/[\w.-]+\.js$/.test(f.file)) return Promise.reject(new Error("bad file"));
    var src = dataSrc(f);
    if (dataLoads[src]) return dataLoads[src];
    var me = dataLoads[src] = new Promise(function (ok, bad) {
      var s = document.createElement("script"); s.src = src; s.setAttribute("data-load", src);
      s.onload = function () { ok(); };
      // 只有快取裡還是自己這次才丟:重試後,卡住的舊請求晚到的 error 不能刪掉重試那次的 promise 和 <script>(巡檢 12-23 14:47)
      s.onerror = function () { if (dataLoads[src] === me) dropData(f); bad(new Error(src)); };
      document.head.appendChild(s);
    });
    return me;
  }
  // 載入不算數:清掉快取的 promise 和 <script>,下次重試換網址重新下載。
  // 弱網下載到一半斷掉時,截斷的檔照樣觸發 onload(只是語法錯誤、什麼都沒定義),所以 ensureCourse 也要呼叫
  function dropData(f) {
    var src = dataSrc(f), s = document.querySelector('script[data-load="' + src + '"]');
    delete dataLoads[src]; if (s && s.parentNode) s.parentNode.removeChild(s);
    dataTry[f.file] = (dataTry[f.file] || 0) + 1;
  }
  // 一門課的完整資料:data/<課>.js 載完併進摘要殼(同一個物件,別處拿著的參照照樣有效);
  // 這門課有 PI 資料庫(counts.lib)就一起載 data/library.js
  function ensureCourse(c) {
    if (!c || !c._stub) return Promise.resolve(c);
    var ix = window.SITE_INDEX || {}, needLib = cnt(c, "lib") > 0 && !D.library && ix.library;
    return Promise.all([loadData({ file: c.file, v: c.v }), needLib ? loadData(ix.library) : null]).then(function () {
      var full = (window.SITE_COURSE || {})[c.id];
      if (!c._stub) return c;   // 同時有兩個呼叫:另一個已經併好了
      // 兩個檔都可能被截斷:都檢查、都丟掉再 throw,按一次重試就兩個一起重抓
      var badLib = needLib && !window.SITE_LIBRARY;
      if (badLib) dropData(ix.library);
      if (!full) dropData({ file: c.file, v: c.v });
      if (badLib || !full) throw new Error(!full ? "no course " + c.id : "no library");
      if (needLib && window.SITE_LIBRARY) { D.library = window.SITE_LIBRARY.library; D.libGloss = window.SITE_LIBRARY.libGloss; }
      for (var k in full) if (Object.prototype.hasOwnProperty.call(full, k)) c[k] = full[k];
      delete c._stub; delete c.noteTitles;
      return c;
    });
  }
  function ensureAll(each) { return Promise.all(D.courses.map(function (c) { return ensureCourse(c).then(function (x) { if (each) each(); return x; }); })); }
  // 卡住的下載(還沒成功的那幾個檔)丟掉,下一次 ensureCourse 換網址重抓
  function resetLoads(c) {
    if (!c || !c._stub) return;
    var ix = window.SITE_INDEX || {}, cf = { file: c.file, v: c.v };
    if (dataLoads[dataSrc(cf)]) dropData(cf);
    if (!D.library && ix.library && dataLoads[dataSrc(ix.library)]) dropData(ix.library);
  }
  // 下載 15 秒還沒好:在「下載中…」下面加說明和重試鈕(still():還在等同一件事)
  var slowT = 0;
  function slowClear() { clearTimeout(slowT); slowT = 0; }
  function slowArm(still, retry) {
    slowClear();
    slowT = setTimeout(function () {
      slowT = 0;
      if (!still() || main.querySelector(".boot-wait")) return;
      var d = document.createElement("div");
      d.className = "boot-wait"; d.setAttribute("role", "status");
      d.innerHTML = "<h2>網路較慢，還在下載</h2><p>下載完成會自動顯示。等很久都沒出現，可以按重試重新下載" + (IS_LINE ? "，或改用手機瀏覽器開" : "") + "。</p>" +
        '<p class="bf-acts"><button type="button">重試</button>' + (IS_LINE ? '<a href="' + attr(lineExtUrl()) + '">用瀏覽器開</a>' : "") + "</p>";   // LINE:openExternalBrowser=1(同 index.html 開機提示)
      d.querySelector("button").addEventListener("click", retry);
      main.appendChild(d);
    }, 15000);
  }
  function uLoadFail(box, msg, retry) {
    box.innerHTML = '<div class="boot-fail" role="alert"><h2>' + esc(msg) + '</h2><p>網路中斷或檔案沒有下載成功。</p><p class="bf-acts"><button type="button">重試</button></p></div>';
    box.querySelector("button").addEventListener("click", retry);
  }
  function safeUrl(u) { return /^https:\/\/[^\s"<>]+$/.test(u || "") ? u : ""; }
  function extLink(url, text) { var u = safeUrl(url); return u ? '<a href="' + attr(u) + '" target="_blank" rel="noopener">' + esc(text) + EXT + "</a>" : esc(text); }
  // 來源標記:收起時一行(文字前綴 + 左框樣式區分三類,不只靠顏色),展開看細節
  function srcTag(o) {
    var cls = UCLS[o.cls] ? o.cls : "own";
    return '<details class="src src-' + cls + '"><summary>' + sumChev() + '<span class="src-line">' + esc(o.line || "來源：" + UCLS[cls]) + "</span></summary>" +
      '<dl class="src-d">' + (o.detail || []).map(function (d) { return "<dt>" + esc(d.k) + "</dt><dd>" + extLink(d.url, d.v) + "</dd>"; }).join("") + "</dl></details>";
  }
  function uKey(c, step, k) { return "stust_u_" + c.id + "_" + step + "_" + k; }
  function uGet(c, step, k) { try { return JSON.parse(lsGet(uKey(c, step, k)) || "null"); } catch (e) { return null; } }
  function uSet(c, step, k, v) { lsSet(uKey(c, step, k), JSON.stringify(v)); }

  // MIT 單元頁和練習卷的麵包屑:首頁 › 課名 › 行事曆 › 目前頁(cur 已跳脫)
  function unitCrumb(c, cur) { var cid = "#/c/" + encodeURIComponent(c.id); return crumbHtml([[cid, esc(c.title)], [cid + "/cal", "行事曆"], [null, cur]]); }
  var uHold = null;   // 直跳區塊的網址 {id, seen}:那一塊出現在畫面上、又捲離之前,捲動標記不改網址
  function renderUnit(c, step, sec) {
    uHold = sec && !USEC.some(function (s) { return s[0] === sec; }) ? { id: sec, seen: false } : null;
    var info = unitsInfo(c), si = -1;
    c.steps.forEach(function (s, i) { if (s.step === step) si = i; });
    if (!info || (info.steps || []).indexOf(step) < 0) {   // 這一步沒有單元頁:回學習路徑那一步
      history.replaceState(null, "", "#/c/" + encodeURIComponent(c.id) + "/steps" + (si >= 0 ? "/" + stepTok(c, si) : ""));
      return renderCourse(c.id, "steps", si >= 0 ? si : 0, null, null);
    }
    var st = c.steps[si] || {}, key = location.hash.split("/").slice(0, 5).join("/");
    setTitle([st.title || "第 " + step + " 步", c.title]);
    main.innerHTML = '<header class="chead">' + unitCrumb(c, esc(st.title || "第 " + step + " 步")) +
      "<h1>" + esc(st.title || "第 " + step + " 步") + '</h1></header><div id="ubody"><p class="boot" role="status">單元資料下載中…</p></div>';
    var box = document.getElementById("ubody");
    function go() {
      box.innerHTML = '<p class="boot" role="status">單元資料下載中…</p>';
      var ust;   // 單元的小檔資訊 {title, …, file, v, en?}:先載課程的 units.js(小檔),再載這個單元自己的檔
      loadData(info).then(function () {
        var U = window.SITE_UNITS && window.SITE_UNITS[c.id];
        ust = U && U.units && U.units[String(step)];
        return ust ? loadData(ust) : null;
      }).then(function () {
        if (location.hash.split("/").slice(0, 5).join("/") !== key) return;   // 下載期間換頁了
        var u = ust && window.SITE_UNIT && window.SITE_UNIT[c.id + "/" + step];
        if (!u) return uLoadFail(box, "找不到這個單元的資料", go);
        main.innerHTML = unitHtml(c, u, step, ust);
        bindUnit(c, u, step, ust);
        lastSet(c, si);   // 完整單元頁也算閱讀紀錄(首頁「你在第幾站」)
        var t = typeset(main);
        if (sec && sec !== "goals") { uJump(sec, false); t.then(function () { uJump(sec, false); }); }
      }, function () { uLoadFail(box, "單元資料載入失敗", go); });
    }
    go();
  }
  function uJump(sec, focus) {
    var el = document.getElementById("u-" + sec); if (!el) return;
    el.scrollIntoView({ block: "start", behavior: "auto" });
    if (focus) { var h = el.querySelector("h2"); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
  }
  function unitHtml(c, u, step, info) {   // info = 這個單元的小檔資訊(en 是英文原文檔)
    var tot = 0; UHOURS.forEach(function (k) { tot += +(u.hours || {})[k[0]] || 0; });
    var hasEn = info.en && [].concat(u.lecture || [], u.recitationIntro || [], u.recitation || [], u.concept || [], u.homework || [], u.quiz || []).some(function (x) { return x.en; });
    setTitle([u.title || u.unitTitle, c.title]);
    var h = '<header class="chead unit-head">' + unitCrumb(c, esc(u.title || u.unitTitle)) +
      '<p class="unit-kicker">第 ' + step + " 單元 · " + (u.template === "light" ? "輕量單元（以題庫和閱讀為主）" : "完整單元") + "</p><h1>" + esc(u.title || u.unitTitle) + "</h1>" +
      '<p class="sub">建議時數' + hrs(tot) + "，一頁讀到底；用上方膠囊跳到各段。</p></header>";
    h += '<nav class="uchips" id="uchips" aria-label="單元段落"><div class="uchips-in">' + USEC.filter(function (s) { return uHas(u, s[0]); }).map(function (s) {
      return '<a class="uchip" href="' + unitHref(c, step, s[0]) + '" data-sec="' + s[0] + '">' + s[1] + "</a>";
    }).join("") + "</div></nav>";
    if (hasEn) h += '<div class="utools"><button type="button" class="pbtn uen-btn" aria-pressed="false">顯示英文原文</button><span class="utools-n">只有翻譯自 MIT 的段落有英文原文</span></div>';
    h += usec("goals", goalsHtml(c, u, step));
    h += usec("lecture", (u.lecture || []).map(blockHtml).join(""));
    h += usec("recitation", (u.recitationIntro || []).map(blockHtml).join("") + (u.recitation || []).map(function (p) { return uprobHtml(c, p, "rec"); }).join(""));
    if (uHas(u, "check")) h += usec("check", uIntro("check") + '<p class="uscore" id="uscore" aria-live="polite">已作答 0 / ' + (u.concept || []).length + "</p>" + (u.concept || []).map(function (p) { return uprobHtml(c, p, "check"); }).join(""));
    if (uHas(u, "hw")) h += usec("hw", uIntro("hw") + (u.homework || []).map(function (p) { return uprobHtml(c, p, "hw"); }).join(""));
    h += usec("quiz", uIntro("quiz") + (u.quiz || []).map(function (p) { return uprobHtml(c, p, "quiz"); }).join(""));
    h += usec("reading", readingHtml(u));
    if (u.muddy) h += muddyHtml();
    h += usec("sources", sourcesHtml(u));
    return '<div class="unit">' + h + "</div>";
  }
  // 沒有題目的段整段不顯示(輕量單元 template "light":作業是空陣列、概念檢測可以 0 題;規格 §13.2),膠囊也拿掉
  function uHas(u, sec) { return sec === "check" ? (u.concept || []).length > 0 : sec === "hw" ? (u.homework || []).length > 0 : true; }
  function usec(id, body) { return '<section class="usec" id="u-' + id + '" aria-labelledby="uh-' + id + '"><h2 id="uh-' + id + '">' + USEC_H[id] + "</h2>" + body + "</section>"; }
  function uIntro(k) { return '<p class="uintro">' + ico("info") + " " + UINTRO[k] + "</p>"; }
  function goalsHtml(c, u, step) {
    var got = uGet(c, step, "obj") || {}, have = {};
    // 「練習：」只列這個單元真的有的題目和區塊(輕量單元沒有作業,不留連不到的連結)
    [].concat(u.lecture || [], u.recitationIntro || [], u.recitation || [], u.concept || [], u.homework || [], u.quiz || []).forEach(function (x) { have[x.id] = 1; });
    function cov(o) { return (o.covers || []).filter(function (id) { return have[id]; }); }
    var lab = uLabels(u);   // 「練習：」顯示段落小標題或「段名：題目標題」,不顯示 VIB-8-04 這種 id(和出處段同一套)
    var h = '<h3 class="usub">學完這個單元，你要能：</h3><ul class="uobj">' + (u.objectives || []).map(function (o) {
      return '<li><label><input type="checkbox" data-obj="' + attr(o.id) + '"' + (got[o.id] ? " checked" : "") + '><span class="uobj-t"><b>' + esc(o.id) + "</b> " + keepTail(inl(o.text)) + "</span></label>" +
        (cov(o).length ? '<span class="uobj-cov"><span class="ujlab">練習：</span>' + cov(o).map(function (id) { return '<a href="#" class="ujump" data-jump="' + attr(id) + '">' + (lab[id] || esc(id)) + "</a>"; }).join('<span class="ujsep">、</span>') + "</span>" : "") + "</li>";
    }).join("") + "</ul>";
    if ((u.prereq || []).length) h += '<h3 class="usub">先備知識</h3><ul class="ulist">' + u.prereq.map(function (p) { return "<li>" + inl(p) + "</li>"; }).join("") + "</ul>";
    h += '<h3 class="usub">建議時數（小時）</h3><dl class="uhours">' + UHOURS.filter(function (k) { return +(u.hours || {})[k[0]] > 0; }).map(function (k) { return "<div><dt>" + k[1] + "</dt><dd>" + esc((u.hours || {})[k[0]] || 0) + "</dd></div>"; }).join("") + "</dl>";
    var symMit = u.symMit !== false;   // build 標 symMit:false = 這單元沒有 MIT 寫法(例如 VIB u11 只引 STUST 講義):不放 MIT 欄;舊資料沒有這個欄位就照舊
    if ((u.symbols || []).length) h += '<h3 class="usub">' + (symMit ? "符號對照：本課 ↔ MIT" : "符號與單位") + "</h3>" +
      utableHtml(symMit ? ["意思", "本課", "MIT", "單位"] : ["意思", "本課", "單位"], u.symbols.map(function (s) { return symMit ? [inl(s.mean), "\\(" + esc(s.stust) + "\\)", "\\(" + esc(s.mit) + "\\)", esc(s.unit || "")] : [inl(s.mean), "\\(" + esc(s.stust) + "\\)", esc(s.unit || "")]; }), "usym", true) +
      (symMit ? '<p class="unote">' + ((u.sourceList || []).some(function (s) { return s.cls === "ext"; }) ? "主文用本課教材的符號；讀 MIT 原文時對照這張表。" : "主文用本課（STUST）的符號；讀 MIT 原文時對照這張表。") + "</p>" : "");
    return h;
  }
  function enSlot(o) { return o.en ? '<div class="uen hidden" data-en="' + attr(o.id) + '"></div>' : ""; }
  function blockHtml(b) {
    var w = b.weight === 0 || b.weight === 1 || b.weight === 2 ? '<span class="uw uw-' + b.weight + '">' + UWEIGHT[b.weight] + "</span>" : "";
    var figs = (b.figs || []).filter(function (f) { return f && (f.linkOnly ? f.href : f.url || f.img); });
    var pl = placeFigs(mdCards(md(b.md)), figs.filter(function (f) { return !f.linkOnly; }));   // 有 anchor 的圖插在引用它的那一段 / 那一項正下方
    var rest = pl.rest.concat(figs.filter(function (f) { return f.linkOnly; }));
    var hasCol = pl.rest.length > 0;   // 還有沒錨定的圖:照舊放右欄(桌機)/ 段落下方(窄畫面)
    var t = w + '<div class="markdown-body">' + pl.html + "</div>" + enSlot(b) + (hasCol ? "" : ufigsHtml(b, rest, true)), f = hasCol ? ufigsHtml(b, rest) : "";
    // 週次章放在文字欄裡,不然整個格線會避開浮動的章、少一截寬;「來源」框放在圖後面
    return f ? '<div class="ublk has-figs" id="u-' + attr(b.id) + '"><div class="ublk-g"><div class="ublk-t">' + t + "</div>" + f + "</div>" + srcTag(b) + "</div>"
      : '<div class="ublk' + (pl.placed ? " has-figs" : "") + '" id="u-' + attr(b.id) + '">' + t + srcTag(b) + "</div>";
  }
  // 講義原圖(規格 §14):{url|img, w, h, urlSm?, wSm?, hSm?, caption, alt, src|doc, page, crop, credit?, href?, anchor?};{linkOnly, href, caption, src, page} 只給連結;b.figsMore = 沒放出來的頁數
  // 右欄(沒錨定的圖):每段最多放 2 張縮圖,其餘收成「還有 N 張圖,點開放大看」,從第 3 張開燈箱。
  // inline = 圖都已經插進文字裡了,只剩只給連結的頁和「講義另有 N 頁」:放在文字後面,不開右欄
  var UFIG_MAX = 2;
  function ufigsHtml(b, list, inline) {
    var imgs = list.filter(function (f) { return !f.linkOnly; }), links = list.filter(function (f) { return f.linkOnly; });
    if (!imgs.length && !links.length && !b.figsMore) return "";
    var h = imgs.map(function (f, k) { return k >= UFIG_MAX ? '<span class="ufig-i" hidden ' + figData(f) + "></span>" : figHtml(f); }).join("");
    // 圖欄的尾巴放在同一塊(.ufig-foot):按鈕 =「這段還有幾張圖可以放大看」;說明 =「講義裡還有幾頁沒做成圖,要看去來源」,兩件事用字分開
    var foot = "";
    if (imgs.length > UFIG_MAX) foot += '<button type="button" class="pbtn ufig-more-b" aria-haspopup="dialog" data-k="' + UFIG_MAX + '">' + ico("zoom-in") + " 還有 " + (imgs.length - UFIG_MAX) + " 張圖，點開放大看</button>";
    if (b.figsMore) foot += '<p class="ufig-more">講義另有 ' + (+b.figsMore) + " 頁相關內容沒放上來，見下方「來源」</p>";
    h += links.map(function (f) { return '<p class="ufig-link"><a href="' + attr(f.href) + '" target="_blank" rel="noopener">' + esc(figWhere(f) + (f.caption ? "：" + f.caption : "")) + "（另開分頁）" + EXT + "</a></p>"; }).join("");
    if (foot) h += '<div class="ufig-foot">' + foot + "</div>";
    return inline ? '<div class="ufigs-tail">' + h + "</div>" : '<aside class="ufigs" aria-label="講義原圖">' + h + "</aside>";
  }
  function upart(t, body) { return body ? '<div class="upart"><h4>' + t + '</h4><div class="markdown-body">' + body + "</div></div>" : ""; }
  function uList(a) { return Array.isArray(a) ? (a.length ? "<ul>" + a.map(function (x) { return "<li>" + inl(x) + "</li>"; }).join("") + "</ul>" : "") : md(a); }
  function uprobHtml(c, p, kind, num) {   // num:練習卷的題號(有它就是練習卷的題目)
    var h = '<article class="uprob uprob-' + kind + '" id="u-' + attr(p.id) + '" data-pid="' + attr(p.id) + '"><div class="uprob-h">' + '<span class="uprob-id">' + esc(p.id) + "</span><h3>" + (num ? '<span class="uprob-no">第 ' + num + " 題</span> " : "") + esc(p.title || "") + "</h3>" +   // 題號放進 h3:讀屏的標題清單念得到「第 n 題」
      (p.level ? '<span class="uprob-lv">' + esc(p.level) + "</span>" : "") + (kind === "quiz" && p.time ? '<span class="uprob-lv">' + esc(p.time) + " 分鐘 · " + esc(p.points || "") + " 分</span>" : "") + "</div>";
    if (p.fromBank) h += '<p class="ufrom">延伸自例題 <a href="#/c/' + encodeURIComponent(c.id) + "/probs/" + encodeURIComponent(p.fromBank) + '">' + esc(p.fromBank) + "</a></p>";
    if (num) h += revFrom(c, p);
    h += '<div class="markdown-body uq">' + md(uSubparts(p.q), true) + "</div>" + enSlot(p);
    if (kind === "rec") {
      h += upart("怎麼想", md(p.think)) + upart("推導", md(p.solution)) + upart("檢查", md(p.check)) + upart("答案", md(p.answer)) + upart("常見錯誤", uList(p.pitfalls));
    } else if (kind === "check") {
      h += '<div class="uopts" role="group" aria-label="選項">' + (p.options || []).map(function (o, k) { return '<button type="button" class="qopt" data-k="' + k + '">' + String.fromCharCode(65 + k) + ". " + inl(o) + "</button>"; }).join("") + "</div>" +
        '<div class="qexp uexp" aria-live="polite" tabindex="-1"></div>';   // live 區塊一直在,只換內容(空的時候不佔位)
    } else {
      if ((p.hints || []).length) h += '<ol class="prob-hints"></ol><div class="prob-acts"><button type="button" class="pbtn" data-uact="hint">提示 <span class="hcnt">0/' + p.hints.length + "</span></button></div>";
      h += '<div class="ugate"><button type="button" class="btn" data-uact="tried" aria-expanded="false" aria-controls="ug-' + attr(p.id) + '">我已經自己寫過，看解答</button>' +
        '<span class="ugate-n">這不是真的鎖，只是提醒自己先寫。</span></div><div class="ugated hidden" id="ug-' + attr(p.id) + '"></div>';
    }
    return h + srcTag(p) + "</article>";
  }
  // 單元頁的小表格(符號對照、評分標準):桌機是表格;手機(≤640px,style.css)每列變一張卡,每格前面顯示欄名(data-label)。
  // 格子內容包在 .ut-v 裡(手機上 td 是兩欄 grid,不包的話公式、連結會各自變成一格);空格加 .ut-empty,手機上不顯示。
  // titleNoLabel:第一欄當卡片標題、不顯示欄名(符號表的「意思」)
  // 單元內文(markdown)裡的表格也用 utableHtml:手機排成卡片,不必左右滑(u11 11.3 參數表)。兩欄的表加 umd2:內容自成一行、不掛欄名。表頭有公式的表不改
  // 表頭文字去掉 TeX 當卡片欄名:「自由響應 $x(t)$（$x_0$、$v_0$ 為初始條件）」→「自由響應」;
  // 含公式的括號整段拿掉;去完是空的(整格都是公式)就留公式本身的字母
  function texLabel(t) {
    var x = t.replace(/\$\$[\s\S]*?\$\$|\$[^$]*\$|\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]/g, "\u0000");
    if (x === t) return t;
    x = x.replace(/[（(][^（）()]*\u0000[^（）()]*[）)]/g, "").replace(/\u0000/g, "").replace(/\s+/g, " ").replace(/^[\s、，,：:]+|[\s、，,：:]+$/g, "");
    // 整格都是公式:\omega_n → ωn(希臘字母等用 TEX_U 轉成字元,拿掉 _ ^ { })
    return x || t.replace(/\\[()[\]]|\$/g, "").replace(/\\([a-zA-Z]+)/g, function (m, n) { return TEX_U.hasOwnProperty(n) ? TEX_U[n] : n; }).replace(/[{}^_]/g, "").replace(/\s+/g, " ").trim();
  }
  // keepSmall(筆記):≤3 欄的小表(筆記 09 符號表,轉卡片變 5 張卡反而難讀)、只有一列資料的橫向表(筆記 12 μ 表,轉卡片後看不出欄名)保留原表,
  // 手機上超寬就左右滑 + 右緣淡出 +「左右滑看更多」(tblHint)
  function mdCards(html, keepSmall) {
    if (html.indexOf("<table") < 0) return html;
    var box = document.createElement("div"); box.innerHTML = html;
    [].forEach.call(box.querySelectorAll("table"), function (tb) {
      var ths = [].slice.call(tb.querySelectorAll("thead th")), labels = ths.map(function (x) { return x.textContent.trim(); });
      if (!labels.join("")) return;   // 表頭全空:不轉卡片
      if (keepSmall && (ths.length <= 3 || tb.querySelectorAll("tbody tr").length <= 1)) return;
      labels = labels.map(texLabel);   // 卡片的欄名(::before)只能放純文字:去掉公式;桌機表頭照樣排公式
      var trs = [].slice.call(tb.querySelectorAll("tbody tr")), rows = trs.map(function (tr) { return [].map.call(tr.children, function (x) { return x.innerHTML; }); });
      var w = document.createElement("div"); w.innerHTML = utableHtml(ths.map(function (x) { return x.innerHTML; }), rows, "umd" + (ths.length === 2 ? " umd2" : ""), true, labels);
      var out = w.firstChild, src = ths.concat([].concat.apply([], trs.map(function (tr) { return [].slice.call(tr.children); }))), dst = [].slice.call(out.querySelectorAll("th, td"));
      src.forEach(function (x, i) { ["align", "style"].forEach(function (a) { if (dst[i] && x.hasAttribute(a)) dst[i].setAttribute(a, x.getAttribute(a)); }); });   // 對齊照原表
      tb.parentNode.replaceChild(out, tb);
    });
    return box.innerHTML;
  }
  function utableHtml(heads, rows, cls, titleNoLabel, labels) {   // labels:欄名純文字(heads 是 HTML 時給)
    // 手機卡片的欄名欄 4.6em 放不下 5 個字以上(「講義極點圖例」會折成兩行):這種表改成欄名在上、內容在下(style.css .ut-ltop)
    if ((labels || heads).some(function (x, i) { return !(i === 0 && titleNoLabel) && String(x).replace(/<[^>]*>/g, "").length > 5; })) cls += " ut-ltop";
    return '<div class="utable-w"><table class="utable ' + cls + '"><thead><tr>' + heads.map(function (x) { return "<th>" + x + "</th>"; }).join("") + "</tr></thead><tbody>" +
      rows.map(function (r) {
        return "<tr>" + r.map(function (v, i) {
          return '<td data-label="' + (i === 0 && titleNoLabel ? "" : attr((labels || heads)[i])) + '"' + ((i === 0 || v === "") ? ' class="' + [i === 0 ? "ut-t" : "", v === "" ? "ut-empty" : ""].join(" ").trim() + '"' : "") + '><span class="ut-v">' + v + "</span></td>";
        }).join("") + "</tr>";
      }).join("") + "</tbody></table></div>";
  }
  function ugatedHtml(p) {
    var by = p.solutionBy === "own" && p.cls === "mit" ? "解答為本站自編，原課程未公布解答。" : p.solutionBy === "source" && p.cls === "mit" ? "解答改寫自原課程公布的解答。" : "";
    var h = (by ? '<p class="unote">' + ico("info") + " " + by + "</p>" : "") + upart("解答", md(p.solution)) + upart("答案", md(p.answer)) + upart("常見錯誤", uList(p.pitfalls));
    if (Array.isArray(p.rubric) && p.rubric.length) {
      h += '<div class="upart"><h4>評分標準</h4>' + utableHtml(["小題", "配分", "滿分的寫法", "部分分", "扣分"],
        p.rubric.map(function (r) { return [esc(r.part || ""), esc(r.points || ""), inl(r.full || ""), inl(r.partial || ""), inl(r.deduct || "")]; }), "urub") + "</div>";
    } else if (p.rubric) h += upart("評分重點", md(p.rubric));
    return h;
  }
  // ext 閱讀項目是廠商文件還是論文:build 有給 kind 就用;沒給就看連結(doi.org = 論文,其他網址 = 廠商官網)
  function extKind(r) {
    var k = r.kind || (/^https:\/\/doi\.org\//.test(r.url || "") ? "paper" : r.url ? "vendor" : "");
    return k === "paper" ? "期刊論文" : k === "vendor" ? "技術文件" : UCLS.ext;
  }
  function readingHtml(u) {
    var rs = (u.reading || []).map(function (r, i) { r._i = i; return r; });
    function grp(tier, t) {
      var a = rs.filter(function (r) { return r.tier === tier; }); if (!a.length) return "";
      return '<h3 class="usub">' + t + '</h3><ul class="uread">' + a.map(function (r) {
        var cls = UCLS[r.cls] ? r.cls : "own";
        return '<li id="u-reading-' + r._i + '"><span class="src-pill src-' + cls + '">' + (cls === "ext" ? extKind(r) : UCLS[cls]) + "</span> <b>" + extLink(r.url, r.label) + "</b>" +
          (r.range ? '<span class="uread-r">範圍：' + esc(r.range) + "</span>" : "") + (r.why ? "<p>" + esc(r.why) + "</p>" : "") + "</li>";
      }).join("") + "</ul>";
    }
    return grp("must", "必讀") + grp("optional", "選讀");
  }
  function muddyHtml() {
    return '<div class="umuddy" id="u-muddy"><h3 class="usub"><label for="umuddy-t">這個單元最不懂的一點</label></h3>' +
      '<p class="unote">只存在這個瀏覽器，不會送出到任何地方。在 LINE 裡打開時，關掉後可能會不見。</p>' +
      '<textarea id="umuddy-t" rows="4" placeholder="例如：為什麼臨界阻尼不會振盪？"></textarea>' +
      '<div class="prob-acts"><button type="button" class="pbtn" data-uact="muddy-ai">' + ico("msg") + ' 問 AI</button><button type="button" class="pbtn" data-uact="muddy-copy">' + ico("copy") + " 複製文字</button></div>" +
      '<p class="unote" id="umuddy-st" aria-live="polite"></p></div>';
  }
  // 頁尾授權說明(規格 §11.4 的句子;後面一句是 MIT 翻譯的說明)
  var ULIC = '<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener">CC BY-NC-SA 4.0' + EXT + "</a>授權只涵蓋『MIT 衍生』和『本站自編』兩類內容；STUST 講義、廠商技術文件、期刊論文的文字和圖片，著作權屬原作者、原公司、原出版社。MIT 內容的翻譯是本站自行翻譯，未經 MIT 審閱。" +
    '權利人如需移除內容，請到 <a href="https://github.com/friencdking0000/stust-learning/issues" target="_blank" rel="noopener">GitHub 開 Issue' + EXT + "</a>告知。";
  // 出處段「用在」顯示的名稱(不顯示 lec-2.1-a、reading[0] 這種 id):區塊用自己的小標題,沒有小標題就用前一個小標題加「（續）」;
  // 題目用「段名：題目標題」;閱讀用「閱讀：書名」。回 {id: html}
  function uLabels(u) {
    var lab = {};
    [["lecture", "講課開頭"], ["recitationIntro", "習題課開頭"]].forEach(function (g) {
      var last = "";
      (u[g[0]] || []).forEach(function (b) {
        var m = /^#{2,4}\s+(.+)$/m.exec(b.md || "");
        if (m) last = m[1].replace(/\s*#+\s*$/, "").trim();
        lab[b.id] = m ? inl(last) : last ? inl(last) + "（續）" : g[1];
      });
    });
    [["recitation", "習題課"], ["concept", "概念檢測"], ["homework", "作業"], ["quiz", "小考"]].forEach(function (g) {
      (u[g[0]] || []).forEach(function (p) { lab[p.id] = g[1] + "：" + (p.title ? inl(p.title) : esc(p.id)); });
    });
    (u.reading || []).forEach(function (r, i) { lab["reading[" + i + "]"] = "閱讀：" + esc(r.label || ""); });
    return lab;
  }
  function sourcesHtml(u) {
    var lab = uLabels(u);
    var h = '<p class="unote">每段內容結尾的「來源」可以點開看細節；這裡是整個單元的完整清單，點「用在」可以跳到那一段。</p>';
    ["stust", "ext", "mit", "own"].forEach(function (k) {
      var a = (u.sourceList || []).filter(function (s) { return s.cls === k; }); if (!a.length) return;
      h += '<h3 class="usub">' + { stust: "STUST 講義", ext: "廠商技術文件與期刊論文", mit: "MIT OpenCourseWare 衍生", own: "本站自編" }[k] + "</h3>" +
        '<ul class="usrc">' + a.map(function (s) {
          return '<li class="src-' + k + '"><span class="usrc-l">' + extLink(s.url, s.label) + "</span>" +
            ((s.usedBy || []).length ? '<span class="usrc-u"><span class="ujlab">用在：</span>' + s.usedBy.filter(function (id, i, a) {   // 同一段的續塊名稱相同,只列第一塊
              return a.slice(0, i).every(function (x) { return (lab[x] || x) !== (lab[id] || id); });
            }).map(function (id) { return '<a href="#" class="ujump" data-jump="' + attr(String(id).replace(/\[(\d+)\]$/, "-$1")) + '">' + (lab[id] || esc(id)) + "</a>"; }).join('<span class="ujsep">、</span>') + "</span>" : "") + "</li>";
        }).join("") + "</ul>";
    });
    h += '<p class="ulic">' + ULIC + "</p>";
    return h;
  }

  function bindUnit(c, u, step, info) {
    var root = main.querySelector(".unit"); if (!root) return;
    var all = {}; [].concat(u.recitation || [], u.concept || [], u.homework || [], u.quiz || []).forEach(function (p) { all[p.id] = p; });
    var tried = uGet(c, step, "tried") || {}, answered = {}, nCon = (u.concept || []).length, nAns = 0;
    Object.keys(tried).forEach(function (id) { var a = root.querySelector('.uprob[data-pid="' + id + '"]'); if (a && all[id]) uOpenGate(a, all[id], false); });
    root.addEventListener("click", function (e) {
      var j = e.target.closest(".ujump");
      if (j) {
        e.preventDefault();
        var t = document.getElementById("u-" + j.dataset.jump); if (!t) return;
        t.scrollIntoView({ block: "start" }); t.classList.remove("flash"); void t.offsetWidth; t.classList.add("flash");
        return;
      }
      var ch = e.target.closest(".uchip");
      if (ch) { e.preventDefault(); history.replaceState(null, "", ch.getAttribute("href")); uJump(ch.dataset.sec, true); setChip(ch.dataset.sec); return; }
      var opt = e.target.closest(".uprob-check .qopt");
      if (opt) {
        var art = opt.closest(".uprob"), p = all[art.dataset.pid]; if (!p || answered[p.id]) return;
        answered[p.id] = true; nAns++;
        var k = +opt.dataset.k;
        [].forEach.call(art.querySelectorAll(".qopt"), function (b) { var bk = +b.dataset.k; b.disabled = true; b.classList.add("disabled"); if (bk === p.a) b.classList.add("correct"); if (bk === k && k !== p.a) b.classList.add("wrong"); });
        var ex = art.querySelector(".qexp");
        ex.innerHTML = (k === p.a ? ico("check") + " 答對了。" : ico("x") + " 正解是 " + String.fromCharCode(65 + p.a) + "。") + " " + inl(p.explain || "");
        typeset(ex); ex.focus({ preventScroll: true });   // 選項 disabled 後焦點不會消失
        document.getElementById("uscore").textContent = "已作答 " + nAns + " / " + nCon;
        return;
      }
      var b = e.target.closest("[data-uact]"); if (!b) return;
      var a2 = b.closest(".uprob"), p2 = a2 && all[a2.dataset.pid], act = b.dataset.uact;
      if (act === "hint" && p2) {
        var ol = a2.querySelector(".prob-hints"), n = ol.children.length, hs = p2.hints || [];
        if (n < hs.length) { var li = document.createElement("li"); li.innerHTML = ico("bulb") + ' <b class="cl">提示 ' + (n + 1) + "</b> " + inl(hs[n]); ol.appendChild(li); typeset(li); n++; }
        b.querySelector(".hcnt").textContent = n + "/" + hs.length;
        if (n >= hs.length) { b.classList.add("on"); b.disabled = true; }
      } else if (act === "tried" && p2) {
        tried[p2.id] = 1; uSet(c, step, "tried", tried); uOpenGate(a2, p2, true, true);
      } else if (act === "muddy-ai" || act === "muddy-copy") {
        var tx = document.getElementById("umuddy-t").value.trim(), stt = document.getElementById("umuddy-st");
        if (!tx) { stt.textContent = "先在上面寫下你不懂的地方。"; return; }
        stt.textContent = "";
        if (act === "muddy-copy") return copyText(tx, b);
        var pr = "我是南臺科大學生，正在學「" + c.title + "」的「" + (u.title || "") + "」。請用繁體中文，用白話先講直覺、再講專業定義和公式，幫我弄懂下面這一點。先問我一個問題確認我卡在哪裡。\n\n【我最不懂的一點】" + tx;
        copyText(pr); window.open("https://claude.ai/new?q=" + encodeURIComponent(pr), "_blank", "noopener");
      }
    });
    root.addEventListener("change", function (e) {
      var o = e.target.closest("input[data-obj]"); if (!o) return;
      var got = uGet(c, step, "obj") || {}; if (o.checked) got[o.dataset.obj] = 1; else delete got[o.dataset.obj]; uSet(c, step, "obj", got);
    });
    var mt = document.getElementById("umuddy-t");
    if (mt) { mt.value = lsGet(uKey(c, step, "muddy")) || ""; mt.addEventListener("input", function () { lsSet(uKey(c, step, "muddy"), mt.value); }); }
    // 英文原文:按開關才下載;記住開關
    uEnBind(root, [info.en], function (id) { return ((window.SITE_UNIT_EN || {})[c.id + "/" + step] || {})[id]; });
    var crow = root.querySelector(".uchips-in"); if (crow) crow.addEventListener("scroll", uChipsMore, { passive: true });
    setChip("goals"); uScroll();
  }
  // 膠囊:捲到哪一段就標哪一顆,並把那顆捲進膠囊列;網址跟著換成 /u/<步>/<段>(replaceState,不觸發重畫)
  function setChip(sec) {
    var nav = document.getElementById("uchips"); if (!nav) return;
    var row = nav.querySelector(".uchips-in"), cur = null;
    [].forEach.call(nav.querySelectorAll(".uchip"), function (a) { var on = a.dataset.sec === sec; a.classList.toggle("on", on); if (on) { a.setAttribute("aria-current", "true"); cur = a; } else a.removeAttribute("aria-current"); });
    if (cur && (cur.offsetLeft < row.scrollLeft + (row.scrollLeft > 4 ? TAB_FADE : 0) || cur.offsetLeft + cur.offsetWidth > row.scrollLeft + row.clientWidth - (row.scrollWidth > row.clientWidth ? TAB_FADE : 0))) row.scrollLeft = cur.offsetLeft - (row.scrollWidth > row.clientWidth ? TAB_FADE : 16);   // 左邊留給「‹」漸層
    uChipsMore();
  }
  // 膠囊列右邊還有膠囊時顯示漸層＋›(同分頁列)
  function uChipsMore() { var nav = document.getElementById("uchips"), r = nav && nav.querySelector(".uchips-in"); if (r) { nav.classList.toggle("more", r.scrollLeft + r.clientWidth < r.scrollWidth - 4); nav.classList.toggle("less", r.scrollLeft > 4); } }
  window.addEventListener("resize", uChipsMore);
  var uScrollT = 0;
  function uScroll() {
    // 燈箱開著(轉向、LINE 回彈、resize 也會觸發捲動):不動網址,不然 replaceState 會把燈箱那一筆 {lb} 洗掉,關燈箱時退不回去、留下一筆「返回沒反應」
    if (document.documentElement.classList.contains("lb-lock")) return;
    var nav = document.getElementById("uchips"); if (!nav) return;
    var y = nav.getBoundingClientRect().bottom + 12, sec = "goals";
    USEC.forEach(function (s) { var el = document.getElementById("u-" + s[0]); if (el && el.getBoundingClientRect().top <= y) sec = s[0]; });
    if ((window.innerHeight + window.scrollY) >= document.documentElement.scrollHeight - 4) sec = "sources";   // 捲到底:最後一段太短也算到了
    var a = nav.querySelector(".uchip.on");
    if (!a || a.dataset.sec !== sec) setChip(sec);
    // 網址跟著換成所在段;但網址最後一段是區塊 id(直跳 /u/2/lec-2.5-b、分享出去的連結)而那一塊還在畫面上時不改,
    // 不然 uJump 的 scrollIntoView 一觸發這裡,網址馬上變成 /lecture,複製、重新整理就回不到那一塊
    var m = location.hash.match(/^(#\/c\/[^/]+\/u\/\d+)(?:\/([\w.-]+))?/);
    if (m) {
      var want = m[1] + (sec === "goals" ? "" : "/" + sec), cur = m[2] || "";
      if (location.hash !== want) {
        var ce = uHold && uHold.id === cur && document.getElementById("u-" + cur);
        if (ce && ce.offsetParent === null) ce = null;   // 那一塊在收合的 details 裡或 display:none:永遠不會「出現在畫面上」,直接放行,網址不卡住
        var q = ce && ce.getBoundingClientRect(), vis = q && q.bottom > y && q.top < innerHeight;
        if (vis) uHold.seen = true;
        if (ce && (vis || !uHold.seen)) return;   // 還沒跳到(載入中)或還在畫面上:留著
        uHold = null; history.replaceState(history.state, "", want);   // 保留原本的 state
      }
    }
  }
  window.addEventListener("scroll", function () { if (uScrollT) return; uScrollT = requestAnimationFrame(function () { uScrollT = 0; uScroll(); }); }, { passive: true });

  // 單元頁和練習卷共用:「我已經自己寫過」展開解答(focus:焦點移到解答第一個標題)
  function uOpenGate(art, p, ts, focus) {
    var g = art.querySelector(".ugated"), b = art.querySelector('[data-uact="tried"]'); if (!g) return;
    if (!g.innerHTML) g.innerHTML = ugatedHtml(p);
    g.classList.remove("hidden"); b.setAttribute("aria-expanded", "true"); b.textContent = "已經看過解答"; b.disabled = true;
    if (ts) typeset(g);
    if (focus) { var hh = g.querySelector("h4"); if (hh) { hh.tabIndex = -1; hh.focus({ preventScroll: true }); } }
  }
  // 單元頁和練習卷共用:英文原文開關(按下才下載、記住開關);files = 要下載的原文檔 [{file, v}],look(id) 回這一題的原文
  function uEnBind(root, files, look) {
    var eb = root.querySelector(".uen-btn"); if (!eb) return;
    function show(on) {
      [].forEach.call(root.querySelectorAll("[data-en]"), function (el) {
        var v = look(el.dataset.en);
        if (on && v && !el.innerHTML) {
          el.innerHTML = '<div class="uen-l">英文原文（MIT OpenCourseWare）</div>' + (typeof v === "string" ? md(v) :
            md(v.q) + (v.options ? "<ol type=\"A\">" + v.options.map(function (o) { return "<li>" + inl(o) + "</li>"; }).join("") + "</ol>" : "") + (v.explain ? '<details class="uen-x"><summary>' + sumChev() + "原文解說</summary>" + md(v.explain) + "</details>" : ""));
          el.setAttribute("lang", "en"); typeset(el);
        }
        el.classList.toggle("hidden", !on || !v);
      });
      eb.setAttribute("aria-pressed", on ? "true" : "false"); eb.textContent = on ? "隱藏英文原文" : "顯示英文原文";
    }
    eb.addEventListener("click", function () {
      var on = eb.getAttribute("aria-pressed") !== "true"; lsSet("stust_unit_en", on ? "1" : "0");
      if (!on) return show(false);
      eb.disabled = true; eb.textContent = "英文原文下載中…";
      Promise.all(files.filter(Boolean).map(loadData)).then(function () { eb.disabled = false; show(true); }, function () { eb.disabled = false; eb.textContent = "英文原文載入失敗，再按一次重試"; });
    });
    if (lsGet("stust_unit_en") === "1") eb.click();
  }

  /* ---- 練習卷 #/c/<課>/review/<n>(規格 §10):自學模式,每題各自「我已經自己寫過」,沒有全卷鎖、沒有日期 ---- */
  var RINTRO = "計時作答，中途不看筆記以外的資料。先寫符號式再代數字。全部寫完，再一題一題按『我已經自己寫過』對參考答案和評分標準，自己打分數。數值差 1% 以內或只差最後一位都算對。扣分從該列滿分扣，最低 0 分。分數只是給自己看的，網站不記錄也不收集。";   // §10.2 卷首固定說明
  function renderReview(c, n) {
    var info = unitsInfo(c), cid = encodeURIComponent(c.id);
    if (!info) { history.replaceState(null, "", "#/c/" + cid + "/steps"); return renderCourse(c.id, "steps", 0, null, null); }
    var key = location.hash.split("/").slice(0, 5).join("/"), t0 = "練習卷 " + n;
    setTitle([t0, c.title]);
    main.innerHTML = '<header class="chead">' + unitCrumb(c, esc(t0)) + "<h1>" + esc(t0) + '</h1></header><div id="ubody"><p class="boot" role="status">練習卷下載中…</p></div>';
    var box = document.getElementById("ubody");
    function go() {
      box.innerHTML = '<p class="boot" role="status">練習卷下載中…</p>';
      var U, rst;   // 先載 units.js(小檔),有這份卷子才載卷子自己的檔
      loadData(info).then(function () {
        U = window.SITE_UNITS && window.SITE_UNITS[c.id];
        rst = U && U.reviews && U.reviews[String(n)];
        return rst ? loadData(rst) : null;
      }).then(function () {
        if (location.hash.split("/").slice(0, 5).join("/") !== key) return;   // 下載期間換頁了
        var r = rst && window.SITE_REVIEW && window.SITE_REVIEW[c.id + "/" + n];
        if (!U || (rst && !r)) return uLoadFail(box, "找不到練習卷資料", go);
        if (!r) {   // 行事曆有這一份但卷子還沒寫(ready: false),或卷號不存在
          var cr = ((U.calendar || {}).reviews || [])[n - 1], tt = (cr && cr.title) || t0;
          setTitle([tt, c.title]);
          main.innerHTML = '<header class="chead">' + unitCrumb(c, esc(tt)) + "<h1>" + esc(tt) + '</h1></header><p class="note">' + ico("info") + " " +
            (cr ? "這份練習卷尚未完成。先照行事曆學各單元，卷子完成後行事曆上會變成可以點的連結。" : "沒有這份練習卷。") +
            '</p><p><a class="btn" href="#/c/' + cid + '/cal">回行事曆</a></p>';
          return;
        }
        main.innerHTML = reviewHtml(c, r, n, U);
        bindReview(c, r, n, U, rst);
        typeset(main);
      }, function () { uLoadFail(box, "練習卷載入失敗", go); });
    }
    go();
  }
  function reviewHtml(c, r, n, U) {
    var cid = encodeURIComponent(c.id), byStep = {}, byUnit = {}, items = r.items || [], t = r.title || "練習卷 " + n;
    ((U.calendar || {}).units || []).forEach(function (x) { byStep[x.step] = x; byUnit[x.unit] = x; });
    var after = byUnit[r.after];
    setTitle([t, c.title]);
    var h = '<header class="chead unit-head">' + unitCrumb(c, esc(t)) +
      '<p class="unit-kicker">練習卷 · 自學模式（試作）</p><h1>' + esc(t) + "</h1>" +
      '<p class="sub">' + (after ? "學完第 " + esc(after.step) + " 單元之後寫，" : "") + "一次寫完。共 " + items.length + " 題。</p></header>";
    h += '<dl class="rev-meta"><div><dt>作答時間</dt><dd>' + esc(r.time) + ' 分鐘</dd></div><div><dt>滿分</dt><dd>' + esc(r.points) + " 分</dd></div>" +
      '<div class="rev-wide"><dt>可以帶</dt><dd>' + esc(r.allowed || "") + '</dd></div><div class="rev-wide"><dt>涵蓋單元</dt><dd><ul class="rev-units">' + (r.steps || []).map(function (s) {
        var x = byStep[s] || {};
        return '<li><a href="' + stepHref(c, s, x.draft) + '">第 ' + esc(s) + " 單元" + (x.title ? "　" + esc(x.title) : "") + "</a></li>";
      }).join("") + "</ul></dd></div></dl>";
    h += '<p class="uintro">' + ico("info") + " " + RINTRO + "</p>";
    if (items.some(function (p) { return p.en; })) h += '<div class="utools"><button type="button" class="pbtn uen-btn" aria-pressed="false">顯示英文原文</button><span class="utools-n">只有翻譯自 MIT 的題目有英文原文</span></div>';
    h += '<section class="usec rev-items" aria-labelledby="rh-items"><h2 id="rh-items">題目</h2>' + items.map(function (p, i) { return uprobHtml(c, p, "quiz", i + 1); }).join("") + "</section>";
    h += '<p class="ulic">' + ULIC + "</p>" +
      '<p><a class="btn" href="#/c/' + cid + '/cal">回行事曆</a></p>';
    return '<div class="unit review">' + h + "</div>";
  }
  // 練習卷題目的出處:考到哪些單元;選用題連回原單元的小考,變化題「變化自 <id>」連回那個單元的小考或作業
  function revFrom(c, p) {
    var a = [];
    if ((p.units || []).length) a.push("考到：" + p.units.map(function (s) { return '<a href="' + stepHref(c, s) + '">第 ' + esc(s) + " 單元</a>"; }).join("、"));
    if (p.picked && typeof p.fromUnit === "number") a.push('原題，選自<a href="' + stepHref(c, p.fromUnit, false, "quiz") + '">第 ' + p.fromUnit + " 單元的小考</a>");
    else if (p.fromUnit && p.fromUnit.id) a.push('變化自 <a href="' + stepHref(c, p.fromUnit.step, false, /-H\d+$/.test(p.fromUnit.id) ? "hw" : "quiz") + '">' + esc(p.fromUnit.id) + "</a>");
    return a.length ? '<p class="ufrom">' + a.join('<span class="ufrom-sep"> · </span>') + "</p>" : "";
  }
  function bindReview(c, r, n, U, rst) {
    var root = main.querySelector(".review"); if (!root) return;
    var all = {}, k = "r" + n, tried = uGet(c, k, "tried") || {};
    (r.items || []).forEach(function (p) { all[p.id] = p; });
    Object.keys(tried).forEach(function (id) { var a = root.querySelector('.uprob[data-pid="' + id + '"]'); if (a && all[id]) uOpenGate(a, all[id], false); });
    root.addEventListener("click", function (e) {
      var b = e.target.closest('[data-uact="tried"]'); if (!b) return;
      var a = b.closest(".uprob"), p = a && all[a.dataset.pid]; if (!p) return;
      tried[p.id] = 1; uSet(c, k, "tried", tried); uOpenGate(a, p, true, true);
    });
    // 英文原文:新題在卷子自己的 .en 檔;選用題在原單元的 .en 檔
    var files = [rst.en];
    (r.items || []).forEach(function (p) { var us = p.picked && p.en && (U.units || {})[String(p.fromUnit)]; if (us && us.en && files.indexOf(us.en) < 0) files.push(us.en); });
    uEnBind(root, files, function (id) {
      var p = all[id], m = (window.SITE_REVIEW_EN || {})[c.id + "/" + n] || {};
      return m[id] || (p && p.picked ? ((window.SITE_UNIT_EN || {})[c.id + "/" + p.fromUnit] || {})[id] : undefined);
    });
  }

  /* ---- 行事曆分頁:自學順序(正式,只有順序和時數)/ 班級示範(假日期 2099,只有本機 build 有) ---- */
  function tabCal() { return '<div id="ucal"><p class="boot" role="status">行事曆下載中…</p></div>'; }
  function bindCal(c, demo) {
    var info = unitsInfo(c), box = document.getElementById("ucal"); if (!info || !box) return;
    var canDemo = !!info.demo;
    if (demo && !canDemo) demo = false;
    function go() {
      box.innerHTML = '<p class="boot" role="status">行事曆下載中…</p>';
      var p = demo ? Promise.all([loadData(info), loadData(info.demo)]) : loadData(info);
      p.then(function () {
        if (!document.getElementById("ucal")) return;
        var U = window.SITE_UNITS && window.SITE_UNITS[c.id], cal = demo ? (window.SITE_UNITS_DEMO || {})[c.id] : U && U.calendar;
        if (!cal) return uLoadFail(box, "找不到行事曆資料", go);
        box.innerHTML = calHtml(c, cal, demo, canDemo, U);
        box.querySelector(".ucal-mode") && box.querySelector(".ucal-mode").addEventListener("click", function (e) {
          var b = e.target.closest("button[data-mode]"); if (!b || b.getAttribute("aria-pressed") === "true") return;
          demo = b.dataset.mode === "demo";
          history.replaceState(null, "", "#/c/" + encodeURIComponent(c.id) + "/cal" + (demo ? "/demo" : ""));
          go();
        });
      }, function () { uLoadFail(box, "行事曆載入失敗", go); });
    }
    go();
  }
  function calHtml(c, cal, demo, canDemo, U) {
    var byU = {}; (cal.units || []).forEach(function (x) { byU[x.unit] = x; });
    var h = canDemo ? '<div class="ucal-mode" role="group" aria-label="行事曆模式"><button type="button" class="pbtn" data-mode="self" aria-pressed="' + !demo + '">自學順序</button><button type="button" class="pbtn" data-mode="demo" aria-pressed="' + demo + '">班級示範</button></div>' : "";
    function title(x) { return x ? '<a href="' + stepHref(c, x.step, x.draft) + '">' + esc(x.title || x.unit) + "</a>" : ""; }
    function status(x) {   // 輕量單元(template "light")另外標;template 在 units.js 小檔裡
      if (!(x && !x.draft && hasUnit(c, x.step))) return '<span class="ucal-st">尚未改寫，先看學習路徑</span>';
      var us = U && U.units && U.units[String(x.step)];
      return '<span class="ucal-st ok">' + (us && us.template === "light" ? "輕量單元" : "完整單元") + "</span>";
    }
    // 練習卷:有卷子(ready)才連到卷子頁;示範模式的週次只有卷名,用卷名對回自學行事曆的那一份
    var revs = ((U && U.calendar) || cal).reviews || [];
    function revTitle(r) { return r && r.ready && r.review ? '<a href="' + reviewHref(c, r.review) + '"><b>' + esc(r.title) + "</b></a>" : "<b>" + esc(r ? r.title : "") + "</b>"; }
    function revStatus(r) { return r && r.ready && r.review ? '<span class="ucal-st ok">練習卷</span>' : '<span class="ucal-st">練習卷尚未完成</span>'; }
    if (!demo) {
      var tot = 0; (cal.units || []).forEach(function (x) { tot += +x.hours || 0; });
      h += '<p class="note">' + ico("info") + " 自學模式：照順序學，時數是建議值，沒有日期。「尚未改寫」的單元還沒做成完整單元頁，先用學習路徑。</p>";
      h += '<ol class="ucal"><li class="ucal-hd" aria-hidden="true"><span>順序</span><span>單元</span><span>建議時數</span><span>狀態</span></li>';
      (cal.units || []).forEach(function (x) {
        h += '<li class="ucal-row' + (x.draft ? " draft" : "") + '"><span class="ucal-n">' + esc(x.order) + '</span><span class="ucal-t">' + title(x) + '</span><span class="ucal-h">' + hrs(x.hours) + "</span>" + status(x) + "</li>";
        (cal.reviews || []).forEach(function (r) { if (r.after === x.unit) h += '<li class="ucal-row rev"><span class="ucal-n"></span><span class="ucal-t">' + revTitle(r) + "</span><span class=\"ucal-h\">複習第 " + esc((r.units || []).map(function (k) { return +k.replace(/\D/g, ""); }).join("、")) + " 單元</span>" + revStatus(r) + "</li>"; });
      });
      h += '</ol><p class="progtxt">合計約 ' + tot + " 小時。</p>";
    } else {
      h += '<p class="note warn ucal-demo" role="note">' + ico("alert") + " 示範用日期，不是真的進度。這是「如果照班級上課」的排法範例，日期都在 2099 年。</p>";
      h += '<ol class="ucal demo"><li class="ucal-hd" aria-hidden="true"><span>週</span><span>內容</span><span>作業繳交</span><span>解答公開</span></li>';
      (cal.weeks || []).forEach(function (w) {
        var x = byU[w.unit];
        h += '<li class="ucal-row' + (w.review ? " rev" : x && x.draft ? " draft" : "") + '"><span class="ucal-n">第 ' + esc(w.week) + ' 週</span><span class="ucal-t">' + (w.review ? revTitle(revs.filter(function (r) { return r.title === w.review; })[0] || { title: w.review }) : title(x)) + "</span>" +
          '<span class="ucal-h"><span class="ucal-k">繳交 </span>' + esc(w.due || "") + '</span><span class="ucal-h"><span class="ucal-k">解答公開 </span>' + esc(w.release || "") + "</span></li>";
      });
      h += "</ol>";
    }
    return h;
  }

  /* ---- materials ---- */
  function tabMat(c) {
    var cats = [["lectures", "講義"], ["notes", "筆記檔"], ["data", "數據與工具"], ["external", "外部資源"], ["homework", "作業"]];
    var h = "";
    cats.forEach(function (p) {
      var arr = c.materials[p[0]] || []; if (!arr.length) return;
      h += "<h3>" + p[1] + '</h3><ul class="matlist">' + arr.map(function (m) {
        return '<li><a href="' + attr(m.rel) + '" target="_blank" rel="noopener">' + esc(m.label) + (m.type === "url" ? EXT : "") + "</a>" + (m.desc ? '<span class="mdesc">' + esc(m.desc) + "</span>" : "") + "</li>";
      }).join("") + "</ul>";
    });
    return h || '<p class="empty">無資料。</p>';
  }

  /* ---- PI 資料庫:只連 PI 官網原檔(索引由 _整合/library/make_pi_library.py 產生) ---- */
  var LIBK = { CAT: "型錄", BRO: "手冊", TEC: "技術文", WP: "白皮書", SS: "應用案例", DS: "規格書" };
  var LIBP = "https://www.physikinstrumente.com/fileadmin/user_upload/";
  function libFor(c) { return (D.library || []).filter(function (x) { return x.courses.indexOf(c.id) >= 0; }); }
  function libTitle(x) { return x.kind === "DS" ? x.id + " " + x.t : x.t; }
  function libItem(x) {
    return '<li class="lib-item"><span class="lib-k">' + LIBK[x.kind] + "</span> <b>" + esc(libTitle(x)) + "</b>" +
      (x.zh ? '<span class="mdesc">' + esc(x.zh) + "</span>" : "") +
      '<span class="lib-a"><a href="' + attr(x.url) + '" target="_blank" rel="noopener">官網 PDF（英文）</a>' +
      (x.urlCN ? ' · <a href="' + attr(x.urlCN) + '" target="_blank" rel="noopener">中文版</a>' : "") + "</span></li>";
  }
  function tabLib(c) {
    var L = libFor(c), kinds = Object.keys(LIBK).filter(function (k) { return L.some(function (x) { return x.kind === k; }); });
    return '<p class="note">' + ico("info") + ' 從 PI（Physik Instrumente）官網整理的技術文件，連結直接開官網原檔。也可以問 AI 助教「這章有什麼資料可以看」。</p>' +
      '<div class="lib-bar"><input class="lib-q" type="search" aria-label="搜尋 PI 資料庫（中文、日文、英文或型號）" placeholder="' + (matchMedia("(max-width:820px)").matches ? "中日英或型號" : "搜尋：中文、日文、英文或型號，例如 遲滯、ヒステリシス、hexapod、E-505") + '">' +
      '<div class="chips"><button class="chip link lib-f active" data-k="">全部</button>' +
      kinds.map(function (k) { return '<button class="chip link lib-f" data-k="' + k + '">' + LIBK[k] + "</button>"; }).join("") +
      '</div></div><p class="lib-n"></p><ul class="matlist lib-list">' + L.map(libItem).join("") + "</ul>";
  }
  // 中日文自動翻成英文:D.libGloss = [[英文詞們], [中日文寫法們]];x.g = 這份 PDF 全文出現的詞表索引(make_pi_library.py 產生)
  var LIBCJK = /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]/, libForms = null, libFormMax = 0;
  function libTrans(w) {   // 回傳 [{src, ids}];中日文用最長比對切詞(沒在詞表的字略過),英文只認詞表裡的詞(含複數)
    if (!libForms) {
      libForms = {};
      (D.libGloss || []).forEach(function (g, i) {
        g[1].forEach(function (f) {
          f = f.toLowerCase(); libForms[f] = libForms[f] || [];
          if (libForms[f].indexOf(i) < 0) libForms[f].push(i);   // 中文和日文同字(例:六軸)只記一次
          libFormMax = Math.max(libFormMax, f.length);
        });
      });
    }
    var out = [];
    if (!LIBCJK.test(w)) {
      var ids = [];
      (D.libGloss || []).forEach(function (g, i) {
        if (g[0].some(function (e) { e = e.toLowerCase(); return e === w || (e.length > 3 && w.indexOf(e) === 0 && w.length - e.length <= 2); })) ids.push(i);
      });
      return ids.length ? [{ src: w, ids: ids }] : [];
    }
    for (var p = 0; p < w.length;) {
      for (var n = Math.min(libFormMax, w.length - p); n > 0; n--) {
        var f = w.substr(p, n);
        if (libForms.hasOwnProperty(f)) { out.push({ src: f, ids: libForms[f] }); break; }
      }
      p += n || 1;
    }
    return out;
  }
  function bindLib(c) {
    var L = libFor(c), box = document.getElementById("tabc"), q = box.querySelector(".lib-q"), k = "", G = D.libGloss || [];
    var items = box.querySelectorAll(".lib-item"), txt = L.map(function (x) { return [x.id, x.t, x.zh, x.desc].join(" ").toLowerCase(); });
    var tag = L.map(function (x) { var o = {}; (x.g || []).forEach(function (j) { o[j] = 1; }); return o; });
    function hit(i, w, segs) {   // 原字直接出現,或每個切出的詞都對到(中日原文 / 英文 tag / 英文出現在標題介紹)
      return txt[i].indexOf(w) >= 0 || (segs.length > 0 && segs.every(function (s) {
        return txt[i].indexOf(s.src) >= 0 || s.ids.some(function (j) {
          return tag[i][j] || G[j][0].some(function (e) { return txt[i].indexOf(e.toLowerCase()) >= 0; });
        });
      }));
    }
    function apply() {   // 空白分開的每個詞都要出現
      var ws = q.value.toLowerCase().split(/\s+/).filter(Boolean), n = 0, tr = [];
      var segs = ws.map(function (w) {
        var s = libTrans(w);
        if (LIBCJK.test(w)) s.forEach(function (x) { tr.push(x.src + " → " + x.ids.map(function (j) { return G[j][0][0]; }).join(" / ")); });
        return s;
      });
      L.forEach(function (x, i) {
        var on = (!k || x.kind === k) && ws.every(function (w, wi) { return hit(i, w, segs[wi]); });
        items[i].hidden = !on; if (on) n++;
      });
      box.querySelector(".lib-n").textContent = "顯示 " + n + " / " + L.length + " 份" + (tr.length ? "　自動翻譯：" + tr.join("、") : "");
    }
    q.addEventListener("input", apply);
    box.querySelector(".lib-bar .chips").addEventListener("click", function (e) {
      var b = e.target.closest(".lib-f"); if (!b) return;
      k = b.dataset.k;
      [].forEach.call(box.querySelectorAll(".lib-f"), function (x) { x.classList.toggle("active", x === b); });
      apply();
    });
    apply();
  }
  // 給 AI 助教的精簡清單(約 8k token):規格書只給型號、中文只留第一句、網址共同前綴只寫一次
  var LIBDS = LIBP + "physik_instrumente/files/datasheets/";
  function libCtx(c) {
    var L = libFor(c); if (!L.length) return "";
    return "\n\n【PI 資料庫（可推薦）】\n網址：每行最後的路徑若以 ds/ 開頭，完整網址 = " + LIBDS + " + ds/ 後面的檔名；其他 = " + LIBP + " + 路徑。\n" +
      L.map(function (x) {
        return "- " + LIBK[x.kind] + "|" + (x.kind === "DS" ? x.id : x.t) + "|" + String(x.zh || "").split("｜")[0] + "|" +
          (x.url.indexOf(LIBDS) === 0 ? "ds/" + x.url.slice(LIBDS.length) : x.url.replace(LIBP, ""));
      }).join("\n");
  }

  /* ---------- search ---------- */
  var sidx = null, inSearch = false, preHash = "";
  var searchWait = false, allP = null;   // 搜尋資料下載中(畫面是「搜尋資料下載中…」);allP:進行中的 ensureAll,連續打字只掛一次
  // 摘要用純文字:去掉 markdown 連結/表格與 $;常見 LaTeX 指令換成 Unicode,不認得的整個刪掉(不留指令名),保留原文大小寫
  var TEX_U = {
    alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", varepsilon: "ε", zeta: "ζ", eta: "η", theta: "θ", vartheta: "θ", iota: "ι", kappa: "κ",
    lambda: "λ", mu: "μ", nu: "ν", xi: "ξ", pi: "π", rho: "ρ", sigma: "σ", tau: "τ", upsilon: "υ", phi: "φ", varphi: "φ", chi: "χ", psi: "ψ", omega: "ω",
    Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Xi: "Ξ", Pi: "Π", Sigma: "Σ", Phi: "Φ", Psi: "Ψ", Omega: "Ω",
    cong: "≅", approx: "≈", simeq: "≃", sim: "~", equiv: "≡", neq: "≠", ne: "≠", leq: "≤", le: "≤", geq: "≥", ge: "≥", ll: "≪", gg: "≫", propto: "∝",
    times: "×", cdot: "·", pm: "±", mp: "∓", div: "÷", infty: "∞", partial: "∂", nabla: "∇", sum: "Σ", prod: "Π", int: "∫", oint: "∮", sqrt: "√",
    to: "→", rightarrow: "→", longrightarrow: "→", xrightarrow: "→", leftarrow: "←", uparrow: "↑", downarrow: "↓", updownarrow: "↕", Uparrow: "⇑", Downarrow: "⇓", gets: "←", Rightarrow: "⇒", implies: "⇒", Longrightarrow: "⇒",
    Leftarrow: "⇐", Leftrightarrow: "⇔", iff: "⇔", leftrightarrow: "↔", mapsto: "↦",
    lvert: "|", rvert: "|", vert: "|", mid: "|", lVert: "‖", rVert: "‖", Vert: "‖", langle: "⟨", rangle: "⟩",
    in: "∈", notin: "∉", subset: "⊂", cup: "∪", cap: "∩", forall: "∀", exists: "∃", angle: "∠", perp: "⊥", parallel: "∥", circ: "∘", degree: "°",
    prime: "′", ldots: "…", cdots: "⋯", dots: "…", vdots: "⋮", hbar: "ℏ", ell: "ℓ", quad: " ", qquad: " ",
    dot: "\u0307", ddot: "\u0308"   // 組合字元;snipText 會把它移到字母後面(ẋ ẍ)
  };
  var TEX_FN = /^(?:sin|cos|tan|cot|sec|csc|arcsin|arccos|arctan|sinh|cosh|tanh|log|ln|lg|exp|max|min|sup|inf|lim|det|arg|deg|dim|ker|gcd|Re|Im|mod|bmod)$/;
  var SUPC = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "+": "⁺", "-": "⁻", "−": "⁻", "(": "⁽", ")": "⁾", T: "ᵀ", "∘": "°", "′": "′", "*": "∗" };   // * 用 ∗(stripMd 會刪 *)
  var SUBC = { "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄", "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉", "+": "₊", "-": "₋", "−": "₋", "=": "₌", "(": "₍", ")": "₎",
    a: "ₐ", e: "ₑ", h: "ₕ", i: "ᵢ", j: "ⱼ", k: "ₖ", l: "ₗ", m: "ₘ", n: "ₙ", o: "ₒ", p: "ₚ", r: "ᵣ", s: "ₛ", t: "ₜ", u: "ᵤ", v: "ᵥ", x: "ₓ", β: "ᵦ", γ: "ᵧ", ρ: "ᵨ", φ: "ᵩ", χ: "ᵪ" };
  var SUBK = {}; Object.keys(SUBC).forEach(function (k) { if (k !== "−") SUBK[SUBC[k]] = k; });   // 下標字 → 原字(搜尋用)
  function texName(n) { return TEX_U.hasOwnProperty(n) ? TEX_U[n] : TEX_FN.test(n) ? " " + n + " " : ""; }
  // \uE004 = 隔開用的佔位字:\frac{…}、\text{…} 拆完的結果不會黏到前面的指令(\approx\frac{f}{i} 不會變成不認得的 \approxf)
  function texCmds(s) { return s.replace(/\\([a-zA-Z]+)/g, function (m, n) { return texName(n); }).replace(/\uE004/g, ""); }
  // 整串能變上標字就變;不能的保留 ^ 與括號(e^{-ζωt} → e^(-ζωt)),不然會讀成相減;本來就有括號的不再加一層。\uE002 = ^,最後才換回
  function texSup(s) { s = texCmds(s).trim(); return !s ? "" : /^[0-9+\-−()]+$|^[T∘′*]$/.test(s) ? s.replace(/./g, function (ch) { return SUPC[ch]; }) : s.length === 1 || /^\([^()]*\)$/.test(s) ? "\uE002" + s : "\uE002(" + s + ")"; }
  // 下標同上:ωₙ、xₙ₊₁;不能的 σ_y、T_(1/2)。\uE003 = _(stripMd 會刪 _),最後才換回
  function texSub(s) {
    s = texCmds(s).trim(); if (!s) return "";
    return /^[^\s]+$/.test(s) && s.split("").every(function (ch) { return SUBC.hasOwnProperty(ch); }) ? s.replace(/./g, function (ch) { return SUBC[ch]; }) : s.length === 1 || /^\([^()]*\)$/.test(s) ? "\uE003" + s : "\uE003(" + s + ")";
  }
  var SUBS = "₀-₉₊₋₌₍₎ₐₑₒₓₕ-ₜᵢ-ᵪⱼ";
  // 分子分母:單一符號(可帶上下標)、純數字、本來就有括號或 |…| 才不加括號
  var PAR_RE = new RegExp("^(?:[0-9]+(?:\\.[0-9]+)?|[A-Za-z\\u0370-\\u03ff∞∂∇ℏℓ](?:[_\\uE003](?:[0-9A-Za-z\\u0370-\\u03ff]+|\\([^()]*\\))|[" + SUBS + "]|[\\^\\uE002]?[0-9T*¹²³⁰-⁹⁽⁾′∗ᵀ])*|√?\\([^()]*\\)(?:[\\^\\uE002]?[0-9T*¹²³⁰-⁹⁽⁾′∗ᵀ])*|\\|[^|]*\\|)$");
  function texPar(s) { s = texCmds(s).trim(); return PAR_RE.test(s) ? s : "(" + s + ")"; }
  // 筆記裡的 emoji(🔗 ⭐ ⚠️)不進摘要;↔ 這類箭頭與 © ® ™ 保留
  var EMOJI_RE; try { EMOJI_RE = new RegExp("(?![\\u00a9\\u00ae\\u2122\\u2194-\\u2199])\\p{Extended_Pictographic}|[\\ufe0f\\u200d]", "gu"); } catch (e) { EMOJI_RE = /[\ud83c-\ud83e][\udc00-\udfff]|[\u2600-\u27bf\u2b50\u2b55]|[\ufe0f\u200d]/g; }
  // 附加符號(點、帽子、橫槓、波浪、向量箭頭):組合字元在中文字型裡常畫到旁邊的字上({x}̈),預組字 ẍ 很多字型沒有(方塊),
  // 所以摘要裡一律改寫成文字:ẋ → dx/dt、ẍ → d²x/dt²、x̂ → hat(x)、x̄ → bar(x)、x̃ → tilde(x);晶面指數 1̄ → -1
  // 向量箭頭拿掉只留字母(V⃗₀ → V₀,巡檢 12-19 22:47):前後文已寫「向量」;帽子/橫槓/波浪不能這樣拿掉(X̂ = Xe^(jφ) 會變 X = Xe^(jφ)),
  //   改成組合字實測會畫到下一個字上(X̂e → Xê),所以維持 hat(X)、bar(x)
  var ACC = { dot: "\u0307", ddot: "\u0308", hat: "\u0302", widehat: "\u0302", bar: "\u0304", overline: "\u0304", tilde: "\u0303", widetilde: "\u0303", vec: "\u20d7" };
  var ACCW = { dot: "d", ddot: "d²", hat: "hat", widehat: "hat", bar: "bar", overline: "bar", tilde: "tilde", widetilde: "tilde", vec: "vec" };
  var ACC_N = "(dot|ddot|hat|widehat|bar|overline|tilde|widetilde|vec)(?![a-zA-Z])";
  var ACC_PRE = new RegExp("(\\\\[a-zA-Z]+)(?=\\\\" + ACC_N + ")", "g");
  var ACC_SET = new RegExp("\\\\" + ACC_N + "\\s*\\{\\s*\\\\\\{\\s*([^{}\\s\\\\]|\\\\[a-zA-Z]+)\\s*\\\\\\}\\s*\\}", "g");
  var ACC_ONE = new RegExp("\\\\" + ACC_N + "\\s*(?:\\{\\s*([^{}\\s\\\\]|\\\\[a-zA-Z]+)\\s*\\}|([A-Za-z0-9\\u0370-\\u03ff]|\\\\[a-zA-Z]+))", "g");
  var ACC_MANY = new RegExp("\\\\" + ACC_N + "\\s*\\{([^{}]*)\\}", "g");
  var ACC_LEFT = new RegExp("\\\\" + ACC_N, "g");
  // 大括號裡不只一個字(內層已拆完):字母+下標 → 照單字處理;其他 → \overline{M_{n+1}} → bar(M_(n+1))、\dot{(x+y)} → d(x+y)/dt
  function accMany(m, n, a) {
    a = texCmds(a).trim(); if (!a) return "";   // \dot{}:沒有對象,不輸出 d()/dt
    var mm = /^([A-Za-z0-9\u0370-\u03ff])((?:[₀-₉₊₋₌₍₎ₐₑₒₓₕ-ₜᵢ-ᵪⱼ]|_[0-9A-Za-z\u0370-\u03ff]|\uE003(?:\([^()]*\)|[0-9A-Za-z\u0370-\u03ff]+))*)$/.exec(a);
    if (mm) return mm[1] + ACC[n] + "\uE00C" + mm[2];
    var p = /^\(.*\)$/.test(a) ? a : "(" + a + ")";
    // \uE00D、\uE00E:前後的標記,accWord 依前後的字決定要不要加窄空格(a\dot{xy} → a d(xy)/dt)
    return "\uE004\uE00D" + (n === "dot" ? "d" + p + "\u2060/\u2060dt" : n === "ddot" ? "d²" + p + "\u2060/\u2060dt²" : n === "vec" ? p : ACCW[n] + p) + "\uE00E";   // \vec{…} 多字:只留括號內容
  }
  function accBase(a) { return a.charAt(0) === "\\" ? texName(a.slice(1)) || a.slice(1) : a; }
  var ACC_MARKS = "\u0302\u0303\u0304\u0307\u0308\u20d7";
  var ACC_RE = new RegExp("([A-Za-z0-9\\u0370-\\u03ff])([" + ACC_MARKS + "]+)(\\uE00C?)((?:[₀-₉₊₋₌₍₎ₐₑₒₓₕ-ₜᵢ-ᵪⱼ]|\\uE003(?:\\([^()]*\\)|[0-9A-Za-z\\u0370-\\u03ff]+))*)(\\(t\\))?([⁰¹²³⁴-⁹⁺⁻⁽⁾ᵀ′∗]+|\\uE002(?:\\([^()]*\\)|[0-9A-Za-z\\u0370-\\u03ff]))?", "g");
  // 前面是係數或式子(也包括前一個重音字留下的組合符號、TeX 標記):加窄空格(C dx/dt 不會讀成 cdx;\dot x\dot y → dx/dt dy/dt)
  var ACC_GLUE = /[0-9A-Za-z\u0370-\u03ff\u00b2\u00b3\u00b9\u2070-\u209f\u1d62-\u1d6a\u2c7c)\]\u2032\u2217\u0300-\u036f\u20d0-\u20ff\uE00C\uE00E]/;
  // d…/dt 後面緊接一般字母/數字(不是另一個重音字):也加窄空格(\dot{x}y → dx/dt y)
  function accNext(str, i) { return /[0-9A-Za-z\u0370-\u03ff]/.test(str.charAt(i)) && !ACC_MK.test(str.charAt(i + 1)); }
  var ACC_MK = /[\u0302\u0303\u0304\u0307\u0308\u20d7]/;
  function accWord(s) {
    // ① 預組字拆開(ẋ、ẍ、ẏ、ū…);後面接小寫字母的是一般單字(Völklingen),不動;Å 沒有這些符號,不動
    s = s.replace(/[\u00c0-\u024f\u1e00-\u1eff]/g, function (ch, o, str) {
      var d = ch.normalize ? ch.normalize("NFD") : ch;
      return d !== ch && new RegExp("[" + ACC_MARKS + "]").test(d) && !(/[a-z]/.test(str.charAt(o + 1)) && !ACC_MK.test(str.charAt(o + 2))) ? d : ch;   // ẋẍ:後面的字母自己帶符號,不算單字
    });
    // ② 字母+符號+下標+(t)+上標 整串改寫;「/」兩邊加 U+2060,手機不會在 / 斷行;\ue00b = 窄空格(\s 合併後才換回)
    s = s.replace(ACC_RE, function (m, b, mk, tex, sub, t, sup, o, str) {
      if (!tex && /[a-z]/.test(str.charAt(o + m.length)) && !ACC_MK.test(str.charAt(o + m.length + 1))) return m;   // 原文的組合字後面接小寫字母:一般單字,不改(後面字母自己帶符號的 ẋẍ 除外)
      var k = mk.charAt(mk.length - 1), v = b + sub, w;
      if (k === "\u0304" && /[0-9]/.test(b)) return "-" + v + (t || "") + (sup || "");
      if (k === "\u0307" || k === "\u0308") {
        w = (k === "\u0308" ? "d²" : "d") + v + (t || "") + "\u2060/\u2060" + (k === "\u0308" ? "dt²" : "dt");
        if (sup) w = "(" + w + ")" + sup;
      } else if (k === "\u20d7") w = v + (t || "") + (sup || "");   // 向量:只留字母(V₀)
      else w = { "\u0302": "hat", "\u0304": "bar", "\u0303": "tilde" }[k] + "(" + v + ")" + (t || "") + (sup || "");
      return (o > 0 && ACC_GLUE.test(str.charAt(o - 1)) ? "\ue00b" : "") + w + (/dt²?\)?$/.test(w) && !sup && accNext(str, o + m.length) ? "\ue00b" : "");   // hat(X)e 有括號隔開,不加
    });
    // ③ accMany 的前後標記:前面是係數就加窄空格,後面緊接字母也加
    s = s.replace(/\uE00D/g, function (m, o, str) { return o > 0 && ACC_GLUE.test(str.charAt(o - 1)) ? "\uE00B" : ""; })
      .replace(/\uE00E/g, function (m, o, str) { return /dt²?$/.test(str.slice(Math.max(0, o - 3), o)) && accNext(str, o + 1) ? "\uE00B" : ""; });
    // ④ 剩下的組合附加符號拿掉,摘要裡不留會畫歪的字
    return s.replace(/[\u0300-\u036f\u20d0-\u20ff\uE00C]/g, "");
  }
  // $…$ 裡沒大括號的單字下標照 TeX 只收一個字:\omega_nt → \omega_{n}t(ωₙt,和畫面上 MathJax 排出來的一樣,巡檢 12-18 06:47)
  function mathSub(t) {
    return t.replace(/\$\$[\s\S]*?\$\$|\$[^$\n]+\$/g, function (m) {
      return m.replace(/(^|[^\\])_\s*([A-Za-z0-9])/g, "$1_{$2}");
    });
  }
  function snipText(t) {
    var s = mathSub(mdEmph(t)).replace(/(^|[^!])\[([^\]]*)\]\([^)]*\)/g, "$1$2").replace(/```[\w-]*/g, " ")   // 程式碼框的語言名(```text)
      .replace(/^\s*\|?[\s|:-]*-[\s|:-]*$/gm, " ")                                   // 表格分隔列 |---|---|
      .replace(/^\s*\|.*$/gm, function (l) { return l.replace(/\|/g, " "); })        // 表格列的 |(數學的 |x| 不動)
      .replace(/\\begin\s*\{([bpvBV]?matrix)\}([\s\S]*?)\\end\s*\{\1\}/g, function (m, k, b) {   // 矩陣寫成 [5 0; 0 10]
        var o = { p: "()", v: "||", B: "\uE000\uE001", V: "‖‖" }[k[0]] || "[]";   // \uE000 \uE001 = { }(最後才換回,不會被當 TeX 大括號刪掉)
        return " " + o[0] + b.split(/\\\\/).map(function (r) { return r.replace(/&/g, " ").trim(); }).filter(Boolean).join("; ") + o[1] + " ";
      })
      .replace(ACC_PRE, "$1 ")   // \infty\dot x:點換掉後 \infty 不能黏上 x(變成 \inftyx,∞ 就不見了)
      .replace(ACC_SET, function (m, n, a) { return "\uE000" + accBase(a) + ACC[n] + "\uE00C\uE001"; })   // \ddot{\{x\}} → {ẍ}
      .replace(ACC_ONE, function (m, n, a, b) { return accBase(a || b) + ACC[n] + "\uE00C"; })   // 附加符號放在字母後面(\dot\theta、\hat{X} 也算)
      .replace(/\\(?:begin|end)\s*\{[^}]*\}/g, " ").replace(/\\\\/g, " ")
      // 巡檢 12-20 06:47:貼著括號或標點的 $ 直接刪(「($[C]=…$)」→「([C]=…)」、「$-5\pm j10$。」→「-5± j10。」),其餘 $ 與 & 才換空格
      .replace(/([(（\[「『【。，、；：！？])\$+/g, "$1").replace(/\$+(?=[)）\]」』】。，、；：！？,.;:!?（(])/g, "").replace(/[$&]/g, " ")
      .replace(/\\\|/g, "‖").replace(/\\\{/g, "\uE000").replace(/\\\}/g, "\uE001").replace(/\\([%#_])/g, "$1").replace(/\\[,;:! ]/g, " ")   // \{ \} 先換佔位字,TeX 大括號刪完再換回
      .replace(/\\(?:color|textcolor|label|tag|hspace|vspace|phantom)\s*\{[^{}]*\}/g, "");   // 參數不是內容的指令:連參數一起刪
    s = s.replace(/\\[dt]?frac\s*([0-9A-Za-z])\s*([0-9A-Za-z])/g, "$1/$2");   // \tfrac12 這種不加大括號的寫法
    for (var k = 0, prev = ""; k < 6 && s !== prev; k++) {   // 由內往外拆大括號:上下標、分數、根號、帶參數的指令
      prev = s;
      s = s.replace(ACC_MANY, accMany).replace(/\^\s*\{([^{}]*)\}/g, function (m, a) { return texSup(a); }).replace(/_\s*\{([^{}]*)\}/g, function (m, a) { return texSub(a); })
        .replace(/\\[dt]?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, function (m, a, b) { return "\uE004" + texPar(a) + "/" + texPar(b); })
        .replace(/\\sqrt\s*\{([^{}]*)\}/g, function (m, a) { return "√" + texPar(a); })
        .replace(/\\(?!(?:[dt]?frac|sqrt|d?dot|(?:wide)?hat|bar|overline|(?:wide)?tilde|vec)(?![a-zA-Z]))([a-zA-Z]+)\s*\{([^{}]*)\}/g, function (m, n, a) { return "\uE004" + texName(n) + a; });
    }
    s = texCmds(s.replace(ACC_LEFT, "")).replace(/\^\s*([0-9T∘′*])/g, function (m, a) { return SUPC[a]; }).replace(/\^\s*([A-Za-z\u0370-\u03ff])/g, "\uE002$1")
      // \log_2 N:函數名後面 texCmds 補了空白,底線前接空白不會轉;照 TeX 只收一個字(數字一位、字母後面不接字母),和 \log_{10} → log ₁₀ 一致(巡檢 12-17 22:47)
      .replace(/\b(log|ln|lg|exp|lim|max|min|sup|inf|det) _([0-9]|[A-Za-z](?![A-Za-z]))/g, function (m, f, a) { return f + " " + texSub(a); })
      // 沒大括號的下標(ω_t、x_1);前面要接著字,一般文字的 file_size 不動;後面的字母帶重音(M_r\ddot q)或自己有下標(K_rq_r)時也算單字下標
      // 12-17 14:47:\u7db2\u5740(wiki/Degrees_of_freedom)\u4e0d\u52d5;\u300c\u5f8c\u9762\u81ea\u5df1\u6709\u4e0b\u6a19\u300d\u53ea\u5728\u5e95\u7dda\u524d\u662f\u55ae\u4e00\u5b57\u6bcd\u6642\u6210\u7acb(Full_width_at_half \u7684 h_a \u4e0d\u7b97)
      .replace(/([^\s_])_([0-9]|[A-Za-z\u0370-\u03ff](?![A-Za-z](?![\u0302-\u0308\u20d7_])))/g, function (m, p, a, off, str) {
        var h = str.lastIndexOf("http", off);
        if (h >= 0 && /^https?:\/\/\S*$/.test(str.slice(h, off + 1))) return m;
        if (p === "`") return m;   // 程式碼 `_x_`(12-18 06:47)
        if (/[A-Za-z]/.test(a) && /^[A-Za-z]_/.test(str.slice(off + 3, off + 5)) && /[A-Za-z]/.test(p) && /[A-Za-z]/.test(str.charAt(off - 1)) && str.charAt(off - 2) !== "_") return m;   // 12-17 22:47:前一個字母本身是下標(m_ix_iz_i 的 x 前是 _i)時不跳過
        return p + texSub(a);
      });
    s = accWord(mdChars(s));   // 強調底線在開頭 mdEmph 已處理
    return s.replace(/[{}^\\]/g, "").replace(EMOJI_RE, "").replace(/\uE000/g, "{").replace(/\uE001/g, "}").replace(/\uE002/g, "^").replace(/\uE003/g, "_").replace(/\s+/g, " ").replace(/ ?\uE00B+ ?/g, "\u2009").trim();   // 連續的窄空格和旁邊的空白合成一個
  }
  // 搜尋摘要的切點(巡檢 12-18 22:47):原本直接用字數切(命中前 40、後 60 字),會從英文單字或下標字中間切開(「…hogonality」「…ᵣ…」)
  //   a 前一個字和 a 本身都是「黏在一起的字」(英數、希臘字母、上下標、組合符號、U+2060、/ . _ ′)就往前退,最多 15 字;
  //   退 15 字還在字中間就改往後找邊界(不超過命中處 h0);b 同樣往後走到邊界,最多 15 字
  var SNIP_GLUE = /[A-Za-z0-9\u00c0-\u024f\u0370-\u03ff\u1d00-\u1dbf\u2070-\u209f\u00b2\u00b3\u00b9\u0300-\u036f\u20d0-\u20ff\u2060\/._′]/;
  function snipCut(s, a, b, h0) {
    function glued(i) { return i > 0 && i < s.length && SNIP_GLUE.test(s[i - 1]) && SNIP_GLUE.test(s[i]); }
    var k, a0 = a;
    for (k = 0; k < 15 && glued(a); k++) a--;
    if (glued(a)) { a = a0; for (k = 0; k < 15 && a < h0 && glued(a); k++) a++; }
    if (a < 0) a = 0;
    while (a > 0 && a < h0 && /\s/.test(s[a])) a++;   // 「…」後面不留空白
    for (k = 0; k < 15 && glued(b); k++) b++;
    b = Math.min(b, s.length);
    while (b > a && b < s.length && /\s/.test(s[b - 1])) b--;
    // 不切在 surrogate pair 中間(𝑥、emoji 會變亂碼方塊;巡檢 12-19 06:47)
    if (a > 0 && a < s.length && /[\udc00-\udfff]/.test(s[a]) && /[\ud800-\udbff]/.test(s[a - 1])) a--;
    if (b > 0 && b < s.length && /[\ud800-\udbff]/.test(s[b - 1]) && /[\udc00-\udfff]/.test(s[b])) b++;
    return [a, b];
  }
  // 搜 zeta / cong 這類指令名時也找換好的符號(只收 3 字以上、非 ASCII 的)
  var TEX_ALIAS = {};
  Object.keys(TEX_U).forEach(function (k) { var v = TEX_U[k], lk = k.toLowerCase(); if (k.length >= 3 && /[^\x00-\x7f]/.test(v) && (!TEX_ALIAS[lk] || k === lk)) TEX_ALIAS[lk] = v; });
  // 比對用的字串:轉小寫、去掉 _ 與 _( ) 的括號、下標字換回原字、∗ → *(打 σy 找得到 σ_y,ωn 找得到 ωₙ,Hpq 找得到 H_(pq),A1* 找得到 A1∗)
  // 附加符號不算:ẍ、ẋ 比對時當 x(搜 x 照樣找得到),單獨的組合符號不進 key
  function keyCh(ch) {
    if (KEY_EQ[ch]) ch = KEY_EQ[ch];
    else if (/[０-９Ａ-Ｚａ-ｚ]/.test(ch)) ch = String.fromCharCode(ch.charCodeAt(0) - 0xfee0);   // 全形英數 → 半形(全形標點不動:中文逗號、括號另有規則)
    if (ch === "_" || ch === "\u2060") return ""; if (ch === "∗") return "*"; if (ch === "\u2009") return " "; if (SUBK[ch]) return SUBK[ch];
    if (ch > "\u02ff" && ch.normalize && !/[\uE000-\uF8FF]/.test(ch)) ch = ch.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return ch.toLowerCase().replace(/ς/g, "σ");
  }
  // 同一個符號的不同字碼先統一(keyCh 用;放在 keyCh 後面,snip_test 從 keyCh 起截取也拿得到。巡檢 12-30 22:47:µm 和 μm、∑ 和 Σ、全形 ＦＲＦ 筆數不同);一個字對一個字,標記位置不偏
  var KEY_EQ = { "\u00b5": "μ", "\u2211": "Σ", "\u2206": "Δ", "\u220f": "Π", "\u03d5": "φ", "\u03f5": "ε", "\u03d1": "θ", "\u03f1": "ρ", "\u03d6": "π", "\u03f0": "κ", "\u2126": "ω", "\u212a": "k", "\u3000": " " };
  // m:每個 key 字元在原字串的位置(標 mark 用);noMap 時不記(建索引用)
  function keyMap(s, noMap) {
    var k = "", m = noMap ? null : [], close = -1;
    for (var i = 0; i < s.length; i++) {
      if (s[i] === "_" && s[i + 1] === "(") { var j = s.indexOf(")", i + 2), o = s.indexOf("(", i + 2); if (j > 0 && (o < 0 || o > j)) { close = j; i++; continue; } }
      if (i === close) continue;
      var t = keyCh(s[i]); k += t;
      if (m) for (var n = 0; n < t.length; n++) m.push(i);
    }
    return { k: k, m: m };
  }
  function skey(s) { return keyMap(String(s), true).k; }
  // ---- 搜尋比對(巡檢 12-19 06:47)----
  // \ddot x、\dot x 在摘要裡寫成 d²x/dt²、dx/dt(見 ACCW),搜 ddot / dot 時改找這個寫法(key 裡沒有 U+2060)
  var ACC_ALIAS = { ddot: /d²[^\s\/]{1,12}\/dt²/, dot: /d(?!²)[^\s\/]{1,12}\/dt(?!²)/ };
  var SUPK = {}; Object.keys(SUPC).forEach(function (k) { SUPK[SUPC[k]] = 1; });
  // s[p] 在原文是不是下標或上標:下標字(ᵣ)、上標字(²)、緊接在 _ ^ 後面、或在 _( ) _{ } ^( ) 裡
  function subAt(s, p) {
    var ch = s[p]; if (ch == null) return false;
    if (SUBK[ch] || SUPK[ch]) return true;
    if (s[p - 1] === "_" || s[p - 1] === "^") return true;
    for (var k = p - 1; k > 0 && p - k < 12 && /[A-Za-z0-9,\u0370-\u03ff ]/.test(s[k]); k--) {}
    return k > 0 && (s[k] === "(" || s[k] === "{") && (s[k - 1] === "_" || s[k - 1] === "^");
  }
  // 查詢:q 是比對用的 key;subs 是 q 裡「在查詢原文是下標/上標」的字(M_r 的 r);strict:只有兩個拉丁字母(mr)時要求前後不是字母
  function searchQuery(raw) {
    var r = String(raw).replace(/[{}]/g, ""), km = keyMap(r), subs = [];
    for (var j = 0; j < km.k.length; j++) if (subAt(r, km.m[j])) subs.push(j);
    var q = km.k;   // 附加符號(ddot、dot)先看 ACC_ALIAS:TEX_ALIAS 裡它們是單獨的組合符號,key 裡不會出現
    // one:單一個希臘字母或數學符號(ζ、ω、∑)也可以搜(巡檢 12-29 06:47:打「ζ」完全沒反應);單一個中文字(比)、英文字母仍不搜
    return { q: q, alias: ACC_ALIAS[q] || TEX_ALIAS[q] || null, subs: subs, strict: /^[a-z]{1,2}$/.test(q), one: /^[\u0370-\u03ff\u2100-\u22ff]$/.test(q) };
  }
  // 這個查詢能不能搜:2 字以上,或單一個希臘字母、數學符號。doSearch、render(網址 #/search/…)、findHit、拆詞共用,免得一處改了一處漏
  function canSearch(Q) { return Q.q.length >= 2 || Q.one; }
  // 在 key 裡找所有命中([i, i+n)),逐一檢查;有下標相符的優先。km = keyMap(s)(需要下標判斷時才用得到 m)
  //   from/to:只收原文位置落在 [from, to) 的命中
  function findHit(s, km, Q, from, to) {
    var k = km.k, best = null, list = [], i, m;
    if (canSearch(Q)) for (i = k.indexOf(Q.q); i >= 0; i = k.indexOf(Q.q, i + 1)) list.push([i, Q.q.length]);
    var nq = list.length;   // 前 nq 筆是 q 本身的命中,後面是別名的
    if (Q.alias) {
      if (typeof Q.alias === "string") { for (i = k.indexOf(Q.alias); i >= 0; i = k.indexOf(Q.alias, i + 1)) list.push([i, Q.alias.length]); }
      else { var re = new RegExp(Q.alias.source, "g"); while ((m = re.exec(k))) list.push([m.index, m[0].length]); }
    }
    for (var t = 0; t < list.length; t++) {
      var a = list[t][0], n = list[t][1], isQ = t < nq;
      if (km.m && from != null) { var oa = km.m[a], ob = km.m[a + n - 1] + 1; if (oa < from || ob > to) continue; }
      // 下標相符:查詢裡是下標的字在原文也是下標,不是下標的字在原文也不是($M_{1\,mrad}$ 的 m 在下標裡,不算 M_r)
      var sub = false;
      if (isQ && Q.subs.length && km.m) { sub = true; for (var j = 0; j < n && sub; j++) sub = subAt(s, km.m[a + j]) === (Q.subs.indexOf(j) >= 0); }
      if (isQ && Q.strict && !sub && (/[a-z]/.test(k.charAt(a - 1)) || /[a-z]/.test(k.charAt(a + n)))) continue;
      var h = { i: a, n: n, sub: sub };
      if (sub) return h;
      if (!best) best = h;
    }
    return best;
  }
  // x 要有 ts(標題原文)、raw(內文原文)、tl/text(兩者的 key)、prob;回傳 [{x, th(標題命中), sub}] 排好名
  //   分數:下標相符 +10、標題命中 +2、例題 +1;同分維持原順序
  function rankHits(list, Q) {
    var needMap = Q.subs.length > 0, out = [];
    function look(s, k) {
      if (k.indexOf(Q.q) < 0 && !(Q.alias && (typeof Q.alias === "string" ? k.indexOf(Q.alias) >= 0 : Q.alias.test(k)))) return null;
      if (!needMap && !Q.strict) return { sub: false };
      return findHit(s, needMap ? keyMap(s) : { k: k, m: null }, Q);
    }
    list.forEach(function (x) {
      var ht = look(x.ts, x.tl), hb = ht && ht.sub ? null : look(x.raw, x.text);
      if (!ht && !hb) return;
      var sub = !!((ht && ht.sub) || (hb && hb.sub));
      out.push({ x: x, th: !!ht, sub: sub, s: (sub ? 10 : 0) + (ht ? 2 : 0) + (x.prob ? 1 : 0) });
    });
    return out.sort(function (a, b) { return b.s - a.s; });
  }
  // 多個關鍵字(巡檢 12-27 22:47、12-28 06:47):整串查不到時(「阻尼 共振」)依空白(含全形空白)拆詞,每個詞都命中才列。
  //   punct:頓號、逗號、分號也當分隔(「阻尼、共振」)。拆出來的詞和單一搜尋一樣要 2 字以上(或是 ddot 這類別名),
  //   太短的放進 ignored(畫面上寫「已忽略：比」);同一個詞只算一次。回傳 {Qs, ignored};沒拆出任何可用的詞或跟整串一樣 → null
  //   數字中間的半形逗號是千分位(1,000、10,000),不當分隔(巡檢 12-28 14:47);全部都太短時回 {Qs: [], ignored}
  var TERM_SEP = /[\s\u3000]+/, TERM_SEP_P = /[\s\u3000，,、；;「」『』“”《》]+/;   // 引號、書名號也當分隔:「阻尼」「共振」
  function searchTerms(raw, punct) {
    var src = punct ? String(raw).replace(/(\d),(?=\d)/g, "$1\ue000") : String(raw);
    var out = [], seen = {}, ignored = [], parts = src.split(punct ? TERM_SEP_P : TERM_SEP).filter(Boolean);
    parts.forEach(function (p) {
      p = trimPunct(p.replace(/\ue000/g, ","));   // 拆出來的詞也去頭尾標點和引號(「「阻尼」 共振」;巡檢 12-29 06:47)
      if (!p) return;
      var Q = searchQuery(p); Q.raw = p;
      if (!(canSearch(Q) || Q.alias)) { ignored.push(p); return; }
      if (!seen[Q.q]) { seen[Q.q] = 1; out.push(Q); }
    });
    if (parts.length < 2) return null;
    return { Qs: out, ignored: ignored };
  }
  // 拆詞後的排名:只剩一個詞就是那個詞的單一搜尋,兩個以上每個詞都要中
  function splitSearch(list, raw, punct) {
    var t = searchTerms(raw, punct); if (!t) return null;
    if (!t.Qs.length) { t.ranked = []; return t; }   // 每個詞都太短(「比 率」):沒得搜,只留 ignored 給畫面說明
    t.ranked = t.Qs.length > 1 ? rankAll(list, t.Qs) : rankHits(list, t.Qs[0]);
    return t;
  }
  // 摘要的範圍(多個詞時):每個詞的第一個命中 hs(已排序)。離前一段 160 字內就併進去,太遠就另開一段,最多 3 段;
  //   回傳 [[a, b], …],每段都用 snipCut 修過邊界
  function snipWins(s, hs) {
    var w = [];
    hs.forEach(function (h) {
      var p = w[w.length - 1];
      if (p && h[0] <= p[1]) { p[1] = Math.max(p[1], h[1] + 20); return; }
      if (p && h[1] - p[2] <= 160) { p[1] = Math.max(p[1], h[1] + 20); return; }
      if (w.length < 3) w.push([Math.max(0, h[0] - (w.length ? 20 : 40)), h[1] + (w.length ? 40 : 60), h[0]]);
    });
    return w.map(function (x) { var c = snipCut(s, x[0], Math.min(s.length, x[1]), x[2]); return c; });
  }
  // 每個詞各跑一次 rankHits,全部都命中的才留;分數相加,同分維持原順序。th:每個詞都在標題(摘要從內文開頭取)
  function rankAll(list, Qs) {
    var per = Qs.map(function (Q) { var m = new Map(); rankHits(list, Q).forEach(function (o) { m.set(o.x, o); }); return m; }), out = [];
    list.forEach(function (x) {
      var os = per.map(function (m) { return m.get(x); });
      if (os.some(function (o) { return !o; })) return;
      out.push({ x: x, th: os.every(function (o) { return o.th; }), sub: os.some(function (o) { return o.sub; }), s: os.reduce(function (t, o) { return t + o.s; }, 0) });
    });
    return out.sort(function (a, b) { return b.s - a.s; });
  }
  // s 的 [from, to) 範圍裡每個詞的第一個命中(原字串位置),依位置排好、重疊的合併
  function hitsIn(s, Qs, from, to) {
    var km = keyMap(s), hs = [];
    Qs.forEach(function (Q) { var h = findHit(s, km, Q, from, to); if (h) hs.push([km.m[h.i], km.m[h.i + h.n - 1] + 1]); });
    hs.sort(function (a, b) { return a[0] - b[0]; });
    var out = [];
    hs.forEach(function (h) { var p = out[out.length - 1]; if (p && h[0] <= p[1]) p[1] = Math.max(p[1], h[1]); else out.push(h); });
    return out;
  }
  // doSearch 用的整套決定(search_test / tilde_search_test 直接呼叫):先整串;0 筆才依空白拆詞;
  //   結果還不到 5 筆又有頓號、逗號、分號時,標點也當分隔,比原本多才換(整串就命中的排最前面,不會因此變少)
  //   整串本來就有結果、拆完只剩一個詞時不換(「1,000」不會變成只搜「000」)。每個詞都太短(「比 率」)→ short 列出來
  //   12-30 22:47:空白也是整串不到 5 筆就試拆(「阻尼 ζ」整串 1 筆),比整串多才採用;整串 0 筆時照舊一律採用(畫面要寫已忽略)
  function pickSearch(list, raw, Q, ranked) {
    var split = null, short = null, whole = new Set(ranked.map(function (o) { return o.x; }));
    function wholeFirst(sp) { sp.ranked = sp.ranked.filter(function (o) { return whole.has(o.x); }).concat(sp.ranked.filter(function (o) { return !whole.has(o.x); })); return sp; }
    if (ranked.length < 5) {
      var sw = splitSearch(list, raw, false);
      if (sw && !sw.Qs.length) { if (!ranked.length) short = sw.ignored; sw = null; }
      if (sw && ranked.length && (sw.Qs.length < 2 || sw.ranked.length <= ranked.length)) sw = null;
      if (sw) split = wholeFirst(sw);
    }
    var cur = split ? split.ranked : ranked;
    if (cur.length < 5 && /[，,、；;「」『』“”《》]/.test(raw)) {
      var sp = splitSearch(list, raw, true);
      if (sp && !sp.Qs.length) { if (!cur.length) short = sp.ignored; sp = null; }
      if (sp && ranked.length && sp.Qs.length < 2) sp = null;
      if (sp && sp.ranked.length > cur.length) split = wholeFirst(sp);
    }
    if (split && split.ranked.length >= ranked.length) return { Qs: split.Qs, ranked: split.ranked, split: split };
    return { Qs: [Q], ranked: ranked, split: null, short: !ranked.length && short && short.length ? short : null };
  }
  // 搜尋前去掉頭尾的標點和空白:「阻尼,」「，阻尼」都當「阻尼」(巡檢 12-28 14:47)。網址、標題仍用原字
  //   12-28 22:47 補:全形逗號的千分位(1，000 → 1,000);頭尾成對的引號、括號、書名號(「阻尼」、(阻尼))和「…」也去掉,
  //   只在內層沒有同一種括號時才去(H_(pq)、[M]、[K] 不動);去完不足 2 字、原字串夠長(.5、5.、:=)→ 用原字串
  var PUNCT_END = /^[\s\u3000，,、；;。．.：:！!？?…⋯]+|[\s\u3000，,、；;。．.：:！!？?…⋯]+$/g;
  var PAIRS = { "「": "」", "『": "』", "（": "）", "(": ")", "【": "】", "《": "》", "〈": "〉", "\"": "\"", "“": "”", "‘": "’", "'": "'", "[": "]", "［": "］", "〔": "〕" };
  //   12-29 06:47 補:全形數字先轉半形(１０００);落單的中文引號、括號(「阻尼)也去掉(ASCII 的 ( [ 不動,H_(pq 這類照舊);
  //   單一個希臘字母、數學符號(ζ、ω)不算太短,不退回原字串
  var CJK_Q = "「」『』《》〈〉“”‘’（）【】〔〕［］";
  function cjkPartner(c) { var i = CJK_Q.indexOf(c); return i < 0 ? "" : CJK_Q.charAt(i ^ 1); }
  function trimPunct(raw) {
    var s = String(raw).replace(/[０-９]/g, function (d) { return String.fromCharCode(d.charCodeAt(0) - 0xfee0); })
      .replace(/(\d)，(?=\d{3}(?!\d))/g, "$1,"), o = s, prev;
    do {
      prev = s; s = s.replace(PUNCT_END, "");
      var op = s.charAt(0), cl = PAIRS[op], inner = s.slice(1, -1);
      if (cl && s.length > 2 && s.charAt(s.length - 1) === cl && inner.indexOf(op) < 0 && inner.indexOf(cl) < 0) s = inner;
      else if (s.length > 1) {   // 落單的中文引號、括號:頭或尾的那一個,字串裡沒有它的另一半
        var h = s.charAt(0), t = s.charAt(s.length - 1);
        if (cjkPartner(h) && s.indexOf(cjkPartner(h)) < 0) s = s.slice(1);
        else if (cjkPartner(t) && s.indexOf(cjkPartner(t)) < 0) s = s.slice(0, -1);
      }
    } while (s !== prev);
    var sq = searchQuery(s);
    if (!canSearch(sq) && canSearch(searchQuery(o.trim()))) return o.trim();
    return s;
  }
  // ---- 搜尋比對 end
  function buildIndex() {
    sidx = [];
    // 標題與內文分開存:標題命中時摘要從內文開頭取,不再重複一次標題
    function add(c, href, title, body, prob) { var ts = snipText(title), raw = snipText(body); sidx.push({ ctitle: c.title, href: href, ts: ts, tl: skey(ts), prob: prob, raw: raw, text: skey(raw) }); }
    D.courses.forEach(function (c) {
      c.notes.forEach(function (n, i) { add(c, "#/c/" + c.id + "/notes/" + noteTok(c, i), n.title, n.content, false); });
      c.steps.forEach(function (s, si) {
        (s.problems || []).forEach(function (p) { add(c, "#/c/" + c.id + "/probs/" + encodeURIComponent(p.id), "例題 " + p.id + " " + (p.title || ""), [p.q, p.plain, p.solution].join("\n"), true); });
      });
    });
  }
  // 注音選字中(isComposing)不搜;選完字 compositionend 立刻搜,一般輸入等 150ms 停手再搜
  var searchT = 0;
  search.addEventListener("input", function (e) { clearTimeout(searchT); if (e.isComposing) return; searchT = setTimeout(doSearch, 150); });
  search.addEventListener("compositionend", function () { clearTimeout(searchT); doSearch(); });
  function loadedN() {   // 搜尋下載中:已載幾門課
    var el = main.querySelector(".boot-n"); if (!el) return;
    el.textContent = "（已載 " + D.courses.filter(function (c) { return !c._stub; }).length + "／" + D.courses.length + " 課）";
  }
  // 搜尋結果:課名旁的筆數(沒列完的寫「13 筆，先列 6 筆」)
  var SR = null;
  function resGn(g) { return g.show < g.length ? g.length + " 筆，先列 " + g.show + " 筆" : g.length + " 筆"; }
  // 「再列其餘 N 筆」:補上這課其餘的卡片,焦點給第一張新卡(不捲動:它就在按鈕原本的位置),記進 history.state 讓返回時還是展開的
  function moreResults(btn) {
    var g = SR && SR.groups[+btn.dataset.g], sec = btn.closest(".res-sec"); if (!g || !sec) return;
    var box = sec.querySelector(".results"), from = g.show;
    box.insertAdjacentHTML("beforeend", g.slice(from).map(SR.card).join(""));
    g.show = g.length; sec.querySelector(".res-gn").textContent = resGn(g);
    var first = box.children[from]; btn.remove();
    if (first) first.focus({ preventScroll: true });
    var nShow = SR.groups.reduce(function (t, x) { return t + x.show; }, 0), live = document.getElementById("srch-n");
    if (live && nShow >= SR.total) { live.dataset.n = live.textContent = live.textContent.replace(/^共 (\d+) 筆，先列 \d+ 筆（各課底下可再列其餘）/, "$1 筆結果"); }
    else if (live) live.dataset.n = live.textContent = live.textContent.replace(/先列 \d+ 筆/, "先列 " + nShow + " 筆");
    stateSet({ srchOpen: SR.groups.filter(function (x) { return x.show >= x.length && x.length > 3; }).map(function (x) { return x[0].ctitle; }).concat(((history.state || {}).srchOpen || [])).filter(function (t, i, a) { return a.indexOf(t) === i; }) });
  }
  function doSearch() {
    var raw = search.value.trim(), qraw = trimPunct(raw), Q = searchQuery(qraw), q = Q.q;   // 比對用的 key(見 keyCh、searchQuery)
    if (raw && sidebar.classList.contains("open")) setMenu(true, true);  // 手機:抽屜只留搜尋框;字刪光也維持,直到關閉
    if (!canSearch(Q)) {    // 字數不足(單一個希臘字母、數學符號例外):只還原頁面,不關抽屜
      if (/^#\/search\//.test(location.hash)) history.replaceState(null, "", preHash || "#/");
      if (inSearch || searchWait) render();   // 下載中把字刪光:也要畫回原頁
      return;
    }
    // 結果寫進網址 #/search/<字>:手機點結果再按上一頁,能回到結果。剛進搜尋 push 一筆(上一頁回到原本的頁),之後打字只 replace
    var sh0 = "#/search/" + encodeURIComponent(raw), cur = location.hash.match(/^#\/search\/(.*)$/);
    if (!cur) { preHash = location.hash || "#/"; history.pushState(null, "", sh0); }
    else if (decodeURIComponent(cur[1]) !== raw) history.replaceState(null, "", sh0);
    document.documentElement.classList.remove("d1");   // 搜尋結果頁不在 D1 第一步的範圍
    // 搜尋要全部課程的內文:第一次搜尋時把還沒載的課都載進來(第二輪改成另外產生的搜尋索引)
    if (D.courses.some(function (c) { return c._stub; })) {
      var first = !searchWait || !allP;   // 剛開始等,或上一次已失敗(allP 清掉)後又打字:重新計時;連續打字時 allP 還在,不重設
      searchWait = true;
      main.innerHTML = '<p class="boot" role="status">搜尋資料下載中…<span class="boot-n"></span></p>';
      loadedN();
      // 剛進入「搜尋資料下載中」才計時(課程頁下載中的計時器不能佔著:先 slowClear 再設);連續打字不重新計時
      if (first) slowArm(function () { return searchWait && /^#\/search\//.test(location.hash); }, function () {
        D.courses.forEach(resetLoads); allP = null; searchWait = false; doSearch();   // 重試:重新計時 15 秒
      });
      if (!allP) { var myP = allP = ensureAll(loadedN).then(function () {
        if (allP === myP) allP = null;   // 重試過就有新的 allP,舊的這個別清掉它
        sidx = null;
        if (/^#\/search\//.test(location.hash)) { slowClear(); doSearch(); } else if (searchWait) render();
      }, function () {
        if (allP !== myP) return;   // 重試過:舊那次晚到的失敗不蓋掉新的結果
        allP = null;
        // 失敗後按重試:searchWait 先設回 false,重新進入等待,15 秒慢網提示重新計時
        if (/^#\/search\//.test(location.hash)) { slowClear(); uLoadFail(main, "搜尋資料沒有下載成功", function () { searchWait = false; doSearch(); }); } else if (searchWait) render();
      }); }
      return;
    }
    if (!sidx) buildIndex();
    if (!inSearch) {
      window.scrollTo(0, 0);  // 從頁面中段開始打字:捲回頂端看得到「搜尋:」標題
      [].forEach.call(document.querySelectorAll(".cnav.active"), function (a) { a.classList.remove("active"); });  // 搜尋結果不屬於任何一課;離開搜尋時 render() → highlight() 會補回
    }
    inSearch = true;
    setTitle(["搜尋：" + raw]);
    var ranked = rankHits(sidx, Q), Qs = [Q], thit = new Map();
    var pk = pickSearch(sidx, qraw, Q, ranked), split = pk.split; Qs = pk.Qs; ranked = pk.ranked;
    ranked.forEach(function (o) { thit.set(o.x, o.th); });
    var all = ranked.map(function (o) { return o.x; });
    // 依課程分組(各組照第一筆出現的順序),每筆不再重複課名。巡檢 12-31 06:47:以前只取全站前 40 筆再分組,後面的課整課不見、課名旁筆數也不對。
    //   現在每課都算全部命中;先列「全站前 40 筆 ∪ 每課前 3 筆」,其餘用課名下的「再列其餘 N 筆」按鈕補上;按過的課記在 history.state.srchOpen,返回時照樣展開
    var groups = [], gi = {}, take = new Set(all.slice(0, 40)), open = (history.state && history.state.srchOpen) || [];
    all.forEach(function (x) { if (!gi.hasOwnProperty(x.ctitle)) { gi[x.ctitle] = groups.length; groups.push([]); } groups[gi[x.ctitle]].push(x); });
    groups.forEach(function (g) {   // 全站前 40 筆在每課裡一定是開頭幾筆,和「前 3 筆」合起來還是開頭幾筆
      var n = 0; while (n < g.length && (n < 3 || take.has(g[n]))) n++;
      g.show = open.indexOf(g[0].ctitle) >= 0 ? g.length : n;
    });
    var nShow = groups.reduce(function (t, g) { return t + g.show; }, 0);
    // s 裡 [from, to) 範圍內各詞的命中標成 <mark>(單一詞時就是第一個命中,和原本一樣)
    function marked(s, from, to) {
      var hs = hitsIn(s, Qs, from, to), CM = /[\u0300-\u036f\u20d0-\u20ff]/, out = "", p = from;
      hs.forEach(function (h) {
        while (h[1] < to && CM.test(s[h[1]])) h[1]++; while (h[0] > Math.max(from, p) && CM.test(s[h[0]])) h[0]--;   // 不在組合附加符號中間切開(θ̇ 沒有預組字)
        if (h[0] < p) h[0] = p;
        out += esc(s.slice(p, h[0])) + "<mark>" + esc(s.slice(h[0], h[1])) + "</mark>"; p = h[1];
      });
      return out + esc(s.slice(p, to));
    }
    function card(x) {
      var a = 0, b = Math.min(x.raw.length, 100), th = thit.get(x), hs = th ? [] : hitsIn(x.raw, Qs, 0, x.raw.length), h = hs[0];
      var tmark = th || Qs.length > 1;   // 多個詞:標題中任一個詞就標亮(巡檢 12-28 06:47)
      var title = tmark ? marked(x.ts, 0, x.ts.length) : esc(x.ts), snip = "";
      if (x.raw && Qs.length > 1 && hs.length > 1) {   // 多個詞都在內文:離得近一段,太遠接成兩段「…阻尼… … …共振…」
        snip = snipWins(x.raw, hs).map(function (w, i, ws) {
          return (w[0] ? "…" : "") + marked(x.raw, w[0], w[1]) + (i === ws.length - 1 && w[1] < x.raw.length ? "…" : "");
        }).join(" ").replace(/……/g, "…");
        return '<a class="result" href="' + x.href + '"><b>' + title + '</b><span class="snip">' + snip + "</span></a>";
      }
      if (h) { a = Math.max(0, h[0] - 40); b = Math.min(x.raw.length, h[1] + 60); }   // 命中在內文:取命中處前後
      var cut = snipCut(x.raw, a, b, h ? h[0] : 0); a = cut[0]; b = cut[1];   // 不從單字或下標中間切開
      snip = x.raw ? '<span class="snip">' + (a ? "…" : "") + marked(x.raw, a, b) + (b < x.raw.length ? "…" : "") + "</span>" : "";
      return '<a class="result" href="' + x.href + '"><b>' + title + "</b>" + snip + "</a>";
    }
    // 查「阻尼」時標題不顯示兩層引號(巡檢 12-29 06:47)
    var head = '<h1>搜尋：' + (/^「[^「」]*」$/.test(raw) ? esc(raw) : "「" + esc(raw) + "」") + '</h1>', cnt = all.length > nShow ? "共 " + all.length + " 筆，先列 " + nShow + " 筆（各課底下可再列其餘）" : all.length + " 筆結果"
    if (split) {
      var note = [Qs.length > 1 ? "拆成 " + Qs.length + " 個詞，每個詞都有的才列" : "只用「" + Qs[0].raw + "」搜"];
      if (split.ignored.length) note.push("已忽略：" + split.ignored.join("、") + "（太短）");
      cnt += "（" + note.join("；") + "）";
    } else if (pk.short) cnt += "（每個詞至少要 2 個字；已忽略：" + pk.short.join("、") + "）";
    var body = all.length ? groups.map(function (g, i) {
      return '<section class="res-sec"><h2 class="res-g" id="rg' + i + '">' + esc(g[0].ctitle) + '<span class="res-gn">' + resGn(g) + "</span></h2>" +
        '<div class="results">' + g.slice(0, g.show).map(card).join("") + "</div>" +
        (g.show < g.length ? '<button type="button" class="res-more" data-g="' + i + '" aria-describedby="rg' + i + '">再列其餘 ' + (g.length - g.show) + " 筆</button>" : "") + "</section>";
    }).join("") : '<p class="empty">查無結果。</p>';
    SR = { groups: groups, card: card, total: all.length };
    // 搜尋中只換內容、不重建結果數那一行:aria-live 區塊要一直在,螢幕閱讀器才會念出新的筆數
    var live = document.getElementById("srch-n"), sh = document.getElementById("srch-h"), sb = document.getElementById("srch-b");
    if (!live || !sh || !sb) {
      main.innerHTML = '<header class="chead"><div id="srch-h"></div><p class="sub" id="srch-n" aria-live="polite"></p></header><div id="srch-b"></div>';
      live = document.getElementById("srch-n"); sh = document.getElementById("srch-h"); sb = document.getElementById("srch-b");
      setTimeout(function () { if (live.isConnected) live.textContent = live.dataset.n; }, 50);   // 剛插入的 live 區塊要等一下再填字才會被念
    } else live.textContent = cnt;
    live.dataset.n = cnt;
    sh.innerHTML = head; sb.innerHTML = body;
  }
  search.addEventListener("keydown", function (e) {  // 手機按 Enter:收起抽屜,結果從頂端完整顯示
    if (e.isComposing || e.keyCode === 229) return;  // 注音 / Android 選字中的 Enter
    if (e.key !== "Enter" || !matchMedia("(max-width:820px)").matches) return;
    e.preventDefault(); search.blur(); setMenu(false); window.scrollTo(0, 0);
  });
  main.addEventListener("click", function (e) { var m = e.target.closest(".res-more"); if (m) moreResults(m); });
  main.addEventListener("click", function (e) { var r = e.target.closest(".result"); if (r && r.getAttribute("href") === location.hash) { search.value = ""; route(); } });  // 同頁結果不會觸發 hashchange

  // 題卡「問 AI」選單:點外面、選了 Claude / ChatGPT、或按 Esc 就收起
  document.addEventListener("click", function (e) {
    [].forEach.call(document.querySelectorAll("details.pai[open]"), function (d) {
      if (!d.contains(e.target) || e.target.closest('[data-act="claude"], [data-act="chatgpt"]')) d.open = false;
    });
  });
  // 「問 AI」選單:底部會被 AI 助教圓鈕蓋住或超出畫面時,上方放得下就往上開,否則把頁面往上捲
  function paiPlace(d) {
    var m = d.querySelector(".pai-menu"); if (!m) return;
    m.classList.remove("up");
    var tb = document.getElementById("tutor-btn"), t = tb && tb.getClientRects().length && getComputedStyle(tb).position === "fixed" ? tb.getBoundingClientRect() : null, lim = innerHeight - 8;   // 手機助教鈕在頂列(不是 fixed),不用避開
    if (t) lim = Math.min(lim, t.top - 8);
    var s = d.querySelector("summary").getBoundingClientRect(), sl = t && s.right > t.left && s.left < t.right ? lim : innerHeight - 8;
    if (s.bottom > sl) window.scrollBy(0, s.bottom - sl);   // 按鈕本身被圓鈕蓋住或在畫面外:先捲上來
    var r = m.getBoundingClientRect();
    if (r.bottom <= lim) return;
    var bar = matchMedia("(max-width:820px)").matches ? document.getElementById("sidebar").getBoundingClientRect().bottom : 0;
    if (d.getBoundingClientRect().top - 4 - r.height >= bar + 8) m.classList.add("up");
    else window.scrollBy(0, r.bottom - lim);
  }
  document.addEventListener("toggle", function (e) { if (e.target.matches && e.target.matches("details.pai") && e.target.open) paiPlace(e.target); }, true);
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var cb = document.getElementById("copybox");
    if (cb && !cb.classList.contains("hidden")) { copyBoxClose(); e.stopImmediatePropagation(); return; }   // 一次只關最上層
    [].forEach.call(document.querySelectorAll("details.pai[open]"), function (d) { d.open = false; });
  });

  /* ---------- 字體大小(記在瀏覽器) ---------- */
  var ZKEY = "stust_zoom";
  function setZoom(z) { z = Math.max(0.85, Math.min(1.5, Math.round(z * 100) / 100)); document.documentElement.style.setProperty("--zoom", z); try { localStorage.setItem(ZKEY, z); } catch (e) {} tutorFit();
    requestAnimationFrame(function () { xsScan(main); mxOv(main); });   // 放大後才超寬的算式要加軌道、縮小後不超寬的拿掉
  }
  var z0 = 1; try { z0 = parseFloat(localStorage.getItem(ZKEY)) || 1; } catch (e) {}
  setZoom(z0);
  [["fs-dn", -0.1], ["fs-up", 0.1], ["fs-rs", 0]].forEach(function (b) {
    var el = document.getElementById(b[0]); if (!el) return;
    el.onclick = function () { var cur = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--zoom")) || 1; setZoom(b[1] ? cur + b[1] : 1); };
  });

  /* ---------- 淺色/深色主題(auto = 跟隨系統;index.html <head> 先套用避免閃爍) ---------- */
  var TKEY = "stust_theme", THEMES = { auto: ["sunmoon", "跟隨系統"], light: ["sun", "淺色"], dark: ["moon", "深色"] };
  function setTheme(mode) {
    if (!THEMES[mode]) mode = "auto";
    if (mode === "auto") delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = mode;
    try { if (mode === "auto") localStorage.removeItem(TKEY); else localStorage.setItem(TKEY, mode); } catch (e) {}
    var b = document.getElementById("theme-btn");
    if (b) { b.innerHTML = ico(THEMES[mode][0]); b.title = "主題：" + THEMES[mode][1] + "（點一下切換）"; b.dataset.mode = mode; }
  }
  setTheme(document.documentElement.dataset.theme || "auto");
  var themeBtn = document.getElementById("theme-btn");
  if (themeBtn) themeBtn.onclick = function () { setTheme({ auto: "light", light: "dark", dark: "auto" }[themeBtn.dataset.mode]); };

  /* ---------- localStorage 小工具(AI 助教用) ---------- */
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  lsDel("stust_ak");   // 2026-10-30 起停用的舊功能留下的裝置金鑰,清掉

  /* ---------- AI 助教 ----------
     A 轉交:組好「規則 + 本章教材 + 問題」開 Claude / ChatGPT(免費,完整教材另複製到剪貼簿)
     C 自備金鑰:使用者自己的 Anthropic API 金鑰只存在他的瀏覽器,SDK 第一次用才從 CDN 載入、直接串流回答
     只用公開的 SITE_DATA,論文對照(PRIVATE)永遠不放進去 */
  var TK = "stust_claude_key", TM = "stust_tutor_model";
  var SDK_URL = "https://cdn.jsdelivr.net/npm/@anthropic-ai/sdk@0.133.0/+esm";
  var MODELS = [["claude-opus-5-5", "Claude Opus 5.5（最準；約 US$4 / 20 每百萬 token）"],
                ["claude-sonnet-5-5", "Claude Sonnet 5.5（平衡；約 US$2 / 10）"],
                ["claude-haiku-5-5", "Claude Haiku 5.5（最便宜；約 US$0.1 / 0.5）"]];
  var QUICK = [["解釋這一章", "請用白話帶我讀懂這一章：先一句話總結，再列 3–5 個重點觀念（每個配一個例子或數字），最後告訴我考試最常考哪裡。"],
               ["我卡住了", "我卡在：（寫下題號或卡住的地方）\n請先只給我第一步提示，不要直接給完整答案。"],
               ["出 5 題練習", "請依這一章出 5 題練習（2 題觀念、2 題計算、1 題應用），由淺到深，每題標出對應的公式。先只出題目，解答統一放在最後的「解答」段落，讓我先自己作答。"]];
  var T = { open: false, c: null, si: 0, msgs: [], busy: false, sdk: null, owner: false };
  var tutorBtn = document.createElement("button"), tutorBox = document.createElement("aside");
  tutorBtn.id = "tutor-btn"; tutorBtn.className = "hidden"; tutorBtn.innerHTML = ico("cap") + '<span class="tb-t">AI 助教</span><span class="tb-s" aria-hidden="true">助教</span>'; tutorBtn.setAttribute("aria-label", "AI 助教"); tutorBtn.title = "AI 助教";   // tb-s:手機頂列看得見的短字
  tutorBox.id = "tutor"; tutorBox.className = "hidden"; tutorBox.setAttribute("aria-label", "AI 助教"); tutorBox.setAttribute("role", "dialog"); tutorBox.tabIndex = -1;
  tutorBtn.setAttribute("aria-controls", "tutor"); tutorBtn.setAttribute("aria-expanded", "false");
  document.body.appendChild(tutorBtn); document.body.appendChild(tutorBox);
  // 手機(≤820):助教鈕放進頂列(搜尋鈕前面),不再浮在內容上(LINE 內建瀏覽器底部還有工具列);桌機:回到 body 右下角
  var TB_MQ = matchMedia("(max-width:820px)");
  function tutorPlace() {
    var bar = document.querySelector(".side-top"), sb = document.getElementById("search-btn");
    if (TB_MQ.matches && bar && sb) { if (tutorBtn.parentNode !== bar) bar.insertBefore(tutorBtn, sb); }
    else if (tutorBtn.parentNode !== document.body) document.body.insertBefore(tutorBtn, tutorBox);
    tutorFit();
  }
  // 桌機:內文右緣(含字體縮放)離視窗右緣不到 140px,長鈕會壓字 → html.tb-round:48px 圓鈕 + #main 右側留 76px
  function tutorFit() {
    if (!tutorBtn) return;
    var html = document.documentElement, mn = document.getElementById("main");
    if (TB_MQ.matches || !mn) { html.classList.remove("tb-round"); return; }
    // #main 是 border-box,外框右緣不受 tb-round 加的右側留白影響;內文右緣 = 外框右緣 - 原本的內距(左右一樣,左邊不會被改)
    var z = parseFloat(getComputedStyle(html).getPropertyValue("--zoom")) || 1;
    var right = mn.getBoundingClientRect().right - parseFloat(getComputedStyle(mn).paddingLeft) * z;
    html.classList.toggle("tb-round", right > html.clientWidth - 140);
  }
  var tbFitT = 0;
  function tutorFitSoon() { if (!tbFitT) tbFitT = requestAnimationFrame(function () { tbFitT = 0; tutorFit(); }); }   // 一個畫格最多量一次
  if (TB_MQ.addEventListener) TB_MQ.addEventListener("change", tutorPlace); else if (TB_MQ.addListener) TB_MQ.addListener(tutorPlace);
  window.addEventListener("resize", tutorFitSoon);
  // #main 外框寬度變了(捲軸出現或消失、A+/A-、側欄)也重算。量 border-box:tb-round 只加右側內距,content-box 會變、border-box 不變,
  // 所以切換圓鈕不會再觸發一次觀察(預設的 content-box 會)
  if (window.ResizeObserver) new ResizeObserver(tutorFitSoon).observe(document.getElementById("main"), { box: "border-box" });
  tutorPlace();

  function ssGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function ssSet(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  function ssDel(k) { try { sessionStorage.removeItem(k); } catch (e) {} }
  function tutorOwner() { return !!(PRIV && PRIV.claudeKey); }   // 本機版(private.js 有金鑰)用作者自己的金鑰
  function tutorKey() { return (PRIV && PRIV.claudeKey) || ssGet(TK) || lsGet(TK) || ""; }
  function tutorModel() { var m = lsGet(TM); return MODELS.some(function (x) { return x[0] === m; }) ? m : MODELS[0][0]; }
  function tutorEl(sel) { return tutorBox.querySelector(sel); }

  function tutorIdle() {   // 課程資料下載中:藏起助教鈕與面板(不用 tutorShow:它會把焦點移到這顆藏起來的鈕)
    T.open = false; tutorBox.classList.add("hidden"); tutorBtn.classList.remove("on"); tutorBtn.setAttribute("aria-expanded", "false");
    tutorBtn.classList.add("hidden"); document.documentElement.classList.remove("tb-on");
  }
  function tutorSync() {   // route() 每次換頁呼叫:跟著目前的課程/章節走,換章就清空對話
    var m = location.hash.match(/^#\/c\/([^/]+)(?:\/(\w+))?(?:\/([^/]+))?/), c = m && byId(decodeURIComponent(m[1]));
    tutorBtn.classList.toggle("hidden", !c); document.documentElement.classList.toggle("tb-on", !!c); tutorFitSoon();   // 換頁後捲軸可能出現或消失,內文寬度跟著變
    if (!c) { tutorShow(false); return; }
    var a3 = m[3] ? decodeURIComponent(m[3]) : "", num = isTok(a3);
    var hit = m[2] === "probs" && a3 && !num ? findProblem(c, a3) : null;  // 題目 id 深連結:用該題的章
    var si = hit ? hit.si : (m[2] === "steps" || m[2] === "probs") && num ? (stepIdx(c, a3) < 0 ? firstMain(c) : stepIdx(c, a3)) : m[2] === "u" && num ? unitStep(c, +a3) : (T.c === c ? T.si : 0);
    var own = tutorOwner();   // 登入/登出作者模式也要換面板
    if (T.c !== c || T.si !== si || T.owner !== own) { T.c = c; T.si = si; T.owner = own; T.msgs = []; if (T.open) tutorRender(); }
  }
  // MIT 式單元頁 /u/N:用 step === N 的章(單元 N 對應第 N 章);找不到就第 1 章
  function unitStep(c, n) { for (var i = 0; i < c.steps.length; i++) if (+c.steps[i].step === n) return i; return 0; }
  function shortTitle(t) { t = t.split(/[：；（(]/)[0].trim(); return t.length > 14 ? t.slice(0, 13) + "…" : t; }
  function tutorShow(open) {
    var had = tutorBox.contains(document.activeElement);   // 先記:面板藏起來後焦點已經不在裡面了
    T.open = open; tutorBox.classList.toggle("hidden", !open); tutorBtn.classList.toggle("on", open); tutorBtn.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      tutorRender();
      // 焦點移進面板,讀螢幕才會念出「AI 助教 對話框」:桌機直接到輸入框;觸控裝置不叫出鍵盤蓋住面板,焦點放在面板本身
      var inp = tutorEl(".tt-in");
      if (inp && !matchMedia("(pointer:coarse)").matches) inp.focus(); else tutorBox.focus({ preventScroll: true });
    } else if (had) tutorBtn.focus();   // 關閉(Esc、✕)時焦點回到助教鈕,不掉到頁首
  }

  function tutorRules(c) {
    return "你是南臺科技大學「" + c.title + "」課程的 AI 助教，學生正在讀下面這一章。\n規則：\n" +
      "1. 用繁體中文（台灣用語）回答，簡潔清楚，一次以 600 字內為原則，除非學生要求詳細。\n" +
      "2. 以【本章教材】為主要依據，引用時說出是哪個公式或哪一段；教材沒有的內容可以補充，但要標明「教材外補充」。\n" +
      "3. 先引導再給答案：學生問題目時先給提示並問他下一步；學生已經嘗試過或明確要求時，才給完整解。\n" +
      "4. 計算要寫單位，每一步說明理由；不確定就說不確定，不要編造數字或出處。\n" +
      "5. 數學式用 LaTeX：行內 $...$，獨立一行用 $$...$$。\n" +
      "6. 你自己出的練習題，答案放在最後，並註明「AI 即時產生，未經驗算」。" +
      (libFor(c).length ? "\n7. 學生想深入，或問到應用、產品、規格時，從【PI 資料庫】挑最多 3 份最相關的推薦，說明為什麼值得看，並附完整網址；只能推薦清單裡的文件，不可自己編文件或網址。" : "");
  }
  function tutorContext(c, si) {
    var st = c.steps[si] || {}, note = String((c.notes[st.noteIndex] || {}).content || "").replace(/!\[[^\]]*\]\([^)]*\)/g, "[圖]");
    var f = (st.formulas || []).map(function (x) {
      return "- " + x.label + ":$" + x.tex + "$" + (x.plain ? "(" + x.plain + ")" : "") +
        (x.vars && x.vars.length ? "\n  符號：" + x.vars.map(function (v) { return v.s + " = " + v.name + (v.unit ? " [" + v.unit + "]" : ""); }).join(";") : "");
    }).join("\n");
    var ps = (st.problems || []).map(function (p) { var q = stripMd(p.q); return "- " + p.id + " " + (p.title || "") + ":" + (q.length > 500 ? q.slice(0, 500) + "…" : q); }).join("\n");
    var g = (c.glossary || []).filter(function (x) { return x.term && note.indexOf(x.term) >= 0; }).map(function (x) { return "- " + x.term + ":" + stripMd(x.def); }).join("\n");
    return "【本章教材】\n【課程】" + c.title + (c.subtitle ? "(" + c.subtitle + ")" : "") +
      "\n【章節】第 " + (st.step || si + 1) + " 章 " + (st.title || "") + (st.ref ? "（出處：" + st.ref + "）" : "") +
      (f ? "\n\n【本章公式】\n" + f : "") + "\n\n【本章筆記】\n" + note +
      (ps ? "\n\n【本章例題（只有題目）】\n" + ps : "") + (g ? "\n\n【相關術語】\n" + g : "") + libCtx(c);
  }

  // A 轉交:網址 ?q= 有長度上限,只帶短版;完整教材複製到剪貼簿,需要時貼上
  function tutorHandoff(which) {
    var c = T.c, st = c.steps[T.si] || {}, q = tutorEl(".tt-in").value.trim() || QUICK[0][1];
    var f = (st.formulas || []).map(function (x) { return x.label + ":" + x.tex; }).join(";");
    var short = tutorRules(c) + "\n\n【課程】" + c.title + "\n【章節】第 " + (st.step || T.si + 1) + " 章 " + (st.title || "") +
      (f ? "\n【本章公式】" + f.slice(0, 600) : "") + "\n（如果需要本章完整筆記請跟我說，我會貼給你）\n\n【我的問題】\n" + q;
    copyText(tutorRules(c) + "\n\n" + tutorContext(c, T.si) + "\n\n【我的問題】\n" + q);
    window.open((which === "claude" ? "https://claude.ai/new?q=" : "https://chatgpt.com/?q=") + encodeURIComponent(short), "_blank", "noopener");
    tutorNote("已開新分頁。本章完整教材已複製，對方需要時在對話框貼上" + (matchMedia("(pointer:coarse)").matches ? "" : "（Ctrl+V）") + "即可。");
  }

  // C 自備金鑰:Opus/Sonnet 加伺服器端 fallback(被安全機制拒答時自動換模型);Haiku 沒有
  function loadSDK() { return T.sdk || (T.sdk = import(SDK_URL).then(function (m) { return m.default || m.Anthropic; })); }
  function tutorAsk() {
    var c = T.c, inp = tutorEl(".tt-in"), q = inp.value.trim(), key = tutorKey();
    if (!q || T.busy) return;
    if (!key) { tutorEl(".tt-set").open = true; tutorNote("先在下方「設定」貼上你的 Anthropic API 金鑰；或改按「用 Claude / ChatGPT 開啟」（免費）。"); return; }
    var model = tutorModel(), out = { role: "assistant", content: "" };
    T.msgs.push({ role: "user", content: q }, out); T.busy = true; inp.value = ""; tutorLog();
    var body = tutorEl(".tt-log .tt-msg:last-child .tt-body");
    loadSDK().then(function (Anthropic) {
      var client = new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true }), fb = /opus|sonnet/.test(model);
      var params = {
        model: model, max_tokens: 16000, output_config: { effort: "medium" },
        system: [{ type: "text", text: tutorRules(c) + "\n\n" + tutorContext(c, T.si), cache_control: { type: "ephemeral" } }],
        messages: T.msgs.slice(0, -1).map(function (m) { return { role: m.role, content: m.content }; })
      };
      if (fb) { params.betas = ["server-side-fallback-2026-07-01"]; params.fallbacks = "default"; }
      var stream = (fb ? client.beta.messages : client.messages).stream(params);
      stream.on("text", function (d) { out.content += d; body.textContent = out.content; tutorScroll(); });
      return stream.finalMessage();
    }).then(function (msg) {
      if (msg.stop_reason === "refusal") out.content = out.content || "（這個問題被安全機制拒絕回答，請換個問法。）";
      else if (msg.stop_reason === "max_tokens") out.content += "\n\n（回答太長被截斷，可以請我「繼續」。）";
    }).catch(function (e) {
      T.msgs.splice(-2, 2); inp.value = q;   // 失敗就把問題放回輸入框,對話紀錄不留空回答
      return tutorErr(e);
    }).then(function (err) { T.busy = false; tutorLog(); if (err) tutorNote(err, "alert"); });
  }
  function tutorErr(e) {
    var s = e && e.status;
    if (s === 401) return tutorOwner() ? "作者金鑰無效或已被停用：更新 _私人/claude_api_key.txt 後重新建置/發布。" : "金鑰無效或已被停用，請到「設定」重新貼上。";
    if (s === 403) return "這把金鑰沒有權限使用這個模型。";
    if (s === 429) return "請求太頻繁或達到帳號限額，稍等一下再試。";
    if (s === 400 && /credit/i.test(e.message || "")) return "帳號額度不足，請到 Anthropic Console 儲值。";
    if (s >= 500) return "Anthropic 伺服器暫時有問題，稍後再試。";
    if (s) return "發生錯誤（" + s + "）：" + (e.message || "");
    return "連不上 Anthropic 或載入失敗，請檢查網路後再試。";
  }

  // AI 回答轉成 HTML 後去掉 script / 事件屬性,避免模型輸出的 HTML 在頁面上執行
  function safeHtml(h) {
    var t = document.createElement("template"); t.innerHTML = h;
    t.content.querySelectorAll("script,style,iframe,object,embed,link,meta,form,input,button").forEach(function (n) { n.remove(); });
    t.content.querySelectorAll("*").forEach(function (n) {
      for (var i = n.attributes.length - 1; i >= 0; i--) {
        var a = n.attributes[i];
        // 瀏覽器解析網址時會略過空白與控制字元(java&#9;script: 一樣會執行),所以先去掉再比對
        if (/^on/i.test(a.name) || /^(javascript|vbscript|data):/i.test(a.value.replace(/[\s\x00-\x1f\x7f]+/g, ""))) n.removeAttribute(a.name);
      }
      if (n.tagName === "A") { n.target = "_blank"; n.rel = "noopener"; }
    });
    return t.innerHTML;
  }
  function tutorScroll() { var l = tutorEl(".tt-log"); if (l) l.scrollTop = l.scrollHeight; }
  function tutorNote(t, ic) { var l = tutorEl(".tt-log"), p = document.createElement("p"); p.className = "tt-note"; p.innerHTML = (ic ? ico(ic) + " " : "") + esc(t); l.appendChild(p); tutorScroll(); }
  function tutorLog() {
    var l = tutorEl(".tt-log"); if (!l) return;
    l.innerHTML = T.msgs.length ? T.msgs.map(function (m, i) {
      var last = i === T.msgs.length - 1;
      return '<div class="tt-msg ' + m.role + '"><div class="tt-who">' + (m.role === "user" ? "你" : "助教") + '</div><div class="tt-body markdown-body">' +
        (m.role === "user" ? esc(m.content).replace(/\n/g, "<br>") : (T.busy && last ? (m.content ? esc(m.content) : '<span class="tt-wait">助教思考中…</span>') : safeHtml(md(m.content, true)))) + "</div></div>";
    }).join("") : '<p class="tt-empty">我會根據「' + esc((T.c.steps[T.si] || {}).title || "") + '」這一章的筆記、公式和例題回答你。<br>可以先點上面的快捷按鈕。</p>';
    if (!T.busy) typeset(l);
    tutorScroll();
  }
  function tutorRender() {
    var c = T.c, key = tutorKey(), model = tutorModel();
    var modelSel = '<label class="tt-ch">模型 <select class="tt-model">' + MODELS.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === model ? " selected" : "") + ">" + x[1] + "</option>"; }).join("") + "</select></label>";
    tutorBox.innerHTML =
      '<div class="tt-head"><b>AI 助教</b><span class="tt-course">' + esc(c.title) + '</span><button class="tt-x" title="關閉 (Esc)" aria-label="關閉">' + ico("x") + '</button></div>' +
      '<label class="tt-ch">章節 <select class="tt-sel" title="' + attr("第 " + ((c.steps[T.si] || {}).step || T.si + 1) + " 章 " + ((c.steps[T.si] || {}).title || "")) + '">' + c.steps.map(function (s, i) {
        // 手機面板的下拉只有約 280px:選項用「第 N 章 短名」,全名放 title(面板裡的開場白也有全名)
        var full = "第 " + (s.step || i + 1) + " 章 " + (s.title || "");
        return '<option value="' + i + '"' + (i === T.si ? " selected" : "") + ' title="' + attr(full) + '">第 ' + (s.step || i + 1) + " 章 " + esc(shortTitle(s.title || "")) + "</option>";
      }).join("") + "</select></label>" +
      '<div class="tt-quick">' + QUICK.map(function (x, i) { return '<button class="pbtn" data-q="' + i + '">' + x[0] + "</button>"; }).join("") + "</div>" +
      '<div class="tt-log"></div>' +
      '<textarea class="tt-in" rows="3" placeholder="問這一章的任何問題…' + (matchMedia("(max-width:820px), (pointer:coarse)").matches ? "" : "（Ctrl+Enter 送出）") + '"></textarea>' +
      (key  // 沒金鑰時免費轉交當主按鈕
        ? '<div class="tt-acts"><button class="btn tt-send">送出</button><button class="pbtn tt-ho" data-w="claude">用 Claude 開啟</button><button class="pbtn tt-ho" data-w="chatgpt">用 ChatGPT 開啟</button></div>'
        : '<div class="tt-acts"><button class="btn tt-ho" data-w="claude">Claude 開啟（免費）</button><button class="pbtn tt-ho" data-w="chatgpt">ChatGPT 開啟</button><button class="pbtn tt-send">自備金鑰送出</button></div>') +
      (tutorOwner()
        ? '<div class="tt-owner"><div><b>作者模式</b>：使用你自己的 Claude（金鑰只在本機 private.js，不會顯示也不會發布）。</div>' + modelSel + "</div>"
        : '<details class="tt-set"><summary>' + sumChev() + '設定：自備 Anthropic API 金鑰 ' + (key ? "（已設定 …" + esc(key.slice(-4)) + "）" : "（未設定）") + "</summary>" +
          '<input type="password" class="tt-key" placeholder="貼上 sk-ant-… 金鑰" autocomplete="off">' +
          '<label class="tt-rm"><input type="checkbox"' + (lsGet(TK) ? " checked" : "") + '> 記住在這台電腦（公用電腦請不要勾）</label>' + modelSel +
          '<div class="tt-acts"><button class="pbtn tt-save">儲存金鑰</button>' + (key ? '<button class="pbtn tt-clear">清除金鑰</button>' : "") +
          '<a class="tt-link" href="https://console.anthropic.com/settings/keys" target="_blank" rel="noopener">取得金鑰' + EXT + '</a></div>' +
          '<p class="tt-fine">金鑰只存在你自己的瀏覽器，直接傳給 Anthropic；本網站沒有伺服器，看不到你的金鑰。費用由你的 Anthropic 帳號支付。</p></details>') +
      '<p class="tt-fine">回答由 AI 產生，可能有錯，請對照筆記；即時出的題目未經驗算。</p>';
    tutorLog();
  }

  tutorBtn.addEventListener("click", function () { tutorShow(!T.open); });
  tutorBox.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.classList.contains("tt-x")) tutorShow(false);
    else if (b.dataset.q) { var inp = tutorEl(".tt-in"); inp.value = QUICK[+b.dataset.q][1]; inp.focus(); }
    else if (b.classList.contains("tt-send")) tutorAsk();
    else if (b.classList.contains("tt-ho")) tutorHandoff(b.dataset.w);
    else if (b.classList.contains("tt-save")) {
      var k = tutorEl(".tt-key").value.trim(); if (!k) return;
      if (tutorEl(".tt-rm input").checked) { lsSet(TK, k); ssDel(TK); } else { ssSet(TK, k); lsDel(TK); }
      tutorRender(); tutorNote("金鑰已儲存" + (lsGet(TK) ? "（記住在這台電腦）" : "（關閉分頁後就會清除）") + "。", "check");
    } else if (b.classList.contains("tt-clear")) { ssDel(TK); lsDel(TK); tutorRender(); tutorNote("金鑰已清除。"); }
  });
  tutorBox.addEventListener("change", function (e) {
    if (e.target.classList.contains("tt-sel")) { T.si = +e.target.value; T.msgs = []; tutorLog(); var o = e.target.options[e.target.selectedIndex]; if (o) e.target.title = o.title; }
    else if (e.target.classList.contains("tt-model")) lsSet(TM, e.target.value);
  });
  tutorBox.addEventListener("keydown", function (e) { if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && e.target.classList.contains("tt-in")) { e.preventDefault(); tutorAsk(); } });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && T.open) tutorShow(false); });

  // 手機分頁列右邊還有分頁時,顯示漸層＋›
  var TAB_FADE = 52;   // 和 style.css .tabwrap.more::after / .less::before 的 width 一致
  function tabMore() { var b = main.querySelector(".tabbar"); if (b) { b.parentNode.classList.toggle("more", b.scrollLeft + b.clientWidth < b.scrollWidth - 4); b.parentNode.classList.toggle("less", b.scrollLeft > 4); } }   // 兩端還有分頁:右 ›、左 ‹
  // 分頁列捲到最右時,左邊「‹」漸層(TAB_FADE)會蓋住半個字:比畫面寬時在最右邊補空白,
  // 讓捲到底的位置剛好是某個分頁的左緣停在漸層外(分頁從 52px 開始,不切字)
  function tabEndPad() {
    var b = main.querySelector(".tabbar"); if (!b) return;
    // 不先清掉再量(捲到最右時會跳一下):把現在的留白扣掉就是內容右緣;算出來的值不同才寫回
    var cur = parseFloat(b.style.paddingRight) || 0, E = b.scrollWidth - cur, W = b.clientWidth, pad = 0;
    var tabs = [].slice.call(b.querySelectorAll(".tab"));
    if (tabs.length && E > W + 1) {
      var x0 = b.getBoundingClientRect().left - b.scrollLeft;
      for (var i = 0; i < tabs.length; i++) {
        var S = tabs[i].getBoundingClientRect().left - x0 + (parseFloat(getComputedStyle(tabs[i]).paddingLeft) || 0) - TAB_FADE;   // 12-21:對齊分頁「文字」左緣,不是外框(分頁內距本來就在漸層下)
        if (S >= E - W - 4) { pad = Math.max(0, Math.ceil(S + W - E)); break; }   // 文字可以落進漸層最淡的 4px(實色只到 40px)
      }
      pad = Math.min(pad, TAB_FADE);   // 留白太寬看起來像少了分頁:最多一個漸層寬(超過就讓實色漸層蓋住半個分頁)
    }
    if (pad !== cur) b.style.paddingRight = pad ? pad + "px" : "";
  }
  var tabPadT = 0;
  window.addEventListener("resize", function () { if (!tabPadT) tabPadT = requestAnimationFrame(function () { tabPadT = 0; tabEndPad(); tabMore(); }); });
  // 點標誌、麵包屑「首頁」回首頁:捲到頂端看得到課程卡(不然停在上一頁的捲動位置,看到的是頁尾「跨課程關聯」)。
  // 只認「點連結」這一次;按返回鍵回首頁(popstate → hashchange)wantTop 是 false,行為不變
  var wantTop = false;
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href="#/"]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    if (location.hash === "#/" || location.hash === "" || location.hash === "#") window.scrollTo(0, 0);   // 已在首頁:不會有 hashchange
    else wantTop = true;
  });
  // 上一頁/下一頁/重新整理回到原本的捲動位置(巡檢 12-31 06:47:搜尋結果點進去再返回、例題頁換課再返回都回到最頂端)。
  //   捲動位置跟著那一筆瀏覽紀錄存(history.state.sy);只有 popstate 帶來的換頁、或重新整理才捲回,新搜尋、點連結進的頁照舊從頂端
  function stateSet(o) {
    try { var st = history.state && typeof history.state === "object" ? Object.assign({}, history.state) : {}; Object.keys(o).forEach(function (k) { st[k] = o[k]; }); history.replaceState(st, "", location.href); } catch (e) {}
  }
  function saveY() { if (!document.documentElement.classList.contains("lb-lock")) stateSet({ sy: Math.round(window.scrollY) }); }
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";   // 交給 restoreY:瀏覽器自己捲回時頁面還沒畫好,接著又被 render 捲到頂端
  var saveYT = 0;
  window.addEventListener("scroll", function () { clearTimeout(saveYT); saveYT = setTimeout(saveY, 200); }, { passive: true });
  document.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest('a[href^="#"]'); if (a) { clearTimeout(saveYT); saveY(); } }, true);   // 點了馬上換頁:等不到 200ms
  window.addEventListener("pagehide", function () { clearTimeout(saveYT); saveY(); });
  // 捲回 y:資料還在下載、公式還在排版時頁面高度會變,6 秒內每 120ms 對一次;使用者自己捲(滾輪、觸控、按鍵、點擊)或換到別頁就停
  var restoreTok = 0;
  function restoreY() {
    var y = history.state && history.state.sy, tok = ++restoreTok, t0 = Date.now(), href = location.href;
    if (y == null || y <= 0) return;
    function stop() { restoreTok++; ["wheel", "touchstart", "keydown", "mousedown"].forEach(function (k) { window.removeEventListener(k, stop, true); }); }
    ["wheel", "touchstart", "keydown", "mousedown"].forEach(function (k) { window.addEventListener(k, stop, true); });
    (function tick() {
      if (tok !== restoreTok || location.href !== href) return;
      if (Math.abs(window.scrollY - y) > 1) window.scrollTo(window.scrollX, Math.min(y, document.documentElement.scrollHeight - window.innerHeight));
      if (Date.now() - t0 < 6000) setTimeout(tick, 120); else stop();
    })();
  }
  var POP = false;
  window.addEventListener("popstate", function () { POP = true; });
  window.addEventListener("hashchange", function () {
    var pop = POP; POP = false;
    if (!pop) restoreTok++;   // 點連結換頁:前一頁還在捲回的就停
    search.value = ""; copyBoxClose(); route();   // 換頁就離開搜尋結果、關手動複製卡
    var top = wantTop; wantTop = false;
    if (top && (location.hash === "#/" || location.hash === "")) window.scrollTo(0, 0);
    if (pop) restoreY();
  });
  renderNav();
  route();
  restoreY();   // 重新整理:停在原本的位置
  window.stustAppOK = true;
})();
