// Sistema multijugador con Socket.IO
class MultiplayerManager {
  constructor() {
    this.socket = null;
    this.otherPlayers = new Map(); // Map<socketId, {mesh, position, rotation}>
    this.playerId = null;
    this.isConnected = false;
    
    this.init();
  }

  init() {
    // Intentar conectar solo si estamos en servidor HTTP/HTTPS
    if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
      try {
        if (window.io) {
          this.socket = io("http://localhost:3000");
          this.setupEventListeners();
        }
      } catch (e) {
        console.log("Socket.io no disponible - modo offline");
      }
    }
  }

  setupEventListeners() {
    if (!this.socket) return;

    // Conexión establecida
    this.socket.on("connect", () => {
      this.isConnected = true;
      this.playerId = this.socket.id;
      console.log("Conectado al servidor multijugador:", this.playerId);
      
      // Actualizar UI
      const statusEl = document.getElementById("connectionStatus");
      if (statusEl) statusEl.textContent = `Conectado (${this.playerId.substring(0, 8)})`;
      
      // Enviar posición inicial inmediatamente
      setTimeout(() => {
        if (window.player && window.yaw !== undefined && window.pitch !== undefined) {
          this.sendPlayerPosition(window.player.position, { yaw: window.yaw, pitch: window.pitch });
        }
      }, 100);
    });

    // Desconexión
    this.socket.on("disconnect", () => {
      this.isConnected = false;
      console.log("Desconectado del servidor");
      
      // Actualizar UI
      const statusEl = document.getElementById("connectionStatus");
      if (statusEl) statusEl.textContent = "Desconectado";
    });

    // Recibir datos de otros jugadores
    this.socket.on("playerData", (data) => {
      this.updateOtherPlayer(data);
    });

    // Jugador desconectado
    this.socket.on("playerDisconnected", (socketId) => {
      this.removeOtherPlayer(socketId);
    });

    // Confirmación de movimiento
    this.socket.on("movementConfirmed", (data) => {
      // Opcional: sincronizar posición si hay desfase
    });
  }

  // Enviar posición del jugador local
  sendPlayerPosition(position, rotation) {
    if (!this.isConnected || !this.socket) return;

    const data = {
      id: this.playerId,
      position: {
        x: position.x,
        y: position.y,
        z: position.z
      },
      rotation: {
        yaw: rotation.yaw,
        pitch: rotation.pitch
      },
      timestamp: Date.now()
    };

    this.socket.emit("playerMove", data);
    console.log("Enviando posición:", data); // Debug
  }

  // Actualizar posición de otro jugador
  updateOtherPlayer(data) {
    if (data.id === this.playerId) return; // No actualizar a nosotros mismos

    console.log("Recibiendo datos de jugador:", data); // Debug

    let otherPlayer = this.otherPlayers.get(data.id);
    
    if (!otherPlayer) {
      // Crear nuevo jugador
      console.log("Creando nuevo jugador:", data.id); // Debug
      otherPlayer = this.createOtherPlayerMesh(data.id);
      this.otherPlayers.set(data.id, otherPlayer);
    }

    // Actualizar posición y rotación
    otherPlayer.mesh.position.set(data.position.x, data.position.y, data.position.z);
    otherPlayer.mesh.rotation.y = data.rotation.yaw;
    
    // Actualizar datos
    otherPlayer.position.copy(otherPlayer.mesh.position);
    otherPlayer.rotation.yaw = data.rotation.yaw;
    otherPlayer.rotation.pitch = data.rotation.pitch;
    otherPlayer.lastUpdate = data.timestamp;
  }

  // Crear mesh para otro jugador
  createOtherPlayerMesh(playerId) {
    const geometry = new THREE.CapsuleGeometry(0.4, 1.2, 4, 8);
    const material = new THREE.MeshStandardMaterial({ 
      color: 0xff6b6b, // Color rojo para distinguir de nosotros
      emissive: 0x220000
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.userData = { playerId: playerId };

    return {
      mesh: mesh,
      position: new THREE.Vector3(),
      rotation: { yaw: 0, pitch: 0 },
      lastUpdate: Date.now()
    };
  }

  // Remover jugador desconectado
  removeOtherPlayer(socketId) {
    const otherPlayer = this.otherPlayers.get(socketId);
    if (otherPlayer) {
      // Remover mesh de la escena
      if (otherPlayer.mesh.parent) {
        otherPlayer.mesh.parent.remove(otherPlayer.mesh);
      }
      this.otherPlayers.delete(socketId);
      console.log("Jugador desconectado:", socketId);
    }
  }

  // Obtener todos los meshes de otros jugadores para añadir a la escena
  getAllPlayerMeshes() {
    return Array.from(this.otherPlayers.values()).map(player => player.mesh);
  }

  // Limpiar jugadores inactivos (más de 5 segundos sin actualizar)
  cleanupInactivePlayers() {
    const now = Date.now();
    const timeout = 5000; // 5 segundos

    for (const [socketId, player] of this.otherPlayers) {
      if (now - player.lastUpdate > timeout) {
        this.removeOtherPlayer(socketId);
      }
    }
  }

  // Obtener estadísticas de conexión
  getConnectionStats() {
    return {
      isConnected: this.isConnected,
      playerId: this.playerId,
      otherPlayersCount: this.otherPlayers.size,
      otherPlayers: Array.from(this.otherPlayers.keys())
    };
  }
}

// Exportar para uso global
window.MultiplayerManager = MultiplayerManager;
