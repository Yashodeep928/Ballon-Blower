import * as THREE from "three";
    let air = 0;
    let pressure = 0;
    let blowing = false;
    let popped = false;
    let audioContext = null;
    let fillSound = null;

    const MAX_AIR = 100;
    const POP_PRESSURE = 96;

    const airFill = document.getElementById("airFill");
    const pressureFill = document.getElementById("pressureFill");
    const status = document.getElementById("status");
    const blowBtn = document.getElementById("blowBtn");
    const restartBtn = document.getElementById("restartBtn");

const canvas = document.getElementById("game");

const scene = new THREE.Scene();

scene.background = new THREE.Color(0x101827);

const camera = new THREE.PerspectiveCamera(48,window.innerWidth / window.innerHeight, 0.1,100);

camera.position.set(0, 2, 7.5);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({
 canvas: canvas,
  antialias: true
});

renderer.setSize(window.innerWidth,window.innerHeight);

renderer.setPixelRatio( Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;

const light = new THREE.DirectionalLight( 0xffffff,3);

light.position.set(3, 5, 5);

scene.add(light);

const geometry = new THREE.SphereGeometry(1,64,64);

const balloonMaterial = new THREE.MeshStandardMaterial({
  color: "red",
  roughness: 0.35,
  metalness: 0.05
});



const balloonGroup = new THREE.Group();
scene.add(balloonGroup);

const balloon = new THREE.Mesh(geometry,balloonMaterial);
balloon.castShadow = true;



balloonGroup.add(balloon);

 const knot = new THREE.Mesh(
      new THREE.ConeGeometry(0.16, 0.22, 20),
      balloonMaterial
    );

    knot.rotation.z = Math.PI;
    knot.position.y = -1.07;
    balloonGroup.add(knot);

     const points = [
      new THREE.Vector3(0, -1.15, 0),
      new THREE.Vector3(-0.08, -1.7, 0),
      new THREE.Vector3(0.08, -2.25, 0),
      new THREE.Vector3(-0.04, -2.8, 0)
    ];

    const stringGeometry = new THREE.BufferGeometry().setFromPoints(points);

    const string = new THREE.Line(
      stringGeometry,
      new THREE.LineBasicMaterial({ color: 0xe9e9e9 })
    );

    balloonGroup.add(string);


const pump = new THREE.Group();
    pump.position.set(2.4, -1.65, 0);
    scene.add(pump);

    const pumpBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.34, 1.5, 32),
      new THREE.MeshStandardMaterial({
        color: 0x3b82f6,
        roughness: 0.4
      })
    );

    pumpBody.castShadow = true;
    pump.add(pumpBody);

    const pumpHandle = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.18, 0.25),
      new THREE.MeshStandardMaterial({
        color: 0xd1d5db,
        roughness: 0.5
      })
    );

    pumpHandle.position.y = 1.05;
    pump.add(pumpHandle);

     const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 20),
      new THREE.MeshStandardMaterial({
        color: 0x273449,
        roughness: 0.9
      })
    );

    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -2.3;
    floor.receiveShadow = true;

    scene.add(floor);

    const ambient = new THREE.HemisphereLight(
      0xdbeafe,
      0x202020,
      1.8
    );

    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 4);
    keyLight.position.set(-3, 6, 4);
    keyLight.castShadow = true;
    scene.add(keyLight);

    const sideLight = new THREE.PointLight(0xff6b6b, 18, 10);
    sideLight.position.set(4, 2, 3);
    scene.add(sideLight);

const clock = new THREE.Clock();

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function getAudioContext() {
  if (!audioContext) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    audioContext = new AudioContext();
  }

  if (audioContext.state === "suspended") {
    audioContext.resume();
  }

  return audioContext;
}

function startFillSound() {
  if (fillSound) return;

  const context = getAudioContext();
  const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
  const samples = buffer.getChannelData(0);

  for (let i = 0; i < samples.length; i += 1) {
    samples[i] = Math.random() * 2 - 1;
  }

  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();

  source.buffer = buffer;
  source.loop = true;
  filter.type = "bandpass";
  filter.frequency.value = 1400;
  filter.Q.value = 0.7;
  gain.gain.setValueAtTime(0.0001, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.075, context.currentTime + 0.06);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(context.destination);
  source.start();

  fillSound = { source, gain };
}

