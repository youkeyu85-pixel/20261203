// 宣告 Three.js 核心物件與攝影機控制狀態變數
let scene; // Three.js 3D 場景物件
let camera; // Three.js 透視攝影機物件
let renderer; // Three.js WebGL 渲染器物件

let cameraAngleX = Math.PI / 4; // 攝影機水平旋轉角（預設 45 度）
let cameraAngleY = Math.PI / 4; // 攝影機垂直俯視角（預設從右上方 45 度往下看）
let cameraFov = 35; // 攝影機視角 FOV（限制在 20 到 50 度之間）
let viewSize = 1.15; // 攝影機距離縮放倍率（由滑鼠滾輪調整）

let isMouseDown = false; // 紀錄滑鼠左鍵是否處於按下狀態
let mouseDownStartPos = { x: 0, y: 0 }; // 紀錄滑鼠左鍵按下瞬間的螢幕座標（用於區分點擊與拖曳）
let previousMousePosition = { x: 0, y: 0 }; // 紀錄前一次滑鼠游標座標

let pedestrians = []; // 儲存所有走路路人與騎腳踏車公仔的陣列
let obstacles = []; // 儲存物品碰撞體（防護網未加入阻擋清單，讓玩家可自由走出防護網）
let walkableWalkways = []; // 儲存所有可行走區域（五塊陸地與連接橋樑）
let roadGraphNodes = []; // 儲存道路節點（各島出入口與橋樑起訖／中點，用於沿著道路前往其他島）
let protectiveNets = []; // 儲存場景中的防護網群組參考
let waterMesh = null; // 儲存水面網格供滑鼠射線偵測使用

let playerEntity = null; // 儲存玩家角色實體、跳躍垂直速度與沿路移動佇列
let playerNickname = '冒險者'; // 玩家暱稱預設值
let isGameStarted = false; // 紀錄遊戲是否已開始（開始後才允許玩家點擊移動與越障）

let ferrisWheelGroup = null; // 儲存摩天輪轉輪群組參考
let ferrisCabins = []; // 儲存摩天輪車廂群組陣列（保持車廂朝下不倒立）
let carouselPlatform = null; // 儲存旋轉木馬轉盤群組參考
let carouselHorses = []; // 儲存旋轉木馬上上下起伏的木馬陣列
let animClock = 0; // 累積動畫時間變數，供人物手腳、踩踏與遊樂設施使用

// 5 個集章點與數學選擇題狀態變數
let stampPoints = []; // 儲存 5 個集章點資料、3D 圓圈網格與答題狀態
let activeQuizStampIndex = -1; // 目前正在作答的集章點索引（-1 表示無開啟考題）
let lastWrongFeedbackTimer = 0; // 答錯打叉符號的顯示計時器（影格數）

const raycaster = new THREE.Raycaster(); // 建立射線投射器用於滑鼠點擊 3D 地面
const pointerNDC = new THREE.Vector2(); // 建立正規化裝置座標向量 (-1 到 1)

const ISLAND_SIZE = 10.5; // 單塊方形陸地邊長

// 定義五塊方形陸地中心座標（共用供橋樑、設施、樹木、防護網、集章點與行人路徑使用）
const ISLAND_CENTERS = [ // 開始定義五塊方形陸地座標
  { x: -15, y: 0, z: -10, name: '摩天輪區' }, // 陸地 0：左後（摩天輪）
  { x: 15, y: 0, z: -10, name: '旋轉木馬區' },  // 陸地 1：右後（旋轉木馬）
  { x: -13, y: 0, z: 12, name: '碰碰車區' },   // 陸地 2：左前（碰碰車）
  { x: 13, y: 0, z: 12, name: '迎賓廣場區' },    // 陸地 3：右前（迎賓拱門與廣場）
  { x: 0, y: 0, z: 1, name: '中央樂園廣場' }      // 陸地 4：正中央（中央廣場）
]; // 結束五塊陸地座標定義

// 定義 5 個集章點對應的四選一數學選擇題資料
const MATH_QUIZ_BANK = [ // 開始定義 5 道四選一數學選擇題
  { // 第 1 題（摩天輪集章點）
    question: '摩天輪一圈有 8 個車廂，3 個摩天輪共有幾個車廂？', // 題目敘述
    options: ['16 個', '24 個', '28 個', '32 個'], // 四個選項
    answerIndex: 1 // 正確選項索引（24 個）
  }, // 結束第 1 題
  { // 第 2 題（旋轉木馬集章點）
    question: '旋轉木馬有 6 匹木馬，每匹木馬有 4 條腿，共有幾條腿？', // 題目敘述
    options: ['18 條', '20 條', '24 條', '26 條'], // 四個選項
    answerIndex: 2 // 正確選項索引（24 條）
  }, // 結束第 2 題
  { // 第 3 題（碰碰車集章點）
    question: '碰碰車場有 15 台車，開走 7 台後，又開來 4 台，現在有幾台？', // 題目敘述
    options: ['10 台', '11 台', '12 台', '14 台'], // 四個選項
    answerIndex: 2 // 正確選項索引（12 台）
  }, // 結束第 3 題
  { // 第 4 題（迎賓廣場集章點）
    question: '門票一張 35 元，買 2 張一共需要多少元？', // 題目敘述
    options: ['55 元', '65 元', '70 元', '75 元'], // 四個選項
    answerIndex: 2 // 正確選項索引（70 元）
  }, // 結束第 4 題
  { // 第 5 題（中央廣場集章點）
    question: '計算 48 ÷ 6 + 9 的結果是多少？', // 題目敘述
    options: ['15', '17', '19', '21'], // 四個選項
    answerIndex: 1 // 正確選項索引（17）
  } // 結束第 5 題
]; // 結束數學題庫定義

// 初始化 Three.js 3D 場景與所有遊樂園物件
function initThreeScene() { // 開始初始化 3D 場景
  scene = new THREE.Scene(); // 建立 3D 場景實例
  scene.background = new THREE.Color(0xcbeafe); // 設定淡天藍色背景避免全黑畫面
  scene.fog = new THREE.FogExp2(0xcbeafe, 0.004); // 加入淡淡的遠景霧氣增加空間深度

  obstacles = []; // 初始化障礙物碰撞清單
  walkableWalkways = []; // 初始化可行走地面清單
  roadGraphNodes = []; // 初始化道路節點圖
  protectiveNets = []; // 初始化防護網清單
  stampPoints = []; // 初始化 5 個集章點陣列
  activeQuizStampIndex = -1; // 重置目前作答中的集章點索引
  lastWrongFeedbackTimer = 0; // 重置答錯打叉顯示計時器

  const width = window.innerWidth || 800; // 取得視窗寬度（若為 0 則 fallback 為 800）
  const height = window.innerHeight || 600; // 取得視窗高度（若為 0 則 fallback 為 600）

  camera = new THREE.PerspectiveCamera(cameraFov, width / height, 0.1, 600); // 建立透視攝影機

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false }); // 建立 WebGL 渲染器並開啟反鋸齒
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); // 設定裝置像素比提升清晰度
  renderer.setSize(width, height); // 設定渲染器畫布大小
  renderer.shadowMap.enabled = true; // 啟用陰影貼圖渲染
  renderer.shadowMap.type = THREE.PCFSoftShadowMap; // 設定柔和陰影類型

  renderer.domElement.style.position = 'fixed'; // 將 Three.js 畫布固定於視窗
  renderer.domElement.style.top = '0'; // 對齊視窗頂部
  renderer.domElement.style.left = '0'; // 對齊視窗左側
  renderer.domElement.style.zIndex = '1'; // 設為底層圖層（p5 畫布會在上方）
  renderer.domElement.style.display = 'block'; // 避免行內元素產生多餘間隙

  document.body.appendChild(renderer.domElement); // 將 Three.js 畫布加入網頁 body

  setupLights(); // 建立環境光與柔和陰影平行光源
  createWater(); // 建立淡藍色水面
  createFiveIslandsAndBridges(); // 建立五塊方形陸地、確實銜接兩島的黃色欄杆橋與道路節點圖
  createProtectiveNets(); // 建立防護網（允許玩家自由走出防護網）
  createAmusementRides(); // 建立摩天輪、旋轉木馬、碰碰車與遊樂園拱門
  createDecorations(); // 建立多邊形樹（綠/紫多面體球）、長椅與路燈
  createStampPoints(); // 建立地圖上 5 個集章點（初始為空心橘色圓圈）
  createPedestrians(); // 建立多位不同造型與配件的路人與騎腳踏車公仔
  updateCameraPosition(); // 依初始角度與視角更新攝影機位置
} // 結束初始化 3D 場景

// 建立 5 個集章點（初始皆為空心橘色圓圈；答對後改為實心橘色圓圈）
function createStampPoints() { // 開始建立 5 個集章點
  const topY = 0.77; // 略高於陸地頂面避免 Z-fighting 閃爍
  const hollowRadius = 1.05; // 橘色圓圈半徑
  const ringTube = 0.14; // 空心圓圈邊框粗細

  const hollowGeo = new THREE.RingGeometry(hollowRadius - ringTube, hollowRadius, 32); // 空心橘色圓圈幾何體
  const solidGeo = new THREE.CircleGeometry(hollowRadius, 32); // 實心橘色圓圈幾何體

  const orangeMat = new THREE.MeshBasicMaterial({ // 橘色圓圈材質
    color: 0xf97316, // 明亮橘色
    side: THREE.DoubleSide // 雙面可見
  }); // 結束橘色材質設定

  ISLAND_CENTERS.forEach((island, idx) => { // 為每座島嶼建立 1 個集章點（共 5 個）
    const stampGroup = new THREE.Group(); // 集章點群組

    const hollowMesh = new THREE.Mesh(hollowGeo, orangeMat); // 建立空心橘色圓圈網格
    hollowMesh.rotation.x = -Math.PI / 2; // 轉為水平平鋪於地面
    hollowMesh.visible = true; // 初始顯示空心橘色圓圈
    stampGroup.add(hollowMesh); // 加入群組

    const solidMesh = new THREE.Mesh(solidGeo, orangeMat); // 建立實心橘色圓圈網格
    solidMesh.rotation.x = -Math.PI / 2; // 轉為水平平鋪於地面
    solidMesh.visible = false; // 初始隱藏，答對後顯示
    stampGroup.add(solidMesh); // 加入群組

    stampGroup.position.set(island.x, topY, island.z); // 設定集章點於島嶼位置
    scene.add(stampGroup); // 加入 3D 場景

    const quizData = MATH_QUIZ_BANK[idx % MATH_QUIZ_BANK.length]; // 取得該集章點對應的數學選擇題
    stampPoints.push({ // 存入集章點狀態陣列
      index: idx, // 集章點編號（0 ~ 4）
      name: island.name, // 島嶼名稱
      x: island.x, // 世界 X 座標
      y: topY, // 世界 Y 座標
      z: island.z, // 世界 Z 座標
      solved: false, // 是否已答對集章（false = 空心橘色圓圈，true = 實心橘色圓圈）
      triggeredOnce: false, // 避免同一次踏入重複彈出同一題
      group: stampGroup, // 3D 群組參考
      hollowMesh: hollowMesh, // 空心橘色圓圈網格
      solidMesh: solidMesh, // 實心橘色圓圈網格
      question: quizData.question, // 數學選擇題題目
      options: quizData.options, // 四個選項陣列
      answerIndex: quizData.answerIndex // 正確選項索引
    }); // 結束存入集章點
  }); // 結束 5 個集章點建立迴圈
} // 結束建立 5 個集章點

// 更新指定集章點為「已答對」：原本地點改為實心橘色圓圈，並關閉考題面板
function markStampSolved(stampIndex) { // 開始標記集章點已答對
  const sp = stampPoints[stampIndex]; // 取得集章點
  if (!sp) return; // 防呆檢查
  sp.solved = true; // 標記為已答對
  if (sp.hollowMesh) sp.hollowMesh.visible = false; // 隱藏空心橘色圓圈
  if (sp.solidMesh) sp.solidMesh.visible = true; // 在原本地點顯示實心橘色圓圈
  activeQuizStampIndex = -1; // 關閉目前考題視窗
  lastWrongFeedbackTimer = 0; // 清除打叉提示
} // 結束標記集章點已答對

// 取得所有集章點的狀態與 2D 螢幕投影座標（供 p5.js 繪製空心/實心橘色圓圈與左上角進度）
function getStampOverlayInfos() { // 開始取得集章點 2D 投影資訊
  if (!camera) return []; // 攝影機未就緒則回傳空陣列

  const w = window.innerWidth || 800; // 視窗寬度
  const h = window.innerHeight || 600; // 視窗高度
  const list = []; // 輸出陣列

  for (let i = 0; i < stampPoints.length; i++) { // 遍歷 5 個集章點
    const sp = stampPoints[i]; // 取得集章點
    const worldPt = new THREE.Vector3(sp.x, sp.y, sp.z); // 3D 世界座標
    const projected = worldPt.clone().project(camera); // 投影至 NDC
    const visible = projected.z <= 1; // 是否在攝影機前方
    list.push({ // 存入螢幕投影資料
      index: sp.index, // 編號
      name: sp.name, // 名稱
      solved: sp.solved, // 是否已答對（true 畫實心橘色圓圈，false 畫空心橘色圓圈）
      visible: visible, // 是否可見
      screenX: (projected.x * 0.5 + 0.5) * w, // 螢幕 X
      screenY: (-projected.y * 0.5 + 0.5) * h // 螢幕 Y
    }); // 結束存入
  } // 結束迴圈

  return list; // 回傳集章點投影資訊
} // 結束取得集章點 2D 投影資訊

// 取得目前集章進度統計（已答對數、總題數、是否全部完成）
function getStampProgressSummary() { // 開始取得進度統計
  const total = stampPoints.length; // 總集章點數（5）
  let solvedCount = 0; // 已答對數量
  for (let i = 0; i < total; i++) { // 統計已答對數
    if (stampPoints[i].solved) solvedCount++; // 累加已答對數
  } // 結束統計迴圈
  return { // 回傳進度摘要
    solvedCount, // 已答對數
    total, // 總數
    isAllCompleted: total > 0 && solvedCount === total, // 是否全部答對完成
    stamps: stampPoints.map((s) => ({ index: s.index, name: s.name, solved: s.solved })) // 各點狀態
  }; // 結束回傳
} // 結束取得進度統計

// 取得目前開啟中的數學選擇題資料（若無則回傳 null）
function getActiveMathQuiz() { // 開始取得目前考題
  if (activeQuizStampIndex < 0 || activeQuizStampIndex >= stampPoints.length) return null; // 無開啟考題
  const sp = stampPoints[activeQuizStampIndex]; // 取得對應集章點
  return { // 回傳考題資訊
    stampIndex: sp.index, // 集章點索引
    stampNumber: sp.index + 1, // 第幾題（1 ~ 5）
    locationName: sp.name, // 所在島嶼名稱
    question: sp.question, // 數學題目
    options: sp.options, // 四個選項
    showWrongCross: lastWrongFeedbackTimer > 0 // 答錯時顯示打叉符號
  }; // 結束回傳
} // 結束取得目前考題

