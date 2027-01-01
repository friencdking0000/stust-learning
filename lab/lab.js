/* 振動互動學習站(不需要建置步驟;資料由 site/lab_build.py 產生在 data/)
   頁面:#/ 首頁、#/ch/N 章、#/ch/N/l/K 課、#/ch/N/quiz 小測驗、#/ch/N/exam 章末測驗、#/wrong 錯題本
   作答紀錄只存在這台裝置的 localStorage(stust_lab_v1),不上傳。深淺色和課程網站共用 stust_theme。 */
(function () {
  "use strict";
  var LS = "stust_lab_v1", TKEY = "stust_theme";
  var main = document.getElementById("vl-main");
  var IDX = window.LAB_INDEX || { weeks: [] };
  window.LAB_CH = window.LAB_CH || {};

  // ---------- 紀錄 ----------
  function blank() { return { v: 1, q: {}, wrong: {}, lessons: {}, exams: [], last: null, clr: 0 }; }
  // 同時開好幾個分頁時,每個分頁記憶體裡的 S 會過時:改紀錄一律走 update(),先重讀 localStorage 再套這次的變更,不會蓋掉別的分頁剛存的。
  // 寫入失敗過(無痕模式、空間滿)時記憶體裡有沒存到的作答(dirty):下次重讀後和讀到的合併,兩邊的都留著,不整份覆寫。
  // clr 是按「清除紀錄」的時間:兩邊 clr 不同時取較新的那份,清除前的紀錄不會因為合併又跑回來。
  var dirty = false;
  function isObj(x) { return !!x && typeof x === "object" && !Array.isArray(x); }
  function readStore() {                     // 回傳最新的紀錄;讀不到(丟例外、不是 JSON、版本不對)回傳 null
    try {
      var raw = localStorage.getItem(LS);
      if (raw == null) return blank();       // 還沒存過,或瀏覽資料被清掉
      var s = JSON.parse(raw);
      if (!isObj(s) || s.v !== 1) return null;
      // 逐欄檢查型別:壞掉的那欄換成空的,其他欄照留(wrong:null 不能讓首頁空白)
      var b = blank();
      ["q", "wrong", "lessons"].forEach(function (k) {
        if (!isObj(s[k])) return;
        Object.keys(s[k]).forEach(function (id) { var v = s[k][id]; if (k !== "q" || isObj(v)) b[k][id] = v; });
      });
      if (Array.isArray(s.exams)) b.exams = s.exams.filter(function (e) { return isObj(e) && typeof e.ch === "number" && typeof e.score === "number" && typeof e.total === "number"; });
      if (isObj(s.last) && typeof s.last.href === "string" && typeof s.last.title === "string") b.last = s.last;
      if (typeof s.clr === "number") b.clr = s.clr;
      return b;
    } catch (e) { return null; }
  }
  function merge(d, m) {                     // d:剛讀到的,m:記憶體裡(有沒存到的)
    if ((d.clr || 0) !== (m.clr || 0)) return (d.clr || 0) > (m.clr || 0) ? d : m;
    var o = blank(); o.clr = d.clr || 0;
    Object.keys(d.lessons).concat(Object.keys(m.lessons)).forEach(function (k) { o.lessons[k] = 1; });
    [d, m].forEach(function (s) { Object.keys(s.q).forEach(function (id) {
      var r = s.q[id], cur = o.q[id];
      if (!cur || (r.at || 0) > (cur.at || 0)) { o.q[id] = r; if (s.wrong[id]) o.wrong[id] = 1; else delete o.wrong[id]; }
    }); });
    [d, m].forEach(function (s) { Object.keys(s.wrong).forEach(function (id) { if (!o.q[id]) o.wrong[id] = 1; }); });
    var seen = {};
    o.exams = d.exams.concat(m.exams).filter(function (e) { var k = e.ch + "@" + e.at; if (seen[k]) return false; seen[k] = 1; return true; })
      .sort(function (a, b) { return (a.at || 0) - (b.at || 0); });
    o.last = m.last || d.last;
    return o;
  }
  var S = readStore() || blank();
  function fresh() { var d = readStore(); return d ? (dirty ? merge(d, S) : d) : S; }
  function update(fn) {
    S = fresh();
    S = fn(S) || S;
    try { localStorage.setItem(LS, JSON.stringify(S)); dirty = false; } catch (e) { dirty = true; }   // 無痕模式:只是不保存,下次再合併
    wrongBadge();
  }
  function record(q, ok) {
    update(function (s) {
      var r = s.q[q.id] || { n: 0 };
      r.n++; r.ok = ok; r.at = Date.now(); s.q[q.id] = r;
      if (ok) delete s.wrong[q.id]; else s.wrong[q.id] = 1;
    });
  }
  // 別的分頁存了紀錄:更新 S 和頂列錯題數。只打開一課(只改 last)不算:錯題號沒變就不碰錯題本,首頁數字沒變就不重畫
  function wrongIds() { return Object.keys(S.wrong).sort().join(","); }
  function homeKey() { return [wrongIds(), Object.keys(S.q).length, Object.keys(S.lessons).sort().join(","), S.last ? S.last.href : ""].join("|"); }
  window.addEventListener("storage", function (e) {
    if (e.key !== LS && e.key !== null) return;
    var w0 = wrongIds(), h0 = homeKey();
    S = fresh(); wrongBadge();
    var hs = location.hash;
    if (hs === "#/wrong" && wrongIds() !== w0) wrongChanged();
    else if ((hs === "" || hs === "#/") && homeKey() !== h0 && document.getElementById("vl-reset")) {
      var inMain = main.contains(document.activeElement);
      pageHome();
      if (inMain) main.focus({ preventScroll: true });
    }
  });
  function wrongBadge() { var n = Object.keys(S.wrong).length, el = document.getElementById("vl-wrong-n"); if (el) el.textContent = n ? String(n) : ""; }

  // ---------- 工具 ----------
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function h(tag, attrs, html) { var e = document.createElement(tag); if (attrs) for (var k in attrs) { if (k === "class") e.className = attrs[k]; else e.setAttribute(k, attrs[k]); } if (html != null) e.innerHTML = html; return e; }
  // markdown → HTML;$…$、$$…$$ 先收起來,marked 不會把公式裡的 _ * 當成強調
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
  function md(t, inline) {
    if (!t) return "";
    var keep = [];
    t = t.replace(/\$\$[\s\S]+?\$\$|\$(?!\s)(?:\\\$|[^$\n])+?\$/g, function (m) { keep.push(m); return "" + (keep.length - 1) + ""; });
    t = cjkStrong(t);
    var out = window.marked ? (inline ? marked.parseInline(t) : marked.parse(t)) : esc(t);
    if (keep.length) out = texBack(out, keep);
    // 圖:手機上點了開大圖;捲到才載入
    return out.replace(/<img ([^>]*?)src="([^"]+)"([^>]*)>/g, function (m, a, src, b) {
      return '<a class="vl-imglink" href="' + src + '" target="_blank" rel="noopener"><img loading="lazy" ' + a + 'src="' + src + '"' + b + "></a>" +
        '<small class="vl-imghint">點圖看大圖</small>';
    });
  }
  // 佔位符換回公式:marked 輸出先解析成 DOM,只在文字節點換成 .vl-tex(公式原文先藏起來,MathJax 2 MB,慢網路會先露出 $T=0.497$,
  // 排版完 texDone 拆掉);屬性裡(alt="…")放原文。不用字串位置猜是不是在標籤裡(屬性值有「>」會猜錯,巡檢 12-22 14:47)。
  // 行內公式後面緊接的全形標點(、，。；：）」』！？)和公式包進同一個不換行的 span,標點不會自己掉到下一行行首
  var TEX_PH = /\uE000(\d+)\uE001/g, TEX_PUNCT = /\uE000(\d+)\uE001([、，。；：）」』！？]*)/g;
  function texBack(html, keep) {
    var tpl = document.createElement("template");
    tpl.innerHTML = html;
    [].forEach.call(tpl.content.querySelectorAll("*"), function (el) {
      [].forEach.call(el.attributes, function (a) {
        if (a.value.indexOf("\uE000") >= 0) a.value = a.value.replace(TEX_PH, function (m, i) { return keep[+i]; });
      });
    });
    var tw = document.createTreeWalker(tpl.content, NodeFilter.SHOW_TEXT), nodes = [];
    while (tw.nextNode()) if (tw.currentNode.nodeValue.indexOf("\uE000") >= 0) nodes.push(tw.currentNode);
    nodes.forEach(function (tn) {
      var s = tn.nodeValue, frag = document.createDocumentFragment(), last = 0, m;
      TEX_PUNCT.lastIndex = 0;
      while ((m = TEX_PUNCT.exec(s))) {
        if (m.index > last) frag.appendChild(document.createTextNode(s.slice(last, m.index)));
        var src = keep[+m[1]], tex = document.createElement("span");
        tex.className = "vl-tex"; tex.textContent = src;
        if (m[2] && src.slice(0, 2) !== "$$") {
          // 包起來之後 Firefox 不會在 span 前面斷行(公式整段凸出畫面):前面補 <wbr> 留一個換行點,緊接左括號時不補
          var prev = m.index > 0 ? s.charAt(m.index - 1) : "";
          if (!/[（「『(\[]/.test(prev)) frag.appendChild(document.createElement("wbr"));
          var nw = document.createElement("span");
          nw.className = "vl-nw"; nw.style.whiteSpace = "nowrap";
          nw.appendChild(tex); nw.appendChild(document.createTextNode(m[2])); frag.appendChild(nw);
        } else {
          frag.appendChild(tex);
          if (m[2]) frag.appendChild(document.createTextNode(m[2]));
        }
        last = TEX_PUNCT.lastIndex;
      }
      if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
      tn.parentNode.replaceChild(frag, tn);
    });
    return tpl.innerHTML;
  }
  var mjQueue = Promise.resolve();
  // 排版完(成功或失敗)拆掉 .vl-tex:排好的公式或排不了的原文都露出來;拆成原本的子節點,版面跟沒包之前一樣
  function texDone(el) {
    [].slice.call(el.querySelectorAll(".vl-tex")).forEach(function (s) {
      var p = s.parentNode; while (s.firstChild) p.insertBefore(s.firstChild, s); p.removeChild(s);
    });
  }
  // MathJax 載入失敗(index.html 的 onerror)或等太久:全部 .vl-tex 先顯示原文;之後 MathJax 才到也會照常排版
  function texFail() { document.documentElement.classList.add("vl-mjfail"); }
  // MathJax 好了沒:等 MathJax.startup.promise(script 載完之前 window.MathJax 只是 index.html 的設定物件,沒有 promise)。
  // 不靠 script 的 load 事件:script 可能在我們開始等之前就載完了,但 startup 還沒準備好(慢手機解析 2 MB)
  // 輪詢約 60 秒就停(巡檢 12-22 06:47:MathJax 永遠不好時不要每 0.5 秒跑到永遠);script 之後才載完,load 時再查一次。
  // startup.promise reject(MathJax 起不來)就直接顯示原文
  var mjWait = null, mjRes = null, mjDone = false, mjPolling = false, mjHooked = false, MJ_POLL_MS = 60000;
  function whenMJ() {
    if (!mjWait) {
      mjWait = new Promise(function (res) { mjRes = res; });
      setTimeout(function () { if (!mjDone) texFail(); }, 12000);   // 12 秒還沒好:先顯示原文,之後照樣排版
      var sc = document.querySelector('script[src*="mathjax"]');
      if (sc) sc.addEventListener("load", mjPoll);
    }
    mjPoll();
    return mjWait;
  }
  function mjPoll() {
    if (mjPolling || mjHooked) return;
    mjPolling = true;
    var t0 = Date.now();
    (function poll() {
      if (window.__mjErr) { mjPolling = false; return; }   // 404:原文已顯示,不再等
      var st = window.MathJax && MathJax.startup;
      if (st && st.promise) {
        mjPolling = false; mjHooked = true;
        st.promise.then(function () { mjDone = true; mjRes(); }, function () { texFail(); });
        return;
      }
      var dt = Date.now() - t0;
      if (dt > MJ_POLL_MS) { mjPolling = false; return; }   // 停止輪詢;原文 12 秒時已顯示
      setTimeout(poll, dt < 12000 ? 150 : 500);
    })();
  }
  function typeset(el) {
    var tries = 0;
    (function go() {
      // 還沒放進頁面的元素(交卷後的解析卡)不能排版:MathJax 量不到大小,會畫出巨大的字形;等放進去再排
      if (!el.isConnected) { if (tries++ < 80) setTimeout(go, 50); return; }
      // 排版一次只跑一個:同一頁好幾處同時排版(課文、模擬說明、題目)時,MathJax 會在別人改過的文字節點上切字而整段失敗(第 7 週第 1 課)
      if (window.MathJax && MathJax.typesetPromise) mjQueue = mjQueue.then(function () {
        if (!el.isConnected) return;
        return MathJax.typesetPromise([el]).catch(function () {
          // 整塊失敗時改成逐段排,壞掉的那一段留原文,其他段照常顯示
          var parts = [].slice.call(el.querySelectorAll("p, li, td, th, summary, .cap, .vl-qtext, .vl-opt, .vl-fb > div"));
          return parts.reduce(function (c, e) { return c.then(function () { return MathJax.typesetPromise([e]).catch(function () {}); }); }, Promise.resolve());
        }).then(function () { fitMath(el); texDone(el); wideMath(el); }, function () { texDone(el); });
      });
      else if (window.__mjErr) return;   // 載入失敗(index.html onerror 已加 .vl-mjfail,原文已顯示):不再等
      else whenMJ().then(function () { tries = 0; go(); });
    })();
  }
  // 行內公式比所在段落寬(手機上的長算式):只有這些改成可以左右滑,其他公式照常跟文字對齊
  function fitMath(el) {
    el.querySelectorAll("mjx-container:not([display='true'])").forEach(function (m) {
      var box = m.parentElement;
      while (box && getComputedStyle(box).display === "inline") box = box.parentElement;
      if (!box) return;
      var nw = m.closest(".vl-nw"), mw = m.getBoundingClientRect().width;
      if (nw && nw.getBoundingClientRect().width > box.clientWidth) {
        // 公式加後面的標點比段落寬:公式改成可以左右滑,寬度扣掉標點,標點留在同一行(不掉到下一行行首,也不凸出畫面)
        var pw = Math.ceil(nw.getBoundingClientRect().width - mw) + 2;
        m.classList.add("vl-wide");
        m.style.maxWidth = "calc(100% - " + pw + "px)";
      } else if (mw > box.clientWidth) m.classList.add("vl-wide");
    });
  }
  // 超寬的公式(展開式、.vl-wide 行內式;手機第 14 週第 2 課 413px 只看得到 286px):看得出右邊還有、鍵盤也捲得到(巡檢 12-28 22:47)。
  //   真的超出才加 .vl-ov、tabindex、role=region 和名稱;還沒捲到底加 .vl-xs(右緣陰影,捲到底拿掉)。沒超寬的不動
  //   12-29 06:47:課文表格(第 4 週第 2 課)比照公式;表格不加 role(保留表格語意),只加 tabindex 和名稱、右緣淡出
  var OV_ATTR = ["tabindex", "role", "aria-label"];
  function setOv(m) {
    if (!m.classList.contains("vl-ov")) OV_ATTR.forEach(function (k) { m.dataset["vl0" + k.replace("-", "")] = m.hasAttribute(k) ? m.getAttribute(k) : "\u0000"; });   // 先記下原本的(MathJax 自己的 tabindex)
    m.classList.add("vl-ov"); m.setAttribute("tabindex", "0");
    if (m.tagName === "TABLE") m.setAttribute("aria-label", "表格（可左右捲動）");
    else { m.setAttribute("role", "region"); m.setAttribute("aria-label", "公式（可左右捲動）"); }
  }
  function unOv(m) {   // 不再超出:還原成原本的屬性
    if (!m.classList.contains("vl-ov")) return;
    m.classList.remove("vl-ov", "vl-xs");
    OV_ATTR.forEach(function (k) { var v = m.dataset["vl0" + k.replace("-", "")]; if (v === undefined || v === "\u0000") m.removeAttribute(k); else m.setAttribute(k, v); });
  }
  function wideMath(root) {
    if (!root || !root.querySelectorAll) return;
    var ms = [].slice.call(root.querySelectorAll('mjx-container[display="true"], mjx-container.vl-wide, .vl-md table'));
    var ov = ms.map(function (m) { return m.offsetParent !== null && m.scrollWidth > m.clientWidth + 2; });   // 先全部量完再改;差 1–2px 看不出來,也捲不動
    ms.forEach(function (m, i) { if (ov[i]) { setOv(m); xsMath(m); } else if (m.offsetParent !== null) unOv(m); });   // 收合著的(量不到)先不動,展開時再量
  }
  // 重量:寬度變了(橫放載入再轉直)、收合區塊展開。先拿掉舊的 .vl-wide 和 maxWidth,再 fitMath、wideMath(巡檢 12-29 06:47:
  //   原本 resize 只跑 wideMath,轉直後行內長式沒被標成 .vl-wide,整頁變 474–610px 寬)
  function refit(root) {
    if (!root || !root.querySelectorAll) return;
    [].forEach.call(root.querySelectorAll("mjx-container.vl-wide"), function (m) {
      if (m.offsetParent === null) return;   // 收合著的維持原樣
      unOv(m); m.classList.remove("vl-wide"); m.style.maxWidth = "";
    });
    fitMath(root); wideMath(root);
  }
  function xsMath(m) { m.classList.toggle("vl-xs", m.scrollLeft + m.clientWidth < m.scrollWidth - 2); }
  document.addEventListener("scroll", function (e) { var t = e.target; if (t.classList && t.classList.contains("vl-ov")) xsMath(t); }, true);
  document.addEventListener("toggle", function (e) { var d = e.target; if (d.open && d.closest && d.closest("#vl-main")) refit(d); }, true);   // 收合區塊裡的公式、表格展開後才量得到
  var wmW = document.documentElement.clientWidth, wmT;
  window.addEventListener("resize", function () {   // 只有寬度變才重量(手機捲動時網址列伸縮只改高度)
    var w = document.documentElement.clientWidth; if (w === wmW) return; wmW = w;
    clearTimeout(wmT); wmT = setTimeout(function () { var mn = document.getElementById("vl-main"); if (mn) refit(mn); }, 200);
  });
  function fmt(v) { var a = Math.abs(v); return a >= 1000 ? v.toFixed(1).replace(/\.0$/, "") : a >= 100 ? (+v.toFixed(2)).toString() : (+v.toPrecision(5)).toString(); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function css(v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim() || "#888"; }

  // 數值作答(2026-12-25 VS-sims-02):全形字(數字、英文、符號、全形空白)、各種減號都收;正負號或小數點旁的空白不算。
  // 千分位逗號只收標準寫法(1,200、12,345.6);「0,707」「954,93」分不出是小數點還是千分位,不收。
  // 數字後面可以接單位,但要和題目的單位一樣(常見寫法也算:rad/sec、μm、m/s^2、度、公釐、分貝、轉/分鐘);中間還有數字(400/3)就不收。
  function normAns(raw) {
    return String(raw).replace(/[\uFF01-\uFF5E]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })
      .replace(/\u3000/g, " ").replace(/｡/g, ".").replace(/(\d)\s*。\s*(?=\d)/g, "$1.").replace(/[−–]/g, "-")   // 中文輸入法的「0。5」
      .replace(/(\d)\s+(?=\d)/g, "$1").replace(/^\s*([-+])\s+(?=[\d.])/, "$1").replace(/(\d)\s*\.\s*(?=\d)/g, "$1.")
      .replace(/(\d)\s*[×xX*·]\s*10\s*\^\s*\(?\s*([-+]?\d+)\s*\)?/g, "$1e$2")              // 1.2×10^3、1.2*10^3、1.2x10^(-3)
      .replace(/(\d)\s*[×xX*·]\s*10([⁻⁺]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g, function (_, d, e) {               // 1.2×10³、1.2×10⁻³
        return d + "e" + e.replace(/[⁻⁺⁰¹²³⁴⁵⁶⁷⁸⁹]/g, function (c) { return "-+0123456789".charAt("⁻⁺⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(c)); });
      })
      .replace(/^\s+|\s+$/g, "");
  }
  function answered(v) { return v !== undefined && v !== null && String(v).trim() !== ""; }   // 只打空白不算已作答
  var UNIT_WORD = [[/公斤/g, "kg"], [/公尺/g, "m"], [/公釐|毫米/g, "mm"], [/微米/g, "um"], [/奈米/g, "nm"], [/牛頓/g, "n"], [/焦耳/g, "j"], [/分貝/g, "db"],
    [/赫茲|赫/g, "hz"], [/毫秒/g, "ms"], [/秒鐘?$|seconds?$|secs?$/g, "s"], [/秒/g, "s"], [/周期|cycles?$/g, "週期"]];
  var UNIT_ALIAS = { "度": "°", "deg": "°", "degree": "°", "degrees": "°", "º": "°", "x": "倍", "×": "倍", "percent": "%",
    "r/min": "rpm", "rev/min": "rpm", "轉/分": "rpm", "轉/分鐘": "rpm", "轉每分": "rpm", "轉每分鐘": "rpm" };
  function unitKey(u) {
    var s = String(u).toLowerCase().replace(/\s+/g, "").replace(/[（(）)。，、；;：:！!？?]/g, "").replace(/\.+$/, "").replace(/／/g, "/")
      .replace(/[μµ]/g, "u").replace(/²/g, "2").replace(/\^/g, "").replace(/％/g, "%");
    UNIT_WORD.forEach(function (w) { s = s.replace(w[0], w[1]); });
    s = UNIT_ALIAS[s] || s;
    return s === "無因次" ? "" : s;
  }
  // 題目的單位是中文量詞(個、點、次、週期、倍)時,後面多寫名詞也算:「14 個參數」「5.5 個週期」
  function sameUnit(k, want) {
    if (k === want) return true;
    if (want === "週期" && /^(?:次|圈)$/.test(k)) return true;          // 「振幾次」:振 5.5 次 = 5.5 個週期
    if (!/^[\u4e00-\u9fff]+$/.test(want)) return false;
    var r = want === "個" ? k : k.replace(/^個(?=.)/, "");
    return r === want || (r.indexOf(want) === 0 && /^[\u4e00-\u9fff]+$/.test(r.slice(want.length)));
  }
  // 回傳 {v: 數值(看不懂是 NaN), comma: 逗號寫法分不清, unitBad: 有寫單位但和題目不同, u: 寫的單位}
  function parseAns(raw, unit) {
    var s = normAns(raw), m = /^[-+]?(?:\d[\d,]*(?:\.\d*)?|\.\d+)(?:e[-+]?\d+)?/i.exec(s);
    if (!m) return { v: NaN };
    var num = m[0], rest = s.slice(num.length).replace(/^\s+/, "");
    if (num.indexOf(",") >= 0) {
      if (!/^[-+]?[1-9]\d{0,2}(?:,\d{3})+(?:\.\d+)?(?:e[-+]?\d+)?$/i.test(num)) return { v: NaN, comma: true };
      num = num.replace(/,/g, "");
    }
    if (/[\d,]/.test(rest.replace(/([a-z])\^?[23](?!\d)/gi, "$1"))) return { v: NaN };   // m/s^2 的 2 是次方,不算
    var r = { v: parseFloat(num), u: rest }, uk = unitKey(rest);
    if (unit != null && uk && !sameUnit(uk, unitKey(unit))) r.unitBad = true;      // 只剩標點(「800。」)不算寫了單位
    return r;
  }
  // 只要數值(不看單位):RPM 換算器、刀刃數這類輸入框用
  function parseNum(raw) { var r = parseAns(raw); return r.comma ? NaN : r.v; }
  // 判分:看不懂、逗號分不清、單位不對都算錯
  function ansOk(raw, q) { var r = parseAns(raw, q.unit); return !r.comma && !r.unitBad && !isNaN(r.v) && within(r.v, q); }
  function ansMsg(r, q) {
    return r.comma ? "看不出逗號是小數點還是千分位：小數點請用「.」，千分位寫成 1,200 或不寫。"
      : r.unitBad ? (unitKey(q.unit) ? "單位請用 " + q.unit + "（也可以只寫數字）。" : "這題沒有單位，只寫數字就好。") : "";
  }
  // 考試中:只提醒寫法(不透露對錯);空白不提醒
  function inputMsg(raw, q) {
    if (!String(raw == null ? "" : raw).trim()) return "";
    var r = parseAns(raw, q.unit);
    return ansMsg(r, q) || (isNaN(r.v) ? "看不出這是一個數字（像 400/3 請先算成小數）。" : "");
  }
  // 交卷後:寫法的問題造成判錯時,說是哪裡
  function whyMsg(raw, q) {
    if (!String(raw == null ? "" : raw).trim()) return "";
    var r = parseAns(raw, q.unit);
    return r.comma ? "逗號看不出是小數點還是千分位" : r.unitBad ? (unitKey(q.unit) ? "單位寫成 " + r.u + "，這題用 " + q.unit : "這題沒有單位，寫成了 " + r.u)
      : isNaN(r.v) ? "看不出是一個數字" : "";
  }
  function within(v, q) { var t = q.tol || {}; return "abs" in t ? Math.abs(v - q.answer) <= t.abs : Math.abs(v - q.answer) <= (t.rel || 0.01) * Math.abs(q.answer); }
  function tolText(q) { var t = q.tol || {}; return "abs" in t ? "誤差 ±" + t.abs + " " + q.unit + " 內算對" : "誤差 " + (t.rel * 100).toFixed(t.rel < 0.01 ? 1 : 0) + "% 內算對"; }

  // ---------- 章節資料(之後章節多了才用得到動態載入) ----------
  function ensureCh(n) {
    if (window.LAB_CH[n]) return Promise.resolve(window.LAB_CH[n]);
    return new Promise(function (ok, bad) {
      var s = document.createElement("script");
      s.src = "data/ch" + (n < 10 ? "0" : "") + n + ".js";
      var fail = function () { s.remove(); bad(); };               // 拿掉失敗的 script,按「重試」才會重新下載
      s.onload = function () { window.LAB_CH[n] ? ok(window.LAB_CH[n]) : fail(); };
      s.onerror = fail;
      document.head.appendChild(s);
    });
  }
  function readyWeeks() { return IDX.weeks.filter(function (w) { return w.ready; }); }
  function allQuestions() {
    var out = [];
    Object.keys(window.LAB_CH).forEach(function (k) { window.LAB_CH[k].questions.forEach(function (q) { out.push({ q: q, ch: window.LAB_CH[k] }); }); });
    return out;
  }

  // ---------- 答錯時「錯在哪一步」:資料在題目的 q.miss(lab_build 由 _整合/lab/VIBRATION/miss.json 放進來) ----------
  // num / sim:常見的錯誤數值(差 1% 內就認得出來)→ 說是哪一步錯;mcq:每個錯的選項;tf:選錯時
  function missWhy(q, given) {
    var m = q.miss; if (!m || given == null || given === "") return "";
    if (q.type === "mcq") return (m.opt && m.opt[given]) || "";
    if (q.type === "tf") return given !== q.a ? m.tf || "" : "";
    var r = parseAns(given, q.unit); if (r.comma || r.unitBad || isNaN(r.v)) return "";
    for (var i = 0; i < (m.v || []).length; i++) if (Math.abs(r.v - m.v[i][0]) <= 0.01 * Math.abs(m.v[i][0])) return m.v[i][1];
    return "";
  }
  function isD1() { return document.documentElement.classList.contains("d1"); }

  // ---------- 題目卡 ----------
  var TYPE = { num: "計算", mcq: "選擇", tf: "觀念判斷", sim: "動手調" };
  // opts.mode:"practice"(答完立刻解析)、"exam"(只收答案)、"review"(交卷後,opts.given 是作答)
  function qCard(q, i, opts) {
    var mode = opts.mode, card = h("div", { class: "vl-card vl-q", id: "q-" + q.id, "data-qid": q.id });
    card.innerHTML = '<div class="vl-qhead"><b>第 ' + (i + 1) + ' 題</b><span class="vl-tag' + (q.type === "sim" ? " sim" : "") + '">' + TYPE[q.type] + '</span>' +
      (opts.chTitle ? '<span class="vl-muted">' + esc(opts.chTitle) + '</span>' : "") + '</div><div class="vl-qtext">' + md(q.q, true) + "</div>";
    if (q.type === "sim") card.appendChild(simFor(q.sim, true));
    var body = h("div"), fb = h("div", { class: "vl-fb", role: "status", "aria-live": "polite", tabindex: "-1" });
    card.appendChild(body); card.appendChild(fb);
    var done = false;

    function feedback(ok, givenText, why, gk) {   // gk:選擇／是非選的那個(查「錯在哪一步」)
      fb.className = "vl-fb " + (ok ? "ok" : "bad");
      var right = q.type === "mcq" ? q.options[q.a] : q.type === "tf" ? (q.a ? "對" : "錯") : fmt(q.answer) + " " + q.unit;
      var miss = ok ? "" : missWhy(q, q.type === "mcq" || q.type === "tf" ? gk : givenText);
      fb.innerHTML = (isD1() && givenText != null ? '<span class="vl-stamp ' + (ok ? "ok" : "ng") + '" aria-hidden="true">' + (ok ? "合格 OK" : "不合格 NG") + "</span>" : "") +
        '<b class="v">' + (ok ? "答對了" : (givenText == null ? "沒有作答" : "不對") + (why ? "（" + esc(why) + "）" : "") + "。正解：" + esc(right)) + "</b>" +
        (miss ? '<p class="vl-miss"><b>錯在哪一步：</b>' + esc(miss) + "</p>" : "") + md(q.explain, true) +
        '<span class="vl-src">出處：知識庫「' + esc(q.src.note) + "」" + esc(q.src.ref) + "</span>";
      typeset(fb);
    }
    function finish(ok, givenText, gk) {
      done = true;
      if (mode === "practice") { record(q, ok); feedback(ok, givenText, "", gk); fb.focus({ preventScroll: true }); addRetry(); if (opts.onDone) opts.onDone(); }
    }
    function addRetry() {
      var b = h("button", { type: "button", class: "vl-btn ghost vl-retry" }, "再做一次");
      b.onclick = function () { var n = qCard(q, i, opts); card.replaceWith(n); typeset(n); };
      fb.appendChild(b);
    }

    if (q.type === "num" || q.type === "sim") {
      var wrap = h("div", { class: "vl-num" }), inp = h("input", { type: "text", inputmode: "text", autocomplete: "off", autocapitalize: "off", spellcheck: "false", enterkeyhint: "done", "aria-label": "第 " + (i + 1) + " 題答案（" + q.unit + "）" });
      wrap.appendChild(inp); wrap.appendChild(h("span", { class: "unit" }, esc(q.unit)));
      body.appendChild(wrap); body.appendChild(h("div", { class: "vl-hint" }, tolText(q) + (unitKey(q.unit) ? "；後面可以加單位（" + q.unit + "），要和題目的單位一樣" : "；這題沒有單位，只寫數字")));
      if (mode === "practice") {
        var go = h("button", { type: "button", class: "vl-btn" }, "檢查");
        wrap.appendChild(go);
        var check = function () {
          if (done) return;
          var r = parseAns(inp.value, q.unit), v = r.v, msg = ansMsg(r, q);
          if (msg) { fb.className = "vl-fb err"; fb.textContent = msg; return; }        // 寫法的問題先講,不判分,改了再按
          if (isNaN(v)) { fb.className = "vl-fb err"; fb.textContent = "請輸入一個數字，例如 " + fmt(q.answer > 100 ? 800 : 0.5) + "。"; return; }
          var ok = within(v, q);
          inp.readOnly = true; go.disabled = true; inp.classList.add(ok ? "ok" : "bad");
          finish(ok, inp.value);
        };
        go.onclick = check;
        inp.addEventListener("keydown", function (e) { if (e.key === "Enter") check(); });
      } else if (mode === "exam") {
        // 考試不給對錯,只提醒寫法(交卷時這樣寫算錯);打字途中不跳提醒,離開輸入框(change)才提醒,改好了馬上收掉
        var warn = function (msg) { fb.className = msg ? "vl-fb err" : "vl-fb"; fb.textContent = msg ? msg + "照這樣交卷會算錯。" : ""; };
        if (answered(opts.sheet[q.id])) inp.value = opts.sheet[q.id];          // 暫存的答案填回來(離開又回到考試頁)
        inp.addEventListener("input", function () { opts.sheet[q.id] = inp.value; opts.onChange(); if (fb.textContent && !inputMsg(inp.value, q)) warn(""); });
        inp.addEventListener("change", function () { warn(inputMsg(inp.value, q)); });
      } else {
        var g = opts.given;
        inp.value = g == null ? "" : g; inp.readOnly = true;
        var okR = g != null && ansOk(g, q);
        inp.classList.add(okR ? "ok" : "bad");
        feedback(okR, g, okR ? "" : whyMsg(g, q));
      }
      return card;
    }

    // 選擇與是非
    var box = h("div", { class: "vl-opts" + (q.type === "tf" ? " tf" : "") });
    var keys = q.type === "tf" ? [true, false] : shuffle(q.options.map(function (_, k) { return k; }));
    var btns = keys.map(function (k) {
      var b = h("button", { type: "button", class: "vl-opt", "data-k": String(k) }, q.type === "tf" ? (k ? "對" : "錯") : md(q.options[k], true));
      box.appendChild(b);
      return b;
    });
    body.appendChild(box);
    function paint(given) {
      btns.forEach(function (b, j) {
        var k = keys[j]; b.disabled = true;
        if (k === q.a) b.classList.add("ok");
        else if (k === given) b.classList.add("bad");
      });
    }
    if (mode === "review") { var gv = opts.given; paint(gv); feedback(gv === q.a, gv == null ? null : "", "", gv); return card; }
    if (mode === "exam" && opts.sheet[q.id] !== undefined) btns.forEach(function (b, j) { if (keys[j] === opts.sheet[q.id]) { b.classList.add("sel"); b.setAttribute("aria-pressed", "true"); } });
    btns.forEach(function (b, j) {
      b.onclick = function () {
        var k = keys[j];
        if (mode === "exam") { btns.forEach(function (x) { x.classList.remove("sel"); x.setAttribute("aria-pressed", "false"); }); b.classList.add("sel"); b.setAttribute("aria-pressed", "true"); opts.sheet[q.id] = k; opts.onChange(); return; }
        if (done) return;
        paint(k); finish(k === q.a, "", k);
      };
    });
    return card;
  }

  // ---------- 模擬 ----------
  var sims = [];
  function redrawSims() { sims = sims.filter(function (s) { return document.body.contains(s.el); }); sims.forEach(function (s) { s.draw(); }); }
  window.addEventListener("resize", redrawSims);
  function simFor(cfg, inQuestion) {
    if (cfg.kind === "units") return simUnits(cfg);
    if (cfg.kind === "free") return simFree(cfg, inQuestion);
    if (cfg.kind === "calc") return simCalc(cfg, inQuestion);
    if (cfg.kind === "embed") return simEmbed(cfg);
    return simSine(cfg, inQuestion);
  }

  // 現有的 vib_sims 分頁(同網站,量得到高度):整頁內嵌,高度跟著內容
  function simEmbed(cfg) {
    var box = h("div", { class: "vl-sim vl-embed" });
    var fr = h("iframe", { src: "../embeds/vib_sims/index.html#" + cfg.tab, title: cfg.title || "互動模擬", loading: "lazy" });
    fr.style.cssText = "width:100%;border:0;border-radius:8px;height:720px;display:block;background:var(--surface)";
    function fit() { try { var d = fr.contentDocument; if (d && d.body) fr.style.height = Math.max(300, d.documentElement.scrollHeight) + "px"; } catch (e) { /* 不同網域:維持預設高度 */ } }
    fr.addEventListener("load", function () { fit(); try { new ResizeObserver(fit).observe(fr.contentDocument.body); } catch (e) { /* 舊瀏覽器 */ } });
    box.appendChild(fr);
    box.appendChild(h("div", { class: "cap" }, esc(cfg.cap || "課程網站的互動模擬；也可以") + ' <a href="../embeds/vib_sims/index.html#' + esc(cfg.tab) + '" target="_blank" rel="noopener">開新視窗</a>。'));
    var o = { el: box, draw: fit }; sims.push(o);
    return box;
  }

  // 通用計算器:題目資料給輸入(滑桿)和輸出(用輸入算的式子),給第 8、12–16 週這類「改數字看結果」的概念
  // cfg.inputs:[{k, label, unit, min, max, step, val}];cfg.outputs:[{label, unit, expr, digits, hideInQuestion}]
  function simCalc(cfg, inQuestion) {
    var box = h("div", { class: "vl-sim" }), ctr = h("div", { class: "vl-ctrls" }), rd = h("div", { class: "vl-read", "aria-live": "polite" }), sl = {}, init = cfg.init || {};
    cfg.inputs.forEach(function (it) {
      var s = slider(it.label, it.k, it.min, it.max, it.step, it.k in init ? init[it.k] : it.val, function (v) { return fmt(v) + (it.unit ? " " + it.unit : ""); });
      sl[it.k] = s; ctr.appendChild(s.el); s.input.addEventListener("input", draw);
    });
    var names = cfg.inputs.map(function (it) { return it.k; });
    var fns = cfg.outputs.map(function (o) { return new Function(names.join(","), "with (Math) { return (" + o.expr + "); }"); });
    box.appendChild(ctr); box.appendChild(rd);
    if (cfg.cap) box.appendChild(h("div", { class: "cap" }, md(cfg.cap, true)));
    function draw() {
      var args = names.map(function (k) { return sl[k].get(); });
      rd.innerHTML = cfg.outputs.map(function (o, j) {
        if (inQuestion && o.hideInQuestion) return "";
        var v = fns[j].apply(null, args);
        var txt = typeof v === "string" ? v : !isFinite(v) ? "—" : (o.digits != null ? (+v).toFixed(o.digits) : fmt(v));
        return "<div>" + esc(o.label) + "<b>" + esc(txt + (o.unit ? " " + o.unit : "")) + "</b></div>";
      }).join("");
    }
    draw();
    var o = { el: box, draw: draw }; sims.push(o);
    return box;
  }

  // 有阻尼自由振動:x(t) = X e^{-ζωn t} cos(ωd t),虛線是包絡線
  function simFree(cfg, inQuestion) {
    var init = cfg.init || {}, box = h("div", { class: "vl-sim" }), cv = h("canvas", { role: "img", "aria-label": "自由振動波形" });
    box.appendChild(cv);
    var ctr = h("div", { class: "vl-ctrls" }), sl = {};
    [["質量 m", "m", 1, 50, 1, 10, function (v) { return v + " kg"; }], ["剛性 k", "k", 1, 1000, 1, 400, function (v) { return v + " kN/m"; }], ["阻尼比 ζ", "z", 0, 0.5, 0.01, 0.05, function (v) { return v.toFixed(2); }]]
      .forEach(function (c) { var s = slider(c[0], c[1], c[2], c[3], c[4], c[1] in init ? init[c[1]] : c[5], c[6]); sl[c[1]] = s; ctr.appendChild(s.el); s.input.addEventListener("input", draw); });
    box.appendChild(ctr);
    var rd = h("div", { class: "vl-read", "aria-live": "polite" });
    box.appendChild(rd);
    box.appendChild(h("div", { class: "cap" }, "初始位移 1 mm、初速 0 放手。實線是 x(t)，虛線 e^(−ζωₙt) 是通過各峰值的衰減曲線（真正的包絡線要再乘 1/√(1−ζ²)）；ζ = 0 時振幅不會衰減。"));
    function draw() {
      var m = sl.m.get(), k = sl.k.get() * 1e3, z = sl.z.get(), wn = Math.sqrt(k / m), fn = wn / (2 * Math.PI), wd = wn * Math.sqrt(1 - z * z), fd = wd / (2 * Math.PI);
      var t1 = 6 / fn, hide = inQuestion ? (cfg.hide || []) : [];
      var dpr = window.devicePixelRatio || 1, W = cv.clientWidth || 600, H = cv.clientHeight || 220;
      cv.width = W * dpr; cv.height = H * dpr;
      var g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      var L = 42, R = 10, Tp = 12, B = 34, pw = W - L - R, ph = H - Tp - B, X = function (t) { return L + t / t1 * pw; }, Y = function (y) { return Tp + ph / 2 - y / 1.15 * ph / 2; };
      g.strokeStyle = css("--line-2"); g.fillStyle = css("--muted"); g.font = "11px system-ui,sans-serif"; g.lineWidth = 1;
      g.beginPath(); g.moveTo(L, Y(0)); g.lineTo(L + pw, Y(0)); g.moveTo(L, Tp); g.lineTo(L, Tp + ph); g.stroke();
      g.textAlign = "right"; g.textBaseline = "middle"; [1, 0, -1].forEach(function (v) { g.fillText(String(v), L - 5, Y(v)); }); g.textBaseline = "alphabetic";
      g.textAlign = "center"; for (var j = 0; j <= 6; j++) g.fillText((1e3 * j / fn).toFixed(t1 * 1e3 / 6 < 10 ? 1 : 0), X(j / fn), H - B + 14);
      g.textAlign = "right"; g.fillText("t (ms)，x (mm)", W - R, H - 3);
      g.save(); g.setLineDash([5, 4]); g.strokeStyle = css("--bad");
      [1, -1].forEach(function (sg) { g.beginPath(); for (var i = 0; i <= 300; i++) { var t = i / 300 * t1, y = sg * Math.exp(-z * wn * t); i ? g.lineTo(X(t), Y(y)) : g.moveTo(X(t), Y(y)); } g.stroke(); });
      g.restore();
      g.strokeStyle = css("--accent"); g.lineWidth = 2.2; g.beginPath();
      var n = Math.max(600, pw * 2), ph0 = Math.atan2(z, Math.sqrt(1 - z * z));
      for (var i2 = 0; i2 <= n; i2++) { var t = i2 / n * t1, y = Math.exp(-z * wn * t) * Math.cos(wd * t - ph0) / Math.cos(ph0); i2 ? g.lineTo(X(t), Y(y)) : g.moveTo(X(t), Y(y)); }
      g.stroke();
      var reads = [["ωₙ = √(k/m)", wn.toFixed(1) + " rad/s", "wn"], ["fₙ", fn.toFixed(2) + " Hz", "fn"], ["ω_d = ωₙ√(1−ζ²)", wd.toFixed(1) + " rad/s", "wd"], ["f_d", fd.toFixed(2) + " Hz", "fd"],
        ["對數衰減率 δ", z > 0 ? (2 * Math.PI * z / Math.sqrt(1 - z * z)).toFixed(3) : "0", "delta"], ["一週期後振幅比", Math.exp(-2 * Math.PI * z / Math.sqrt(1 - z * z)).toFixed(3), "ratio"]];
      rd.innerHTML = reads.filter(function (r) { return hide.indexOf(r[2]) < 0; }).map(function (r) { return "<div>" + esc(r[0]) + "<b>" + esc(r[1]) + "</b></div>"; }).join("");
    }
    var o = { el: box, draw: draw }; sims.push(o);
    requestAnimationFrame(draw);
    if (window.ResizeObserver) new ResizeObserver(function () { draw(); }).observe(cv);
    return box;
  }

  // 螢幕閱讀器唸不出來或唸錯的數學符號 → 文字(希臘字母用英文讀法,上下標變成普通數字)
  var SPEAK = { "ζ": " zeta ", "φ": " phi ", "Δ": " delta ", "δ": " delta ", "ω": " omega ", "Ω": " Omega ", "σ": " sigma ", "α": " alpha ", "β": " beta ",
    "π": " pi ", "√": " 根號 ", "×": " 乘 ", "·": " 乘 ", "−": " 減 ", "±": " 正負 ", "≈": " 約等於 ", "²": " 平方", "³": " 立方", "⁴": " 四次方",
    "₀": "0", "₁": " 1", "₂": " 2", "₃": " 3", "ₙ": " n", "ẋ": " x dot ", "ẍ": " x double dot ", "°": " 度" };
  function speak(t) { return String(t).replace(/[ζφΔδωΩσαβπ√×·−±≈²³⁴₀₁₂₃ₙẋẍ°]/g, function (c) { return SPEAK[c]; }).replace(/_/g, " ").replace(/\s+/g, " ").trim(); }
  function slider(label, id, min, max, step, val, show) {
    var w = h("label", { class: "vl-ctrl" });
    w.innerHTML = "<span>" + label + "</span><output></output>";
    // <output> 排在 input 前面,<label> 算出來的名稱會是 output 的值(Firefox 讀到空的):直接給 aria-label,數學符號改成唸得出來的字
    var r = h("input", { type: "range", min: min, max: max, step: step, value: val, "data-k": id, "aria-label": speak(label) });
    w.appendChild(r);
    var o = w.querySelector("output");
    o.setAttribute("aria-hidden", "true");          // 值由 aria-valuetext 唸,不重複
    function upd() { var t = show(+r.value); o.textContent = t; r.setAttribute("aria-valuetext", speak(t)); r.style.setProperty("--p", ((r.value - min) / (max - min) * 100) + "%"); }
    r.addEventListener("input", upd); upd();
    return { el: w, input: r, get: function () { return +r.value; } };
  }

  var MODES = {
    basic: { cap: "改振幅、頻率、相位，看波形怎麼變；時間軸固定 0–50 ms，頻率越高、同樣時間內的週期越多。",
      ctrls: [["振幅 A", "A", 0.2, 2, 0.1, 1, function (v) { return v.toFixed(1); }], ["頻率 f", "f", 10, 200, 10, 50, function (v) { return v + " Hz"; }], ["相位 φ", "ph", -180, 180, 15, 0, function (v) { return v + "°"; }]] },
    amp: { cap: "主成分 50 Hz；加上 3 次諧波後，紅點線（峰值）和藍虛線（RMS）的比值就不再是 1.414。",
      ctrls: [["主成分振幅", "A", 0.5, 3, 0.5, 3, function (v) { return v.toFixed(1); }], ["3 次諧波振幅", "a3", 0, 2, 0.25, 0, function (v) { return v.toFixed(2); }]] },
    freq: { cap: "兩個頻率相加；灰色直線是合成週期（兩個頻率最大公因數的倒數）。把第二個振幅調成 0 只剩單一頻率。",
      ctrls: [["頻率 f₁", "f", 10, 200, 10, 100, function (v) { return v + " Hz"; }], ["頻率 f₂", "f2", 10, 500, 10, 300, function (v) { return v + " Hz"; }], ["f₂ 的振幅", "a2", 0, 1, 0.25, 0.5, function (v) { return v.toFixed(2); }]] },
    kin: { cap: "位移 x、速度 v、加速度 a 各自除以自己的峰值畫在一起，看相位：v 比 x 領先 90°，a 比 x 領先 180°（反相）。峰值讀數看下面的格子。",
      ctrls: [["位移峰值 X", "X", 0.01, 1, 0.01, 0.1, function (v) { return v.toFixed(2) + " mm"; }], ["頻率 f", "f", 10, 500, 10, 100, function (v) { return v + " Hz"; }]] },
    phase: { cap: "A、B 同頻率；B 比 A 晚 Δt 才到波峰。虛線標出兩個波峰。",
      ctrls: [["頻率 f", "f", 10, 200, 10, 200, function (v) { return v + " Hz"; }], ["B 的延遲 Δt", "dt", 0, 10, 0.025, 0.625, function (v) { return v.toFixed(3) + " ms"; }]] }
  };

  function simSine(cfg, inQuestion) {
    var M = MODES[cfg.mode] || MODES.basic, init = cfg.init || {};
    var box = h("div", { class: "vl-sim" }), cv = h("canvas", { role: "img", "aria-label": "波形圖" });
    box.appendChild(cv);
    var ctr = h("div", { class: "vl-ctrls" }), S2 = {};
    M.ctrls.forEach(function (c) { var s = slider(c[0], c[1], c[2], c[3], c[4], c[1] in init ? init[c[1]] : c[5], c[6]); S2[c[1]] = s; ctr.appendChild(s.el); s.input.addEventListener("input", draw); });
    box.appendChild(ctr);
    var rd = h("div", { class: "vl-read", "aria-live": "polite" });
    box.appendChild(rd); box.appendChild(h("div", { class: "cap" }, M.cap));
    function val(k, d) { return S2[k] ? S2[k].get() : d; }
    function gcd(a, b) { a = Math.round(a); b = Math.round(b); while (b) { var t = a % b; a = b; b = t; } return a; }

    function draw() {
      var dpr = window.devicePixelRatio || 1, W = cv.clientWidth || 600, H = cv.clientHeight || 220;
      cv.width = W * dpr; cv.height = H * dpr;
      var g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      var cA = css("--accent"), cB = css("--bad"), cG = css("--line-2"), cT = css("--muted"), cOk = css("--ok");
      var mode = cfg.mode || "basic", f = val("f", 50), T = 1 / f, t1, ymax, waves = [], reads = [];
      if (mode === "basic") {
        var A = val("A", 1), ph = val("ph", 0) * Math.PI / 180;
        t1 = 0.05; ymax = 2.2;
        waves.push({ c: cA, fn: function (t) { return A * Math.sin(2 * Math.PI * f * t + ph); }, name: "x(t)" });
        reads = [["週期 T", (1e3 * T).toFixed(2) + " ms", "T"], ["角頻率 ω", (2 * Math.PI * f).toFixed(1) + " rad/s", "w"], ["x(0) = A sin φ", (A * Math.sin(ph)).toFixed(3), "x0"]];
      } else if (mode === "amp") {
        f = 50; T = 0.02; t1 = 0.04;
        var A1 = val("A", 3), a3 = val("a3", 0), x = function (t) { return A1 * Math.sin(2 * Math.PI * f * t) + a3 * Math.sin(6 * Math.PI * f * t); };
        var N = 4000, s2 = 0, pk = 0, mn = 0;
        for (var i = 0; i < N; i++) { var v = x(i * T / N); s2 += v * v; pk = Math.max(pk, Math.abs(v)); mn = Math.min(mn, v); }
        var rms = Math.sqrt(s2 / N), mx = 0; for (i = 0; i < N; i++) mx = Math.max(mx, x(i * T / N));
        ymax = Math.max(1, A1 + a3) * 1.15;
        waves.push({ c: cA, fn: x, name: "x(t)" });
        var hidK = function (k) { return inQuestion && (cfg.hide || []).indexOf(k) >= 0; };   // 題目藏了讀數,圖上的線也不標數字
        waves.lines = [{ y: pk, c: cB, dash: [2, 3], label: hidK("pk") ? "峰值" : "峰值 " + pk.toFixed(3) }, { y: -pk, c: cB, dash: [2, 3] }, { y: rms, c: css("--accent-ink"), dash: [7, 4], label: hidK("rms") ? "RMS" : "RMS " + rms.toFixed(3) }];
        reads = [["峰值", pk.toFixed(3), "pk"], ["峰對峰值", (mx - mn).toFixed(3), "pp"], ["RMS", rms.toFixed(3), "rms"], ["峰值因子 CF", (pk / rms).toFixed(3), "cf"]];
      } else if (mode === "kin") {
        var Xp = val("X", 0.1), w = 2 * Math.PI * f, hideK = inQuestion ? (cfg.hide || []) : [];
        t1 = 2 / f; ymax = 1.3;
        waves.push({ c: cA, fn: function (t) { return Math.sin(w * t); }, name: "x" });
        waves.push({ c: cOk, fn: function (t) { return Math.cos(w * t); }, name: "v", dash: [7, 4] });
        waves.push({ c: cB, fn: function (t) { return -Math.sin(w * t); }, name: "a", dash: [2, 3] });
        waves.legend = [["— x 位移", cA], ["‐‐ v 速度", cOk], ["·· a 加速度", cB]];
        reads = [["位移峰值 X", Xp.toFixed(2) + " mm", "x"], ["速度峰值 ωX", (w * Xp).toFixed(1) + " mm/s", "v"], ["加速度峰值 ω²X", (w * w * Xp / 1e3).toFixed(2) + " m/s²", "a"], ["加速度峰值（g）", (w * w * Xp / 1e3 / 9.80665).toFixed(3) + " g", "g"]]
          .filter(function (r) { return hideK.indexOf(r[2]) < 0; });
      } else if (mode === "freq") {
        var f2 = val("f2", 300), a2 = val("a2", 0.5), G = a2 > 0 ? gcd(f, f2) : f;
        t1 = 0.04; ymax = 1 + a2 + 0.2;
        waves.push({ c: cA, fn: function (t) { return Math.sin(2 * Math.PI * f * t) + a2 * Math.sin(2 * Math.PI * f2 * t); }, name: "x(t)" });
        waves.marks = []; for (var k = 1; k * (1 / G) < t1 + 1e-9; k++) waves.marks.push(k / G);
        reads = [["T₁ = 1/f₁", (1e3 / f).toFixed(3) + " ms", "T1"], ["T₂ = 1/f₂", a2 > 0 ? (1e3 / f2).toFixed(3) + " ms" : "—", "T2"], ["合成週期", (1e3 / G).toFixed(3) + " ms", "Tc"]];
      } else {
        var dt = val("dt", 0) / 1e3;
        t1 = Math.max(2 * T, dt + T); ymax = 1.3;
        waves.push({ c: cA, fn: function (t) { return Math.sin(2 * Math.PI * f * t); }, name: "A" });
        waves.push({ c: cB, fn: function (t) { return Math.sin(2 * Math.PI * f * (t - dt)); }, name: "B", dash: [6, 4] });
        waves.peaks = [T / 4, T / 4 + dt];
        var dphi = 360 * f * dt;
        reads = [["週期 T", (1e3 * T).toFixed(3) + " ms"], ["延遲 Δt", (dt * 1e3).toFixed(3) + " ms"]];
        if (!(cfg.hide || (inQuestion ? ["dphi"] : [])).includes("dphi")) reads.push(["相位差 360·f·Δt", dphi.toFixed(1) + "°" + (dphi >= 360 ? "（等同 " + (dphi % 360).toFixed(1) + "°）" : "")]);
      }
      // 座標
      var L = 42, R = 10, Tp = 12, B = 34, pw = W - L - R, ph2 = H - Tp - B;
      var X = function (t) { return L + t / t1 * pw; }, Y = function (y) { return Tp + ph2 / 2 - y / ymax * ph2 / 2; };
      g.font = "11px system-ui,sans-serif"; g.fillStyle = cT; g.strokeStyle = cG; g.lineWidth = 1;
      g.beginPath(); g.moveTo(L, Y(0)); g.lineTo(L + pw, Y(0)); g.moveTo(L, Tp); g.lineTo(L, Tp + ph2); g.stroke();
      var step = t1 * 1e3 > 30 ? 10 : t1 * 1e3 > 12 ? 5 : t1 * 1e3 > 6 ? 2 : t1 * 1e3 > 2.5 ? 1 : 0.5;
      g.textAlign = "center";
      for (var ms = 0; ms <= t1 * 1e3 + 1e-9; ms += step) { var xx = X(ms / 1e3); g.beginPath(); g.moveTo(xx, Y(0) - 3); g.lineTo(xx, Y(0) + 3); g.stroke(); g.fillText(String(+ms.toFixed(2)), xx, H - B + 14); }
      g.textAlign = "right"; g.fillText("t (ms)", W - R, H - 3);
      g.textAlign = "right"; g.textBaseline = "middle";
      var yt = [0.25, 0.5, 1, 1.5, 2, 2.5, 3, 4, 5].filter(function (v) { return v <= ymax * 0.92; }).pop() || ymax * 0.8;
      [yt, 0, -yt].forEach(function (yv) { g.fillText((+yv.toFixed(2)).toString(), L - 5, Y(yv)); });
      g.textBaseline = "alphabetic";
      if (waves.marks) { g.save(); g.strokeStyle = cG; g.setLineDash([3, 3]); waves.marks.forEach(function (tm) { g.beginPath(); g.moveTo(X(tm), Tp); g.lineTo(X(tm), Tp + ph2); g.stroke(); }); g.restore(); }
      (waves.lines || []).forEach(function (ln) {
        g.save(); g.strokeStyle = ln.c; g.setLineDash(ln.dash); g.beginPath(); g.moveTo(L, Y(ln.y)); g.lineTo(L + pw, Y(ln.y)); g.stroke(); g.restore();
        if (ln.label) { g.fillStyle = ln.c; g.textAlign = "right"; g.fillText(ln.label, L + pw - 4, Y(ln.y) - 4); }
      });
      waves.forEach(function (w) {
        g.save(); g.strokeStyle = w.c; g.lineWidth = 2.2; if (w.dash) g.setLineDash(w.dash);
        g.beginPath(); var n = Math.max(400, pw * 2);
        for (var j = 0; j <= n; j++) { var t = j / n * t1, px = X(t), py = Y(w.fn(t)); if (j) g.lineTo(px, py); else g.moveTo(px, py); }
        g.stroke(); g.restore();
      });
      if (waves.peaks) {
        g.save(); g.setLineDash([3, 3]);
        waves.peaks.forEach(function (tp, j) { g.strokeStyle = j ? cB : cA; g.beginPath(); g.moveTo(X(tp), Y(1)); g.lineTo(X(tp), Y(0)); g.stroke(); });
        g.restore();
        if (waves.peaks[1] - waves.peaks[0] > 0) {
          var y0 = Y(1) - 6; g.strokeStyle = cOk; g.fillStyle = cOk; g.lineWidth = 1.6;
          g.beginPath(); g.moveTo(X(waves.peaks[0]), y0); g.lineTo(X(waves.peaks[1]), y0); g.stroke();
          g.textAlign = "center"; g.fillText("Δt", (X(waves.peaks[0]) + X(waves.peaks[1])) / 2, y0 - 4);
        }
        // 圖例
        g.textAlign = "left"; g.font = "12px system-ui,sans-serif";
        g.fillStyle = cA; g.fillText("— A", L + 6, Tp + ph2 - 4); g.fillStyle = cB; g.fillText("‐‐ B（延遲 Δt）", L + 44, Tp + ph2 - 4);
      }
      if (waves.legend) { g.font = "12px system-ui,sans-serif"; g.textAlign = "left"; var lx = L + 6; waves.legend.forEach(function (lg) { g.fillStyle = lg[1]; g.fillText(lg[0], lx, Tp + ph2 - 4); lx += g.measureText(lg[0]).width + 12; }); }
      if (inQuestion && cfg.hide) reads = reads.filter(function (r) { return cfg.hide.indexOf(r[2]) < 0; });   // 題目裡藏答案讀數(各模式的鍵見 README)
      rd.innerHTML = reads.map(function (r) { return "<div>" + esc(r[0]) + "<b>" + esc(r[1]) + "</b></div>"; }).join("");
    }
    var o = { el: box, draw: draw };
    sims.push(o);
    requestAnimationFrame(draw);
    if (window.ResizeObserver) new ResizeObserver(function () { draw(); }).observe(cv);
    return box;
  }

  function simUnits() {
    var box = h("div", { class: "vl-sim" });
    box.innerHTML = '<div class="vl-conv">' +
      '<label>主軸轉速（RPM）<input data-u="rpm" inputmode="decimal" value="12000"></label>' +
      '<label>轉頻（Hz）<input data-u="hz" inputmode="decimal"></label>' +
      '<label>角速度（rad/s）<input data-u="rad" inputmode="decimal"></label>' +
      '<label>刀刃數 z<input data-u="z" inputmode="numeric" value="4"></label></div>' +
      '<canvas role="img" aria-label="轉頻倍數與刀齒通過頻率的位置" style="height:150px;margin-top:10px"></canvas><div class="vl-read" aria-live="polite"></div>' +
      '<div class="cap">改任何一格，其他格跟著換算。藍線是轉頻的整數倍（1×、2×…），紅線是刀齒通過頻率 TPF 和它的 2、3 次諧波；線的位置由公式算出，線高沒有意義。</div>';
    var inp = {}; box.querySelectorAll("input").forEach(function (e) { inp[e.dataset.u] = e; });
    var cv = box.querySelector("canvas"), rd = box.querySelector(".vl-read"), f1 = 200;
    function fromKey(k) {
      var v = parseNum(inp[k].value);
      if (!(v > 0)) return;
      f1 = k === "rpm" ? v / 60 : k === "hz" ? v : v / (2 * Math.PI);
      if (k !== "rpm") inp.rpm.value = fmt(f1 * 60);
      if (k !== "hz") inp.hz.value = fmt(f1);
      if (k !== "rad") inp.rad.value = fmt(2 * Math.PI * f1);
      draw();
    }
    function z() { var v = Math.round(parseNum(inp.z.value)); return v >= 1 && v <= 12 ? v : 4; }
    function draw() {
      var Z = z(), tpf = Z * f1, fmax = tpf * 3.4;
      rd.innerHTML = [["1× 週期", fmt(1e3 / f1) + " ms"], ["TPF = z·f₁", fmt(tpf) + " Hz"], ["2×、3× TPF", fmt(2 * tpf) + "、" + fmt(3 * tpf) + " Hz"], ["相鄰刀刃間隔", fmt(1e3 / tpf) + " ms"]]
        .map(function (r) { return "<div>" + r[0] + "<b>" + r[1] + "</b></div>"; }).join("");
      var dpr = window.devicePixelRatio || 1, W = cv.clientWidth || 600, H = cv.clientHeight || 150;
      cv.width = W * dpr; cv.height = H * dpr;
      var g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      var L = 12, R = 12, B = 24, X = function (f) { return L + f / fmax * (W - L - R); };
      g.strokeStyle = css("--line-2"); g.beginPath(); g.moveTo(L, H - B); g.lineTo(W - R, H - B); g.stroke();
      g.font = "11px system-ui,sans-serif"; g.fillStyle = css("--muted"); g.textAlign = "center";
      var nx = Math.floor(fmax / f1);
      for (var k = 1; k <= nx; k++) { g.strokeStyle = css("--accent"); g.lineWidth = 1.5; g.beginPath(); g.moveTo(X(k * f1), H - B); g.lineTo(X(k * f1), H - B - 50); g.stroke(); }
      for (k = 1; k <= 3; k++) {
        var x = X(k * tpf); g.strokeStyle = css("--bad"); g.lineWidth = 3; g.beginPath(); g.moveTo(x, H - B); g.lineTo(x, 18); g.stroke();
        g.fillStyle = css("--bad"); g.fillText((k === 1 ? "TPF " : k + "×TPF ") + fmt(k * tpf), Math.min(Math.max(x, 40), W - 50), 13);
      }
      g.fillStyle = css("--muted"); g.textAlign = "left"; g.fillText("0", L, H - 6); g.textAlign = "right"; g.fillText(fmt(fmax) + " Hz", W - R, H - 6);
    }
    Object.keys(inp).forEach(function (k) { inp[k].addEventListener("input", function () { if (k === "z") draw(); else fromKey(k); }); });
    var o = { el: box, draw: draw };
    sims.push(o);
    requestAnimationFrame(function () { fromKey("rpm"); });
    return box;
  }

  // ---------- 頁面 ----------
  function crumb(parts) { return '<p class="vl-crumb">' + parts.map(function (p) { return p[1] ? '<a href="' + p[1] + '">' + esc(p[0]) + "</a>" : esc(p[0]); }).join(" › ") + "</p>"; }
  function lessonDone(ch, n) { return !!S.lessons[ch + "-" + n]; }

  function pageHome() {
    document.title = "振動互動學習站 · stustclass";
    var ready = readyWeeks(), nl = 0, nd = 0;
    // 分母用 index.js 的課數(首頁不載章資料);完成的課直接數作答紀錄
    ready.forEach(function (w) { var n = w.lessons || 0; nl += n; for (var k = 1; k <= n; k++) if (lessonDone(w.ch, k)) nd++; });
    var answered = Object.keys(S.q).length, wrong = Object.keys(S.wrong).length;
    var html = '<section class="vl-hero"><h1>機械振動・互動學習</h1><p class="vl-sub" style="margin:0">照 16 週路線一章一章學：每課有圖、動手調的模擬和本節小題，章末有測驗。答錯的題目自動收進錯題本。</p>' +
      '<div class="vl-stats"><div class="vl-stat"><b>' + nd + " / " + nl + '</b><span>完成的課</span></div><div class="vl-stat"><b>' + answered + '</b><span>做過的題</span></div><div class="vl-stat"><b>' + wrong + '</b><span>錯題本</span></div></div>' +
      '<div class="vl-row" style="margin-top:14px">' + (S.last ? '<a class="vl-btn" href="' + esc(S.last.href) + '">接著上次：' + esc(S.last.title) + "</a>" : '<a class="vl-btn" href="#/ch/1/l/1">從第 1 週第 1 課開始</a>') +
      '<a class="vl-btn ghost" href="../#/c/VIBRATION">回課程網站（靜態閱讀）</a></div></section>' +
      '<h2 style="margin:22px 0 4px;font-size:18px">16 週路線</h2><p class="vl-muted" style="margin:0 0 6px">' + (ready.length === IDX.weeks.length ? "16 週全部開放，共 " + nl + " 課。" : "目前開放 " + ready.length + " 週；其他週會照同樣的格式陸續加上。") + '</p><ol class="vl-weeks">' +
      IDX.weeks.map(function (w) {
        // 週數已經在圓圈裡;小字改放進度
        var done = 0; for (var k = 1; k <= (w.lessons || 0); k++) if (lessonDone(w.ch, k)) done++;
        var inner = '<span class="wn">' + w.ch + '</span><span>' + esc(w.title) + "<small>" + (w.ready ? "完成 " + done + " / " + w.lessons + " 課" : "準備中") + "</small></span>";
        // 這一週對應課程網站第幾章(index.js 的 course,lab_build 從 chNN.json 的課程連結算):連結放在週卡底部(lab.css .has-c),點擊區只有文字寬
        // 連結文字寫章名(lab_build 從課程網站 data/index.js 帶進 courseTitle),沒有章名才寫「第 N 章」;箭頭用 Lucide arrow-right,和頂列「← 課程」同一套
        var cw = typeof w.course === "number" ? '<a class="vl-wcourse" href="../#/c/VIBRATION/steps/ch' + w.course + '" title="課程網站第 ' + w.course + ' 章"><span class="vl-wct">' +
          (w.courseTitle ? '對應課程：<span class="vl-wcn">' + esc(w.courseTitle) : '<span class="vl-wcn">對應課程第 ' + w.course + " 章") +
          '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></span></span></a>' : "";
        return (cw ? '<li class="has-c">' : "<li>") + (w.ready ? '<a class="vl-week" href="#/ch/' + w.ch + '">' + inner + "</a>" : '<div class="vl-week off" aria-disabled="true">' + inner + "</div>") + cw + "</li>";
      }).join("") + "</ol>" +
      '<div class="vl-card vl-muted"><b style="color:var(--text)">作答紀錄存在哪裡？</b><br>只存在這台裝置的瀏覽器（localStorage），不會上傳，也沒有帳號。換手機或清除瀏覽資料後會重新開始。' +
      '<div style="margin-top:8px"><button type="button" class="vl-btn ghost" id="vl-reset">清除我的作答紀錄</button></div></div>';
    main.innerHTML = html;
    // 清除時間:時鐘往回調也比上次大,清掉的不會因合併跑回來
    document.getElementById("vl-reset").onclick = function () { if (confirm("確定清除這台裝置上的所有作答紀錄？")) { update(function (s) { var b = blank(); b.clr = Math.max(Date.now(), (s.clr || 0) + 1); return b; }); examClearAll(); pageHome(); } };
  }

  function pageChapter(c) {
    document.title = "第 " + c.ch + " 週 " + c.title + " · 振動互動學習站";
    var done = c.lessons.filter(function (l) { return lessonDone(c.ch, l.n); }).length;
    var lastExam = S.exams.filter(function (e) { return e.ch === c.ch; }).slice(-1)[0], draft = examPeek(c);
    main.innerHTML = crumb([["首頁", "#/"], [c.week]]) + '<h1 class="vl-h1">' + esc(c.week + "：" + c.title) + "</h1>" +
      '<div class="vl-sub vl-md">' + md(c.goal, true) + "</div>" +
      '<div class="vl-muted">完成 ' + done + " / " + c.lessons.length + ' 課</div><div class="vl-bar-prog"><i style="width:' + Math.round(done / c.lessons.length * 100) + '%"></i></div>' +
      '<div class="vl-card" style="padding:4px 0"><ol class="vl-lessons">' + c.lessons.map(function (l) {
        var nq = c.questions.filter(function (q) { return q.lesson === l.n; }).length;
        return '<li class="' + (lessonDone(c.ch, l.n) ? "done" : "") + '"><a href="#/ch/' + c.ch + "/l/" + l.n + '"><span class="ln">' + l.n + '</span><span class="lt">' + esc(l.title) +
          "<small>" + (lessonDone(c.ch, l.n) ? "已完成・" : "") + "現象 → 看圖 → 動手調 → 白話 → 公式 → 常見錯誤" + (nq ? "・本節 " + nq + " 題" : "") + "</small></span></a></li>";
      }).join("") + "</ol></div>" +
      '<div class="vl-modes"><a class="vl-mode" href="#/ch/' + c.ch + '/quiz"><b>小測驗（' + c.questions.length + ' 題）</b><span>一題一題做，答完立刻看解析；錯的進錯題本。</span></a>' +
      '<a class="vl-mode" href="#/ch/' + c.ch + '/exam"><b>章末測驗</b><span>全部做完再交卷，交卷後才看分數和解析。' + (lastExam ? "上次 " + lastExam.score + " / " + lastExam.total + " 分。" : "") + "</span>" +
        (draft ? '<span class="vl-draft">還有沒交卷的作答 ' + draft.n + "/" + c.questions.length + "，" + examDay(draft.at + EXAM_TTL) + " 前有效</span>" : "") + "</a></div>" +
      (c.static ? '<p class="vl-muted" style="margin-top:14px">課程網站對照：<a href="' + esc(c.static) + '">' + esc(c.staticTitle || "振動課") + "</a>（講義、例題與完整筆記）</p>" : "");
    typeset(main);
  }

  var SECS = [["s1", "現象", "1"], ["s2", "看圖", "2"], ["sim", "動手調"], ["s3", "白話", "3"], ["s4", "公式", "4"], ["s11", "常見錯誤", "11"], ["qs", "本節小題"]];
  function pageLesson(c, n) {
    var l = c.lessons.filter(function (x) { return x.n === n; })[0];
    if (!l) return pageChapter(c);
    document.title = l.title + " · 第 " + c.ch + " 週 · 振動互動學習站";
    update(function (s) { s.last = { href: "#/ch/" + c.ch + "/l/" + n, title: "第 " + c.ch + " 週第 " + n + " 課 " + l.title }; });
    var qs = c.questions.filter(function (q) { return q.lesson === n; });
    var more = function (k, title) { return l.sec[k] ? '<details class="vl-more"><summary>' + title + '</summary><div class="vl-md">' + md(l.sec[k]) + "</div></details>" : ""; };
    var d1 = isD1(), z2 = function (x) { return (x < 10 ? "0" : "") + x; };
    var html = crumb([["首頁", "#/"], [c.week, "#/ch/" + c.ch], ["第 " + n + " 課"]]) +
      // D1 章首:大章號(週)+圖號;對應課程章節連回課程網站
      (d1 ? '<div class="vl-open"><span class="vl-chno" aria-hidden="true">' + z2(c.ch) + '</span><p class="d1-lbl">W' + z2(c.ch) + " · " + c.ch + "-" + n + (c.static ? ' — 對應課程：<a href="' + esc(c.static) + '">' + esc(c.staticTitle || "振動課") + "</a>" : "") + "</p></div>" : "") +
      '<h1 class="vl-h1">' + n + ". " + esc(l.title) + "</h1>" +
      (l.goal ? '<div class="vl-card vl-md"><b>學完這課你會</b>' + md(l.goal) + "</div>" : "") +
      (d1 ? '<div class="vl-op"><p class="vl-op-h d1-lbl"><span>工序卡</span><span>' + c.week + " · 第 " + n + " / " + c.lessons.length + " 課</span></p>" : "") +
      '<nav class="vl-steps" aria-label="本課段落">' + SECS.filter(function (s) { return s[0] !== "qs" || qs.length; }).map(function (s, j) { return '<a href="#' + s[0] + '" data-jump="' + s[0] + '">' + (d1 ? '<span class="opn">OP' + (j + 1) + "0</span> " : (j + 1) + " ") + s[1] + "</a>"; }).join("") + "</nav>" +
      (d1 && qs.length ? '<div class="vl-opq" id="vl-opq"></div></div>' : d1 ? "</div>" : "");
    var j = 0;
    SECS.forEach(function (s) {
      if (s[0] === "qs" && !qs.length) return;
      j++;
      var inner = s[2] ? md(l.sec[s[2]]) : "";
      if (s[0] === "s4") inner += more("5", "符號與單位") + more("6", "逐步推導") + more("8", "計算範例");
      if (s[0] === "s11") inner += more("7", "成立條件與限制");
      html += '<section class="vl-card vl-sec" id="' + s[0] + '"><h2><span class="sn">' + (d1 ? "OP" + j + "0" : j) + "</span>" + s[1] + '</h2><div class="vl-md">' + inner + "</div></section>";
    });
    html += more("14", "參考資料（知識庫筆記「" + esc(l.noteName) + "」第 14 節）");
    var next = c.lessons.filter(function (x) { return x.n === n + 1; })[0];
    html += '<div class="vl-done"><button type="button" class="vl-btn" id="vl-finish">' + (lessonDone(c.ch, n) ? "已完成，下一步" : "完成這一課") + "</button>" +
      '<p class="vl-muted">' + (next ? "下一課：" + esc(next.title) : "這是本週最後一課，接著做小測驗。") + "</p></div>";
    main.innerHTML = html;
    main.querySelector("#sim .vl-md").appendChild(simFor(l.sim || { kind: "sine", mode: "basic" }));
    var qbox = main.querySelector("#qs .vl-md");
    // D1 工序卡底下:本節小題每題的紀錄(OK / NG / 還沒做,讀作答紀錄 S.q)和進度條;答完一題就更新
    function opq() {
      var el = document.getElementById("vl-opq"); if (!el) return;
      var did = qs.filter(function (q) { return S.q[q.id]; }), ok = did.filter(function (q) { return S.q[q.id].ok; }).length;
      el.innerHTML = '<p class="vl-opq-t"><span>本節小題（照最後一次作答）</span><b class="mono">' + did.length + " / " + qs.length + " 題　答對 " + ok + "</b></p>" +
        '<div class="vl-opbar" role="progressbar" aria-label="本節小題做過的題數" aria-valuemin="0" aria-valuemax="' + qs.length + '" aria-valuenow="' + did.length + '"><i style="width:' + Math.round(did.length / qs.length * 100) + '%"></i></div>' +
        '<ol class="vl-opql">' + qs.map(function (q, k) { var r = S.q[q.id]; return '<li><a href="#q-' + esc(q.id) + '" class="' + (r ? (r.ok ? "ok" : "ng") : "") + '"><span class="mono">' + (k + 1) + "</span>" + (r ? (r.ok ? "OK" : "NG") : "—") + "</a></li>"; }).join("") + "</ol>";
    }
    if (qbox) qs.forEach(function (q, k) { qbox.appendChild(qCard(q, k, { mode: "practice", onDone: opq })); });
    opq();
    var oq = document.getElementById("vl-opq");
    if (oq) oq.addEventListener("click", function (e) { var a = e.target.closest("a[href^='#q-']"); if (!a) return; e.preventDefault(); var t = document.getElementById(a.getAttribute("href").slice(1)); if (t) { t.scrollIntoView({ behavior: "smooth", block: "start" }); if (!t.hasAttribute("tabindex")) t.setAttribute("tabindex", "-1"); t.focus({ preventScroll: true }); /* 焦點放題卡本身,不放輸入框:手機才不會彈鍵盤 */ } });
    main.querySelectorAll("[data-jump]").forEach(function (a) { a.onclick = function (e) { e.preventDefault(); var t = document.getElementById(a.dataset.jump); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" }); }; });
    document.getElementById("vl-finish").onclick = function () { update(function (s) { s.lessons[c.ch + "-" + n] = 1; }); location.hash = next ? "#/ch/" + c.ch + "/l/" + (n + 1) : "#/ch/" + c.ch + "/quiz"; };
    typeset(main);
  }

  function pageQuiz(c) {
    document.title = "小測驗 · 第 " + c.ch + " 週 · 振動互動學習站";
    main.innerHTML = crumb([["首頁", "#/"], [c.week, "#/ch/" + c.ch], ["小測驗"]]) + '<h1 class="vl-h1">小測驗：' + esc(c.title) + "</h1>" +
      '<p class="vl-sub">共 ' + c.questions.length + ' 題。每題答完立刻看對錯和解析；答錯的題會進錯題本，之後答對就移出。</p><div id="vl-qs"></div>' +
      '<div class="vl-done"><a class="vl-btn" href="#/ch/' + c.ch + '/exam">做章末測驗</a></div>';
    var box = document.getElementById("vl-qs");
    c.questions.forEach(function (q, i) { box.appendChild(qCard(q, i, { mode: "practice" })); });
    typeset(main);
  }

  // 章末測驗的題序和答案暫存在 localStorage(關掉分頁、從 LINE 重開也還在),存 7 天;交卷或「重新開始」清掉。
  // 存的內容:{ids 題序, fp 題庫指紋, sheet 作答, at 存檔時間, tab 哪個分頁存的, n 已作答題數}
  var EXAM_TAB = Math.random().toString(36).slice(2) + Date.now().toString(36), EXAM_TTL = 7 * 864e5, EX = null;
  function examKey(c) { return "stust_lab_exam_ch" + c.ch; }
  // 題目內容指紋:題庫改版(題號不變、選項順序或正解改了)時暫存的答案不能沿用
  function examFp(c) {
    var s = JSON.stringify(c.questions.map(function (q) { return [q.id, q.type, q.q, q.options || null, q.a === undefined ? null : q.a, q.answer === undefined ? null : q.answer, q.unit || ""]; })), h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
    return h.toString(36) + "." + s.length;
  }
  function examRaw(c) { try { return JSON.parse(localStorage.getItem(examKey(c)) || "null"); } catch (e) { return null; } }
  // 檢查一份暫存能不能用在現在的題庫:回傳 {order, sheet, at, n} 或 {expired} / {changed}(不動存檔)
  function examCheck(c, o) {
    if (!o) return null;
    if (!(o.at > 0) || Date.now() - o.at > EXAM_TTL) return { expired: true };
    var byId = {}, order;
    c.questions.forEach(function (q) { byId[q.id] = q; });
    if (!o.ids || o.ids.length !== c.questions.length || o.fp !== examFp(c)) return { changed: true };
    order = o.ids.map(function (id) { return byId[id]; });
    if (order.some(function (q) { return !q; })) return { changed: true };
    var sheet = o.sheet || {};
    return { order: order, sheet: sheet, at: o.at, n: order.filter(function (q) { return answered(sheet[q.id]); }).length };
  }
  // 週頁用:只看、不刪
  function examPeek(c) { var k = examCheck(c, examRaw(c)); return k && k.order && k.n ? k : null; }
  function examLoad(c) {
    try {
      var o = examRaw(c);
      if (!o) { o = JSON.parse(sessionStorage.getItem(examKey(c)) || "null"); if (o) o.at = Date.now(); }   // 改版前存在 sessionStorage 的草稿
      var k = examCheck(c, o);
      if (k && (k.expired || k.changed)) { try { localStorage.removeItem(examKey(c)); sessionStorage.removeItem(examKey(c)); } catch (e) { /* 不能存 */ } }   // 過期、題目改過:用不到了,清掉
      return k;
    } catch (e) { return null; }
  }
  // 這份暫存是不是這個分頁的:自己存的,或自己恢復過、之後沒被別的分頁換掉的
  function examMine(o, st) { return !!o && (o.tab === EXAM_TAB || (st.seen > 0 && o.at === st.seen)); }
  function examRec(c, order, sheet, n, at) { return JSON.stringify({ ids: order.map(function (q) { return q.id; }), fp: examFp(c), sheet: sheet, at: at, tab: EXAM_TAB, n: n }); }
  // 回傳 "ok" | "ask"(暫存是別的分頁有作答的那份:先不蓋,讓同學選)| "fail"(不能存:無痕模式、空間滿了)
  function examSave(c, order, sheet, n, st) {
    try {
      var cur = examRaw(c), at = Date.now();
      if (cur && !examMine(cur, st) && cur.n > 0) {   // 別人的作答還在:這邊的先只存在本分頁,兩份都留著
        if (n) sessionStorage.setItem(examKey(c) + "_mine", examRec(c, order, sheet, n, at));
        return "ask";
      }
      if (!n) { if (cur) localStorage.removeItem(examKey(c)); return "ok"; }   // 答了又全清掉:刪自己的(別人有作答的上面已經擋掉)
      localStorage.setItem(examKey(c), examRec(c, order, sheet, n, at));
      st.seen = at;
      return "ok";
    } catch (e) { return "fail"; }
  }
  // 交卷、再考一次、重新開始:只刪自己的那份,別的分頁存的留著
  function examDrop(c, st) {
    try { if (examMine(examRaw(c), st)) localStorage.removeItem(examKey(c)); } catch (e) { /* 不能存:本來就沒暫存 */ }
    try { sessionStorage.removeItem(examKey(c)); sessionStorage.removeItem(examKey(c) + "_mine"); } catch (e) { /* 同上 */ }
  }
  // 「清除我的作答紀錄」:各週的草稿都刪(共用電腦時下一個人看不到)
  function examClearAll() {
    [function () { return localStorage; }, function () { return sessionStorage; }].forEach(function (get) {
      try { var st = get(); Object.keys(st).forEach(function (k) { if (k.indexOf("stust_lab_exam_") === 0) st.removeItem(k); }); } catch (e) { /* 不能存 */ }
    });
  }
  function canStore() { try { localStorage.setItem("stust_lab_probe", "1"); localStorage.removeItem("stust_lab_probe"); return true; } catch (e) { return false; } }
  function examWhen(t) { var d = new Date(t); return (d.getMonth() + 1) + "/" + d.getDate() + " " + d.getHours() + ":" + ("0" + d.getMinutes()).slice(-2); }
  function examDay(t) { var d = new Date(t); return (d.getMonth() + 1) + "/" + d.getDate(); }
  var EXAM_FAIL = "存不進去：這個瀏覽器現在不能存檔（無痕模式或空間已滿），這次的作答不會暫存，關掉分頁就會不見。";
  // 提示放在固定在上面的「已作答」列裡,捲到哪都看得到
  function examNote(txt) { var el = document.getElementById("vl-exnote"); if (!el) return; if (el.textContent !== txt) el.textContent = txt; el.hidden = !txt; }
  // 別的分頁存了同一週有作答的草稿、這邊也有作答:不直接蓋,讓同學選接續哪一份
  function examAsk(st) {
    var el = document.getElementById("vl-exask"), cur = examRaw(st.c);
    if (!el) return;
    if (!cur || examMine(cur, st) || !(cur.n > 0)) { st.ask = false; el.hidden = true; return; }
    st.ask = true;
    var t = el.querySelector("p"), txt = "另一個分頁（或之前）存了 " + cur.n + " 題還沒交卷的作答（" + examWhen(cur.at) + "），這個分頁有 " + st.n() + " 題。要接續哪一份？選之前兩份都留著。";
    if (t.textContent !== txt) t.textContent = txt;
    el.querySelector("[data-a=theirs]").textContent = "接續那 " + cur.n + " 題";
    el.hidden = false;
  }
  window.addEventListener("storage", function (e) {
    if (!EX || !e.key || e.key !== examKey(EX.c) || !document.getElementById("vl-exask")) return;
    var o; try { o = JSON.parse(e.newValue || "null"); } catch (x) { o = null; }
    if (!EX.n()) { if (EX.ask) examAsk(EX); return; }
    if (!o) { EX.save(); return; }   // 別的分頁交卷刪掉了:這邊的作答存回去
    if (!examMine(o, EX) && o.n > 0) examAsk(EX);
  });

  function pageExam(c) {
    document.title = "章末測驗 · 第 " + c.ch + " 週 · 振動互動學習站";
    var kept = examLoad(c), expired = !!(kept && kept.expired), changed = !!(kept && kept.changed), store = canStore(), mine = null;
    if (kept && !kept.order) kept = null;
    // 這個分頁上次還沒選「接續哪一份」就重新整理:先拿回這邊的作答,下面會再問一次
    try { mine = examCheck(c, JSON.parse(sessionStorage.getItem(examKey(c) + "_mine") || "null")); } catch (e) { mine = null; }
    if (mine && mine.order && mine.n) { kept = mine; kept.own = true; }
    if (kept && !kept.n) kept = null;   // 一題都沒答:當成新的一次(不說「已恢復」)
    var resumed = !!kept, order = kept ? kept.order : shuffle(c.questions), sheet = kept ? kept.sheet : {};
    var saveTxt = !store ? "這次的作答不會暫存（這個瀏覽器現在不能存檔），關掉分頁就會不見，請一次做完再交卷。" : "作答會暫存在這台裝置，關掉分頁再打開還在（保留 7 天）。";
    main.innerHTML = crumb([["首頁", "#/"], [c.week, "#/ch/" + c.ch], ["章末測驗"]]) + '<h1 class="vl-h1">章末測驗：' + esc(c.title) + "</h1>" +
      (resumed ? '<div class="vl-resumed" style="margin:0 0 14px"><p class="vl-sub" role="status" style="margin:0 0 8px">已恢復 ' + examWhen(kept.at) + ' 存的、還沒交卷的作答（題目順序和答案都照上次；沒交卷的作答保留 7 天）。</p>' +
        '<button type="button" class="vl-btn ghost" id="vl-restart">重新開始</button></div>'
        : '<p class="vl-sub">題目順序每次重排。全部做完按「交卷」才會看到分數和解析，中途不提示對錯。' + (expired ? "上次沒交卷的作答已超過 7 天，已清掉。" : changed ? "題目改過，上次的作答不能沿用，已清掉。" : "") + '<span id="vl-exsave">' + saveTxt + "</span></p>") +
      '<div class="vl-examhead"><span id="vl-prog" aria-live="polite"></span><button type="button" class="vl-btn" id="vl-submit">交卷</button>' +
      '<p class="vl-exnote" id="vl-exnote" role="status" hidden></p>' +
      '<div class="vl-exask" id="vl-exask" role="group" aria-label="選擇要接續的作答" hidden><p role="status"></p><div class="vl-row"><button type="button" class="vl-btn" data-a="theirs"></button><button type="button" class="vl-btn ghost" data-a="mine">用這邊的作答</button></div></div>' +
      '</div><div id="vl-qs"></div>';
    var box = document.getElementById("vl-qs"), prog = document.getElementById("vl-prog"), rs = document.getElementById("vl-restart");
    function nDone() { return order.filter(function (q) { return answered(sheet[q.id]); }).length; }
    var st = EX = { c: c, n: nDone, seen: kept && !kept.own ? kept.at : 0, ask: false, save: function () { upd(); } };
    if (rs) rs.onclick = function () { if (confirm("清掉這次還沒交卷的作答，重新開始？")) { examDrop(c, st); pageExam(c); window.scrollTo(0, 0); main.focus({ preventScroll: true }); } };   // 原來的按鈕已經不在,焦點別掉到 body
    function failed() { examNote(EXAM_FAIL); var sv = document.getElementById("vl-exsave"); if (sv) sv.textContent = "這次的作答不會暫存（這個瀏覽器現在不能存檔），關掉分頁就會不見，請一次做完再交卷。"; }
    function upd(first) {
      var n = nDone(); prog.textContent = "已作答 " + n + " / " + order.length;
      if (first) return;   // 剛打開:還沒改任何答案,不寫暫存(不蓋掉別的分頁)
      var r = examSave(c, order, sheet, n, st);
      if (r === "fail") failed(); else if (r === "ask" || st.ask) examAsk(st);   // ok 時 examAsk 會把選擇框收起來
    }
    document.getElementById("vl-exask").onclick = function (e) {
      var b = e.target.closest("button[data-a]"); if (!b) return;
      if (b.dataset.a === "theirs") {   // 接續那一份:這邊的作答丟掉,重畫成那份
        try { sessionStorage.removeItem(examKey(c) + "_mine"); } catch (x) { /* 不能存 */ }
        EX = null; pageExam(c); window.scrollTo(0, 0); main.focus({ preventScroll: true });
        return;
      }
      st.ask = false; document.getElementById("vl-exask").hidden = true;   // 用這邊的:寫進暫存,別的分頁會收到提醒
      try { localStorage.setItem(examKey(c), examRec(c, order, sheet, nDone(), st.seen = Date.now())); sessionStorage.removeItem(examKey(c) + "_mine"); } catch (x) { failed(); }
      document.getElementById("vl-submit").focus();   // 按的鈕收起來了,焦點放交卷鈕
    };
    if (!store) failed();
    if (kept && kept.own) setTimeout(function () { examAsk(st); if (!st.ask) upd(); }, 0);
    order.forEach(function (q, i) { box.appendChild(qCard(q, i, { mode: "exam", sheet: sheet, onChange: function () { upd(); } })); });
    upd(true);
    document.getElementById("vl-submit").onclick = function () {
      var left = order.filter(function (q) { return !answered(sheet[q.id]); }).length, fmtBad = [];
      // 寫法有問題的(單位、逗號、不是數字)交卷前再提醒一次:直接按交卷時,離開輸入框的提醒來不及看
      order.forEach(function (q, i) { var v = sheet[q.id]; if ((q.type === "num" || q.type === "sim") && v && inputMsg(v, q)) fmtBad.push(i + 1); });
      var msg = (fmtBad.length ? "第 " + fmtBad.join("、") + " 題的寫法看不懂（單位、逗號或不是數字），照這樣交卷會算錯。" : "") + (left ? "還有 " + left + " 題沒作答。" : "");
      if (msg) {
        box.querySelectorAll(".vl-num input").forEach(function (x) { x.dispatchEvent(new Event("change")); });   // 卡片上也看得到是哪裡
        if (!confirm(msg + "確定交卷？")) return;
      }
      var res = order.map(function (q) {
        var g = answered(sheet[q.id]) ? sheet[q.id] : undefined, ok = g !== undefined && (q.type === "num" || q.type === "sim" ? ansOk(g, q) : g === q.a);
        record(q, ok);
        return { q: q, g: g, ok: ok };
      });
      var score = res.filter(function (r) { return r.ok; }).length;
      examDrop(c, st); EX = null;
      update(function (s) { s.exams.push({ ch: c.ch, score: score, total: order.length, at: Date.now() }); });
      main.innerHTML = crumb([["首頁", "#/"], [c.week, "#/ch/" + c.ch], ["章末測驗結果"]]) + '<h1 class="vl-h1">章末測驗結果</h1>' +
        '<div class="vl-card"><div class="vl-score">' + score + " / " + order.length + "</div>" +
        '<p class="vl-sub" style="margin:6px 0 0">' + (score === order.length ? "全對。" : "答錯的 " + (order.length - score) + " 題已放進錯題本。") + "點題號跳到該題的解析。</p>" +
        '<nav class="vl-qnav" aria-label="題號">' + res.map(function (r, i) { return '<a href="#q-' + r.q.id + '" data-jump="q-' + r.q.id + '" class="' + (r.ok ? "ok" : "bad") + '" aria-label="第 ' + (i + 1) + " 題" + (r.ok ? "對" : "錯") + '">' + (i + 1) + "</a>"; }).join("") + "</nav>" +
        '<div class="vl-row" style="margin-top:12px"><a class="vl-btn" href="#/wrong">看錯題本</a><button type="button" class="vl-btn ghost" id="vl-again">再考一次</button></div></div><div id="vl-qs"></div>';
      var b2 = document.getElementById("vl-qs");
      res.forEach(function (r, i) { b2.appendChild(qCard(r.q, i, { mode: "review", given: r.g === "" ? undefined : r.g })); });
      main.querySelectorAll("[data-jump]").forEach(function (a) { a.onclick = function (e) { e.preventDefault(); document.getElementById(a.dataset.jump).scrollIntoView({ behavior: "smooth", block: "start" }); }; });
      document.getElementById("vl-again").onclick = function () { examDrop(c, st); pageExam(c); window.scrollTo(0, 0); main.focus({ preventScroll: true }); };
      window.scrollTo(0, 0);
      typeset(main);
    };
    typeset(main);
  }

  // 錯題本開著時別的分頁改了紀錄(清除、答對移出):沒有作答到一半就重畫;有(輸入框打了字還沒檢查、剛答完正在看解析)就只提示
  var wrongMissing = [];
  function wrongChanged() {
    var qs = document.getElementById("vl-qs");
    if (!qs) return;
    var busy = [].some.call(qs.querySelectorAll("input"), function (i) { return !i.readOnly && i.value.trim(); }) || !!qs.querySelector(".vl-fb.ok, .vl-fb.bad");
    if (!busy) {                               // 重畫:焦點放回同一題(還在的話),不然放 main,不掉到 body
      var a = document.activeElement, card = a && a.closest ? a.closest(".vl-q") : null, qid = card && card.dataset.qid;
      var had = main.contains(a);
      pageWrong(wrongMissing);
      var again = qid && document.querySelector('#vl-qs .vl-q[data-qid="' + qid + '"]');
      var tgt = again && again.querySelector("input, button");
      if (tgt) tgt.focus({ preventScroll: true }); else if (had || a === document.body) main.focus({ preventScroll: true });
      return;
    }
    if (main.querySelector(".vl-changed")) return;
    var n = h("div", { class: "vl-changed", role: "status", style: "margin:0 0 14px" },
      '<p class="vl-sub" style="margin:0 0 8px">紀錄已更新（另一個分頁改了作答紀錄），這一頁的題目可能不是最新的。</p><button type="button" class="vl-btn ghost">重新整理錯題本</button>');
    n.querySelector("button").onclick = function () { pageWrong(wrongMissing); main.focus({ preventScroll: true }); };
    qs.parentNode.insertBefore(n, qs.previousSibling);
  }
  function pageWrong(missing) {
    document.title = "錯題本 · 振動互動學習站";
    missing = wrongMissing = missing || [];
    var list = allQuestions().filter(function (x) { return S.wrong[x.q.id]; }), hidden = Object.keys(S.wrong).length - list.length;
    main.innerHTML = crumb([["首頁", "#/"], ["錯題本"]]) + '<h1 class="vl-h1">錯題本</h1>' +
      (missing.length ? '<div class="vl-fb err vl-loadfail" role="alert">第 ' + missing.join("、") + " 週的題目沒有載到（可能是網路不穩）" +
        (hidden > 0 ? "，這幾週的 " + hidden + " 題錯題沒有列出來" : "") + '。<button type="button" class="vl-btn ghost vl-retry-load">重試</button></div>' : "") +
      '<p class="vl-sub">' + (list.length ? "共 " + list.length + " 題。再做一次，答對就移出錯題本。" : hidden > 0 ? "已載到的週裡沒有錯題。" : "目前沒有錯題。小測驗或章末測驗答錯的題會出現在這裡。") + '</p><div id="vl-qs"></div>';
    var rb = main.querySelector(".vl-retry-load"); if (rb) rb.onclick = route;
    var box = document.getElementById("vl-qs");
    list.forEach(function (x, i) { box.appendChild(qCard(x.q, i, { mode: "practice", chTitle: x.ch.week + " " + x.ch.title })); });
    typeset(main);
  }

  // ---------- 路由 ----------
  // 載章檔期間使用者可能已經換頁:每次 route 編號,載完時編號不同就不畫(不然網址是第 1 週、畫面卻變第 3 週)
  var routeSeq = 0;
  function showLoading(what) {
    main.innerHTML = '<p class="vl-sub vl-loading" role="status" aria-live="polite">' + esc(what) + "載入中…</p>";
  }
  function pageLoadFail(n) {
    document.title = "載入失敗 · 振動互動學習站";
    main.innerHTML = crumb([["首頁", "#/"], ["第 " + n + " 週"]]) + '<h1 class="vl-h1">第 ' + n + " 週的資料沒有載到</h1>" +
      '<div class="vl-fb err vl-loadfail" role="alert">可能是網路不穩或暫時連不上。請按「重試」；還是不行就回首頁，稍後再來。</div>' +
      '<div class="vl-row" style="margin-top:12px"><button type="button" class="vl-btn vl-retry-load">重試</button><a class="vl-btn ghost" href="#/">回首頁</a></div>';
    main.querySelector(".vl-retry-load").onclick = route;
  }
  function route() {
    var hs = location.hash;
    if (hs && hs.indexOf("#/") !== 0) {               // 頁內錨點(#q-…、#s1)不換頁
      if (main.children.length) return;
      hs = "";                                         // 但畫面還是空的(例:帶著 #vl-main 重新整理)→ 照樣畫首頁
    }
    var seq = ++routeSeq, cur = function () { return seq === routeSeq; };
    document.documentElement.classList.toggle("d1", hs === "#/ch/5/l/1");   // D1 工程製圖第一步只套這一課(其他頁不變)
    var p = hs.slice(2).split("/").filter(Boolean);
    window.scrollTo(0, 0);
    if (!p.length) { pageHome(); return done(); }
    if (p[0] === "wrong") {
      var ws = readyWeeks(), missing = [];
      if (ws.some(function (w) { return !window.LAB_CH[w.ch]; })) showLoading("錯題本");
      Promise.all(ws.map(function (w) { return ensureCh(w.ch).catch(function () { missing.push(w.ch); }); })).then(function () {
        if (!cur()) return;
        pageWrong(missing.sort(function (a, b) { return a - b; })); done();
      });
      return;
    }
    if (p[0] === "ch" && p[1]) {
      var n = +p[1];
      // #/ch/99、#/ch/abc:沒有這週,重試也沒用 → 回首頁。用 replace 換掉這筆紀錄,不然按返回會一直被彈回首頁(LINE 裡退不出去)
      if (!readyWeeks().some(function (w) { return w.ch === n; })) { location.replace("#/"); return; }
      if (!window.LAB_CH[n]) showLoading("第 " + n + " 週");
      ensureCh(n).then(function (c) {
        if (!cur()) return;
        if (p[2] === "l") pageLesson(c, +p[3]);
        else if (p[2] === "quiz") pageQuiz(c);
        else if (p[2] === "exam") pageExam(c);
        else pageChapter(c);
        done();
      }, function () { if (cur()) { pageLoadFail(n); done(); } });
      return;
    }
    location.replace("#/");                            // 不認得的網址:同上,不留在上一頁紀錄裡
  }
  function done() { main.focus({ preventScroll: true }); wrongBadge(); }

  // ---------- 深淺色(和課程網站共用 stust_theme) ----------
  var TH = { auto: "自動", light: "淺色", dark: "深色" }, tb = document.getElementById("vl-theme");
  function curTheme() { try { return localStorage.getItem(TKEY) || "auto"; } catch (e) { return "auto"; } }
  // Lucide 線條圖示(sun / moon / sun-moon),顏色跟字
  var THI = {
    light: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    dark: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    auto: '<path d="M12 8a2.83 2.83 0 0 0 4 4 4 4 0 1 1-4-4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.9 4.9 1.4 1.4"/><path d="m17.7 17.7 1.4 1.4"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.3 17.7-1.4 1.4"/><path d="m19.1 4.9-1.4 1.4"/>'
  };
  function paintTheme() {
    var t = TH[curTheme()] ? curTheme() : "auto";
    tb.innerHTML = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px;margin-right:4px">' + THI[t] + "</svg>" + '<span class="vl-th-t">' + TH[t] + "</span>";
    tb.setAttribute("aria-label", "深淺色：" + TH[t] + "（按一下切換）");
  }
  tb.onclick = function () {
    var order = ["auto", "light", "dark"], t = order[(order.indexOf(curTheme()) + 1) % 3];
    try { if (t === "auto") localStorage.removeItem(TKEY); else localStorage.setItem(TKEY, t); } catch (e) { /* 只是不保存 */ }
    if (t === "auto") delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t;
    paintTheme(); redrawSims();
  };
  if (window.matchMedia) matchMedia("(prefers-color-scheme: dark)").addEventListener("change", redrawSims);
  paintTheme();

  // 「跳到主要內容」只移焦點、不改網址(改成 #vl-main 後重新整理會整頁空白;巡檢 12-27 14:47)
  var skip = document.querySelector(".vl-skip");
  if (skip) skip.addEventListener("click", function (e) { e.preventDefault(); main.focus(); });
  window.addEventListener("hashchange", route);
  route();
  window.__lab = { parseNum: parseNum, parseAns: parseAns, ansOk: ansOk, unitKey: unitKey, inputMsg: inputMsg, whyMsg: whyMsg, within: within, md: md, answered: answered };   // 給測試用
})();
