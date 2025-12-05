// id display にキャンバスを取得して、Three.jsのレンダラーを設定する
import * as THREE from "three";

// シーンを作成
const scene = new THREE.Scene();

// カメラを作成
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.z = 5;

// レンダラーを作成
// 既存の canvas#display を使う。存在しなければ作成して body に追加する
let displayElement = document.getElementById("display") as HTMLCanvasElement | null;
if (!displayElement) {
  displayElement = document.createElement("canvas");
  displayElement.id = "display";
  document.body.appendChild(displayElement);
}

const renderer = new THREE.WebGLRenderer({ canvas: displayElement });
// devicePixelRatio を反映してシャープに描画
renderer.setPixelRatio(window.devicePixelRatio || 1);
// setSize の 3rd 引数を true にすると DOM の style.width/height も更新される
renderer.setSize(window.innerWidth, window.innerHeight, true);
// 明示的に表示スタイルを設定しておく
renderer.domElement.style.display = "block";
// ウィンドウリサイズ対応
window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight, true);
});

let particles: {
  geometry: THREE.BufferGeometry;
  material: THREE.ShaderMaterial;
  points: THREE.Points | null;
} | null = null;

const vertexShader = `
  uniform float uSize;
  uniform vec2 uResolution;
  void main() {
    vec4 modelPosition = modelMatrix * vec4(position, 1.0);
    vec4 viewPosition = viewMatrix * modelPosition;
    vec4 projectedPosition = projectionMatrix * viewPosition;
    gl_Position = projectedPosition;
    gl_PointSize = uSize * (300.0 / -viewPosition.z);
    gl_PointSize *= (uResolution.y / 800.0);
  }
`;

const fragmentShader = `
  precision mediump float;
  void main() {
    float distanceToCenter = length(gl_PointCoord - vec2(0.5));
    if (distanceToCenter > 0.5) {
      discard;
    }
    gl_FragColor = vec4(1.0, 1.0, 1.0, 1.0);
  }
`;

// パーティクルの初期化
if (!particles) {
  particles = {
    geometry: new THREE.BufferGeometry(),
    material: new THREE.ShaderMaterial({
      vertexShader: vertexShader,
      fragmentShader: fragmentShader,
      // three.js の一般的な uniforms 形式: { name: { value: ... } }
      uniforms: {
        uSize: { value: 0.25 },
        uResolution: {
          value: new THREE.Vector2(
            window.innerWidth * (window.devicePixelRatio || 1),
            window.innerHeight * (window.devicePixelRatio || 1)
          ),
        },
      },
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
    }),
    points: null,
  };

  // Geometry
  particles.geometry = new THREE.BufferGeometry();

  // Points
  particles.points = new THREE.Points(particles.geometry, particles.material);
  scene.add(particles.points);

  // パーティクルの位置データを生成
  const particleCount = 1000;
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3 + 0] = (Math.random() - 0.5) * 10; // x
    positions[i * 3 + 1] = (Math.random() - 0.5) * 10; // y
    positions[i * 3 + 2] = (Math.random() - 0.5) * 10; // z
  }
  particles.geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
}

// レンダリングループにパーティクルの更新を追加
function animate() {
  requestAnimationFrame(animate);

  // パーティクルの更新処理（例: 回転）
  if (particles && particles.points) {
    particles.points.rotation.y += 0.001;
  }

  renderer.render(scene, camera);
}

animate();