// 提交使用者選擇的數學選項（0 ~ 3）；答對畫實心橘色圓圈並更新進度，答錯顯示打叉符號
function submitMathQuizOption(optionIdx) { // 開始處理作答
  const quiz = getActiveMathQuiz(); // 取得目前考題
  if (!quiz) return { handled: false }; // 無作答中考題

  const sp = stampPoints[quiz.stampIndex]; // 取得集章點
  if (optionIdx === sp.answerIndex) { // 答對
    markStampSolved(quiz.stampIndex); // 原本地點改為實心橘色圓圈並關閉考題
    const progress = getStampProgressSummary(); // 更新進度
    return { // 回傳答對結果
      handled: true,
      correct: true,
      allCompleted: progress.isAllCompleted
    }; // 結束回傳
  } else { // 答錯
    lastWrongFeedbackTimer = 75; // 顯示打叉符號約 1.25 秒（以 60fps 估算）
    return { // 回傳答錯結果
      handled: true,
      correct: false,
      allCompleted: false
    }; // 結束回傳
  } // 結束答對答錯判斷
} // 結束處理作答

// 關閉目前開啟的數學選擇題視窗
function closeMathQuiz() { // 開始關閉考題
  activeQuizStampIndex = -1; // 清除目前作答索引
  lastWrongFeedbackTimer = 0; // 清除打叉提示
} // 結束關閉考題

// 檢查玩家是否走到尚未答對的集章點，若是則自動出該點的數學選擇題
function checkPlayerStampTrigger() { // 開始檢查集章點觸發
  if (!isGameStarted || !playerEntity) return; // 未開始或無玩家則略過
  if (activeQuizStampIndex !== -1) return; // 已有題目開啟中則不重複開啟

  const px = playerEntity.mesh.position.x; // 玩家 X
  const pz = playerEntity.mesh.position.z; // 玩家 Z

  for (let i = 0; i < stampPoints.length; i++) { // 遍歷 5 個集章點
    const sp = stampPoints[i]; // 取得集章點
    const dist = Math.hypot(px - sp.x, pz - sp.z); // 計算玩家與集章點距離

    if (dist <= 1.85) { // 進入集章點感應範圍
      if (!sp.solved && !sp.triggeredOnce) { // 尚未答對且本次尚未觸發
        sp.triggeredOnce = true; // 標記已觸發過
        activeQuizStampIndex = sp.index; // 開啟該集章點的數學選擇題
        lastWrongFeedbackTimer = 0; // 重置打叉狀態
        playerEntity.waypoints = []; // 停下腳步準備作答
        break; // 一次觸發一題
      } // 結束未答對判斷
    } else if (dist > 2.6) { // 離開集章點範圍後重置觸發旗標，方便再次走回作答
      sp.triggeredOnce = false; // 重置觸發旗標
    } // 結束距離判斷
  } // 結束迴圈
} // 結束檢查集章點觸發

// 註冊圓柱/圓形障礙物（vaultable: true 表示可跳躍越過）
function registerCircleObstacle(x, z, radius, height = 2.5, vaultable = false) { // 開始註冊圓形障礙物
  obstacles.push({ type: 'circle', x, z, radius, height, vaultable }); // 存入障礙物陣列
} // 結束註冊圓形障礙物

// 註冊旋轉方塊障礙物（vaultable: true 表示可跳躍越過）
function registerBoxObstacle(x, z, halfW, halfD, rotY = 0, height = 2.0, vaultable = false) { // 開始註冊方塊障礙物
  obstacles.push({ type: 'box', x, z, halfW, halfD, rotY, height, vaultable }); // 存入障礙物陣列
} // 結束註冊方塊障礙物

// 新增道路節點並建立雙向道路連線（供玩家沿著道路前往其他島）
function addRoadNode(id, x, z, kind = 'road', islandIndex = -1) { // 開始新增道路節點
  const node = { id, x, z, kind, islandIndex, neighbors: [] }; // 建立節點物件
  roadGraphNodes.push(node); // 存入道路節點陣列
  return node; // 回傳節點參考
} // 結束新增道路節點

// 連接兩個道路節點為雙向可走道路
function connectRoadNodes(nodeA, nodeB) { // 開始連接兩個道路節點
  if (!nodeA || !nodeB || nodeA === nodeB) return; // 略過無效或自連節點
  if (!nodeA.neighbors.includes(nodeB.id)) nodeA.neighbors.push(nodeB.id); // 加入 A -> B 連線
  if (!nodeB.neighbors.includes(nodeA.id)) nodeB.neighbors.push(nodeA.id); // 加入 B -> A 連線
} // 結束連接兩個道路節點

// 設定環境光與投射柔和陰影的平行光
function setupLights() { // 開始設定燈光
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.65); // 建立柔和環境光補足暗部亮度
  scene.add(ambientLight); // 將環境光加入場景

  const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x64748b, 0.45); // 建立半球光模擬天空與水面反射光
  hemiLight.position.set(0, 60, 0); // 設定半球光位置在上方
  scene.add(hemiLight); // 將半球光加入場景

  const dirLight = new THREE.DirectionalLight(0xfffbeb, 0.95); // 建立暖白平行光模擬陽光
  dirLight.position.set(28, 44, 28); // 將光源置於右上方高處
  dirLight.castShadow = true; // 啟用此平行光投射陰影

  dirLight.shadow.mapSize.width = 2048; // 設定陰影貼圖寬度為 2048
  dirLight.shadow.mapSize.height = 2048; // 設定陰影貼圖高度為 2048
  dirLight.shadow.camera.near = 2; // 設定陰影攝影機近平面
  dirLight.shadow.camera.far = 150; // 設定陰影攝影機遠平面
  dirLight.shadow.camera.left = -36; // 設定陰影範圍左邊界
  dirLight.shadow.camera.right = 36; // 設定陰影範圍右邊界
  dirLight.shadow.camera.top = 36; // 設定陰影範圍上邊界
  dirLight.shadow.camera.bottom = -36; // 設定陰影範圍下邊界
  dirLight.shadow.bias = -0.0005; // 調整陰影偏移量避免自遮擋條紋
  dirLight.shadow.radius = 3.5; // 增加柔和陰影擴散半徑

  scene.add(dirLight); // 將平行光加入場景
} // 結束設定燈光

// 建立淡藍色水面
function createWater() { // 開始建立水面
  const waterGeo = new THREE.PlaneGeometry(260, 260, 1, 1); // 建立寬 260、深 260 的水平面幾何體
  const waterMat = new THREE.MeshStandardMaterial({ // 建立水面標準材質
    color: 0x7dd3fc, // 淡藍色水色
    roughness: 0.25, // 適中粗糙度呈現柔和反光
    metalness: 0.08 // 微弱金屬感
  }); // 結束水面材質設定

  waterMesh = new THREE.Mesh(waterGeo, waterMat); // 結合幾何體與材質建立水面網格
  waterMesh.rotation.x = -Math.PI / 2; // 將平面旋轉為水平朝上
  waterMesh.position.y = -0.75; // 將水面放在方形陸地底部下方
  waterMesh.receiveShadow = true; // 允許水面接收陸地、橋樑與設施的柔和陰影
  scene.add(waterMesh); // 將水面加入場景
} // 結束建立水面

// 動態產生黃黑斜條紋 Canvas 貼圖
function createStripeTexture() { // 開始建立斜條紋貼圖
  const stripeCanvas = document.createElement('canvas'); // 建立記憶體中的 2D canvas
  stripeCanvas.width = 128; // 設定條紋貼圖寬度
  stripeCanvas.height = 128; // 設定條紋貼圖高度
  const ctx = stripeCanvas.getContext('2d'); // 取得 2D 繪圖環境

  ctx.fillStyle = '#facc15'; // 設定黃色底色
  ctx.fillRect(0, 0, 128, 128); // 填滿整個黃色底色

  ctx.fillStyle = '#18181b'; // 設定黑色條紋顏色
  for (let i = -128; i < 256; i += 32) { // 迴圈繪製斜向黑條紋
    ctx.beginPath(); // 開始繪製單一條紋路徑
    ctx.moveTo(i, 0); // 左上頂點
    ctx.lineTo(i + 16, 0); // 右上頂點
    ctx.lineTo(i - 16, 128); // 右下頂點
    ctx.lineTo(i - 32, 128); // 左下頂點
    ctx.closePath(); // 閉合平行四邊形路徑
    ctx.fill(); // 填滿黑色斜條紋
  } // 結束條紋繪製迴圈

  const texture = new THREE.CanvasTexture(stripeCanvas); // 將 canvas 轉換為 Three.js 貼圖
  texture.wrapS = THREE.RepeatWrapping; // 設定水平方向重複貼圖
  texture.wrapT = THREE.RepeatWrapping; // 設定垂直方向重複貼圖
  texture.repeat.set(3, 1); // 設定水平重複 3 次、垂直 1 次
  return texture; // 回傳產生的斜條紋貼圖
} // 結束建立斜條紋貼圖

// 建立五塊方形陸地與相連的黃色欄杆橋，並建立精準的跨島道路節點網路
function createFiveIslandsAndBridges() { // 開始建立五塊陸地與橋樑
  const stripeTex = createStripeTexture(); // 產生黃黑斜條紋貼圖
  const topBottomMat = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.65 }); // 陸地上下表面淺灰材質
  const sideStripeMat = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.45 }); // 陸地四個側面黃黑斜條紋材質

  const boxMaterials = [ // 依序指定立方體 6 個面的材質
    sideStripeMat, // 右側面（+X）黃黑斜條紋
    sideStripeMat, // 左側面（-X）黃黑斜條紋
    topBottomMat,  // 上表面（+Y）淺灰色
    topBottomMat,  // 下表面（-Y）淺灰色
    sideStripeMat, // 前側面（+Z）黃黑斜條紋
    sideStripeMat  // 後側面（-Z）黃黑斜條紋
  ]; // 結束材質陣列

  const islandGeo = new THREE.BoxGeometry(ISLAND_SIZE, 1.5, ISLAND_SIZE); // 建立寬 10.5、高 1.5、深 10.5 的方形陸地幾何體
  const islandGateNodes = [[], [], [], [], []]; // 每座島嶼對應的橋頭道路節點清單

  ISLAND_CENTERS.forEach((pos, idx) => { // 逐一建立五塊方形陸地
    const islandMesh = new THREE.Mesh(islandGeo, boxMaterials); // 建立陸地網格
    islandMesh.position.set(pos.x, pos.y, pos.z); // 設定陸地位置
    islandMesh.castShadow = true; // 允許陸地投射柔和陰影
    islandMesh.receiveShadow = true; // 允許陸地接收柔和陰影
    scene.add(islandMesh); // 將陸地加入場景

    // 記錄可行走的陸地矩形範圍
    walkableWalkways.push({
      type: 'box',
      x: pos.x,
      z: pos.z,
      halfW: ISLAND_SIZE / 2 - 0.1,
      halfD: ISLAND_SIZE / 2 - 0.1,
      rotY: 0,
      islandIndex: idx,
      isBridge: false
    }); // 結束記錄陸地可行走區域
  }); // 結束五塊陸地建立迴圈

  // 以中央陸地（索引 4）為核心連接四周四塊陸地，並連接外圍相鄰陸地形成完整遊樂園道路網
  const bridgePairs = [ // 定義所有橋樑連接的島嶼索引配對
    [4, 0], // 中央 <-> 摩天輪區
    [4, 1], // 中央 <-> 旋轉木馬區
    [4, 2], // 中央 <-> 碰碰車區
    [4, 3], // 中央 <-> 迎賓廣場區
    [0, 1], // 摩天輪區 <-> 旋轉木馬區
    [2, 3]  // 碰碰車區 <-> 迎賓廣場區
  ]; // 結束橋樑配對設定

  bridgePairs.forEach(([iA, iB], bIdx) => { // 逐一建立橋樑與橋樑道路節點
    const p1 = ISLAND_CENTERS[iA]; // 起點島嶼
    const p2 = ISLAND_CENTERS[iB]; // 終點島嶼
    createBridge(p1, p2); // 建立橋樑模型與可行走範圍

    const dx = p2.x - p1.x; // X 方向差值
    const dz = p2.z - p1.z; // Z 方向差值
    const len = Math.hypot(dx, dz) || 1; // 兩島中心距離
    const ux = dx / len; // 單位向量 X
    const uz = dz / len; // 單位向量 Z

    // 將橋頭節點放在各島嶼邊緣內側安全處（距離島心約 4.2），橋中點放在兩島中點，確保完整跨海走過橋樑
    const gateOffset = Math.min(4.2, len * 0.28); // 橋頭距離島心距離
    const gateA = addRoadNode(`bridge_${bIdx}_gateA`, p1.x + ux * gateOffset, p1.z + uz * gateOffset, 'gate', iA); // 島 A 側橋頭節點
    const midBridge = addRoadNode(`bridge_${bIdx}_mid`, (p1.x + p2.x) / 2, (p1.z + p2.z) / 2, 'bridge', -1); // 橋樑中點節點
    const gateB = addRoadNode(`bridge_${bIdx}_gateB`, p2.x - ux * gateOffset, p2.z - uz * gateOffset, 'gate', iB); // 島 B 側橋頭節點

    connectRoadNodes(gateA, midBridge); // 連接島 A 橋頭與橋樑中點
    connectRoadNodes(midBridge, gateB); // 連接橋樑中點與島 B 橋頭

    islandGateNodes[iA].push(gateA); // 記錄島 A 的橋頭節點
    islandGateNodes[iB].push(gateB); // 記錄島 B 的橋頭節點
  }); // 結束橋樑建立迴圈

  // 同一座島嶼內各橋頭節點彼此相連，讓角色在島內可走到任一座通往目標島的橋頭
  for (let i = 0; i < islandGateNodes.length; i++) { // 遍歷五座島嶼
    const gates = islandGateNodes[i]; // 取得該島所有橋頭節點
    for (let a = 0; a < gates.length; a++) { // 兩兩互連同一島內的橋頭
      for (let b = a + 1; b < gates.length; b++) { // 避免重複連線
        connectRoadNodes(gates[a], gates[b]); // 連接同島橋頭
      } // 結束內層迴圈
    } // 結束外層迴圈
  } // 結束同島橋頭連線迴圈
} // 結束建立五塊陸地與橋樑

