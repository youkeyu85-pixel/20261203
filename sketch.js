// 宣告 p5.js 畫布與開始設定面板 DOM 元素變數
let p5Canvas; // 儲存 p5.js 建立的 2D 畫布
let setupPanelDiv; // 開始畫面設定面板容器
let nicknameInput; // 玩家暱稱輸入框
let fruitSelect; // 水果頭造型選單
let shirtColorPicker; // 上衣顏色選擇器
let hairColorPicker; // 頭髮顏色選擇器
let hatCheckbox; // 是否戴帽子勾選框
let backpackCheckbox; // 是否背背包勾選框
let petCheckbox; // 是否帶寵物勾選框
let startGameButton; // 開始遊戲按鈕

// 儲存四選一數學選擇題互動按鈕的 hit 區域（供滑鼠點擊作答）
let quizOptionRects = []; // 儲存 4 個選項按鈕的螢幕矩形範圍
let quizCloseRect = null; // 儲存關閉題目按鈕的螢幕矩形範圍

// p5.js 初始化函式，程式啟動時執行一次
function setup() { // 開始 p5 setup
  p5Canvas = createCanvas(windowWidth, windowHeight); // 建立與視窗同大小的 p5 畫布
  p5Canvas.position(0, 0); // 將 p5 畫布固定在左上角
  p5Canvas.style('z-index', '2'); // 讓 p5 畫布位於 Three.js 畫布之上
  p5Canvas.style('pointer-events', 'none'); // 讓滑鼠事件穿透 p5 畫布不被阻擋

  initThreeScene(); // 初始化 Three.js 3D 場景
  createSetupUI(); // 建立遊戲開始前的玩家角色設定介面
} // 結束 p5 setup

