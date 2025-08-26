class Player {
  constructor() {
    this.position = { x: 1, y: 1 };
    this.direction = 0; // 0=North, 1=East, 2=South, 3=West
    
    this.stats = {
      health: 100,
      maxHealth: 100,
      mana: 50,
      maxMana: 50,
      experience: 0,
      level: 1,
      strength: 10,
      defense: 5,
      magic: 8
    };
    
    this.inventory = [];
    this.spells = ['HEAL', 'LIGHT', 'FIRE'];
    this.maxInventorySize = 20;
    
    this.combat = null;
    this.isMoving = false;
    this.moveStartTime = 0;
    this.moveDuration = 200; // ms
  }

  update(deltaTime) {
    // Handle movement animation
    if (this.isMoving) {
      const elapsed = Date.now() - this.moveStartTime;
      if (elapsed >= this.moveDuration) {
        this.isMoving = false;
      }
    }
    
    // Regenerate mana slowly
    if (this.stats.mana < this.stats.maxMana) {
      this.stats.mana = Math.min(this.stats.maxMana, this.stats.mana + deltaTime * 0.01);
    }
  }

  setPosition(x, y) {
    this.position.x = x;
    this.position.y = y;
    this.isMoving = true;
    this.moveStartTime = Date.now();
  }

  getPosition() {
    return { ...this.position };
  }

  setDirection(direction) {
    this.direction = direction;
  }

  getDirection() {
    return this.direction;
  }

  getStats() {
    return {
      ...this.stats,
      position: this.getPosition(),
      direction: this.getDirection()
    };
  }

  takeDamage(amount) {
    this.stats.health = Math.max(0, this.stats.health - amount);
    
    if (this.stats.health === 0) {
      this.handleDeath();
    }
  }

  heal(amount) {
    this.stats.health = Math.min(this.stats.maxHealth, this.stats.health + amount);
  }

  restoreMana(amount) {
    this.stats.mana = Math.min(this.stats.maxMana, this.stats.mana + amount);
  }

  gainExperience(amount) {
    this.stats.experience += amount;
    
    // Check for level up
    const expNeeded = this.stats.level * 100;
    if (this.stats.experience >= expNeeded) {
      this.levelUp();
    }
  }

  levelUp() {
    this.stats.level++;
    this.stats.experience = 0;
    
    // Increase stats
    this.stats.maxHealth += 10;
    this.stats.health = this.stats.maxHealth; // Full heal on level up
    this.stats.maxMana += 5;
    this.stats.mana = this.stats.maxMana;
    this.stats.strength += 2;
    this.stats.defense += 1;
    this.stats.magic += 1;
    
    console.log(`Level up! Now level ${this.stats.level}`);
  }

  addToInventory(item) {
    if (this.inventory.length >= this.maxInventorySize) {
      return false; // Inventory full
    }
    
    this.inventory.push(item);
    return true;
  }

  removeFromInventory(item) {
    const index = this.inventory.findIndex(i => i.id === item.id);
    if (index !== -1) {
      this.inventory.splice(index, 1);
      return true;
    }
    return false;
  }

  getInventory() {
    return [...this.inventory];
  }

  hasKey(keyType) {
    return this.inventory.some(item => 
      item.type === 'item' && 
      item.itemType === 'key' && 
      item.keyType === keyType
    );
  }

  removeKey(keyType) {
    const keyIndex = this.inventory.findIndex(item => 
      item.type === 'item' && 
      item.itemType === 'key' && 
      item.keyType === keyType
    );
    
    if (keyIndex !== -1) {
      this.inventory.splice(keyIndex, 1);
      return true;
    }
    return false;
  }

  useItem(item) {
    switch (item.type) {
      case 'potion':
        if (item.healing) {
          this.heal(item.healing);
          this.removeFromInventory(item);
          return `You drink the ${item.name} and recover ${item.healing} health.`;
        }
        if (item.mana) {
          this.restoreMana(item.mana);
          this.removeFromInventory(item);
          return `You drink the ${item.name} and recover ${item.mana} mana.`;
        }
        break;
        
      case 'weapon':
        // Equip weapon logic
        const oldWeapon = this.getEquippedWeapon();
        if (oldWeapon) {
          this.addToInventory(oldWeapon);
        }
        this.equipWeapon(item);
        this.removeFromInventory(item);
        return `You equip the ${item.name}.`;
        
      case 'armor':
        // Equip armor logic
        const oldArmor = this.getEquippedArmor();
        if (oldArmor) {
          this.addToInventory(oldArmor);
        }
        this.equipArmor(item);
        this.removeFromInventory(item);
        return `You equip the ${item.name}.`;
    }
    
    return `You cannot use the ${item.name}.`;
  }

  castSpell(spellName) {
    const manaCost = this.getSpellManaCost(spellName);
    
    if (this.stats.mana < manaCost) {
      return { success: false, message: 'Not enough mana!' };
    }
    
    this.stats.mana -= manaCost;
    
    switch (spellName) {
      case 'HEAL':
        const healAmount = 20 + this.stats.magic;
        this.heal(healAmount);
        return { 
          success: true, 
          message: `You cast HEAL and recover ${healAmount} health.` 
        };
        
      case 'LIGHT':
        // Light spell - reveals hidden doors/items
        return { 
          success: true, 
          message: 'A magical light illuminates the area, revealing hidden secrets.' 
        };
        
      case 'FIRE':
        if (this.combat) {
          const damage = 15 + this.stats.magic;
          return { 
            success: true, 
            message: `You cast FIRE, dealing ${damage} damage!`,
            damage: damage
          };
        } else {
          return { 
            success: false, 
            message: 'There is nothing to attack here.' 
          };
        }
        
      default:
        return { success: false, message: 'Unknown spell!' };
    }
  }

  getSpellManaCost(spellName) {
    const costs = {
      'HEAL': 15,
      'LIGHT': 10,
      'FIRE': 20
    };
    return costs[spellName] || 0;
  }

  getSpells() {
    return [...this.spells];
  }

  startCombat(monster) {
    this.combat = {
      monster: { ...monster },
      playerTurn: true,
      turnCount: 0
    };
  }

  getCurrentCombat() {
    return this.combat;
  }

  endCombat() {
    this.combat = null;
  }

  attack() {
    if (!this.combat) return null;
    
    const weapon = this.getEquippedWeapon();
    const baseDamage = this.stats.strength;
    const weaponDamage = weapon ? weapon.damage : 0;
    const totalDamage = baseDamage + weaponDamage + Math.floor(Math.random() * 5);
    
    this.combat.monster.health -= totalDamage;
    
    if (this.combat.monster.health <= 0) {
      // Monster defeated
      const exp = this.combat.monster.experience;
      this.gainExperience(exp);
      const result = {
        success: true,
        message: `You defeat the ${this.combat.monster.name}! You gain ${exp} experience.`,
        victory: true
      };
      this.endCombat();
      return result;
    }
    
    // Monster attacks back
    const monsterDamage = Math.max(1, this.combat.monster.damage - this.stats.defense);
    this.takeDamage(monsterDamage);
    
    this.combat.turnCount++;
    
    return {
      success: true,
      message: `You deal ${totalDamage} damage to the ${this.combat.monster.name}. It attacks back for ${monsterDamage} damage!`,
      victory: false
    };
  }

  getEquippedWeapon() {
    // For now, return null - equipment system can be expanded
    return null;
  }

  getEquippedArmor() {
    // For now, return null - equipment system can be expanded
    return null;
  }

  equipWeapon(weapon) {
    // Equipment system implementation
    this.equippedWeapon = weapon;
  }

  equipArmor(armor) {
    // Equipment system implementation
    this.equippedArmor = armor;
  }

  handleDeath() {
    console.log('Player has died!');
    // Reset player or show game over screen
    this.stats.health = this.stats.maxHealth;
    this.position = { x: 1, y: 1 };
    this.direction = 0;
  }

  save() {
    return {
      position: this.position,
      direction: this.direction,
      stats: this.stats,
      inventory: this.inventory,
      spells: this.spells
    };
  }

  load(saveData) {
    this.position = saveData.position || { x: 1, y: 1 };
    this.direction = saveData.direction || 0;
    this.stats = { ...this.stats, ...saveData.stats };
    this.inventory = saveData.inventory || [];
    this.spells = saveData.spells || ['HEAL', 'LIGHT', 'FIRE'];
  }
}

export default Player;