// 建立防護網（半透明網格＋立柱，且不阻擋玩家走出防護網）
function createProtectiveNets() { // 開始建立防護網
  const topY = 0.75; // 陸地頂面高度
  const netMat = new THREE.MeshStandardMaterial({ // 半透明防護網材質
    color: 0x38bdf8, // 淺藍色網格
    transparent: true, // 啟用透明度
    opacity: 0.32, // 半透明效果清楚看到內部設施
    roughness: 0.4, // 粗糙度
    side: THREE.DoubleSide // 雙面可見
  }); // 結束防護網材質
  const postMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5 }); // 防護網立柱材質

  // 在中央廣場與摩天輪區各放置一道防護網圍欄，玩家可自由走出防護網範圍
  const netConfigs = [ // 防護網位置與寬度設定
    { x: ISLAND_CENTERS[4].x, z: ISLAND_CENTERS[4].z + 3.2, width: 4.2, rotY: 0 }, // 中央廣場前方防護網
    { x: ISLAND_CENTERS[0].x, z: ISLAND_CENTERS[0].z + 1.8, width: 4.0, rotY: 0 }  // 摩天輪區前方防護網
  ]; // 結束防護網設定

  netConfigs.forEach((cfg) => { // 逐一建立防護網群組
    const netGroup = new THREE.Group(); // 防護網群組
    const netHeight = 1.15; // 防護網高度

    const meshWall = new THREE.Mesh(new THREE.BoxGeometry(cfg.width, netHeight, 0.08), netMat); // 防護網網面
    meshWall.position.set(0, netHeight / 2, 0); // 網面高度
    netGroup.add(meshWall); // 加入群組

    [-cfg.width / 2, cfg.width / 2].forEach((xPost) => { // 左右立柱
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, netHeight + 0.1, 8), postMat); // 立柱圓柱
      post.position.set(xPost, (netHeight + 0.1) / 2, 0); // 立柱位置
      post.castShadow = true; // 投射陰影
      netGroup.add(post); // 加入群組
    }); // 結束立柱迴圈

    netGroup.position.set(cfg.x, topY, cfg.z); // 設定防護網位置
    netGroup.rotation.y = cfg.rotY; // 設定旋轉角度
    scene.add(netGroup); // 加入場景
    protectiveNets.push(netGroup); // 存入清單（注意：刻意不加入 obstacles，讓玩家可自由走出防護網）
  }); // 結束防護網迴圈
} // 結束建立防護網

// 建立連接兩塊陸地的橋樑與黃色欄杆（橋長延伸至兩島陸地內部，確保無斷裂縫隙）
function createBridge(p1, p2) { // 開始建立單座橋樑
  const dx = p2.x - p1.x; // 計算 X 方向距離
  const dz = p2.z - p1.z; // 計算 Z 方向距離
  const centerDist = Math.hypot(dx, dz); // 兩島中心直線距離
  const length = centerDist + ISLAND_SIZE * 0.75; // 實際橋樑總長度
  const angle = Math.atan2(dz, dx); // 計算橋樑在水平面上的旋轉角度

  const bridgeGroup = new THREE.Group(); // 建立橋樑群組容器

  const deckWidth = 2.8; // 橋面寬度
  const deckGeo = new THREE.BoxGeometry(length, 0.35, deckWidth); // 建立橋面方塊幾何體
  const deckMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.65 }); // 建立橋面灰色材質
  const deckMesh = new THREE.Mesh(deckGeo, deckMat); // 建立橋面網格
  deckMesh.position.y = 0.2; // 調整橋面高度使其與陸地頂面銜接
  deckMesh.castShadow = true; // 橋面投射陰影
  deckMesh.receiveShadow = true; // 橋面接收陰影
  bridgeGroup.add(deckMesh); // 將橋面加入橋樑群組

  const railMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 }); // 建立黃色欄杆材質

  [-1.28, 1.28].forEach((zOffset) => { // 在橋面左右兩側各建立一組黃色欄杆
    const topRailGeo = new THREE.BoxGeometry(length, 0.1, 0.1); // 建立欄杆頂部橫桿方塊
    const topRailMesh = new THREE.Mesh(topRailGeo, railMat); // 建立橫桿網格
    topRailMesh.position.set(0, 1.05, zOffset); // 設定橫桿高度與側向位置
    topRailMesh.castShadow = true; // 橫桿投射陰影
    bridgeGroup.add(topRailMesh); // 將橫桿加入橋樑群組

    const postCount = Math.max(3, Math.floor(length / 2.4)); // 依橋長計算立柱數量
    for (let i = 0; i <= postCount; i++) { // 迴圈建立每一根圓柱立柱
      const xPos = -length / 2 + (length / postCount) * i; // 計算立柱沿橋長的 X 位置
      const postGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.85, 8); // 建立圓柱立柱幾何體
      const postMesh = new THREE.Mesh(postGeo, railMat); // 建立立柱網格
      postMesh.position.set(xPos, 0.62, zOffset); // 設定立柱位置
      postMesh.castShadow = true; // 立柱投射陰影
      bridgeGroup.add(postMesh); // 將立柱加入橋樑群組
    } // 結束立柱建立迴圈
  }); // 結束左右欄杆迴圈

  const midX = (p1.x + p2.x) / 2; // 橋樑中心 X 座標
  const midZ = (p1.z + p2.z) / 2; // 橋樑中心 Z 座標
  bridgeGroup.position.set(midX, 0, midZ); // 將橋樑置於兩陸地中點
  bridgeGroup.rotation.y = -angle; // 旋轉橋樑使其精準連接兩端陸地
  scene.add(bridgeGroup); // 將橋樑群組加入場景

  // 記錄橋樑可行走區域（涵蓋整座橋面與兩端延伸段）
  walkableWalkways.push({
    type: 'box',
    x: midX,
    z: midZ,
    halfW: length / 2,
    halfD: deckWidth / 2,
    rotY: -angle,
    islandIndex: -1,
    isBridge: true
  }); // 結束記錄橋樑可行走區域
} // 結束建立單座橋樑

// 建立遊樂園設施：摩天輪、旋轉木馬、碰碰車與彩虹迎賓拱門
function createAmusementRides() { // 開始建立遊樂園設施
  const topY = 0.75; // 陸地頂面高度

  createFerrisWheel(ISLAND_CENTERS[0].x, topY, ISLAND_CENTERS[0].z - 2.3); // 陸地 0 摩天輪略往後移，留出集章點空間
  createCarousel(ISLAND_CENTERS[1].x, topY, ISLAND_CENTERS[1].z - 2.1); // 陸地 1 旋轉木馬略往後移，留出集章點空間
  createBumperCarsArea(ISLAND_CENTERS[2].x, topY, ISLAND_CENTERS[2].z - 1.8); // 陸地 2 碰碰車區略往後移，留出集章點空間
  createParkArch(ISLAND_CENTERS[3].x, topY, ISLAND_CENTERS[3].z + 2.2); // 陸地 3 迎賓拱門往前移，留出集章點空間
} // 結束建立遊樂園設施

// 在指定座標建立摩天輪（支架圓柱 + 轉輪圓環 + 8 個吊掛車廂球體/方塊）
function createFerrisWheel(x, y, z) { // 開始建立摩天輪
  const standGroup = new THREE.Group(); // 摩天輪整體群組
  const supportMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45, flatShading: true }); // 紅色支架材質
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.35, flatShading: true }); // 金黃輪框材質

  const wheelRadius = 3.2; // 摩天輪半徑
  const hubY = wheelRadius + 1.2; // 轉輪中心高度

  // 前後四根斜撐圓柱腳架
  [-1.1, 1.1].forEach((zOff) => { // 前後側
    [-1.6, 1.6].forEach((xLeg) => { // 左右腳
      const legMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, hubY + 0.6, 8), supportMat); // 支架圓柱
      legMesh.position.set(xLeg * 0.65, hubY / 2, zOff); // 設定支架位置
      legMesh.rotation.z = xLeg > 0 ? 0.25 : -0.25; // 向內傾斜形成穩固 A 字架
      legMesh.castShadow = true; // 支架投射陰影
      standGroup.add(legMesh); // 加入群組
    }); // 結束左右腳迴圈
  }); // 結束前後側迴圈

  // 轉輪群組（隨動畫旋轉）
  ferrisWheelGroup = new THREE.Group(); // 建立轉輪群組
  ferrisWheelGroup.position.set(0, hubY, 0); // 設於支架頂部中心

  const rimGeo = new THREE.TorusGeometry(wheelRadius, 0.12, 8, 24); // 外輪環幾何體
  const rimFront = new THREE.Mesh(rimGeo, wheelMat); // 前輪環
  rimFront.position.z = 0.8; // 前側位置
  rimFront.castShadow = true; // 投射陰影
  ferrisWheelGroup.add(rimFront); // 加入轉輪

  const rimBack = new THREE.Mesh(rimGeo, wheelMat); // 後輪環
  rimBack.position.z = -0.8; // 後側位置
  rimBack.castShadow = true; // 投射陰影
  ferrisWheelGroup.add(rimBack); // 加入轉輪

  // 8 根輻條與 8 個吊掛車廂
  const cabinColors = [0x38bdf8, 0xf472b6, 0x4ade80, 0xfacc15, 0xa78bfa, 0xfb923c, 0x2dd4bf, 0xf87171]; // 車廂繽紛色系
  ferrisCabins = []; // 清空車廂陣列

  for (let i = 0; i < 8; i++) { // 建立 8 個車廂
    const theta = (i / 8) * Math.PI * 2; // 計算車廂角度
    const cx = Math.cos(theta) * wheelRadius; // 車廂相對 X 座標
    const cy = Math.sin(theta) * wheelRadius; // 車廂相對 Y 座標

    const spokeMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, wheelRadius * 2, 6), supportMat); // 輻條圓柱
    spokeMesh.rotation.z = theta; // 依角度旋轉輻條
    ferrisWheelGroup.add(spokeMesh); // 加入轉輪

    const cabinPivot = new THREE.Group(); // 車廂吊掛樞紐（保持車廂直立）
    cabinPivot.position.set(cx, cy, 0); // 設於輪緣位置

    const cabinMat = new THREE.MeshStandardMaterial({ color: cabinColors[i], roughness: 0.4, flatShading: true }); // 車廂材質
    const cabinBox = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.65, 0.9), cabinMat); // 車廂方塊本體
    cabinBox.position.y = -0.35; // 吊掛於輪緣下方
    cabinBox.castShadow = true; // 車廂投射陰影
    cabinPivot.add(cabinBox); // 加入車廂樞紐

    const roofMesh = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), wheelMat); // 車廂圓頂
    roofMesh.position.y = 0.0; // 車頂位置
    roofMesh.castShadow = true; // 車頂投射陰影
    cabinPivot.add(roofMesh); // 加入車廂樞紐

    ferrisWheelGroup.add(cabinPivot); // 加入轉輪
    ferrisCabins.push(cabinPivot); // 存入陣列供每幀反向修正角度
  } // 結束 8 車廂迴圈

  standGroup.add(ferrisWheelGroup); // 將轉輪加入摩天輪群組
  standGroup.position.set(x, y, z); // 設定摩天輪於陸地上的位置
  scene.add(standGroup); // 加入場景

  // 摩天輪支架碰撞範圍
  registerBoxObstacle(x, z, 1.3, 1.3, 0, 4.5, false); // 摩天輪支架碰撞方塊
} // 結束建立摩天輪

// 在指定座標建立旋轉木馬（底座圓柱 + 圓錐屋頂 + 6 匹起伏木馬）
function createCarousel(x, y, z) { // 開始建立旋轉木馬
  const carouselRoot = new THREE.Group(); // 旋轉木馬根群組
  const baseMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.5, flatShading: true }); // 粉紅底座材質
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.45, flatShading: true }); // 天藍屋頂材質
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 }); // 金色支柱材質

  const baseRadius = 2.4; // 旋轉木馬底座半徑
  const baseMesh = new THREE.Mesh(new THREE.CylinderGeometry(2.25, baseRadius, 0.35, 16), baseMat); // 旋轉木馬圓柱底座
  baseMesh.position.y = 0.175; // 底座高度
  baseMesh.castShadow = true; // 投射陰影
  baseMesh.receiveShadow = true; // 接收陰影
  carouselRoot.add(baseMesh); // 加入根群組

  const centerPole = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 2.6, 12), poleMat); // 中央立柱
  centerPole.position.y = 1.45; // 立柱高度
  centerPole.castShadow = true; // 投射陰影
  carouselRoot.add(centerPole); // 加入根群組

  const roofMesh = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.3, 16), roofMat); // 圓錐形旋轉木馬頂棚
  roofMesh.position.y = 3.25; // 頂棚高度
  roofMesh.castShadow = true; // 投射陰影
  carouselRoot.add(roofMesh); // 加入根群組

  carouselPlatform = new THREE.Group(); // 建立隨木馬轉動的群組
  carouselHorses = []; // 清空木馬陣列

  const horseColors = [0xffffff, 0xfbbf24, 0xfb7185, 0x34d399, 0x60a5fa, 0xc084fc]; // 木馬顏色

  for (let i = 0; i < 6; i++) { // 建立 6 組木馬與支柱
    const angle = (i / 6) * Math.PI * 2; // 環繞角度
    const radius = 1.65; // 木馬距離中心半徑
    const hx = Math.cos(angle) * radius; // 木馬 X 座標
    const hz = Math.sin(angle) * radius; // 木馬 Z 座標

    const rodMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.3, 6), poleMat); // 木馬垂直滑桿
    rodMesh.position.set(hx, 1.5, hz); // 滑桿位置
    rodMesh.castShadow = true; // 投射陰影
    carouselPlatform.add(rodMesh); // 加入轉盤群組

    const horseGroup = new THREE.Group(); // 單匹木馬群組（負責上下起伏）
    const horseMat = new THREE.MeshStandardMaterial({ color: horseColors[i], roughness: 0.5, flatShading: true }); // 木馬材質

    const hBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.7), horseMat); // 木馬身體方塊
    hBody.position.y = 0.85; // 身體高度
    hBody.castShadow = true; // 投射陰影
    horseGroup.add(hBody); // 加入木馬群組

    const hHead = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), horseMat); // 木馬頭部球體
    hHead.position.set(0, 1.15, 0.35); // 頭部位置
    hHead.castShadow = true; // 投射陰影
    horseGroup.add(hHead); // 加入木馬群組

    horseGroup.position.set(hx, 0, hz); // 木馬水平位置
    horseGroup.rotation.y = angle + Math.PI / 2; // 朝切線方向
    carouselPlatform.add(horseGroup); // 加入轉盤群組

    carouselHorses.push({ mesh: horseGroup, phase: i * 1.05 }); // 存入起伏動畫陣列
  } // 結束 6 匹木馬迴圈

  carouselRoot.add(carouselPlatform); // 將轉盤加入旋轉木馬根群組
  carouselRoot.position.set(x, y, z); // 設定旋轉木馬於陸地上的位置
  scene.add(carouselRoot); // 加入場景

  // 旋轉木馬碰撞範圍
  registerCircleObstacle(x, z, baseRadius, 3.8, false); // 旋轉木馬圓形碰撞體
} // 結束建立旋轉木馬

