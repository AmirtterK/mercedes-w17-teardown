// Studio stage for the Mercedes-AMG F1 W17 teardown: pale architectural studio backdrop,
// calibrated overhead/side softboxes for liquid silver and satin carbon, soft VSM shadow floor at y=0,
// and GTAO post-processing.
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {Pass} from 'three/addons/postprocessing/Pass.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {buildW17} from './car.js';

const V3 = THREE.Vector3;
export const BG = {top: '#f4f5f7', mid: '#eaecf0', low: '#dfe2e7'};

export async function createW17Stage({canvas, look = {}}) {
  const lo = !!look.lo;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance',
  });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = lo ? THREE.BasicShadowMap : THREE.VSMShadowMap;

  const scene = new THREE.Scene();
  {
    const c = document.createElement('canvas');
    c.width = 4;
    c.height = 512;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, BG.top);
    gr.addColorStop(0.58, BG.mid);
    gr.addColorStop(1, BG.low);
    g.fillStyle = gr;
    g.fillRect(0, 0, 4, 512);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    scene.background = tex;
  }

  const camera = new THREE.PerspectiveCamera(26, 16 / 9, 0.04, 60);
  const composer = new EffectComposer(
    renderer,
    new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: lo ? 0 : 8}),
  );
  composer.addPass(new RenderPass(scene, camera));

  const gtao = new GTAOPass(scene, camera, 4, 4);
  gtao.output = GTAOPass.OUTPUT.Default;
  gtao.blendIntensity = look.ao ?? 0.65;
  gtao.updateGtaoMaterial({
    radius: 0.14,
    distanceExponent: 1.4,
    thickness: 0.6,
    scale: 1.0,
    samples: 16,
    distanceFallOff: 1.0,
    screenSpaceRadius: false,
  });
  gtao.updatePdMaterial({lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16});

  class Toggle extends Pass {
    constructor(fn) {
      super();
      this.needsSwap = false;
      this.fn = fn;
    }
    render() {
      this.fn();
    }
  }
  const aoSkip = (on) => {
    shade.visible = on;
  };
  composer.addPass(new Toggle(() => aoSkip(false)));
  composer.addPass(gtao);
  composer.addPass(new Toggle(() => aoSkip(true)));
  if (lo) gtao.enabled = false;
  composer.addPass(new OutputPass());

  // Studio environment softboxes for liquid silver & carbon clearcoat highlights
  if (!lo) {
    const env = new THREE.Scene();
    env.background = new THREE.Color('#dcdfe4');
    const box = (w, h, pos, k) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({color: new THREE.Color(1, 1, 1).multiplyScalar(k), side: THREE.DoubleSide}),
      );
      m.position.copy(pos);
      m.lookAt(0, 0, 0);
      env.add(m);
    };
    box(16, 16, new V3(0, 14, 2), 2.4);
    box(4, 16, new V3(-12, 4, 5), 2.8);
    box(4, 16, new V3(12, 4, -5), 2.1);
    box(18, 3, new V3(0, 2.5, 14), 1.6);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(env, 0.025).texture;
    scene.environmentIntensity = 0.85;
    pm.dispose();
  }

  const sun = new THREE.DirectionalLight('#ffffff', 2.25);
  sun.position.set(-2.4, 5.8, 3.2);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {left: -3.5, right: 3.5, top: 3.5, bottom: -3.5, near: 0.5, far: 18});
  sun.shadow.mapSize.set(lo ? 2048 : 4096, lo ? 2048 : 4096);
  sun.shadow.radius = 12;
  sun.shadow.blurSamples = 20;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.004;
  scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight('#ffffff', '#ced2d9', lo ? 2.1 : 0.75));

  // Shadow-only studio floor at y=0 (tyres rest at y=0)
  const FLOOR_Y = 0;
  const shade = new THREE.Mesh(
    new THREE.PlaneGeometry(32, 32),
    new THREE.ShadowMaterial({
      color: '#5a616b',
      opacity: 0.28,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -8,
    }),
  );
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = FLOOR_Y;
  shade.receiveShadow = true;
  scene.add(shade);

  // Subtle architectural studio reference grid lines on floor (faint technical scale)
  const grid = new THREE.GridHelper(12, 24, '#cfd3da', '#dfe3e8');
  grid.position.y = 0.001;
  grid.material.transparent = true;
  grid.material.opacity = 0.45;
  scene.add(grid);

  const car = await buildW17(look.car);
  scene.add(car.root);

  // Engine hardware gets its own darker, higher-contrast reflection environment: bright strip lights against
  // near-black flags is what makes brushed alloy, polished steel and clearcoated carbon read as real metal.
  if (!lo && car.setEngineEnv) {
    const envE = new THREE.Scene();
    envE.background = new THREE.Color('#23272e');
    const panel = (w, h, pos, k, tint = '#ffffff') => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({color: new THREE.Color(tint).multiplyScalar(k), side: THREE.DoubleSide}),
      );
      m.position.copy(pos);
      m.lookAt(0, 0, 0);
      envE.add(m);
    };
    panel(14, 14, new V3(0, 13, 3), 3.4); // overhead softbox
    panel(2.6, 15, new V3(-10, 3, 6), 4.6); // left strip
    panel(2.6, 15, new V3(10, 3, -6), 3.6); // right strip
    panel(16, 2, new V3(0, 1.5, 12), 2.4); // low front strip
    panel(8, 8, new V3(0, 2, -13), 1.4, '#cfe9e6'); // faint teal-tinted rear fill (Petronas)
    panel(30, 30, new V3(0, -6, 0), 0.5, '#9aa0a8'); // floor bounce
    const pmE = new THREE.PMREMGenerator(renderer);
    car.setEngineEnv(pmE.fromScene(envE, 0.03).texture);
    pmE.dispose();
  }

  const size = {w: 1600, h: 900};
  const resize = (w, h, pr) => {
    size.w = w;
    size.h = h;
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    composer.setPixelRatio(pr);
    composer.setSize(w, h);
    const aspect = w / Math.max(1, h);
    camera.aspect = aspect;
    // Widen vertical FOV slightly on narrow/portrait screens so the 5.4m car stays framed without clipping
    camera.fov = aspect < 1 ? 38 : aspect < 1.4 ? 31 : 26;
    camera.updateProjectionMatrix();
  };

  const frame = (th, cam, ops = {}) => {
    car.update(th, ops);
    const {tx, ty, tz, az, el, d} = cam;
    camera.position.set(
      tx + d * Math.cos(el) * Math.sin(az),
      ty + d * Math.sin(el),
      tz + d * Math.cos(el) * Math.cos(az),
    );
    camera.lookAt(tx, ty, tz);
    camera.setViewOffset(size.w, size.h, -(cam.sx ?? 0), -(cam.sy ?? 0), size.w, size.h);
    camera.updateMatrixWorld();
    composer.render();
  };

  const pv = new V3();
  const project = (x, y, z) => {
    pv.set(x, y, z).project(camera);
    if (pv.z > 1) return null;
    return [(pv.x * 0.5 + 0.5) * size.w, (-pv.y * 0.5 + 0.5) * size.h];
  };

  const setQuality = ({samples, ao, shadow}) => {
    if (samples !== undefined) {
      for (const t of [composer.renderTarget1, composer.renderTarget2]) {
        t.samples = samples;
        t.dispose();
      }
    }
    if (ao !== undefined) gtao.enabled = ao;
    if (shadow !== undefined) {
      sun.shadow.mapSize.set(shadow, shadow);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
  };

  return {renderer, scene, camera, car, composer, gtao, sun, resize, frame, project, size, setQuality};
}
