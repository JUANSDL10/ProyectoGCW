// Variables globales del juego
let scene, camera, renderer, player, multiplayer;
let gameInitialized = false;
let gameLoopRunning = false;

// Variables de control
let yaw = 0, pitch = 0;
const cameraHeight = 1.6;
const playerRadius = 0.4;
const walkSpeed = 4.0;
let mouseSensitivity = 0.0025;

// Variables de juego
let walls = [];
let items = [];
let itemCount = 0;
let gameStartTime = 0;
let gameTimer = 0;

// Controles
const keys = { w: false, a: false, s: false, d: false };

// Función para inicializar el juego (llamada desde ScreenManager)
function initializeGame() {
	if (gameInitialized) return;
	
	console.log("Inicializando juego...");
	
	// Inicializar sistema multijugador
	multiplayer = new MultiplayerManager();

	// Escena básica
	scene = new THREE.Scene();
	scene.background = new THREE.Color(0x20232a);

	const canvas = document.getElementById("gameCanvas");
	camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
	renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
	renderer.setSize(window.innerWidth, window.innerHeight);
	renderer.shadowMap.enabled = true;

	// Luces
	const ambient = new THREE.AmbientLight(0xffffff, 0.3);
	scene.add(ambient);
	const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
	dirLight.position.set(5, 10, 5);
	dirLight.castShadow = true;
	scene.add(dirLight);

	// Suelo
	const floorSize = 40;
	const floorGeo = new THREE.PlaneGeometry(floorSize, floorSize);
	const floorMat = new THREE.MeshStandardMaterial({ color: 0x3a3f47, roughness: 1 });
	const floor = new THREE.Mesh(floorGeo, floorMat);
	floor.rotation.x = -Math.PI / 2;
	floor.receiveShadow = true;
	scene.add(floor);

	// Muros del mini-laberinto
	const wallMat = new THREE.MeshStandardMaterial({ color: 0x8a8f98 });
	function addWall(x, z, w, d, h = 2) {
		const geo = new THREE.BoxGeometry(w, h, d);
		const mesh = new THREE.Mesh(geo, wallMat);
		mesh.position.set(x, h / 2, z);
		mesh.castShadow = true;
		mesh.receiveShadow = true;
		mesh.userData = { aabb: new THREE.Box3().setFromObject(mesh) };
		walls.push(mesh);
		scene.add(mesh);
	}

	// Perímetro
	addWall(0, -floorSize / 2 + 0.5, floorSize, 1);
	addWall(0, floorSize / 2 - 0.5, floorSize, 1);
	addWall(-floorSize / 2 + 0.5, 0, 1, floorSize);
	addWall(floorSize / 2 - 0.5, 0, 1, floorSize);

	// Pasillos simples
	addWall(-10, 0, 1, 16);
	addWall(0, -8, 20, 1);
	addWall(10, 6, 1, 20);
	addWall(-5, 10, 10, 1);
	addWall(5, -2, 10, 1);

	// Jugador (cápsula)
	const playerGeo = new THREE.CapsuleGeometry(playerRadius, 1.2, 4, 8);
	const playerMat = new THREE.MeshStandardMaterial({ color: 0x2ecc71 });
	player = new THREE.Mesh(playerGeo, playerMat);
	player.castShadow = true;
	player.position.set(-15, playerRadius, -15);
	scene.add(player);

	// Hacer variables globales para el multijugador
	window.player = player;
	window.yaw = yaw;
	window.pitch = pitch;

	// Cámara en primera persona
	camera.position.set(0, cameraHeight, 0);

	// Controles de teclado
	window.addEventListener("keydown", (e) => {
		if (["w", "a", "s", "d"].includes(e.key.toLowerCase())) {
			keys[e.key.toLowerCase()] = true;
		}
	});
	window.addEventListener("keyup", (e) => {
		if (["w", "a", "s", "d"].includes(e.key.toLowerCase())) {
			keys[e.key.toLowerCase()] = false;
		}
	});

	// Pointer Lock para girar cámara con mouse
	canvas.addEventListener("click", () => {
		canvas.requestPointerLock?.();
	});
	document.addEventListener("pointerlockchange", () => {
		// noop
	});

	document.addEventListener("mousemove", (e) => {
		if (document.pointerLockElement === canvas) {
			const sx = 1; // invertMouseX ? 1 : -1;
			const sy = -1; // invertMouseY ? 1 : -1;
			yaw += e.movementX * mouseSensitivity * sx;
			pitch += e.movementY * mouseSensitivity * sy;
			const limit = Math.PI / 2 - 0.05;
			pitch = Math.max(-limit, Math.min(limit, pitch));
		}
	});

	// Crear ítems recolectables
	createItems();

	// Iniciar loop del juego
	startGameLoop();

	gameInitialized = true;
	console.log("Juego inicializado correctamente");
}

function createItems() {
	// Crear ítem (poción)
	function createItem(x, z) {
		const geo = new THREE.ConeGeometry(0.25, 0.6, 12);
		const mat = new THREE.MeshStandardMaterial({ 
			color: 0xff6ec7, 
			emissive: 0x330022, 
			metalness: 0.2, 
			roughness: 0.5 
		});
		const item = new THREE.Mesh(geo, mat);
		item.position.set(x, 0.3, z);
		item.castShadow = true;
		item.userData = { type: "potion", picked: false };
		item.userData.aabb = new THREE.Box3().setFromCenterAndSize(
			new THREE.Vector3(x, 0.3, z),
			new THREE.Vector3(0.5, 0.6, 0.5)
		);
		scene.add(item);
		return item;
	}

	items = [
		createItem(-12, -10),
		createItem(-2, -6),
		createItem(6, 4),
		createItem(12, 12)
	];
}