// 在指定座標建立碰碰車場地與彩色碰碰車
function createBumperCarsArea(x, y, z) { // 開始建立碰碰車區
  const areaGroup = new THREE.Group(); // 碰碰車區群組

  const floorSize = 5.4; // 碰碰車地板邊長
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.45 }); // 明亮黃色碰碰車地板材質
  const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(floorSize, 0.12, floorSize), floorMat); // 地板方塊
  floorMesh.position.y = 0.06; // 略高於陸地表面
  floorMesh.receiveShadow = true; // 接收陰影
  areaGroup.add(floorMesh); // 加入群組

  // 碰碰車地板場地設為可跳躍越過的障礙物（vaultable = true）
  registerBoxObstacle(x, z, floorSize / 2, floorSize / 2, 0, 0.45, true); // 可越過的碰碰車區碰撞方塊

  const carConfigs = [ // 3 台不同顏色的碰碰車位置與角度
    { cx: -1.2, cz: -1.1, rot: 0.5, color: 0xef4444 }, // 紅色碰碰車
    { cx: 1.2, cz: -0.7, rot: -0.8, color: 0x3b82f6 }, // 藍色碰碰車
    { cx: 0.1, cz: 1.2, rot: 2.1, color: 0x22c55e }    // 綠色碰碰車
  ]; // 結束碰碰車設定

  carConfigs.forEach((c) => { // 逐一建立碰碰車
    const carGroup = new THREE.Group(); // 單台碰碰車群組
    const bodyMat = new THREE.MeshStandardMaterial({ color: c.color, roughness: 0.4, flatShading: true }); // 車身材質
    const bumperMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.7 }); // 黑色防撞膠條材質

    const bumper = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.35, 12), bumperMat); // 圓形防撞外框
    bumper.rotation.x = Math.PI / 2; // 轉為水平圓盤
    bumper.position.y = 0.28; // 防撞框高度
    bumper.castShadow = true; // 投射陰影
    carGroup.add(bumper); // 加入車群組

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.35, 0.75), bodyMat); // 車身方塊
    cabin.position.y = 0.42; // 車身高度
    cabin.castShadow = true; // 投射陰影
    carGroup.add(cabin); // 加入車群組

    carGroup.position.set(c.cx, 0, c.cz); // 設定車子位置
    carGroup.rotation.y = c.rot; // 設定車子朝向
    areaGroup.add(carGroup); // 加入碰碰車區
  }); // 結束碰碰車迴圈

  areaGroup.position.set(x, y, z); // 設定碰碰車區於陸地上的位置
  scene.add(areaGroup); // 加入場景
} // 結束建立碰碰車區

// 在指定座標建立遊樂園彩色拱門
function createParkArch(x, y, z) { // 開始建立遊樂園拱門
  const archGroup = new THREE.Group(); // 拱門群組
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5, flatShading: true }); // 橘色拱門立柱材質
  const topArchMat = new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.45, flatShading: true }); // 粉紅拱頂材質

  [-2.2, 2.2].forEach((xOff) => { // 左右兩根圓柱立柱
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 3.2, 10), pillarMat); // 立柱圓柱
    pillar.position.set(xOff, 1.6, 0); // 立柱位置
    pillar.castShadow = true; // 投射陰影
    archGroup.add(pillar); // 加入拱門群組

    // 拱門立柱碰撞範圍
    registerCircleObstacle(x + xOff, z, 0.42, 3.2, false); // 拱門立柱碰撞圓
  }); // 結束立柱迴圈

  const archSpan = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.22, 8, 20, Math.PI), topArchMat); // 半圓拱形頂樑
  archSpan.position.set(0, 3.2, 0); // 頂樑位置
  archSpan.castShadow = true; // 投射陰影
  archGroup.add(archSpan); // 加入拱門群組

  archGroup.position.set(x, y, z); // 設定拱門於陸地上的位置
  scene.add(archGroup); // 加入場景
} // 結束建立遊樂園拱門

// 在五塊方形陸地上放置多邊形樹、長椅與路燈
function createDecorations() { // 開始建立裝飾物件
  const topY = 0.75; // 方形陸地頂面高度

  // 陸地 1（摩天輪區）：綠樹、紫樹、長椅、路燈
  createPolygonTree(ISLAND_CENTERS[0].x - 3.8, topY, ISLAND_CENTERS[0].z + 3.0, false); // 綠色多邊形樹
  createPolygonTree(ISLAND_CENTERS[0].x + 3.8, topY, ISLAND_CENTERS[0].z + 2.8, true);  // 紫色多邊形樹
  createBench(ISLAND_CENTERS[0].x - 2.6, topY, ISLAND_CENTERS[0].z + 3.8, 0); // 長椅
  createStreetLight(ISLAND_CENTERS[0].x + 2.4, topY, ISLAND_CENTERS[0].z + 3.8); // 路燈

  // 陸地 2（旋轉木馬區）：綠樹、紫樹、長椅、路燈
  createPolygonTree(ISLAND_CENTERS[1].x - 3.8, topY, ISLAND_CENTERS[1].z + 3.0, true);  // 紫色多邊形樹
  createPolygonTree(ISLAND_CENTERS[1].x + 3.8, topY, ISLAND_CENTERS[1].z + 2.8, false); // 綠色多邊形樹
  createBench(ISLAND_CENTERS[1].x + 2.4, topY, ISLAND_CENTERS[1].z + 3.8, Math.PI / 2); // 長椅
  createStreetLight(ISLAND_CENTERS[1].x - 2.4, topY, ISLAND_CENTERS[1].z + 3.8); // 路燈

  // 陸地 3（碰碰車區）：綠樹、紫樹、長椅、路燈
  createPolygonTree(ISLAND_CENTERS[2].x - 3.9, topY, ISLAND_CENTERS[2].z - 3.4, false); // 綠色多邊形樹
  createPolygonTree(ISLAND_CENTERS[2].x + 3.9, topY, ISLAND_CENTERS[2].z + 3.4, true);  // 紫色多邊形樹
  createBench(ISLAND_CENTERS[2].x - 3.7, topY, ISLAND_CENTERS[2].z + 1.5, Math.PI / 2); // 長椅
  createStreetLight(ISLAND_CENTERS[2].x + 3.7, topY, ISLAND_CENTERS[2].z - 2.2); // 路燈

  // 陸地 4（迎賓廣場區）：綠樹、紫樹、長椅、路燈
  createPolygonTree(ISLAND_CENTERS[3].x - 3.8, topY, ISLAND_CENTERS[3].z - 3.0, true);  // 紫色多邊形樹
  createPolygonTree(ISLAND_CENTERS[3].x + 3.8, topY, ISLAND_CENTERS[3].z - 2.8, false); // 綠色多邊形樹
  createBench(ISLAND_CENTERS[3].x - 2.6, topY, ISLAND_CENTERS[3].z - 3.6, 0); // 長椅
  createStreetLight(ISLAND_CENTERS[3].x + 2.6, topY, ISLAND_CENTERS[3].z - 3.6); // 路燈

  // 陸地 5（中央樂園廣場）：綠樹、紫樹、長椅、路燈
  createPolygonTree(ISLAND_CENTERS[4].x - 3.8, topY, ISLAND_CENTERS[4].z - 3.4, false); // 綠色多邊形樹
  createPolygonTree(ISLAND_CENTERS[4].x + 3.8, topY, ISLAND_CENTERS[4].z + 3.4, true);  // 紫色多邊形樹
  createBench(ISLAND_CENTERS[4].x + 3.6, topY, ISLAND_CENTERS[4].z - 2.5, -Math.PI / 4); // 長椅
  createStreetLight(ISLAND_CENTERS[4].x - 3.6, topY, ISLAND_CENTERS[4].z + 2.5); // 路燈
} // 結束建立裝飾物件

// 建立多邊形樹：圓柱樹幹 + 3 顆大小不同的綠色或紫色多面體球
function createPolygonTree(x, y, z, isPurple) { // 開始建立多邊形樹
  const treeGroup = new THREE.Group(); // 建立單棵樹的群組

  const trunkGeo = new THREE.CylinderGeometry(0.24, 0.36, 2.2, 7); // 建立圓柱樹幹幾何體
  const trunkMat = new THREE.MeshStandardMaterial({ // 建立樹幹材質
    color: 0x6b4423, // 棕褐色樹幹
    roughness: 0.85, // 粗糙表面
    flatShading: true // 平面著色呈現多邊形質感
  }); // 結束樹幹材質設定
  const trunkMesh = new THREE.Mesh(trunkGeo, trunkMat); // 建立樹幹網格
  trunkMesh.position.y = 1.1; // 讓樹幹底部剛好貼齊陸地表面
  trunkMesh.castShadow = true; // 樹幹投射陰影
  trunkMesh.receiveShadow = true; // 樹幹接收陰影
  treeGroup.add(trunkMesh); // 將樹幹加入樹群組

  const leafColor = isPurple ? 0x9333ea : 0x22c55e; // 依 isPurple 選擇紫色或綠色樹冠
  const leafMat = new THREE.MeshStandardMaterial({ // 建立多面體樹冠材質
    color: leafColor, // 設定樹冠顏色
    roughness: 0.6, // 適中粗糙度
    flatShading: true // 啟用平面著色凸顯多邊形面片
  }); // 結束樹冠材質設定

  const polySizes = [ // 定義 3 顆大小不同的多面體球參數
    { radius: 1.35, y: 2.5, x: 0, z: 0 },      // 下層大顆多面體球
    { radius: 0.98, y: 3.45, x: 0.2, z: -0.1 },// 中層中等大小多面體球
    { radius: 0.65, y: 4.2, x: -0.15, z: 0.15 }// 上層小顆多面體球
  ]; // 結束樹冠參數陣列

  polySizes.forEach((item) => { // 逐一建立 3 顆多面體球
    const polyGeo = new THREE.IcosahedronGeometry(item.radius, 0); // 建立 detail=0 的二十面體球呈現多邊形
    const polyMesh = new THREE.Mesh(polyGeo, leafMat); // 建立多面體樹冠網格
    polyMesh.position.set(item.x, item.y, item.z); // 設定多面體球位置
    polyMesh.castShadow = true; // 樹冠投射柔和陰影
    polyMesh.receiveShadow = true; // 樹冠接收陰影
    treeGroup.add(polyMesh); // 將多面體球加入樹群組
  }); // 結束樹冠迴圈

  treeGroup.position.set(x, y, z); // 設定整棵樹在陸地上的座標
  scene.add(treeGroup); // 將整棵樹加入場景

  // 樹木碰撞範圍
  registerCircleObstacle(x, z, 0.55, 4.5, false); // 樹木碰撞圓
} // 結束建立多邊形樹

// 用方塊拼出長椅
function createBench(x, y, z, rotY) { // 開始建立長椅
  const benchGroup = new THREE.Group(); // 建立長椅群組
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.7, flatShading: true }); // 木頭椅面材質
  const legMat = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.5 }); // 深灰椅腳材質

  const seatGeo = new THREE.BoxGeometry(1.8, 0.12, 0.55); // 建立長椅椅座方塊
  const seatMesh = new THREE.Mesh(seatGeo, woodMat); // 建立椅座網格
  seatMesh.position.y = 0.45; // 設定椅座高度
  seatMesh.castShadow = true; // 椅座投射陰影
  benchGroup.add(seatMesh); // 加入長椅群組

  const backGeo = new THREE.BoxGeometry(1.8, 0.45, 0.12); // 建立長椅椅背方塊
  const backMesh = new THREE.Mesh(backGeo, woodMat); // 建立椅背網格
  backMesh.position.set(0, 0.72, -0.22); // 設定椅背位置
  backMesh.castShadow = true; // 椅背投射陰影
  benchGroup.add(backMesh); // 加入長椅群組

  [-0.75, 0.75].forEach((xOff) => { // 建立左右兩側椅腳方塊
    const legGeo = new THREE.BoxGeometry(0.12, 0.45, 0.55); // 建立椅腳方塊幾何體
    const legMesh = new THREE.Mesh(legGeo, legMat); // 建立椅腳網格
    legMesh.position.set(xOff, 0.225, 0); // 設定椅腳位置
    legMesh.castShadow = true; // 椅腳投射陰影
    benchGroup.add(legMesh); // 加入長椅群組
  }); // 結束椅腳迴圈

  benchGroup.position.set(x, y, z); // 設定長椅位置
  benchGroup.rotation.y = rotY; // 設定長椅朝向角度
  scene.add(benchGroup); // 將長椅加入場景

  // 長椅設為可跳躍越過的障礙物（vaultable = true）
  registerBoxObstacle(x, z, 0.98, 0.42, rotY, 0.9, true); // 可越過的長椅碰撞方塊
} // 結束建立長椅

// 用圓柱與球體拼出路燈
function createStreetLight(x, y, z) { // 開始建立路燈
  const lightGroup = new THREE.Group(); // 建立路燈群組
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.6, roughness: 0.35 }); // 金屬燈桿材質

  const poleGeo = new THREE.CylinderGeometry(0.08, 0.11, 2.8, 8); // 建立圓柱燈桿幾何體
  const poleMesh = new THREE.Mesh(poleGeo, poleMat); // 建立燈桿網格
  poleMesh.position.y = 1.4; // 設定燈桿高度
  poleMesh.castShadow = true; // 燈桿投射陰影
  lightGroup.add(poleMesh); // 加入路燈群組

  const bulbGeo = new THREE.SphereGeometry(0.28, 10, 10); // 建立球體燈罩幾何體
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a }); // 建立暖黃發光燈罩材質
  const bulbMesh = new THREE.Mesh(bulbGeo, bulbMat); // 建立燈罩網格
  bulbMesh.position.y = 2.9; // 將燈罩置於燈桿頂端
  lightGroup.add(bulbMesh); // 加入路燈群組

  lightGroup.position.set(x, y, z); // 設定路燈位置
  scene.add(lightGroup); // 將路燈加入場景

  // 路燈碰撞範圍
  registerCircleObstacle(x, z, 0.35, 3.0, false); // 路燈碰撞圓
} // 結束建立路燈

// 建立膠囊幾何體輔助函式（圓柱 + 兩端半球，讓身體與手腳呈現可愛膠囊造型）
function createCapsuleGeometry(radius, cylinderHeight, capSegments = 10, radialSegments = 12) { // 開始建立膠囊幾何體
  const group = new THREE.Group(); // 建立膠囊組件群組
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, flatShading: true }); // 預設白色材質，後續會依零件替換

  const cylGeo = new THREE.CylinderGeometry(radius, radius, cylinderHeight, radialSegments); // 建立膠囊中間圓柱體
  const cylMesh = new THREE.Mesh(cylGeo, mat); // 建立圓柱網格
  cylMesh.castShadow = true; // 圓柱投射陰影
  cylMesh.receiveShadow = true; // 圓柱接收陰影
  group.add(cylMesh); // 加入群組

  const topCapGeo = new THREE.SphereGeometry(radius, radialSegments, capSegments); // 建立頂端半球封蓋
  const topCapMesh = new THREE.Mesh(topCapGeo, mat); // 建立頂端封蓋網格
  topCapMesh.position.y = cylinderHeight / 2; // 移至圓柱頂端
  topCapMesh.castShadow = true; // 頂端封蓋投射陰影
  group.add(topCapMesh); // 加入群組

  const botCapGeo = new THREE.SphereGeometry(radius, radialSegments, capSegments); // 建立底端半球封蓋
  const botCapMesh = new THREE.Mesh(botCapGeo, mat); // 建立底端封蓋網格
  botCapMesh.position.y = -cylinderHeight / 2; // 移至圓柱底端
  botCapMesh.castShadow = true; // 底端封蓋投射陰影
  group.add(botCapMesh); // 加入群組

  return { group, mat }; // 回傳膠囊群組與其共用材質以便指定顏色
} // 結束建立膠囊幾何體

