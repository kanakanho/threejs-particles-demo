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
  uniform vec3 uColor;
  void main() {
    // gl_PointCoord は (0,0)〜(1,1) の点内座標
    float dist = length(gl_PointCoord - vec2(0.5));
    // 中心からの距離でアルファを滑らかに落とす（0.0 at center -> 0.5 at edge）
    float alpha = 1.0 - smoothstep(0.0, 0.15, dist);
    // 少しパワーを掛けて内側を強調（必要に応じて調整）
    alpha = pow(alpha, 2.0);
    gl_FragColor = vec4(uColor, alpha);
  }
`;

// パーティクルの初期化
if (!particles) {
  particles = {
    geometry: new THREE.BufferGeometry(),
    material: new THREE.ShaderMaterial({
      vertexShader: vertexShader,
      fragmentShader: fragmentShader,
      uniforms: {
        uSize: { value: 20.0 },
        uColor: { value: new THREE.Color(0xffffff) },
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

let millisecond = 0;

// レンダリングループにパーティクルの更新を追加
function animate() {
  requestAnimationFrame(animate);

  millisecond += Math.log(1.1) / 50;

  // パーティクルの更新処理（例: 回転）
  if (particles && particles.points) {
    particles.points.rotation.y += Math.sin(millisecond * 0.001) * Math.cos(millisecond * 0.001);
    particles.points.rotation.x += Math.sin(millisecond * 0.001 + Math.PI / 2) * Math.cos(millisecond * 0.001 + Math.PI / 2);
    particles.points.rotation.z += Math.sin(millisecond * 0.001 + Math.PI) * Math.cos(millisecond * 0.001 + Math.PI);
  }

  renderer.render(scene, camera);
}

animate();