// 建立遊戲開始前的玩家設定面板（暱稱、上衣顏色、頭髮顏色、帽子、背包、寵物）
function createSetupUI() { // 開始建立設定 UI
  setupPanelDiv = createDiv(''); // 建立設定面板容器
  setupPanelDiv.position(24, 24); // 設定面板位置於左上角
  setupPanelDiv.style('z-index', '10'); // 置於畫布最上層以便操作表單
  setupPanelDiv.style('background', 'rgba(255, 255, 255, 0.92)'); // 半透明白色卡片背景
  setupPanelDiv.style('padding', '18px 20px'); // 內距設定
  setupPanelDiv.style('border-radius', '14px'); // 圓角邊框
  setupPanelDiv.style('box-shadow', '0 10px 25px rgba(15, 23, 42, 0.18)'); // 柔和陰影
  setupPanelDiv.style('font-family', 'sans-serif'); // 字型設定
  setupPanelDiv.style('color', '#0f172a'); // 文字顏色
  setupPanelDiv.style('min-width', '250px'); // 最小寬度

  const titleEl = createElement('h3', '玩家角色設定'); // 面板標題
  titleEl.style('margin', '0 0 12px 0'); // 標題外距
  titleEl.style('font-size', '18px'); // 字級大小
  setupPanelDiv.child(titleEl); // 加入面板

  // 1. 輸入暱稱
  const nameLabel = createDiv('玩家暱稱：'); // 暱稱標籤
  nameLabel.style('margin-bottom', '4px'); // 下方間距
  nameLabel.style('font-size', '14px'); // 字級
  setupPanelDiv.child(nameLabel); // 加入面板

  nicknameInput = createInput('快樂旅人'); // 建立暱稱輸入框並設定預設值
  nicknameInput.style('width', '100%'); // 滿版寬度
  nicknameInput.style('box-sizing', 'border-box'); // 含內距計算寬度
  nicknameInput.style('padding', '6px 8px'); // 內距
  nicknameInput.style('margin-bottom', '10px'); // 下方間距
  nicknameInput.style('border', '1px solid #cbd5e1'); // 邊框
  nicknameInput.style('border-radius', '6px'); // 圓角
  setupPanelDiv.child(nicknameInput); // 加入面板

  // 水果頭造型選擇
  const fruitLabel = createDiv('水果頭造型（1:15 大頭）：'); // 水果頭標籤
  fruitLabel.style('margin-bottom', '4px'); // 下方間距
  fruitLabel.style('font-size', '14px'); // 字級
  setupPanelDiv.child(fruitLabel); // 加入面板

  fruitSelect = createSelect(); // 建立水果頭下拉選單
  fruitSelect.option('蘋果', 'apple'); // 蘋果選項
  fruitSelect.option('橘子', 'orange'); // 橘子選項
  fruitSelect.option('草莓', 'strawberry'); // 草莓選項
  fruitSelect.option('檸檬', 'lemon'); // 檸檬選項
  fruitSelect.option('葡萄', 'grape'); // 葡萄選項
  fruitSelect.style('width', '100%'); // 滿版寬度
  fruitSelect.style('padding', '6px 8px'); // 內距
  fruitSelect.style('margin-bottom', '10px'); // 下方間距
  fruitSelect.style('border', '1px solid #cbd5e1'); // 邊框
  fruitSelect.style('border-radius', '6px'); // 圓角
  setupPanelDiv.child(fruitSelect); // 加入面板

  // 2. 上衣顏色與頭髮顏色
  const colorRow = createDiv(''); // 顏色並排容器
  colorRow.style('display', 'flex'); // 彈性排版
  colorRow.style('justify-content', 'space-between'); // 左右分散
  colorRow.style('gap', '12px'); // 間距
  colorRow.style('margin-bottom', '10px'); // 下方間距

  const shirtBox = createDiv(''); // 上衣顏色區塊
  const shirtLabel = createDiv('上衣顏色'); // 上衣標籤
  shirtLabel.style('font-size', '13px'); // 字級
  shirtColorPicker = createColorPicker('#3b82f6'); // 上衣顏色選擇器
  shirtBox.child(shirtLabel); // 加入標籤
  shirtBox.child(shirtColorPicker); // 加入顏色選擇器

  const hairBox = createDiv(''); // 頭髮顏色區塊
  const hairLabel = createDiv('頭髮顏色'); // 頭髮標籤
  hairLabel.style('font-size', '13px'); // 字級
  hairColorPicker = createColorPicker('#18181b'); // 頭髮顏色選擇器
  hairBox.child(hairLabel); // 加入標籤
  hairBox.child(hairColorPicker); // 加入顏色選擇器

  colorRow.child(shirtBox); // 加入上衣色塊
  colorRow.child(hairBox); // 加入頭髮色塊
  setupPanelDiv.child(colorRow); // 加入面板

  // 3. 是否戴帽子、是否背背包、是否帶寵物
  hatCheckbox = createCheckbox(' 戴帽子', true); // 是否戴帽子勾選框
  hatCheckbox.style('display', 'block'); // 獨占一行
  hatCheckbox.style('margin-bottom', '6px'); // 下方間距
  hatCheckbox.style('font-size', '14px'); // 字級
  setupPanelDiv.child(hatCheckbox); // 加入面板

  backpackCheckbox = createCheckbox(' 背背包', true); // 是否背背包勾選框
  backpackCheckbox.style('display', 'block'); // 獨占一行
  backpackCheckbox.style('margin-bottom', '6px'); // 下方間距
  backpackCheckbox.style('font-size', '14px'); // 字級
  setupPanelDiv.child(backpackCheckbox); // 加入面板

  petCheckbox = createCheckbox(' 帶寵物', true); // 是否帶寵物勾選框
  petCheckbox.style('display', 'block'); // 獨占一行
  petCheckbox.style('margin-bottom', '14px'); // 下方間距
  petCheckbox.style('font-size', '14px'); // 字級
  setupPanelDiv.child(petCheckbox); // 加入面板

  // 開始遊戲按鈕
  startGameButton = createButton('開始遊玩'); // 建立開始按鈕
  startGameButton.style('width', '100%'); // 滿版寬度
  startGameButton.style('padding', '9px 12px'); // 內距
  startGameButton.style('background', '#2563eb'); // 藍色按鈕底色
  startGameButton.style('color', '#ffffff'); // 白字
  startGameButton.style('border', 'none'); // 無邊框
  startGameButton.style('border-radius', '8px'); // 圓角
  startGameButton.style('font-size', '15px'); // 字級
  startGameButton.style('font-weight', 'bold'); // 粗體
  startGameButton.style('cursor', 'pointer'); // 游標手勢
  startGameButton.mousePressed(onStartGameClicked); // 綁定點擊開始事件
  setupPanelDiv.child(startGameButton); // 加入面板
} // 結束建立設定 UI