// 建立水果頭（蘋果、橘子、草莓、檸檬、葡萄 + 可愛眼睛與水果蒂頭）
function createFruitHead(fruitType) { // 開始建立水果頭
  const headGroup = new THREE.Group(); // 建立水果頭群組

  let fruitColor = 0xff3b30; // 預設水果顏色（蘋果紅）
  let scaleX = 1.05; // 水果 X 軸比例
  let scaleY = 0.98; // 水果 Y 軸比例
  let scaleZ = 1.05; // 水果 Z 軸比例

  if (fruitType === 'orange') { // 橘子造型
    fruitColor = 0xff9500; // 橘色
    scaleX = 1.06; // 略扁圓
    scaleY = 0.94; // 垂直略扁
    scaleZ = 1.06; // 深度略扁圓
  } else if (fruitType === 'strawberry') { // 草莓造型
    fruitColor = 0xff2d55; // 草莓紅
    scaleX = 0.98; // 較窄
    scaleY = 1.12; // 較高
    scaleZ = 0.98; // 較窄
  } else if (fruitType === 'lemon') { // 檸檬造型
    fruitColor = 0xfacc15; // 檸檬黃
    scaleX = 0.92; // 橢圓寬度
    scaleY = 1.15; // 橢圓高度
    scaleZ = 0.92; // 橢圓深度
  } else if (fruitType === 'grape') { // 葡萄造型
    fruitColor = 0x8b5cf6; // 葡萄紫
    scaleX = 1.02; // 圓潤寬度
    scaleY = 1.04; // 圓潤高度
    scaleZ = 1.02; // 圓潤深度
  } // 結束水果種類判斷

  const fruitMat = new THREE.MeshStandardMaterial({ // 建立水果外皮材質
    color: fruitColor, // 設定水果顏色
    roughness: 0.35, // 略帶光澤的水果表皮
    flatShading: true // 保留多邊形立體感
  }); // 結束水果材質設定

  const fruitGeo = new THREE.SphereGeometry(0.72, 14, 12); // 建立大尺寸水果頭球體（凸顯 1:15 大頭可愛感）
  const fruitMesh = new THREE.Mesh(fruitGeo, fruitMat); // 建立水果頭網格
  fruitMesh.scale.set(scaleX, scaleY, scaleZ); // 套用水果形狀比例
  fruitMesh.castShadow = true; // 水果頭投射柔和陰影
  fruitMesh.receiveShadow = true; // 水果頭接收陰影
  headGroup.add(fruitMesh); // 將水果頭加入群組

  const stemMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.6, flatShading: true }); // 水果蒂頭綠色材質
  const stemMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.24, 6), stemMat); // 建立圓柱小蒂頭
  stemMesh.position.set(0, 0.78 * scaleY, 0); // 放在水果頭頂部
  stemMesh.rotation.z = 0.2; // 稍微歪斜更可愛
  stemMesh.castShadow = true; // 蒂頭投射陰影
  headGroup.add(stemMesh); // 加入水果頭群組

  const leafMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.12), stemMat); // 建立小葉片方塊
  leafMesh.position.set(0.12, 0.74 * scaleY, 0); // 放在蒂頭旁
  leafMesh.rotation.z = -0.35; // 葉片傾斜角度
  leafMesh.castShadow = true; // 葉片投射陰影
  headGroup.add(leafMesh); // 加入水果頭群組

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111827 }); // 黑色可愛眼睛材質
  [-0.24, 0.24].forEach((xEye) => { // 建立左右兩顆大眼睛
    const eyeMesh = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), eyeMat); // 建立眼睛球體
    eyeMesh.position.set(xEye, 0.04, 0.65 * scaleZ); // 放在水果臉部前方（+Z 為公仔正面）
    headGroup.add(eyeMesh); // 加入水果頭群組
  }); // 結束眼睛建立迴圈

  return headGroup; // 回傳完整水果頭群組
} // 結束建立水果頭

// 建立膠囊角色（大頭 1:15 可愛比例 + 膠囊身體 + 肩膀關節手 + 臀部關節腳 + 頭髮/帽子/背包/寵物）
function createCapsuleCharacter(config) { // 開始建立膠囊角色
  const rootGroup = new THREE.Group(); // 角色最外層根群組（控制整體位置與面向）

  // 依照「頭身比約 1:15」概念放大頭部（半徑約 0.72），身體與手腳採用膠囊造型並保持小巧可愛比例
  const bodyCap = createCapsuleGeometry(0.14, 0.14); // 建立膠囊身體（半徑 0.14，圓柱高 0.14）
  bodyCap.mat.color.setHex(config.shirtColor); // 套用角色專屬上衣顏色
  bodyCap.group.position.set(0, 0.36, 0); // 設定膠囊身體高度位置
  rootGroup.add(bodyCap.group); // 將膠囊身體加入角色群組

  const headGroup = createFruitHead(config.fruitType); // 建立水果頭
  headGroup.position.set(0, 1.12, 0); // 將超大水果頭置於膠囊身體上方
  rootGroup.add(headGroup); // 將水果頭加入角色群組

  // 頭髮（若設定有頭髮顏色，在水果頭後方與兩側加上髮絲）
  if (config.hairColor) { // 判斷是否顯示頭髮
    const hairMat = new THREE.MeshStandardMaterial({ color: config.hairColor, roughness: 0.6, flatShading: true }); // 頭髮顏色材質
    const backHair = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.45, 0.35), hairMat); // 後腦勺髮塊
    backHair.position.set(0, 1.15, -0.58); // 放在水果頭後方
    backHair.castShadow = true; // 頭髮投射陰影
    rootGroup.add(backHair); // 加入角色群組

    [-0.68, 0.68].forEach((xSide) => { // 左右側邊髮束膠囊
      const sideHair = createCapsuleGeometry(0.08, 0.25); // 建立側邊髮束膠囊
      sideHair.mat.color.setHex(config.hairColor); // 套用頭髮顏色
      sideHair.group.position.set(xSide, 1.1, -0.15); // 設定左右髮束位置
      rootGroup.add(sideHair.group); // 加入角色群組
    }); // 結束側邊髮束迴圈
  } // 結束頭髮判斷

  // 帽子（若 hasHat 為 true，在水果頭頂部加上可愛帽子）
  if (config.hasHat) { // 判斷是否戴帽子
    const hatMat = new THREE.MeshStandardMaterial({ color: config.hatColor || 0xfbbf24, roughness: 0.5, flatShading: true }); // 帽子材質
    const hatDome = new THREE.Mesh(new THREE.SphereGeometry(0.58, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), hatMat); // 半球帽頂
    hatDome.position.set(0, 1.62, 0); // 放在水果頭頂端
    hatDome.castShadow = true; // 帽頂投射陰影
    rootGroup.add(hatDome); // 加入角色群組

    const brimMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.04, 14), hatMat); // 帽沿圓盤
    brimMesh.position.set(0, 1.62, 0.08); // 略向前延伸形成帽簷
    brimMesh.castShadow = true; // 帽沿投射陰影
    rootGroup.add(brimMesh); // 加入角色群組
  } // 結束帽子判斷

  // 背包（若 hasBackpack 為 true，在膠囊身體後方加上小背包）
  if (config.hasBackpack) { // 判斷是否背背包
    const bagMat = new THREE.MeshStandardMaterial({ color: config.backpackColor || 0x8b5cf6, roughness: 0.65, flatShading: true }); // 背包材質
    const bagMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.16), bagMat); // 背包方塊
    bagMesh.position.set(0, 0.38, -0.22); // 放在身體後方（-Z）
    bagMesh.castShadow = true; // 背包投射陰影
    rootGroup.add(bagMesh); // 加入角色群組
  } // 結束背包判斷

  // 以「肩膀」為旋轉中心的左右手臂（膠囊造型，pivot 設在肩膀處）
  const leftShoulderPivot = new THREE.Group(); // 左肩關節旋轉中心群組
  leftShoulderPivot.position.set(0.22, 0.46, 0); // 左肩位置（+X 為角色左側）
  const leftArm = createCapsuleGeometry(0.055, 0.18); // 左手臂膠囊
  leftArm.mat.color.setHex(config.shirtColor); // 手臂顏色與上衣一致
  leftArm.group.position.set(0, -0.14, 0); // 讓膠囊手臂從肩膀向下延伸
  leftShoulderPivot.add(leftArm.group); // 加入左肩關節群組
  rootGroup.add(leftShoulderPivot); // 加入角色群組

  const rightShoulderPivot = new THREE.Group(); // 右肩關節旋轉中心群組
  rightShoulderPivot.position.set(-0.22, 0.46, 0); // 右肩位置（-X 為角色右側）
  const rightArm = createCapsuleGeometry(0.055, 0.18); // 右手臂膠囊
  rightArm.mat.color.setHex(config.shirtColor); // 手臂顏色與上衣一致
  rightArm.group.position.set(0, -0.14, 0); // 讓膠囊手臂從肩膀向下延伸
  rightShoulderPivot.add(rightArm.group); // 加入右肩關節群組
  rootGroup.add(rightShoulderPivot); // 加入角色群組

  // 以「臀部」為旋轉中心的左右腿（膠囊造型，pivot 設在臀部上方）
  const leftHipPivot = new THREE.Group(); // 左腿髖關節群組
  leftHipPivot.position.set(0.09, 0.24, 0); // 左腿關節位置
  const leftLeg = createCapsuleGeometry(0.06, 0.14); // 左腿膠囊
  leftLeg.mat.color.setHex(config.pantsColor || 0x1e293b); // 褲管顏色
  leftLeg.group.position.set(0, -0.12, 0); // 腿部往下延伸
  leftHipPivot.add(leftLeg.group); // 加入左腿關節群組
  rootGroup.add(leftHipPivot); // 加入角色群組

  const rightHipPivot = new THREE.Group(); // 右腿髖關節群組
  rightHipPivot.position.set(-0.09, 0.24, 0); // 右腿關節位置
  const rightLeg = createCapsuleGeometry(0.06, 0.14); // 右腿膠囊
  rightLeg.mat.color.setHex(config.pantsColor || 0x1e293b); // 褲管顏色
  rightLeg.group.position.set(0, -0.12, 0); // 腿部往下延伸
  rightHipPivot.add(rightLeg.group); // 加入右腿關節群組
  rootGroup.add(rightHipPivot); // 加入角色群組

  // 寵物（若 hasPet 為 true，在角色身旁建立一隻跟著移動的小寵物）
  let petGroup = null; // 儲存寵物群組參考
  if (config.hasPet) { // 判斷是否帶著寵物
    petGroup = new THREE.Group(); // 建立小寵物群組
    const petMat = new THREE.MeshStandardMaterial({ color: config.petColor || 0xf59e0b, roughness: 0.6, flatShading: true }); // 寵物毛色材質
    const petBody = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.3), petMat); // 寵物身體方塊
    petBody.position.set(0, 0.14, 0); // 寵物身體高度
    petBody.castShadow = true; // 寵物投射陰影
    petGroup.add(petBody); // 加入寵物群組

    const petHead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), petMat); // 寵物頭部球體
    petHead.position.set(0, 0.24, 0.16); // 寵物頭部在前側
    petHead.castShadow = true; // 寵物頭投射陰影
    petGroup.add(petHead); // 加入寵物群組

    const petEar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.05), petMat); // 寵物耳朵方塊
    petEar.position.set(0.07, 0.36, 0.15); // 耳朵位置
    petEar.castShadow = true; // 耳朵投射陰影
    petGroup.add(petEar); // 加入寵物群組

    petGroup.position.set(0.65, 0, -0.35); // 寵物走在角色後方側邊
    scene.add(petGroup); // 將寵物加入場景
  } // 結束寵物判斷

  return { // 回傳角色各關節與配件參考供動畫更新使用
    rootGroup, // 角色根群組
    leftShoulderPivot, // 左肩關節（以肩膀為中心前後擺動）
    rightShoulderPivot, // 右肩關節（以肩膀為中心前後擺動）
    leftHipPivot, // 左腿關節
    rightHipPivot, // 右腿關節
    petGroup // 寵物群組（若無則為 null）
  }; // 結束回傳物件
} // 結束建立膠囊角色

// 根據玩家設定建立或更新玩家角色，並啟動遊戲
function startPlayerGame(playerConfig) { // 開始啟動玩家遊戲
  // 移除舊的玩家角色與寵物（若重新設定時）
  if (playerEntity) { // 檢查是否已有玩家實體
    scene.remove(playerEntity.character.rootGroup); // 從場景移除玩家模型
    if (playerEntity.character.petGroup) { // 若有寵物也一併移除
      scene.remove(playerEntity.character.petGroup); // 從場景移除寵物模型
    } // 結束寵物移除判斷
  } // 結束舊玩家清理

  const trimmedName = (playerConfig.nickname || '').trim(); // 去除暱稱前後空白
  playerNickname = trimmedName.length > 0 ? trimmedName : '冒險者'; // 儲存玩家暱稱

  const groundY = 0.75; // 陸地頂面高度
  const spawnPos = new THREE.Vector3(ISLAND_CENTERS[4].x, groundY, ISLAND_CENTERS[4].z + 2.1); // 玩家出生於中央廣場可行走位置

  const charObj = createCapsuleCharacter({ // 建立玩家膠囊角色
    fruitType: playerConfig.fruitType || 'apple', // 水果頭造型
    shirtColor: playerConfig.shirtColor || 0x3b82f6, // 上衣顏色
    hairColor: playerConfig.hairColor || 0x18181b, // 頭髮顏色
    pantsColor: 0x1e293b, // 褲管顏色
    hasHat: Boolean(playerConfig.hasHat), // 是否戴帽子
    hatColor: 0xfacc15, // 帽子顏色
    hasBackpack: Boolean(playerConfig.hasBackpack), // 是否背背包
    backpackColor: 0xf97316, // 背包顏色
    hasPet: Boolean(playerConfig.hasPet), // 是否帶寵物
    petColor: 0xf59e0b // 寵物顏色
  }); // 結束建立玩家角色

  charObj.rootGroup.position.copy(spawnPos); // 設定玩家初始位置
  scene.add(charObj.rootGroup); // 加入 3D 場景

  playerEntity = { // 初始化玩家移動、跳躍越障、沿路跨島與動畫狀態
    character: charObj, // 角色群組與關節
    mesh: charObj.rootGroup, // 移動主體
    groundY: groundY, // 地面基準高度
    jumpHeight: 0, // 目前離地跳躍高度
    jumpVel: 0, // 垂直跳躍速度
    isGrounded: true, // 是否在地面上
    waypoints: [], // 沿著道路前往目標島嶼的路徑點佇列
    speed: 0.12, // 玩家移動速度
    phaseOffset: 0.4 // 走路手腳擺動相位
  }; // 結束玩家實體設定

  isGameStarted = true; // 標記遊戲已正式開始
} // 結束啟動玩家遊戲

