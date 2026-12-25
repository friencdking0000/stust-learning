# 模態理論 / 精密機械振動診斷 參考文獻與原始教材索引

依各章筆記的「原始教材及參考文獻／出處／來源」段落整理。課程講義 PDF 原檔不公開；網站以頁面截圖引用部分講義頁，著作權屬原作者。

## 第 0 章 振動工程數學基礎 — 出處

- 和角公式、拍的推導：自己撰寫。
- 「諧波關係的波相加後，週期等於基頻週期」：改寫自 MIT 2.161 Signal Processing: Continuous and Discrete（D. Rowell，Fall 2008），課堂講義 *Introduction to Frequency Domain Processing* p.2–3，MIT OpenCourseWare，https://ocw.mit.edu/courses/2-161-signal-processing-continuous-and-discrete-fall-2008/ ，CC BY-NC-SA 4.0。改了什麼：只取觀念，用自己的話重寫，原文例子（週期 12 s 與 4 s）換成 50 Hz 與 150 Hz。
- 正弦波在頻譜上是一根譜線：講義 `5-頻率分析113-1.pdf` p.9。

---

## 第 0 章 振動工程數學基礎 — 出處

- 峰值、峰對峰值、平均值、RMS、Crest Factor 的定義與圖：講義 `4-振動基本原理與量測介紹113-1.pdf` p.24–25。
- 以振幅與相位兩個常數表示振動：參考 MIT RES.8-009 Introduction to Oscillations and Waves（Mobolaji Williams，Summer 2017），Lectures 02 and 03 講義 p.8，MIT OpenCourseWare，https://ocw.mit.edu/courses/res-8-009-introduction-to-oscillations-and-waves-summer-2017/ ，CC BY-NC-SA 4.0。改了什麼：只參考「振幅與相位」的表示法，內容自己撰寫，例子改成 CNC 主軸。
- RMS 的積分推導、相位換時間：自己撰寫。

---

## 第 0 章 振動工程數學基礎 — 出處

- 全節自己撰寫。

---

## 第 0 章 振動工程數學基礎 — 出處

- 位移轉加速度、加速度轉位移的關係與圖：講義 `4-振動基本原理與量測介紹113-1.pdf` p.28–29。
- 單位換算表與 1 g = 9.80665 m/s²：同講義 p.31。
- 積分漂移的三個原因與數值例：自己撰寫。

---

## 第 0 章 振動工程數學基礎 — 出處

- 歐拉公式用「同一個一階微分方程式只有一個解」來證明、複數寫成 $re^{i\theta}$：改寫自 MIT RES.8-009 Introduction to Oscillations and Waves（Mobolaji Williams，Summer 2017），Lectures 02 and 03 講義 p.6–7，MIT OpenCourseWare，https://ocw.mit.edu/courses/res-8-009-introduction-to-oscillations-and-waves-summer-2017/ ，CC BY-NC-SA 4.0。改了什麼：證明思路用自己的話重寫，$i$ 改成工程慣用的 $j$，加上相量與乘 $j\omega$ 的部分。
- 拉氏變數 $s=\sigma+j\omega$ 是複數頻率：講義 `2-Modal Theory of Single Degree of Freedom Systems.pdf` p.8；中文講義 `3-單自由度振動系統-113-1.pdf` p.8。
- 例 2 的系統參數取自第 02 章講義範例（`2-Modal Theory of Single Degree of Freedom Systems.pdf` p.44）；在 12 rad/s 的計算是自己做的。

---

## 第 0 章 振動工程數學基礎 — 出處

