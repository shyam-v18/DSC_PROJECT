import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

/* =========================================================
   CONFIG
   ========================================================= */
const SEAT_W = 0.54;
const ROW_DEPTH = 0.92;
const TIER_RISE = 1.0;
const ROWS_PER_LAYER = 10;
const SCREEN_Z = -6.5;
const SCREEN_W = 19;
const SCREEN_H = 7.2;
const SCREEN_BOTTOM = 3.0; // ⬆ raised from 1.15
const SCREEN_CENTER = new THREE.Vector3(0, SCREEN_BOTTOM + SCREEN_H / 2, SCREEN_Z);
const OVERVIEW_POS = new THREE.Vector3(0, 25, 42);
const OVERVIEW_TARGET = new THREE.Vector3(0, 1.5, 10.5);
const LAYER_NAMES = ["Stalls", "Mezzanine", "Balcony"];
const BLOCK_NAMES = ["Left", "Center", "Right"];

const ROW_DEFS = [
  { id: "A", sections: [31], parts: [10, 11, 10], stretch: false },
  ...["B", "C", "D", "E", "F", "G", "H", "I"].map((id) => ({ id, sections: [9, 10, 9], parts: [9, 10, 9] })),
  { id: "J", sections: [10], parts: [0, 10, 0], wrapperShift: -22 },
  ...["K", "L", "M", "N", "O", "P", "Q", "R", "S", "T"].map((id) => ({ id, sections: [9, 10, 9], parts: [9, 10, 9] })),
  { id: "U", sections: [7, 10, 7], parts: [7, 10, 7] },
  ...["V", "W", "X", "Y", "Z"].map((id) => ({ id, sections: [9, 10, 9], parts: [9, 10, 9] })),
  ...["WW", "XX", "YY", "ZZ"].map((id) => ({ id, sections: [9, 10, 9], parts: [9, 10, 9] })),
].reverse();

const PX = SEAT_W / 24;
const PITCH_PX = 28;
const AISLES = [24, 52];

function buildRowLayouts() {
  return ROW_DEFS.map((def, index) => {
    const z = index * ROW_DEPTH;
    const baseY = Math.floor(index / ROWS_PER_LAYER) * TIER_RISE;
    const secW = def.sections.map((n) => n * PITCH_PX - 4);
    const last = def.sections.length - 1;
    let totalPx = secW.reduce((a, b) => a + b, 0);
    for (let i = 0; i < last; i++) totalPx += AISLES[Math.min(i, 1)];

    const partOf = [];
    def.parts.forEach((n, p) => {
      for (let k = 0; k < n; k++) partOf.push(p);
    });

    let cursor = -totalPx / 2 + (def.wrapperShift || 0);
    let counter = 1;
    const seats = [];

    def.sections.forEach((n, si) => {
      let off = 0;
      if (def.stretch !== false) {
        if (si === last) off = 8;
        else if (si === 0) off = -8;
      }
      for (let i = 0; i < n; i++) {
        seats.push({
          id: def.id + counter,
          block: partOf[counter - 1],
          x: (cursor + off + i * PITCH_PX + 12) * PX,
        });
        counter++;
      }
      cursor += secW[si] + (si < last ? AISLES[Math.min(si, 1)] : 0);
    });

    return { index, id: def.id, z, baseY, seats, width: totalPx * PX };
  });
}

const ROWS = buildRowLayouts();

/* =========================================================
   COMPONENT
   mode = "admin" → admin reserves/unreserves seats
   mode = "book"  → student/teacher books seats
                    (initialReserved seats are locked/unavailable)
   ========================================================= */