// 觸發玩家跳躍（可主動按空白鍵或靠近可越過障礙物時觸發，不受高度限制）
function triggerPlayerJump() { // 開始觸發跳躍
  if (!isGameStarted || !playerEntity) return; // 遊戲未開始則略過
  if (playerEntity.isGrounded) { // 只有在地面時才能起跳
    playerEntity.jumpVel = 0.21; // 設定向上初速度
    playerEntity.isGrounded = false; // 設為空中狀態
  } // 結束地面判斷
} // 結束觸發跳躍

// 檢查某一點 (x, z) 是否落在可行走的陸地或橋樑上（排除水面）
function isPointOnWalkableSurface(x, z) { // 開始檢查可行走地面
  for (let i = 0; i < walkableWalkways.length; i++) { // 遍歷所有陸地與橋樑範圍
    const w = walkableWalkways[i]; // 取得單一可行走區塊
    const dx = x - w.x; // 計算相對於區塊中心的 X 差值
    const dz = z - w.z; // 計算相對於區塊中心的 Z 差值

    // 將世界座標偏移旋轉回區塊局部座標系
    const cosA = Math.cos(-w.rotY); // 計算餘弦值
    const sinA = Math.sin(-w.rotY); // 計算正弦值
    const localX = dx * cosA - dz * sinA; // 局部 X 座標
    const localZ = dx * sinA + dz * cosA; // 局部 Z 座標

    if (Math.abs(localX) <= w.halfW && Math.abs(localZ) <= w.halfD) { // 判斷是否落在矩形內部
      return true; // 位於陸地或橋樑上（非水面）
    } // 結束矩形範圍判斷
  } // 結束區塊迴圈
  return false; // 不在任何陸地或橋樑上（即為水面或邊界外）
} // 結束檢查可行走地面

// 找出包含 (x, z) 的陸地或橋樑區塊（若不在任何區塊內則回傳 null）
function getWalkwayAt(x, z) { // 開始查詢所在可行走區塊
  for (let i = 0; i < walkableWalkways.length; i++) { // 遍歷所有可行走區塊
    const w = walkableWalkways[i]; // 取得區塊
    const dx = x - w.x; // 相對 X
    const dz = z - w.z; // 相對 Z
    const cosA = Math.cos(-w.rotY); // 餘弦
    const sinA = Math.sin(-w.rotY); // 正弦
    const localX = dx * cosA - dz * sinA; // 局部 X
    const localZ = dx * sinA + dz * cosA; // 局部 Z
    if (Math.abs(localX) <= w.halfW && Math.abs(localZ) <= w.halfD) { // 落在區塊內
      return w; // 回傳該區塊
    } // 結束判斷
  } // 結束迴圈
  return null; // 不在任何區塊內
} // 結束查詢所在可行走區塊

// 尋找距離 (x, z) 最近的可行走陸地或橋樑點（讓點擊水面時可走到最近岸邊/橋樑）
function findNearestWalkablePoint(x, z) { // 開始尋找最近可行走點
  if (isPointOnWalkableSurface(x, z)) { // 若本身已在可行走區域
    return { x, z }; // 直接回傳原點
  } // 結束原點檢查

  let bestPt = null; // 最佳可行走點
  let bestDistSq = Infinity; // 最短距離平方

  for (let i = 0; i < walkableWalkways.length; i++) { // 遍歷所有陸地與橋樑
    const w = walkableWalkways[i]; // 取得區塊
    const dx = x - w.x; // X 差值
    const dz = z - w.z; // Z 差值
    const cosA = Math.cos(-w.rotY); // 餘弦
    const sinA = Math.sin(-w.rotY); // 正弦
    const localX = Math.max(-w.halfW, Math.min(w.halfW, dx * cosA - dz * sinA)); // 夾取到區塊內局部 X
    const localZ = Math.max(-w.halfD, Math.min(w.halfD, dx * sinA + dz * cosA)); // 夾取到區塊內局部 Z

    const invCos = Math.cos(w.rotY); // 反轉餘弦
    const invSin = Math.sin(w.rotY); // 反轉正弦
    const worldX = w.x + (localX * invCos - localZ * invSin); // 世界 X
    const worldZ = w.z + (localX * invSin + localZ * invCos); // 世界 Z

    const distSq = (worldX - x) * (worldX - x) + (worldZ - z) * (worldZ - z); // 計算距離平方
    if (distSq < bestDistSq) { // 若更近則更新
      bestDistSq = distSq; // 更新最短距離平方
      bestPt = { x: worldX, z: worldZ }; // 更新最佳點
    } // 結束距離比較
  } // 結束迴圈

  return bestPt; // 回傳最近的可行走點
} // 結束尋找最近可行走點

// 尋找距離某座標最近的道路節點索引（優先匹配同一座島嶼上的橋頭節點）
function findNearestRoadNodeIndex(x, z, preferredIslandIndex = -1) { // 開始尋找最近道路節點
  let bestIdx = 0; // 最佳節點索引
  let bestDistSq = Infinity; // 最短距離平方

  for (let i = 0; i < roadGraphNodes.length; i++) { // 遍歷所有道路節點
    const n = roadGraphNodes[i]; // 取得節點
    if (preferredIslandIndex >= 0 && n.islandIndex !== preferredIslandIndex) continue; // 若指定島嶼則優先比對同島節點
    const dSq = (n.x - x) * (n.x - x) + (n.z - z) * (n.z - z); // 計算距離平方
    if (dSq < bestDistSq) { // 更新較近節點
      bestDistSq = dSq; // 更新距離平方
      bestIdx = i; // 更新索引
    } // 結束判斷
  } // 結束迴圈

  if (bestDistSq < Infinity) return bestIdx; // 若找到同島節點即回傳

  for (let i = 0; i < roadGraphNodes.length; i++) { // 退而求其次比對所有節點
    const n = roadGraphNodes[i]; // 取得節點
    const dSq = (n.x - x) * (n.x - x) + (n.z - z) * (n.z - z); // 計算距離平方
    if (dSq < bestDistSq) { // 更新較近節點
      bestDistSq = dSq; // 更新距離平方
      bestIdx = i; // 更新索引
    } // 結束判斷
  } // 結束迴圈
  return bestIdx; // 回傳最近節點索引
} // 結束尋找最近道路節點

// 使用 Dijkstra 演算法在道路節點圖上計算最短道路路徑（讓玩家沿著橋樑道路前往其他島）
function planRoadWaypoints(startX, startZ, goalX, goalZ) { // 開始規劃沿路路徑
  const startWalkway = getWalkwayAt(startX, startZ); // 玩家目前所在區塊
  const goalWalkway = getWalkwayAt(goalX, goalZ); // 目標所在區塊

  // 若起點與終點在同一塊陸地或同一座橋樑上，可直接前往目標點（防護網不阻擋）
  if (startWalkway && goalWalkway && startWalkway === goalWalkway) { // 同一區塊內移動
    return [new THREE.Vector3(goalX, 0.75, goalZ)]; // 直接前往目標點
  } // 結束同區塊判斷

  const startIslandIdx = startWalkway && startWalkway.islandIndex >= 0 ? startWalkway.islandIndex : -1; // 目前所在島嶼索引
  const goalIslandIdx = goalWalkway && goalWalkway.islandIndex >= 0 ? goalWalkway.islandIndex : -1; // 目標所在島嶼索引

  const startIdx = findNearestRoadNodeIndex(startX, startZ, startIslandIdx); // 起點最近道路節點
  const goalIdx = findNearestRoadNodeIndex(goalX, goalZ, goalIslandIdx); // 終點最近道路節點

  const count = roadGraphNodes.length; // 節點總數
  const dist = new Array(count).fill(Infinity); // 最短距離表
  const prev = new Array(count).fill(-1); // 前驅節點表
  const visited = new Array(count).fill(false); // 已走訪標記

  dist[startIdx] = 0; // 起點節點距離為 0

  for (let step = 0; step < count; step++) { // 執行 Dijkstra 最短路徑搜尋
    let u = -1; // 當前最小距離節點
    let minD = Infinity; // 最小距離
    for (let i = 0; i < count; i++) { // 尋找未走訪中距離最小者
      if (!visited[i] && dist[i] < minD) { // 符合條件
        minD = dist[i]; // 更新最小距離
        u = i; // 更新節點
      } // 結束判斷
    } // 結束尋找迴圈
    if (u === -1 || u === goalIdx) break; // 到達終點或無可達節點即停止
    visited[u] = true; // 標記已走訪

    const nodeU = roadGraphNodes[u]; // 取得節點 U
    for (let k = 0; k < nodeU.neighbors.length; k++) { // 遍歷相鄰道路節點
      const neighborId = nodeU.neighbors[k]; // 相鄰節點 ID
      const v = roadGraphNodes.findIndex((item) => item.id === neighborId); // 取得索引
      if (v === -1 || visited[v]) continue; // 略過無效或已走訪節點
      const nodeV = roadGraphNodes[v]; // 取得節點 V
      const edgeCost = Math.hypot(nodeV.x - nodeU.x, nodeV.z - nodeU.z); // 道路段長度權重
      if (dist[u] + edgeCost < dist[v]) { // 找到更短路徑
        dist[v] = dist[u] + edgeCost; // 更新距離
        prev[v] = u; // 記錄前驅節點
      } // 結束鬆弛判斷
    } // 結束鄰居迴圈
  } // 結束 Dijkstra 迴圈

  const nodeIndices = []; // 重建節點序列
  let curr = goalIdx; // 從終點回溯
  while (curr !== -1) { // 回溯至起點
    nodeIndices.push(curr); // 加入序列
    curr = prev[curr]; // 前移至前驅節點
  } // 結束回溯
  nodeIndices.reverse(); // 反轉為起點到終點順序

  const waypoints = []; // 最終路徑點陣列
  for (let i = 0; i < nodeIndices.length; i++) { // 加入沿路節點座標
    const n = roadGraphNodes[nodeIndices[i]]; // 取得節點
    waypoints.push(new THREE.Vector3(n.x, 0.75, n.z)); // 加入路徑點
  } // 結束加入節點迴圈
  waypoints.push(new THREE.Vector3(goalX, 0.75, goalZ)); // 最後加入目標島嶼上的精準落點
  return waypoints; // 回傳完整沿路路徑
} // 結束規劃沿路路徑

// 檢查某一點 (x, z) 在目前跳躍高度 jumpHeight 下是否與障礙物發生阻擋碰撞（防護網不阻擋，玩家可自由走出防護網）
// 回傳物件：{ blocked: boolean, hitVaultable: boolean }
function checkObstacleAt(x, z, jumpHeight = 0, entityRadius = 0.25) { // 開始檢查障礙物碰撞與越障
  let hitVaultable = false; // 紀錄是否碰到可跳躍越過的矮障礙物

  for (let i = 0; i < obstacles.length; i++) { // 遍歷所有障礙物
    const ob = obstacles[i]; // 取得單一障礙物
    let isTouching = false; // 紀錄水平位置是否重疊

    if (ob.type === 'circle') { // 圓形碰撞體
      const dist = Math.hypot(x - ob.x, z - ob.z); // 計算圓心距離
      if (dist < ob.radius + entityRadius) { // 水平重疊
        isTouching = true; // 標記接觸
      } // 結束圓形判斷
    } else if (ob.type === 'box') { // 方塊碰撞體
      const dx = x - ob.x; // 相對中心 X 差值
      const dz = z - ob.z; // 相對中心 Z 差值
      const cosA = Math.cos(-ob.rotY); // 旋轉餘弦
      const sinA = Math.sin(-ob.rotY); // 旋轉正弦
      const localX = dx * cosA - dz * sinA; // 局部 X 座標
      const localZ = dx * sinA + dz * cosA; // 局部 Z 座標

      const closestX = Math.max(-ob.halfW, Math.min(ob.halfW, localX)); // 方塊內最近 X
      const closestZ = Math.max(-ob.halfD, Math.min(ob.halfD, localZ)); // 方塊內最近 Z
      const distSq = (localX - closestX) * (localX - closestX) + (localZ - closestZ) * (localZ - closestZ); // 平方距離

      if (distSq < entityRadius * entityRadius) { // 水平重疊
        isTouching = true; // 標記接觸
      } // 結束方塊判斷
    } // 結束型態判斷

    if (isTouching) { // 若水平位置碰到該障礙物
      if (ob.vaultable) { // 若為可跳躍越過的矮障礙物
        hitVaultable = true; // 標記遇到可越過障礙物
        if (jumpHeight <= 0.12) { // 尚未起跳
          return { blocked: true, hitVaultable: true }; // 提示可跳躍越過
        } // 結束跳躍高度判斷
      } else { // 不可越過障礙物（以滑動繞行處理，不受高度限制）
        return { blocked: true, hitVaultable: false }; // 回傳阻擋以便走側向滑動繞行
      } // 結束可越過判斷
    } // 結束接觸判斷
  } // 結束障礙物迴圈

  return { blocked: false, hitVaultable }; // 可通過（或已跳躍越過）
} // 結束檢查障礙物碰撞與越障

// 處理滑鼠點擊畫面，沿著道路前往其他島（支援走出防護網、跨島移動、不走水面）
function handlePlayerClickMove(screenX, screenY) { // 開始處理點擊移動
  if (!isGameStarted || !playerEntity || !camera || !scene) return; // 遊戲尚未開始或物件未就緒則不移動
  if (activeQuizStampIndex !== -1) return; // 正在作答數學選擇題時先暫停點擊走動

  const w = window.innerWidth || 1; // 視窗寬度
  const h = window.innerHeight || 1; // 視窗高度

  // 將螢幕像素座標轉換為 Three.js NDC (-1 到 +1)
  pointerNDC.x = (screenX / w) * 2 - 1; // 轉換 X 座標
  pointerNDC.y = -(screenY / h) * 2 + 1; // 轉換 Y 座標

  raycaster.setFromCamera(pointerNDC, camera); // 從攝影機發射滑鼠射線

  // 與高度 y = 0.75（陸地與橋面平面）求交點，不受高度限制
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.75); // 定義地面水平面
  const hitPoint = new THREE.Vector3(); // 儲存射線交點
  const didHit = raycaster.ray.intersectPlane(groundPlane, hitPoint); // 計算交點

  if (didHit) { // 若射線有交到地面平面
    let finalTarget = null; // 最終可行走落點

    // 點擊位置必須在可行走陸地/橋樑上（排除水面）；若點到水面則改為最近的可行走岸邊/橋樑點
    if (isPointOnWalkableSurface(hitPoint.x, hitPoint.z)) { // 驗證位於陸地或橋樑
      finalTarget = { x: hitPoint.x, z: hitPoint.z }; // 使用點擊落點
    } else { // 點到水面，尋找最近可行走點避免落水
      finalTarget = findNearestWalkablePoint(hitPoint.x, hitPoint.z); // 取得最近可行走點
    } // 結束水面判斷

    if (finalTarget) { // 規劃沿著道路前往目標島嶼的路徑點
      playerEntity.waypoints = planRoadWaypoints( // 計算道路路徑點
        playerEntity.mesh.position.x,
        playerEntity.mesh.position.z,
        finalTarget.x,
        finalTarget.z
      ); // 結束路徑規劃
    } // 結束 finalTarget 判斷
  } // 結束射線交點判斷
} // 結束處理點擊移動