- 運動方程式、暫態解與穩態解、假設 $Xe^{st}$ 得特徵方程式與極點：講義 `2-Modal Theory of Single Degree of Freedom Systems.pdf` p.3–6；中文講義 `3-單自由度振動系統-113-1.pdf` p.3–6。
- 阻尼的幾種形式與黏性阻尼模型：講義 `3-Modal Theory of Multiple Degree of Freedom Systems.pdf` p.49–50。
- 「n 階線性常係數方程式有 n 個獨立解、n 個常數由初始條件決定」以及欠阻尼、過阻尼、臨界阻尼三種解的形式：參考 MIT RES.8-009 Introduction to Oscillations and Waves（Mobolaji Williams，Summer 2017），Lectures 02 and 03 講義 p.7–8、Lecture 04 講義 p.4–5，MIT OpenCourseWare，https://ocw.mit.edu/courses/res-8-009-introduction-to-oscillations-and-waves-summer-2017/ ，CC BY-NC-SA 4.0。改了什麼：只取觀念，符號改成本課的 $M$、$C$、$K$、$\Omega_1$、$\zeta$，推導與例子自己撰寫。
- 計算範例的主軸頭參數是自己假設的示意值，不是實測。

---

## 第 0 章 振動工程數學基礎 — 出處

- 對運動方程式取拉氏轉換（含初始條件）、系統阻抗、轉移函數、$s=\sigma+j\omega$：講義 `2-Modal Theory of Single Degree of Freedom Systems.pdf` p.7–9；中文講義 `3-單自由度振動系統-113-1.pdf` p.7–8。
- 部分分式、留數 $A_1=(1/M)/(2j\omega_1)$、SDOF 留數為純虛數、FRF 是 $H(s)$ 沿 $j\omega$ 軸取值：講義 `2-Modal Theory of Single Degree of Freedom Systems.pdf` p.24–26。
- 微分規則的分部積分推導、用留數求部分分式係數：改寫自 MIT 2.161 Signal Processing: Continuous and Discrete（D. Rowell，Fall 2008），課堂講義 *The Laplace Transform* p.8、p.10–11，MIT OpenCourseWare，https://ocw.mit.edu/courses/2-161-signal-processing-continuous-and-discrete-fall-2008/ ，CC BY-NC-SA 4.0。改了什麼：推導步驟用自己的話重寫，原文例子換成本課的 $M$、$C$、$K$ 系統。
- 轉換表、計算範例：自己撰寫。

---

## 第 0 章 振動工程數學基礎 — 出處

- 2DOF 的質量矩陣、剛度矩陣、外力向量、響應向量的寫法：講義 `3-Modal Theory of Multiple Degree of Freedom Systems.pdf` p.5。
- 自由體圖推導、2×2 反矩陣、計算範例：自己撰寫。

---

## 第 0 章 振動工程數學基礎 — 出處

- 假設解 $\{X\}e^{st}$、特徵值問題 $(s^2[M]+[K])\{X\}=0$、特徵向量即模態向量、秩比方程式數少一：講義 `3-Modal Theory of Multiple Degree of Freedom Systems.pdf` p.6–7。
- 加權正交的推導（左乘另一個模態向量、利用對稱轉置）：同講義 p.19–21。
- 單位模態質量正規化：同講義 p.25–26。
- 比例阻尼 $[C]=\alpha[M]+\beta[K]$、更一般的關係仍可算比例阻尼：同講義 p.51。
- 非比例阻尼無法用無阻尼模態對角化、改用 2N 維狀態空間：講義 `5-General Damped Systems.pdf` p.3–6；比例阻尼先解無阻尼特徵值問題再解耦：同講義 p.14–15。
- 耦合振子的正規模態就是矩陣的特徵向量：參考 MIT RES.8-009 Introduction to Oscillations and Waves（Mobolaji Williams，Summer 2017），Lecture 06 講義 p.3、p.7，MIT OpenCourseWare，https://ocw.mit.edu/courses/res-8-009-introduction-to-oscillations-and-waves-summer-2017/ ，CC BY-NC-SA 4.0。改了什麼：只取觀念，用本課的 $[M]$、$[K]$ 符號重寫，例子自己設計。
- $[C][M]^{-1}[K]=[K][M]^{-1}[C]$ 的判斷式為補充，講義未列，可在一般振動教科書的比例阻尼章節找到。
- 計算範例：自己撰寫。

---

## 第 0 章 振動工程數學基礎 — 出處

