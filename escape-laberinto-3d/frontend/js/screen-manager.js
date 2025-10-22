// Sistema de pantallas/menús del juego
class ScreenManager {
  constructor() {
    this.currentScreen = 'main-menu';
    this.screens = new Map();
    this.init();
  }

  init() {
    this.createScreens();
    this.showScreen('main-menu');
    this.setupEventListeners();
  }

  createScreens() {
    // Pantalla de inicio/menú principal
    this.screens.set('main-menu', {
      element: this.createMainMenu(),
      show: () => this.showMainMenu(),
      hide: () => this.hideMainMenu()
    });

    // Pantalla de juego
    this.screens.set('game', {
      element: this.createGameScreen(),
      show: () => this.showGameScreen(),
      hide: () => this.hideGameScreen()
    });

    // Pantalla de configuración
    this.screens.set('settings', {
      element: this.createSettingsScreen(),
      show: () => this.showSettingsScreen(),
      hide: () => this.hideSettingsScreen()
    });

    // Pantalla de puntuaciones
    this.screens.set('leaderboard', {
      element: this.createLeaderboardScreen(),
      show: () => this.showLeaderboardScreen(),
      hide: () => this.hideLeaderboardScreen()
    });

    // Pantalla de pausa
    this.screens.set('pause', {
      element: this.createPauseScreen(),
      show: () => this.showPauseScreen(),
      hide: () => this.hidePauseScreen()
    });
  }

  createMainMenu() {
    const menu = document.createElement('div');
    menu.id = 'main-menu';
    menu.className = 'screen';
    menu.innerHTML = `
      <div class="menu-container">
        <div class="logo-section">
          <h1 class="game-title">🏃‍♂️ ESCAPE 3D</h1>
          <p class="game-subtitle">El Laberinto</p>
        </div>
        
        <div class="menu-buttons">
          <button class="menu-btn" data-action="play-single">
            🎮 Jugar (Individual)
          </button>
          <button class="menu-btn" data-action="play-multiplayer">
            🌐 Multijugador
          </button>
          <button class="menu-btn" data-action="settings">
            ⚙️ Configuración
          </button>
          <button class="menu-btn" data-action="leaderboard">
            🏆 Puntuaciones
          </button>
          <button class="menu-btn" data-action="exit">
            ❌ Salir
          </button>
        </div>
        
        <div class="menu-footer">
          <p>Versión 1.0 - Desarrollado con Three.js</p>
        </div>
      </div>
    `;
    return menu;
  }

  createGameScreen() {
    const gameScreen = document.createElement('div');
    gameScreen.id = 'game-screen';
    gameScreen.className = 'screen';
    gameScreen.innerHTML = `
      <canvas id="gameCanvas"></canvas>
      
      <div id="game-ui">
        <div id="hud">
          <div id="timer">⏱️ 00:00</div>
          <div id="health">❤️ 100%</div>
          <div id="items">🎒 Items: 0</div>
          <div id="connectionStatus">Conectando...</div>
        </div>
        
        <div id="instructions">
          <strong>Controles:</strong><br>
          WASD - Moverse<br>
          Mouse - Mirar<br>
          Click - Capturar mouse<br>
          ESC - Pausa
        </div>
      </div>
    `;
    return gameScreen;
  }