// 更新玩家沿著道路移動、走出防護網、跳躍越過障礙物、跨島移動、集章觸發、手腳擺動與寵物跟隨
function updatePlayerEntity() { // 開始更新玩家實體
  if (!isGameStarted || !playerEntity) return; // 遊戲未開始則略過

  if (lastWrongFeedbackTimer > 0) { // 遞減答錯打叉符號計時器
    lastWrongFeedbackTimer--; // 減少一幀
  } // 結束打叉計時更新

  const char = playerEntity.character; // 取得玩家角色關節群組
  const pos = playerEntity.mesh.position; // 取得玩家目前位置
  let isMoving = false; // 紀錄本幀是否在水平移動

  // 更新垂直跳躍物理（重力加速度，不受高度限制）
  if (!playerEntity.isGrounded || playerEntity.jumpVel > 0) { // 在空中或剛起跳
    playerEntity.jumpHeight += playerEntity.jumpVel; // 更新跳躍高度
    playerEntity.jumpVel -= 0.014; // 套用重力加速度向下拉回
    if (playerEntity.jumpHeight <= 0) { // 落地
      playerEntity.jumpHeight = 0; // 高度歸零
      playerEntity.jumpVel = 0; // 垂直速度歸零
      playerEntity.isGrounded = true; // 回到地面狀態
    } // 結束落地判斷
  } // 結束跳躍物理更新

  if (activeQuizStampIndex === -1 && playerEntity.waypoints && playerEntity.waypoints.length > 0) { // 非作答中且仍有沿路路徑點
    const currentWaypoint = playerEntity.waypoints[0]; // 取得目前要前往的路徑點
    const dx = currentWaypoint.x - pos.x; // X 軸剩餘距離
    const dz = currentWaypoint.z - pos.z; // Z 軸剩餘距離
    const dist = Math.hypot(dx, dz); // 平面剩餘距離

    if (dist <= 0.42 && playerEntity.isGrounded) { // 已抵達目前路徑點，前往下一個道路節點或最終落點
      playerEntity.waypoints.shift(); // 移除已抵達的路徑點
    } else if (dist > 0.02) { // 朝目前路徑點前進
      const nx = dx / dist; // 單位方向 X
      const nz = dz / dist; // 單位方向 Z
      const step = Math.min(playerEntity.speed, dist); // 本幀移動步長
      const nextX = pos.x + nx * step; // 預測下一步 X
      const nextZ = pos.z + nz * step; // 預測下一步 Z

      // 1. 檢查不可走水面（下一步必須在陸地或橋樑上；防護網不限制，玩家可自由走出防護網）
      const onWalkable = isPointOnWalkableSurface(nextX, nextZ); // 檢查是否非水面

      // 2. 探測前方是否有可跳躍越過的矮障礙物，若在地面則自動起跳越過
      const lookAheadX = pos.x + nx * (step + 0.45); // 前方探測 X
      const lookAheadZ = pos.z + nz * (step + 0.45); // 前方探測 Z
      const checkAhead = checkObstacleAt(lookAheadX, lookAheadZ, playerEntity.jumpHeight, 0.25); // 前方探測結果

      if (onWalkable && checkAhead.hitVaultable && playerEntity.isGrounded && isPointOnWalkableSurface(lookAheadX, lookAheadZ)) { // 遇到可越過矮障礙物自動起跳
        triggerPlayerJump(); // 觸發跳躍越過障礙物
      } // 結束自動越障跳躍判斷

      const recheckAfterJump = checkObstacleAt(nextX, nextZ, playerEntity.jumpHeight, 0.25); // 重新檢查目前跳躍高度下是否可通過

      if (onWalkable && !recheckAfterJump.blocked) { // 合法地面且無阻擋（可自由走出防護網或已越障）
        pos.x = nextX; // 更新 X
        pos.z = nextZ; // 更新 Z
        isMoving = true; // 標記正在移動
      } else if (isPointOnWalkableSurface(nextX, pos.z) && !checkObstacleAt(nextX, pos.z, playerEntity.jumpHeight, 0.25).blocked) { // 嘗試沿 X 軸滑動
        pos.x = nextX; // 更新 X
        isMoving = true; // 標記正在移動
      } else if (isPointOnWalkableSurface(pos.x, nextZ) && !checkObstacleAt(pos.x, nextZ, playerEntity.jumpHeight, 0.25).blocked) { // 嘗試沿 Z 軸滑動
        pos.z = nextZ; // 更新 Z
        isMoving = true; // 標記正在移動
      } else if (onWalkable) { // 若正前方遇到障礙物且左右滑動受阻，嘗試微調偏轉角度繞過障礙物（不走水面）
        const angles = [0.45, -0.45, 0.9, -0.9]; // 繞行偏轉角度
        let bypassed = false; // 是否成功繞行
        for (let a = 0; a < angles.length; a++) { // 嘗試各個偏轉方向
          const cosB = Math.cos(angles[a]); // 偏轉餘弦
          const sinB = Math.sin(angles[a]); // 偏轉正弦
          const bx = nx * cosB - nz * sinB; // 偏轉方向 X
          const bz = nx * sinB + nz * cosB; // 偏轉方向 Z
          const tryX = pos.x + bx * step; // 嘗試 X
          const tryZ = pos.z + bz * step; // 嘗試 Z
          if (isPointOnWalkableSurface(tryX, tryZ) && !checkObstacleAt(tryX, tryZ, playerEntity.jumpHeight, 0.25).blocked) { // 不走水面且可通過
            pos.x = tryX; // 更新 X
            pos.z = tryZ; // 更新 Z
            isMoving = true; // 標記正在移動
            bypassed = true; // 標記成功繞行
            break; // 跳出迴圈
          } // 結束嘗試判斷
        } // 結束繞行迴圈
        if (!bypassed && playerEntity.isGrounded) { // 仍被矮物擋住時嘗試跳躍越過
          triggerPlayerJump(); // 觸發跳躍
        } // 結束跳躍嘗試
      } else { // 若一步跨出交界邊緣，朝目標路徑點做更細緻的步進靠近，不跳過橋樑節點
        const smallStep = step * 0.45; // 較小前進步長
        const subX = pos.x + nx * smallStep; // 微調 X
        const subZ = pos.z + nz * smallStep; // 微調 Z
        if (isPointOnWalkableSurface(subX, subZ) && !checkObstacleAt(subX, subZ, playerEntity.jumpHeight, 0.25).blocked) { // 微調後在可行走面上且無阻擋
          pos.x = subX; // 更新 X
          pos.z = subZ; // 更新 Z
          isMoving = true; // 標記正在移動
        } else if (playerEntity.waypoints.length === 1) { // 僅剩最後落點且確實遇到水岸邊界，停止在岸邊不入水
          playerEntity.waypoints = []; // 清除路徑點
        } // 結束微調判斷
      } // 結束移動與碰撞決策

      pos.y = playerEntity.groundY + playerEntity.jumpHeight; // 套用地面高度與跳躍高度
      playerEntity.mesh.rotation.y = Math.atan2(nx, nz); // 讓玩家面向移動方向
    } // 結束距離判斷
  } else { // 無路徑點時仍套用跳躍高度
    pos.y = playerEntity.groundY + playerEntity.jumpHeight; // 更新 Y 座標
  } // 結束路徑點判斷

  checkPlayerStampTrigger(); // 檢查是否走到尚未答對的集章點以開啟數學選擇題

  if (isMoving || !playerEntity.isGrounded) { // 移動或跳躍時套用自然手腳擺動
    const t = animClock + playerEntity.phaseOffset; // 動畫相位
    const swing = !playerEntity.isGrounded ? 0.55 : Math.sin(t) * 0.65; // 跳躍時雙腳微張、走路時正負擺動

    // 左右腳正負相反；手以肩膀為中心前後擺動，且手與同側的腳相反
    char.leftHipPivot.rotation.x = swing; // 左腳擺動
    char.rightHipPivot.rotation.x = -swing; // 右腳與左腳正負相反
    char.leftShoulderPivot.rotation.x = -swing; // 左手與左腳相反
    char.rightShoulderPivot.rotation.x = swing; // 右手與右腳相反
  } else { // 停止時手腳平緩歸位
    char.leftHipPivot.rotation.x *= 0.8; // 左腳回正
    char.rightHipPivot.rotation.x *= 0.8; // 右腳回正
    char.leftShoulderPivot.rotation.x *= 0.8; // 左手回正
    char.rightShoulderPivot.rotation.x *= 0.8; // 右手回正
  } // 結束手腳姿勢判斷

  // 若玩家有帶寵物，讓寵物跟隨在玩家身旁且同樣不走水面
  if (char.petGroup) { // 判斷是否有寵物
    const t = animClock + playerEntity.phaseOffset; // 寵物動畫相位
    const offsetLocal = new THREE.Vector3(0.55, 0, -0.35); // 寵物側後方相對偏移
    offsetLocal.applyAxisAngle(new THREE.Vector3(0, 1, 0), playerEntity.mesh.rotation.y); // 依玩家面向旋轉
    const petTargetX = pos.x + offsetLocal.x; // 寵物期望 X
    const petTargetZ = pos.z + offsetLocal.z; // 寵物期望 Z

    if (isPointOnWalkableSurface(petTargetX, petTargetZ)) { // 確保寵物不踏入水面
      char.petGroup.position.x = petTargetX; // 更新寵物 X
      char.petGroup.position.z = petTargetZ; // 更新寵物 Z
    } // 結束寵物水面檢查
    char.petGroup.position.y = playerEntity.groundY + (isMoving ? Math.abs(Math.sin(t * 1.5)) * 0.08 : 0); // 移動時小跳步
    char.petGroup.rotation.y = playerEntity.mesh.rotation.y; // 寵物面向與玩家一致
  } // 結束寵物跟隨更新
} // 結束更新玩家實體

// 取得玩家在 3D 空間頭頂上方對應的 2D 螢幕座標（供 p5.js 繪製暱稱標籤）
function getPlayerScreenLabelInfo() { // 開始計算玩家螢幕標籤座標
  if (!isGameStarted || !playerEntity || !camera) return null; // 未開始或無玩家則回傳 null

  const worldTop = new THREE.Vector3( // 玩家頭頂上方世界座標
    playerEntity.mesh.position.x,
    playerEntity.mesh.position.y + 2.15,
    playerEntity.mesh.position.z
  ); // 結束世界座標設定

  const projected = worldTop.clone().project(camera); // 投影至 NDC (-1 到 1)
  if (projected.z > 1) return null; // 若在攝影機後方則不顯示

  const w = window.innerWidth || 800; // 視窗寬度
  const h = window.innerHeight || 600; // 視窗高度

  return { // 回傳螢幕像素座標與暱稱文字
    x: (projected.x * 0.5 + 0.5) * w,
    y: (-projected.y * 0.5 + 0.5) * h,
    nickname: playerNickname
  }; // 結束回傳物件
} // 結束計算玩家螢幕標籤座標

// 用圓柱與方塊拼出腳踏車（含車架、前後輪與把手）
function buildBicycleMesh() { // 開始建立腳踏車網格
  const bikeGroup = new THREE.Group(); // 建立腳踏車群組
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 }); // 紅色車架材質
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 }); // 黑色輪胎材質
  const handleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 }); // 深灰把手材質

  [-0.45, 0.45].forEach((zOff) => { // 建立前後兩顆圓柱輪胎
    const wheelMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 12), tireMat); // 建立輪胎圓柱
    wheelMesh.rotation.z = Math.PI / 2; // 旋轉圓柱使其成為直立車輪
    wheelMesh.position.set(0, 0.28, zOff); // 設定前後輪位置
    wheelMesh.castShadow = true; // 輪胎投射陰影
    bikeGroup.add(wheelMesh); // 加入腳踏車群組
  }); // 結束輪胎迴圈

  const frameMesh = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.85), frameMat); // 建立車架方塊
  frameMesh.position.set(0, 0.44, 0); // 設定車架高度
  frameMesh.castShadow = true; // 車架投射陰影
  bikeGroup.add(frameMesh); // 加入腳踏車群組

  const handleBar = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.06, 0.06), handleMat); // 建立腳踏車橫向把手
  handleBar.position.set(0, 0.72, 0.35); // 放在車頭前方（+Z）
  handleBar.castShadow = true; // 把手投射陰影
  bikeGroup.add(handleBar); // 加入腳踏車群組

  return bikeGroup; // 回傳腳踏車群組
} // 結束建立腳踏車網格