- 週期訊號由諧波關係的正弦組成、傅立葉級數 $a_n\cos+b_n\sin$ 的形式、直流項是一個週期的平均值：改寫自 MIT 2.161 Signal Processing: Continuous and Discrete（D. Rowell，Fall 2008），課堂講義 *Introduction to Frequency Domain Processing* p.2–4、p.11，MIT OpenCourseWare，https://ocw.mit.edu/courses/2-161-signal-processing-continuous-and-discrete-fall-2008/ ，CC BY-NC-SA 4.0。改了什麼：只取定義，用自己的話重寫，例子換成銑刀刀刃通過頻率；原文把直流項寫成 $\tfrac12a_0$，本章改成 $a_0$ 並說明兩種寫法的差別。
- 取樣定理、混疊（$a$ 與 $a+2\pi m/\Delta T$ 給出相同取樣點）、反假像濾波：改寫自同課 Lecture 10 講義 p.10-1–10-4；DFT 的譜線間隔 $\Delta F=1/T$、最高頻率 $1/(2\Delta T)$：同課 Lecture 11 講義 p.11-2；DFT 定義式：同課講義 *The Fast Fourier Transform* p.1。改了什麼：推導用 Hz 與 $f_s$ 重寫（原文用 rad/s 與 $\Delta T$），加上 CNC 例子與「最低可信頻率」的說明。
- 常見訊號的時頻關係：講義 `5-頻率分析113-1.pdf` p.9；假像因取樣而發生、反假像濾波器：同講義 p.29–32；洩漏與時間加權：同講義 p.37。
- FFT 參數（$f_{nyq}$、$N_f$、$\Delta f$、$T$、$f_s=2f_{nyq}$、$N_t$、$\Delta t$）：講義 `6-振動量測-113-1.pdf` p.5–6。
- 混疊與洩漏的英文定義：講義 `7-Vibration Measurement.pdf` p.29–32。
- 「五個頻率」的區分、最低可信頻率、計算範例：自己撰寫。

---

## 第 0 章 振動工程數學基礎 — 出處

- dB 的定義（功率比用 $10\log_{10}$，振幅比因功率正比於振幅平方而用 $20\log_{10}$；FRF 取 dB 是工程慣例）、常用 dB 值表：改寫自 MIT 2.161 Signal Processing: Continuous and Discrete（D. Rowell，Fall 2008），Lecture 6 講義 p.6-3，MIT OpenCourseWare，https://ocw.mit.edu/courses/2-161-signal-processing-continuous-and-discrete-fall-2008/ ，CC BY-NC-SA 4.0。改了什麼：只取定義與換算表，用自己的話重寫，加上振動量的例子、十倍頻與八度。
- VC 曲線以 dB re 1 µin/s 表示、VC-C 為 500 µin/s：講義 `2-精密機械振動診斷與改善實例113-1.pdf` p.5–6。
- 八音頻帶、對數與線性頻率軸：講義 `5-頻率分析113-1.pdf` p.16、p.19–23（第 07 章會詳細講）。
- 十倍頻斜率的推導、計算範例：自己撰寫。

> **勘誤（2026-12-25 核對）**
> - 原文：出處寫 MIT 2.161 Lecture 6 講義 p.6-3。
> - 正確：p.6-3–6-4：dB 的定義在 p.6-3，常用 dB 值表（Table 1）在 p.6-4。
> - 依據：MIT 2.161 Signal Processing（D. Rowell，Fall 2008）Lecture 6 講義：第 6-3 頁是 dB 的定義，第 6-4 頁才是 Table 1。


---

## 第 9 章 動平衡 Balancing — 不平衡的效應與來源（講義 p.18–19）

效應：**與轉速同步、徑向作用、是向量（大小 + 角度）**、源自轉子幾何對稱與質量對稱不一致。
來源：不對稱、非均質材料、轉速失真、質心偏移、軸承對心錯位、零件塑性變形移位、液壓/氣動不平衡（氣蝕、擾流）、熱梯度。