  createSettingsScreen() {
    const settings = document.createElement('div');
    settings.id = 'settings-screen';
    settings.className = 'screen';
    settings.innerHTML = `
      <div class="settings-container">
        <h2>⚙️ Configuración</h2>
        
        <div class="settings-section">
          <h3>🎮 Controles</h3>
          <div class="setting-item">
            <label>Sensibilidad del Mouse:</label>
            <input type="range" id="mouseSensitivity" min="0.001" max="0.01" step="0.001" value="0.0025">
            <span id="sensitivityValue">0.0025</span>
          </div>
          <div class="setting-item">
            <label>Velocidad de Movimiento:</label>
            <input type="range" id="walkSpeed" min="2" max="8" step="0.5" value="4">
            <span id="speedValue">4</span>
          </div>
        </div>
        
        <div class="settings-section">
          <h3>🎨 Gráficos</h3>
          <div class="setting-item">
            <label>Calidad:</label>
            <select id="graphicsQuality">
              <option value="low">Baja</option>
              <option value="medium" selected>Media</option>
              <option value="high">Alta</option>
            </select>
          </div>
          <div class="setting-item">
            <label>
              <input type="checkbox" id="shadows" checked> Sombras
            </label>
          </div>
          <div class="setting-item">
            <label>
              <input type="checkbox" id="antialiasing" checked> Antialiasing
            </label>
          </div>
        </div>
        
        <div class="settings-section">
          <h3>🔊 Audio</h3>
          <div class="setting-item">
            <label>Volumen General:</label>
            <input type="range" id="masterVolume" min="0" max="100" value="50">
            <span id="volumeValue">50%</span>
          </div>
        </div>
        
        <div class="settings-buttons">
          <button class="menu-btn" data-action="back-to-menu">← Volver al Menú</button>
          <button class="menu-btn" data-action="reset-settings">🔄 Restaurar</button>
        </div>
      </div>
    `;
    return settings;
  }

  createLeaderboardScreen() {
    const leaderboard = document.createElement('div');
    leaderboard.id = 'leaderboard-screen';
    leaderboard.className = 'screen';
    leaderboard.innerHTML = `
      <div class="leaderboard-container">
        <h2>🏆 Mejores Puntuaciones</h2>
        
        <div class="leaderboard-table">
          <div class="table-header">
            <span>Posición</span>
            <span>Jugador</span>
            <span>Tiempo</span>
            <span>Items</span>
            <span>Fecha</span>
          </div>
          <div id="leaderboard-content">
            <div class="loading">Cargando puntuaciones...</div>
          </div>
        </div>
        
        <div class="leaderboard-buttons">
          <button class="menu-btn" data-action="refresh-scores">🔄 Actualizar</button>
          <button class="menu-btn" data-action="back-to-menu">← Volver al Menú</button>
        </div>
      </div>
    `;
    return leaderboard;
  }

  createPauseScreen() {
    const pause = document.createElement('div');
    pause.id = 'pause-screen';
    pause.className = 'screen overlay';
    pause.innerHTML = `
      <div class="pause-container">
        <h2>⏸️ Juego Pausado</h2>
        
        <div class="pause-buttons">
          <button class="menu-btn" data-action="resume">▶️ Continuar</button>
          <button class="menu-btn" data-action="restart">🔄 Reiniciar</button>
          <button class="menu-btn" data-action="settings">⚙️ Configuración</button>
          <button class="menu-btn" data-action="back-to-menu">🏠 Menú Principal</button>
        </div>
      </div>
    `;
    return pause;
  }

