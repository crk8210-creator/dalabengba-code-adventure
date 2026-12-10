/**
 * 8-bit 冒險音效與原創背景音樂合成器（純 Web Audio API，免外部音檔、零版權風險）
 */
(function (global) {
  const AudioEngine = {
    ctx: null,
    bgmEnabled: true,
    sfxEnabled: true,
    bgmTimer: null,
    stepIndex: 0,
    isBossMode: false,

    // 音符頻率對照表 (Hz)
    NOTES: {
      C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94,
      C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
      C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00,
      Eb4: 311.13, Bb4: 466.16, Ab3: 207.65, Bb3: 233.08, Eb5: 622.25
    },

    // 原創冒險主題曲（主旋律 + 低音）
    ADVENTURE_LEAD: [
      'E4', 'G4', 'A4', 'C5', 'B4', 'A4', 'G4', 'E4',
      'F4', 'A4', 'G4', 'E4', 'D4', null, 'E4', 'G4',
      'C5', 'C5', 'D5', 'E5', 'D5', 'C5', 'A4', 'G4',
      'A4', 'G4', 'E4', 'D4', 'C4', null, 'G4', null
    ],
    ADVENTURE_BASS: [
      'C3', null, 'G3', null, 'A3', null, 'E3', null,
      'F3', null, 'C3', null, 'G3', null, 'G3', null,
      'C3', null, 'G3', null, 'F3', null, 'C3', null,
      'F3', null, 'G3', null, 'C3', null, 'G3', null
    ],

    // 原創 Boss 決戰曲（昆圖庫塔戰）
    BOSS_LEAD: [
      'C4', 'Eb4', 'G4', 'C5', 'Bb4', 'G4', 'Eb4', 'G4',
      'Ab3', 'C4', 'Eb4', 'Ab3', 'G3', 'B3', 'D4', 'G4',
      'C5', 'Eb5', 'D5', 'C5', 'Bb4', 'Ab3', 'G4', 'Eb4',
      'D4', 'F4', 'G4', 'B4', 'C5', null, 'G4', null
    ],
    BOSS_BASS: [
      'C3', 'C3', 'G3', 'C3', 'Eb4', 'C3', 'G3', 'C3',
      'Ab3', 'Ab3', 'Eb4', 'Ab3', 'G3', 'G3', 'D4', 'G3',
      'C3', 'C3', 'G3', 'C3', 'Bb3', 'Bb3', 'Eb4', 'Bb3',
      'G3', 'G3', 'D4', 'G3', 'C3', null, 'G3', null
    ],

    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      if (this.bgmEnabled && !this.bgmTimer) {
        this.startBGM();
      }
    },

    playTone(freq, duration, type = 'square', volume = 0.08, slideTo = null) {
      if (!this.ctx || !freq) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      }

      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.01);
    },

    startBGM() {
      if (this.bgmTimer || !this.bgmEnabled) return;
      const tempoMs = this.isBossMode ? 175 : 220;
      this.bgmTimer = setInterval(() => {
        if (!this.bgmEnabled || !this.ctx || this.ctx.state !== 'running') return;
        const leadArr = this.isBossMode ? this.BOSS_LEAD : this.ADVENTURE_LEAD;
        const bassArr = this.isBossMode ? this.BOSS_BASS : this.ADVENTURE_BASS;
        const idx = this.stepIndex % leadArr.length;

        const leadNote = leadArr[idx];
        const bassNote = bassArr[idx];

        if (leadNote && this.NOTES[leadNote]) {
          this.playTone(this.NOTES[leadNote], 0.16, 'square', 0.028);
        }
        if (bassNote && this.NOTES[bassNote]) {
          this.playTone(this.NOTES[bassNote], 0.18, 'triangle', 0.045);
        }
        this.stepIndex++;
      }, tempoMs);
    },

    stopBGM() {
      if (this.bgmTimer) {
        clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
    },

    setBossMode(isBoss) {
      if (this.isBossMode === isBoss) return;
      this.isBossMode = isBoss;
      this.stepIndex = 0;
      if (this.bgmEnabled) {
        this.stopBGM();
        this.startBGM();
      }
    },

    toggleBGM() {
      this.bgmEnabled = !this.bgmEnabled;
      if (this.bgmEnabled) {
        this.init();
        this.startBGM();
      } else {
        this.stopBGM();
      }
      return this.bgmEnabled;
    },

    toggleSFX() {
      this.sfxEnabled = !this.sfxEnabled;
      return this.sfxEnabled;
    },

    // --- 8-bit 遊戲音效 ---
    playClick() {
      if (!this.sfxEnabled) return;
      this.init();
      this.playTone(620, 0.05, 'square', 0.05);
    },

    playSnap() {
      if (!this.sfxEnabled) return;
      this.init();
      this.playTone(440, 0.06, 'triangle', 0.08, 660);
    },

    playStep() {
      if (!this.sfxEnabled) return;
      this.init();
      this.playTone(220, 0.07, 'triangle', 0.07, 280);
    },

    playTurn() {
      if (!this.sfxEnabled) return;
      this.init();
      this.playTone(330, 0.06, 'sine', 0.06, 390);
    },

    playJump() {
      if (!this.sfxEnabled) return;
      this.init();
      this.playTone(260, 0.18, 'square', 0.07, 680);
    },

    playSlash() {
      if (!this.sfxEnabled) return;
      this.init();
      this.playTone(760, 0.12, 'sawtooth', 0.08, 180);
    },

    playPickup() {
      if (!this.sfxEnabled) return;
      this.init();
      this.playTone(523.25, 0.08, 'square', 0.07);
      setTimeout(() => this.playTone(659.25, 0.08, 'square', 0.07), 75);
      setTimeout(() => this.playTone(783.99, 0.14, 'square', 0.08), 150);
    },

    playDragonHit() {
      if (!this.sfxEnabled) return;
      this.init();
      this.playTone(190, 0.18, 'sawtooth', 0.1, 85);
    },

    playHurt() {
      if (!this.sfxEnabled) return;
      this.init();
      this.playTone(240, 0.14, 'sawtooth', 0.09, 90);
      setTimeout(() => this.playTone(150, 0.2, 'square', 0.09, 70), 110);
    },

    playWin() {
      if (!this.sfxEnabled) return;
      this.init();
      const fanfare = [
        [523.25, 0.1, 0],
        [659.25, 0.1, 100],
        [783.99, 0.1, 200],
        [1046.5, 0.35, 310]
      ];
      fanfare.forEach(([freq, dur, delay]) => {
        setTimeout(() => this.playTone(freq, dur, 'square', 0.09), delay);
      });
    },

    playFail() {
      if (!this.sfxEnabled) return;
      this.init();
      this.playTone(300, 0.15, 'square', 0.07, 250);
      setTimeout(() => this.playTone(220, 0.25, 'square', 0.07, 140), 160);
    }
  };

  global.AudioEngine = AudioEngine;
})(window);