// 使用者按下「開始遊玩」按鈕時執行
function onStartGameClicked() { // 開始處理開始遊戲
  const shirtHex = parseInt(shirtColorPicker.value().replace('#', ''), 16); // 轉換上衣顏色為 16 進位數值
  const hairHex = parseInt(hairColorPicker.value().replace('#', ''), 16); // 轉換頭髮顏色為 16 進位數值

  startPlayerGame({ // 呼叫 scene.js 建立玩家角色並開始遊戲
    nickname: nicknameInput.value(), // 玩家輸入暱稱
    fruitType: fruitSelect.value(), // 選擇水果頭
    shirtColor: shirtHex, // 上衣顏色
    hairColor: hairHex, // 頭髮顏色
    hasHat: hatCheckbox.checked(), // 是否戴帽子
    hasBackpack: backpackCheckbox.checked(), // 是否背背包
    hasPet: petCheckbox.checked() // 是否帶寵物
  }); // 結束呼叫

  setupPanelDiv.hide(); // 隱藏開始設定面板，進入遊玩模式
} // 結束處理開始遊戲

// 鍵盤按下事件：按下空白鍵可跳躍越過障礙物
function keyPressed() { // 開始處理鍵盤按下
  if (key === ' ' || keyCode === 32) { // 判斷是否按下空白鍵
    triggerPlayerJump(); // 觸發玩家跳躍
    return false; // 阻止瀏覽器預設捲動行為
  } // 結束空白鍵判斷
} // 結束處理鍵盤按下

// 繪製地圖上 5 個集章點的橘色圓圈標記（未答對：空心橘色圓圈；答對：實心橘色圓圈）
function drawStampCirclesOnMap() { // 開始繪製集章點圓圈
  const stampInfos = getStampOverlayInfos(); // 取得 5 個集章點投影資訊
  for (let i = 0; i < stampInfos.length; i++) { // 遍歷 5 個集章點
    const st = stampInfos[i]; // 取得單一集章點
    if (!st.visible) continue; // 若在攝影機後方則略過

    push(); // 保存繪圖狀態
    translate(st.screenX, st.screenY); // 移至集章點螢幕座標
    if (st.solved) { // 已答對：在原本地點畫上實心橘色圓圈
      fill(249, 115, 22, 235); // 實心橘色填滿
      stroke(154, 52, 18); // 深橘色外框
      strokeWeight(2.5); // 外框粗細
      ellipse(0, 0, 26, 26); // 繪製實心橘色圓圈
    } else { // 尚未答對：空心橘色圓圈
      noFill(); // 空心不填滿
      stroke(249, 115, 22); // 橘色邊框
      strokeWeight(3); // 圓圈線條粗細
      ellipse(0, 0, 26, 26); // 繪製空心橘色圓圈
    } // 結束實心/空心判斷

    fill(15, 23, 42, 210); // 集章點編號小標籤底色
    noStroke(); // 無邊框
    textAlign(CENTER, BOTTOM); // 置中對齊底部
    textSize(11); // 小字體
    text(`集章 ${st.index + 1}`, 0, -16); // 標示集章點編號
    pop(); // 還原繪圖狀態
  } // 結束迴圈
} // 結束繪製集章點圓圈

