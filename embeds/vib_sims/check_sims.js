#!/usr/bin/env node
// 驗證 index.html 裡 <script id="model"> 的純數學函式。用法：node check_sims.js（全部通過 exit 0）
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
const m = html.match(/<script id="model">([\s\S]*?)<\/script>/);
if (!m) { console.error("找不到 <script id=\"model\">"); process.exit(1); }
const ctx = { Math, Float64Array };
vm.createContext(ctx);
vm.runInContext(m[1], ctx);
const V = ctx.VIB;

let fail = 0, pass = 0;
function near(name, got, want, tol) {
  tol = tol === undefined ? 1e-9 * Math.max(1, Math.abs(want)) : tol;
  if (Math.abs(got - want) <= tol) { pass++; console.log("ok   " + name + " = " + got); }
  else { fail++; console.log("FAIL " + name + ": got " + got + ", want " + want + " (tol " + tol + ")"); }
}
const TAU = 2 * Math.PI;

// SDOF
const nf = V.naturalFreq(1, Math.pow(TAU * 10, 2));
near("f_n (m=1, k=(2π·10)²) [Hz]", nf.fn, 10);
near("ω_n [rad/s]", nf.wn, TAU * 10);
near("rpm", nf.rpm, 600);
near("|X/X_st| r=1 ζ=0.05", V.magRatio(1, 0.05), 10);
near("|X/X_st| r=0", V.magRatio(0, 0.3), 1);
near("phase r=1 [deg]", V.phaseDeg(1, 0.05), 90);
near("phase r=1 ζ=0.5 [deg]", V.phaseDeg(1, 0.5), 90);
near("phase r→0 [deg]", V.phaseDeg(1e-6, 0.1), 0, 1e-4);
near("phase r=10 ζ=0.01 (near 180)", V.phaseDeg(10, 0.01), 180 - Math.atan2(0.2, 99) * 180 / Math.PI);
const pk = V.peak(0.1);
near("peak r ζ=0.1", pk.r, Math.sqrt(1 - 0.02));
near("peak value equals magRatio at peak r", pk.mag, V.magRatio(pk.r, 0.1));

// sampling
near("alias 900 Hz @ fs=1000", V.aliasFreq(900, 1000), 100);
near("alias 1100 Hz @ fs=1000", V.aliasFreq(1100, 1000), 100);
near("alias 300 Hz @ fs=1000 (no alias)", V.aliasFreq(300, 1000), 300);
near("alias 2600 Hz @ fs=1000", V.aliasFreq(2600, 1000), 400);
const r = V.freqRes(1024, 2048);
near("Δf fs=1024 N=2048", r.df, 0.5);
near("T fs=1024 N=2048", r.T, 2);
near("Nyquist fs=1024", r.nyq, 512);

const N = 1000, x = new Float64Array(N);
for (let n = 0; n < N; n++) x[n] = Math.sin(TAU * 50 * n / 1000);
const X = V.dftMag(x);
let best = 0; for (let k = 1; k < X.length; k++) if (X[k] > X[best]) best = k;
near("DFT 50 Hz peak bin", best, 50, 0);
near("DFT 50 Hz peak magnitude = N/2", X[50], N / 2, 1e-6);
near("DFT bin count", X.length, 501, 0);
near("DFT leakage at bin 51 ≈ 0", X[51], 0, 1e-6);
const w = V.hann(N); let sw = 0; for (let n = 0; n < N; n++) sw += w[n];
near("Hann Σw = N/2", sw, N / 2, 1e-9);

// 2DOF
const d = V.twoDof(1, 1, 1, 1, 1);
near("2DOF ω1", d.w[0], 1);
near("2DOF ω2", d.w[1], Math.sqrt(3));
near("2DOF ratio mode 1", d.ratio[0], 1);
near("2DOF ratio mode 2", d.ratio[1], -1);
near("2DOF f1 [Hz]", d.f[0], 1 / TAU);
// 一般情況：特徵值代回 det(K − λM) = 0，模態向量滿足 (K − λM)φ = 0
const [m1, m2, k1, k2, k3] = [2, 0.5, 30, 12, 7], e = V.twoDof(m1, m2, k1, k2, k3);
for (let j = 0; j < 2; j++) {
  const L = e.lam[j];
  near("det(K−λM) mode " + (j + 1), (k1 + k2 - L * m1) * (k2 + k3 - L * m2) - k2 * k2, 0, 1e-8);
  near("(K−λM)φ row 2 mode " + (j + 1), -k2 * 1 + (k2 + k3 - L * m2) * e.ratio[j], 0, 1e-8);
}
const free = V.twoDof(1, 1, 0, 1, 0);
near("free-free rigid-body ω1", free.w[0], 0, 1e-12);
near("free-free ω2 = √2", free.w[1], Math.SQRT2);