function startGameLoop() {
	if (gameLoopRunning) return;
	gameLoopRunning = true;
	gameStartTime = Date.now();
	
	const clock = new THREE.Clock();
	let lastPositionSent = 0;
	const positionSendInterval = 100;

	function animate() {
		if (!gameLoopRunning) return;
		
		requestAnimationFrame(animate);
		const delta = clock.getDelta();
		
		tryMove(delta);

		// Colocar cámara en primera persona
		camera.position.copy(player.position).add(new THREE.Vector3(0, cameraHeight - playerRadius, 0));
		const lookDir = new THREE.Vector3(
			Math.sin(yaw) * Math.cos(pitch),
			Math.sin(pitch),
			-Math.cos(yaw) * Math.cos(pitch)
		);
		const target = camera.position.clone().add(lookDir);
		camera.lookAt(target);

		// Actualizar variables globales para el multijugador
		window.yaw = yaw;
		window.pitch = pitch;

		// Enviar posición del jugador al servidor (multijugador)
		const now = Date.now();
		if (now - lastPositionSent > positionSendInterval && multiplayer) {
			multiplayer.sendPlayerPosition(player.position, { yaw, pitch });
			lastPositionSent = now;
		}

		// Limpiar jugadores inactivos
		if (multiplayer) {
			multiplayer.cleanupInactivePlayers();

			// Añadir meshes de otros jugadores a la escena si no están ya
			const otherPlayerMeshes = multiplayer.getAllPlayerMeshes();
			for (const mesh of otherPlayerMeshes) {
				if (!mesh.parent) {
					scene.add(mesh);
				}
			}
		}

		// Comprobar recogida de ítems
		checkItemCollection();

		// Actualizar UI
		updateGameUI();

		renderer.render(scene, camera);
	}
	
	animate();
}

function stopGameLoop() {
	gameLoopRunning = false;
}

function tryMove(delta) {
	const forward = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw) * -1);
	const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0));
	let moveDir = new THREE.Vector3();
	if (keys.w) moveDir.add(forward);
	if (keys.s) moveDir.add(forward.clone().negate());
	if (keys.a) moveDir.add(right.clone().negate());
	if (keys.d) moveDir.add(right);
	if (moveDir.lengthSq() > 0) moveDir.normalize();

	const velocity = moveDir.multiplyScalar(walkSpeed * delta);

	// Probar movimiento con colisión esfera-AABB (resolución por ejes)
	const next = player.position.clone().add(velocity);
	// Límites del suelo
	const half = 20 - 0.6;
	next.x = Math.max(-half, Math.min(half, next.x));
	next.z = Math.max(-half, Math.min(half, next.z));

	// Colisión con muros
	let newPos = player.position.clone();
	// Probar eje X
	let testX = new THREE.Vector3(next.x, player.position.y, player.position.z);
	if (!collides(testX)) newPos.x = testX.x;
	// Probar eje Z
	let testZ = new THREE.Vector3(newPos.x, player.position.y, next.z);
	if (!collides(testZ)) newPos.z = testZ.z;

	player.position.copy(newPos);
}

function collides(pos) {
	const sphere = new THREE.Sphere(pos, playerRadius);
	for (const w of walls) {
		w.userData.aabb.setFromObject(w);
		if (intersectSphereAABB(sphere, w.userData.aabb)) return true;
	}
	return false;
}

function intersectSphereAABB(sphere, box) {
	const p = new THREE.Vector3(
		Math.max(box.min.x, Math.min(sphere.center.x, box.max.x)),
		Math.max(box.min.y, Math.min(sphere.center.y, box.max.y)),
		Math.max(box.min.z, Math.min(sphere.center.z, box.max.z))
	);
	return p.distanceToSquared(sphere.center) <= sphere.radius * sphere.radius;
}

function checkItemCollection() {
	const playerSphere = new THREE.Sphere(player.position, playerRadius);
	
	for (const item of items) {
		if (item.userData.picked) continue;
		item.userData.aabb.setFromObject(item);
		if (intersectSphereAABB(playerSphere, item.userData.aabb)) {
			item.userData.picked = true;
			scene.remove(item);
			itemCount += 1;
			localStorage.setItem("escape3d_itemCount", String(itemCount));
		}
	}
}

function updateGameUI() {
	// Actualizar timer
	const elapsed = (Date.now() - gameStartTime) / 1000;
	const minutes = Math.floor(elapsed / 60);
	const seconds = Math.floor(elapsed % 60);
	const timerEl = document.getElementById('timer');
	if (timerEl) {
		timerEl.textContent = `⏱️ ${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
	}

	// Actualizar contador de ítems
	const itemsEl = document.getElementById('items');
	if (itemsEl) {
		itemsEl.textContent = `🎒 Items: ${itemCount}`;
	}
}

// Resize handler
window.addEventListener("resize", () => {
	if (camera && renderer) {
		camera.aspect = window.innerWidth / window.innerHeight;
		camera.updateProjectionMatrix();
		renderer.setSize(window.innerWidth, window.innerHeight);
	}
});

// Exportar funciones para el ScreenManager
window.initializeGame = initializeGame;
window.stopGameLoop = stopGameLoop;
window.restartGame = () => {
	if (player) {
		player.position.set(-15, playerRadius, -15);
		yaw = 0;
		pitch = 0;
		itemCount = 0;
		gameStartTime = Date.now();
		
		// Recrear ítems
		items.forEach(item => {
			if (item.parent) item.parent.remove(item);
		});
		createItems();
	}
};