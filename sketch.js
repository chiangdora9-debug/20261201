let renderer;
let camera;

let viewSize = 42;
let targetViewSize = 42;
let pitchAngle = 35;
let targetPitchAngle = 35;
let yawAngle = Math.PI / 4;
let targetYawAngle = Math.PI / 4;

let prevMouseX = 0;
let prevMouseY = 0;
let downMouseX = 0;
let downMouseY = 0;
let isDraggingCamera = false;
let hasMouseMoved = false;
let lastTime = 0;

const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();

function isCustomizerOpen() {
  const overlay = document.getElementById('customizer-overlay');
  return overlay && !overlay.classList.contains('hidden');
}

function applyPlayerCustomization() {
  const nickname = document.getElementById('input-nickname').value.trim() || '淡水探險家';
  const shirtColor = document.getElementById('input-shirt').value;
  const hairColor = document.getElementById('input-hair').value;
  const hasHat = document.getElementById('input-hat').checked;
  const hasBackpack = document.getElementById('input-backpack').checked;
  const hasPet = document.getElementById('input-pet').checked;

  setupPlayerCharacter({
    nickname,
    shirtColor,
    hairColor,
    hasHat,
    hasBackpack,
    hasPet
  });
}

function setup() {
  const p5Canvas = createCanvas(windowWidth, windowHeight);
  p5Canvas.style('display', 'none');

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(windowWidth, windowHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  document.body.appendChild(renderer.domElement);

  camera = new THREE.PerspectiveCamera(45, windowWidth / windowHeight, 0.1, 500);

  initScene();
  applyPlayerCustomization();
  updateCameraPosition();

  document.getElementById('btn-confirm-player').addEventListener('click', () => {
    applyPlayerCustomization();
    document.getElementById('customizer-overlay').classList.add('hidden');
  });

  document.getElementById('btn-open-customizer').addEventListener('click', () => {
    document.getElementById('customizer-overlay').classList.remove('hidden');
  });

  lastTime = millis();
}

function updateCameraPosition() {
  const lookTarget = new THREE.Vector3(4, 2, 4);
  const pitchRad = radians(pitchAngle);
  const horizDist = Math.cos(pitchRad) * viewSize;
  const vertDist = Math.sin(pitchRad) * viewSize;
  const offsetX = Math.cos(yawAngle) * horizDist;
  const offsetZ = Math.sin(yawAngle) * horizDist;

  camera.position.set(
    lookTarget.x + offsetX,
    lookTarget.y + vertDist,
    lookTarget.z + offsetZ
  );
  camera.lookAt(lookTarget);
}

function draw() {
  const now = millis();
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;

  viewSize = lerp(viewSize, targetViewSize, 0.12);
  pitchAngle = lerp(pitchAngle, targetPitchAngle, 0.14);
  yawAngle = lerp(yawAngle, targetYawAngle, 0.14);

  updateCameraPosition();
  updateScene(dt);
  updatePlayer(dt);

  renderer.render(scene, camera);
}

function mouseMoved() {
  if (isCustomizerOpen()) return;
  if (!hasMouseMoved) {
    prevMouseX = mouseX;
    prevMouseY = mouseY;
    hasMouseMoved = true;
    return;
  }
  const dy = mouseY - prevMouseY;
  targetPitchAngle = constrain(targetPitchAngle - dy * 0.15, 15, 50);
  prevMouseX = mouseX;
  prevMouseY = mouseY;
}

function mousePressed(event) {
  if (isCustomizerOpen() || (event && event.target !== renderer.domElement)) return;

  prevMouseX = mouseX;
  prevMouseY = mouseY;
  downMouseX = mouseX;
  downMouseY = mouseY;
  isDraggingCamera = false;
  hasMouseMoved = true;
}

function mouseDragged(event) {
  if (isCustomizerOpen() || (event && event.target !== renderer.domElement)) return;

  if (dist(downMouseX, downMouseY, mouseX, mouseY) > 5) {
    isDraggingCamera = true;
  }

  if (mouseButton === LEFT && isDraggingCamera) {
    const dx = mouseX - prevMouseX;
    targetYawAngle -= dx * 0.008;
    const dy = mouseY - prevMouseY;
    targetPitchAngle = constrain(targetPitchAngle - dy * 0.15, 15, 50);
  }

  prevMouseX = mouseX;
  prevMouseY = mouseY;
}

function mouseReleased(event) {
  if (isCustomizerOpen() || (event && event.target !== renderer.domElement)) return;

  if (mouseButton === LEFT && !isDraggingCamera) {
    pointerNDC.x = (mouseX / windowWidth) * 2 - 1;
    pointerNDC.y = -(mouseY / windowHeight) * 2 + 1;

    raycaster.setFromCamera(pointerNDC, camera);

    const stampHits = raycaster.intersectObjects(stampClickableMeshes, false);
    if (stampHits.length > 0 && stampHits[0].object.userData.stampData) {
      const sData = stampHits[0].object.userData.stampData;
      setPlayerDestination(new THREE.Vector3(sData.x, 2, sData.z));
      isDraggingCamera = false;
      return;
    }

    const walkHits = raycaster.intersectObjects(walkableMeshes, false);
    if (walkHits.length > 0) {
      setPlayerDestination(walkHits[0].point);
    }
  }
  isDraggingCamera = false;
}

function mouseWheel(event) {
  if (isCustomizerOpen()) return;
  targetViewSize = constrain(targetViewSize + event.delta * 0.03, 18, 95);
  return false;
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  camera.aspect = windowWidth / windowHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(windowWidth, windowHeight);
}