// 繪製左上角集章打勾進度與全部完成訊息
function drawTopLeftStampProgress() { // 開始繪製左上角進度
  const progress = getStampProgressSummary(); // 取得進度摘要

  push(); // 保存狀態
  const cardX = 18; // 卡片左邊界
  const cardY = 18; // 卡片上邊界
  const cardW = 280; // 卡片寬度
  const cardH = progress.isAllCompleted ? 112 : 84; // 全部完成時增加完成訊息高度

  fill(15, 23, 42, 220); // 深色半透明卡片背景
  stroke(148, 163, 184, 120); // 細邊框
  strokeWeight(1); // 邊框粗細
  rect(cardX, cardY, cardW, cardH, 12); // 繪製左上角進度卡片

  fill(255); // 白字
  noStroke(); // 無邊框
  textAlign(LEFT, TOP); // 左上對齊
  textSize(14); // 標題字級
  text(`集章考題進度：${progress.solvedCount} / ${progress.total}`, cardX + 14, cardY + 12); // 顯示答對數量

  // 繪製 5 個集章點打勾進度格（已答對顯示打勾 ✓）
  for (let i = 0; i < progress.stamps.length; i++) { // 遍歷 5 個集章點
    const item = progress.stamps[i]; // 取得狀態
    const boxX = cardX + 14 + i * 50; // 每一格 X 位置
    const boxY = cardY + 38; // 每一格 Y 位置
    const boxSize = 34; // 每一格大小

    if (item.solved) { // 已答對顯示打勾
      fill(34, 197, 94); // 綠色打勾底色
      stroke(187, 247, 208); // 淺綠邊框
      strokeWeight(1.5); // 邊框粗細
      rect(boxX, boxY, boxSize, boxSize, 8); // 繪製打勾方格

      stroke(255); // 白色打勾線條
      strokeWeight(3); // 打勾粗細
      noFill(); // 不填滿
      line(boxX + 9, boxY + 18, boxX + 15, boxY + 24); // 打勾左斜筆畫
      line(boxX + 15, boxY + 24, boxX + 26, boxY + 11); // 打勾右長筆畫
    } else { // 尚未答對顯示空白編號格
      fill(30, 41, 59); // 深灰底色
      stroke(100, 116, 139); // 灰邊框
      strokeWeight(1.5); // 邊框粗細
      rect(boxX, boxY, boxSize, boxSize, 8); // 繪製未完成格

      fill(203, 213, 225); // 淺灰文字
      noStroke(); // 無邊框
      textAlign(CENTER, CENTER); // 置中對齊
      textSize(13); // 字級
      text(`${i + 1}`, boxX + boxSize / 2, boxY + boxSize / 2 + 1); // 顯示題號
    } // 結束打勾判斷
  } // 結束 5 格迴圈

  // 全部答對時顯示完成訊息
  if (progress.isAllCompleted) { // 5 題皆答對
    fill(250, 204, 21); // 金黃色完成訊息文字
    noStroke(); // 無邊框
    textAlign(LEFT, TOP); // 左上對齊
    textSize(14); // 字級
    text('🎉 恭喜全部答對，5 個集章已完成！', cardX + 14, cardY + 82); // 完成訊息
  } // 結束全部完成判斷

  pop(); // 還原狀態
} // 結束繪製左上角進度

