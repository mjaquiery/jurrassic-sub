import * as THREE from 'three';
import { seabedY, WORLD_SIZE } from './logic';
import type { Region } from './regions';

export const WATER = 0x1f86b0;

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SNOW_COUNT = 500;
const SNOW_BOX = 36;
/** Light shafts ignore fog, so hide the ones further away than you could see anything else. */
const SHAFT_CULL = 130;
const shaftAt = new THREE.Vector3();

export class World {
  private root = new THREE.Group();
  private snow: THREE.Points;
  private snowBase = new Float32Array(SNOW_COUNT * 3);
  private shafts: THREE.Mesh[] = [];
  /** 3x3 copies of the sea-floor tile, kept centred on the sub so the floor never runs out. */
  private tiles = new THREE.Group();

  constructor(
    private scene: THREE.Scene,
    private region: Region,
  ) {
    const rand = rng(region.seed);
    scene.background = new THREE.Color(region.water);
    scene.fog = new THREE.FogExp2(region.water, region.fog);
    this.root.add(new THREE.HemisphereLight(0xcdf3ff, 0x6a7f6a, 2.4 * region.light));
    const sun = new THREE.DirectionalLight(0xffffff, 1.6 * region.light);
    sun.position.set(20, 60, 10);
    this.root.add(sun);
    scene.add(this.root);

    const tile = new THREE.Group();
    this.addSeabed(tile, rand);
    this.addRocks(tile, rand);
    this.addShafts(tile, rand);
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const copy = tile.clone();
        copy.position.set(i * WORLD_SIZE, 0, j * WORLD_SIZE);
        this.tiles.add(copy);
      }
    this.tiles.traverse((o) => o.userData.shaft && this.shafts.push(o as THREE.Mesh));
    this.root.add(this.tiles);

    const pos = new Float32Array(SNOW_COUNT * 3);
    for (let i = 0; i < this.snowBase.length; i++) this.snowBase[i] = rand() * SNOW_BOX * 2;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.snow = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ color: 0xe8fbff, size: 0.16, transparent: true, opacity: 0.55, depthWrite: false }),
    );
    this.snow.frustumCulled = false;
    this.root.add(this.snow);
  }

  dispose() {
    this.scene.remove(this.root);
    this.root.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      (m.material as THREE.Material | undefined)?.dispose();
    });
  }

  private addSeabed(scene: THREE.Object3D, rand: () => number) {
    const seg = 64;
    const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, seg, seg);
    geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position;
    const colors = new Float32Array(p.count * 3);
    const sand = new THREE.Color(this.region.sand);
    const mud = new THREE.Color(this.region.mud);
    const c = new THREE.Color();
    // Per-grid-point jitter, indexed modulo the grid so opposite edges of the tile match.
    const bump = Array.from({ length: seg * seg }, () => rand() - 0.5);
    const tint = Array.from({ length: seg * seg }, () => rand() - 0.5);
    const k = (Math.PI * 2) / WORLD_SIZE;
    const cell = (v: number) => Math.round((v / WORLD_SIZE + 0.5) * seg) % seg;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      const n = cell(x) * seg + cell(z);
      p.setY(i, seabedY(x, z) + bump[n] * 0.5);
      c.copy(sand).lerp(mud, 0.5 + 0.5 * Math.sin(x * 2 * k + z * 3 * k) + tint[n] * 0.2);
      colors.set([c.r, c.g, c.b], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    scene.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
  }

  private addRocks(scene: THREE.Object3D, rand: () => number) {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const rocks = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(1, 0),
      new THREE.MeshLambertMaterial({ color: 0x8793a0, flatShading: true }),
      110,
    );
    for (let i = 0; i < 110; i++) {
      const x = (rand() - 0.5) * WORLD_SIZE;
      const z = (rand() - 0.5) * WORLD_SIZE;
      const s = 0.8 + rand() * 2.5;
      q.setFromEuler(e.set(rand() * 3, rand() * 3, rand() * 3));
      rocks.setMatrixAt(i, m.compose(new THREE.Vector3(x, seabedY(x, z), z), q, new THREE.Vector3(s * 1.3, s * 0.8, s)));
    }
    scene.add(rocks);
  }

  private addShafts(scene: THREE.Object3D, rand: () => number) {
    const geo = new THREE.CylinderGeometry(14, 3, 90, 12, 1, true);
    const p = geo.attributes.position;
    const col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const k = Math.max(0, p.getY(i) / 90 + 0.5); // bright at the top, black (invisible when additive) below
      col.fill(k * k, i * 3, i * 3 + 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const material = new THREE.MeshBasicMaterial({
      vertexColors: true,
      color: 0xbfeeff,
      transparent: true,
      opacity: 0.06,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
    });
    for (let i = 0; i < 14; i++) {
      const s = new THREE.Mesh(geo, material);
      s.position.set((rand() - 0.5) * WORLD_SIZE, -5, (rand() - 0.5) * WORLD_SIZE);
      s.rotation.z = 0.25;
      s.userData.phase = rand() * 6;
      s.userData.shaft = true;
      scene.add(s);
    }
  }

  /** Advances the ambience and keeps the tiled sea floor under the camera. */
  update(cam: THREE.Vector3, t: number) {
    this.tiles.position.set(Math.round(cam.x / WORLD_SIZE) * WORLD_SIZE, 0, Math.round(cam.z / WORLD_SIZE) * WORLD_SIZE);
    for (const s of this.shafts) {
      s.rotation.x = Math.sin(t * 0.15 + s.userData.phase) * 0.08;
      s.getWorldPosition(shaftAt);
      s.visible = Math.hypot(shaftAt.x - cam.x, shaftAt.z - cam.z) < SHAFT_CULL;
    }
    const pos = this.snow.geometry.attributes.position as THREE.BufferAttribute;
    const L = SNOW_BOX * 2;
    const wrap = (v: number, c: number) => ((((v - c) % L) + L) % L) - SNOW_BOX + c;
    for (let i = 0; i < SNOW_COUNT; i++) {
      const b = i * 3;
      pos.setXYZ(
        i,
        wrap(this.snowBase[b] + Math.sin(t * 0.3 + i) * 0.5, cam.x),
        wrap(this.snowBase[b + 1] + t * 0.15, cam.y),
        wrap(this.snowBase[b + 2] + Math.cos(t * 0.25 + i) * 0.5, cam.z),
      );
    }
    pos.needsUpdate = true;
  }
}
