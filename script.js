import { CameraManager } from './js/camera.js';
import { HandTracker, GESTURES } from './js/handTracking.js';
import { PoseTracker } from './js/poseTracking.js';
import { FaceTracker } from './js/faceTracking.js';
import { EffectsManager } from './js/effects.js';
import { AudioManager } from './js/audio.js';
import { UIManager } from './js/ui.js';
import { resizeCanvas, FrameTimer, clamp } from './js/utils.js';

class ThorThunderApp {
  constructor() {
    this.video = document.getElementById('webcam');
    this.effectsCanvas = document.getElementById('effects-canvas');
    this.particleCanvas = document.getElementById('particle-canvas');
    this.mainCanvas = this.effectsCanvas;

    this.camera = new CameraManager(this.video);
    this.handTracker = new HandTracker();
    this.poseTracker = new PoseTracker();
    this.faceTracker = new FaceTracker();
    this.effects = new EffectsManager(this.mainCanvas);
    this.audio = new AudioManager();
    this.ui = new UIManager();
    this.timer = new FrameTimer();

    this._running = false;
    this._loaded = false;
    this._animationId = null;
    this._loadingProgress = 0;
    this._lastTimestamp = 0;
    this._screenShakeOffset = { x: 0, y: 0 };
    this._quality = 'medium';

    this._init();
  }

  async _init() {
    this.ui.init();
    this._setupCallbacks();
    this.effects.setFlashElement(this.ui.flashOverlay);

    try {
      await this._loadSequence();
    } catch (err) {
      console.error('Initialization failed:', err);
      this.ui.updateLoader(100, 'Failed to initialize. Please refresh.');
    }
  }

  async _loadSequence() {
    const steps = [
      { name: 'Initializing camera...', weight: 10, action: () => this._initCamera() },
      { name: 'Loading audio engine...', weight: 5, action: () => this.audio.init() },
      { name: 'Loading hand tracking model...', weight: 30, action: () => this.handTracker.initialize() },
      { name: 'Loading pose tracking model...', weight: 25, action: () => this.poseTracker.initialize() },
      { name: 'Loading face tracking model...', weight: 15, action: () => this.faceTracker.initialize() },
      { name: 'Starting effects engine...', weight: 10, action: () => this._initEffects() },
      { name: 'Ready!', weight: 5, action: () => {} }
    ];

    let totalProgress = 0;
    const totalWeight = steps.reduce((s, step) => s + step.weight, 0);

    for (const step of steps) {
      this.ui.updateLoader(
        Math.round((totalProgress / totalWeight) * 100),
        step.name
      );
      try {
        await step.action();
      } catch (err) {
        console.warn(`Step "${step.name}" failed:`, err);
      }
      totalProgress += step.weight;
    }

    this.ui.updateLoader(100, 'Ready!');
    this._loaded = true;

    setTimeout(() => {
      this.ui.hideLoader();
      this.ui.showNotification('⚡ Powers awakened! Try gestures (or O/X/I/B/H/J keys)');
      this.ui.showTutorial();
      setTimeout(() => {
        if (!this.handTracker.isLoaded) {
          this.ui.showNotification('⌨️ Hands not detected - use O=Open, X=Fist, I=Point, B=Both, H=Swipe, J=Jump', 4000);
        }
      }, 3000);
      this._start();
    }, 500);
  }

  async _initCamera() {
    try {
      await this.camera.start({ video: { width: { ideal: 640 }, height: { ideal: 480 } } });
      this.camera.mirror = true;
    } catch (err) {
      console.warn('Camera unavailable - running in demo mode');
      this.ui.showNotification('Camera unavailable - running in demo mode');
    }
  }

  _initEffects() {
    this.effects.audio = this.audio;
    this.effects.handTracker = this.handTracker;
    this.effects.poseTracker = this.poseTracker;
    this.effects.faceTracker = this.faceTracker;
    this._resizeCanvases();
  }

  _setupCallbacks() {
    this.ui.on('mute', () => {
      const muted = this.audio.toggleMute();
      this.ui.setMuteButton(muted);
    });

    this.ui.on('fullscreen', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else {
        document.exitFullscreen().catch(() => {});
      }
    });

