class Room {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.walls = { north: true, east: true, south: true, west: true };
    this.doors = { north: null, east: null, south: null, west: null };
    this.objects = [];
    this.visited = false;
    this.hasEvent = false;
    this.eventTriggered = false;
    this.eventType = null;
    this.hasMonster = false;
    this.hasTreasure = false;
  }

  addDoor(direction, door) {
    this.doors[direction] = door;
    this.walls[direction] = false; // Remove wall where door is
  }

  addObject(object) {
    this.objects.push(object);
    
    // Set room flags
    if (object.type === 'monster') {
      this.hasMonster = true;
    } else if (object.type === 'chest' || object.type === 'item') {
      this.hasTreasure = true;
    }
  }

  hasWallInDirection(direction) {
    const dirNames = ['north', 'east', 'south', 'west'];
    return this.walls[dirNames[direction]];
  }

  getDoorInDirection(direction) {
    const dirNames = ['north', 'east', 'south', 'west'];
    return this.doors[dirNames[direction]];
  }

  getInteractableInDirection(direction) {
    // Check for doors first
    const door = this.getDoorInDirection(direction);
    if (door) return door;
    
    // Check for objects in that direction
    return this.objects.find(obj => obj.direction === direction);
  }

  getVisibleObjects() {
    return this.objects.filter(obj => !obj.hidden);
  }
}

class Door {
  constructor(locked = false, keyType = null) {
    this.type = 'door';
    this.locked = locked;
    this.keyType = keyType;
    this.opened = !locked;
  }
}

class DungeonGenerator {
  constructor() {
    this.width = 10;
    this.height = 10;
    this.rooms = new Map();
  }

  generateLevel(level) {
    this.level = level;
    this.rooms.clear();
    
    // Generate basic room layout
    this.generateRooms();
    
    // Connect rooms with corridors
    this.generateCorridors();
    
    // Add doors
    this.generateDoors();
    
    // Populate with monsters, treasures, etc.
    this.populateRooms(level);
    
    return {
      level: level,
      width: this.width,
      height: this.height,
      rooms: this.rooms,
      getRoom: (x, y) => this.rooms.get(`${x},${y}`),
      canMoveTo: (x, y) => {
        const room = this.rooms.get(`${x},${y}`);
        return room !== undefined;
      },
      getStartRoom: () => this.rooms.get('1,1') || this.rooms.values().next().value
    };
  }

