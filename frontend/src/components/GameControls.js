import React from 'react';

const GameControls = ({ onAction, message }) => {
  return (
    <>
      <div className="ui-section">
        <h3>Message</h3>
        <div style={{ 
          minHeight: '60px', 
          padding: '10px', 
          background: 'rgba(0,0,0,0.3)', 
          borderRadius: '4px',
          fontSize: '0.9rem',
          lineHeight: '1.4'
        }}>
          {message}
        </div>
      </div>

      <div className="ui-section">
        <h3>Controls</h3>
        <div className="controls-info">
          <div><kbd>W</kbd> / <kbd>↑</kbd> Move Forward</div>
          <div><kbd>S</kbd> / <kbd>↓</kbd> Move Backward</div>
          <div><kbd>A</kbd> / <kbd>←</kbd> Turn Left</div>
          <div><kbd>D</kbd> / <kbd>→</kbd> Turn Right</div>
          <div><kbd>Space</kbd> / <kbd>Enter</kbd> Action</div>
          <div><kbd>I</kbd> Inventory</div>
          <div><kbd>M</kbd> Map</div>
          <div><kbd>H</kbd> Help</div>
        </div>
      </div>

      <div className="ui-section">
        <h3>Quick Actions</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <button 
            onClick={() => onAction('inventory')}
            style={{
              padding: '8px 12px',
              background: '#34495e',
              border: '1px solid #40407a',
              borderRadius: '4px',
              color: '#ecf0f1',
              cursor: 'pointer',
              fontSize: '0.9rem'
            }}
          >
            Open Inventory
          </button>
          <button 
            onClick={() => onAction('map')}
            style={{
              padding: '8px 12px',
              background: '#34495e',
              border: '1px solid #40407a',
              borderRadius: '4px',
              color: '#ecf0f1',
              cursor: 'pointer',
              fontSize: '0.9rem'
            }}
          >
            Show Map
          </button>
          <button 
            onClick={() => onAction('help')}
            style={{
              padding: '8px 12px',
              background: '#34495e',
              border: '1px solid #40407a',
              borderRadius: '4px',
              color: '#ecf0f1',
              cursor: 'pointer',
              fontSize: '0.9rem'
            }}
          >
            Help
          </button>
        </div>
      </div>
    </>
  );
};

export default GameControls;