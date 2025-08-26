import React, { useEffect, useRef, useState, useCallback } from 'react';
import GameEngine from '../game/GameEngine';
import PlayerStats from './PlayerStats';
import GameControls from './GameControls';

const KnightmareGame = () => {
  const canvasRef = useRef(null);
  const gameEngineRef = useRef(null);
  const [gameState, setGameState] = useState({
    loading: true,
    loadingProgress: 0,
    player: {
      health: 100,
      maxHealth: 100,
      mana: 50,
      maxMana: 50,
      experience: 0,
      level: 1,
      position: { x: 1, y: 1 },
      direction: 0, // 0=North, 1=East, 2=South, 3=West
    },
    dungeon: {
      currentLevel: 1,
      currentRoom: { x: 1, y: 1 }
    },
    ui: {
      message: 'Welcome to Knightmare!',
      inventory: [],
      spells: ['HEAL', 'FIRE', 'LIGHT']
    }
  });

  // Initialize game engine
  useEffect(() => {
    if (canvasRef.current && !gameEngineRef.current) {
      console.log('Canvas found, initializing GameEngine...');
      try {
        gameEngineRef.current = new GameEngine(canvasRef.current);
        console.log('GameEngine created successfully');
        initializeGame();
      } catch (error) {
        console.error('Failed to create GameEngine:', error);
        setGameState(prev => ({
          ...prev,
          loading: false,
          ui: { ...prev.ui, message: `Failed to create game engine: ${error.message}` }
        }));
      }
    }
  }, []);

  const initializeGame = async () => {
    console.log('Starting game initialization...');
    try {
      // Set a timeout to prevent infinite loading
      const initTimeout = setTimeout(() => {
        console.error('Game initialization timeout');
        setGameState(prev => ({
          ...prev,
          loading: false,
          ui: { ...prev.ui, message: 'Game initialization timed out. Please refresh the page.' }
        }));
      }, 10000); // 10 second timeout

      // Simulate loading with progress updates
      const loadingSteps = [
        { step: 'Initializing game engine...', progress: 20 },
        { step: 'Loading dungeon data...', progress: 40 },
        { step: 'Preparing graphics...', progress: 60 },
        { step: 'Setting up audio...', progress: 80 },
        { step: 'Ready to play!', progress: 100 }
      ];

      console.log('Starting loading steps...');
      for (const { step, progress } of loadingSteps) {
        console.log(`Loading step: ${step} (${progress}%)`);
        setGameState(prev => ({
          ...prev,
          loadingProgress: progress,
          ui: { ...prev.ui, message: step }
        }));
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      console.log('Loading steps completed, initializing GameEngine...');
      
      // Check if gameEngine is available
      if (!gameEngineRef.current) {
        throw new Error('GameEngine not created');
      }

      // Initialize the game engine
      const initSuccess = await gameEngineRef.current.initialize();
      console.log('GameEngine initialize returned:', initSuccess);
      
      if (!initSuccess) {
        throw new Error('Failed to initialize game engine');
      }
      
      console.log('Starting game loop...');
      // Start the game loop
      gameEngineRef.current.start();
      
      // Set up game state listener
      gameEngineRef.current.onStateChange = (newState) => {
        console.log('Game state changed:', newState);
        setGameState(prev => ({ ...prev, ...newState }));
      };

      // Clear timeout since initialization succeeded
      clearTimeout(initTimeout);

      console.log('Game initialization completed successfully!');
      // Mark loading as complete
      setGameState(prev => ({
        ...prev,
        loading: false,
        ui: { ...prev.ui, message: 'You stand at the entrance of the dungeon...' }
      }));

    } catch (error) {
      console.error('Failed to initialize game:', error);
      setGameState(prev => ({
        ...prev,
        loading: false,
        ui: { ...prev.ui, message: `Error loading game: ${error.message}. Please refresh the page.` }
      }));
    }
  };

  // Handle keyboard input
  const handleKeyPress = useCallback((event) => {
    if (!gameEngineRef.current || gameState.loading) return;

    const key = event.key.toLowerCase();
    const keyMap = {
      'w': 'moveForward',
      'arrowup': 'moveForward',
      's': 'moveBackward', 
      'arrowdown': 'moveBackward',
      'a': 'turnLeft',
      'arrowleft': 'turnLeft',
      'd': 'turnRight',
      'arrowright': 'turnRight',
      ' ': 'action',
      'enter': 'action',
      'i': 'inventory',
      'm': 'map',
      'h': 'help'
    };

    const action = keyMap[key];
    if (action) {
      event.preventDefault();
      gameEngineRef.current.handleInput(action);
    }
  }, [gameState.loading]);

  // Set up keyboard listeners
  useEffect(() => {
    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [handleKeyPress]);

  // Handle window resize
  useEffect(() => {
    const handleResize = () => {
      if (gameEngineRef.current) {
        gameEngineRef.current.handleResize();
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  if (gameState.loading) {
    return (
      <div className="knightmare-container">
        <div className="loading-screen">
          <h1 className="loading-title">KNIGHTMARE</h1>
          <p className="loading-text">{gameState.ui.message}</p>
          <div className="loading-bar">
            <div 
              className="loading-progress" 
              style={{ width: `${gameState.loadingProgress}%` }}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="knightmare-container">
      <header className="game-header">
        <h1 className="game-title">KNIGHTMARE</h1>
      </header>
      
      <main className="game-main">
        <div className="game-canvas-container">
          <canvas 
            ref={canvasRef}
            className="game-canvas"
            width={800}
            height={600}
          />
        </div>
        
        <aside className="game-ui">
          <PlayerStats player={gameState.player} />
          <GameControls 
            onAction={(action) => gameEngineRef.current?.handleInput(action)}
            message={gameState.ui.message}
          />
        </aside>
      </main>
    </div>
  );
};

export default KnightmareGame;