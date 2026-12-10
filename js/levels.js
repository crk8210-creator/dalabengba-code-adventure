/**
 * 《達拉崩吧的程式大冒險》關卡資料（共 10 個闖關關卡 + 第 11 關慶功宴彩蛋）
 * 圖例：
 *   '.' = 可通行草地/地板
 *   '#' = 樹木/牆壁/障礙物
 *   '~' = 河水/岩漿
 *   '^' = 尖刺陷阱（可跳躍跨過）
 *   '*' = 荊棘叢（可揮劍砍除）
 *   'S' = 史萊姆（可揮劍擊退）
 *   'I' = 勇者之劍（需拾取）
 *   'K' = 國王（NPC）
 *   'D' = 惡龍昆圖庫塔（Boss，需攻擊扣血）
 *   'P' = 公主米婭莫拉 / 終點目標
 *   'G' = 過關終點旗幟
 */
(function (global) {
  const LEVELS = [
    {
      id: 1,
      chapter: '序章：國王的委託',
      avatar: '👑',
      title: '關卡 1：前往王座領取任務',
      desc: '國王正在召喚勇者達拉崩吧！請使用「向前走」積木，走到國王前面的任務捲軸處。',
      conceptTitle: '📖 什麼是「序列（Sequence）」？',
      conceptBody: `
        <p>電腦就像一位非常聽話但不會自己猜測的士兵。</p>
        <p>在程式設計裡，指令會<strong>由上而下、一個接一個</strong>依序執行，這就叫做<strong>序列（Sequence）</strong>。</p>
        <p>👉 試著從中間拖曳 3 個「向前走」積木到右邊工作區，再按「▶ 執行程式」！</p>
      `,
      hint: '數一數達拉崩吧距離金色捲軸有幾格？把 3 個「向前走」接在一起試試看！',
      parBlocks: 3,
      maxBlocks: 8,
      toolbox: ['forward', 'turnLeft', 'turnRight'],
      start: { x: 1, y: 4, dir: 1 },
      requirePickup: false,
      bossHp: 0,
      isBoss: false,
      grid: [
        '########',
        '#......#',
        '#......#',
        '#......#',
        '#...G..#',
        '#......#',
        '#......#',
        '########'
      ]
    },
    {
      id: 2,
      chapter: '序章：國王的委託',
      avatar: '⚔️',
      title: '關卡 2：拔出勇者之劍',
      desc: '出征前要先拿武器！請讓達拉崩吧前進、左轉，走到武器架並「拾取寶物」。',
      conceptTitle: '📖 方向感與動作指令',
      conceptBody: `
        <p>勇者只能往他「面對的方向」前進。</p>
        <p>遇到轉角時，記得先使用 <strong>左轉 ↺</strong> 或 <strong>右轉 ↻</strong>，再繼續向前走！</p>
        <p>走到發光的勇者之劍上時，別忘了加上 <strong>拾取寶物 ✋</strong> 積木喔！</p>
      `,
      hint: '路線提示：向前走 → 向前走 → 左轉 → 向前走 → 向前走 → 拾取寶物！',
      parBlocks: 6,
      maxBlocks: 10,
      toolbox: ['forward', 'turnLeft', 'turnRight', 'pickup'],
      start: { x: 1, y: 5, dir: 1 },
      requirePickup: true,
      bossHp: 0,
      isBoss: false,
      grid: [
        '########',
        '#......#',
        '#......#',
        '#..I...#',
        '#.#....#',
        '#......#',
        '#......#',
        '########'
      ]
    },
    {
      id: 3,
      chapter: '第一章：穿越黑森林',
      avatar: '🌲',
      title: '關卡 3：黑森林長橋',
      desc: '前面有一座長長的木橋！這次最多只能用 4 塊積木，快用「重複 N 次」積木過橋吧！',
      conceptTitle: '🔁 什麼是「迴圈（Loop）」？',
      conceptBody: `
        <p>如果要走 5 步，放 5 個「向前走」太累了！</p>
        <p>使用 <strong>重複 N 次</strong> 積木，把要重複的動作放進肚子裡，電腦就會自動幫你重複執行！</p>
        <p>這就是程式設計師最愛用的偷懶神器：<strong>迴圈（Loop）</strong>。</p>
      `,
      hint: '放一個「重複 5 次」積木，再把「向前走」放進它的肚子裡！',
      parBlocks: 2,
      maxBlocks: 4,
      toolbox: ['forward', 'turnLeft', 'turnRight', 'repeat'],
      start: { x: 1, y: 4, dir: 1 },
      requirePickup: false,
      bossHp: 0,
      isBoss: false,
      grid: [
        '~~~~~~~~',
        '~~~~~~~~',
        '~~~~~~~~',
        '~~~~~~~~',
        '~.....G~',
        '~~~~~~~~',
        '~~~~~~~~',
        '~~~~~~~~'
      ]
    },
    {
      id: 4,
      chapter: '第一章：穿越黑森林',
      avatar: '🌿',
      title: '關卡 4：砍開荊棘小徑',
      desc: '黑森林長滿了刺人的荊棘！結合「迴圈」與「揮劍攻擊」，一路砍過去吧！',
      conceptTitle: '⚔️ 在迴圈裡組合多個動作',
      conceptBody: `
        <p>迴圈裡面不只能放 1 個積木，也可以放<strong>一整組動作</strong>！</p>
        <p>例如每次都先「揮劍攻擊」砍掉前面的荊棘，再「向前走」一格。</p>
      `,
      hint: '試試看：重複 4 次 ➔ 裡面放「揮劍攻擊」＋「向前走」！',
      parBlocks: 3,
      maxBlocks: 5,
      toolbox: ['forward', 'turnLeft', 'turnRight', 'attack', 'repeat'],
      start: { x: 1, y: 3, dir: 1 },
      requirePickup: false,
      bossHp: 0,
      isBoss: false,
      grid: [
        '########',
        '#......#',
        '#......#',
        '#.***G.#',
        '#......#',
        '#......#',
        '#......#',
        '########'
      ]
    },
    {
      id: 5,
      chapter: '第一章：穿越黑森林',
      avatar: '🧭',
      title: '關卡 5：森林階梯迷蹤',
      desc: '這條階梯小路很有規律喔！找出重複的走法，用最少積木走出黑森林！',
      conceptTitle: '🧩 找出規律（Pattern Recognition）',
      conceptBody: `
        <p>觀察地圖：勇者目前面朝<strong>上方</strong>。</p>
        <p>每爬一階都是：「向前走 → 右轉 → 向前走 → 左轉」，這樣就會回到面朝上方的狀態！</p>
        <p>只要找出這組 4 步的規律，用「重複 4 次」就能輕鬆過關！</p>
      `,
      hint: '重複 4 次 ➔ 裡面依序放：向前走、右轉、向前走、左轉。',
      parBlocks: 5,
      maxBlocks: 7,
      toolbox: ['forward', 'turnLeft', 'turnRight', 'attack', 'repeat'],
      start: { x: 1, y: 6, dir: 0 },
      requirePickup: false,
      bossHp: 0,
      isBoss: false,
      grid: [
        '########',
        '#......#',
        '#...#G.#',
        '#..#..##',
        '#.#..###',
        '#...####',
        '#..#####',
        '########'
      ]
    },
    {
      id: 6,
      chapter: '第二章：勇闖惡龍城堡',
      avatar: '🏰',
      title: '關卡 6：進入昆圖庫塔的城堡',
      desc: '來到惡龍城堡長廊！這次不用自己數有幾格，試試看「重複直到抵達終點」積木！',
      conceptTitle: '♾️ 什麼是「條件迴圈（Repeat Until）」？',
      conceptBody: `
        <p>有時候我們不知道路到底有幾格，這時可以用 <strong>重複直到抵達終點</strong>！</p>
        <p>只要還沒碰到終點旗幟，它就會一直重複執行裡面的指令，直到過關為止。</p>
      `,
      hint: '放一個「重複直到抵達終點」，裡面放「向前走」就搞定了！',
      parBlocks: 2,
      maxBlocks: 4,
      toolbox: ['forward', 'turnLeft', 'turnRight', 'repeatUntilGoal'],
      start: { x: 1, y: 4, dir: 1 },
      requirePickup: false,
      bossHp: 0,
      isBoss: false,
      grid: [
        '########',
        '########',
        '########',
        '########',
        '#.....G#',
        '########',
        '########',
        '########'
      ]
    },
    {
      id: 7,
      chapter: '第二章：勇闖惡龍城堡',
      avatar: '⚠️',
      title: '關卡 7：小心尖刺陷阱！',
      desc: '城堡走廊出現了尖刺陷阱！請用「如果前方有陷阱就跳躍，否則向前走」安全通過！',
      conceptTitle: '🔀 什麼是「條件判斷（If / Else）」？',
      conceptBody: `
        <p>程式要變聰明，就要學會看情況做決定！</p>
        <p><strong>如果 前方有 [陷阱]</strong> ➔ 就執行 <strong>跳躍 🦘</strong>（一次跳過 2 格！）</p>
        <p><strong>否則（沒有陷阱的話）</strong> ➔ 就執行 <strong>向前走</strong>。</p>
        <p>把它放進「重複直到抵達終點」裡，勇者就會自己閃陷阱囉！</p>
      `,
      hint: '外層用「重複直到抵達終點」，裡面放「如果前方有 陷阱 執行 跳躍 / 否則 向前走」。',
      parBlocks: 4,
      maxBlocks: 6,
      toolbox: ['forward', 'jump', 'repeatUntilGoal', 'ifElseAhead'],
      start: { x: 0, y: 4, dir: 1 },
      requirePickup: false,
      bossHp: 0,
      isBoss: false,
      grid: [
        '########',
        '########',
        '########',
        '########',
        '..^.^..G',
        '########',
        '########',
        '########'
      ]
    },
    {
      id: 8,
      chapter: '第二章：勇闖惡龍城堡',
      avatar: '🟢',
      title: '關卡 8：史萊姆與陷阱大混戰',
      desc: '走廊上同時有「史萊姆」和「尖刺陷阱」！遇到史萊姆要攻擊，遇到陷阱要跳躍喔！',
      conceptTitle: '🧠 多重條件判斷組合',
      conceptBody: `
        <p>你可以把兩個「如果」積木上下排在一起：</p>
        <p>1. <strong>如果前方有 史萊姆</strong> ➔ <strong>揮劍攻擊</strong>（清掉史萊姆）</p>
        <p>2. <strong>如果前方有 陷阱</strong> ➔ <strong>跳躍</strong>；<strong>否則</strong> ➔ <strong>向前走</strong></p>
        <p>這樣不管前面出現什麼怪物或陷阱，勇者都能見招拆招！</p>
      `,
      hint: '在「重複直到抵達終點」內，先放「如果前方有 史萊姆 執行 揮劍攻擊」，下面再放「如果前方有 陷阱 執行 跳躍 / 否則 向前走」。',
      parBlocks: 6,
      maxBlocks: 8,
      toolbox: ['forward', 'jump', 'attack', 'repeatUntilGoal', 'ifAhead', 'ifElseAhead'],
      start: { x: 0, y: 3, dir: 1 },
      requirePickup: false,
      bossHp: 0,
      isBoss: false,
      grid: [
        '########',
        '########',
        '########',
        '.S^.S.^G',
        '########',
        '########',
        '########',
        '########'
      ]
    },
    {
      id: 9,
      chapter: '第三章：決戰昆圖庫塔',
      avatar: '🔥',
      title: '關卡 9：習得「勇者連擊」必殺技',
      desc: '決戰前先學會把連招打包！請在「定義 勇者連擊」中放入「揮劍攻擊＋向前走＋向前走」，再用迴圈呼叫 2 次！',
      conceptTitle: '📦 什麼是「函式（Function）」？',
      conceptBody: `
        <p>當一組動作常常用到時，我們可以幫它取個名字打包起來，這就叫做<strong>函式（Function）</strong>！</p>
        <p>只要在 <strong>定義「勇者連擊」</strong> 裡組好連招，主程式就能直接用 <strong>使出「勇者連擊」</strong> 一鍵發動！</p>
      `,
      hint: '在「定義 勇者連擊」放入：揮劍攻擊、向前走、向前走。主程式放「重複 2 次」➔「使出 勇者連擊」。',
      parBlocks: 6,
      maxBlocks: 9,
      toolbox: ['forward', 'attack', 'repeat', 'defineCombo', 'callCombo'],
      start: { x: 1, y: 4, dir: 1 },
      requirePickup: false,
      bossHp: 0,
      isBoss: false,
      grid: [
        '########',
        '#......#',
        '#......#',
        '#......#',
        '#.S.SG.#',
        '#......#',
        '#......#',
        '########'
      ]
    },
    {
      id: 10,
      chapter: '第三章：決戰昆圖庫塔',
      avatar: '🐉',
      title: '關卡 10：打敗昆圖庫塔，救出米婭莫拉！',
      desc: '終極 Boss 惡龍「昆圖庫塔」有 100 HP（每次揮劍扣 25 HP）！定義必殺技並打倒惡龍，走到公主「米婭莫拉」身邊吧！',
      conceptTitle: '🏆 終極挑戰：函式 ＋ 迴圈 ＋ 序列',
      conceptBody: `
        <p>昆圖庫塔就在達拉崩吧正前方一格，共有 <strong>100 點血量</strong>，每次攻擊會造成 25 點傷害（總共需要攻擊 4 次）。</p>
        <p>💡 建議作法：定義「勇者連擊」為 2 次揮劍攻擊（50 傷害），主程式用「重複 2 次」使出勇者連擊，打倒惡龍後再往前走 3 步救出公主米婭莫拉！</p>
      `,
      hint: '定義「勇者連擊」= 攻擊 + 攻擊。主程式：重複 2 次「使出勇者連擊」，接著「向前走」3 次（或重複 3 次向前走）！',
      parBlocks: 6,
      maxBlocks: 10,
      toolbox: ['forward', 'attack', 'jump', 'repeat', 'defineCombo', 'callCombo'],
      start: { x: 1, y: 4, dir: 1 },
      requirePickup: false,
      bossHp: 100,
      isBoss: true,
      grid: [
        '########',
        '#......#',
        '#......#',
        '#......#',
        '#.D.P..#',
        '#......#',
        '#......#',
        '########'
      ]
    },
    {
      id: 11,
      chapter: '終章：慶功宴彩蛋',
      avatar: '🎉',
      title: '終章：英雄慶功宴 & 專屬過關證書',
      desc: '恭喜救出公主米婭莫拉！現在可以自由編排達拉崩吧的勝利舞步，還能自訂勇者與惡龍的超長名字，並領取過關證書喔！',
      conceptTitle: '🎓 恭喜完成 90 分鐘程式冒險！',
      conceptBody: `
        <p>你已經學會了程式設計最重要的四大基礎概念：</p>
        <ul>
          <li><strong>序列（Sequence）</strong>：由上而下依序執行</li>
          <li><strong>迴圈（Loops）</strong>：用重複精簡程式碼</li>
          <li><strong>條件判斷（Conditionals）</strong>：看情況做決定</li>
          <li><strong>函式（Functions）</strong>：把連招打包重複使用</li>
        </ul>
        <p>點擊右側「教師指南」或任務區按鈕，就能製作並下載你的<strong>勇者過關證書</strong>！</p>
      `,
      hint: '這關沒有標準答案！隨意組合積木讓達拉崩吧跳舞慶祝，或點「🏆 製作過關證書」輸入你的名字吧！',
      parBlocks: 99,
      maxBlocks: 99,
      toolbox: ['forward', 'turnLeft', 'turnRight', 'jump', 'attack', 'repeat', 'defineCombo', 'callCombo'],
      start: { x: 2, y: 4, dir: 1 },
      requirePickup: false,
      bossHp: 0,
      isBoss: false,
      isSandbox: true,
      grid: [
        '########',
        '#K....P#',
        '#......#',
        '#......#',
        '#......#',
        '#......#',
        '#......#',
        '########'
      ]
    }
  ];

  global.GAME_LEVELS = LEVELS;
})(window);
