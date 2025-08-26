class AudioManager {
  constructor() {
    this.audioContext = null;
    this.sounds = new Map();
    this.musicVolume = 0.5;
    this.sfxVolume = 0.7;
    this.initialized = false;
    
    // Sound definitions - using Web Audio API for retro sounds
    this.soundDefinitions = {
      step: { frequency: 200, duration: 0.1, type: 'noise' },
      bump: { frequency: 100, duration: 0.2, type: 'square' },
      unlock: { frequency: 800, duration: 0.3, type: 'sine' },
      item: { frequency: 600, duration: 0.4, type: 'triangle' },
      combat: { frequency: 150, duration: 0.5, type: 'sawtooth' },
      damage: { frequency: 80, duration: 0.3, type: 'square' },
      victory: { frequency: 400, duration: 0.8, type: 'sine' },
      spell: { frequency: 1000, duration: 0.5, type: 'triangle' },
      levelup: { frequency: 523, duration: 1.0, type: 'sine' } // C note
    };
  }

  async initialize() {
    try {
      // Create audio context - but don't worry if it fails
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      
      // Don't wait for audio context to resume - just mark as initialized
      this.initialized = true;
      console.log('Audio manager initialized (audio context may need user interaction)');
      return true;
    } catch (error) {
      console.warn('Failed to initialize audio (this is okay):', error);
      // Still mark as initialized so game can continue
      this.initialized = true;
      return true;
    }
  }

  playSound(soundName) {
    if (!this.initialized || !this.audioContext) return;
    
    const soundDef = this.soundDefinitions[soundName];
    if (!soundDef) {
      console.warn(`Sound '${soundName}' not found`);
      return;
    }
    
    try {
      this.createAndPlaySound(soundDef);
    } catch (error) {
      console.warn(`Failed to play sound '${soundName}':`, error);
    }
  }

  createAndPlaySound(soundDef) {
    const now = this.audioContext.currentTime;
    const { frequency, duration, type } = soundDef;
    
    // Create oscillator
    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();
    
    // Configure oscillator
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    
    // Create envelope (attack, decay, sustain, release)
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(this.sfxVolume * 0.3, now + 0.01); // Attack
    gainNode.gain.exponentialRampToValueAtTime(this.sfxVolume * 0.1, now + duration * 0.3); // Decay
    gainNode.gain.setValueAtTime(this.sfxVolume * 0.1, now + duration * 0.7); // Sustain
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + duration); // Release
    
    // Connect nodes
    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);
    
    // Play sound
    oscillator.start(now);
    oscillator.stop(now + duration);
  }

  playMusic(musicName) {
    // TODO: Implement background music
    // For now, just log the request
    console.log(`Playing music: ${musicName}`);
  }

  stopMusic() {
    // TODO: Implement music stopping
    console.log('Stopping music');
  }

  setMusicVolume(volume) {
    this.musicVolume = Math.max(0, Math.min(1, volume));
  }

  setSfxVolume(volume) {
    this.sfxVolume = Math.max(0, Math.min(1, volume));
  }

  update(deltaTime) {
    // Handle any ongoing audio updates
    // For now, this is empty but can be used for fading effects, etc.
  }

  // Create specific sound effects
  playFootstep() {
    this.playSound('step');
  }

  playDoorOpen() {
    this.playSound('unlock');
  }

  playItemPickup() {
    this.playSound('item');
  }

  playCombatStart() {
    this.playSound('combat');
  }

  playDamage() {
    this.playSound('damage');
  }

  playVictory() {
    this.playSound('victory');
  }

  playSpellCast() {
    this.playSound('spell');
  }

  playLevelUp() {
    this.playSound('levelup');
  }

  // Advanced sound effects using multiple tones
  playComplexSound(soundName) {
    switch (soundName) {
      case 'teleport':
        // Play a series of ascending tones
        [400, 500, 600, 800].forEach((freq, index) => {
          setTimeout(() => {
            this.createAndPlaySound({ frequency: freq, duration: 0.2, type: 'sine' });
          }, index * 50);
        });
        break;
        
      case 'magic_charge':
        // Play a growing tone
        const chargeDuration = 1.0;
        const chargeOsc = this.audioContext.createOscillator();
        const chargeGain = this.audioContext.createGain();
        const now = this.audioContext.currentTime;
        
        chargeOsc.type = 'triangle';
        chargeOsc.frequency.setValueAtTime(200, now);
        chargeOsc.frequency.exponentialRampToValueAtTime(800, now + chargeDuration);
        
        chargeGain.gain.setValueAtTime(0, now);
        chargeGain.gain.linearRampToValueAtTime(this.sfxVolume * 0.3, now + chargeDuration);
        
        chargeOsc.connect(chargeGain);
        chargeGain.connect(this.audioContext.destination);
        
        chargeOsc.start(now);
        chargeOsc.stop(now + chargeDuration);
        break;
    }
  }

  // Enable audio interaction (required for mobile browsers)
  enableAudio() {
    if (this.audioContext && this.audioContext.state === 'suspended') {
      this.audioContext.resume();
    }
  }

  // Cleanup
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