---

## 第 10 章 精密機械振動診斷與改善（廠務／環境振動） — 振動來源（講義 p.10–14）

| 廠外振源 | 廠內振源 | 設備振源 |
|---|---|---|
| 建築、土木施工 | 廠內施工 | 運動組件 |
| 道路交通 | 附屬運轉設備（Fan、Pump…） | Fan、Pump |
| 高速鐵路 | 管路振動 | 管件 |
| 地震 | 人員走動、自動傳輸機構 | |
| 廠外運轉設備 | 聲音（75 dB 以上）、空氣脈衝 | |
| 聲音、風 | | |

### 地盤傳播：Rayleigh 波（表面波）
$$ \text{點源 (Point Source)}:\ v_2=v_1\sqrt{\frac{R_1}{R_2}}\,e^{-\alpha(R_2-R_1)},\qquad \text{線源 (Line Source)}:\ v_2=v_1\,e^{-\alpha(R_2-R_1)} $$

- $v_1$、$v_2$：距振源 $R_1$、$R_2$ 處的振動速度；α：地盤**材料阻尼的衰減係數**（1/m）。α 依地質而定，也和頻率有關：地盤損失因子 η 大致固定時 $\alpha\approx\pi f\eta/c_R$（$c_R$ 為 Rayleigh 波速），頻率越高衰減越快，所以題目給的 α 只適用於那個頻率。公式假設均質地盤、離振源夠遠。
- **點源**（單一機器、打樁）多了幾何擴散項 $\sqrt{R_1/R_2}$，衰減較快；**線源**（車流連續的道路、鐵路，相對於距離夠長時才這樣近似）只有材料衰減，傳得較遠。
- 振動傳遞路徑（講義 p.11）：振源 → 自由場傳播（隨距離衰減）→ **耦合**進建築基礎（衰減）→ 經**樓板放大**（可能增加）。

---

## 第 13 章 振動量測工程應用：CNC 主軸、MEMS 感測、訊號特徵與 AI 診斷 — (12) 原始教材及參考文獻

- 階次分析：依講義 `4-振動基本原理與量測介紹113-1.pdf` p.52 改寫；「固定頻率 → 轉動設備、共振 → 寬頻激振」：依講義 `2-精密機械振動診斷與改善實例113-1.pdf` p.15 改寫。
- TPF、再生顫振、軸承缺陷頻率：一般工程常識（軸承運動學、切削動力學的標準結果），未引用特定論文。

---

## 第 13 章 振動量測工程應用：CNC 主軸、MEMS 感測、訊號特徵與 AI 診斷 — (12) 原始教材及參考文獻

- 本節為一般工程實務整理，非取自講義或特定論文；磨耗與切削力的關係是定性描述，大小要靠實驗。

---

## 第 13 章 振動量測工程應用：CNC 主軸、MEMS 感測、訊號特徵與 AI 診斷 — (12) 原始教材及參考文獻

- 安裝方式與頻率響應圖：講義 `4-振動基本原理與量測介紹113-1.pdf` p.46–47；安裝位置 p.48；質量負載 p.45。
- MIT 的案例（ADXL150）中，差動電容量測與擠壓膜阻尼讓橫向靈敏度低：改寫自 MIT 6.777J Lecture 24 投影片第 36–37 頁（完整出處見 13-4 (12)）；實際元件的橫向靈敏度要查規格並自己量。
- 安裝方法標準可查 ISO 5348（Mechanical vibration and shock — Mechanical mounting of accelerometers），本章未引用內容。投影、安裝共振誤差推導：自己寫的。

---

## 第 13 章 振動量測工程應用：CNC 主軸、MEMS 感測、訊號特徵與 AI 診斷 — (12) 原始教材及參考文獻