    this.ui.on('storm', () => {
      const active = this.effects.toggleStorm();
      this.ui.updateStorm(active);
      this.ui.showNotification(active ? '🌩️ Storm Mode Activated!' : '☀️ Storm Mode Deactivated');
    });

    this.ui.on('capture', () => {
      const dataUrl = this.camera.takeScreenshot();
      if (dataUrl) {
        const link = document.createElement('a');
        link.download = 'thor-thunder-' + Date.now() + '.png';
        link.href = dataUrl;
        link.click();
        this.ui.showNotification('📸 Screenshot saved!');
      }
    });

    this.ui.on('keyboard', (key, event) => {
      const simPos = [{ x: 0.5, y: 0.4 }];
      switch (key.toLowerCase()) {
        case 's':
          this.ui._callbacks.storm();
          break;
        case 'm':
          this.ui._callbacks.mute();
          break;
        case 'f':
          this.ui._callbacks.fullscreen();
          break;
        case 'r':
          this.effects.storm.toggleRain(!this.ui.settings.rain);
          this.ui.updateSettings('rain', !this.ui.settings.rain);
          break;
        case 'p':
          this.effects.toggleParticles(!this.ui.settings.particles);
          this.ui.updateSettings('particles', !this.ui.settings.particles);
          break;
        case 'c':
          this.effects.storm.toggleClouds(!this.ui.settings.clouds);
          this.ui.updateSettings('clouds', !this.ui.settings.clouds);
          break;
        case ' ':
          event.preventDefault();
          this._triggerManualStrike();
          break;
        case '1':
          this._setQuality('low');
          break;
        case '2':
          this._setQuality('medium');
          break;
        case '3':
          this._setQuality('high');
          break;
        case 'o':
          this.handTracker.simulateGesture(GESTURES.OPEN_PALM);
          this.effects.processGesture(GESTURES.OPEN_PALM, simPos);
          this.ui.showNotification('🖐️ Simulated: Open Palm');
          break;
        case 'x':
          this.handTracker.simulateGesture(GESTURES.CLOSED_FIST);
          this.effects.processGesture(GESTURES.CLOSED_FIST, simPos);
          this.ui.showNotification('✊ Simulated: Closed Fist');
          break;
        case 'i':
          this.handTracker.simulateGesture(GESTURES.POINTING);
          this.effects.processGesture(GESTURES.POINTING, simPos);
          this.ui.showNotification('☝️ Simulated: Pointing');
          break;
        case 'b':
          this.handTracker.simulateGesture(GESTURES.BOTH_HANDS);
          this.effects.processGesture(GESTURES.BOTH_HANDS, [{ x: 0.3, y: 0.3 }, { x: 0.7, y: 0.3 }]);
          this.ui.showNotification('🙌 Simulated: Both Hands');
          break;
        case 'h':
          this.handTracker.simulateGesture(GESTURES.SWIPE);
          this.effects.processGesture(GESTURES.SWIPE, simPos);
          this.ui.showNotification('👋 Simulated: Swipe (Hammer)');
          break;
        case 'j':
          this.handTracker.simulateGesture(GESTURES.NONE);
          this.effects.processPoseData({ jumping: true, handsAboveHead: false, armsStretched: false, powerStance: false, movementSpeed: 0.1, confidence: 0.9 });
          this.ui.showNotification('🦘 Simulated: Jump');
          break;
      }
    });

    this.ui.onSettingsChange((key, value) => {
      switch (key) {
        case 'rain':
          this.effects.storm.toggleRain(value);
          if (value) this.audio.startRain();
          else this.audio.stopRain();
          break;
        case 'clouds':
          this.effects.storm.toggleClouds(value);
          break;
        case 'particles':
          this.effects.toggleParticles(value);
          break;
        case 'sounds':
          if (value) {
            this.audio.setVolume(this.audio.volume || 0.5);
          } else {
            this.audio.setVolume(0);
          }
          break;
        case 'intensity':
          this.effects.lightning.intensity = value;
          break;
        case 'particleCount':
          this.effects.particles.setMaxParticles(value);
          break;
        case 'mirror':
          this.camera.mirror = value;
          break;
        case 'landmarks':
          this.handTracker.showLandmarks = value;
          break;
        case 'targeting':
          this.ui.toggleTargeting(value);
          break;
        case 'quality':
          this._setQuality(value);
          break;
      }
    });

