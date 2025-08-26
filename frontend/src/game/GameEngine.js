import Renderer from './Renderer';
import DungeonGenerator from './DungeonGenerator';
import Player from './Player';
import AudioManager from './AudioManager';

class GameEngine {
  constructor(canvas) {
    this.canvas = canvas;
    
    if (!canvas) {
      throw new Error('Canvas element is required');
    }
    
    this.ctx = canvas.getContext('2d');
    
    if (!this.ctx) {
      throw new Error('Failed to get 2D rendering context');
    }
    
    this.renderer = new Renderer(this.ctx);
    this.dungeonGenerator = new DungeonGenerator();
    this.player = new Player();
    this.audioManager = new AudioManager();
    
    this.isRunning = false;
    this.lastFrameTime = 0;
    this.onStateChange = null;
    
    this.dungeon = null;
    this.gameState = {
      currentView: 'game', // 'game', 'inventory', 'map', 'combat'
      message: 'You stand at the entrance of the dungeon...',
      animating: false
    };
    
    this.setupCanvas();
  }

  setupCanvas() {
    const resizeCanvas = () => {
      const container = this.canvas.parentElement;
      const rect = container.getBoundingClientRect();
      
      this.canvas.width = rect.width;
      this.canvas.height = rect.height;
      
      // Maintain 4:3 aspect ratio for the game view
      const aspectRatio = 4 / 3;
      let gameWidth = rect.width;
      let gameHeight = rect.height;
      
      if (gameWidth / gameHeight > aspectRatio) {
        gameWidth = gameHeight * aspectRatio;
      } else {
        gameHeight = gameWidth / aspectRatio;
      }
      
      this.renderer.setDimensions(gameWidth, gameHeight);
    };
    
    resizeCanvas();
    this.handleResize = resizeCanvas;
  }

  async initialize() {
    try {
      // Generate the first dungeon level
      this.dungeon = this.dungeonGenerator.generateLevel(1);
      
      // Set player starting position
      const startRoom = this.dungeon.getStartRoom();
      this.player.setPosition(startRoom.x, startRoom.y);
      this.player.setDirection(0); // Facing North
      
      // Initialize audio
      await this.audioManager.initialize();
      
      // Initialize renderer with dungeon data
      this.renderer.initialize(this.dungeon);
      
      console.log('Game engine initialized successfully');
      return true;
    } catch (error) {
      console.error('Failed to initialize game engine:', error);
      return false;
    }
  }

  start() {
    if (this.isRunning) return;
    
    this.isRunning = true;
    this.lastFrameTime = performance.now();
    this.gameLoop();
  }

  stop() {
    this.isRunning = false;
  }

  gameLoop(currentTime = performance.now()) {
    if (!this.isRunning) return;
    
    const deltaTime = currentTime - this.lastFrameTime;
    this.lastFrameTime = currentTime;
    
    // Update game logic
    this.update(deltaTime);
    
    // Render frame
    this.render();
    
    // Schedule next frame
    requestAnimationFrame((time) => this.gameLoop(time));
  }

  update(deltaTime) {
    // Update player
    this.player.update(deltaTime);
    
    // Update audio
    this.audioManager.update(deltaTime);
    
    // Check for room transitions
    this.checkRoomTransition();
    
    // Update game state if needed
    this.updateGameState();
  }

  render() {
    // Clear canvas
    this.ctx.fillStyle = '#000';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    
    // Render based on current view
    switch (this.gameState.currentView) {
      case 'game':
        this.renderGameView();
        break;
      case 'inventory':
        this.renderInventoryView();
        break;
      case 'map':
        this.renderMapView();
        break;
      case 'combat':
        this.renderCombatView();
        break;
    }
  }

  renderGameView() {
    const playerPos = this.player.getPosition();
    const playerDir = this.player.getDirection();
    const currentRoom = this.dungeon.getRoom(playerPos.x, playerPos.y);
    
    if (currentRoom) {
      this.renderer.renderFirstPersonView(currentRoom, playerDir, playerPos);
    }
  }

  renderInventoryView() {
    this.renderer.renderInventory(this.player.getInventory());
  }

  renderMapView() {
    this.renderer.renderMap(this.dungeon, this.player.getPosition());
  }

  renderCombatView() {
    this.renderer.renderCombat(this.player.getCurrentCombat());
  }

  handleInput(action) {
    if (this.gameState.animating) return; // Ignore input during animations
    
    switch (action) {
      case 'moveForward':
        this.movePlayer(0);
        break;
      case 'moveBackward':
        this.movePlayer(2);
        break;
      case 'turnLeft':
        this.turnPlayer(-1);
        break;
      case 'turnRight':
        this.turnPlayer(1);
        break;
      case 'action':
        this.performAction();
        break;
      case 'inventory':
        this.toggleInventory();
        break;
      case 'map':
        this.toggleMap();
        break;
      case 'help':
        this.showHelp();
        break;
    }
  }