  generateRooms() {
    // Create a simple maze-like structure
    const density = 0.7; // Probability of a room existing
    
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (Math.random() < density || (x === 1 && y === 1)) { // Always include starting room
          const room = new Room(x, y);
          this.rooms.set(`${x},${y}`, room);
        }
      }
    }
  }

  generateCorridors() {
    // Connect adjacent rooms
    for (const [key, room] of this.rooms) {
      const { x, y } = room;
      
      // Check each direction
      const directions = [
        { dx: 0, dy: -1, dir: 'north', opposite: 'south' }, // North
        { dx: 1, dy: 0, dir: 'east', opposite: 'west' },   // East
        { dx: 0, dy: 1, dir: 'south', opposite: 'north' }, // South
        { dx: -1, dy: 0, dir: 'west', opposite: 'east' }   // West
      ];
      
      directions.forEach(({ dx, dy, dir, opposite }) => {
        const adjacentRoom = this.rooms.get(`${x + dx},${y + dy}`);
        if (adjacentRoom) {
          // Remove walls between connected rooms
          room.walls[dir] = false;
          adjacentRoom.walls[opposite] = false;
        }
      });
    }
  }

  generateDoors() {
    const doorProbability = 0.3;
    
    for (const [key, room] of this.rooms) {
      const { x, y } = room;
      
      // Check each direction for potential doors
      const directions = [
        { dx: 0, dy: -1, dir: 'north' },
        { dx: 1, dy: 0, dir: 'east' },
        { dx: 0, dy: 1, dir: 'south' },
        { dx: -1, dy: 0, dir: 'west' }
      ];
      
      directions.forEach(({ dx, dy, dir }) => {
        const adjacentRoom = this.rooms.get(`${x + dx},${y + dy}`);
        
        if (adjacentRoom && !room.walls[dir] && Math.random() < doorProbability) {
          const locked = Math.random() < 0.4; // 40% chance of locked door
          const keyType = locked ? this.getRandomKeyType() : null;
          const door = new Door(locked, keyType);
          
          room.addDoor(dir, door);
        }
      });
    }
  }

  populateRooms(level) {
    const roomArray = Array.from(this.rooms.values());
    const startRoom = this.rooms.get('1,1');
    
    // Skip the starting room for population
    const populatableRooms = roomArray.filter(room => room !== startRoom);
    
    // Add monsters
    const monsterCount = Math.floor(populatableRooms.length * 0.3);
    const monsterRooms = this.shuffleArray([...populatableRooms]).slice(0, monsterCount);
    
    monsterRooms.forEach(room => {
      const monster = this.generateMonster(level);
      room.addObject(monster);
    });
    
    // Add treasures
    const treasureCount = Math.floor(populatableRooms.length * 0.2);
    const availableRooms = populatableRooms.filter(room => !room.hasMonster);
    const treasureRooms = this.shuffleArray([...availableRooms]).slice(0, treasureCount);
    
    treasureRooms.forEach(room => {
      const treasure = this.generateTreasure(level);
      room.addObject(treasure);
    });
    
    // Add keys for locked doors
    this.distributeKeys();
  }

  generateMonster(level) {
    const monsters = [
      { name: 'Goblin', health: 20 + level * 5, damage: 5 + level, experience: 10 },
      { name: 'Orc', health: 30 + level * 8, damage: 8 + level * 2, experience: 20 },
      { name: 'Skeleton', health: 15 + level * 4, damage: 6 + level, experience: 15 },
      { name: 'Spider', health: 12 + level * 3, damage: 4 + level, experience: 8 }
    ];
    
    const monsterTemplate = monsters[Math.floor(Math.random() * monsters.length)];
    
    return {
      type: 'monster',
      ...monsterTemplate,
      id: Math.random().toString(36).substr(2, 9)
    };
  }

  generateTreasure(level) {
    const treasures = [
      { type: 'chest', contents: { name: 'Gold Coins', value: 50 + level * 25, type: 'currency' } },
      { type: 'chest', contents: { name: 'Health Potion', healing: 25, type: 'potion' } },
      { type: 'chest', contents: { name: 'Mana Potion', mana: 20, type: 'potion' } },
      { type: 'item', name: 'Magic Sword', damage: 5 + level, type: 'weapon' },
      { type: 'item', name: 'Shield', defense: 3 + level, type: 'armor' }
    ];
    
    const treasure = treasures[Math.floor(Math.random() * treasures.length)];
    
    return {
      ...treasure,
      opened: false,
      id: Math.random().toString(36).substr(2, 9)
    };
  }

  distributeKeys() {
    // Find all locked doors and create keys for them
    const lockedDoors = [];
    
    for (const [key, room] of this.rooms) {
      Object.values(room.doors).forEach(door => {
        if (door && door.locked) {
          lockedDoors.push(door);
        }
      });
    }
    
    // Distribute keys in random rooms
    const roomArray = Array.from(this.rooms.values());
    const startRoom = this.rooms.get('1,1');
    
    lockedDoors.forEach(door => {
      // Place key in a random room (not the starting room)
      const availableRooms = roomArray.filter(room => room !== startRoom);
      const keyRoom = availableRooms[Math.floor(Math.random() * availableRooms.length)];
      
      const key = {
        type: 'item',
        name: `${door.keyType} Key`,
        keyType: door.keyType,
        itemType: 'key'
      };
      
      keyRoom.addObject(key);
    });
  }

  getRandomKeyType() {
    const keyTypes = ['Bronze', 'Silver', 'Gold', 'Crystal', 'Shadow'];
    return keyTypes[Math.floor(Math.random() * keyTypes.length)];
  }

  shuffleArray(array) {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }
}

export default DungeonGenerator;