// 繪製四選一數學選擇題面板（答錯時顯示明顯打叉符號 ✕）
function drawMathQuizPanel() { // 開始繪製數學選擇題面板
  const quiz = getActiveMathQuiz(); // 取得目前考題
  quizOptionRects = []; // 清空選項按鈕座標
  quizCloseRect = null; // 清空關閉按鈕座標

  if (!quiz) return; // 無作答中考題則返回

  const panelW = min(460, width - 36); // 題目面板寬度
  const panelH = 310; // 題目面板高度
  const panelX = (width - panelW) / 2; // 水平置中 X
  const panelY = (height - panelH) / 2; // 垂直置中 Y

  push(); // 保存狀態

  // 半透明遮罩背景
  fill(15, 23, 42, 120); // 柔和遮罩
  noStroke(); // 無邊框
  rect(0, 0, width, height); // 覆蓋全螢幕

  // 考題卡片本體
  fill(255, 255, 255, 248); // 近純白卡片
  stroke(249, 115, 22); // 橘色邊框呼應集章點
  strokeWeight(2.5); // 邊框粗細
  rect(panelX, panelY, panelW, panelH, 16); // 繪製考題卡片

  // 標題列：第幾題與所在集章點
  fill(249, 115, 22); // 橘色標題字
  noStroke(); // 無邊框
  textAlign(LEFT, TOP); // 左上對齊
  textSize(13); // 小標題字級
  text(`集章點 #${quiz.stampNumber}（${quiz.locationName}）— 數學選擇題`, panelX + 20, panelY + 16); // 標示題號與地點

  // 右上角關閉按鈕（✕）
  const closeSize = 28; // 關閉按鈕大小
  const closeX = panelX + panelW - closeSize - 14; // 關閉按鈕 X
  const closeY = panelY + 12; // 關閉按鈕 Y
  quizCloseRect = { x: closeX, y: closeY, w: closeSize, h: closeSize }; // 記錄關閉按鈕範圍

  fill(241, 245, 249); // 淺灰按鈕底
  rect(closeX, closeY, closeSize, closeSize, 8); // 繪製關閉鈕
  stroke(71, 85, 105); // 深灰打叉線條
  strokeWeight(2); // 線條粗細
  line(closeX + 8, closeY + 8, closeX + closeSize - 8, closeY + closeSize - 8); // 叉號第一筆
  line(closeX + closeSize - 8, closeY + 8, closeX + 8, closeY + closeSize - 8); // 叉號第二筆

  // 數學題目文字
  fill(15, 23, 42); // 深色題目字
  noStroke(); // 無邊框
  textAlign(LEFT, TOP); // 左上對齊
  textSize(16); // 題目字級
  text(quiz.question, panelX + 20, panelY + 44, panelW - 40, 52); // 繪製題目文字

  // 答錯時顯示打叉符號（✕）提示
  if (quiz.showWrongCross) { // 若剛答錯
    const crossCenterX = panelX + panelW - 42; // 打叉符號中心 X
    const crossCenterY = panelY + 84; // 打叉符號中心 Y
    push(); // 保存狀態
    fill(254, 226, 226); // 淺紅底圓
    stroke(239, 68, 68); // 紅色邊框
    strokeWeight(2); // 邊框粗細
    ellipse(crossCenterX, crossCenterY, 32, 32); // 繪製打叉徽章圓圈

    stroke(220, 38, 38); // 鮮紅打叉符號
    strokeWeight(3.5); // 符號線條粗細
    line(crossCenterX - 8, crossCenterY - 8, crossCenterX + 8, crossCenterY + 8); // 打叉左斜筆
    line(crossCenterX + 8, crossCenterY - 8, crossCenterX - 8, crossCenterY + 8); // 打叉右斜筆
    pop(); // 還原狀態
  } // 結束打叉符號繪製

  // 四個選項按鈕（2x2 排列）
  const optionLabels = ['A', 'B', 'C', 'D']; // 選項代號
  const gapX = 12; // 左右間距
  const gapY = 12; // 上下間距
  const optW = (panelW - 40 - gapX) / 2; // 單一選項寬度
  const optH = 44; // 單一選項高度
  const gridStartY = panelY + 112; // 選項起點 Y

  for (let i = 0; i < 4; i++) { // 繪製四個選項按鈕
    const col = i % 2; // 欄索引（0 或 1）
    const row = floor(i / 2); // 列索引（0 或 1）
    const ox = panelX + 20 + col * (optW + gapX); // 按鈕 X
    const oy = gridStartY + row * (optH + gapY); // 按鈕 Y

    quizOptionRects.push({ optionIndex: i, x: ox, y: oy, w: optW, h: optH }); // 存入點擊偵測陣列

    const isHover = mouseX >= ox && mouseX <= ox + optW && mouseY >= oy && mouseY <= oy + optH; // 滑鼠懸停判斷
    fill(isHover ? '#ffedd5' : '#f8fafc'); // 懸停時呈現淺橘色
    stroke(isHover ? '#f97316' : '#cbd5e1'); // 邊框顏色
    strokeWeight(1.8); // 邊框粗細
    rect(ox, oy, optW, optH, 10); // 繪製選項按鈕

    fill(15, 23, 42); // 選項文字顏色
    noStroke(); // 無邊框
    textAlign(LEFT, CENTER); // 左對齊垂直置中
    textSize(14); // 選項字級
    const optText = quiz.options[i] || ''; // 取得選項內容
    text(`${optionLabels[i]}. ${optText}`, ox + 12, oy + optH / 2 + 1); // 繪製選項文字
  } // 結束四個選項迴圈

  // 底部說明文字
  fill(100, 116, 139); // 灰色說明字
  noStroke(); // 無邊框
  textAlign(CENTER, BOTTOM); // 置中對齊底部
  textSize(12); // 小字體
  text('點擊四個選項作答：答對轉為實心橘色圓圈並打勾；答錯顯示打叉 ✕', panelX + panelW / 2, panelY + panelH - 12); // 提示文字

  pop(); // 還原狀態
} // 結束繪製數學選擇題面板