  movePlayer(relativeDirection) {
    const currentDir = this.player.getDirection();
    const moveDir = (currentDir + relativeDirection) % 4;
    const currentPos = this.player.getPosition();
    
    // Calculate new position
    const newPos = { ...currentPos };
    switch (moveDir) {
      case 0: newPos.y -= 1; break; // North
      case 1: newPos.x += 1; break; // East  
      case 2: newPos.y += 1; break; // South
      case 3: newPos.x -= 1; break; // West
    }
    
    // Check if move is valid
    if (this.dungeon.canMoveTo(newPos.x, newPos.y)) {
      this.player.setPosition(newPos.x, newPos.y);
      this.audioManager.playSound('step');
      this.updateMessage('You move through the dungeon...');
    } else {
      this.audioManager.playSound('bump');
      this.updateMessage('You cannot go that way.');
    }
  }

  turnPlayer(direction) {
    const currentDir = this.player.getDirection();
    const newDir = (currentDir + direction + 4) % 4;
    this.player.setDirection(newDir);
    
    const dirNames = ['North', 'East', 'South', 'West'];
    this.updateMessage(`You are now facing ${dirNames[newDir]}.`);
  }

  performAction() {
    const playerPos = this.player.getPosition();
    const playerDir = this.player.getDirection();
    const currentRoom = this.dungeon.getRoom(playerPos.x, playerPos.y);
    
    if (currentRoom) {
      const interactable = currentRoom.getInteractableInDirection(playerDir);
      
      if (interactable) {
        this.interactWith(interactable);
      } else {
        this.updateMessage('There is nothing to interact with here.');
      }
    }
  }

  interactWith(interactable) {
    switch (interactable.type) {
      case 'door':
        if (interactable.locked && this.player.hasKey(interactable.keyType)) {
          interactable.locked = false;
          this.player.removeKey(interactable.keyType);
          this.updateMessage('You unlock the door with the key.');
          this.audioManager.playSound('unlock');
        } else if (interactable.locked) {
          this.updateMessage('The door is locked. You need a key.');
        } else {
          this.updateMessage('The door is already open.');
        }
        break;
        
      case 'chest':
        if (!interactable.opened) {
          interactable.opened = true;
          const item = interactable.contents;
          this.player.addToInventory(item);
          this.updateMessage(`You found a ${item.name}!`);
          this.audioManager.playSound('item');
        } else {
          this.updateMessage('The chest is empty.');
        }
        break;
        
      case 'monster':
        this.startCombat(interactable);
        break;
    }
  }

  startCombat(monster) {
    this.gameState.currentView = 'combat';
    this.player.startCombat(monster);
    this.updateMessage(`A ${monster.name} blocks your path!`);
    this.audioManager.playSound('combat');
  }

  toggleInventory() {
    if (this.gameState.currentView === 'inventory') {
      this.gameState.currentView = 'game';
      this.updateMessage('You close your inventory.');
    } else {
      this.gameState.currentView = 'inventory';
      this.updateMessage('You check your inventory.');
    }
  }

  toggleMap() {
    if (this.gameState.currentView === 'map') {
      this.gameState.currentView = 'game';
      this.updateMessage('You put away the map.');
    } else {
      this.gameState.currentView = 'map';
      this.updateMessage('You consult your map.');
    }
  }

  showHelp() {
    this.updateMessage('Use WASD or arrow keys to move and turn. Space to interact. I for inventory, M for map.');
  }

  checkRoomTransition() {
    // Check if player has moved to a new room that triggers events
    const playerPos = this.player.getPosition();
    const currentRoom = this.dungeon.getRoom(playerPos.x, playerPos.y);
    
    if (currentRoom && currentRoom.hasEvent && !currentRoom.eventTriggered) {
      this.triggerRoomEvent(currentRoom);
      currentRoom.eventTriggered = true;
    }
  }

  triggerRoomEvent(room) {
    switch (room.eventType) {
      case 'monster':
        this.startCombat(room.monster);
        break;
      case 'trap':
        this.player.takeDamage(room.trapDamage);
        this.updateMessage(`You triggered a trap! You take ${room.trapDamage} damage.`);
        this.audioManager.playSound('damage');
        break;
      case 'treasure':
        this.player.addToInventory(room.treasure);
        this.updateMessage(`You found a ${room.treasure.name}!`);
        this.audioManager.playSound('item');
        break;
    }
  }

  updateMessage(message) {
    this.gameState.message = message;
    if (this.onStateChange) {
      this.onStateChange({
        ui: { message: this.gameState.message },
        player: this.player.getStats()
      });
    }
  }

  updateGameState() {
    if (this.onStateChange) {
      this.onStateChange({
        player: this.player.getStats(),
        dungeon: {
          currentLevel: this.dungeon.level,
          currentRoom: this.player.getPosition()
        },
        ui: {
          message: this.gameState.message,
          inventory: this.player.getInventory(),
          spells: this.player.getSpells()
        }
      });
    }
  }
}

export default GameEngine;