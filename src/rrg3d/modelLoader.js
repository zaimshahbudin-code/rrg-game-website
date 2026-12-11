import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

// Plug-and-play Blender .glb model registry.
// To use a custom Blender model:
// 1. Export as .glb (Y-up, Draco compression recommended) into public/assets/rrgs/models/<file>
// 2. Add the slot key below to ENABLED_BLENDER_MODELS (e.g. ['bukit-kristal', 'waterfall'])
// The 3D board will automatically swap the procedural miniature with your Blender model!
export const ENABLED_BLENDER_MODELS = [];

export const BLENDER_MODEL_SLOTS = {
  'bukit-kristal': { file: 'bukit-kristal.glb', gx: 0, gy: 0.32, targetSize: 3.6, rotY: 0 },
  waterfall: { file: 'waterfall.glb', gx: -5.8, gy: -6.2, targetSize: 4.8, rotY: 0 },
  barn: { file: 'barn.glb', gx: -4.9, gy: 7.5, targetSize: 2.8, rotY: 0.26 },
  lighthouse: { file: 'lighthouse.glb', gx: 14.0, gy: 9.2, targetSize: 4.4, rotY: 0 },
  police: { file: 'police.glb', gx: 4.7, gy: 1.5, targetSize: 2.7, rotY: 0 },
  clinic: { file: 'clinic.glb', gx: 9.3, gy: -3.4, targetSize: 2.1, rotY: 0 },
  'fire-station': { file: 'fire-station.glb', gx: -2.2, gy: -10.2, targetSize: 2.3, rotY: 0 },
  bridge: { file: 'bridge.glb', gx: 7.5, gy: 11.1, targetSize: 3.2, rotY: -0.12 },
  yacht: { file: 'yacht.glb', gx: -12.5, gy: 11.2, targetSize: 2.8, rotY: 0.22 },
  trawler: { file: 'trawler.glb', gx: 7.6, gy: 14.0, targetSize: 3.1, rotY: -0.05 },
};

let sharedLoader = null;
function getGltfLoader() {
  if (sharedLoader) return sharedLoader;
  const loader = new GLTFLoader();
  const draco = new DRACOLoader();
  draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
  loader.setDRACOLoader(draco);
  sharedLoader = loader;
  return loader;
}

export function normalizeLoadedModel(model, targetSize = 3.0) {
  const wrapper = new THREE.Group();
  wrapper.add(model);

  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const scale = targetSize / maxDim;
  model.scale.multiplyScalar(scale);

  // Recompute bounds after scaling and seat bottom-center cleanly at (0, 0, 0)
  const scaledBox = new THREE.Box3().setFromObject(model);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);
  model.position.x -= scaledCenter.x;
  model.position.z -= scaledCenter.z;
  model.position.y -= scaledBox.min.y;

  wrapper.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      if (child.material && 'envMapIntensity' in child.material) {
        child.material.envMapIntensity = 1.15;
      }
    }
  });

  return wrapper;
}

export async function loadOptionalBlenderModels(scene, proceduralSlotGroups = {}, basePath = '/assets/rrgs/models/') {
  if (!ENABLED_BLENDER_MODELS.length) return [];
  const loader = getGltfLoader();
  const loaded = [];

  await Promise.all(
    ENABLED_BLENDER_MODELS.map(async (slotKey) => {
      const spec = BLENDER_MODEL_SLOTS[slotKey];
      if (!spec) return;
      try {
        const gltf = await loader.loadAsync(`${basePath}${spec.file}`);
        const normalized = normalizeLoadedModel(gltf.scene, spec.targetSize);
        normalized.position.set(spec.gx, 0.01, -spec.gy);
        normalized.rotation.y = spec.rotY || 0;
        scene.add(normalized);
        loaded.push(normalized);

        // Hide the procedural placeholder once the custom Blender .glb has landed
        const placeholder = proceduralSlotGroups[slotKey];
        if (placeholder) {
          placeholder.visible = false;
        }
      } catch (err) {
        console.warn(`[RRG 3D] Optional Blender model '${spec.file}' could not be loaded; using procedural miniature.`, err);
      }
    })
  );

  return loaded;
}
