window.LAB_CH = window.LAB_CH || {};
window.LAB_CH[7] = {
"ch": 7,
"title": "單自由度與多自由度系統、模態振型",
"week": "第 7 週",
"goal": "能寫出 2DOF 的質量與剛性矩陣，由 $\\det([K]-\\omega^2[M])=0$ 解出自然頻率與模態向量，說明模態振型（各點的相對振幅與相位）、加權正交與模態座標解耦的條件。",
"static": "../#/c/VIBRATION/steps/ch4",
"staticTitle": "第 4 章 多自由度 MDOF 模態理論總覽",
"lessons": [
{
"n": 1,
"title": "矩陣與特徵值、特徵向量",
"sim": {
"kind": "calc",
"inputs": [
{
"k": "m1",
"label": "質量 m₁",
"unit": "kg",
"min": 0.5,
"max": 20,
"step": 0.5,
"val": 2
},
{
"k": "m2",
"label": "質量 m₂",
"unit": "kg",
"min": 0.5,
"max": 20,
"step": 0.5,
"val": 2
},
{
"k": "k1",
"label": "k₁（牆–m₁）",
"unit": "N/m",
"min": 0,
"max": 2000,
"step": 50,
"val": 800
},
{
"k": "k2",
"label": "k₂（m₁–m₂）",
"unit": "N/m",
"min": 50,
"max": 2000,
"step": 50,
"val": 800
},
{
"k": "k3",
"label": "k₃（m₂–牆）",
"unit": "N/m",
"min": 0,
"max": 2000,
"step": 50,
"val": 800
}
],
"outputs": [
{
"label": "K₁₁ = k₁ + k₂",
"unit": "N/m",
"expr": "k1+k2"
},
{
"label": "K₂₂ = k₂ + k₃（K₁₂ = K₂₁ = −k₂）",
"unit": "N/m",
"expr": "k2+k3"
},
{
"label": "特徵方程式 a u² + b u + c = 0（u = ω²）：a = m₁m₂",
"unit": "",
"expr": "m1*m2"
},
{
"label": "b",
"unit": "",
"expr": "-(m1*(k2+k3)+m2*(k1+k2))"
},
{
"label": "c = det K",
"unit": "",
"expr": "((k1+k2)*(k2+k3)-k2*k2)"
},
{
"label": "特徵值 ω₁²",
"unit": "rad²/s²",
"expr": "(((m1*(k2+k3)+m2*(k1+k2))-sqrt(max(0, (m1*(k2+k3)+m2*(k1+k2))*(m1*(k2+k3)+m2*(k1+k2))-4*m1*m2*((k1+k2)*(k2+k3)-k2*k2))))/(2*m1*m2))"
},
{
"label": "特徵值 ω₂²",
"unit": "rad²/s²",
"expr": "(((m1*(k2+k3)+m2*(k1+k2))+sqrt(max(0, (m1*(k2+k3)+m2*(k1+k2))*(m1*(k2+k3)+m2*(k1+k2))-4*m1*m2*((k1+k2)*(k2+k3)-k2*k2))))/(2*m1*m2))"
},
{
"label": "ω₁",
"unit": "rad/s",
"expr": "sqrt((((m1*(k2+k3)+m2*(k1+k2))-sqrt(max(0, (m1*(k2+k3)+m2*(k1+k2))*(m1*(k2+k3)+m2*(k1+k2))-4*m1*m2*((k1+k2)*(k2+k3)-k2*k2))))/(2*m1*m2)))"
},
{
"label": "ω₂",
"unit": "rad/s",
"expr": "sqrt((((m1*(k2+k3)+m2*(k1+k2))+sqrt(max(0, (m1*(k2+k3)+m2*(k1+k2))*(m1*(k2+k3)+m2*(k1+k2))-4*m1*m2*((k1+k2)*(k2+k3)-k2*k2))))/(2*m1*m2)))"
},
{
"label": "f₁ = ω₁/2π",
"unit": "Hz",
"expr": "sqrt((((m1*(k2+k3)+m2*(k1+k2))-sqrt(max(0, (m1*(k2+k3)+m2*(k1+k2))*(m1*(k2+k3)+m2*(k1+k2))-4*m1*m2*((k1+k2)*(k2+k3)-k2*k2))))/(2*m1*m2)))/(2*PI)"
},
{
"label": "f₂ = ω₂/2π",
"unit": "Hz",
"expr": "sqrt((((m1*(k2+k3)+m2*(k1+k2))+sqrt(max(0, (m1*(k2+k3)+m2*(k1+k2))*(m1*(k2+k3)+m2*(k1+k2))-4*m1*m2*((k1+k2)*(k2+k3)-k2*k2))))/(2*m1*m2)))/(2*PI)"
},
{
"label": "模態 1 振型比 X₂/X₁",
"unit": "",
"expr": "(k1+k2-m1*(((m1*(k2+k3)+m2*(k1+k2))-sqrt(max(0, (m1*(k2+k3)+m2*(k1+k2))*(m1*(k2+k3)+m2*(k1+k2))-4*m1*m2*((k1+k2)*(k2+k3)-k2*k2))))/(2*m1*m2)))/k2"
},
{
"label": "模態 2 振型比 X₂/X₁",
"unit": "",
"expr": "(k1+k2-m1*(((m1*(k2+k3)+m2*(k1+k2))+sqrt(max(0, (m1*(k2+k3)+m2*(k1+k2))*(m1*(k2+k3)+m2*(k1+k2))-4*m1*m2*((k1+k2)*(k2+k3)-k2*k2))))/(2*m1*m2)))/k2"
}
],
"cap": "牆–$k_1$–$m_1$–$k_2$–$m_2$–$k_3$–牆，無阻尼。$\\det(\\mathbf K-\\omega^2\\mathbf M)=0$ 展開成 $au^2+bu+c=0$（$u=\\omega^2$），兩個根就是兩個特徵值；振型比由第一列 $(K_{11}-m_1\\omega^2)X_1-k_2X_2=0$ 求出，正的是同相、負的是反相。"
},
"goal": "- 程度只到振動課需要的：會 2×2 矩陣乘法、行列式、轉置；會解 2×2 特徵值與特徵向量。\n- 能把兩質量系統的兩條運動方程式寫成 $\\mathbf M\\ddot{\\mathbf x}+\\mathbf K\\mathbf x=\\mathbf 0$，由 $\\det(\\mathbf K-\\omega^2\\mathbf M)=0$ 算出兩個自然頻率，再算出兩個模態振型。\n- 知道模態向量「質量正交」是什麼、為什麼成立，以及它在什麼條件下能把方程式解耦。",
"sec": {
"1": "- **兩個質量用彈簧串起來**（例如主軸頭＋立柱、車身＋車輪、刀把＋刀具）：用手敲一下，它不是只用一個頻率振動，而是兩個頻率疊在一起。\n- 慢慢用某個頻率去推它，會發現有兩個頻率特別容易推大：在低的那個頻率，兩個質量**一起往同方向**動；在高的那個頻率，兩個質量**往相反方向**動。\n- 這兩種「固定比例、固定方向」的運動方式叫**模態**，比例叫**模態振型**，對應的頻率叫**自然頻率**。數學上，它們就是矩陣的**特徵向量**與**特徵值**。",
"2": "![兩個模態振動動畫](assets/ch07/3a406c7c11.gif)\n看什麼：上排（模態 1）兩質量同向、中間彈簧長度幾乎不變；下排（模態 2）兩質量反向、中間彈簧被拉壓最多，所以比較「硬」、頻率比較高（5.51 Hz 對 3.18 Hz）。動畫為模擬，兩排各用自己的週期播放。\n\n![兩個模態振型](assets/ch07/9e8a074d53.png)\n看什麼：模態振型只告訴你**相對**大小與方向（$[1,1]$、$[1,-1]$），不告訴你實際振幅——實際振幅由激振與初始條件決定。\n\n![行列式為零的位置就是特徵值](assets/ch07/4ed0555361.png)\n看什麼：把 $\\det(\\mathbf K-\\omega^2\\mathbf M)$ 對 $\\omega^2$ 畫出來，是一條拋物線，碰到 0 的兩點 $\\omega^2=400$、$1200$ 就是兩個自然頻率的平方。\n\n![特徵向量方向不變](assets/ch07/2c985bef13.png)\n看什麼：一般向量被矩陣乘完會「轉彎」（灰→橘箭頭方向變了）；只有藍、紅兩個方向乘完方向不變，長度只變成原來的 1 倍（不變）和 3 倍——這兩個特殊方向就是特徵向量，長度變成的倍數就是特徵值。",
"3": "- **矩陣**是把很多條方程式的係數排成一張表，方便一起處理。兩質量系統有兩條方程式，就用 2×2 矩陣。\n- **矩陣乘向量**＝每一列跟向量「對應相乘再相加」，結果是新的向量。\n- **特徵向量**是「被這個矩陣作用之後，方向不變」的特殊向量；**特徵值**是它被拉長的倍數。\n- **在振動裡：** 若兩個質量照某個固定比例振動，每個質量受到的彈簧力剛好等於「該質量 × 同一個 $\\omega^2$ × 自己的位移」，整個系統就能用單一頻率持續振動。找這個比例與頻率＝解特徵值問題。\n- **行列式為 0** 的意思：方程組有「不全為零」的解。若行列式不為 0，唯一解就是兩質量都不動（$\\mathbf x=\\mathbf 0$），那不是振動。",
"4": "2×2 矩陣乘法、行列式、轉置：\n$$\\begin{bmatrix}a&b\\\\c&d\\end{bmatrix}\\begin{bmatrix}x_1\\\\x_2\\end{bmatrix}=\\begin{bmatrix}ax_1+bx_2\\\\cx_1+dx_2\\end{bmatrix},\\qquad \\det\\begin{bmatrix}a&b\\\\c&d\\end{bmatrix}=ad-bc,\\qquad \\begin{bmatrix}a&b\\\\c&d\\end{bmatrix}^{T}=\\begin{bmatrix}a&c\\\\b&d\\end{bmatrix}$$\n特徵值問題：\n$$\\mathbf A\\boldsymbol\\psi=\\lambda\\boldsymbol\\psi\\quad\\Longleftrightarrow\\quad(\\mathbf A-\\lambda\\mathbf I)\\boldsymbol\\psi=\\mathbf 0,\\qquad \\det(\\mathbf A-\\lambda\\mathbf I)=0$$\n無阻尼多自由度振動（廣義特徵值問題）：\n$$\\mathbf M\\ddot{\\mathbf x}+\\mathbf K\\mathbf x=\\mathbf 0,\\quad \\mathbf x=\\boldsymbol\\psi\\sin\\omega t\\ \\Rightarrow\\ (\\mathbf K-\\omega^2\\mathbf M)\\boldsymbol\\psi=\\mathbf 0,\\qquad \\det(\\mathbf K-\\omega^2\\mathbf M)=0$$\n模態向量的正交性（$\\mathbf M$、$\\mathbf K$ 對稱，$\\omega_r\\neq\\omega_s$）：\n$$\\boldsymbol\\psi_r^{T}\\mathbf M\\boldsymbol\\psi_s=0,\\qquad \\boldsymbol\\psi_r^{T}\\mathbf K\\boldsymbol\\psi_s=0,\\qquad \\omega_r^2=\\frac{\\boldsymbol\\psi_r^{T}\\mathbf K\\boldsymbol\\psi_r}{\\boldsymbol\\psi_r^{T}\\mathbf M\\boldsymbol\\psi_r}=\\frac{k_r}{m_r}$$\n講義寫法（`3-Modal Theory of Multiple Degree of Freedom Systems.pdf` p.7、p.9）用拉氏變數 $s$：$[\\mathbf K+s^2\\mathbf M]\\mathbf X=\\mathbf 0$。無阻尼時 $s=\\pm j\\omega$，$s^2=-\\omega^2$，與上式相同（見複數與歐拉公式）。",
"5": "| 符號 | 意義 | 單位 |\n|---|---|---|\n| $\\mathbf M$ | 質量矩陣（本筆記為對角） | kg |\n| $\\mathbf K$ | 剛性矩陣（對稱） | N/m |\n| $\\mathbf x=[x_1,x_2]^T$ | 各質量位移（由靜平衡量起） | m |\n| $\\boldsymbol\\psi_r$ | 第 $r$ 個模態向量（模態振型），只有比例有意義 | 無因次（比例） |\n| $\\omega_r$ | 第 $r$ 個無阻尼自然頻率 | rad/s（÷$2\\pi$ 才是 Hz） |\n| $\\lambda$ | 特徵值（本筆記振動問題中 $\\lambda=\\omega^2$） | rad²/s² |\n| $\\mathbf I$ | 單位矩陣 $\\begin{bmatrix}1&0\\\\0&1\\end{bmatrix}$ | — |\n| $m_r$、$k_r$ | 模態質量、模態剛性（依振型縮放方式而定） | kg、N/m |\n| $^T$ | 轉置（列與行互換） | — |",
"6": "### 6.1 從自由體圖到矩陣方程式\n系統：牆–$k_1$–$m_1$–$k_2$–$m_2$–$k_3$–牆，水平、無阻尼、無外力，$x_1$、$x_2$ 向右為正。\n1. $m_1$ 的自由體圖（牛頓第二運動定律與自由體圖）：左彈簧伸長 $x_1$，拉 $m_1$ 向左：$-k_1x_1$。中間彈簧伸長 $x_2-x_1$，拉 $m_1$ 向右：$+k_2(x_2-x_1)$。\n2. $m_1\\ddot x_1=-k_1x_1+k_2(x_2-x_1)$ → $m_1\\ddot x_1+(k_1+k_2)x_1-k_2x_2=0$。\n3. $m_2$：中間彈簧伸長 $x_2-x_1$，拉 $m_2$ 向左：$-k_2(x_2-x_1)$；右彈簧被壓縮 $x_2$，推 $m_2$ 向左：$-k_3x_2$。\n4. $m_2\\ddot x_2=-k_2(x_2-x_1)-k_3x_2$ → $m_2\\ddot x_2-k_2x_1+(k_2+k_3)x_2=0$。\n5. 把兩條方程式的係數排成表（用「公式」裡的矩陣乘法規則可以乘回去檢查）：\n$$\\begin{bmatrix}m_1&0\\\\0&m_2\\end{bmatrix}\\begin{bmatrix}\\ddot x_1\\\\\\ddot x_2\\end{bmatrix}+\\begin{bmatrix}k_1+k_2&-k_2\\\\-k_2&k_2+k_3\\end{bmatrix}\\begin{bmatrix}x_1\\\\x_2\\end{bmatrix}=\\begin{bmatrix}0\\\\0\\end{bmatrix}$$\n6. 注意 $\\mathbf K$ 的右上與左下都是 $-k_2$：**對稱**。這不是巧合，是「$m_1$ 拉 $m_2$ 的力＝$m_2$ 拉 $m_1$ 的反作用力」的結果。\n\n### 6.2 假設同步振動，變成代數問題\n1. 猜兩質量以同一頻率、固定比例振動：$\\mathbf x=\\boldsymbol\\psi\\sin\\omega t$（$\\boldsymbol\\psi$ 是常數向量）。\n2. 微分兩次（位移速度加速度關係）：$\\ddot{\\mathbf x}=-\\omega^2\\boldsymbol\\psi\\sin\\omega t$。\n3. 代入：$-\\omega^2\\mathbf M\\boldsymbol\\psi\\sin\\omega t+\\mathbf K\\boldsymbol\\psi\\sin\\omega t=\\mathbf 0$。\n4. 對任何時間都要成立，$\\sin\\omega t$ 不恆為 0，可以約掉：$(\\mathbf K-\\omega^2\\mathbf M)\\boldsymbol\\psi=\\mathbf 0$。\n\n### 6.3 為什麼要行列式為 0\n1. $(\\mathbf K-\\omega^2\\mathbf M)\\boldsymbol\\psi=\\mathbf 0$ 寫開是兩條方程式：$a\\psi_1+b\\psi_2=0$、$c\\psi_1+d\\psi_2=0$。\n2. 由第一式 $\\psi_2=-a\\psi_1/b$，代入第二式：$c\\psi_1-d\\,a\\psi_1/b=0$ → $\\psi_1(bc-ad)/b=0$。\n3. 若 $ad-bc\\neq0$，只能 $\\psi_1=0$，進而 $\\psi_2=0$：兩質量都不動。\n4. 要有不全為零的解（真的在振動），必須 $ad-bc=0$，即 $\\det(\\mathbf K-\\omega^2\\mathbf M)=0$。\n\n### 6.4 本筆記例子：$m_1=m_2=m$、$k_1=k_2=k_3=k$\n1. $\\mathbf K-\\omega^2\\mathbf M=\\begin{bmatrix}2k-m\\omega^2&-k\\\\-k&2k-m\\omega^2\\end{bmatrix}$。\n2. 行列式：$(2k-m\\omega^2)^2-(-k)(-k)=(2k-m\\omega^2)^2-k^2=0$。\n3. 平方差：$(2k-m\\omega^2)=\\pm k$。\n4. 取 $+k$：$m\\omega^2=k$ → $\\omega_1^2=k/m$。取 $-k$：$m\\omega^2=3k$ → $\\omega_2^2=3k/m$。\n5. 特徵向量：把 $\\omega_1^2=k/m$ 代回第一列：$(2k-k)\\psi_1-k\\psi_2=0$ → $\\psi_2=\\psi_1$ → $\\boldsymbol\\psi_1=\\begin{bmatrix}1\\\\1\\end{bmatrix}$（同相）。\n6. 把 $\\omega_2^2=3k/m$ 代回第一列：$(2k-3k)\\psi_1-k\\psi_2=0$ → $\\psi_2=-\\psi_1$ → $\\boldsymbol\\psi_2=\\begin{bmatrix}1\\\\-1\\end{bmatrix}$（反相）。\n7. 只用第一列就夠：因為行列式為 0，第二列一定與第一列給出同一個比例（6.3）。\n\n### 6.5 為什麼模態向量質量正交\n1. 兩個模態各自滿足 $\\mathbf K\\boldsymbol\\psi_r=\\omega_r^2\\mathbf M\\boldsymbol\\psi_r$、$\\mathbf K\\boldsymbol\\psi_s=\\omega_s^2\\mathbf M\\boldsymbol\\psi_s$。\n2. 第一式左邊乘 $\\boldsymbol\\psi_s^T$：$\\boldsymbol\\psi_s^T\\mathbf K\\boldsymbol\\psi_r=\\omega_r^2\\,\\boldsymbol\\psi_s^T\\mathbf M\\boldsymbol\\psi_r$。\n3. 第二式左邊乘 $\\boldsymbol\\psi_r^T$：$\\boldsymbol\\psi_r^T\\mathbf K\\boldsymbol\\psi_s=\\omega_s^2\\,\\boldsymbol\\psi_r^T\\mathbf M\\boldsymbol\\psi_s$。\n4. $\\mathbf K$、$\\mathbf M$ 對稱，所以 $\\boldsymbol\\psi_s^T\\mathbf K\\boldsymbol\\psi_r=\\boldsymbol\\psi_r^T\\mathbf K\\boldsymbol\\psi_s$（一個數轉置還是自己），$\\mathbf M$ 也一樣。\n5. 2、3 兩式相減：$0=(\\omega_r^2-\\omega_s^2)\\,\\boldsymbol\\psi_r^T\\mathbf M\\boldsymbol\\psi_s$。\n6. 兩頻率不同，所以 $\\boldsymbol\\psi_r^T\\mathbf M\\boldsymbol\\psi_s=0$，再代回 3 得 $\\boldsymbol\\psi_r^T\\mathbf K\\boldsymbol\\psi_s=0$。\n7. 本例檢查：$\\boldsymbol\\psi_1^T\\mathbf M\\boldsymbol\\psi_2=m(1\\cdot1+1\\cdot(-1))=0$，相符。\n\n### 6.6 正交性有什麼用（預告第 7 週）\n用模態座標 $\\mathbf x=q_1\\boldsymbol\\psi_1+q_2\\boldsymbol\\psi_2$ 代入 $\\mathbf M\\ddot{\\mathbf x}+\\mathbf K\\mathbf x=\\mathbf 0$，左乘 $\\boldsymbol\\psi_r^T$，交叉項因正交性全部消失，剩下 $m_r\\ddot q_r+k_r q_r=0$——兩條**互不相關**的單自由度方程式（解耦）。詳見 多自由度系統 與 模態振型。",
"7": "- **對稱的 $\\mathbf M$、$\\mathbf K$：** 正交性（6.5）需要對稱。一般被動結構成立；有陀螺效應（高速旋轉主軸）或某些回授控制時，方程式會多出非對稱項，這個結論不直接適用。\n- **無阻尼才是實數特徵值問題：** 本筆記 $\\mathbf C=\\mathbf 0$。有阻尼時，只有在**比例阻尼**（例如 $\\mathbf C=\\alpha\\mathbf M+\\beta\\mathbf K$，或更一般地 $\\mathbf C$ 能被無阻尼模態向量同時對角化）下，無阻尼模態向量才仍能把方程式解耦；$\\mathbf C=\\alpha\\mathbf M+\\beta\\mathbf K$ 只是常用的充分條件；若 $\\boldsymbol\\Phi^T\\mathbf C\\boldsymbol\\Phi$ 有非對角項（非比例阻尼），無阻尼模態座標中的方程式仍互相耦合，一般要改用狀態空間法求系統極點，模態向量通常變成複數（`5-General Damped Systems.pdf`，第 7 週以後）。\n- **振型只有比例：** $\\boldsymbol\\psi$ 乘任何非零常數仍是特徵向量（講義 p.16「$X_1$ is arbitrary (depends on scaling method)」）。所以模態質量 $m_r$、模態剛性 $k_r$ 的數值會隨縮放改變，但比值 $k_r/m_r=\\omega_r^2$ 不變。\n- **頻率相同（重根）時**，6.5 第 6 步不能除，需另外選正交的向量（對稱結構常見，本課程暫不處理）。\n- **集中質量模型：** 把連續結構簡化成幾個質點，只對低階模態準確。",
"8": "**例：** 牆–$k$–$m_1$–$k$–$m_2$–$k$–牆，$m_1=m_2=2$ kg、$k=800$ N/m。求自然頻率（rad/s 與 Hz）與模態振型，並驗證質量正交。\n\n**解：**（數值用 Python 與 `numpy.linalg` 驗算）\n1. 寫矩陣（6.1 第 5 步）：\n$$\\mathbf M=\\begin{bmatrix}2&0\\\\0&2\\end{bmatrix}\\text{ kg},\\qquad \\mathbf K=\\begin{bmatrix}1600&-800\\\\-800&1600\\end{bmatrix}\\text{ N/m}$$\n2. $\\mathbf K-\\omega^2\\mathbf M=\\begin{bmatrix}1600-2\\omega^2&-800\\\\-800&1600-2\\omega^2\\end{bmatrix}$。\n3. 行列式：$(1600-2\\omega^2)^2-800^2=0$ → $1600-2\\omega^2=\\pm800$。\n4. $+800$：$2\\omega^2=800$ → $\\omega_1^2=400$ → $\\omega_1=20$ rad/s → $f_1=20/(2\\pi)=3.183$ Hz。\n5. $-800$：$2\\omega^2=2400$ → $\\omega_2^2=1200$ → $\\omega_2=34.641$ rad/s → $f_2=5.513$ Hz。\n6. 模態 1：第一列 $(1600-800)\\psi_1-800\\psi_2=0$ → $\\psi_2=\\psi_1$ → $\\boldsymbol\\psi_1=[1,\\ 1]^T$。\n7. 模態 2：第一列 $(1600-2400)\\psi_1-800\\psi_2=0$ → $\\psi_2=-\\psi_1$ → $\\boldsymbol\\psi_2=[1,\\ -1]^T$。\n8. 質量正交：$\\boldsymbol\\psi_1^T\\mathbf M\\boldsymbol\\psi_2=2(1)(1)+2(1)(-1)=0$，相符；剛性正交：$\\mathbf K\\boldsymbol\\psi_2=[2400,\\,-2400]^T$，$\\boldsymbol\\psi_1^T\\mathbf K\\boldsymbol\\psi_2=2400-2400=0$，相符。\n9. 模態質量／剛性：$m_1=\\boldsymbol\\psi_1^T\\mathbf M\\boldsymbol\\psi_1=4$、$k_1=\\boldsymbol\\psi_1^T\\mathbf K\\boldsymbol\\psi_1=1600$ → $k_1/m_1=400=\\omega_1^2$，相符；$m_2=4$、$k_2=4800$ → $1200=\\omega_2^2$，相符。\n10. 物理檢查：模態 1 中間彈簧不變形，每個質量只被一條外側彈簧拉，所以 $\\omega_1=\\sqrt{k/m}$，跟單自由度一樣；模態 2 中間彈簧兩端反向，等於每個質量多被 $2k$ 拉，$\\omega_2=\\sqrt{3k/m}$。",
"11": "- **「特徵向量的數字就是振幅」：** 只有比例有意義，$[1,1]$ 與 $[3,3]$ 是同一個振型。\n- **「模態向量一般內積為 0」：** 正交的是 $\\boldsymbol\\psi_r^T\\mathbf M\\boldsymbol\\psi_s=0$（質量加權）。質量不相等時一般內積 $\\boldsymbol\\psi_r^T\\boldsymbol\\psi_s$ 通常不為 0（英文講義 3 p.11–18 的例題得 0.5）。\n- **把特徵值當頻率：** 振動問題的特徵值是 $\\omega^2$（rad²/s²），要開根號得 rad/s，再除以 $2\\pi$ 才是 Hz。講義用 $\\alpha=1/s^2$ 當特徵值時，還要再倒數與開根號。\n- **「有阻尼也一定能解耦」：** 需要比例阻尼等條件（見「成立條件與限制」）。\n- **矩陣乘法可交換：** 一般 $\\mathbf{AB}\\neq\\mathbf{BA}$。",
"14": "- 英文講義 `3-Modal Theory of Multiple Degree of Freedom Systems.pdf` p.7（eigenvalue problem、eigenvector＝mode shape）、p.9–10（characteristic determinant 與 characteristic equation）、p.11–18（2DOF 例題：$M_1=5$、$M_2=10$、$K_1=K_2=2$、$K_3=4$，$\\omega_1=\\sqrt{2/5}$、$\\omega_2=1$ rad/s，$\\boldsymbol\\psi_1=[1,1]^T$、$\\boldsymbol\\psi_2=[1,-1/2]^T$）。\n- 中譯版 `ModalTheory-3-多自由度系統模態理論_中譯.pdf` 相同頁碼 p.7–18。\n- 一般阻尼系統：`5-General Damped Systems.pdf`（頁碼待第 7 週以後對照）。\n- S. S. Rao, *Mechanical Vibrations*, 6th ed., Pearson, 2017（多自由度系統、正交性）\n- 線性代數入門：G. Strang, *Introduction to Linear Algebra*\n- 「計算範例」的例題、知識庫筆記第 12 節（學習站未收）練習 2、5：本筆記自行設計，數值與圖（模擬，公式計算）。"
},
"noteName": "矩陣與特徵值特徵向量"
},
{
"n": 2,
"title": "多自由度系統",
"sim": {
"kind": "embed",
"tab": "modes"
},
"goal": "",
"sec": {
"1": "- **主軸頭 + 立柱**、**車身 + 車輪**、**刀把 + 刀具**：兩塊質量用有彈性的東西連在一起，敲一下，兩塊都會動，而且波形不是單純的正弦，看起來「亂亂的」。\n- 對它的頻譜一看，會有**兩根峰**——兩個自然頻率（講義 `4-振動基本原理與量測介紹113-1.pdf` p.12「複合的反應」、p.13 MDOF 有多個峰）。\n- 真實機台有無限多個自由度（連續體），講義 p.14「真實世界的反應」頻譜上有一串峰；但工程上常只取感興趣頻段內的幾個模態，所以先學 2 自由度。",
"2": "![2 自由度質量彈簧系統示意與矩陣形式](assets/ch07/1283c42d5c.png)\n看什麼：左邊牆–$K_1$–$M_1$–$K_2$–$M_2$–$K_3$–牆（英文講義 3 p.11 的例子）。每個質量各寫一條方程式；把兩條排成矩陣後，$[M]$ 只有對角線（各自的質量），$[K]$ 的非對角線 $-K_2$ 就是「中間那根彈簧把兩個質量綁在一起」。\n\n![特徵行列式 det(K−ω²M) 對 ω 的曲線](assets/ch07/1278c53230.png)\n看什麼：曲線穿過 0 的地方只有兩個：$\\omega_1=0.6325$ rad/s、$\\omega_2=1.0000$ rad/s——2 自由度就有 2 個自然頻率。\n\n![只拉 M1 放手：兩個質量的響應是兩個模態的疊加](assets/ch07/76de96d3c2.png)\n看什麼：黑線（總響應）不是單一正弦；虛線（模態 1，慢）和點線（模態 2，快）各自是乾淨的正弦，相加剛好是黑線。下圖 $x_2$ 裡兩個模態的貢獻方向相反（模態 2 的振型是 $\\{1,-0.5\\}$）。",
"3": "- **自由度（DOF）**：描述系統位置需要幾個獨立的數字。兩塊只能左右動的質量 → 2 個（$x_1$、$x_2$）。\n- 每塊質量都受「相鄰彈簧」的力，而彈簧力取決於**兩端的相對位移**——所以 $M_1$ 的方程式裡會出現 $x_2$，兩條方程式**耦合**在一起，不能各算各的。\n- 矩陣只是把多條方程式**排整齊**的寫法：$[M]$ 放質量、$[K]$ 放剛性、$[C]$ 放阻尼，每一列是一個質量的力平衡。\n- 有幾個自由度就有幾個自然頻率；在每個自然頻率，所有質量用**固定的比例**一起振，這個比例叫**模態振型**（下一頁詳細講）。任意的自由振動都是這幾種「純模態運動」的疊加。",
"4": "兩條運動方程式（英文講義 `3-Modal Theory of Multiple Degree of Freedom Systems.pdf` p.4）：\n$$\\begin{cases}M_1\\ddot x_1+(C_1+C_2)\\dot x_1-C_2\\dot x_2+(K_1+K_2)x_1-K_2x_2=f_1\\\\ M_2\\ddot x_2+(C_2+C_3)\\dot x_2-C_2\\dot x_1+(K_2+K_3)x_2-K_2x_1=f_2\\end{cases}$$\n矩陣形式：\n$$\\begin{bmatrix}M_1&0\\\\0&M_2\\end{bmatrix}\\begin{Bmatrix}\\ddot x_1\\\\\\ddot x_2\\end{Bmatrix}+\\begin{bmatrix}C_1+C_2&-C_2\\\\-C_2&C_2+C_3\\end{bmatrix}\\begin{Bmatrix}\\dot x_1\\\\\\dot x_2\\end{Bmatrix}+\\begin{bmatrix}K_1+K_2&-K_2\\\\-K_2&K_2+K_3\\end{bmatrix}\\begin{Bmatrix}x_1\\\\x_2\\end{Bmatrix}=\\begin{Bmatrix}f_1\\\\f_2\\end{Bmatrix}$$\n$$\\Rightarrow\\ [M]\\{\\ddot x\\}+[C]\\{\\dot x\\}+[K]\\{x\\}=\\{f\\}$$\n無阻尼特徵值問題（講義 p.6–9）：\n$$\\left(s^2[M]+[K]\\right)\\{X\\}=\\{0\\},\\qquad s=\\pm j\\omega\\ \\Rightarrow\\ \\left([K]-\\omega^2[M]\\right)\\{X\\}=\\{0\\},\\qquad \\det\\left([K]-\\omega^2[M]\\right)=0$$",
"5": "| 符號 | 意義 | 單位 |\n|---|---|---|\n| $N$ | 自由度數 | — |\n| $\\{x\\}$ | 位移向量 $\\{x_1,x_2\\}^T$ | m |\n| $[M]$ | 質量矩陣（$N\\times N$） | kg |\n| $[C]$ | 阻尼矩陣 | N·s/m |\n| $[K]$ | 剛性矩陣 | N/m |\n| $\\{f\\}$ | 外力向量 | N |\n| $\\omega_r$ | 第 $r$ 個無阻尼自然頻率（講義在 MDOF 章用 $\\omega_r$） | rad/s |\n| $\\{X\\}$、$\\{\\psi_r\\}$ | 振幅向量、第 $r$ 個模態向量 | m（只有比例有意義） |\n| $\\det$ | 行列式 | — |",
"6": "**6.1 自由體圖（以英文講義 3 p.11 為例，$C=0$）。** 向右為正。\n- $M_1$：左彈簧 $K_1$ 伸長 $x_1$，拉力向左 $-K_1x_1$；中間彈簧 $K_2$ 伸長 $(x_2-x_1)$，把 $M_1$ 往右拉 $+K_2(x_2-x_1)$。牛頓：$M_1\\ddot x_1=-K_1x_1+K_2(x_2-x_1)$ → $M_1\\ddot x_1+(K_1+K_2)x_1-K_2x_2=0$。\n- $M_2$：中間彈簧把 $M_2$ 往左拉 $-K_2(x_2-x_1)$；右彈簧 $K_3$ 被壓縮 $x_2$，推力向左 $-K_3x_2$。牛頓：$M_2\\ddot x_2=-K_2(x_2-x_1)-K_3x_2$ → $M_2\\ddot x_2-K_2x_1+(K_2+K_3)x_2=0$。\n- 代入 $M_1=5$、$M_2=10$、$K_1=K_2=2$、$K_3=4$：$5\\ddot x_1+4x_1-2x_2=0$，$10\\ddot x_2-2x_1+6x_2=0$（講義 p.12）。\n\n**6.2 排成矩陣。** 第一列係數 $(4,-2)$、第二列 $(-2,6)$：$[K]=\\begin{bmatrix}4&-2\\\\-2&6\\end{bmatrix}$，$[M]=\\begin{bmatrix}5&0\\\\0&10\\end{bmatrix}$。檢查：$[K]$ 對稱（$K_{12}=K_{21}$，作用力與反作用力），對角線為正。\n\n**6.3 假設「同步運動」。** 猜所有質量用同一個頻率、固定比例振：$\\{x\\}=\\{X\\}\\cos\\omega t$。則 $\\{\\ddot x\\}=-\\omega^2\\{X\\}\\cos\\omega t$，代入 $[M]\\{\\ddot x\\}+[K]\\{x\\}=0$：$([K]-\\omega^2[M])\\{X\\}\\cos\\omega t=0$。對所有 $t$ 成立 → $([K]-\\omega^2[M])\\{X\\}=\\{0\\}$。（講義寫成 $(s^2[M]+[K])\\{X\\}=0$，$s=\\pm j\\omega$，是同一件事。）\n\n**6.4 為什麼要行列式為零。** $\\{X\\}=\\{0\\}$ 永遠是解，但代表「不動」。要有非零的 $\\{X\\}$，矩陣 $([K]-\\omega^2[M])$ 必須「不可逆」，也就是行列式為零（矩陣與特徵值特徵向量 6.3）。\n\n**6.5 展開。** $\\det\\begin{bmatrix}4-5\\omega^2&-2\\\\-2&6-10\\omega^2\\end{bmatrix}=(4-5\\omega^2)(6-10\\omega^2)-(-2)(-2)$\n$=24-40\\omega^2-30\\omega^2+50\\omega^4-4=50\\omega^4-70\\omega^2+20=0$。\n令 $u=\\omega^2$：$50u^2-70u+20=0$ → $5u^2-7u+2=0$ → $u=\\dfrac{7\\pm\\sqrt{49-40}}{10}=\\dfrac{7\\pm3}{10}$ → $u=0.4$ 或 $1.0$。\n所以 $\\omega_1=\\sqrt{0.4}=0.6325$ rad/s，$\\omega_2=1$ rad/s（講義 p.14–15 以 $\\alpha=1/s^2$ 得 $\\alpha=-5/2,-1$，換算後相同）。\n\n**6.6 模態向量（預告）。** 把 $\\omega_1^2=0.4$ 代回第一列：$(4-2)X_1-2X_2=0$ → $X_2=X_1$ → $\\{\\psi_1\\}=\\{1,1\\}$；$\\omega_2^2=1$：$(4-5)X_1-2X_2=0$ → $X_2=-X_1/2$ → $\\{\\psi_2\\}=\\{1,-0.5\\}$（講義 p.16–18）。\n\n**6.7 自由響應 = 模態疊加。** 一般解 $\\{x\\}=c_1\\{\\psi_1\\}\\cos\\omega_1t+c_2\\{\\psi_2\\}\\cos\\omega_2t$（初速為零時）。初始 $\\{x(0)\\}=\\{1,0\\}$：$c_1+c_2=1$、$c_1-0.5c_2=0$ → $c_2=2/3$、$c_1=1/3$。這就是第三張圖的虛線與點線（腳本以 RK4 直接積分比對，誤差 $<10^{-6}$）。",
"7": "- **線性、小振動**：彈簧力與相對位移成正比；矩陣元素是常數。\n- **集中質量模型**：把連續結構切成有限個質量點；點數越多越接近真實，但高階模態永遠只是近似（有限元素法就是這個想法的延伸）。\n- **對稱矩陣**：用絕對座標、被動彈簧與阻尼時 $[M]$、$[K]$（以及 $[C]$）對稱；陀螺效應（高速主軸）、主動控制會破壞對稱性，本頁方法要修改。\n- **無阻尼才能直接用 $\\det([K]-\\omega^2[M])=0$**。有阻尼時要用 $\\det(s^2[M]+s[C]+[K])=0$，根是複數 $\\lambda_r=\\sigma_r+j\\omega_{dr}$（虛部是有阻尼自然頻率 $\\omega_{dr}=\\omega_r\\sqrt{1-\\zeta_r^2}$）；能不能用實數模態解耦，取決於是否為比例阻尼（見 模態振型 第 7 節）。\n- 自然頻率的個數 = 自由度數；剛體模態（沒有接地彈簧時）會出現 $\\omega=0$。",
"8": "（數值已用 Python 驗算）\n\n**例（英文講義 3 p.11–18）** $M_1=5$ kg、$M_2=10$ kg、$K_1=K_2=2$ N/m、$K_3=4$ N/m，無阻尼。\n1. $[M]=\\mathrm{diag}(5,10)$，$[K]=\\begin{bmatrix}4&-2\\\\-2&6\\end{bmatrix}$。\n2. 特徵方程式 $50\\omega^4-70\\omega^2+20=0$ → $\\omega^2=0.4,\\ 1$。\n3. $\\omega_1=0.63246$ rad/s（$f_1=0.10066$ Hz），$\\omega_2=1.0$ rad/s（$f_2=0.15915$ Hz）。\n4. $\\{\\psi_1\\}=\\{1,1\\}^T$（同相），$\\{\\psi_2\\}=\\{1,-0.5\\}^T$（反相）。\n5. 只拉 $M_1$ 1 m 放手：$c_1=1/3$、$c_2=2/3$，$x_1(t)=\\frac13\\cos0.6325t+\\frac23\\cos t$，$x_2(t)=\\frac13\\cos0.6325t-\\frac13\\cos t$。",
"11": "- **剛性矩陣非對角線符號寫成正的。** 中間彈簧的耦合項是 $-K_2$。\n- **對角線只寫自己的彈簧。** $K_{11}=K_1+K_2$：$M_1$ 動時，連到它的**所有**彈簧都會被拉。\n- **以為每個質量有自己的自然頻率。** 自然頻率屬於整個系統；$M_1$、$M_2$ 都同時含有 $\\omega_1$ 與 $\\omega_2$ 兩個成分。\n- **把 $\\omega^2$ 的解直接當 $\\omega$。** 解出的是 $u=\\omega^2$，要再開根號；別忘了 rad/s 換 Hz 再除以 $2\\pi$。\n- **矩陣乘法順序寫反。** $[M]\\{\\ddot x\\}$ 是矩陣乘向量，不能寫成 $\\{\\ddot x\\}[M]$。",
"14": "- 2DOF 運動方程式與矩陣形式 p.3–5；同步解與特徵值問題 p.6–8；特徵行列式 p.9–10；2DOF 例題（$M_1=5$、$M_2=10$、$K_1=K_2=2$、$K_3=4$）p.11–18：`3-Modal Theory of Multiple Degree of Freedom Systems.pdf`。\n- 中譯版：`ModalTheory-3-多自由度系統模態理論_中譯.pdf`。\n- 轉移函數矩陣、$H_{pq}$ 的量測意義：`4-Frequency Response Function Developmen.pdf` p.4–12。\n- 複合的反應、SDOF 與 MDOF 反應、真實世界的反應：`4-振動基本原理與量測介紹113-1.pdf` p.12–14。\n- 課程網站筆記：第 4 章（MDOF 模態理論總覽）、第 5 章（2DOF 完整範例）\n- D. J. Inman, *Engineering Vibration*, 4th ed., Pearson, 2014（多自由度章）\n- 圖：產生腳本（numpy 特徵值、行列式多項式、模態疊加與 RK4 比對的 assert）"
},
"noteName": "多自由度系統"
},
{
"n": 3,
"title": "模態振型",
"sim": {
"kind": "calc",
"inputs": [
{
"k": "al",
"label": "α（質量比例）",
"unit": "1/s",
"min": 0,
"max": 0.5,
"step": 0.01,
"val": 0
},
{
"k": "be",
"label": "β（剛性比例）",
"unit": "s",
"min": 0,
"max": 0.5,
"step": 0.01,
"val": 0.5
}
],
"outputs": [
{
"label": "ω₁ = √0.4",
"unit": "rad/s",
"expr": "sqrt(0.4)"
},
{
"label": "ω₂",
"unit": "rad/s",
"expr": "1"
},
{
"label": "模態 1：2ζ₁ω₁ = α + βω₁²",
"unit": "1/s",
"expr": "al+be*0.4"
},
{
"label": "模態 2：2ζ₂ω₂ = α + βω₂²",
"unit": "1/s",
"expr": "al+be*1"
},
{
"label": "ζ₁",
"unit": "%",
"expr": "100*(al+be*0.4)/(2*sqrt(0.4))"
},
{
"label": "ζ₂",
"unit": "%",
"expr": "100*(al+be)/2"
}
],
"cap": "講義 3 的 2DOF（$M_1=5$、$M_2=10$ kg，$K_1=K_2=2$、$K_3=4$ N/m）加上比例阻尼 $[C]=\\alpha[M]+\\beta[K]$。用單位模態質量的振型轉換後，每個模態是獨立的 SDOF：$2\\zeta_r\\omega_r=\\alpha+\\beta\\omega_r^2$。$\\alpha$ 對低頻模態影響大，$\\beta$ 對高頻模態影響大。"
},
"goal": "",
"sec": {
"1": "- 吉他弦：彈一下，弦上有些點（節點）幾乎不動、有些點振得最大；輕觸弦長 1/2 處再彈，會聽到高八度的泛音——你「選出」了第二個振動型態。\n- 兩質量彈簧（多自由度系統）：在低的自然頻率推它，兩塊**同方向**一起動；在高的自然頻率推，兩塊**反方向**動。\n- 機台模態測試：在一塊板上敲很多點，畫出來會看到每個共振頻率對應一個「變形的樣子」（彎曲、扭轉……），這些樣子就是**模態振型**。",
"2": "![2DOF 兩個模態振型動畫：上為同相、下為反相](assets/ch07/5856397227.gif)\n看什麼：上（模態 1，$\\omega_1=0.6325$ rad/s）兩塊永遠同方向、同振幅，中間彈簧 $K_2$ 長度不變；下（模態 2，$\\omega_2=1$ rad/s）兩塊永遠反方向，M2 振幅只有 M1 的一半，中間彈簧被大幅拉壓。在單一模態中，所有點**同時**到達最大、**同時**經過平衡點——只有比例，沒有時間差（實模態）。\n\n![模態振型圖與加權正交的數值](assets/ch07/7d90e6706f.png)\n看什麼：左兩張是振型（X1 正規化為 1）；右邊用單位模態質量正規化後，$\\psi^T[M]\\psi$ 是單位矩陣、$\\psi^T[K]\\psi=\\mathrm{diag}(0.4,1)$，非對角線都是 0。但**不加權**的點積 $\\{1,1\\}\\cdot\\{1,-0.5\\}=0.5\\neq0$：模態向量一般不是幾何上的垂直。\n\n![解耦成立條件：比例阻尼可以、非比例阻尼不行](assets/ch07/e3285a83d0.png)\n看什麼：上圖比例阻尼 $[C]=0.5[K]$（英文講義 5 p.19）：「用實模態拆成兩個 SDOF 再加回來」和「直接解完整方程式」兩條線完全重合（誤差 $5\\times10^{-12}$ m）。下圖非比例阻尼（講義 5 p.41 的系統）：$\\psi^T[C]\\psi$ 的非對角線是 0.141，硬拆成兩個 SDOF 會算錯，最大誤差 0.09 m。",
"3": "- **模態振型**：在某一個自然頻率振動時，各點振幅的**比例**與**方向**（同相或反相）。它只說「長什麼樣」，不說「振多大」——真正多大看外力與初始條件（講義 3 p.8）。\n- **正規化**：既然只有比例有意義，就自己挑一個尺度。常見兩種：令某一點 = 1；或令「模態質量 = 1」（單位模態質量）。\n- **加權正交**：兩個不同模態「互不干擾」的數學說法——用質量矩陣（或剛性矩陣）當權重做內積會等於 0。這保證「只激起模態 1 時，模態 2 不會被帶起來」（在無阻尼或比例阻尼下）。\n- **模態座標解耦**：把原本「你拉我、我拉你」的耦合方程式，換一組座標 $q_1$、$q_2$（每個模態振多少），就變成彼此獨立的 SDOF，各自用第 5–6 週的方法解，最後再組合回來。這就是「模態分析」的核心。\n- **但要小心**：阻尼矩陣 $[C]$ 也必須被同一組模態向量「對角化」，才真的獨立。只有**無阻尼**或**比例阻尼**保證做得到；一般阻尼做不到，要用複數模態或狀態空間方法。",
"4": "特徵值問題與模態向量（英文講義 `3-Modal Theory of MDOF` p.6–7、p.19）：\n$$\\left([K]-\\omega_r^2[M]\\right)\\{\\psi_r\\}=\\{0\\}$$\n加權正交性（$r\\neq s$，講義 p.22）與模態質量、模態剛性（p.24）：\n$$\\{\\psi_r\\}^T[M]\\{\\psi_s\\}=0,\\quad \\{\\psi_r\\}^T[K]\\{\\psi_s\\}=0;\\qquad \\{\\psi_r\\}^T[M]\\{\\psi_r\\}=M_r,\\quad \\{\\psi_r\\}^T[K]\\{\\psi_r\\}=K_r=\\omega_r^2M_r$$\n模態矩陣與座標轉換（p.36–37）：\n$$[\\psi]=\\big[\\{\\psi_1\\}\\ \\{\\psi_2\\}\\ \\cdots\\big],\\qquad \\{x\\}=[\\psi]\\{q\\},\\qquad [\\psi]^T[M][\\psi]=\\lceil M_r\\rfloor,\\quad [\\psi]^T[K][\\psi]=\\lceil K_r\\rfloor$$\n$$M_r\\ddot q_r+K_rq_r=\\{\\psi_r\\}^T\\{f\\}=f_r'\\qquad(\\text{單位模態質量時 }\\ddot q_r+\\omega_r^2q_r=f_r')$$\n**有阻尼時的解耦條件**（英文講義 `5-General Damped Systems.pdf` p.3–4、p.14–18；`3-Modal Theory of MDOF` p.51）：\n$$\\text{比例阻尼 }[C]=\\alpha[M]+\\beta[K]\\ \\Rightarrow\\ [\\psi]^T[C][\\psi]=\\alpha\\lceil M_r\\rfloor+\\beta\\lceil K_r\\rfloor\\ (\\text{對角}),\\quad M_r\\ddot q_r+C_r\\dot q_r+K_rq_r=f_r'$$\n$$\\text{單位模態質量時：}\\ 2\\zeta_r\\omega_r=\\alpha+\\beta\\omega_r^2\\ \\Rightarrow\\ \\zeta_r=\\frac{\\alpha}{2\\omega_r}+\\frac{\\beta\\omega_r}{2}$$\n非比例阻尼：$[\\psi]^T[C][\\psi]$ 有非對角項 → 實模態無法解耦，要求**複數**模態：講義 5 p.4–13 的做法是改寫成 $2N$ 維狀態空間；也可直接解 $N$ 維二次特徵值問題 $(\\lambda^2[M]+\\lambda[C]+[K])\\{v\\}=0$，兩者等價。",
"5": "| 符號 | 意義 | 單位 |\n|---|---|---|\n| $\\{\\psi_r\\}$ | 第 $r$ 個模態向量（振型） | 依正規化而定（單位模態質量時 kg$^{-1/2}$） |\n| $[\\psi]$ | 模態矩陣（各欄是模態向量） | 同上 |\n| $\\{q\\}$ | 模態（主）座標 | 依正規化而定 |\n| $M_r$、$K_r$、$C_r$ | 模態質量、模態剛性、模態阻尼 | 依正規化而定 |\n| $\\omega_r$ | 第 $r$ 個無阻尼自然頻率 | rad/s |\n| $\\zeta_r$ | 第 $r$ 個模態阻尼比 | 無因次 |\n| $\\alpha$、$\\beta$ | 比例阻尼係數（質量比例、剛性比例） | 1/s、s |\n| $\\lceil\\ \\rfloor$ | 對角矩陣 | — |\n| $\\lambda_r=\\sigma_r+j\\omega_{dr}$，$\\sigma_r=-\\zeta_r\\omega_r$，$\\omega_{dr}=\\omega_r\\sqrt{1-\\zeta_r^2}$ | 有阻尼時的複數極點（虛部是有阻尼自然頻率） | rad/s |",
"6": "**6.1 求模態向量（講義 3 p.16–18）。** 把 $\\omega_1^2=0.4$ 代入 $([K]-\\omega^2[M])\\{X\\}=0$：\n$\\begin{bmatrix}4-2&-2\\\\-2&6-4\\end{bmatrix}\\begin{Bmatrix}X_1\\\\X_2\\end{Bmatrix}=\\begin{bmatrix}2&-2\\\\-2&2\\end{bmatrix}\\begin{Bmatrix}X_1\\\\X_2\\end{Bmatrix}=0$ → 兩列其實是同一條式子 $X_1=X_2$（行列式為零，秩少 1，講義 p.7）→ $\\{\\psi_1\\}=\\{1,1\\}^T$。\n$\\omega_2^2=1$：$\\begin{bmatrix}-1&-2\\\\-2&-4\\end{bmatrix}\\{X\\}=0$ → $X_2=-X_1/2$ → $\\{\\psi_2\\}=\\{1,-0.5\\}^T$。\n\n**6.2 為什麼會正交（講義 p.19–22）。**\n1. 模態 $r$：$\\omega_r^2[M]\\{\\psi_r\\}=[K]\\{\\psi_r\\}$。左乘 $\\{\\psi_s\\}^T$：$\\omega_r^2\\psi_s^TM\\psi_r=\\psi_s^TK\\psi_r$ …(1)\n2. 模態 $s$：$\\omega_s^2[M]\\{\\psi_s\\}=[K]\\{\\psi_s\\}$。左乘 $\\{\\psi_r\\}^T$：$\\omega_s^2\\psi_r^TM\\psi_s=\\psi_r^TK\\psi_s$ …(2)\n3. $[M]$、$[K]$ 對稱，所以 $\\psi_s^TM\\psi_r=\\psi_r^TM\\psi_s$（一個數字轉置還是自己），$K$ 也一樣。\n4. (1) − (2)：$(\\omega_r^2-\\omega_s^2)\\,\\psi_r^TM\\psi_s=0$。兩個頻率不同 → $\\psi_r^TM\\psi_s=0$；再代回 (2) → $\\psi_r^TK\\psi_s=0$。\n5. **數字檢查：** $\\{1,1\\}\\begin{bmatrix}5&0\\\\0&10\\end{bmatrix}\\begin{Bmatrix}1\\\\-0.5\\end{Bmatrix}=5\\times1+10\\times(-0.5)=0$，相符；$\\{1,1\\}\\begin{bmatrix}4&-2\\\\-2&6\\end{bmatrix}\\begin{Bmatrix}1\\\\-0.5\\end{Bmatrix}=\\{1,1\\}\\begin{Bmatrix}5\\\\-5\\end{Bmatrix}=0$，相符。\n\n**6.3 單位模態質量正規化（講義 p.25–30）。** 設 $\\{\\psi_1\\}=X\\{1,1\\}$，要 $\\psi_1^TM\\psi_1=1$：$5X^2+10X^2=15X^2=1$ → $X=1/\\sqrt{15}$。$\\{\\psi_2\\}=X\\{1,-\\tfrac12\\}$：$5X^2+10\\cdot\\tfrac14X^2=7.5X^2=1$ → $X=\\sqrt{2/15}$。\n$$[\\psi]=\\begin{bmatrix}1/\\sqrt{15}&\\sqrt{2/15}\\\\1/\\sqrt{15}&-\\tfrac12\\sqrt{2/15}\\end{bmatrix}=\\begin{bmatrix}0.2582&0.3651\\\\0.2582&-0.1826\\end{bmatrix}$$\n此時 $M_r=1$、$K_r=\\omega_r^2$：$[\\psi]^T[K][\\psi]=\\mathrm{diag}(0.4,1)$（講義 p.44）。\n\n**6.4 座標轉換解耦（講義 p.36–45）。**\n1. 代 $\\{x\\}=[\\psi]\\{q\\}$ 進 $[M]\\{\\ddot x\\}+[K]\\{x\\}=\\{f\\}$：$[M][\\psi]\\{\\ddot q\\}+[K][\\psi]\\{q\\}=\\{f\\}$。\n2. 左乘 $[\\psi]^T$：$[\\psi]^T[M][\\psi]\\{\\ddot q\\}+[\\psi]^T[K][\\psi]\\{q\\}=[\\psi]^T\\{f\\}$。\n3. 用正交性：第一項變 $I$、第二項變 $\\mathrm{diag}(0.4,1)$ → $\\ddot q_1+0.4q_1=f_1'$、$\\ddot q_2+q_2=f_2'$——**兩條獨立的 SDOF**。\n4. 解完 $q_1$、$q_2$ 再組回：$x_1=0.2582q_1+0.3651q_2$，$x_2=0.2582q_1-0.1826q_2$（講義 p.47）。\n\n**6.5 加入阻尼：什麼時候還能解耦？**\n1. 有阻尼：$[\\psi]^T[M][\\psi]\\{\\ddot q\\}+[\\psi]^T[C][\\psi]\\{\\dot q\\}+[\\psi]^T[K][\\psi]\\{q\\}=[\\psi]^T\\{f\\}$。$[M]$、$[K]$ 那兩項一定對角；**關鍵是中間的 $[\\psi]^T[C][\\psi]$**。\n2. 若 $[C]=\\alpha[M]+\\beta[K]$：$[\\psi]^T[C][\\psi]=\\alpha[\\psi]^T[M][\\psi]+\\beta[\\psi]^T[K][\\psi]=\\alpha I+\\beta\\,\\mathrm{diag}(\\omega_r^2)$，**仍是對角** → 每個模態是獨立的有阻尼 SDOF：$\\ddot q_r+(\\alpha+\\beta\\omega_r^2)\\dot q_r+\\omega_r^2q_r=f_r'$。對照 SDOF 標準式 $\\ddot q+2\\zeta\\omega\\dot q+\\omega^2q$ → $2\\zeta_r\\omega_r=\\alpha+\\beta\\omega_r^2$。\n3. 講義 5 p.19–22 的例子 $[C]=\\begin{bmatrix}2&-1\\\\-1&3\\end{bmatrix}=\\tfrac12[K]$（$\\alpha=0$、$\\beta=0.5$）：$[\\psi]^T[C][\\psi]=\\mathrm{diag}(0.2,0.5)$ → $\\zeta_1=0.2/(2\\times0.6325)=0.1581$、$\\zeta_2=0.5/2=0.25$；極點 $\\lambda_1=-0.1+j\\sqrt{39}/10$、$\\lambda_2=-0.25+j\\sqrt{15}/4$（講義 p.24）。模態向量與無阻尼時**完全相同、而且是實數**（講義 p.28）。\n4. 若 $[C]$ 不是這種形式（例如講義 5 p.41 的系統，由轉移函數分子反推 $[C]=\\begin{bmatrix}6&-4\\\\-4&5\\end{bmatrix}$）：$[\\psi]^T[C][\\psi]=\\begin{bmatrix}0.2&0.1414\\\\0.1414&1.5\\end{bmatrix}$，**非對角項不為零** → $\\dot q_2$ 出現在 $q_1$ 的方程式裡，仍然耦合。此時：\n   - 講義 5 p.3–4：用來對角化 $[M]$、$[K]$ 的座標轉換**不會**對角化 $[C]$；\n   - 要把方程式改寫成 $2N$ 維狀態空間 $[A]\\{\\dot y\\}+[B]\\{y\\}=\\{f'\\}$，其特徵向量是**複數**（講義 p.5–12），模態向量各點之間有不是 0° 或 180° 的相位差（p.45–48，複數模態）。\n   - 本筆記腳本驗算：此 $[C]$ 的狀態空間極點為 $-0.095363\\pm j0.629494$、$-0.754637\\pm j0.645994$，與講義 p.42 列出的 $\\lambda_1$ 相符；$\\lambda_2$ 與講義的 $-0.754635\\pm j0.645996$ 在小數第 6 位不同，屬四捨五入差。",
"7": "**實模態解耦（$\\{x\\}=[\\psi]\\{q\\}$、$[\\psi]$ 為實數）的成立條件：**\n1. **系統線性、時不變**，$[M]$、$[K]$（與 $[C]$）為常數**對稱**矩陣（講義 3 p.20 推導正交性時用到對稱）。陀螺效應、主動控制、轉子動力學的不對稱項會破壞此性質。\n2. **無阻尼**（$[C]=0$）——講義 3 第 1–5 節的情形；或\n3. **比例阻尼** $[C]=\\alpha[M]+\\beta[K]$（講義 3 p.51；講義 5 p.14–18）。講義 3 p.51 也提到，滿足某些更一般的數學關係（使 $[\\psi]^T[C][\\psi]$ 仍為對角）也算比例阻尼。\n4. **一般（非比例）阻尼不能用實模態解耦**：$[\\psi]^T[C][\\psi]$ 非對角，要用狀態空間的複數模態（講義 5 p.3–13）。若阻尼很輕、模態頻率又分得很開，工程上常**近似**地丟掉非對角項（模態阻尼假設），但那是近似，要知道誤差來源——本頁第三張圖的下半部就是丟掉後的誤差。\n5. 重根（兩個模態頻率相同）時，模態向量不唯一，但仍可選成彼此正交（講義 3 p.23）。\n\n**其他限制：**\n- 模態向量的**大小是任意的**，只有比例唯一；模態質量、模態剛性的數值也隨正規化方式改變（講義 3 p.24、p.38、p.47–48）。比較兩組模態時要用同一種正規化。\n- 實驗量到的模態幾乎都「接近實數」但帶一點相位（講義 5 p.49）；看到明顯非 0°／180° 的相位，代表非比例阻尼或量測問題。",
"8": "（數值已用 Python 驗算）\n\n**例 1（講義 3 的 2DOF，單位模態質量）**\n1. $\\{\\psi_1\\}=\\{0.258199,0.258199\\}^T$、$\\{\\psi_2\\}=\\{0.365148,-0.182574\\}^T$。\n2. $[\\psi]^T[M][\\psi]=I$；$[\\psi]^T[K][\\psi]=\\mathrm{diag}(0.4,1.0)$。\n3. 解耦方程式 $\\ddot q_1+0.4q_1=f_1'$、$\\ddot q_2+q_2=f_2'$（講義 p.45）。\n\n**例 2（比例阻尼，講義 5 p.19–24）** $[C]=0.5[K]$。\n1. $[\\psi]^T[C][\\psi]=\\mathrm{diag}(0.2,0.5)$。\n2. $\\zeta_1=0.2/(2\\times0.63246)=0.15811$；$\\zeta_2=0.5/(2\\times1)=0.25$。\n3. $\\omega_{d1}=0.63246\\sqrt{1-0.15811^2}=0.6245=\\sqrt{39}/10$，相符；$\\sigma_1=-\\zeta_1\\omega_1=-0.1$，相符。\n\n**例 3（非比例阻尼，講義 5 p.41）** $[\\psi]^T[C][\\psi]$ 的非對角項 $=0.14142\\neq0$ → 不能用實模態解耦；完整解與「丟掉非對角項」的近似解最大差 0.09 m（圖）。",
"11": "- **「模態振型就是結構實際振動的樣子。」** 實際振動是多個模態的疊加；只有在共振附近、某一模態主導時才接近單一振型。\n- **「模態向量互相垂直（一般點積為 0）。」** 是**對 $[M]$、$[K]$ 加權**正交；一般點積 $\\{1,1\\}\\cdot\\{1,-0.5\\}=0.5\\neq0$。\n- **「有阻尼也一定能用模態座標解耦。」** 只有無阻尼或比例阻尼保證可以；一般阻尼要用複數模態。\n- **「模態質量是固定值。」** 它隨正規化改變；X1=1 正規化時 $M_1=15$ kg，單位模態質量時 $M_1=1$。\n- **「實驗看到振型有相位差，一定是量錯。」** 也可能是非比例阻尼造成的複數模態（講義 5 p.46–49）。",
"14": "- 特徵值問題與模態向量 p.6–8；2DOF 例題與模態向量 p.11–18；加權正交性 p.19–23；模態質量、模態剛性 p.24；單位模態質量正規化例 p.25–30；靜力／動力耦合 p.31–32；座標轉換與解耦 p.33–48；比例阻尼定義 $[C]=\\alpha[M]+\\beta[K]$ p.49–51：`3-Modal Theory of Multiple Degree of Freedom Systems.pdf`。\n- 非比例阻尼不能用同一座標轉換對角化、需 $2N$ 狀態空間 p.3–13；比例阻尼解耦 p.14–18；比例阻尼例 $[C]=\\frac12[K]$ p.19–28（實模態 p.28）；非比例阻尼例 p.41–49（複數模態）：`5-General Damped Systems.pdf`。\n- 由轉移函數留數求模態向量（同一 2DOF 例）：`4-Frequency Response Function Developmen.pdf` p.29–38。\n- 中譯版：`ModalTheory-3-多自由度系統模態理論_中譯.pdf`、`ModalTheory-5-一般阻尼系統_中譯.pdf`\n- 課程網站筆記：第 4 章（MDOF 模態理論總覽）、第 5 章（2DOF 完整範例）、第 6 章（比例阻尼 FRF 建構 一般阻尼 FRF 合成）\n- Rayleigh 阻尼 $\\zeta_r=\\alpha/2\\omega_r+\\beta\\omega_r/2$：由講義比例阻尼定義自行推導（6.5）；教科書可對照 S. S. Rao, *Mechanical Vibrations*, 6th ed., Pearson, 2017（多自由度比例阻尼一節）。\n- 圖與動畫：產生腳本（$(K-\\omega^2M)\\psi=0$、正交性、比例阻尼對角化、講義 p.24／p.42 極點、解耦誤差的 assert）"
},
"noteName": "模態振型"
}
],
"questions": [
{
"id": "V7-01",
"lesson": 1,
"type": "mcq",
"q": "$\\mathbf A=\\begin{bmatrix}1&2\\\\3&4\\end{bmatrix}$、$\\mathbf B=\\begin{bmatrix}0&1\\\\1&0\\end{bmatrix}$。矩陣乘積 $\\mathbf{AB}$ 是哪一個？",
"options": [
"$\\begin{bmatrix}2&1\\\\4&3\\end{bmatrix}$",
"$\\begin{bmatrix}3&4\\\\1&2\\end{bmatrix}$",
"$\\begin{bmatrix}0&2\\\\3&0\\end{bmatrix}$"
],
"a": 0,
"explain": "$\\mathbf{AB}$ 第一列：$[1\\cdot0+2\\cdot1,$ $1\\cdot1+2\\cdot0]=[2,1]$；第二列：$[3\\cdot0+4\\cdot1,$ $3\\cdot1+4\\cdot0]=[4,3]$。第二個選項是 $\\mathbf{BA}$（把 $\\mathbf A$ 的兩列交換），順序寫反了：矩陣乘法一般不能交換。第三個選項是對應元素相乘，不是矩陣乘法。順便：$\\det\\mathbf A=1\\cdot4-2\\cdot3=-2$。",
"src": {
"note": "矩陣與特徵值特徵向量",
"ref": "第 12 節 練習 1"
},
"miss": {
"opt": {
"1": "這是 BA（B 在左邊，把 A 的兩列交換）；題目要 AB，矩陣乘法一般不能交換順序。",
"2": "這是對應元素相乘；矩陣乘法是 A 的列乘 B 的行再相加，第一列是 [1·0 + 2·1, 1·1 + 2·0] = [2, 1]。"
}
}
},
{
"id": "V7-02",
"lesson": 1,
"type": "mcq",
"q": "牆–$k$–$m_1$–$k$–$m_2$–$k$–牆，$m_1=m_2=2$ kg、$k=800$ N/m。由 $\\det(\\mathbf K-\\omega^2\\mathbf M)=0$ 解出 $\\omega^2=400$ 和 1200。第 1 個自然頻率 $f_1$ 是多少？",
"options": [
"3.183 Hz",
"20 Hz",
"63.662 Hz",
"125.66 Hz"
],
"a": 0,
"aval": 3.183,
"tol": {
"rel": 0.001
},
"explain": "特徵值是 $\\omega^2$：$\\omega_1=\\sqrt{400}=20$ rad/s，$f_1=20/(2\\pi)$ $=3.183$ Hz。20 Hz 是把 rad/s 直接當 Hz；63.662 Hz 是把特徵值 400 直接除以 $2\\pi$，忘了開根號；125.66 Hz 是乘了 $2\\pi$ 而不是除以。",
"src": {
"note": "矩陣與特徵值特徵向量",
"ref": "第 8 節 例 第 4 步、第 11 節"
},
"miss": {
"opt": {
"1": "20 是 ω₁ = √400（rad/s），直接當成 Hz 了；還要除以 2π，得 3.183 Hz。",
"2": "63.662 = 400 / 2π：特徵值是 ω²，要先開根號得 20 rad/s，再除以 2π。",
"3": "125.66 = 20 × 2π：rad/s 換成 Hz 要除以 2π，不是乘。"
}
}
},
{
"id": "V7-03",
"lesson": 1,
"type": "sim",
"q": "動手調：在下面的計算器設 $m_1=m_2=2$ kg、$k_1=k_2=k_3=800$ N/m（第 7 週第 1 課「計算範例」的例子）。讀數會給特徵值 $\\omega_1^2$、$\\omega_2^2$，頻率已隱藏。第 2 個自然頻率 $f_2$ 是多少 Hz？",
"sim": {
"kind": "calc",
"inputs": [
{
"k": "m1",
"label": "質量 m₁",
"unit": "kg",
"min": 0.5,
"max": 20,
"step": 0.5,
"val": 2
},
{
"k": "m2",
"label": "質量 m₂",
"unit": "kg",
"min": 0.5,
"max": 20,
"step": 0.5,
"val": 2
},
{
"k": "k1",
"label": "k₁（牆–m₁）",
"unit": "N/m",
"min": 0,
"max": 2000,
"step": 50,
"val": 800
},
{
"k": "k2",
"label": "k₂（m₁–m₂）",
"unit": "N/m",
"min": 50,
"max": 2000,
"step": 50,
"val": 800
},
{
"k": "k3",
"label": "k₃（m₂–牆）",
"unit": "N/m",
"min": 0,
"max": 2000,
"step": 50,
"val": 800
}
],
"outputs": [
{
"label": "K₁₁ = k₁ + k₂",
"unit": "N/m",
"expr": "k1+k2"
},
{
"label": "K₂₂ = k₂ + k₃（K₁₂ = K₂₁ = −k₂）",
"unit": "N/m",
"expr": "k2+k3"
},
{
"label": "特徵方程式 a u² + b u + c = 0（u = ω²）：a = m₁m₂",
"unit": "",
"expr": "m1*m2"
},
{
"label": "b",
"unit": "",
"expr": "-(m1*(k2+k3)+m2*(k1+k2))"
},
{
"label": "c = det K",
"unit": "",
"expr": "((k1+k2)*(k2+k3)-k2*k2)"
},
{
"label": "特徵值 ω₁²",
"unit": "rad²/s²",
"expr": "(((m1*(k2+k3)+m2*(k1+k2))-sqrt(max(0, (m1*(k2+k3)+m2*(k1+k2))*(m1*(k2+k3)+m2*(k1+k2))-4*m1*m2*((k1+k2)*(k2+k3)-k2*k2))))/(2*m1*m2))"
},
{
"label": "特徵值 ω₂²",
"unit": "rad²/s²",
"expr": "(((m1*(k2+k3)+m2*(k1+k2))+sqrt(max(0, (m1*(k2+k3)+m2*(k1+k2))*(m1*(k2+k3)+m2*(k1+k2))-4*m1*m2*((k1+k2)*(k2+k3)-k2*k2))))/(2*m1*m2))"
},
{
"label": "ω₁",
"unit": "rad/s",
"expr": "sqrt((((m1*(k2+k3)+m2*(k1+k2))-sqrt(max(0, (m1*(k2+k3)+m2*(k1+k2))*(m1*(k2+k3)+m2*(k1+k2))-4*m1*m2*((k1+k2)*(k2+k3)-k2*k2))))/(2*m1*m2)))",
"hideInQuestion": true
},
{
"label": "ω₂",
"unit": "rad/s",
"expr": "sqrt((((m1*(k2+k3)+m2*(k1+k2))+sqrt(max(0, (m1*(k2+k3)+m2*(k1+k2))*(m1*(k2+k3)+m2*(k1+k2))-4*m1*m2*((k1+k2)*(k2+k3)-k2*k2))))/(2*m1*m2)))",
"hideInQuestion": true
},
{
"label": "f₁ = ω₁/2π",
"unit": "Hz",
"expr": "sqrt((((m1*(k2+k3)+m2*(k1+k2))-sqrt(max(0, (m1*(k2+k3)+m2*(k1+k2))*(m1*(k2+k3)+m2*(k1+k2))-4*m1*m2*((k1+k2)*(k2+k3)-k2*k2))))/(2*m1*m2)))/(2*PI)",
"hideInQuestion": true
},
{
"label": "f₂ = ω₂/2π",
"unit": "Hz",
"expr": "sqrt((((m1*(k2+k3)+m2*(k1+k2))+sqrt(max(0, (m1*(k2+k3)+m2*(k1+k2))*(m1*(k2+k3)+m2*(k1+k2))-4*m1*m2*((k1+k2)*(k2+k3)-k2*k2))))/(2*m1*m2)))/(2*PI)",
"hideInQuestion": true
},
{
"label": "模態 1 振型比 X₂/X₁",
"unit": "",
"expr": "(k1+k2-m1*(((m1*(k2+k3)+m2*(k1+k2))-sqrt(max(0, (m1*(k2+k3)+m2*(k1+k2))*(m1*(k2+k3)+m2*(k1+k2))-4*m1*m2*((k1+k2)*(k2+k3)-k2*k2))))/(2*m1*m2)))/k2"
},
{
"label": "模態 2 振型比 X₂/X₁",
"unit": "",
"expr": "(k1+k2-m1*(((m1*(k2+k3)+m2*(k1+k2))+sqrt(max(0, (m1*(k2+k3)+m2*(k1+k2))*(m1*(k2+k3)+m2*(k1+k2))-4*m1*m2*((k1+k2)*(k2+k3)-k2*k2))))/(2*m1*m2)))/k2"
}
],
"cap": "牆–$k_1$–$m_1$–$k_2$–$m_2$–$k_3$–牆，無阻尼。$\\det(\\mathbf K-\\omega^2\\mathbf M)=0$ 展開成 $au^2+bu+c=0$（$u=\\omega^2$），兩個根就是兩個特徵值；振型比由第一列 $(K_{11}-m_1\\omega^2)X_1-k_2X_2=0$ 求出，正的是同相、負的是反相。",
"init": {
"m1": 1,
"m2": 1,
"k1": 500,
"k2": 500,
"k3": 500
}
},
"unit": "Hz",
"answer": 5.5133,
"tol": {
"rel": 0.003
},
"explain": "讀數 $\\omega_2^2=1200$ rad²/s²；$\\omega_2=\\sqrt{1200}$ $=34.641$ rad/s；$f_2=34.641/(2\\pi)$ $=5.513$ Hz。$\\omega_2/\\omega_1=\\sqrt3=1.732$：模態 2 兩質量反相（振型比 −1），中間彈簧被兩端反向拉壓，等效剛性大，所以頻率高。常見錯誤：把 1200 直接當頻率，或只開根號就當 Hz。",
"src": {
"note": "矩陣與特徵值特徵向量",
"ref": "第 8 節 例 第 5 步"
},
"miss": {
"v": [
[
34.641,
"34.641 是 ω₂（rad/s），還沒除以 2π；f₂ = 34.641 / 2π。"
],
[
1200.0,
"1200 是特徵值 ω₂²（rad²/s²），不是頻率；要先開根號得 ω₂，再除以 2π。"
],
[
190.99,
"190.99 = 1200 / 2π：忘了開根號；ω₂ = √1200 = 34.641 rad/s，再除以 2π。"
]
]
}
},
{
"id": "V7-04",
"lesson": 1,
"type": "sim",
"q": "動手調：把右牆彈簧拿掉：設 $m_1=m_2=2$ kg、$k_1=k_2=800$ N/m、$k_3=0$。讀數只留 $K_{11}$、$K_{22}$ 和特徵方程式 $au^2+bu+c=0$（$u=\\omega^2$）的係數，特徵值和頻率已隱藏。自己解二次方程式：較低的自然頻率 $f_1$ 是多少 Hz？",
"sim": {
"kind": "calc",
"inputs": [
{
"k": "m1",
"label": "質量 m₁",
"unit": "kg",
"min": 0.5,
"max": 20,
"step": 0.5,
"val": 2
},
{
"k": "m2",
"label": "質量 m₂",
"unit": "kg",
"min": 0.5,
"max": 20,
"step": 0.5,
"val": 2
},
{
"k": "k1",
"label": "k₁（牆–m₁）",
"unit": "N/m",
"min": 0,
"max": 2000,
"step": 50,
"val": 800
},
{
"k": "k2",
"label": "k₂（m₁–m₂）",
"unit": "N/m",
"min": 50,
"max": 2000,
"step": 50,
"val": 800
},
{
"k": "k3",
"label": "k₃（m₂–牆）",
"unit": "N/m",
"min": 0,
"max": 2000,
"step": 50,
"val": 800
}
],
"outputs": [
{
"label": "K₁₁ = k₁ + k₂",
"unit": "N/m",
"expr": "k1+k2"
},
{
"label": "K₂₂ = k₂ + k₃（K₁₂ = K₂₁ = −k₂）",
"unit": "N/m",
"expr": "k2+k3"
},
{
"label": "特徵方程式 a u² + b u + c = 0（u = ω²）：a = m₁m₂",
"unit": "",
"expr": "m1*m2"
},
{
"label": "b",
"unit": "",
"expr": "-(m1*(k2+k3)+m2*(k1+k2))"
},
{
"label": "c = det K",
"unit": "",
"expr": "((k1+k2)*(k2+k3)-k2*k2)"
},
{
"label": "特徵值 ω₁²",
"unit": "rad²/s²",
"expr": "(((m1*(k2+k3)+m2*(k1+k2))-sqrt(max(0, (m1*(k2+k3)+m2*(k1+k2))*(m1*(k2+k3)+m2*(k1+k2))-4*m1*m2*((k1+k2)*(k2+k3)-k2*k2))))/(2*m1*m2))",
"hideInQuestion": true
},
{
"label": "特徵值 ω₂²",
"unit": "rad²/s²",
"expr": "(((m1*(k2+k3)+m2*(k1+k2))+sqrt(max(0, (m1*(k2+k3)+m2*(k1+k2))*(m1*(k2+k3)+m2*(k1+k2))-4*m1*m2*((k1+k2)*(k2+k3)-k2*k2))))/(2*m1*m2))",
"hideInQuestion": true
},
{
"label": "ω₁",
"unit": "rad/s",
"expr": "sqrt((((m1*(k2+k3)+m2*(k1+k2))-sqrt(max(0, (m1*(k2+k3)+m2*(k1+k2))*(m1*(k2+k3)+m2*(k1+k2))-4*m1*m2*((k1+k2)*(k2+k3)-k2*k2))))/(2*m1*m2)))",
"hideInQuestion": true
},
{
"label": "ω₂",
"unit": "rad/s",
"expr": "sqrt((((m1*(k2+k3)+m2*(k1+k2))+sqrt(max(0, (m1*(k2+k3)+m2*(k1+k2))*(m1*(k2+k3)+m2*(k1+k2))-4*m1*m2*((k1+k2)*(k2+k3)-k2*k2))))/(2*m1*m2)))",
"hideInQuestion": true
},
{
"label": "f₁ = ω₁/2π",
"unit": "Hz",
"expr": "sqrt((((m1*(k2+k3)+m2*(k1+k2))-sqrt(max(0, (m1*(k2+k3)+m2*(k1+k2))*(m1*(k2+k3)+m2*(k1+k2))-4*m1*m2*((k1+k2)*(k2+k3)-k2*k2))))/(2*m1*m2)))/(2*PI)",
"hideInQuestion": true
},
{
"label": "f₂ = ω₂/2π",
"unit": "Hz",
"expr": "sqrt((((m1*(k2+k3)+m2*(k1+k2))+sqrt(max(0, (m1*(k2+k3)+m2*(k1+k2))*(m1*(k2+k3)+m2*(k1+k2))-4*m1*m2*((k1+k2)*(k2+k3)-k2*k2))))/(2*m1*m2)))/(2*PI)",
"hideInQuestion": true
},
{
"label": "模態 1 振型比 X₂/X₁",
"unit": "",
"expr": "(k1+k2-m1*(((m1*(k2+k3)+m2*(k1+k2))-sqrt(max(0, (m1*(k2+k3)+m2*(k1+k2))*(m1*(k2+k3)+m2*(k1+k2))-4*m1*m2*((k1+k2)*(k2+k3)-k2*k2))))/(2*m1*m2)))/k2",
"hideInQuestion": true
},
{
"label": "模態 2 振型比 X₂/X₁",
"unit": "",
"expr": "(k1+k2-m1*(((m1*(k2+k3)+m2*(k1+k2))+sqrt(max(0, (m1*(k2+k3)+m2*(k1+k2))*(m1*(k2+k3)+m2*(k1+k2))-4*m1*m2*((k1+k2)*(k2+k3)-k2*k2))))/(2*m1*m2)))/k2",
"hideInQuestion": true
}
],
"cap": "牆–$k_1$–$m_1$–$k_2$–$m_2$–$k_3$–牆，無阻尼。$\\det(\\mathbf K-\\omega^2\\mathbf M)=0$ 展開成 $au^2+bu+c=0$（$u=\\omega^2$），兩個根就是兩個特徵值；振型比由第一列 $(K_{11}-m_1\\omega^2)X_1-k_2X_2=0$ 求出，正的是同相、負的是反相。",
"init": {
"m1": 1,
"m2": 1,
"k1": 500,
"k2": 500,
"k3": 500
}
},
"unit": "Hz",
"answer": 1.9673,
"tol": {
"rel": 0.003
},
"explain": "$\\mathbf K=\\begin{bmatrix}1600&-800\\\\-800&800\\end{bmatrix}$，讀數 $a=4$、$b=-4800$、$c=640000$，除以 4：$u^2-1200u+160000=0$；$u=600\\pm447.21$ → $u_1=152.79$、$u_2=1047.21$。$\\omega_1=\\sqrt{152.79}$ $=12.361$ rad/s，$f_1=1.967$ Hz（$f_2=5.150$ Hz）。比有右牆彈簧時的 3.183 Hz 低：少了一根接地彈簧，系統變軟。常見錯誤：取 $u_1$ 後忘了開根號。",
"src": {
"note": "矩陣與特徵值特徵向量",
"ref": "第 12 節 練習 5"
},
"miss": {
"v": [
[
12.361,
"12.361 是 ω₁（rad/s），還沒除以 2π；f₁ = 12.361 / 2π。"
],
[
24.317,
"24.317 = 152.79 / 2π：u₁ = ω₁² 忘了開根號；ω₁ = √152.79 = 12.361 rad/s。"
],
[
5.1504,
"5.150 Hz 是較大的根 u₂ = 1047.21 算出的 f₂；題目問較低的 f₁，要用 u₁ = 152.79。"
],
[
3.1831,
"3.183 Hz 是有右牆彈簧（k₃ = 800）時的 f₁；k₃ 要設成 0，系統變軟。"
]
]
}
},
{
"id": "V7-05",
"lesson": 1,
"type": "num",
"q": "同上（$m_1=m_2=2$ kg、$k_1=k_2=800$ N/m、$k_3=0$），模態 2 的 $\\omega_2^2=1047.21$ rad²/s²。用第一列 $(1600-2\\omega^2)\\psi_1-800\\psi_2=0$ 求振型比 $\\psi_2/\\psi_1$：質量 2 的振幅是質量 1 的幾倍？（含正負號，負號代表反相）",
"unit": "倍",
"answer": -0.618,
"tol": {
"abs": 0.002
},
"explain": "$\\psi_2/\\psi_1=(1600-2\\times1047.21)/800$ $=-494.42/800$ $=-0.618$，反相，振型 $[1,\\ -0.618]^T$。模態 1 用 $u_1=152.79$ 得 $+1.618$（同相，外側質量動得多）。常見錯誤：漏了負號，把反相的模態 2 當成同相。",
"src": {
"note": "矩陣與特徵值特徵向量",
"ref": "第 12 節 練習 5 第 5 步"
},
"miss": {
"v": [
[
0.61803,
"漏了負號；1600 − 2 × 1047.21 = −494.42 是負的，模態 2 兩個質量反相。"
],
[
1.618,
"1.618 是模態 1（u₁ = 152.79）的振型比；題目要模態 2，代 ω₂² = 1047.21。"
],
[
-1.618,
"−1.618 是 ψ₁/ψ₂，比例倒過來了；題目要 ψ₂/ψ₁ = −494.42 / 800。"
]
]
}
},
{
"id": "V7-06",
"lesson": 1,
"type": "num",
"q": "第 7 週第 1 課「計算範例」的系統 $\\mathbf M=\\mathrm{diag}(2,2)$ kg、$\\omega_1^2=400$。模態 1 振型寫成 $\\boldsymbol\\psi_1=[2,2]^T$（而不是 $[1,1]^T$）。模態質量 $m_1=\\boldsymbol\\psi_1^T\\mathbf M\\boldsymbol\\psi_1$ 是多少 kg？",
"unit": "kg",
"answer": 16,
"tol": {
"rel": 0.001
},
"explain": "$m_1=2\\cdot2^2+2\\cdot2^2=16$ kg；用 $[1,1]^T$ 只得 4 kg。模態剛性也跟著變：$k_1=\\boldsymbol\\psi_1^T\\mathbf K\\boldsymbol\\psi_1=6400$ N/m（$[1,1]^T$ 時是 1600），但 $k_1/m_1=6400/16=400=\\omega_1^2$ 不變。$[2,2]^T$ 和 $[1,1]^T$ 是同一個振型：振型只有比例有意義，模態質量的數值看你怎麼縮放。",
"src": {
"note": "矩陣與特徵值特徵向量",
"ref": "第 13 節 理解驗收第 2 題、第 7 節"
},
"miss": {
"v": [
[
4.0,
"4 kg 是振型取 [1, 1]ᵀ 的模態質量；這題取 [2, 2]ᵀ，m₁ = 2·2² + 2·2² = 16 kg。"
],
[
8.0,
"振型的分量忘了平方；m₁ = ψᵀMψ = 2·2² + 2·2²。"
]
]
}
},
{
"id": "V7-07",
"lesson": 1,
"type": "tf",
"q": "判斷：若 $\\det(\\mathbf K-\\omega^2\\mathbf M)\\neq0$，方程式 $(\\mathbf K-\\omega^2\\mathbf M)\\boldsymbol\\psi=\\mathbf 0$ 唯一的解是 $\\boldsymbol\\psi=\\mathbf 0$（兩個質量都不動），所以只有讓行列式為 0 的 $\\omega$ 才是自然頻率。",
"a": true,
"explain": "對。兩條方程式 $a\\psi_1+b\\psi_2=0$、$c\\psi_1+d\\psi_2=0$ 消去 $\\psi_2$ 得 $\\psi_1(bc-ad)/b=0$；$ad-bc\\neq0$ 時只能 $\\psi_1=\\psi_2=0$。要有不全為零的解（真的在振動），必須 $\\det(\\mathbf K-\\omega^2\\mathbf M)=0$。",
"src": {
"note": "矩陣與特徵值特徵向量",
"ref": "第 6.3 節、第 13 節 理解驗收第 1 題"
},
"miss": {
"tf": "行列式不為 0 時唯一解是 ψ = 0，兩個質量都不動；要有不全為零的振型，行列式必須為 0，所以這句是對的。"
}
},
{
"id": "V7-08",
"lesson": 2,
"type": "mcq",
"q": "英文講義 3 的 2DOF 例子：牆–$K_1$–$M_1$–$K_2$–$M_2$–$K_3$–牆，$K_1=K_2=2$ N/m、$K_3=4$ N/m，$x_1$、$x_2$ 向右為正。剛性矩陣 $[K]$ 是哪一個？",
"options": [
"$\\begin{bmatrix}4&-2\\\\-2&6\\end{bmatrix}$",
"$\\begin{bmatrix}4&2\\\\2&6\\end{bmatrix}$",
"$\\begin{bmatrix}2&-2\\\\-2&4\\end{bmatrix}$"
],
"a": 0,
"explain": "$M_1$：$M_1\\ddot x_1=-K_1x_1+K_2(x_2-x_1)$ → $(K_1+K_2)x_1-K_2x_2$；$M_2$：$-K_2x_1+(K_2+K_3)x_2$。所以 $K_{11}=4$、$K_{22}=6$、$K_{12}=K_{21}=-2$，對稱。第二個選項把耦合項寫成正的（中間彈簧的耦合項是 $-K_2$）；第三個選項對角線只寫了 $K_1$、$K_3$，忘了 $M_1$ 動時中間彈簧 $K_2$ 也會被拉。",
"src": {
"note": "多自由度系統",
"ref": "第 6.1–6.2 節、第 11 節"
},
"miss": {
"opt": {
"1": "耦合項寫成正的了；中間彈簧對 M₁ 的力是 K₂(x₂ − x₁)，移項後 K₁₂ = −K₂ = −2。",
"2": "對角線只放了 K₁、K₃；M₁ 動時中間彈簧 K₂ 也會被拉，K₁₁ = K₁ + K₂ = 4、K₂₂ = K₂ + K₃ = 6。"
}
}
},
{
"id": "V7-09",
"lesson": 2,
"type": "num",
"q": "英文講義 3 的 2DOF 例子（$M_1=5$ kg、$M_2=10$ kg、$K_1=K_2=2$ N/m、$K_3=4$ N/m，無阻尼）。特徵方程式 $50\\omega^4-70\\omega^2+20=0$。第 2 個自然頻率 $f_2$ 是多少 Hz？",
"unit": "Hz",
"answer": 0.15915,
"tol": {
"rel": 0.003
},
"explain": "令 $u=\\omega^2$：$5u^2-7u+2=0$，$u=(7\\pm3)/10$ → $u=0.4$、1。$\\omega_2=\\sqrt1=1$ rad/s，$f_2=1/(2\\pi)$ $=0.15915$ Hz。常見錯誤：直接填 1（那是 rad/s）。",
"src": {
"note": "第07週_多自由度與模態振型",
"ref": "複習題 1（多自由度系統 第 8 節 例）"
},
"miss": {
"v": [
[
1.0,
"1 是 ω₂（rad/s），還沒除以 2π；f₂ = 1 / 2π。"
],
[
0.10066,
"0.10066 Hz 是第 1 個自然頻率 f₁（ω² = 0.4）；題目要第 2 個，用 ω² = 1。"
],
[
6.2832,
"乘了 2π；rad/s 換成 Hz 要除以 2π，不是乘。"
]
]
}
},
{
"id": "V7-10",
"lesson": 2,
"type": "mcq",
"q": "英文講義 3 的 2DOF 例子，特徵方程式 $50\\omega^4-70\\omega^2+20=0$ 的兩個根是 $\\omega^2=0.4$ 和 1。第 1 個自然頻率 $\\omega_1$ 是多少？",
"options": [
"0.63246 rad/s",
"0.4 rad/s",
"0.10066 rad/s",
"1.5811 rad/s"
],
"a": 0,
"aval": 0.63246,
"tol": {
"rel": 0.001
},
"explain": "$\\omega_1=\\sqrt{0.4}$ $=0.63246$ rad/s（$f_1=0.10066$ Hz）。0.4 是把 $\\omega^2$ 的解直接當 $\\omega$；0.10066 是 Hz，不是 rad/s；1.5811 是把講義用的 $\\alpha=1/s^2=-5/2$ 取絕對值當 $\\omega^2$ 再開根號，沒有先倒數（$s^2=-2/5$，$\\omega^2=0.4$）。",
"src": {
"note": "多自由度系統",
"ref": "第 6.5 節、第 8 節 例 第 3 步、第 11 節"
},
"miss": {
"opt": {
"1": "0.4 是特徵方程式解出的 ω²，不是 ω；ω₁ = √0.4 = 0.63246 rad/s。",
"2": "0.10066 是 f₁（Hz）；題目要 rad/s，不用除以 2π。",
"3": "1.5811 = √2.5：把 α = −5/2 取絕對值當 ω² 了；要先倒數，ω² = 2/5 = 0.4。"
}
}
},
{
"id": "V7-11",
"lesson": 2,
"type": "num",
"q": "英文講義 3 的 2DOF 例子（$M_1=5$ kg、$M_2=10$ kg、$K_1=K_2=2$ N/m、$K_3=4$ N/m，無阻尼；模態 1 振型 $\\{1,1\\}$，模態 2 振型 $\\{1,-0.5\\}$）。把 $M_1$ 拉到 $x_1=1$ m、$M_2$ 不動（$x_2=0$），兩者都從靜止放手。自由響應是兩個模態疊加。$x_1(t)$ 裡模態 2 那一項的振幅是幾 m？",
"unit": "m",
"answer": 0.66667,
"tol": {
"rel": 0.003
},
"explain": "$\\{x\\}=c_1\\{1,1\\}\\cos\\omega_1t+c_2\\{1,-0.5\\}\\cos\\omega_2t$。$t=0$：$c_1+c_2=1$、$c_1-0.5c_2=0$ → $c_2=2/3$、$c_1=1/3$。所以 $x_1=\\frac13\\cos\\omega_1t+\\frac23\\cos\\omega_2t$，$x_2=\\frac13\\cos\\omega_1t-\\frac13\\cos\\omega_2t$。振幅只由初始條件和振型決定，用不到 $\\omega$ 的數值。常見錯誤：以為只拉一個質量就只激起一個模態；其實兩個質量都同時含有兩個頻率。",
"src": {
"note": "多自由度系統",
"ref": "第 6.7 節、第 8 節 例 第 5 步"
},
"miss": {
"v": [
[
0.33333,
"0.33333 是模態 1 那一項的振幅 c₁；題目問模態 2 那一項，c₂ = 2/3。"
],
[
1.0,
"以為只拉 M₁ 就只激起一個模態；初始條件要拆成兩個模態：c₁ + c₂ = 1、c₁ − 0.5c₂ = 0。"
],
[
-0.33333,
"−0.33333 是 x₂ 裡模態 2 的振幅（−0.5 × c₂）；題目問 x₁，振型分量是 1，振幅 c₂ = 2/3。"
]
]
}
},
{
"id": "V7-12",
"lesson": 2,
"type": "sim",
"q": "動手調：計算器先是講義例子（$M_1=5$、$M_2=10$ kg，$K_1=K_2=2$、$K_3=4$ N/m）。把 $K_3$ 改成 2 N/m，讀特徵值 $\\omega_1^2$（振型比已隱藏）。用第一列 $(4-5\\omega^2)X_1=2X_2$，模態 1 的 $X_2/X_1$ 是幾倍？",
"sim": {
"kind": "calc",
"inputs": [
{
"k": "m1",
"label": "質量 M₁",
"unit": "kg",
"min": 1,
"max": 20,
"step": 1,
"val": 5
},
{
"k": "m2",
"label": "質量 M₂",
"unit": "kg",
"min": 1,
"max": 20,
"step": 1,
"val": 10
},
{
"k": "k1",
"label": "K₁（牆–M₁）",
"unit": "N/m",
"min": 0,
"max": 10,
"step": 0.5,
"val": 2
},
{
"k": "k2",
"label": "K₂（M₁–M₂）",
"unit": "N/m",
"min": 0.5,
"max": 10,
"step": 0.5,
"val": 2
},
{
"k": "k3",
"label": "K₃（M₂–牆）",
"unit": "N/m",
"min": 0,
"max": 10,
"step": 0.5,
"val": 4
}
],
"outputs": [
{
"label": "K₁₁ = k₁ + k₂",
"unit": "N/m",
"expr": "k1+k2"
},
{
"label": "K₂₂ = k₂ + k₃（K₁₂ = K₂₁ = −k₂）",
"unit": "N/m",
"expr": "k2+k3"
},
{
"label": "特徵方程式 a u² + b u + c = 0（u = ω²）：a = m₁m₂",
"unit": "",
"expr": "m1*m2"
},
{
"label": "b",
"unit": "",
"expr": "-(m1*(k2+k3)+m2*(k1+k2))"
},
{
"label": "c = det K",
"unit": "",
"expr": "((k1+k2)*(k2+k3)-k2*k2)"
},
{
"label": "特徵值 ω₁²",
"unit": "rad²/s²",
"expr": "(((m1*(k2+k3)+m2*(k1+k2))-sqrt(max(0, (m1*(k2+k3)+m2*(k1+k2))*(m1*(k2+k3)+m2*(k1+k2))-4*m1*m2*((k1+k2)*(k2+k3)-k2*k2))))/(2*m1*m2))"
},
{
"label": "特徵值 ω₂²",
"unit": "rad²/s²",
"expr": "(((m1*(k2+k3)+m2*(k1+k2))+sqrt(max(0, (m1*(k2+k3)+m2*(k1+k2))*(m1*(k2+k3)+m2*(k1+k2))-4*m1*m2*((k1+k2)*(k2+k3)-k2*k2))))/(2*m1*m2))"
},
{
"label": "ω₁",
"unit": "rad/s",
"expr": "sqrt((((m1*(k2+k3)+m2*(k1+k2))-sqrt(max(0, (m1*(k2+k3)+m2*(k1+k2))*(m1*(k2+k3)+m2*(k1+k2))-4*m1*m2*((k1+k2)*(k2+k3)-k2*k2))))/(2*m1*m2)))"
},
{
"label": "ω₂",
"unit": "rad/s",
"expr": "sqrt((((m1*(k2+k3)+m2*(k1+k2))+sqrt(max(0, (m1*(k2+k3)+m2*(k1+k2))*(m1*(k2+k3)+m2*(k1+k2))-4*m1*m2*((k1+k2)*(k2+k3)-k2*k2))))/(2*m1*m2)))"
},
{
"label": "f₁ = ω₁/2π",
"unit": "Hz",
"expr": "sqrt((((m1*(k2+k3)+m2*(k1+k2))-sqrt(max(0, (m1*(k2+k3)+m2*(k1+k2))*(m1*(k2+k3)+m2*(k1+k2))-4*m1*m2*((k1+k2)*(k2+k3)-k2*k2))))/(2*m1*m2)))/(2*PI)"
},
{
"label": "f₂ = ω₂/2π",
"unit": "Hz",
"expr": "sqrt((((m1*(k2+k3)+m2*(k1+k2))+sqrt(max(0, (m1*(k2+k3)+m2*(k1+k2))*(m1*(k2+k3)+m2*(k1+k2))-4*m1*m2*((k1+k2)*(k2+k3)-k2*k2))))/(2*m1*m2)))/(2*PI)"
},
{
"label": "模態 1 振型比 X₂/X₁",
"unit": "",
"expr": "(k1+k2-m1*(((m1*(k2+k3)+m2*(k1+k2))-sqrt(max(0, (m1*(k2+k3)+m2*(k1+k2))*(m1*(k2+k3)+m2*(k1+k2))-4*m1*m2*((k1+k2)*(k2+k3)-k2*k2))))/(2*m1*m2)))/k2",
"hideInQuestion": true
},
{
"label": "模態 2 振型比 X₂/X₁",
"unit": "",
"expr": "(k1+k2-m1*(((m1*(k2+k3)+m2*(k1+k2))+sqrt(max(0, (m1*(k2+k3)+m2*(k1+k2))*(m1*(k2+k3)+m2*(k1+k2))-4*m1*m2*((k1+k2)*(k2+k3)-k2*k2))))/(2*m1*m2)))/k2",
"hideInQuestion": true
}
],
"cap": "牆–$K_1$–$M_1$–$K_2$–$M_2$–$K_3$–牆，無阻尼。$\\det(\\mathbf K-\\omega^2\\mathbf M)=0$ 展開成 $au^2+bu+c=0$（$u=\\omega^2$），兩個根就是兩個特徵值；振型比由第一列 $(K_{11}-M_1\\omega^2)X_1-K_2X_2=0$ 求出，正的是同相、負的是反相。",
"init": {
"m1": 5,
"m2": 10,
"k1": 2,
"k2": 2,
"k3": 4
}
},
"unit": "倍",
"answer": 1.36603,
"tol": {
"abs": 0.002
},
"explain": "$[K]=\\begin{bmatrix}4&-2\\\\-2&4\\end{bmatrix}$，$50u^2-60u+12=0$ → $u_1=0.25359$、$u_2=0.94641$。模態 1：$X_2/X_1=(4-5\\times0.25359)/2$ $=1.36603$（同相）；模態 2：$-0.36603$（反相）。$K_3$ 變軟，兩個頻率都下降，$\\omega_1$ 從 0.6325 變成 0.5036 rad/s。常見錯誤：把 $\\omega_1=0.5036$ 代進 $(4-5\\omega^2)$ 卻忘了平方。",
"src": {
"note": "多自由度系統",
"ref": "第 12 節 練習 1"
},
"miss": {
"v": [
[
0.74106,
"代進去的是 ω₁ = 0.5036，忘了平方；(4 − 5ω²) 要用特徵值 ω₁² = 0.25359。"
],
[
-0.36603,
"−0.36603 是模態 2（ω₂² = 0.94641）的振型比；題目要模態 1，用 ω₁² = 0.25359。"
],
[
1.0,
"代了 K₃ = 4 時的 ω₁² = 0.4；把 K₃ 改成 2 後要重讀特徵值，ω₁² = 0.25359。"
]
]
}
},
{
"id": "V7-13",
"lesson": 2,
"type": "tf",
"q": "判斷：2DOF 系統裡，$M_1$ 用 $\\omega_1$ 振、$M_2$ 用 $\\omega_2$ 振，每個質量各有自己的自然頻率。",
"a": false,
"explain": "錯。自然頻率屬於整個系統，不屬於某個質量。講義例子只拉 $M_1$ 放手，$x_1=\\frac13\\cos0.6325t+\\frac23\\cos t$、$x_2=\\frac13\\cos0.6325t-\\frac13\\cos t$：兩個質量都同時含有 $\\omega_1$ 和 $\\omega_2$ 兩個成分，所以兩個位置量到的頻譜都有兩根峰。",
"src": {
"note": "多自由度系統",
"ref": "第 11 節、第 8 節 例 第 5 步"
},
"miss": {
"tf": "自然頻率屬於整個系統，不屬於某個質量；只拉 M₁ 放手時，x₁ 和 x₂ 都同時含有 ω₁ 和 ω₂ 兩個成分。"
}
},
{
"id": "V7-14",
"lesson": 3,
"type": "num",
"q": "講義例（$[M]=\\mathrm{diag}(5,10)$ kg）的模態 2 振型取 $X_1=1$：$\\{\\psi_2\\}=\\{1,-0.5\\}^T$。模態質量 $M_2=\\{\\psi_2\\}^T[M]\\{\\psi_2\\}$ 是多少 kg？",
"unit": "kg",
"answer": 7.5,
"tol": {
"rel": 0.001
},
"explain": "$M_2=5\\times1^2+10\\times(-0.5)^2$ $=5+2.5=7.5$ kg；模態剛性 $K_2=\\omega_2^2M_2=7.5$ N/m。模態 1：$M_1=5+10=15$ kg、$K_1=6$ N/m，$6/15=0.4=\\omega_1^2$。常見錯誤：$-0.5$ 沒有平方，算成 $5+10\\times(-0.5)=0$，那其實是 $\\psi_1^T[M]\\psi_2$ 的樣子。",
"src": {
"note": "模態振型",
"ref": "第 12 節 練習 3"
},
"miss": {
"v": [
[
0.0,
"−0.5 沒有平方，算成 5 + 10 × (−0.5) = 0；模態質量要平方，M₂ = 5 + 10 × 0.25 = 7.5 kg。"
],
[
15.0,
"15 kg 是模態 1（{1, 1}ᵀ）的模態質量；題目要模態 2 的 {1, −0.5}ᵀ。"
],
[
10.0,
"−0.5 沒有平方，只取了絕對值；模態質量是 5 × 1² + 10 × (−0.5)² = 7.5 kg。"
]
]
}
},
{
"id": "V7-15",
"lesson": 3,
"type": "mcq",
"q": "把模態 1 振型 $\\{\\psi_1\\}=X\\{1,1\\}^T$ 正規化成單位模態質量（$\\psi_1^T[M]\\psi_1=1$，$[M]=\\mathrm{diag}(5,10)$ kg）。$X$ 是多少？",
"options": [
"X = 0.2582",
"X = 0.06667",
"X = 0.4472",
"X = 0.3651"
],
"a": 0,
"aval": 0.2582,
"tol": {
"rel": 0.001
},
"explain": "$5X^2+10X^2=15X^2=1$ → $X=1/\\sqrt{15}$ $=0.2582$（單位 kg$^{-1/2}$）。這時 $\\psi_1^T[K]\\psi_1=\\omega_1^2=0.4$。0.06667 是 $1/15$，忘了開根號；0.4472 是 $1/\\sqrt5$，只用了 $M_1=5$；0.3651 是 $\\sqrt{2/15}$，那是模態 2 的係數（$7.5X^2=1$）。",
"src": {
"note": "模態振型",
"ref": "第 6.3 節、第 8 節 例 1"
},
"miss": {
"opt": {
"1": "0.06667 = 1/15，是 X² 的值，忘了開根號；X = 1/√15 = 0.2582。",
"2": "0.4472 = 1/√5，只用了 M₁ = 5；要用 5X² + 10X² = 15X² = 1。",
"3": "0.3651 = √(2/15)，是模態 2（7.5X² = 1）的係數；模態 1 是 15X² = 1。"
}
}
},
{
"id": "V7-16",
"lesson": 3,
"type": "sim",
"q": "動手調：講義例加上比例阻尼 $[C]=\\alpha[M]+\\beta[K]$。在下面的計算器設 $\\alpha=0.1$ 1/s、$\\beta=0.2$ s，讀 $\\omega_1$ 和 $2\\zeta_1\\omega_1$（阻尼比已隱藏）。模態 1 的阻尼比 $\\zeta_1$ 是多少 %？",
"sim": {
"kind": "calc",
"inputs": [
{
"k": "al",
"label": "α（質量比例）",
"unit": "1/s",
"min": 0,
"max": 0.5,
"step": 0.01,
"val": 0
},
{
"k": "be",
"label": "β（剛性比例）",
"unit": "s",
"min": 0,
"max": 0.5,
"step": 0.01,
"val": 0.5
}
],
"outputs": [
{
"label": "ω₁ = √0.4",
"unit": "rad/s",
"expr": "sqrt(0.4)"
},
{
"label": "ω₂",
"unit": "rad/s",
"expr": "1"
},
{
"label": "模態 1：2ζ₁ω₁ = α + βω₁²",
"unit": "1/s",
"expr": "al+be*0.4"
},
{
"label": "模態 2：2ζ₂ω₂ = α + βω₂²",
"unit": "1/s",
"expr": "al+be*1"
},
{
"label": "ζ₁",
"unit": "%",
"expr": "100*(al+be*0.4)/(2*sqrt(0.4))",
"hideInQuestion": true
},
{
"label": "ζ₂",
"unit": "%",
"expr": "100*(al+be)/2",
"hideInQuestion": true
}
],
"cap": "講義 3 的 2DOF（$M_1=5$、$M_2=10$ kg，$K_1=K_2=2$、$K_3=4$ N/m）加上比例阻尼 $[C]=\\alpha[M]+\\beta[K]$。用單位模態質量的振型轉換後，每個模態是獨立的 SDOF：$2\\zeta_r\\omega_r=\\alpha+\\beta\\omega_r^2$。$\\alpha$ 對低頻模態影響大，$\\beta$ 對高頻模態影響大。",
"init": {
"al": 0,
"be": 0.5
}
},
"unit": "%",
"answer": 14.23,
"tol": {
"abs": 0.01
},
"explain": "$\\zeta_r=\\dfrac{\\alpha}{2\\omega_r}+\\dfrac{\\beta\\omega_r}{2}$。$\\omega_1=0.63246$：$\\zeta_1=0.1/1.26491+0.2\\times0.63246/2$ $=0.079057+0.063246=0.14230$，即 14.230 %。$\\omega_2=1$：$\\zeta_2=0.05+0.1=0.15$。常見錯誤：讀到 $2\\zeta_1\\omega_1=0.18$ 忘了除以 $2\\omega_1$。",
"src": {
"note": "模態振型",
"ref": "第 12 節 練習 1"
},
"miss": {
"v": [
[
18.0,
"18% 是讀數 2ζ₁ω₁ = 0.18 直接當 ζ₁；還要除以 2ω₁ = 1.26491。"
],
[
0.1423,
"0.1423 是小數；題目要 %，乘 100 得 14.23%。"
],
[
9.0,
"只除了 2，忘了除以 ω₁ = 0.63246；ζ₁ = 0.18 / (2 × 0.63246)。"
],
[
28.46,
"只除了 ω₁，忘了除以 2；ζ₁ = 0.18 / (2 × 0.63246)。"
]
]
}
},
{
"id": "V7-17",
"lesson": 3,
"type": "mcq",
"q": "講義 5 p.41 的系統：$[M]$、$[K]$ 同講義 3 的例子，$[C]=\\begin{bmatrix}6&-4\\\\-4&5\\end{bmatrix}$。用單位模態質量的實模態轉換後，$[\\psi]^T[C][\\psi]=\\begin{bmatrix}0.2&0.1414\\\\0.1414&1.5\\end{bmatrix}$。哪一個說法對？",
"options": [
"非對角項 0.1414 不是 0，阻尼仍把兩個模態綁在一起，不能用實模態直接拆成兩個獨立的 SDOF",
"$[C]$ 是對稱矩陣，所以一定能用實模態解耦",
"只要 $[M]$、$[K]$ 被對角化就算解耦，$[C]$ 不必管",
"非對角項很小，丟掉後的結果和完整解完全相同"
],
"a": 0,
"explain": "解耦要三個矩陣都被同一組振型對角化；$[\\psi]^T[M][\\psi]$、$[\\psi]^T[K][\\psi]$ 一定是對角，關鍵是中間的 $[\\psi]^T[C][\\psi]$。這裡非對角項 0.1414 ≠ 0，$\\dot q_2$ 會出現在 $q_1$ 的方程式裡，要改用狀態空間求複數模態。這個 $[C]$ 也不是 $\\alpha[M]+\\beta[K]$：由非對角 $-2\\beta=-4$ 得 $\\beta=2$，$5\\alpha+8=6$ 得 $\\alpha=-0.4$，但第二個對角元素會是 $10\\alpha+12=8$，不是 5。對稱只是必要條件；筆記把非對角項丟掉後近似解和完整解最大差 0.09 m，不是完全相同。",
"src": {
"note": "模態振型",
"ref": "第 6.5 節 第 4 步、第 8 節 例 3、第 7 節"
},
"miss": {
"opt": {
"1": "對稱只是必要條件；這個 [C] 不是 α[M] + β[K]，轉換後非對角項 0.1414 ≠ 0，仍然耦合。",
"2": "三個矩陣都要被同一組振型對角化才算解耦；[ψ]ᵀ[C][ψ] 的非對角項 0.1414 ≠ 0，兩個模態仍綁在一起。",
"3": "丟掉非對角項只是近似；筆記比對過，近似解和完整解最大差 0.09 m，不是完全相同。"
}
}
},
{
"id": "V7-18",
"lesson": 3,
"type": "tf",
"q": "判斷：講義例的兩個模態向量 $\\{1,1\\}^T$ 和 $\\{1,-0.5\\}^T$ 互相正交，所以它們的一般點積等於 0。",
"a": false,
"explain": "錯。它們是對 $[M]$、$[K]$ **加權**正交：$\\psi_1^T[M]\\psi_2=5\\times1+10\\times(-0.5)=0$，$\\psi_1^T[K]\\psi_2=\\{1,1\\}\\cdot\\{5,-5\\}=0$。但一般點積 $1\\times1+1\\times(-0.5)=0.5\\neq0$：質量不相等時，模態向量在幾何上一般不垂直。",
"src": {
"note": "模態振型",
"ref": "第 11 節、第 6.2 節 第 5 步"
},
"miss": {
"tf": "模態向量是對 [M]、[K] 加權正交；一般點積 1×1 + 1×(−0.5) = 0.5 ≠ 0，質量不相等時幾何上一般不垂直。"
}
},
{
"id": "V7-19",
"lesson": 3,
"type": "tf",
"q": "判斷：講義例加上比例阻尼 $[C]=0.5[K]$ 後，模態振型仍是實數，而且和無阻尼時的 $\\{1,1\\}^T$、$\\{1,-0.5\\}^T$ 完全相同；阻尼只改變每個模態各自的衰減與有阻尼頻率，不會把模態混在一起。",
"a": true,
"explain": "對。$[\\psi]^T[C][\\psi]=0.5\\,[\\psi]^T[K][\\psi]$ $=0.5\\,\\mathrm{diag}(0.4,1)$ $=\\mathrm{diag}(0.2,0.5)$，仍是對角，每個模態是獨立的有阻尼 SDOF：$\\zeta_1=0.2/(2\\times0.63246)$ $=0.15811$、$\\zeta_2=0.25$。模態之間沒有被阻尼混在一起，所以振型不變、仍是實數。這也是模態座標能解耦的原因（週索引複習題 2）。",
"src": {
"note": "模態振型",
"ref": "第 12 節 練習 4、第 8 節 例 2"
},
"miss": {
"tf": "比例阻尼 [C] = 0.5[K] 轉到模態座標仍是對角 diag(0.2, 0.5)，模態不會被阻尼混在一起，所以振型不變、仍是實數，這句是對的。"
}
}
]
};