// 建立橫跨五塊陸地的路徑點，讓走路路人與騎腳踏車公仔逐點移動
function createPedestrians() { // 開始建立移動行人與單車騎士
  const topY = 0.75; // 陸地與橋面頂面高度

  const tourPathA = [ // 路徑 A：串聯五塊陸地的遊園路線
    new THREE.Vector3(ISLAND_CENTERS[4].x, topY, ISLAND_CENTERS[4].z + 1.5), // 中央陸地
    new THREE.Vector3(ISLAND_CENTERS[0].x, topY, ISLAND_CENTERS[0].z + 1.5), // 摩天輪區
    new THREE.Vector3(ISLAND_CENTERS[1].x, topY, ISLAND_CENTERS[1].z + 1.5), // 旋轉木馬區
    new THREE.Vector3(ISLAND_CENTERS[3].x, topY, ISLAND_CENTERS[3].z - 1.5), // 迎賓廣場區
    new THREE.Vector3(ISLAND_CENTERS[2].x, topY, ISLAND_CENTERS[2].z + 1.8)  // 碰碰車區
  ]; // 結束路徑 A

  const tourPathB = [ // 路徑 B：反向串聯五塊陸地的遊園路線
    new THREE.Vector3(ISLAND_CENTERS[1].x, topY, ISLAND_CENTERS[1].z + 1.5), // 旋轉木馬區
    new THREE.Vector3(ISLAND_CENTERS[4].x, topY, ISLAND_CENTERS[4].z + 1.5), // 中央陸地
    new THREE.Vector3(ISLAND_CENTERS[2].x, topY, ISLAND_CENTERS[2].z + 1.8), // 碰碰車區
    new THREE.Vector3(ISLAND_CENTERS[3].x, topY, ISLAND_CENTERS[3].z - 1.5), // 迎賓廣場區
    new THREE.Vector3(ISLAND_CENTERS[0].x, topY, ISLAND_CENTERS[0].z + 1.5)  // 摩天輪區
  ]; // 結束路徑 B

  // 路人 1：蘋果頭、紅衣、棕髮、戴帽子、背背包、帶小狗
  const walker1 = createCapsuleCharacter({ // 建立走路路人 1
    fruitType: 'apple', // 蘋果頭
    shirtColor: 0xef4444, // 紅色上衣
    hairColor: 0x78350f, // 棕色頭髮
    pantsColor: 0x1e293b, // 深藍褲子
    hasHat: true, // 戴帽子
    hatColor: 0xfde047, // 黃色帽子
    hasBackpack: true, // 背背包
    backpackColor: 0x3b82f6, // 藍色背包
    hasPet: true, // 帶著寵物
    petColor: 0xd97706 // 橘棕色寵物
  }); // 結束路人 1 設定
  walker1.rootGroup.position.copy(tourPathA[0]); // 設定起始點
  scene.add(walker1.rootGroup); // 加入場景
  pedestrians.push({ // 記錄路人 1 動態資料
    character: walker1, // 角色物件
    mesh: walker1.rootGroup, // 移動主體
    path: tourPathA, // 路徑點陣列
    targetIndex: 1, // 下一目標點索引
    speed: 0.05, // 走路速度
    isCyclist: false, // 非騎腳踏車
    phaseOffset: 0 // 擺動相位偏移
  }); // 結束記錄路人 1

  // 路人 2：橘子頭、綠衣、黑髮、不戴帽、不背包、不帶寵物
  const walker2 = createCapsuleCharacter({ // 建立走路路人 2
    fruitType: 'orange', // 橘子頭
    shirtColor: 0x10b981, // 綠色上衣
    hairColor: 0x18181b, // 黑色頭髮
    pantsColor: 0x475569, // 灰褲子
    hasHat: false, // 不戴帽
    hasBackpack: false, // 不背包
    hasPet: false // 不帶寵物
  }); // 結束路人 2 設定
  walker2.rootGroup.position.copy(tourPathB[1]); // 設定起始點
  scene.add(walker2.rootGroup); // 加入場景
  pedestrians.push({ // 記錄路人 2 動態資料
    character: walker2, // 角色物件
    mesh: walker2.rootGroup, // 移動主體
    path: tourPathB, // 路徑點陣列
    targetIndex: 2, // 下一目標點索引
    speed: 0.045, // 走路速度
    isCyclist: false, // 非騎腳踏車
    phaseOffset: 1.7 // 擺動相位偏移
  }); // 結束記錄路人 2

  // 路人 3：檸檬頭、粉紅衣、金髮、戴帽子、不背包、帶寵物
  const walker3 = createCapsuleCharacter({ // 建立走路路人 3
    fruitType: 'lemon', // 檸檬頭
    shirtColor: 0xec4899, // 粉紅上衣
    hairColor: 0xf59e0b, // 金色頭髮
    pantsColor: 0x334155, // 深灰褲子
    hasHat: true, // 戴帽子
    hatColor: 0x38bdf8, // 天藍帽子
    hasBackpack: false, // 不背包
    hasPet: true, // 帶著寵物
    petColor: 0xf472b6 // 粉嫩寵物
  }); // 結束路人 3 設定
  walker3.rootGroup.position.copy(tourPathA[3]); // 設定起始點
  scene.add(walker3.rootGroup); // 加入場景
  pedestrians.push({ // 記錄路人 3 動態資料
    character: walker3, // 角色物件
    mesh: walker3.rootGroup, // 移動主體
    path: tourPathA, // 路徑點陣列
    targetIndex: 4, // 下一目標點索引
    speed: 0.048, // 走路速度
    isCyclist: false, // 非騎腳踏車
    phaseOffset: 3.1 // 擺動相位偏移
  }); // 結束記錄路人 3

  // 騎腳踏車公仔 1：草莓頭、藍衣、深棕髮、背背包、坐在單車上雙手握把手、雙腳用 sin 踩踏板
  const cyclistGroup1 = new THREE.Group(); // 建立單車與公仔組合群組
  const rider1 = createCapsuleCharacter({ // 建立草莓頭公仔
    fruitType: 'strawberry', // 草莓頭
    shirtColor: 0x2563eb, // 藍色上衣
    hairColor: 0x451a03, // 深棕頭髮
    pantsColor: 0x1e293b, // 深色褲子
    hasHat: false, // 不戴帽
    hasBackpack: true, // 背背包
    backpackColor: 0xf97316, // 橘色背包
    hasPet: false // 單車公仔不帶地面寵物
  }); // 結束公仔 1 設定
  rider1.rootGroup.position.set(0, 0.36, -0.05); // 調整公仔坐在腳踏車座墊高度
  rider1.leftShoulderPivot.rotation.x = -0.85; // 左手往前伸握住腳踏車把手
  rider1.rightShoulderPivot.rotation.x = -0.85; // 右手往前伸握住腳踏車把手
  cyclistGroup1.add(rider1.rootGroup); // 將公仔加入單車群組

  const bike1 = buildBicycleMesh(); // 建立腳踏車 1
  cyclistGroup1.add(bike1); // 將腳踏車加入群組
  cyclistGroup1.position.copy(tourPathB[0]); // 設定單車公仔 1 起始點
  scene.add(cyclistGroup1); // 加入場景
  pedestrians.push({ // 記錄單車公仔 1 動態資料
    character: rider1, // 公仔物件
    mesh: cyclistGroup1, // 整體移動群組
    path: tourPathB, // 移動路徑
    targetIndex: 1, // 下一目標點
    speed: 0.095, // 騎車速度
    isCyclist: true, // 標記為騎腳踏車公仔
    phaseOffset: 0 // 踩踏相位偏移
  }); // 結束記錄單車公仔 1

  // 騎腳踏車公仔 2：葡萄頭、黃衣、紫髮、戴帽子、不背包、坐在單車上雙手握把手、雙腳用 sin 踩踏板
  const cyclistGroup2 = new THREE.Group(); // 建立第二組單車公仔群組
  const rider2 = createCapsuleCharacter({ // 建立葡萄頭公仔
    fruitType: 'grape', // 葡萄頭
    shirtColor: 0xeab308, // 黃色上衣
    hairColor: 0x6b21a8, // 紫色頭髮
    pantsColor: 0x0f172a, // 深色褲子
    hasHat: true, // 戴帽子
    hatColor: 0x22c55e, // 綠色帽子
    hasBackpack: false, // 不背包
    hasPet: false // 不帶寵物
  }); // 結束公仔 2 設定
  rider2.rootGroup.position.set(0, 0.36, -0.05); // 調整公仔坐在腳踏車座墊高度
  rider2.leftShoulderPivot.rotation.x = -0.85; // 左手往前握把手
  rider2.rightShoulderPivot.rotation.x = -0.85; // 右手往前握把手
  cyclistGroup2.add(rider2.rootGroup); // 將公仔加入群組

  const bike2 = buildBicycleMesh(); // 建立腳踏車 2
  cyclistGroup2.add(bike2); // 將腳踏車加入群組
  cyclistGroup2.position.copy(tourPathA[2]); // 設定單車公仔 2 起始點
  scene.add(cyclistGroup2); // 加入場景
  pedestrians.push({ // 記錄單車公仔 2 動態資料
    character: rider2, // 公仔物件
    mesh: cyclistGroup2, // 整體移動群組
    path: tourPathA, // 移動路徑
    targetIndex: 3, // 下一目標點
    speed: 0.09, // 騎車速度
    isCyclist: true, // 標記為騎腳踏車公仔
    phaseOffset: 2.2 // 踩踏相位偏移
  }); // 結束記錄單車公仔 2
} // 結束建立移動行人與單車騎士

// 更新遊樂設施動畫（摩天輪與旋轉木馬）
function updateAmusementRides() { // 開始更新遊樂設施動畫
  if (ferrisWheelGroup) { // 摩天輪轉輪持續轉動
    ferrisWheelGroup.rotation.z += 0.008; // 沿 Z 軸旋轉摩天輪
    ferrisCabins.forEach((cabin) => { // 反向旋轉車廂使其保持朝下直立
      cabin.rotation.z = -ferrisWheelGroup.rotation.z; // 抵銷轉輪旋轉角度
    }); // 結束車廂角度修正迴圈
  } // 結束摩天輪更新

  if (carouselPlatform) { // 旋轉木馬轉盤持續轉動
    carouselPlatform.rotation.y += 0.015; // 沿 Y 軸旋轉木馬轉盤
    carouselHorses.forEach((h) => { // 每匹木馬使用 sin 波上下起伏
      h.mesh.position.y = Math.sin(animClock * 0.4 + h.phase) * 0.22; // 計算上下起伏高度
    }); // 結束木馬起伏迴圈
  } // 結束旋轉木馬更新
} // 結束更新遊樂設施動畫

// 更新每位路人與騎腳踏車公仔的位置、面向與手腳動畫
function updatePedestrians() { // 開始更新行人與公仔動畫
  animClock += 0.14; // 推進動畫時間計數器

  pedestrians.forEach((item) => { // 逐一更新所有移動物件
    const targetPos = item.path[item.targetIndex]; // 取得當前目標路徑點
    const dir = new THREE.Vector3().subVectors(targetPos, item.mesh.position); // 計算前往目標點的方向向量
    const dist = dir.length(); // 計算與目標點的剩餘距離

    if (dist < 0.22) { // 當走到目標點附近時切換到下一個路徑點
      item.targetIndex = (item.targetIndex + 1) % item.path.length; // 切換至下一個路徑點並循環
    } else { // 尚未到達目標點時持續前進
      dir.normalize(); // 將方向向量單位化
      item.mesh.position.addScaledVector(dir, item.speed); // 沿方向向量移動一步
      item.mesh.rotation.y = Math.atan2(dir.x, dir.z); // 旋轉物件使其正面朝向前進方向
    } // 結束目標點判斷

    const t = animClock + item.phaseOffset; // 計算含相位偏移的動畫時間
    const char = item.character; // 取得角色關節物件

    if (item.isCyclist) { // 騎腳踏車公仔的動作邏輯
      // 雙手往前握住腳踏車把手（並隨騎乘微幅晃動）
      char.leftShoulderPivot.rotation.x = -0.85 + Math.sin(t * 0.5) * 0.04; // 左手向前握把手
      char.rightShoulderPivot.rotation.x = -0.85 - Math.sin(t * 0.5) * 0.04; // 右手向前握把手

      // 雙腳使用 sin 做踩踏板動作（左右腳相差半週期 Math.PI）
      char.leftHipPivot.rotation.x = Math.sin(t * 1.4) * 0.55; // 左腳用 sin 踩踏板
      char.rightHipPivot.rotation.x = Math.sin(t * 1.4 + Math.PI) * 0.55; // 右腳用相反相位的 sin 踩踏板
    } else { // 走路路人的自然走路姿勢
      const swing = Math.sin(t) * 0.65; // 計算左右腳擺動角度幅度

      // 左右腳正負相反（左腳 +swing，右腳 -swing）
      char.leftHipPivot.rotation.x = swing; // 左腳前後擺動
      char.rightHipPivot.rotation.x = -swing; // 右腳與左腳正負相反擺動

      // 手以肩膀為中心前後擺動，且手與同側的腳相反（左肩 -swing，右肩 +swing）
      char.leftShoulderPivot.rotation.x = -swing; // 左手與左腳相反擺動
      char.rightShoulderPivot.rotation.x = swing; // 右手與右腳相反擺動
    } // 結束走路/騎車動作分支

    // 若角色帶有寵物，讓寵物跟隨在角色側後方移動
    if (char.petGroup) { // 判斷是否有寵物
      const offsetLocal = new THREE.Vector3(0.65, 0, -0.45); // 寵物相對於角色的側後方偏移量
      offsetLocal.applyAxisAngle(new THREE.Vector3(0, 1, 0), item.mesh.rotation.y); // 依角色面向旋轉偏移向量
      char.petGroup.position.x = item.mesh.position.x + offsetLocal.x; // 更新寵物世界 X 座標
      char.petGroup.position.y = item.mesh.position.y + Math.abs(Math.sin(t * 1.5)) * 0.08; // 寵物小跳步起伏
      char.petGroup.position.z = item.mesh.position.z + offsetLocal.z; // 更新寵物世界 Z 座標
      char.petGroup.rotation.y = item.mesh.rotation.y; // 讓寵物面向與主人一致
    } // 結束寵物跟隨更新
  }); // 結束行人迴圈
} // 結束更新行人與公仔動畫

// 依視角 FOV、viewSize 與旋轉角度更新攝影機位置
function updateCameraPosition() { // 開始更新攝影機
  if (!camera) return; // 若攝影機尚未建立則直接返回

  cameraFov = Math.max(20, Math.min(50, cameraFov)); // 限制視角 FOV 在 20 到 50 度之間
  camera.fov = cameraFov; // 套用新的 FOV 視角
  camera.updateProjectionMatrix(); // 更新透視投影矩陣

  const distance = 44 * viewSize; // 依 viewSize 計算攝影機與五塊陸地中心的距離

  camera.position.x = distance * Math.sin(cameraAngleY) * Math.sin(cameraAngleX); // 計算攝影機 X 座標
  camera.position.y = distance * Math.cos(cameraAngleY); // 計算攝影機 Y 座標
  camera.position.z = distance * Math.sin(cameraAngleY) * Math.cos(cameraAngleX); // 計算攝影機 Z 座標

  camera.lookAt(0, 0, 0); // 讓攝影機始終看向場景中心點 (0, 0, 0)
} // 結束更新攝影機

// 當視窗大小變更時更新 Three.js 攝影機與渲染器尺寸
function resizeThreeScene(w, h) { // 開始調整 3D 場景尺寸
  if (!camera || !renderer) return; // 確保攝影機與渲染器皆已初始化
  const safeW = w || 800; // 確保寬度有效
  const safeH = h || 600; // 確保高度有效
  camera.aspect = safeW / safeH; // 更新攝影機寬高比
  camera.updateProjectionMatrix(); // 更新投影矩陣
  renderer.setSize(safeW, safeH); // 重新設定渲染器畫布大小
} // 結束調整 3D 場景尺寸

// 渲染目前 3D 場景一幀畫面
function renderThreeScene() { // 開始渲染 3D 場景
  if (!renderer || !scene || !camera) return; // 若核心物件尚未就緒則返回
  updateAmusementRides(); // 更新摩天輪與旋轉木馬動畫
  updatePedestrians(); // 更新路人、單車公仔與寵物動畫
  updatePlayerEntity(); // 更新玩家角色移動、跳躍越障與手腳動畫
  renderer.render(scene, camera); // 執行 Three.js 渲染
} // 結束渲染 3D 場景