function stopFillSound() {
  if (!fillSound || !audioContext) return;

  const sound = fillSound;
  const now = audioContext.currentTime;
  fillSound = null;

  sound.gain.gain.cancelScheduledValues(now);
  sound.gain.gain.setValueAtTime(Math.max(sound.gain.gain.value, 0.0001), now);
  sound.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
  sound.source.stop(now + 0.09);
}

function playPopSound() {
  const context = getAudioContext();
  const duration = 0.3;
  const buffer = context.createBuffer(
    1,
    Math.floor(context.sampleRate * duration),
    context.sampleRate
  );
  const samples = buffer.getChannelData(0);

  for (let i = 0; i < samples.length; i += 1) {
    const decay = 1 - i / samples.length;
    samples[i] = (Math.random() * 2 - 1) * decay * decay;
  }

  const burst = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();

  burst.buffer = buffer;
  filter.type = "highpass";
  filter.frequency.value = 350;
  gain.gain.setValueAtTime(0.55, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + duration);

  burst.connect(filter);
  filter.connect(gain);
  gain.connect(context.destination);
  burst.start();
}

function updateHud() {
  airFill.style.width = `${air}%`;
  pressureFill.style.width = `${pressure}%`;

  if (popped) {
    status.textContent = "POP! The balloon burst.";
  } else if (blowing) {
    status.textContent = pressure > 80
      ? "Careful — pressure is very high!"
      : "Blowing air...";
  } else if (air > 0) {
    status.textContent = "Air is escaping — hold the button!";
  } else {
    status.textContent = "Hold the button to blow air";
  }
}

function updateBalloon() {
  const size = 0.55 + (air / MAX_AIR) * 1.35;
  balloon.scale.set(size, size * 1.08, size);
  knot.position.y = -(size * 1.08 + 0.07);
  knot.scale.setScalar(0.75 + (air / MAX_AIR) * 0.45);
  balloonGroup.rotation.z = Math.sin(performance.now() * 0.0015) * 0.025;
}

function popBalloon() {
  popped = true;
  blowing = false;
  stopFillSound();
  playPopSound();
  balloon.visible = false;
  knot.visible = false;
  string.visible = false;
  blowBtn.classList.remove("active");
  blowBtn.disabled = true;
  blowBtn.textContent = "POPPED";
  restartBtn.style.display = "inline-block";
  updateHud();
}

function startBlowing(event) {
  if (popped) return;

  event.preventDefault();
  blowing = true;
  startFillSound();
  blowBtn.classList.add("active");

  if (event.pointerId !== undefined) {
    blowBtn.setPointerCapture(event.pointerId);
  }
}

function stopBlowing() {
  blowing = false;
  stopFillSound();
  blowBtn.classList.remove("active");
}

function restartGame() {
  air = 0;
  pressure = 0;
  blowing = false;
  popped = false;
  stopFillSound();
  balloon.visible = true;
  knot.visible = true;
  string.visible = true;
  blowBtn.disabled = false;
  blowBtn.textContent = "HOLD TO BLOW";
  blowBtn.classList.remove("active");
  restartBtn.style.display = "none";
  updateBalloon();
  updateHud();
}

blowBtn.addEventListener("pointerdown", startBlowing);
blowBtn.addEventListener("pointerup", stopBlowing);
blowBtn.addEventListener("pointercancel", stopBlowing);
blowBtn.addEventListener("lostpointercapture", stopBlowing);
restartBtn.addEventListener("click", restartGame);

window.addEventListener("blur", stopBlowing);
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

function animate() {

  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);

  if (!popped) {
    if (blowing) {
      air = clamp(air + 25 * delta, 0, MAX_AIR);
      pressure = clamp(pressure + 32 * delta, 0, 100);
      pumpHandle.position.y = 0.82 + Math.sin(performance.now() * 0.018) * 0.18;
    } else {
      air = clamp(air - 7 * delta, 0, MAX_AIR);
      pressure = clamp(pressure - 18 * delta, 0, 100);
      pressure = Math.min(pressure, air);
      pumpHandle.position.y += (1.05 - pumpHandle.position.y) * Math.min(delta * 8, 1);
    }

    updateBalloon();
    updateHud();

    if (pressure >= POP_PRESSURE) {
      popBalloon();
    }
  }

  renderer.render(scene,camera);

}

restartGame();
animate();
