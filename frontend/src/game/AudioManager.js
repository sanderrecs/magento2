class AudioManager {
  constructor() {
    this.audioContext = null;
    this.sounds = new Map();
    this.musicVolume = 0.5;
    this.sfxVolume = 0.7;
    this.initialized = false;
    this.userInteracted = false;
  }

  async initialize() {
    // Always return true so game can continue
    this.initialized = true;
    console.log('Audio manager initialized (will enable on first user interaction)');
    return true;
  }

  enableAudioOnInteraction() {
    if (!this.userInteracted) {
      try {
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        this.userInteracted = true;
        console.log('Audio context enabled after user interaction');
      } catch (error) {
        console.warn('Could not enable audio:', error);
      }
    }
  }

  playSound(soundName) {
    // Enable audio on first interaction
    this.enableAudioOnInteraction();
    
    if (!this.audioContext || this.audioContext.state !== 'running') {
      // Audio not available, just log
      console.log(`Would play sound: ${soundName}`);
      return;
    }

    // Play actual sound if available
    try {
      this.createAndPlaySound(this.getSoundDefinition(soundName));
    } catch (error) {
      console.warn(`Failed to play sound '${soundName}':`, error);
    }
  }

  getSoundDefinition(soundName) {
    const soundDefinitions = {
      step: { frequency: 200, duration: 0.1, type: 'noise' },
      bump: { frequency: 100, duration: 0.2, type: 'square' },
      unlock: { frequency: 800, duration: 0.3, type: 'sine' },
      item: { frequency: 600, duration: 0.4, type: 'triangle' },
      combat: { frequency: 150, duration: 0.5, type: 'sawtooth' },
      damage: { frequency: 80, duration: 0.3, type: 'square' },
      victory: { frequency: 400, duration: 0.8, type: 'sine' },
      spell: { frequency: 1000, duration: 0.5, type: 'triangle' },
      levelup: { frequency: 523, duration: 1.0, type: 'sine' }
    };
    return soundDefinitions[soundName] || { frequency: 440, duration: 0.2, type: 'sine' };
  }

  createAndPlaySound(soundDef) {
    if (!this.audioContext) return;
    
    const now = this.audioContext.currentTime;
    const { frequency, duration, type } = soundDef;
    
    // Create oscillator
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();
    
    // Configure oscillator
    oscillator.type = type === 'noise' ? 'white' : type;
    oscillator.frequency.setValueAtTime(frequency, now);
    
    // Create envelope
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(this.sfxVolume * 0.3, now + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + duration);
    
    // Connect nodes
    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    // Play sound
    oscillator.start(now);
    oscillator.stop(now + duration);
  }

  playMusic(musicName) {
    console.log(`Would play music: ${musicName}`);
  }

  stopMusic() {
    console.log('Would stop music');
  }

  setMusicVolume(volume) {
    this.musicVolume = Math.max(0, Math.min(1, volume));
  }

  setSfxVolume(volume) {
    this.sfxVolume = Math.max(0, Math.min(1, volume));
  }

  update(deltaTime) {
    // Nothing to update
  }

  // Convenience methods
  playFootstep() { this.playSound('step'); }
  playDoorOpen() { this.playSound('unlock'); }
  playItemPickup() { this.playSound('item'); }
  playCombatStart() { this.playSound('combat'); }
  playDamage() { this.playSound('damage'); }
  playVictory() { this.playSound('victory'); }
  playSpellCast() { this.playSound('spell'); }
  playLevelUp() { this.playSound('levelup'); }

  destroy() {
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
    this.sounds.clear();
    this.initialized = false;
  }
}

export default AudioManager;