// ===== GPT 審查 F 確認項目的回歸測試 =====
function ok(name, cond) { if (cond) { pass++; console.log("ok   " + name); } else { fail++; console.log("FAIL " + name); } }
function throws(name, fn) { try { fn(); ok(name + " throws", false); } catch (e) { ok(name + " throws RangeError", e && e.name === "RangeError"); } }
// #16 sig 與模型輸入驗證
ok("sig(NaN) = —", V.sig(NaN) === "—");
ok("sig(+∞) = ∞", V.sig(Infinity) === "∞");
ok("sig(−∞) = −∞", V.sig(-Infinity) === "−∞");
ok("sig(10) = 10", V.sig(10) === "10");
throws("naturalFreq(0, 1)", () => V.naturalFreq(0, 1));
throws("naturalFreq(1, NaN)", () => V.naturalFreq(1, NaN));
throws("twoDof(0,1,1,1,1)", () => V.twoDof(0, 1, 1, 1, 1));
throws("twoDof k2 = 0", () => V.twoDof(1, 1, 1, 0, 1));
throws("twoDof k1 < 0", () => V.twoDof(1, 1, -1, 1, 1));
// #17 取樣模型輸入驗證
throws("freqRes(0, 8)", () => V.freqRes(0, 8));
throws("freqRes(100, 1)", () => V.freqRes(100, 1));
throws("freqRes(100, 8.5)", () => V.freqRes(100, 8.5));
throws("hann(1)", () => V.hann(1));
throws("dftMag([])", () => V.dftMag(new Float64Array(0)));
throws("aliasFreq(5, 0)", () => V.aliasFreq(5, 0));
throws("singleSided sw = 0", () => V.singleSided(new Float64Array(3), 4, 0));
// #3 頻率比軸上限
near("rAxis(0.8) = 3", V.rAxis(0.8), 3);
near("rAxis(4) = 5", V.rAxis(4), 5);
near("rAxis(19869) capped at 6", V.rAxis(19869), 6);
// #5 Nyquist / DC 分類
ok("component(50, 100) is nyq", V.component(50, 100).kind === "nyq");
ok("component(150, 100) folds to nyq", V.component(150, 100).kind === "nyq");
ok("component(200, 100) is dc", V.component(200, 100).kind === "dc");
ok("component(900, 1000) is alias, sign −1", V.component(900, 1000).kind === "alias" && V.component(900, 1000).sign === -1);
ok("component(1100, 1000) is alias, sign +1", V.component(1100, 1000).kind === "alias" && V.component(1100, 1000).sign === 1);
ok("component(300, 1000) is in", V.component(300, 1000).kind === "in");
ok("apparent of a lone Nyquist sine is empty (samples all 0)", V.apparent([V.component(50, 100)]).length === 0);
// #6 兩成分折到同頻：帶正負號相加；並以取樣值直接驗證
{
  const ap = V.apparent([V.component(20, 100, 1), V.component(80, 100, 0.5)]);
  ok("apparent(20 Hz ×1 + 80 Hz ×0.5 @ fs=100) is a single 20 Hz term", ap.length === 1);
  near("  its frequency", ap[0].f, 20); near("  its signed amplitude", ap[0].amp, 0.5);
  let e = 0; for (let n = 0; n < 100; n++) { const t = n / 100; e = Math.max(e, Math.abs(Math.sin(TAU * 20 * t) + 0.5 * Math.sin(TAU * 80 * t) - 0.5 * Math.sin(TAU * 20 * t))); }
  near("  samples equal 0.5·sin(2π·20t)", e, 0, 1e-12);
  const ap2 = V.apparent([V.component(30, 100, 1), V.component(130, 100, 1)]);
  near("30 Hz + 130 Hz @ fs=100 adds to amplitude 2", ap2[0].amp, 2);
  ok("70 Hz ×1 + 30 Hz ×1 @ fs=100 cancel (sign −1)", V.apparent([V.component(70, 100, 1), V.component(30, 100, 1)]).length === 0);
}
// #8 選峰與繪圖共用單邊振幅
function spectrum(f, fs, N, win) {
  const x = new Float64Array(N), w = win ? V.hann(N) : null; let sw = 0;
  for (let n = 0; n < N; n++) { const wi = w ? w[n] : 1; x[n] = Math.sin(TAU * f * n / fs) * wi; sw += wi; }
  return V.singleSided(V.dftMag(x), N, sw);
}
{
  const a = spectrum(41.5, 100, 8);
  let arg = 1; for (let k = 1; k < a.length; k++) if (a[k] > a[arg]) arg = k;
  near("peakBin = argmax of plotted single-sided amplitude (f=41.5, fs=100, N=8)", V.peakBin(a), arg, 0);
  near("  that bin is 3, not the Nyquist bin 4", V.peakBin(a), 3, 0);
  near("Nyquist bin not doubled", V.singleSided(Float64Array.from([0, 0, 0, 0, 8]), 8, 8)[4], 1);
  near("DC bin not doubled", V.singleSided(Float64Array.from([8, 0, 0, 0, 0]), 8, 8)[0], 1);
  near("peakBin excludes DC", V.peakBin(Float64Array.from([5, 0.1, 0.3, 0.2])), 2, 0);
  near("zero signal (f = fs) → peakBin = −1", V.peakBin(spectrum(100, 100, 64)), -1, 0);
  near("Nyquist sine (f = fs/2) → peakBin = −1", V.peakBin(spectrum(50, 100, 64)), -1, 0);
  const s50 = spectrum(50, 1000, 1000);
  near("rect 50 Hz: peakBin 50", V.peakBin(s50), 50, 0); near("  amplitude 1", s50[50], 1, 1e-9);
}
// #9 Hann 整格時相鄰兩格各為一半
{
  const h = spectrum(50, 1000, 1000, true);
  near("Hann bin 50 amplitude 1", h[50], 1, 1e-9);
  near("Hann bin 49 = 0.5", h[49], 0.5, 1e-9); near("Hann bin 51 = 0.5", h[51], 0.5, 1e-9);
  near("Hann bin 52 ≈ 0", h[52], 0, 1e-9);
}
// #10 dB 下限與畫面一致
near("toDb(1e-9, −80) = −80", V.toDb(1e-9, -80), -80);
near("toDb(0, −80) = −80", V.toDb(0, -80), -80);
near("toDb(0.1, −80) = −20", V.toDb(0.1, -80), -20);
// #13 剛體模態動畫速率
{
  const rr = V.animRates(V.twoDof(1, 1, 0, 1, 0).w);
  ok("free-free: rigid mode flagged, mode 1 rate 0, mode 2 rate 1", rr.rigid && rr.r[0] === 0 && rr.r[1] === 1);
  const r2 = V.animRates(V.twoDof(1, 1, 1, 1, 1).w);
  near("ω2/ω1 = √3 rate", r2.r[1], Math.sqrt(3)); ok("  not capped", !r2.capped && !r2.rigid);
  const r3 = V.animRates([1, 20]); ok("ratio 20 capped at 5", r3.r[1] === 5 && r3.capped);
}
// 文字與介面修正（以 index.html 原始碼檢查）
const has = (name, re) => ok(name, re.test(html));
has("#1 等效轉速註明 1× 假設", /等效轉速 = f × 60 \[rpm\]（假設每轉激振一次，1×/);
has("#2 r = 1 相位註明 ζ > 0、Δt 用弳度", /ζ > 0 時 r = 1 處 φ = 90°/.test(html) && /φ 用弳度 rad，限 f > 0/.test(html) ? /./ : /^$/);
has("#3 r 超出圖框標示", /在圖框外 →/);
has("#4 雙頻分辨與抗混疊濾波器說明", /anti-aliasing filter/);
has("#7 偶數 N 與直接 DFT 說明", /N 為偶數時的 k = N\/2 不乘 2/.test(html) && /本頁直接計算 DFT/.test(html) ? /./ : /^$/);
has("#9 週期型 Hann 標示", /週期型 Hann 窗（periodic Hann）/);
has("#10 dB 下限標示", /低於 −80 dB 畫在 −80/);
has("#11 2DOF 參數條件", /條件：m1, m2 > 0；k1, k3 ≥ 0；k2 > 0/);
has("#14 步進按鈕名稱", /id="step">參考相位 \+1\/8 週期</);
has("#15 非比例阻尼用語", /非比例阻尼通常會讓模態彼此耦合/);
has("#19 Space 啟用頁籤", /e\.key === " "/);
has("#20 監聽 reduced-motion 變更", /RM\.addEventListener\("change"/);
ok("#21 播放鈕不再同時用 aria-pressed", !/aria-pressed/.test(html));
has("#21 動畫影格不重建文字", /if \(key !== lastKey\)/);
ok("#5 舊的 aliased = f > nyq 判斷已移除", !/q\[0\] > R\.nyq/.test(html));

console.log("\n" + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
