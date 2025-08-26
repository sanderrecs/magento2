class Renderer {
  constructor(ctx) {
    this.ctx = ctx;
    this.width = 800;
    this.height = 600;
    this.centerX = this.width / 2;
    this.centerY = this.height / 2;
    
    // Pseudo-3D rendering constants
    this.wallHeight = 200;
    this.perspective = 300;
    this.viewDistance = 5;
    
    this.colors = {
      wall: '#4a4a4a',
      wallTop: '#6a6a6a',
      wallBottom: '#2a2a2a',
      floor: '#1a1a1a',
      ceiling: '#0a0a0a',
      door: '#8B4513',
      doorOpen: '#654321',
      monster: '#8B0000',
      treasure: '#FFD700',
      player: '#00FF00'
    };
  }

  setDimensions(width, height) {
    this.width = width;
    this.height = height;
    this.centerX = width / 2;
    this.centerY = height / 2;
  }

  initialize(dungeon) {
    this.dungeon = dungeon;
  }

  renderFirstPersonView(currentRoom, playerDirection, playerPosition) {
    // Clear the canvas
    this.ctx.fillStyle = this.colors.ceiling;
    this.ctx.fillRect(0, 0, this.width, this.height / 2);
    
    this.ctx.fillStyle = this.colors.floor;
    this.ctx.fillRect(0, this.height / 2, this.width, this.height / 2);
    
    // Render the corridor view based on player direction
    this.renderCorridor(currentRoom, playerDirection, playerPosition);
    
    // Render UI elements in the 3D view
    this.renderCompass(playerDirection);
  }

  renderCorridor(currentRoom, direction, position) {
    // Render walls, doors, and objects in front of the player
    for (let distance = 0; distance < this.viewDistance; distance++) {
      const checkPos = this.getPositionInDirection(position, direction, distance + 1);
      const room = this.dungeon.getRoom(checkPos.x, checkPos.y);
      
      if (!room) {
        // Render wall at this distance
        this.renderWallAtDistance(distance + 1);
        break;
      }
      
      // Check for walls in the current room
      this.renderRoomAtDistance(room, distance + 1, direction);
      
      // Check for doors
      const door = room.getDoorInDirection(this.getOppositeDirection(direction));
      if (door && distance === 0) {
        this.renderDoorAtDistance(door, distance + 1);
      }
      
      // Check for objects in the room
      const objects = room.getVisibleObjects();
      objects.forEach(obj => {
        this.renderObjectAtDistance(obj, distance + 1);
      });
    }
    
    // Render side walls for perspective
    this.renderSideWalls();
  }

  renderWallAtDistance(distance) {
    const scale = this.perspective / (this.perspective + distance * 100);
    const wallWidth = this.width * scale;
    const wallHeight = this.wallHeight * scale;
    
    const x = this.centerX - wallWidth / 2;
    const y = this.centerY - wallHeight / 2;
    
    // Draw wall
    this.ctx.fillStyle = this.colors.wall;
    this.ctx.fillRect(x, y, wallWidth, wallHeight);
    
    // Add depth shading
    const darkness = Math.max(0.3, 1 - distance * 0.2);
    this.ctx.fillStyle = `rgba(0, 0, 0, ${1 - darkness})`;
    this.ctx.fillRect(x, y, wallWidth, wallHeight);
    
    // Draw wall outline
    this.ctx.strokeStyle = this.colors.wallTop;
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(x, y, wallWidth, wallHeight);
  }

  renderRoomAtDistance(room, distance, direction) {
    // Check if there's a wall in the direction the player is facing
    const hasWall = room.hasWallInDirection(direction);
    
    if (hasWall) {
      this.renderWallAtDistance(distance);
    }
  }

  renderDoorAtDistance(door, distance) {
    const scale = this.perspective / (this.perspective + distance * 100);
    const doorWidth = (this.width * 0.3) * scale;
    const doorHeight = (this.wallHeight * 0.8) * scale;
    
    const x = this.centerX - doorWidth / 2;
    const y = this.centerY - doorHeight / 2;
    
    // Draw door
    const doorColor = door.locked ? this.colors.door : this.colors.doorOpen;
    this.ctx.fillStyle = doorColor;
    this.ctx.fillRect(x, y, doorWidth, doorHeight);
    
    // Add door details
    this.ctx.strokeStyle = '#000';
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(x, y, doorWidth, doorHeight);
    
    // Door handle
    const handleSize = 4 * scale;
    this.ctx.fillStyle = '#FFD700';
    this.ctx.fillRect(x + doorWidth - handleSize * 2, y + doorHeight / 2, handleSize, handleSize);
    
    // Lock indicator
    if (door.locked) {
      this.ctx.fillStyle = '#FF0000';
      this.ctx.fillRect(x + doorWidth / 2 - handleSize / 2, y + doorHeight - handleSize * 2, handleSize, handleSize);
    }
  }

  renderObjectAtDistance(object, distance) {
    const scale = this.perspective / (this.perspective + distance * 100);
    const objectSize = 30 * scale;
    
    const x = this.centerX - objectSize / 2;
    const y = this.centerY + (this.wallHeight * scale) / 4;
    
    switch (object.type) {
      case 'chest':
        this.ctx.fillStyle = '#8B4513';
        this.ctx.fillRect(x, y, objectSize, objectSize * 0.6);
        this.ctx.strokeStyle = '#000';
        this.ctx.strokeRect(x, y, objectSize, objectSize * 0.6);
        
        if (!object.opened) {
          // Closed chest
          this.ctx.fillStyle = '#654321';
          this.ctx.fillRect(x, y - objectSize * 0.1, objectSize, objectSize * 0.2);
        }
        break;
        
      case 'monster':
        this.ctx.fillStyle = this.colors.monster;
        this.ctx.beginPath();
        this.ctx.arc(x + objectSize / 2, y + objectSize / 2, objectSize / 2, 0, Math.PI * 2);
        this.ctx.fill();
        
        // Simple eyes
        this.ctx.fillStyle = '#FF0000';
        this.ctx.fillRect(x + objectSize * 0.3, y + objectSize * 0.3, objectSize * 0.1, objectSize * 0.1);
        this.ctx.fillRect(x + objectSize * 0.6, y + objectSize * 0.3, objectSize * 0.1, objectSize * 0.1);
        break;
        
      case 'item':
        this.ctx.fillStyle = this.colors.treasure;
        this.ctx.beginPath();
        this.ctx.arc(x + objectSize / 2, y + objectSize / 2, objectSize / 3, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.strokeStyle = '#000';
        this.ctx.stroke();
        break;
    }
  }

  renderSideWalls() {
    // Left wall
    this.ctx.fillStyle = this.colors.wallBottom;
    this.ctx.beginPath();
    this.ctx.moveTo(0, 0);
    this.ctx.lineTo(this.width * 0.2, this.height * 0.3);
    this.ctx.lineTo(this.width * 0.2, this.height * 0.7);
    this.ctx.lineTo(0, this.height);
    this.ctx.closePath();
    this.ctx.fill();
    
    // Right wall
    this.ctx.beginPath();
    this.ctx.moveTo(this.width, 0);
    this.ctx.lineTo(this.width * 0.8, this.height * 0.3);
    this.ctx.lineTo(this.width * 0.8, this.height * 0.7);
    this.ctx.lineTo(this.width, this.height);
    this.ctx.closePath();
    this.ctx.fill();
  }

  renderCompass(direction) {
    const compassSize = 40;
    const compassX = this.width - compassSize - 20;
    const compassY = 20;
    
    // Compass background
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    this.ctx.beginPath();
    this.ctx.arc(compassX + compassSize / 2, compassY + compassSize / 2, compassSize / 2, 0, Math.PI * 2);
    this.ctx.fill();
    
    // Compass border
    this.ctx.strokeStyle = '#FFD700';
    this.ctx.lineWidth = 2;
    this.ctx.stroke();
    
    // Direction arrow
    const centerX = compassX + compassSize / 2;
    const centerY = compassY + compassSize / 2;
    const arrowLength = compassSize / 3;
    
    this.ctx.save();
    this.ctx.translate(centerX, centerY);
    this.ctx.rotate(direction * Math.PI / 2);
    
    this.ctx.fillStyle = '#FF0000';
    this.ctx.beginPath();
    this.ctx.moveTo(0, -arrowLength);
    this.ctx.lineTo(-arrowLength / 3, arrowLength / 2);
    this.ctx.lineTo(arrowLength / 3, arrowLength / 2);
    this.ctx.closePath();
    this.ctx.fill();
    
    this.ctx.restore();
    
    // Cardinal directions
    this.ctx.fillStyle = '#FFD700';
    this.ctx.font = '12px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('N', centerX, compassY - 5);
  }

  renderInventory(inventory) {
    // Dark background
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
    this.ctx.fillRect(0, 0, this.width, this.height);
    
    // Title
    this.ctx.fillStyle = '#FFD700';
    this.ctx.font = 'bold 24px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('INVENTORY', this.centerX, 50);
    
    // Inventory grid
    const gridSize = 60;
    const gridCols = 8;
    const gridRows = 6;
    const startX = this.centerX - (gridCols * gridSize) / 2;
    const startY = 100;
    
    for (let row = 0; row < gridRows; row++) {
      for (let col = 0; col < gridCols; col++) {
        const x = startX + col * gridSize;
        const y = startY + row * gridSize;
        const index = row * gridCols + col;
        
        // Grid cell
        this.ctx.strokeStyle = '#666';
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(x, y, gridSize, gridSize);
        
        // Item in slot
        if (index < inventory.length) {
          const item = inventory[index];
          this.renderInventoryItem(item, x + gridSize / 2, y + gridSize / 2, gridSize - 4);
        }
      }
    }
    
    // Instructions
    this.ctx.fillStyle = '#CCC';
    this.ctx.font = '16px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('Press I to close inventory', this.centerX, this.height - 30);
  }

  renderInventoryItem(item, x, y, size) {
    const halfSize = size / 2;
    
    switch (item.type) {
      case 'weapon':
        this.ctx.fillStyle = '#C0C0C0';
        this.ctx.fillRect(x - halfSize * 0.8, y - halfSize * 0.2, size * 0.6, size * 0.4);
        this.ctx.fillRect(x - halfSize * 0.2, y - halfSize * 0.8, size * 0.4, size * 0.6);
        break;
        
      case 'armor':
        this.ctx.fillStyle = '#8B4513';
        this.ctx.fillRect(x - halfSize * 0.6, y - halfSize * 0.8, size * 1.2, size * 1.6);
        break;
        
      case 'potion':
        this.ctx.fillStyle = '#FF69B4';
        this.ctx.beginPath();
        this.ctx.arc(x, y, halfSize * 0.6, 0, Math.PI * 2);
        this.ctx.fill();
        break;
        
      case 'key':
        this.ctx.fillStyle = '#FFD700';
        this.ctx.fillRect(x - halfSize * 0.6, y - halfSize * 0.2, size * 0.8, size * 0.4);
        this.ctx.fillRect(x + halfSize * 0.2, y - halfSize * 0.4, size * 0.2, size * 0.8);
        break;
        
      default:
        this.ctx.fillStyle = '#666';
        this.ctx.fillRect(x - halfSize * 0.5, y - halfSize * 0.5, size, size);
        break;
    }
  }

  renderMap(dungeon, playerPosition) {
    // Dark background
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
    this.ctx.fillRect(0, 0, this.width, this.height);
    
    // Title
    this.ctx.fillStyle = '#FFD700';
    this.ctx.font = 'bold 24px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('DUNGEON MAP', this.centerX, 50);
    
    // Map grid
    const cellSize = 20;
    const mapWidth = dungeon.width;
    const mapHeight = dungeon.height;
    const startX = this.centerX - (mapWidth * cellSize) / 2;
    const startY = this.centerY - (mapHeight * cellSize) / 2;
    
    for (let y = 0; y < mapHeight; y++) {
      for (let x = 0; x < mapWidth; x++) {
        const cellX = startX + x * cellSize;
        const cellY = startY + y * cellSize;
        const room = dungeon.getRoom(x, y);
        
        if (room) {
          // Visited room
          this.ctx.fillStyle = room.visited ? '#333' : '#111';
          this.ctx.fillRect(cellX, cellY, cellSize, cellSize);
          
          // Room borders
          this.ctx.strokeStyle = '#666';
          this.ctx.lineWidth = 1;
          this.ctx.strokeRect(cellX, cellY, cellSize, cellSize);
          
          // Special room markers
          if (room.hasMonster) {
            this.ctx.fillStyle = '#FF0000';
            this.ctx.fillRect(cellX + 2, cellY + 2, cellSize - 4, cellSize - 4);
          } else if (room.hasTreasure) {
            this.ctx.fillStyle = '#FFD700';
            this.ctx.fillRect(cellX + 2, cellY + 2, cellSize - 4, cellSize - 4);
          }
        }
      }
    }
    
    // Player position
    const playerX = startX + playerPosition.x * cellSize;
    const playerY = startY + playerPosition.y * cellSize;
    this.ctx.fillStyle = this.colors.player;
    this.ctx.beginPath();
    this.ctx.arc(playerX + cellSize / 2, playerY + cellSize / 2, cellSize / 3, 0, Math.PI * 2);
    this.ctx.fill();
    
    // Instructions
    this.ctx.fillStyle = '#CCC';
    this.ctx.font = '16px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('Press M to close map', this.centerX, this.height - 30);
  }

  renderCombat(combat) {
    // Implementation for combat view
    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.9)';
    this.ctx.fillRect(0, 0, this.width, this.height);
    
    this.ctx.fillStyle = '#FFD700';
    this.ctx.font = 'bold 24px monospace';
    this.ctx.textAlign = 'center';
    this.ctx.fillText('COMBAT!', this.centerX, 50);
    
    // TODO: Implement combat interface
  }

  // Helper methods
  getPositionInDirection(position, direction, distance) {
    const newPos = { ...position };
    
    switch (direction) {
      case 0: newPos.y -= distance; break; // North
      case 1: newPos.x += distance; break; // East
      case 2: newPos.y += distance; break; // South
      case 3: newPos.x -= distance; break; // West
    }
    
    return newPos;
  }

  getOppositeDirection(direction) {
    return (direction + 2) % 4;
  }
}

export default Renderer;