    this.handTracker.onResults = (results, gesture) => {
      const handPositions = [];
      if (results.landmarks) {
        for (const hand of results.landmarks) {
          if (hand && hand.length > 0) {
            handPositions.push({ x: hand[0].x, y: hand[0].y });
          }
        }
      }
      this.effects.processGesture(gesture, handPositions);
    };

    this.poseTracker.onResults = (poseData) => {
      this.effects.processPoseData(poseData);
    };

    this.faceTracker.onResults = (faceData) => {
      if (faceData.isDetected && this.effects.storm.active) {
        if (this.effects._power > 50) {
          this.effects.triggerFlash(0.3);
        }
      }
    };

    window.addEventListener('resize', () => this._resizeCanvases());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this._running = false;
      } else {
        this._running = true;
      }
    });
  }

  async _setQuality(level) {
    this._quality = level;
    this.ui.updateSettings('quality', level);
    await this.camera.setQuality(level);
    if (level === 'low') {
      this.effects.particles.setMaxParticles(500);
    } else if (level === 'medium') {
      this.effects.particles.setMaxParticles(1500);
    } else {
      this.effects.particles.setMaxParticles(3000);
    }
  }

  _triggerManualStrike() {
    const x = this.mainCanvas.width / 2 + (Math.random() - 0.5) * 200;
    const y = 50;
    this.effects.triggerLightningStrike(x, y, 1);
    this.ui.showNotification('⚡ Lightning Strike!');
  }

  _resizeCanvases() {
    const { width, height } = resizeCanvas(this.effectsCanvas);
    resizeCanvas(this.particleCanvas);
    this.effects.resize();
    this.mainCanvas = this.effectsCanvas;
  }

  _start() {
    this._running = true;
    this._lastTimestamp = performance.now();
    this._loop();
  }

  _loop() {
    if (!this._running && !document.hidden) {
      this._running = true;
    }
    if (!this._running) {
      this._animationId = requestAnimationFrame(() => this._loop());
      return;
    }

    const dt = this.timer.update();
    const timestamp = performance.now();

    if (this.camera.isActive && this.video.readyState >= 2) {
      this.handTracker.detect(this.video, timestamp);
      this.poseTracker.detect(this.video, timestamp);
      this.faceTracker.detect(this.video, timestamp);
    }

    this.effects.update(dt, this.handTracker.landmarks, this.poseTracker.poseData);

    const ctx = this.effectsCanvas.getContext('2d');
    ctx.save();

    const shake = this.effects.handleScreenShake();
    if (shake > 0.01) {
      const sx = (Math.random() - 0.5) * shake * 30;
      const sy = (Math.random() - 0.5) * shake * 30;
      ctx.translate(sx, sy);
    }

    this.effects.draw(dt);

    if (this.handTracker.showLandmarks) {
      this.handTracker.draw(ctx, this.effectsCanvas.width, this.effectsCanvas.height);
      this.poseTracker.draw(ctx, this.effectsCanvas.width, this.effectsCanvas.height);
      this.faceTracker.draw(ctx, this.effectsCanvas.width, this.effectsCanvas.height);
    }

    ctx.restore();

    const pCtx = this.particleCanvas.getContext('2d');
    pCtx.clearRect(0, 0, this.particleCanvas.width, this.particleCanvas.height);
    this.effects.particles.draw(pCtx);

    this.ui.updateStats(this.effects.stats);
    this.ui.updateGesture(this.handTracker.gestureName);
    this.ui.updateConfidence(this.handTracker.confidence);

    const modeMap = {
      [GESTURES.NONE]: 'STANDBY',
      [GESTURES.OPEN_PALM]: 'SUMMON ⚡',
      [GESTURES.CLOSED_FIST]: 'CHARGING',
      [GESTURES.POINTING]: 'LIGHTNING ⚡',
      [GESTURES.BOTH_HANDS]: 'STORM 🌩',
      [GESTURES.SWIPE]: 'MJOLNIR 🔨'
    };
    this.ui.updateMode(modeMap[this.handTracker.gesture] || 'STANDBY');

    if (this.effects.storm.active) {
      this.ui.updateStorm(true);
    }

    this._animationId = requestAnimationFrame(() => this._loop());
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.app = new ThorThunderApp();
});