  setupEventListeners() {
    // Eventos de botones del menú
    document.addEventListener('click', (e) => {
      const action = e.target.dataset.action;
      if (!action) return;

      switch (action) {
        case 'play-single':
          this.startGame('single');
          break;
        case 'play-multiplayer':
          this.startGame('multiplayer');
          break;
        case 'settings':
          this.showScreen('settings');
          break;
        case 'leaderboard':
          this.showScreen('leaderboard');
          this.loadLeaderboard();
          break;
        case 'back-to-menu':
          this.showScreen('main-menu');
          break;
        case 'resume':
          this.resumeGame();
          break;
        case 'restart':
          this.restartGame();
          break;
        case 'exit':
          this.exitGame();
          break;
        case 'refresh-scores':
          this.loadLeaderboard();
          break;
        case 'reset-settings':
          this.resetSettings();
          break;
      }
    });

    // Configuración en tiempo real
    document.addEventListener('input', (e) => {
      if (e.target.id === 'mouseSensitivity') {
        document.getElementById('sensitivityValue').textContent = e.target.value;
        if (window.mouseSensitivity !== undefined) {
          window.mouseSensitivity = parseFloat(e.target.value);
        }
      }
      if (e.target.id === 'walkSpeed') {
        document.getElementById('speedValue').textContent = e.target.value;
        if (window.walkSpeed !== undefined) {
          window.walkSpeed = parseFloat(e.target.value);
        }
      }
      if (e.target.id === 'masterVolume') {
        document.getElementById('volumeValue').textContent = e.target.value + '%';
      }
    });

    // Tecla ESC para pausar
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.currentScreen === 'game') {
        this.showScreen('pause');
      }
    });
  }

  showScreen(screenName) {
    // Ocultar pantalla actual
    if (this.currentScreen && this.screens.has(this.currentScreen)) {
      this.screens.get(this.currentScreen).hide();
    }

    // Mostrar nueva pantalla
    this.currentScreen = screenName;
    if (this.screens.has(screenName)) {
      this.screens.get(screenName).show();
    }
  }

  showMainMenu() {
    document.body.appendChild(this.screens.get('main-menu').element);
  }

  hideMainMenu() {
    const element = document.getElementById('main-menu');
    if (element) element.remove();
  }

  showGameScreen() {
    document.body.appendChild(this.screens.get('game').element);
    // Inicializar el juego si no está ya inicializado
    if (!window.gameInitialized) {
      this.initializeGame();
    }
  }

  hideGameScreen() {
    const element = document.getElementById('game-screen');
    if (element) element.remove();
  }

  showSettingsScreen() {
    document.body.appendChild(this.screens.get('settings').element);
  }

  hideSettingsScreen() {
    const element = document.getElementById('settings-screen');
    if (element) element.remove();
  }

  showLeaderboardScreen() {
    document.body.appendChild(this.screens.get('leaderboard').element);
  }

  hideLeaderboardScreen() {
    const element = document.getElementById('leaderboard-screen');
    if (element) element.remove();
  }

  showPauseScreen() {
    document.body.appendChild(this.screens.get('pause').element);
  }

  hidePauseScreen() {
    const element = document.getElementById('pause-screen');
    if (element) element.remove();
  }

  startGame(mode) {
    this.showScreen('game');
    console.log(`Iniciando juego en modo: ${mode}`);
  }

  resumeGame() {
    this.hidePauseScreen();
  }

  restartGame() {
    this.hidePauseScreen();
    // Reiniciar posición del jugador
    if (window.player) {
      window.player.position.set(-15, 0.4, -15);
    }
  }

  exitGame() {
    if (confirm('¿Estás seguro de que quieres salir?')) {
      window.close();
    }
  }

  async loadLeaderboard() {
    const content = document.getElementById('leaderboard-content');
    content.innerHTML = '<div class="loading">Cargando puntuaciones...</div>';

    try {
      const response = await fetch('http://localhost:3000/scores');
      const scores = await response.json();
      
      if (scores.length === 0) {
        content.innerHTML = '<div class="no-scores">No hay puntuaciones registradas</div>';
        return;
      }

      content.innerHTML = scores.map((score, index) => `
        <div class="table-row">
          <span class="position">${index + 1}</span>
          <span class="player">${score.username || 'Anónimo'}</span>
          <span class="time">${score.time_taken.toFixed(1)}s</span>
          <span class="items">${score.score || 0}</span>
          <span class="date">${new Date(score.created_at).toLocaleDateString()}</span>
        </div>
      `).join('');
    } catch (error) {
      content.innerHTML = '<div class="error">Error al cargar puntuaciones</div>';
    }
  }

  resetSettings() {
    document.getElementById('mouseSensitivity').value = 0.0025;
    document.getElementById('walkSpeed').value = 4;
    document.getElementById('masterVolume').value = 50;
    document.getElementById('graphicsQuality').value = 'medium';
    document.getElementById('shadows').checked = true;
    document.getElementById('antialiasing').checked = true;
    
    // Actualizar valores mostrados
    document.getElementById('sensitivityValue').textContent = '0.0025';
    document.getElementById('speedValue').textContent = '4';
    document.getElementById('volumeValue').textContent = '50%';
  }

  initializeGame() {
    // Esta función se llamará cuando se muestre la pantalla de juego
    // Aquí se inicializará Three.js y el juego
    if (window.initializeGame) {
      window.initializeGame();
    }
  }
}

// Exportar para uso global
window.ScreenManager = ScreenManager;