- 準靜態加速度計原理、$x=a/\omega_0^2$ 的取捨、布朗雜訊式、差動電容輸出式、驅動電壓靜電力、雜訊受低通頻寬決定、比例式輸出、橫向靈敏度：翻譯／改寫自 MIT 6.777J/2.372J Design and Fabrication of Microelectromechanical Devices（Joel Voldman，2007 春季），Lecture 24「Case Study: A Capacitive Accelerometer」投影片第 4、5、8、9、17、36、37 頁，MIT OpenCourseWare，https://ocw.mit.edu/courses/6-777j-design-and-fabrication-of-microelectromechanical-devices-spring-2007/ ，CC BY-NC-SA 4.0。改了什麼：翻成中文，補上由牛頓定律到頻率響應的推導與平坦度分析，把雜訊式明確標成密度（每 √Hz）。
- 熱雜訊 $4k_BTb$、雜訊頻寬與 RC 例、穿隧式加速度計布朗雜訊例：翻譯／改寫自同一門課 Lecture 18「Noise」（Carol Livermore，2007 春季）投影片第 23–28 頁，網址與授權同上。改了什麼：重算並指出中間值單位不一致。
- 資料手冊欄位說明與範例：自己寫的（假設值）。MIT MAS.836（2011 春季）本機文字中只提到 MEMS 加速度計的應用，沒有原理推導，未引用。

---

## 第 13 章 振動量測工程應用：CNC 主軸、MEMS 感測、訊號特徵與 AI 診斷 — (12) 原始教材及參考文獻

- 量測系統方塊、混疊與反混疊濾波器：講義 `7-Vibration Measurement.pdf` p.3、p.29–31；`5-頻率分析113-1.pdf` p.29–32；GIGO：`4-振動基本原理與量測介紹113-1.pdf` p.33。
- ISO 16063-21 只列編號與名稱。量化雜訊、SQNR、翻轉與背對背計算：一般工程常識，自己寫的。

---

## 第 13 章 振動量測工程應用：CNC 主軸、MEMS 感測、訊號特徵與 AI 診斷 — (12) 原始教材及參考文獻

- FFT 參數與「$\Delta f$ 代表最小量測頻率」：講義 `7-Vibration Measurement.pdf` p.12–14；洩漏與時間加權：同講義 p.32–35、`5-頻率分析113-1.pdf` p.37–43；BT 為定值：`5-頻率分析113-1.pdf` p.44。
- 扇形損失、Hann 分辨準則、最低可信頻率的補充：自己寫的。

---

## 第 13 章 振動量測工程應用：CNC 主軸、MEMS 感測、訊號特徵與 AI 診斷 — (12) 原始教材及參考文獻

- Peak、RMS、Crest Factor：講義 `4-振動基本原理與量測介紹113-1.pdf` p.24–26（第 08 章已整理）。
- 峰度、頻帶能量、Parseval、故障對應表：一般工程常識，自己寫的；ISO 20816-1 只列編號與名稱。

---

## 第 13 章 振動量測工程應用：CNC 主軸、MEMS 感測、訊號特徵與 AI 診斷 — (12) 原始教材及參考文獻

- FRF 與模態疊加：課程第 03、04 章（講義 `ModalTheory-2-單自由度系統模態理論_中譯.pdf`、`ModalTheory-3-多自由度系統模態理論_中譯.pdf`，頁碼見各章）；錘擊法：第 11 章（講義 `8-Impulse Testing.pdf`）。
- 再生顫振與 $b_{lim}$ 簡化式：一般工程常識（切削動力學標準結果），未引用特定論文。

---

## 第 13 章 振動量測工程應用：CNC 主軸、MEMS 感測、訊號特徵與 AI 診斷 — (12) 原始教材及參考文獻

- 量測位置與方向、XYZ 三方向、窄頻判斷振源：依講義 `2-精密機械振動診斷與改善實例113-1.pdf` p.15 改寫。
- 實驗設計原則與誤差檢查：一般工程常識，自己寫的。

---

## 第 13 章 振動量測工程應用：CNC 主軸、MEMS 感測、訊號特徵與 AI 診斷 — (12) 原始教材及參考文獻

- 一般機器學習與實驗驗證實務整理，自己寫的，未引用特定論文或教材。

---