// 檢查滑鼠點擊是否落在數學選擇題的選項或關閉按鈕上
function tryHandleMathQuizClick(mx, my) { // 開始檢查考題點擊
  const quiz = getActiveMathQuiz(); // 取得目前考題
  if (!quiz) return false; // 無開啟考題

  if (quizCloseRect && mx >= quizCloseRect.x && mx <= quizCloseRect.x + quizCloseRect.w && my >= quizCloseRect.y && my <= quizCloseRect.y + quizCloseRect.h) { // 點擊關閉按鈕
    closeMathQuiz(); // 關閉考題
    return true; // 已處理點擊
  } // 結束關閉按鈕判斷

  for (let i = 0; i < quizOptionRects.length; i++) { // 檢查四個選項按鈕
    const r = quizOptionRects[i]; // 取得按鈕矩形
    if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) { // 點擊中選項
      submitMathQuizOption(r.optionIndex); // 送出作答
      return true; // 已處理點擊
    } // 結束點擊判斷
  } // 結束選項迴圈

  return true; // 考題開啟時攔截面板外點擊避免誤走動
} // 結束檢查考題點擊

// p5.js 每一幀執行的繪製迴圈
function draw() { // 開始 p5 draw
  clear(); // 清空 p5 2D 畫布並保持透明，讓底層 3D 場景完整顯示
  renderThreeScene(); // 更新並繪製 Three.js 3D 場景

  // 遊戲開始後，繪製集章點空心/實心橘色圓圈、玩家暱稱與左上角打勾進度
  if (isGameStarted) { // 遊玩模式繪製 HUD 與標記
    drawStampCirclesOnMap(); // 繪製 5 個集章點（未答對：空心橘色圓圈；答對：實心橘色圓圈）

    const labelInfo = getPlayerScreenLabelInfo(); // 取得玩家頭頂螢幕座標
    if (labelInfo) { // 若玩家在畫面內
      push(); // 保存 p5 繪圖狀態
      textAlign(CENTER, BOTTOM); // 置中對齊底部
      textSize(14); // 暱稱文字大小
      const badgeW = max(64, textWidth(labelInfo.nickname) + 18); // 計算標籤底框寬度
      fill(15, 23, 42, 200); // 半透明深色底框
      noStroke(); // 無邊框
      rect(labelInfo.x - badgeW / 2, labelInfo.y - 26, badgeW, 24, 10); // 繪製暱稱膠囊標籤
      fill(255); // 白字
      text(labelInfo.nickname, labelInfo.x, labelInfo.y - 8); // 繪製玩家暱稱
      pop(); // 還原 p5 繪圖狀態
    } // 結束暱稱繪製

    drawTopLeftStampProgress(); // 繪製左上角打勾進度與全部完成訊息
    drawMathQuizPanel(); // 若正在作答則繪製四選一數學選擇題面板（含答錯打叉符號）

    push(); // 保存狀態
    fill(15, 23, 42, 175); // 深色半透明提示底框
    noStroke(); // 無邊框
    rect(16, height - 42, 540, 28, 8); // 左下角提示框
    fill(255); // 白字
    textSize(12); // 小字體
    textAlign(LEFT, CENTER); // 左對齊
    text('左鍵點擊跨島前往橘色集章點解數學題｜空白鍵跳躍｜拖曳旋轉｜滾輪縮放', 26, height - 28); // 操作說明
    pop(); // 還原狀態
  } // 結束遊玩模式繪製
} // 結束 p5 draw

