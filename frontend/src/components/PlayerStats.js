import React from 'react';

const PlayerStats = ({ player }) => {
  const { health, maxHealth, mana, maxMana, experience, level } = player;
  
  const healthPercent = (health / maxHealth) * 100;
  const manaPercent = (mana / maxMana) * 100;
  const expForNextLevel = level * 100; // Simple formula
  const expPercent = (experience % expForNextLevel) / expForNextLevel * 100;

  return (
    <div className="ui-section">
      <h3>Player Stats</h3>
      
      <div className="stat-row">
        <span>Level:</span>
        <span>{level}</span>
      </div>
      
      <div className="stat-row">
        <span>Health:</span>
        <span>{health}/{maxHealth}</span>
      </div>
      <div className="stat-bar">
        <div className="stat-bar-fill health-bar" style={{ width: `${healthPercent}%` }} />
      </div>
      
      <div className="stat-row">
        <span>Mana:</span>
        <span>{mana}/{maxMana}</span>
      </div>
      <div className="stat-bar">
        <div className="stat-bar-fill mana-bar" style={{ width: `${manaPercent}%` }} />
      </div>
      
      <div className="stat-row">
        <span>Experience:</span>
        <span>{experience}</span>
      </div>
      <div className="stat-bar">
        <div className="stat-bar-fill exp-bar" style={{ width: `${expPercent}%` }} />
      </div>
      
      <div className="stat-row">
        <span>Position:</span>
        <span>{player.position.x},{player.position.y}</span>
      </div>
    </div>
  );
};

export default PlayerStats;