const SeatPicker3D = ({
  initialReserved = [],
  maxSelect = null,
  mode = "admin",
  onConfirm,
  onCancel,
  title = "Manage Seats",
}) => {
  const containerRef = useRef(null);
  const tooltipRef = useRef(null);
  const loaderLineRef = useRef(null);
  const loaderFillRef = useRef(null);

  const [viewMode, setViewMode] = useState("loading");
  const [partName, setPartName] = useState("");
  const [currentSeatId, setCurrentSeatId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [warn, setWarn] = useState(false);
  const [selectedCount, setSelectedCount] = useState(
    mode === "admin" ? initialReserved.length : 0
  );

  const propsRef = useRef({ initialReserved, maxSelect, onConfirm, onCancel, mode });
  propsRef.current = { initialReserved, maxSelect, onConfirm, onCancel, mode };

  const stateRef = useRef({
    selectedSeats: new Set(),
    lockedSeats: new Set(),
    currentPartKey: null,
    currentSeatId: null,
    hoveredPartKey: null,
    hoveredSeat: null,
    mode: "loading",
  });

  useEffect(() => {
    const container = containerRef.current;
    const state = stateRef.current;
    const pickerMode = propsRef.current.mode;

    state.selectedSeats = new Set();
    state.lockedSeats = new Set();

    if (pickerMode === "admin") {
      state.selectedSeats = new Set(propsRef.current.initialReserved);
    } else {
      state.lockedSeats = new Set(propsRef.current.initialReserved);
    }

    /* ---- renderer ---- */
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    /* ---- env map ---- */
    const seatEnv = (() => {
      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      const rt = pmrem.fromScene(new RoomEnvironment(), 0.04);
      pmrem.dispose();
      return rt.texture;
    })();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0d0708);
    scene.fog = new THREE.Fog(0x0d0708, 95, 210);

    const camera = new THREE.PerspectiveCamera(
      50,
      container.clientWidth / container.clientHeight,
      0.1,
      400
    );

    scene.add(new THREE.HemisphereLight(0xffe8d6, 0x1a0a0c, 0.9));
    const keyLight = new THREE.DirectionalLight(0xffe4d1, 1.15);
    keyLight.position.set(-10, 26, 20);
    scene.add(keyLight);
    const screenGlow = new THREE.PointLight(0x8ec9ff, 280, 60, 2);
    screenGlow.position.set(0, SCREEN_BOTTOM + SCREEN_H / 2, SCREEN_Z + 1.5);
    scene.add(screenGlow);

    /* ---- floor ---- */
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 200),
      new THREE.MeshStandardMaterial({ color: 0x0f0809, roughness: 1 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, -0.05, 20);
    scene.add(floor);

    /* ---- screen ---- */
    function makeScreenTexture() {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 256;
      const ctx = c.getContext("2d");
      const g = ctx.createRadialGradient(256, 150, 30, 256, 128, 320);
      g.addColorStop(0.0, "#ffffff");
      g.addColorStop(0.35, "#d5ecff");
      g.addColorStop(0.72, "#5f9fd8");
      g.addColorStop(1.0, "#183a5e");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 256);
      ctx.globalAlpha = 0.06;
      ctx.fillStyle = "#000";
      for (let y = 0; y < 256; y += 4) ctx.fillRect(0, y, 512, 1);
      ctx.globalAlpha = 1;
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(SCREEN_W, SCREEN_H),
      new THREE.MeshBasicMaterial({ map: makeScreenTexture() })
    );
    screen.position.set(0, SCREEN_BOTTOM + SCREEN_H / 2, SCREEN_Z);
    scene.add(screen);

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(SCREEN_W + 0.7, SCREEN_H + 0.7, 0.35),
      new THREE.MeshStandardMaterial({ color: 0x0d0808, roughness: 0.9 })
    );
    frame.position.set(0, SCREEN_BOTTOM + SCREEN_H / 2, SCREEN_Z - 0.22);
    scene.add(frame);

    /* ---- platforms ---- */
    let maxW = 0;
    ROWS.forEach((r) => {
      maxW = Math.max(maxW, r.width);
    });
    const platformMat = new THREE.MeshStandardMaterial({
      color: 0x1a1012,
      roughness: 0.95,
      metalness: 0.04,
    });
    for (let L = 0; L < 3; L++) {
      const layerRows = ROWS.filter((r) => Math.floor(r.index / ROWS_PER_LAYER) === L);
      if (!layerRows.length) continue;
      const z0 = layerRows[0].z - 0.62;
      const z1 = layerRows[layerRows.length - 1].z + 0.68;
      const topY = L * TIER_RISE;
      const h = Math.max(topY, 0.08);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(maxW + 2.4, h, z1 - z0), platformMat);
      mesh.position.set(0, topY - h / 2, (z0 + z1) / 2);
      scene.add(mesh);
    }

    /* ---- walls ---- */
    (function buildWalls() {
      const WALL_X = 13.5, WALL_Z0 = -8.5, WALL_Z1 = 30, WALL_Y0 = -0.5, WALL_Y1 = 12;
      const WALL_H = WALL_Y1 - WALL_Y0, WALL_D = WALL_Z1 - WALL_Z0;
      const WALL_MIDZ = (WALL_Z0 + WALL_Z1) / 2, WALL_MIDY = (WALL_Y0 + WALL_Y1) / 2;
      const wallMat = new THREE.MeshStandardMaterial({ color: 0x150c0e, roughness: 0.95, metalness: 0.05 });
      const panelMat = new THREE.MeshStandardMaterial({ color: 0x1f1416, roughness: 0.85, metalness: 0.12 });
      const sconceMat = new THREE.MeshBasicMaterial({ color: 0xffd08a });
      const coveMat = new THREE.MeshBasicMaterial({ color: 0xc98a3a });
      const RIB_COUNT = 16, RIB_SPACING = WALL_D / RIB_COUNT;
      const ribGeo = new THREE.BoxGeometry(0.22, WALL_H * 0.82, 0.1);
      const sconceGeo = new THREE.SphereGeometry(0.07, 12, 8);
      const coveGeo = new THREE.BoxGeometry(0.18, 0.06, WALL_D * 0.95);
      for (const side of [-1, 1]) {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(0.4, WALL_H, WALL_D), wallMat);
        wall.position.set(side * WALL_X, WALL_MIDY, WALL_MIDZ);
        scene.add(wall);
        for (let i = 0; i < RIB_COUNT; i++) {
          const rib = new THREE.Mesh(ribGeo, panelMat);
          rib.position.set(side * (WALL_X - 0.3), WALL_MIDY, WALL_Z0 + RIB_SPACING * (i + 0.5));
          scene.add(rib);
        }
        for (let i = 0; i < 6; i++) {
          const sconce = new THREE.Mesh(sconceGeo, sconceMat);
          sconce.position.set(side * (WALL_X - 0.42), 5.5, WALL_Z0 + (WALL_D * (i + 0.5)) / 6);
          scene.add(sconce);
        }
        const cove = new THREE.Mesh(coveGeo, coveMat);
        cove.position.set(side * (WALL_X - 0.3), WALL_Y1 - 0.8, WALL_MIDZ);
        scene.add(cove);
      }
      const frontWall = new THREE.Mesh(new THREE.BoxGeometry(WALL_X * 2 + 0.8, WALL_H, 0.4), wallMat);
      frontWall.position.set(0, WALL_MIDY, WALL_Z0);
      scene.add(frontWall);
    })();

    /* ---- aisle lights ---- */
    (function buildAisleLights() {
      const lightMat = new THREE.MeshBasicMaterial({ color: 0xffc884 });
      const stripGeo = new THREE.BoxGeometry(0.08, 0.02, 0.34);
      ROWS.forEach((row) => {
        const blocks = {};
        row.seats.forEach((s) => {
          if (!blocks[s.block]) blocks[s.block] = [];
          blocks[s.block].push(s);
        });
        const keys = Object.keys(blocks).map(Number).sort((a, b) => a - b);
        for (let i = 0; i < keys.length - 1; i++) {
          const left = blocks[keys[i]], right = blocks[keys[i + 1]];
          const leftMax = Math.max(...left.map((s) => s.x));
          const rightMin = Math.min(...right.map((s) => s.x));
          const strip = new THREE.Mesh(stripGeo, lightMat);
          strip.position.set((leftMax + rightMin) / 2, row.baseY + 0.03, row.z);
          scene.add(strip);
        }
      });
    })();

    /* ---- projector beam ---- */
    (function buildProjectorBeam() {
      const projectorPos = new THREE.Vector3(0, 10.5, 29.5); // ⬆ raised from 8.5
      const dirVec = projectorPos.clone().sub(SCREEN_CENTER);
      const beamLen = dirVec.length();
      const dir = dirVec.normalize();
      const beam = new THREE.Mesh(
        new THREE.ConeGeometry(5.0, beamLen, 32, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0x9fd0ff, transparent: true, opacity: 0.05,
          blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false,
        })
      );
      beam.position.copy(projectorPos.clone().add(SCREEN_CENTER).multiplyScalar(0.5));
      beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      scene.add(beam);
      const housing = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 0.4, 0.8),
        new THREE.MeshStandardMaterial({ color: 0x0d0808, roughness: 0.9 })
      );
      housing.position.copy(projectorPos);
      scene.add(housing);
      const lens = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 12, 8),
        new THREE.MeshBasicMaterial({ color: 0xbfe4ff })
      );
      lens.position.copy(projectorPos).add(dir.clone().multiplyScalar(-0.45));
      scene.add(lens);
    })();

    /* ---- dust ---- */
    const dust = (() => {
      const count = 320;
      const geo = new THREE.BufferGeometry();
      const positions = new Float32Array(count * 3);
      const speeds = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 26;
        positions[i * 3 + 1] = Math.random() * 10.5;
        positions[i * 3 + 2] = Math.random() * 38 - 8;
        speeds[i] = 0.002 + Math.random() * 0.006;
      }
      geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.PointsMaterial({
        color: 0xf0d0b0, size: 0.045, sizeAttenuation: true, transparent: true,
        opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false,
      });
      const pts = new THREE.Points(geo, mat);
      pts.userData.speeds = speeds;
      scene.add(pts);
      return pts;
    })();

    /* ---- screen halo ---- */
    const halo = new THREE.Mesh(
      new THREE.PlaneGeometry(SCREEN_W * 1.45, SCREEN_H * 1.45),
      new THREE.MeshBasicMaterial({
        color: 0x8ec9ff, transparent: true, opacity: 0.15,
        blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    halo.position.set(0, SCREEN_BOTTOM + SCREEN_H / 2, SCREEN_Z - 0.35);
    scene.add(halo);

    /* ---- seat geometry ---- */
    const seatGeo = (() => {
      const FABRIC = new THREE.Color(1, 1, 1);
      const DARK = new THREE.Color(0.05, 0.05, 0.055);
      const pieces = [];
      function addPiece(geo, color) {
        const count = geo.attributes.position.count;
        const arr = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
          arr[i * 3] = color.r;
          arr[i * 3 + 1] = color.g;
          arr[i * 3 + 2] = color.b;
        }
        geo.setAttribute("color", new THREE.BufferAttribute(arr, 3));
        pieces.push(geo);
      }
      const cushion = new RoundedBoxGeometry(0.5, 0.16, 0.5, 3, 0.075);
      cushion.translate(0, 0.42, 0.02);
      addPiece(cushion, FABRIC);
      const back = new RoundedBoxGeometry(0.5, 0.52, 0.16, 3, 0.075);
      back.rotateX(0.12);
      back.translate(0, 0.74, 0.2);
      addPiece(back, FABRIC);
      const base = new RoundedBoxGeometry(0.3, 0.34, 0.3, 2, 0.075);
      base.translate(0, 0.17, 0.02);
      addPiece(base, DARK);
      const armL = new RoundedBoxGeometry(0.07, 0.1, 0.44, 2, 0.035);
      armL.translate(-0.235, 0.58, 0.02);
      addPiece(armL, DARK);
      const armR = new RoundedBoxGeometry(0.07, 0.1, 0.44, 2, 0.035);
      armR.translate(0.235, 0.58, 0.02);
      addPiece(armR, DARK);
      const merged = mergeGeometries(pieces, false);
      merged.deleteAttribute("normal");
      merged.deleteAttribute("uv");
      const smooth = mergeVertices(merged, 0.0005);
      smooth.computeVertexNormals();
      return smooth;
    })();

    /* ---- materials ---- */
    const matAvailable = new THREE.MeshPhysicalMaterial({
      color: 0xc62828, vertexColors: true, roughness: 0.42, metalness: 0.06,
      clearcoat: 0.9, clearcoatRoughness: 0.2, envMap: seatEnv, envMapIntensity: 0.65,
    });
    const matReserved = new THREE.MeshPhysicalMaterial({
      color: 0xffb300, vertexColors: true, roughness: 0.34, metalness: 0.28,
      clearcoat: 1.0, clearcoatRoughness: 0.14, emissive: 0xffa000,
      emissiveIntensity: 0.5, envMap: seatEnv, envMapIntensity: 0.95,
    });
    const matHover = new THREE.MeshPhysicalMaterial({
      color: 0xff7a5c, vertexColors: true, roughness: 0.3, metalness: 0.08,
      clearcoat: 1.0, clearcoatRoughness: 0.12, emissive: 0xff5a3c,
      emissiveIntensity: 0.45, envMap: seatEnv, envMapIntensity: 0.9,
    });
    const matUnavailable = new THREE.MeshPhysicalMaterial({
      color: 0x404048, vertexColors: true, roughness: 0.6, metalness: 0.1,
      clearcoat: 0.4, clearcoatRoughness: 0.35, envMap: seatEnv, envMapIntensity: 0.35,
    });

    /* ---- parts ---- */
    const parts = new Map();
    for (let L = 0; L < 3; L++) {
      for (let B = 0; B < 3; B++) {
        parts.set(`${L}-${B}`, {
          key: `${L}-${B}`, layer: L, block: B,
          seats: [], outline: null, hitPlane: null, bounds: null,
        });
      }
    }
    for (let L = 0; L < 3; L++) {
      for (let B = 0; B < 3; B++) {
        const part = parts.get(`${L}-${B}`);
        let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
        ROWS.filter((r) => Math.floor(r.index / ROWS_PER_LAYER) === L).forEach((row) => {
          row.seats.filter((s) => s.block === B).forEach((s) => {
            minX = Math.min(minX, s.x - SEAT_W / 2);
            maxX = Math.max(maxX, s.x + SEAT_W / 2);
            minZ = Math.min(minZ, row.z - ROW_DEPTH / 2);
            maxZ = Math.max(maxZ, row.z + ROW_DEPTH / 2);
          });
        });
        part.bounds = { minX, maxX, minZ, maxZ };
      }
    }
    const partNameFor = (key) => {
      const p = parts.get(key);
      if (!p) return "—";
      return LAYER_NAMES[p.layer] + " · " + BLOCK_NAMES[p.block];
    };

    /* ---- scene state ---- */
    const seatMeshes = [];
    const meshById = new Map();
    const partHitPlanes = [];
    const selectedMeshes = new Map();
    const spawningSeats = [];
    let flight = null;
    let hoveredSeat = null;
    const camPos = OVERVIEW_POS.clone();
    const camTarget = OVERVIEW_TARGET.clone();
    let ptrX = 0, ptrY = 0, ptrTX = 0, ptrTY = 0;
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let animationId;
    let disposed = false;

    /* ---- build ---- */
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

    function buildChunk(layer, block) {
      const key = `${layer}-${block}`;
      const part = parts.get(key);
      ROWS.filter((r) => Math.floor(r.index / ROWS_PER_LAYER) === layer).forEach((row) => {
        row.seats.filter((s) => s.block === block).forEach((seat) => {
          const isLocked = state.lockedSeats.has(seat.id);
          const isSelected = state.selectedSeats.has(seat.id);
          let material;
          if (isLocked) material = matUnavailable;
          else if (isSelected) material = matReserved;
          else material = matAvailable;

          const mesh = new THREE.Mesh(seatGeo, material);
          mesh.position.set(seat.x, row.baseY, row.z);
          mesh.userData = {
            seatId: seat.id, partKey: key, selected: isSelected, locked: isLocked,
            spawnTime: performance.now(),
            seat: { x: seat.x, z: row.z, baseY: row.baseY },
          };
          mesh.scale.setScalar(0.01);
          scene.add(mesh);
          seatMeshes.push(mesh);
          meshById.set(seat.id, mesh);
          spawningSeats.push(mesh);
          part.seats.push(mesh);
          if (isSelected) selectedMeshes.set(seat.id, mesh);
        });
      });

      const { minX, maxX, minZ, maxZ } = part.bounds;
      const padW = maxX - minX + 0.3;
      const padD = maxZ - minZ + 0.3;
      const cx = (minX + maxX) / 2;
      const cz = (minZ + maxZ) / 2;
      const floorY = layer * TIER_RISE + 0.005;

      const outlinePts = [
        new THREE.Vector3(-padW / 2, 0, -padD / 2),
        new THREE.Vector3(padW / 2, 0, -padD / 2),
        new THREE.Vector3(padW / 2, 0, padD / 2),
        new THREE.Vector3(-padW / 2, 0, padD / 2),
      ];
      const outlineGeo = new THREE.BufferGeometry().setFromPoints(outlinePts);
      const outlineMat = new THREE.LineBasicMaterial({ color: 0x6a4030, transparent: true, opacity: 0.42 });
      const outline = new THREE.LineLoop(outlineGeo, outlineMat);
      outline.position.set(cx, floorY, cz);
      scene.add(outline);
      part.outline = outline;

      const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
      const hitPlane = new THREE.Mesh(new THREE.PlaneGeometry(padW, padD), hitMat);
      hitPlane.rotation.x = -Math.PI / 2;
      hitPlane.position.set(cx, floorY + 0.006, cz);
      hitPlane.userData = { partKey: key };
      scene.add(hitPlane);
      partHitPlanes.push(hitPlane);
      part.hitPlane = hitPlane;
    }

    async function buildAuditorium() {
      let step = 0;
      const totalSteps = 9;
      for (let L = 0; L < 3; L++) {
        for (let B = 0; B < 3; B++) {
          if (disposed) return;
          buildChunk(L, B);
          step++;
          if (loaderLineRef.current) {
            loaderLineRef.current.textContent = `${LAYER_NAMES[L]} · Layer ${L + 1}/3 · Block ${B + 1}/3`;
          }
          if (loaderFillRef.current) {
            loaderFillRef.current.style.width = Math.round((step / totalSteps) * 100) + "%";
          }
          await sleep(85);
        }
      }
      if (disposed) return;
      state.mode = "overview";
      setViewMode("overview");
    }

    /* ---- outlines ---- */
    function refreshOutlines() {
      parts.forEach((p) => {
        if (!p.outline) return;
        const isActive = p.key === state.hoveredPartKey || p.key === state.currentPartKey;
        p.outline.material.color.setHex(isActive ? 0xffb300 : 0x6a4030);
        p.outline.material.opacity = isActive ? 0.95 : 0.42;
      });
    }

    /* ---- hover part ---- */
    function setHoveredPart(partKey) {
      if (partKey === state.hoveredPartKey) return;
      clearHoveredPart();
      if (!partKey) return;
      state.hoveredPartKey = partKey;
      const part = parts.get(partKey);
      part.seats.forEach((m) => {
        if (!m.userData.spawnTime) m.scale.setScalar(1.06);
        if (!m.userData.selected && !m.userData.locked) m.material = matHover;
      });
      refreshOutlines();
    }
    function clearHoveredPart() {
      if (!state.hoveredPartKey) return;
      const part = parts.get(state.hoveredPartKey);
      if (part) {
        part.seats.forEach((m) => {
          if (!m.userData.spawnTime) m.scale.setScalar(1);
          if (m.userData.locked) m.material = matUnavailable;
          else m.material = m.userData.selected ? matReserved : matAvailable;
        });
      }
      state.hoveredPartKey = null;
      refreshOutlines();
    }

    /* ---- hover seat ---- */
    function setHoveredSeat(mesh) {
      if (hoveredSeat === mesh) return;
      if (hoveredSeat) {
        hoveredSeat.scale.setScalar(1);
        if (hoveredSeat.userData.locked) hoveredSeat.material = matUnavailable;
        else hoveredSeat.material = hoveredSeat.userData.selected ? matReserved : matAvailable;
      }
      hoveredSeat = mesh;
      if (hoveredSeat) {
        hoveredSeat.scale.setScalar(1.18);
        if (!hoveredSeat.userData.locked) hoveredSeat.material = matHover;
      }
    }

    /* ---- ray picking ---- */
    function updateRay(clientX, clientY) {
      const r = renderer.domElement.getBoundingClientRect();
      ndc.x = ((clientX - r.left) / r.width) * 2 - 1;
      ndc.y = -((clientY - r.top) / r.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
    }
    function pickOverviewPart(clientX, clientY) {
      updateRay(clientX, clientY);
      const seatHits = raycaster.intersectObjects(seatMeshes, false);
      if (seatHits.length) return seatHits[0].object.userData.partKey;
      const planeHits = raycaster.intersectObjects(partHitPlanes, false);
      if (planeHits.length) return planeHits[0].object.userData.partKey;
      return null;
    }
    function pickPartviewSeat(clientX, clientY) {
      updateRay(clientX, clientY);
      const hits = raycaster.intersectObjects(seatMeshes, false);
      for (const h of hits) {
        if (h.object.userData.partKey === state.currentPartKey) return h.object;
      }
      return null;
    }

    /* ---- camera flight ---- */
    const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    function flyTo(pos, target, endMode, fovTo) {
      flight = {
        start: performance.now(), dur: 1250,
        fromPos: camPos.clone(), toPos: pos.clone(),
        fromTarget: camTarget.clone(), toTarget: target.clone(),
        fromFov: camera.fov, toFov: fovTo ?? camera.fov,
        endMode,
      };
      state.mode = "flying";
      setViewMode("flying");
      clearHoveredPart();
      setHoveredSeat(null);
      hideTooltip();
      renderer.domElement.style.cursor = "default";
    }

    function flyToOverview() {
      state.currentPartKey = null;
      state.currentSeatId = null;
      setCurrentSeatId(null);
      setPartName("");
      refreshOutlines();
      flyTo(OVERVIEW_POS.clone(), OVERVIEW_TARGET.clone(), "overview", 50);
    }

    function flyToPart(partKey) {
      const part = parts.get(partKey);
      const { minX, maxX, minZ, maxZ } = part.bounds;
      const cx = (minX + maxX) / 2;
      const cz = (minZ + maxZ) / 2;
      const baseY = part.layer * TIER_RISE;
      state.currentPartKey = partKey;
      state.currentSeatId = null;
      setCurrentSeatId(null);
      setPartName(partNameFor(partKey));
      refreshOutlines();
      const eye = new THREE.Vector3(cx, baseY + 11, cz - 10);
      const target = new THREE.Vector3(cx, baseY + 0.5, cz);
      flyTo(eye, target, "partview", 60);
    }

    function flyToSeat(seatData, seatId) {
      const eye = new THREE.Vector3(
        seatData.x,
        seatData.baseY + 1.42,
        seatData.z + 0.15
      );
      state.currentSeatId = seatId;
      setCurrentSeatId(seatId);
      flyTo(eye, SCREEN_CENTER.clone(), "seatview", 62);
    }

    /* ---- toggle seat — DYNAMIC SWAP for max=1 ---- */
    function toggleSeat(mesh) {
      if (mesh.userData.locked) return;

      const id = mesh.userData.seatId;
      const isSelected = mesh.userData.selected;

      if (isSelected) {
        mesh.userData.selected = false;
        mesh.material = hoveredSeat === mesh ? matHover : matAvailable;
        selectedMeshes.delete(id);
        state.selectedSeats.delete(id);
        setSelectedCount(state.selectedSeats.size);
        return;
      }

      const max = propsRef.current.maxSelect;

      if (max && state.selectedSeats.size >= max) {
        if (max === 1) {
          /* ⚡ DYNAMIC SWAP: replace current selection with this one */
          const oldIds = Array.from(state.selectedSeats);
          oldIds.forEach((oldId) => {
            const oldMesh = meshById.get(oldId);
            if (oldMesh) {
              oldMesh.userData.selected = false;
              oldMesh.material = matAvailable;
              selectedMeshes.delete(oldId);
            }
          });
          state.selectedSeats.clear();
        } else {
          setWarn(true);
          setTimeout(() => setWarn(false), 650);
          return;
        }
      }

      mesh.userData.selected = true;
      mesh.material = matReserved;
      selectedMeshes.set(id, mesh);
      state.selectedSeats.add(id);
      setSelectedCount(state.selectedSeats.size);

      flyToSeat(mesh.userData.seat, id);
    }

    /* ---- tooltip ---- */
    function showTooltip(x, y, text, isSelected) {
      const el = tooltipRef.current;
      if (!el) return;
      el.querySelector(".txt").textContent = text;
      el.classList.add("show");
      el.classList.toggle("is-selected", !!isSelected);
      el.style.left = x + "px";
      el.style.top = y + "px";
    }
    function hideTooltip() {
      if (tooltipRef.current) tooltipRef.current.classList.remove("show");
    }

    /* ---- pointer move ---- */
    const onPointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      ptrTX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ptrTY = ((e.clientY - rect.top) / rect.height) * 2 - 1;

      if (flight) {
        setHoveredSeat(null);
        clearHoveredPart();
        hideTooltip();
        renderer.domElement.style.cursor = "default";
        return;
      }

      if (state.mode === "overview") {
        const pk = pickOverviewPart(e.clientX, e.clientY);
        if (pk) {
          setHoveredPart(pk);
          showTooltip(e.clientX, e.clientY, partNameFor(pk) + " · click to zoom in", false);
          renderer.domElement.style.cursor = "pointer";
        } else {
          clearHoveredPart();
          hideTooltip();
          renderer.domElement.style.cursor = "default";
        }
      } else if (state.mode === "partview") {
        const seat = pickPartviewSeat(e.clientX, e.clientY);
        setHoveredSeat(seat);
        if (seat) {
          let tooltipText;
          let isSelectedStyle = false;

          if (seat.userData.locked) {
            tooltipText = seat.userData.seatId + " · already reserved";
          } else if (seat.userData.selected) {
            tooltipText =
              seat.userData.seatId +
              (pickerMode === "admin" ? " · click to unreserve" : " · click to unselect");
            isSelectedStyle = true;
          } else {
            const max = propsRef.current.maxSelect;
            const atMax = max && state.selectedSeats.size >= max;
            if (atMax && max === 1) {
              tooltipText = seat.userData.seatId + " · click to swap selection here";
            } else if (atMax) {
              tooltipText = seat.userData.seatId + ` · max ${max} seats — deselect one first`;
            } else {
              tooltipText =
                seat.userData.seatId +
                (pickerMode === "admin" ? " · click to reserve & view" : " · click to select & view");
            }
          }

          showTooltip(e.clientX, e.clientY, tooltipText, isSelectedStyle);
          renderer.domElement.style.cursor = seat.userData.locked ? "not-allowed" : "pointer";
        } else {
          hideTooltip();
          renderer.domElement.style.cursor = "default";
        }
      } else {
        setHoveredSeat(null);
        clearHoveredPart();
        hideTooltip();
        renderer.domElement.style.cursor = "default";
      }
    };

    /* ---- click ---- */
    const onClick = (e) => {
      if (flight) return;
      if (state.mode === "overview") {
        const pk = pickOverviewPart(e.clientX, e.clientY);
        if (pk) flyToPart(pk);
      } else if (state.mode === "partview") {
        const seat = pickPartviewSeat(e.clientX, e.clientY);
        if (seat) toggleSeat(seat);
      }
    };

    /* ---- Escape: seatview → partview → overview ---- */
    const onKeyDown = (e) => {
      if (e.key !== "Escape") return;
      if (state.mode === "seatview" && state.currentPartKey) {
        flyToPart(state.currentPartKey);
      } else if (state.mode === "partview") {
        flyToOverview();
      }
    };

    /* ---- resize ---- */
    const onResize = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("click", onClick);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);

    /* ---- animate ---- */
    const animate = (now) => {
      if (disposed) return;
      animationId = requestAnimationFrame(animate);

      if (dust) {
        const attr = dust.geometry.attributes.position;
        const arr = attr.array;
        const sp = dust.userData.speeds;
        for (let i = 0; i < sp.length; i++) {
          arr[i * 3 + 1] += sp[i];
          if (arr[i * 3 + 1] > 10.5) arr[i * 3 + 1] = -0.5;
        }
        attr.needsUpdate = true;
      }

      for (let i = spawningSeats.length - 1; i >= 0; i--) {
        const m = spawningSeats[i];
        const t = Math.min(1, (now - m.userData.spawnTime) / 420);
        const s = 0.01 + 0.99 * (t * t * (3 - 2 * t));
        m.scale.setScalar(s);
        if (t >= 1) {
          delete m.userData.spawnTime;
          spawningSeats.splice(i, 1);
        }
      }

      if (flight) {
        const k = Math.min(1, (now - flight.start) / flight.dur);
        const e = easeInOutCubic(k);
        camPos.lerpVectors(flight.fromPos, flight.toPos, e);
        camTarget.lerpVectors(flight.fromTarget, flight.toTarget, e);
        camera.fov = flight.fromFov + (flight.toFov - flight.fromFov) * e;
        camera.updateProjectionMatrix();
        if (k >= 1) {
          state.mode = flight.endMode;
          flight = null;
          setViewMode(state.mode);
          if (state.mode === "overview") setPartName("");
        }
      }

      ptrX += (ptrTX - ptrX) * 0.08;
      ptrY += (ptrTY - ptrY) * 0.08;

      const pos = camPos.clone();
      const tgt = camTarget.clone();
      if (!flight) {
        if (state.mode === "overview") {
          pos.x += ptrX * 1.6;
          pos.y += -ptrY * 1.0;
        } else if (state.mode === "seatview") {
          tgt.x += THREE.MathUtils.clamp(ptrX * 2.5, -3.5, 3.5);
          tgt.y += THREE.MathUtils.clamp(-ptrY * 1.4, -2.2, 2.2);
        } else if (state.mode === "partview") {
          tgt.x += ptrX * 0.7;
          tgt.y += -ptrY * 0.35;
        }
      }
      camera.position.copy(pos);
      camera.lookAt(tgt);
      renderer.render(scene, camera);
    };

    camera.position.copy(camPos);
    camera.lookAt(camTarget);
    requestAnimationFrame(animate);
    buildAuditorium();

    /* ---- cleanup ---- */
    return () => {
      disposed = true;
      if (animationId) cancelAnimationFrame(animationId);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("click", onClick);
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, []);

  /* ---- save ---- */
  const handleSave = async () => {
    setSaving(true);
    try {
      await propsRef.current.onConfirm(Array.from(stateRef.current.selectedSeats));
    } finally {
      setSaving(false);
    }
  };

  /* ---- back ---- */
  const handleBack = () => {
    if (viewMode === "partview" || viewMode === "seatview") {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black">
      <div ref={containerRef} className="absolute inset-0" />

      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: "radial-gradient(ellipse at 50% 45%, transparent 36%, rgba(0,0,0,0.68) 100%)",
        }}
      />

      {viewMode === "loading" && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/90 backdrop-blur-sm">
          <div className="w-[min(440px,86vw)] text-center">
            <div className="text-sm uppercase tracking-[3px] text-[#e8d0b8]">
              Building the auditorium
            </div>
            <div ref={loaderLineRef} className="mt-3 text-xs tracking-wider text-[#c98a3a]">
              Layer 1 / 3 · Block 1 / 3
            </div>
            <div className="mt-4 h-1 overflow-hidden rounded-full bg-white/10">
              <div
                ref={loaderFillRef}
                className="h-full w-0 rounded-full transition-[width] duration-200"
                style={{ background: "linear-gradient(90deg,#8e1010,#ffb300)" }}
              />
            </div>
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute left-6 top-5 z-10">
        <div className="text-[13px] font-bold uppercase tracking-[3.5px] text-[#e8d0b8]">
          {title}
        </div>
        <div className="mt-1.5 text-xs text-[#8a7060]">
          {viewMode === "overview" && (
            <>
              <span className="mr-1 inline-block rounded bg-[#ffb3001f] px-1.5 py-0.5 text-[11px] text-[#ffb300]">1</span>
              click a part to zoom in
            </>
          )}
          {viewMode === "partview" && (
            <>
              <span className="mr-1 inline-block rounded bg-[#ffb3001f] px-1.5 py-0.5 text-[11px] text-[#ffb300]">2</span>
              {mode === "admin" ? "click a seat to reserve & view from it" : "click a seat to select & view from it"}
            </>
          )}
          {viewMode === "seatview" && (
            <>
              <span className="mr-1 inline-block rounded bg-[#ffb3001f] px-1.5 py-0.5 text-[11px] text-[#ffb300]">3</span>
              looking at the screen · move mouse to look around
            </>
          )}
        </div>
      </div>

      {(viewMode === "partview" || viewMode === "seatview") && (
        <div className="absolute left-1/2 top-5 z-20 -translate-x-1/2">
          <div className="flex items-center gap-4 rounded-xl border border-[#ffb30033] bg-[#160c0ed6] px-4 py-2.5 backdrop-blur-md">
            <div>
              <div className="text-[10px] tracking-[2.5px] text-[#8a7060]">
                {viewMode === "partview" ? "PART" : "VIEW FROM"}
              </div>
              <div className="text-lg font-bold tracking-wider text-[#ffb300]">
                {viewMode === "partview" ? partName : currentSeatId || "—"}
              </div>
            </div>
            <button
              onClick={handleBack}
              className="rounded-lg border border-[#ffb30052] bg-[#ffb3001a] px-3.5 py-2 text-xs font-semibold text-[#e8d0b8] transition hover:bg-[#ffb3003d]"
            >
              ← Back
            </button>
          </div>
        </div>
      )}

      {viewMode !== "loading" && (
        <div className="absolute bottom-5 left-1/2 z-20 -translate-x-1/2">
          <div className="flex items-center gap-3.5 rounded-xl border border-[#ffb30029] bg-[#160c0ec7] px-4 py-2.5 text-xs tracking-wider text-[#b09478] backdrop-blur-md">
            <div className={warn ? "text-red-400" : "text-[#ffb300]"}>
              {mode === "admin" ? "RESERVED" : "SELECTED"} {selectedCount}
              {maxSelect ? ` / ${maxSelect}` : ""}
            </div>
            <div className="flex items-center gap-3.5 border-l border-white/10 pl-3.5">
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-3 w-3 rounded bg-[#c62828]" /> Available
              </span>
              {mode === "admin" && (
                <span className="flex items-center gap-1.5">
                  <span className="inline-block h-3 w-3 rounded bg-[#ffb300]" /> Reserved
                </span>
              )}
              {mode === "book" && (
                <>
                  <span className="flex items-center gap-1.5">
                    <span className="inline-block h-3 w-3 rounded bg-[#404048]" /> Reserved
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="inline-block h-3 w-3 rounded bg-[#ffb300]" /> Selected
                  </span>
                </>
              )}
            </div>
            <button
              onClick={onCancel}
              className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-[#e8d0b8] hover:border-white/30"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="rounded-lg bg-sky-500 px-4 py-1.5 text-xs font-semibold text-white hover:bg-sky-600 disabled:opacity-60"
            >
              {saving ? "Saving..." : mode === "admin" ? "Save" : "Confirm Booking"}
            </button>
          </div>
        </div>
      )}

      <div
        ref={tooltipRef}
        className="pointer-events-none fixed left-0 top-0 z-50 -translate-x-1/2 -translate-y-[155%] whitespace-nowrap rounded-md border border-[#ffb30047] bg-[#160c0af5] px-2.5 py-1.5 text-xs font-semibold text-[#ffeccd] opacity-0 transition-opacity duration-100"
      >
        <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-sm bg-[#c62828] align-middle" />
        <span className="txt" />
      </div>
    </div>
  );
};

export default SeatPicker3D;