// 滑鼠按鍵按下事件
function mousePressed() { // 開始處理滑鼠按下
  if (mouseButton === LEFT) { // 判斷是否按下滑鼠左鍵
    if (isGameStarted && getActiveMathQuiz()) { // 數學考題開啟時優先處理作答點擊
      tryHandleMathQuizClick(mouseX, mouseY); // 處理選項或關閉點擊
      return; // 不觸發攝影機拖曳或走路
    } // 結束考題點擊攔截
    isMouseDown = true; // 標記滑鼠左鍵已按下
    mouseDownStartPos = { x: mouseX, y: mouseY }; // 記錄按下起點座標
    previousMousePosition = { x: mouseX, y: mouseY }; // 記錄前一次滑鼠座標
  } // 結束左鍵判斷
} // 結束處理滑鼠按下

// 滑鼠按鍵放開事件（若位移很小視為點擊，讓玩家沿著道路移動到該位置）
function mouseReleased() { // 開始處理滑鼠放開
  if (isMouseDown && mouseButton === LEFT) { // 確認原本是左鍵按下
    const moveDist = dist(mouseDownStartPos.x, mouseDownStartPos.y, mouseX, mouseY); // 計算按下與放開距離
    if (moveDist < 6) { // 位移小於 6 像素判定為單純點擊而非拖曳旋轉攝影機
      handlePlayerClickMove(mouseX, mouseY); // 讓玩家沿道路前往其他島（可出防護網、防走水面）
    } // 結束點擊判斷
  } // 結束左鍵判斷
  isMouseDown = false; // 重置滑鼠左鍵按下狀態
} // 結束處理滑鼠放開

// 滑鼠游標移動事件：上下移動調整攝影機視角由 50 度到 20 度
function mouseMoved() { // 開始處理滑鼠移動
  const safeHeight = height > 0 ? height : 1; // 避免除以 0 的安全高度值
  const targetFov = map(mouseY, 0, safeHeight, 50, 20); // 將游標 Y 位置由上到下映射為 50 度到 20 度
  cameraFov = constrain(targetFov, 20, 50); // 將視角限制在 20 到 50 度之間
  updateCameraPosition(); // 更新攝影機視角與位置
} // 結束處理滑鼠移動

// 滑鼠拖曳事件：按住左鍵移動時旋轉攝影機角度
function mouseDragged() { // 開始處理滑鼠拖曳
  if (isMouseDown) { // 確認滑鼠左鍵處於按下狀態
    const dx = mouseX - previousMousePosition.x; // 計算水平移動量
    const dy = mouseY - previousMousePosition.y; // 計算垂直移動量

    cameraAngleX += dx * 0.01; // 依水平移動量旋轉攝影機水平角
    cameraAngleY = constrain(cameraAngleY + dy * 0.01, radians(10), radians(80)); // 依垂直移動量調整俯仰角並限制範圍

    previousMousePosition = { x: mouseX, y: mouseY }; // 更新前一次滑鼠位置
    updateCameraPosition(); // 更新攝影機位置
  } // 結束按下狀態判斷
} // 結束處理滑鼠拖曳

// 滑鼠滾輪事件：改變 viewSize 縮放場景
function mouseWheel(event) { // 開始處理滑鼠滾輪
  viewSize += event.deltaY * 0.001; // 依滾輪捲動方向調整 viewSize
  viewSize = constrain(viewSize, 0.4, 2.5); // 限制 viewSize 縮放範圍
  updateCameraPosition(); // 更新攝影機距離
  return false; // 阻止瀏覽器預設捲動行為
} // 結束處理滑鼠滾輪

// 瀏覽器視窗大小改變事件
function windowResized() { // 開始處理視窗縮放
  resizeCanvas(windowWidth, windowHeight); // 重新調整 p5 畫布大小
  resizeThreeScene(windowWidth, windowHeight); // 同步調整 Three.js 攝影機與渲染器大小
} // 結束處理視窗縮放