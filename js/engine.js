/**
 * 《達拉崩吧的程式大冒險》遊戲舞台渲染器與程式執行引擎
 */
(function (global) {
  const TILE_SIZE = 60;
  const GRID_COUNT = 8;
  const DIRS = [
    { dx: 0, dy: -1, name: '上' }, // 0: North
    { dx: 1, dy: 0, name: '右' },  // 1: East
    { dx: 0, dy: 1, name: '下' },  // 2: South
    { dx: -1, dy: 0, name: '左' }  // 3: West
  ];

  const STORAGE_KEY = 'dalabengba_code_progress_v1';

  const GameApp = {
    currentLevelIdx: 0,
    unlockedUpTo: 0,
    completedLevels: {},
    teacherUnlockedAll: false,

    // 執行狀態
    grid: [],
    hero: { x: 1, y: 4, dir: 1, hasItem: false, jumping: false, slashing: false },
    bossHp: 0,
    maxBossHp: 0,
    isRunning: false,
    isStepping: false,
    stepResolver: null,
    abortRun: false,
    stepCounter: 0,
    floatingTexts: [],
    particles: [],

    canvas: null,
    ctx: null,

    init() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas.getContext('2d');

      this.loadProgress();
      global.BlockEditor.init();
      this.bindUI();
      this.loadLevel(this.currentLevelIdx, false);
      this.updateCertButtonState();
      this.hasSeenIntroConcept = false;
      this.openModal('modal-story');
      this.startRenderLoop();
    },

    loadProgress() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const data = JSON.parse(raw);
          this.unlockedUpTo = data.unlockedUpTo || 0;
          this.completedLevels = data.completedLevels || {};
          this.currentLevelIdx = Math.min(data.currentLevelIdx || 0, global.GAME_LEVELS.length - 1);
        }
      } catch (e) {
        // 忽略 localStorage 讀取錯誤
      }
    },

    saveProgress() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          unlockedUpTo: this.unlockedUpTo,
          completedLevels: this.completedLevels,
          currentLevelIdx: this.currentLevelIdx
        }));
      } catch (e) {
        // 忽略 localStorage 寫入錯誤
      }
    },

    bindUI() {
      // 首次點擊解鎖音訊
      const unlockAudio = () => {
        if (global.AudioEngine) global.AudioEngine.init();
        document.removeEventListener('pointerdown', unlockAudio);
      };
      document.addEventListener('pointerdown', unlockAudio);

      document.getElementById('btn-run').addEventListener('click', () => {
        if (this.isRunning && this.isStepping) {
          // 若正在單步模式，切換回自動執行
          this.isStepping = false;
          if (this.stepResolver) {
            const res = this.stepResolver;
            this.stepResolver = null;
            res();
          }
          return;
        }
        this.runProgram(false);
      });

      document.getElementById('btn-step').addEventListener('click', () => {
        if (!this.isRunning) {
          this.runProgram(true);
        } else if (this.stepResolver) {
          const res = this.stepResolver;
          this.stepResolver = null;
          res();
        }
      });

      document.getElementById('btn-reset').addEventListener('click', () => {
        if (global.AudioEngine) global.AudioEngine.playClick();
        this.resetStage();
      });

      document.getElementById('btn-clear').addEventListener('click', () => {
        if (this.isRunning) return;
        if (global.AudioEngine) global.AudioEngine.playClick();
        global.BlockEditor.clearWorkspace();
      });

      document.getElementById('btn-bgm').addEventListener('click', e => {
        const enabled = global.AudioEngine.toggleBGM();
        e.currentTarget.textContent = enabled ? '🎵 音樂：開' : '🎵 音樂：關';
        e.currentTarget.classList.toggle('active', enabled);
      });

      document.getElementById('btn-sfx').addEventListener('click', e => {
        const enabled = global.AudioEngine.toggleSFX();
        e.currentTarget.textContent = enabled ? '🔊 音效：開' : '🔊 音效：關';
        e.currentTarget.classList.toggle('active', enabled);
      });

      document.getElementById('btn-story').addEventListener('click', () => {
        global.AudioEngine.playClick();
        this.openModal('modal-story');
      });

      const closeStoryAndProceed = () => {
        if (global.AudioEngine) {
          global.AudioEngine.init();
          global.AudioEngine.playClick();
        }
        this.closeModal('modal-story');
        if (!this.hasSeenIntroConcept) {
          this.hasSeenIntroConcept = true;
          this.showConceptModal();
        }
      };

      document.getElementById('btn-start-adventure').addEventListener('click', closeStoryAndProceed);
      document.getElementById('btn-close-story').addEventListener('click', closeStoryAndProceed);

      document.getElementById('btn-concept').addEventListener('click', () => {
        global.AudioEngine.playClick();
        this.showConceptModal();
      });

      document.getElementById('btn-hint').addEventListener('click', () => {
        global.AudioEngine.playClick();
        const lvl = global.GAME_LEVELS[this.currentLevelIdx];
        document.getElementById('hint-modal-body').innerHTML = `<p>${lvl.hint}</p>`;
        this.openModal('modal-hint');
      });

      document.getElementById('btn-teacher').addEventListener('click', () => {
        global.AudioEngine.playClick();
        document.getElementById('teacher-pass-input').value = '';
        document.getElementById('teacher-pass-msg').classList.add('hidden');
        this.openModal('modal-teacher');
      });

      document.getElementById('btn-qr').addEventListener('click', () => {
        global.AudioEngine.playClick();
        this.openQrModal();
      });

      document.getElementById('btn-gen-qr').addEventListener('click', () => {
        global.AudioEngine.playClick();
        this.renderQrCode();
      });

      document.getElementById('btn-unlock-all').addEventListener('click', () => {
        const passInput = document.getElementById('teacher-pass-input');
        const msgEl = document.getElementById('teacher-pass-msg');
        if (passInput.value.trim() !== '9527') {
          global.AudioEngine.playFail();
          msgEl.textContent = '❌ 密碼錯誤！請輸入正確的教師密碼。';
          msgEl.classList.remove('hidden');
          passInput.focus();
          return;
        }
        msgEl.classList.add('hidden');
        passInput.value = '';
        this.teacherUnlockedAll = true;
        this.unlockedUpTo = global.GAME_LEVELS.length - 1;
        this.renderLevelNav();
        this.closeModal('modal-teacher');
        this.setStatus('已開啟教師示範模式：可自由點擊上方任意關卡！', 'success');
      });

      document.getElementById('btn-reset-progress').addEventListener('click', () => {
        this.unlockedUpTo = 0;
        this.completedLevels = {};
        this.teacherUnlockedAll = false;
        this.saveProgress();
        this.loadLevel(0, false);
        this.updateCertButtonState();
        this.closeModal('modal-teacher');
      });

      document.getElementById('btn-cert-nav').addEventListener('click', () => {
        if (!this.isCertUnlocked()) {
          global.AudioEngine.playFail();
          this.setStatus('🔒 請先打敗惡龍昆圖庫塔，並完成慶功宴「勇者舞蹈」後才會亮燈解鎖過關證書喔！', 'error');
          return;
        }
        global.AudioEngine.playClick();
        this.openCertificateModal();
      });

      document.getElementById('cert-student-name').addEventListener('input', () => {
        this.drawCertificate();
      });

      document.getElementById('btn-download-cert').addEventListener('click', () => {
        const canvas = document.getElementById('cert-canvas');
        const link = document.createElement('a');
        link.download = '達拉崩吧程式冒險_過關證書.png';
        link.href = canvas.toDataURL('image/png');
        link.click();
      });

      document.getElementById('btn-replay-level').addEventListener('click', () => {
        this.closeModal('modal-victory');
        this.resetStage();
      });

      document.getElementById('btn-next-level').addEventListener('click', () => {
        this.closeModal('modal-victory');
        if (this.currentLevelIdx < global.GAME_LEVELS.length - 1) {
          this.loadLevel(this.currentLevelIdx + 1, true);
        } else {
          this.openCertificateModal();
        }
      });

      // 通用彈窗關閉
      document.querySelectorAll('[data-close]').forEach(btn => {
        btn.addEventListener('click', () => {
          this.closeModal(btn.dataset.close);
        });
      });
    },

    openModal(id) {
      document.getElementById(id).classList.remove('hidden');
    },

    closeModal(id) {
      document.getElementById(id).classList.add('hidden');
    },

    showConceptModal() {
      const lvl = global.GAME_LEVELS[this.currentLevelIdx];
      document.getElementById('concept-modal-title').textContent = lvl.conceptTitle;
      document.getElementById('concept-modal-body').innerHTML = lvl.conceptBody;
      this.openModal('modal-concept');
    },

    renderLevelNav() {
      const nav = document.getElementById('level-nav');
      nav.innerHTML = '';
      global.GAME_LEVELS.forEach((lvl, idx) => {
        const btn = document.createElement('button');
        btn.className = 'level-dot';
        btn.textContent = idx === global.GAME_LEVELS.length - 1 ? '🎉' : lvl.id;
        btn.title = lvl.title;

        const isUnlocked = this.teacherUnlockedAll || idx <= this.unlockedUpTo;
        if (idx === this.currentLevelIdx) btn.classList.add('current');
        if (this.completedLevels[lvl.id]) btn.classList.add('completed');
        if (!isUnlocked) btn.classList.add('locked');

        btn.addEventListener('click', () => {
          if (!isUnlocked) {
            this.setStatus('請先完成前面的關卡（或從「教師指南」開啟示範模式跳關）！', 'error');
            return;
          }
          global.AudioEngine.playClick();
          this.loadLevel(idx, false);
        });
        nav.appendChild(btn);
      });
    },

    loadLevel(idx, showConcept = false) {
      this.abortCurrentRun();
      this.currentLevelIdx = idx;
      const lvl = global.GAME_LEVELS[idx];

      document.getElementById('chapter-badge').textContent = lvl.chapter;
      document.getElementById('mission-avatar').textContent = lvl.avatar;
      document.getElementById('mission-title').textContent = lvl.title;
      document.getElementById('mission-desc').textContent = lvl.desc;

      // Boss HUD
      const bossHud = document.getElementById('boss-hud');
      if (lvl.isBoss) {
        bossHud.classList.remove('hidden');
      } else {
        bossHud.classList.add('hidden');
      }

      // 彩蛋名字條
      const nameBar = document.getElementById('sandbox-name-bar');
      if (lvl.isSandbox) {
        nameBar.classList.remove('hidden');
      } else {
        nameBar.classList.add('hidden');
      }

      // 切換 Boss 音樂
      if (global.AudioEngine) {
        global.AudioEngine.setBossMode(Boolean(lvl.isBoss));
      }

      global.BlockEditor.clearWorkspace();
      global.BlockEditor.renderToolbox(lvl.toolbox, lvl.maxBlocks);
      this.resetStage();
      this.renderLevelNav();
      this.saveProgress();

      if (showConcept) {
        this.showConceptModal();
      }
    },

    resetStage() {
      this.abortCurrentRun();
      const lvl = global.GAME_LEVELS[this.currentLevelIdx];
      this.grid = lvl.grid.map(row => row.split(''));
      this.hero = {
        x: lvl.start.x,
        y: lvl.start.y,
        dir: lvl.start.dir,
        hasItem: false,
        jumping: false,
        slashing: false
      };
      this.bossHp = lvl.bossHp || 0;
      this.maxBossHp = lvl.bossHp || 0;
      this.floatingTexts = [];
      this.particles = [];
      this.updateBossHUD();
      global.BlockEditor.highlightBlock(null);
      this.setStatus('準備好了嗎？組合右邊的積木，再按「▶ 執行程式」！');
      this.setButtonsRunning(false);
    },

    abortCurrentRun() {
      this.abortRun = true;
      this.isRunning = false;
      this.isStepping = false;
      if (this.stepResolver) {
        const res = this.stepResolver;
        this.stepResolver = null;
        res();
      }
    },

    setButtonsRunning(running) {
      const btnRun = document.getElementById('btn-run');
      const btnClear = document.getElementById('btn-clear');
      btnRun.textContent = running ? '▶ 繼續執行' : '▶ 執行程式';
      if (!running || !this.isStepping) {
        btnRun.disabled = running;
      } else {
        btnRun.disabled = false;
      }
      btnClear.disabled = running;
    },

    setStatus(msg, type = 'normal') {
      const bar = document.getElementById('status-bar');
      bar.textContent = msg;
      bar.className = 'status-bar';
      if (type === 'error') bar.classList.add('error');
      if (type === 'success') bar.classList.add('success');
    },

    updateBossHUD() {
      if (this.maxBossHp <= 0) return;
      const pct = Math.max(0, (this.bossHp / this.maxBossHp) * 100);
      document.getElementById('boss-hp-fill').style.width = `${pct}%`;
      document.getElementById('boss-hp-text').textContent = `${this.bossHp} / ${this.maxBossHp}`;
    },

    getStepDelay() {
      const speed = parseInt(document.getElementById('speed-slider').value, 10) || 2;
      if (speed === 1) return 650;
      if (speed === 3) return 150;
      return 340;
    },

    async waitStep() {
      if (this.abortRun) throw new Error('ABORTED');
      if (this.isStepping) {
        this.setStatus('⏭ 單步除錯中：再按「單步除錯」執行下一塊積木，或按「繼續執行」。');
        await new Promise(resolve => {
          this.stepResolver = resolve;
        });
      } else {
        await new Promise(resolve => setTimeout(resolve, this.getStepDelay()));
      }
      if (this.abortRun) throw new Error('ABORTED');
    },

    async runProgram(stepMode = false) {
      const program = global.BlockEditor.getProgram();
      if (program.mainNodes.length === 0) {
        this.setStatus('工作區還沒有積木喔！請從中間拖曳或點擊積木加入。', 'error');
        global.AudioEngine.playFail();
        return;
      }

      this.resetStage();
      this.abortRun = false;
      this.isRunning = true;
      this.isStepping = stepMode;
      this.stepCounter = 0;
      this.comboDef = program.comboDef;
      this.setButtonsRunning(true);
      this.setStatus(stepMode ? '單步除錯開始！' : '達拉崩吧出發囉！');

      try {
        await this.execBlockList(program.mainNodes);
        if (!this.abortRun) {
          this.checkEndCondition();
        }
      } catch (err) {
        if (err.message !== 'ABORTED') {
          this.setStatus(err.message, 'error');
          global.AudioEngine.playFail();
        }
      } finally {
        this.isRunning = false;
        this.isStepping = false;
        global.BlockEditor.highlightBlock(null);
        this.setButtonsRunning(false);
      }
    },

    async execBlockList(nodes) {
      for (const node of nodes) {
        if (this.abortRun) throw new Error('ABORTED');
        if (this.isGoalReached()) return;
        await this.execNode(node);
      }
    },

    async execNode(node) {
      this.stepCounter++;
      if (this.stepCounter > 200) {
        throw new Error('程式執行超過 200 步（可能陷入無限迴圈囉！請檢查邏輯）');
      }

      global.BlockEditor.highlightBlock(node.uid);
      await this.waitStep();

      switch (node.type) {
        case 'forward':
          await this.actionForward();
          break;
        case 'turnLeft':
          this.hero.dir = (this.hero.dir + 3) % 4;
          global.AudioEngine.playTurn();
          break;
        case 'turnRight':
          this.hero.dir = (this.hero.dir + 1) % 4;
          global.AudioEngine.playTurn();
          break;
        case 'jump':
          await this.actionJump();
          break;
        case 'attack':
          await this.actionAttack();
          break;
        case 'pickup':
          await this.actionPickup();
          break;
        case 'repeat': {
          const times = node.count || 1;
          for (let i = 0; i < times; i++) {
            if (this.isGoalReached()) break;
            await this.execBlockList(node.children || []);
          }
          break;
        }
        case 'repeatUntilGoal': {
          let guard = 0;
          while (!this.isGoalReached()) {
            guard++;
            if (guard > 60) {
              throw new Error('重複太多次仍未抵達終點，請檢查條件判斷！');
            }
            if ((node.children || []).length === 0) {
              throw new Error('「重複直到抵達終點」裡面是空的喔！');
            }
            await this.execBlockList(node.children);
          }
          break;
        }
        case 'ifAhead':
          if (this.checkConditionAhead(node.condition)) {
            await this.execBlockList(node.children || []);
          }
          break;
        case 'ifElseAhead':
          if (this.checkConditionAhead(node.condition)) {
            await this.execBlockList(node.children || []);
          } else {
            await this.execBlockList(node.elseChildren || []);
          }
          break;
        case 'callCombo':
          if (!this.comboDef || this.comboDef.length === 0) {
            throw new Error('你還沒在工作區放「定義 勇者連擊」或裡面沒有積木喔！');
          }
          await this.execBlockList(this.comboDef);
          break;
      }
    },

    getAheadPos(steps = 1) {
      const d = DIRS[this.hero.dir];
      return {
        x: this.hero.x + d.dx * steps,
        y: this.hero.y + d.dy * steps
      };
    },

    getTile(x, y) {
      if (y < 0 || y >= GRID_COUNT || x < 0 || x >= GRID_COUNT) return '#';
      return this.grid[y][x];
    },

    checkConditionAhead(condType) {
      const pos = this.getAheadPos(1);
      const tile = this.getTile(pos.x, pos.y);
      if (condType === 'trap') return tile === '^';
      if (condType === 'slime') return tile === 'S';
      if (condType === 'thorn') return tile === '*';
      if (condType === 'dragon') return tile === 'D';
      return false;
    },

    async actionForward() {
      const pos = this.getAheadPos(1);
      const tile = this.getTile(pos.x, pos.y);

      if (tile === '#' || tile === '~') {
        global.AudioEngine.playHurt();
        throw new Error('哎呀！達拉崩吧撞到牆壁或掉進水裡了！');
      }
      if (tile === '^') {
        this.hero.x = pos.x;
        this.hero.y = pos.y;
        global.AudioEngine.playHurt();
        throw new Error('好痛！達拉崩吧踩到尖刺陷阱了！試著用「跳躍」跨過去！');
      }
      if (tile === '*' || tile === 'S' || tile === 'D') {
        global.AudioEngine.playHurt();
        throw new Error('前方被障礙物或怪物擋住了！要先用「揮劍攻擊」清除！');
      }

      this.hero.x = pos.x;
      this.hero.y = pos.y;
      global.AudioEngine.playStep();
    },

    async actionJump() {
      const land = this.getAheadPos(2);
      const landTile = this.getTile(land.x, land.y);

      this.hero.jumping = true;
      global.AudioEngine.playJump();

      if (landTile === '#' || landTile === '~' || landTile === '^' || landTile === '*' || landTile === 'S' || landTile === 'D') {
        setTimeout(() => { this.hero.jumping = false; }, 200);
        throw new Error('跳躍落點不能是牆壁、陷阱或怪物喔！');
      }

      this.hero.x = land.x;
      this.hero.y = land.y;
      setTimeout(() => { this.hero.jumping = false; }, 220);
    },

    async actionAttack() {
      this.hero.slashing = true;
      global.AudioEngine.playSlash();
      setTimeout(() => { this.hero.slashing = false; }, 200);

      const pos = this.getAheadPos(1);
      const tile = this.getTile(pos.x, pos.y);

      if (tile === '*' || tile === 'S') {
        this.grid[pos.y][pos.x] = '.';
        this.spawnParticles(pos.x, pos.y, tile === 'S' ? '#4ade80' : '#a3e635');
        this.addFloatingText(pos.x, pos.y, '擊破!', '#fde047');
      } else if (tile === 'D') {
        this.bossHp = Math.max(0, this.bossHp - 25);
        this.updateBossHUD();
        global.AudioEngine.playDragonHit();
        this.spawnParticles(pos.x, pos.y, '#f97316');
        this.addFloatingText(pos.x, pos.y, '-25 HP', '#fca5a5');

        if (this.bossHp <= 0) {
          this.grid[pos.y][pos.x] = '.';
          this.spawnParticles(pos.x, pos.y, '#fbbf24', 24);
          this.addFloatingText(pos.x, pos.y, '昆圖庫塔擊倒!', '#fde047');
        }
      }
    },

    async actionPickup() {
      const tile = this.getTile(this.hero.x, this.hero.y);
      if (tile === 'I') {
        this.grid[this.hero.y][this.hero.x] = '.';
        this.hero.hasItem = true;
        global.AudioEngine.playPickup();
        this.spawnParticles(this.hero.x, this.hero.y, '#38bdf8', 16);
        this.addFloatingText(this.hero.x, this.hero.y, '獲得勇者之劍!', '#7dd3fc');
      } else {
        throw new Error('這裡沒有可以拾取的寶物喔！請走到寶物格子上再拾取。');
      }
    },

    isGoalReached() {
      const lvl = global.GAME_LEVELS[this.currentLevelIdx];
      if (lvl.isSandbox) return false;
      const tile = this.getTile(this.hero.x, this.hero.y);
      if (lvl.requirePickup) {
        return this.hero.hasItem;
      }
      if (lvl.isBoss) {
        return tile === 'P' && this.bossHp <= 0;
      }
      return tile === 'G';
    },

    checkEndCondition() {
      const lvl = global.GAME_LEVELS[this.currentLevelIdx];
      if (lvl.isSandbox) {
        global.AudioEngine.playWin();
        this.completedLevels[lvl.id] = 3;
        this.saveProgress();
        this.renderLevelNav();
        this.updateCertButtonState();
        this.setStatus('🎉 勇者舞蹈表演完成！右上角「🏆 過關證書」已亮燈解鎖，快去領取吧！', 'success');
        return;
      }

      if (this.isGoalReached()) {
        this.handleVictory();
      } else {
        global.AudioEngine.playFail();
        if (lvl.requirePickup && !this.hero.hasItem) {
          this.setStatus('還沒拿到勇者之劍喔！記得加上「拾取寶物」積木。', 'error');
        } else if (lvl.isBoss && this.bossHp > 0) {
          this.setStatus(`昆圖庫塔還剩 ${this.bossHp} HP，再多攻擊幾次吧！`, 'error');
        } else {
          this.setStatus('程式跑完了，但還沒抵達終點喔！再檢查一下步數或方向。', 'error');
        }
      }
    },

    handleVictory() {
      global.AudioEngine.playWin();
      const lvl = global.GAME_LEVELS[this.currentLevelIdx];
      const used = global.BlockEditor.countBlocks();
      const stars = used <= lvl.parBlocks ? 3 : used <= lvl.maxBlocks ? 2 : 1;

      this.completedLevels[lvl.id] = Math.max(this.completedLevels[lvl.id] || 0, stars);
      if (this.currentLevelIdx + 1 > this.unlockedUpTo && this.currentLevelIdx + 1 < global.GAME_LEVELS.length) {
        this.unlockedUpTo = this.currentLevelIdx + 1;
      }
      this.saveProgress();
      this.renderLevelNav();

      document.getElementById('victory-stars').textContent = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
      document.getElementById('victory-title').textContent =
        lvl.id === 10 ? '恭喜打敗昆圖庫塔，成功救出公主米婭莫拉！' : '太棒了！過關成功！';
      document.getElementById('victory-message').textContent =
        stars === 3
          ? '你的程式超級精簡漂亮，達到了最完美的解法！'
          : `你成功過關了！試著只用 ${lvl.parBlocks} 塊積木挑戰三星完美評價吧！`;
      document.getElementById('victory-stats').textContent =
        `使用積木數：${used} 塊（完美目標：${lvl.parBlocks} 塊）`;

      const nextBtn = document.getElementById('btn-next-level');
      nextBtn.textContent = this.currentLevelIdx === 9 ? '前往慶功宴 & 領取證書 🎉' : '前往下一關 ➔';

      this.setStatus('🎉 過關成功！', 'success');
      this.openModal('modal-victory');
    },

    // --- Canvas 繪圖與特效 ---
    spawnParticles(gx, gy, color, count = 12) {
      const cx = gx * TILE_SIZE + TILE_SIZE / 2;
      const cy = gy * TILE_SIZE + TILE_SIZE / 2;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1 + Math.random() * 3;
        this.particles.push({
          x: cx, y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 28,
          color
        });
      }
    },

    addFloatingText(gx, gy, text, color) {
      this.floatingTexts.push({
        x: gx * TILE_SIZE + TILE_SIZE / 2,
        y: gy * TILE_SIZE + 18,
        text,
        color,
        life: 40
      });
    },

    startRenderLoop() {
      const render = () => {
        this.drawStage();
        requestAnimationFrame(render);
      };
      requestAnimationFrame(render);
    },

    drawStage() {
      const ctx = this.ctx;
      const lvl = global.GAME_LEVELS[this.currentLevelIdx];
      const now = Date.now() / 300;

      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

      // 1. 畫地板與物件
      for (let y = 0; y < GRID_COUNT; y++) {
        for (let x = 0; x < GRID_COUNT; x++) {
          const tile = (this.grid[y] && this.grid[y][x]) || '.';
          const px = x * TILE_SIZE;
          const py = y * TILE_SIZE;

          // 棋盤格草地/城堡地板
          const isCastle = lvl.id >= 6 && lvl.id <= 10;
          if (isCastle) {
            ctx.fillStyle = (x + y) % 2 === 0 ? '#334155' : '#293548';
          } else {
            ctx.fillStyle = (x + y) % 2 === 0 ? '#3f6212' : '#4d7c0f';
          }
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);

          if (tile === '#') {
            ctx.fillStyle = isCastle ? '#1e293b' : '#14532d';
            ctx.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
            ctx.font = '32px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(isCastle ? '🧱' : '🌲', px + TILE_SIZE / 2, py + TILE_SIZE / 2 + 2);
          } else if (tile === '~') {
            ctx.fillStyle = '#0284c7';
            ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
            ctx.fillStyle = 'rgba(255,255,255,0.28)';
            ctx.fillRect(px + 8 + Math.sin(now + x) * 4, py + 20, 20, 4);
            ctx.fillRect(px + 24 - Math.sin(now + y) * 4, py + 40, 22, 4);
          } else if (tile === '^') {
            ctx.font = '30px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('⚠️', px + TILE_SIZE / 2, py + TILE_SIZE / 2);
          } else if (tile === '*') {
            ctx.font = '30px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('🌿', px + TILE_SIZE / 2, py + TILE_SIZE / 2);
          } else if (tile === 'S') {
            const bounce = Math.abs(Math.sin(now * 1.4 + x)) * 5;
            ctx.font = '32px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('🟢', px + TILE_SIZE / 2, py + TILE_SIZE / 2 - bounce);
          } else if (tile === 'I') {
            const floatY = Math.sin(now * 1.5) * 4;
            ctx.font = '32px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('⚔️', px + TILE_SIZE / 2, py + TILE_SIZE / 2 + floatY);
          } else if (tile === 'G') {
            ctx.font = '32px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(lvl.id === 1 ? '📜' : '🚩', px + TILE_SIZE / 2, py + TILE_SIZE / 2);
          } else if (tile === 'K') {
            ctx.font = '34px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('👑', px + TILE_SIZE / 2, py + TILE_SIZE / 2);
          } else if (tile === 'D') {
            const dragonBob = Math.sin(now * 1.6) * 4;
            ctx.font = '40px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('🐉', px + TILE_SIZE / 2, py + TILE_SIZE / 2 + dragonBob);
          } else if (tile === 'P') {
            ctx.font = '34px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('👸', px + TILE_SIZE / 2, py + TILE_SIZE / 2);
          }

          // 格線
          ctx.strokeStyle = 'rgba(255,255,255,0.08)';
          ctx.strokeRect(px, py, TILE_SIZE, TILE_SIZE);
        }
      }

      // 2. 畫勇者達拉崩吧 + 方向箭頭
      const hx = this.hero.x * TILE_SIZE + TILE_SIZE / 2;
      const hy = this.hero.y * TILE_SIZE + TILE_SIZE / 2 - (this.hero.jumping ? 14 : 0);

      // 腳下發光圈
      ctx.beginPath();
      ctx.arc(hx, this.hero.y * TILE_SIZE + TILE_SIZE / 2 + 12, 18, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(251, 191, 36, 0.32)';
      ctx.fill();

      // 勇者角色
      ctx.font = '34px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🛡️', hx, hy);

      // 方向指示小箭頭
      const dirVec = DIRS[this.hero.dir];
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(hx + dirVec.dx * 22, hy + dirVec.dy * 22, 5, 0, Math.PI * 2);
      ctx.fill();

      // 揮劍特效
      if (this.hero.slashing) {
        ctx.font = '28px sans-serif';
        ctx.fillText('💥', hx + dirVec.dx * 34, hy + dirVec.dy * 34);
      }

      // 彩蛋關卡顯示自訂名字標籤
      if (lvl.isSandbox) {
        const heroName = document.getElementById('custom-hero-name').value || '達拉崩吧';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillStyle = '#fef08a';
        ctx.fillText(heroName, hx, hy - 26);
      }

      // 3. 粒子與浮動文字
      this.particles = this.particles.filter(p => p.life > 0);
      this.particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.life--;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
      });

      this.floatingTexts = this.floatingTexts.filter(ft => ft.life > 0);
      this.floatingTexts.forEach(ft => {
        ft.y -= 0.7;
        ft.life--;
        ctx.font = 'bold 15px sans-serif';
        ctx.fillStyle = ft.color;
        ctx.textAlign = 'center';
        ctx.fillText(ft.text, ft.x, ft.y);
      });
    },

    // --- 課堂分享 QR Code ---
    openQrModal() {
      const isLocalFile = window.location.protocol === 'file:';
      const warningEl = document.getElementById('qr-file-warning');
      const inputEl = document.getElementById('qr-url-input');

      if (isLocalFile) {
        warningEl.classList.remove('hidden');
        if (!inputEl.value) {
          inputEl.value = '';
        }
      } else {
        warningEl.classList.add('hidden');
        inputEl.value = window.location.href;
      }

      this.renderQrCode();
      this.openModal('modal-qr');
    },

    renderQrCode() {
      const url = document.getElementById('qr-url-input').value.trim();
      const img = document.getElementById('qr-img');
      const placeholder = document.getElementById('qr-placeholder');
      const caption = document.getElementById('qr-url-caption');

      if (!url || url.startsWith('file:')) {
        img.classList.add('hidden');
        placeholder.classList.remove('hidden');
        caption.textContent = url.startsWith('file:')
          ? '本機 file:// 路徑無法供學生掃描，請貼上 https:// 或區網網址'
          : '';
        return;
      }

      placeholder.classList.add('hidden');
      img.classList.remove('hidden');
      img.src = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(url)}`;
      caption.textContent = url;
    },

    // --- 過關證書 ---
    isCertUnlocked() {
      return Boolean(this.completedLevels[11]);
    },

    updateCertButtonState() {
      const btn = document.getElementById('btn-cert-nav');
      if (!btn) return;
      if (this.isCertUnlocked()) {
        btn.classList.remove('cert-locked');
        btn.classList.add('cert-unlocked');
        btn.title = '過關證書已解鎖！點擊製作與下載';
      } else {
        btn.classList.add('cert-locked');
        btn.classList.remove('cert-unlocked');
        btn.title = '完成慶功宴勇者舞蹈後解鎖';
      }
    },

    openCertificateModal() {
      this.openModal('modal-certificate');
      this.drawCertificate();
    },

    drawCertificate() {
      const canvas = document.getElementById('cert-canvas');
      const ctx = canvas.getContext('2d');
      const studentName = document.getElementById('cert-student-name').value.trim() || '勇敢的程式冒險者';
      const heroName = document.getElementById('custom-hero-name').value.trim() || '達拉崩吧';
      const dragonName = document.getElementById('custom-dragon-name').value.trim() || '昆圖庫塔卡提考特蘇瓦西拉松';

      // 背景
      const grad = ctx.createLinearGradient(0, 0, 800, 520);
      grad.addColorStop(0, '#0f172a');
      grad.addColorStop(1, '#1e1b4b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 800, 520);

      // 金色邊框
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 8;
      ctx.strokeRect(20, 20, 760, 480);
      ctx.lineWidth = 2;
      ctx.strokeRect(32, 32, 736, 456);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 34px "Noto Sans TC", sans-serif';
      ctx.fillText('🏆 達拉崩吧程式大冒險 結業證書 🏆', 400, 95);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '20px "Noto Sans TC", sans-serif';
      ctx.fillText('茲證明國中程式冒險勇者', 400, 155);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 42px "Noto Sans TC", sans-serif';
      ctx.fillText(studentName, 400, 215);

      ctx.fillStyle = '#93c5fd';
      ctx.font = '19px "Noto Sans TC", sans-serif';
      ctx.fillText(`成功協助勇者「${heroName}」`, 400, 270);
      ctx.fillText(`運用【序列、迴圈、條件判斷、函式】四大程式魔法`, 400, 305);
      ctx.fillText(`擊敗惡龍「${dragonName}」，救出公主米婭莫拉！`, 400, 340);

      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 18px "Noto Sans TC", sans-serif';
      const today = new Date().toLocaleDateString('zh-TW');
      ctx.fillText(`頒發日期：${today}`, 220, 435);
      ctx.fillText('🎖️ 蒙達魯克硫斯伯爵 認證', 560, 435);
    }
  };

  window.addEventListener('DOMContentLoaded', () => {
    GameApp.init();
  });

  global.GameApp = GameApp;
})(window);
