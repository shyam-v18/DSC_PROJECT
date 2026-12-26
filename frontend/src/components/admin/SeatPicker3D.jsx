import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { Reflector } from "three/addons/objects/Reflector.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

/* ========================================================
   CONSTANTS
   ======================================================== */
const LAYERS = ["Stalls", "Mezzanine", "Balcony"];
const BLOCKS = ["Left", "Center", "Right"];
const DEPTH = 0.92;
const PX = 0.54 / 24;
const SCREEN = new THREE.Vector3(0, 6.2, -6.5);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const std = (id) => ({ id, sec: [9, 10, 9] });
const ROWS_DEF = [
  { id: "A", sec: [31], parts: [10, 11, 10], flat: true },
  ..."BCDEFGHI".split("").map(std),
  { id: "J", sec: [10], parts: [0, 10, 0], shift: -22 },
  ..."KLMNOPQRST".split("").map(std),
  { id: "U", sec: [7, 10, 7] },
  ..."VWXYZ".split("").map(std),
  ...["WW", "XX", "YY", "ZZ"].map(std),
].reverse();

const TOTAL_SEATS = ROWS_DEF.reduce(
  (sum, row) => sum + row.sec.reduce((a, b) => a + b, 0),
  0
);

/* ========================================================
   COMPONENT
   ======================================================== */
const SeatPicker3D = ({
  initialReserved = [],
  maxSelect = null,
  mode = "admin",
  onConfirm,
  onCancel,
  title = "Manage Seats",
  screenImage = "/cinema.png",
}) => {
  const containerRef = useRef(null);
  const tipRef = useRef(null);

  const [viewMode, setViewMode] = useState("overview");
  const [panelTitle, setPanelTitle] = useState("");
  const [barInfo, setBarInfo] = useState({ count: 0, picked: [] });
  const [loaderDone, setLoaderDone] = useState(false);
  const [saving, setSaving] = useState(false);
  const [warn, setWarn] = useState(false);

  const propsRef = useRef({
    initialReserved,
    maxSelect,
    onConfirm,
    onCancel,
    mode,
    screenImage,
  });
  propsRef.current = {
    initialReserved,
    maxSelect,
    onConfirm,
    onCancel,
    mode,
    screenImage,
  };

  const stateRef = useRef({ selectedSeats: new Set() });

  useEffect(() => {
    let disposed = false;
    const container = containerRef.current;
    const state = stateRef.current;
    const pickerMode = propsRef.current.mode;

    /* ---- seed state ---- */
    state.selectedSeats = new Set();
    const lockedSeats = new Set();

    if (pickerMode === "admin") {
      state.selectedSeats = new Set(propsRef.current.initialReserved);
    } else {
      propsRef.current.initialReserved.forEach((id) => lockedSeats.add(id));
    }

    /* ========================================================
       RENDERER / SCENE / CAMERA / LIGHTS
       ======================================================== */
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x10070d);

    const camera = new THREE.PerspectiveCamera(
      50,
      container.clientWidth / container.clientHeight,
      0.1,
      300
    );

    scene.add(new THREE.HemisphereLight(0xffe8d6, 0x1a0a0c, 1.4));
    const key = new THREE.DirectionalLight(0xffe4d1, 1.6);
    key.position.set(-10, 26, 20);
    const glow = new THREE.PointLight(0xffc9a0, 220, 60, 2);
    glow.position.set(0, 6.2, -5);
    scene.add(key, glow);

    const lights = [scene.children[0], key, glow];
    lights.forEach((l) => (l.userData.full = l.intensity));

    /* ========================================================
       HELPERS
       ======================================================== */
    const mat = (color, extra) =>
      new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...extra });

    function add(geo, material, x, y, z) {
      const m = new THREE.Mesh(geo, material);
      m.position.set(x, y, z);
      scene.add(m);
      return m;
    }
    const box = (w, h, d, material, x, y, z) =>
      add(new THREE.BoxGeometry(w, h, d), material, x, y, z);

    /* ========================================================
       PROCEDURAL TEXTURES
       ======================================================== */
    function grain(base, speck, rx, ry, extra) {
      const c = document.createElement("canvas");
      c.width = 256;
      c.height = 256;
      const x = c.getContext("2d");
      x.fillStyle = base;
      x.fillRect(0, 0, 256, 256);
      x.fillStyle = speck;
      for (let i = 0; i < 5000; i++)
        x.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
      extra?.(x);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      return mat(0xffffff, { map: t, roughness: 0.95 });
    }
    const carpet = (rx, ry) =>
      grain("#2a0f18", "#4a1c28", rx, ry, (x) => {
        x.fillStyle = "#8a6434";
        for (const [a, b] of [
          [64, 64],
          [192, 192],
        ])
          x.fillRect(a, b, 6, 6);
      });

    /* ========================================================
       SCREEN
       ======================================================== */
    const scCanvas = document.createElement("canvas");
    scCanvas.width = 1024;
    scCanvas.height = 388;
    const g = scCanvas.getContext("2d");
    const picture = new THREE.CanvasTexture(scCanvas);
    picture.colorSpace = THREE.SRGBColorSpace;

    function paintScreen(img) {
      g.fillStyle = "#000";
      g.fillRect(0, 0, 1024, 388);
      g.save();
      g.beginPath();
      g.arc(512, 194, 180, 0, Math.PI * 2);
      g.clip();
      if (img) {
        const k = Math.max(360 / img.width, 360 / img.height);
        const w = img.width * k;
        const h = img.height * k;
        g.drawImage(img, 512 - w / 2, 194 - h / 2, w, h);
      } else {
        const spot = g.createRadialGradient(512, 194, 10, 512, 194, 180);
        spot.addColorStop(0, "#ffffff");
        spot.addColorStop(1, "#8fa6bd");
        g.fillStyle = spot;
        g.fillRect(0, 0, 1024, 388);
      }
      g.restore();
      picture.needsUpdate = true;
    }
    paintScreen();

    /* load the screen image (if present) */
    if (propsRef.current.screenImage) {
      const img = new Image();
      img.onload = () => {
        if (disposed) return;
        paintScreen(img);
      };
      img.onerror = () => {
        /* keep gradient */
      };
      img.src = propsRef.current.screenImage;
    }

    add(
      new THREE.PlaneGeometry(19, 7.2),
      new THREE.MeshBasicMaterial({ map: picture }),
      0,
      6.2,
      -6.5
    );

    /* ========================================================
       ROOM: walls, curtains, rail
       ======================================================== */
    const wall = mat(0x0e1116, { roughness: 0.8 });
    box(29, 14, 0.4, wall, 0, 6, -8.5);
    for (const s of [-1, 1]) {
      box(0.4, 14, 40, wall, s * 14, 6, 11);
      for (let z = -4; z < 30; z += 6)
        add(
          new THREE.SphereGeometry(0.12),
          new THREE.MeshBasicMaterial({ color: 0xffd08a }),
          s * 13.6,
          6,
          z
        );
    }
    box(80, 0.1, 90, carpet(40, 45), 0, -0.1, 15);

    const velvet = mat(0x8a1029, { side: THREE.DoubleSide });
    function drape(w, h, folds, x, y, z) {
      const geo = new THREE.PlaneGeometry(w, h, folds * 10, 1);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++)
        p.setZ(
          i,
          Math.sin((p.getX(i) / w + 0.5) * folds * Math.PI * 2) * 0.22
        );
      geo.computeVertexNormals();
      add(geo, velvet, x, y, z);
    }
    drape(3.4, 11.2, 6, -11.2, 5.6, -6);
    drape(3.4, 11.2, 6, 11.2, 5.6, -6);
    drape(26, 1.4, 26, 0, 10.9, -5.7);

    const brass = new THREE.MeshBasicMaterial({ color: 0x9fdcff });
    box(26, 0.09, 0.09, brass, 0, 11.65, -5.6);

    const black = mat(0x0b0b0d, { roughness: 0.5 });
    const warm = new THREE.MeshBasicMaterial({ color: 0xffc47a });

    /* exit signs */
    const signCanvas = document.createElement("canvas");
    signCanvas.width = 128;
    signCanvas.height = 48;
    const sx = signCanvas.getContext("2d");
    sx.fillStyle = "#0c7a3d";
    sx.fillRect(0, 0, 128, 48);
    sx.fillStyle = "#fff";
    sx.font = "bold 30px sans-serif";
    sx.textAlign = "center";
    sx.fillText("EXIT", 64, 35);
    const exitMat = new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(signCanvas),
    });

    for (const s of [-1, 1]) {
      box(0.1, 3, 1.8, black, s * 13.55, 1.5, -2);
      add(
        new THREE.PlaneGeometry(1.2, 0.45),
        exitMat,
        s * 13.45,
        3.4,
        -2
      ).rotation.y = (-s * Math.PI) / 2;
    }

    /* ceiling */
    add(
      new THREE.PlaneGeometry(28, 40),
      grain("#150c11", "#20121a", 8, 10),
      0,
      12.5,
      11
    ).rotation.x = Math.PI / 2;

    for (let x = -9; x <= 9; x += 6)
      for (let z = 0; z <= 28; z += 7)
        add(
          new THREE.CircleGeometry(0.18, 16),
          warm,
          x,
          12.45,
          z
        ).rotation.x = Math.PI / 2;

    box(29, 14, 0.4, wall, 0, 6, 31.2);

    /* ========================================================
       SEAT GEOMETRY
       ======================================================== */
    function piece(w, h, d, x, y, z) {
      const geo = new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.45);
      geo.translate(x, y, z);
      return geo;
    }
    const seatGeo = mergeGeometries([
      piece(0.5, 0.16, 0.5, 0, 0.42, 0),
      piece(0.5, 0.52, 0.16, 0, 0.74, 0.2),
      piece(0.3, 0.34, 0.3, 0, 0.17, 0),
      piece(0.07, 0.1, 0.44, -0.235, 0.58, 0),
      piece(0.07, 0.1, 0.44, 0.235, 0.58, 0),
    ]);

    /* ---- materials ---- */
    const matAvailable = mat(0xb3173a, { roughness: 0.4 });
    const matSelected = mat(0xffb300, { emissive: 0x9a6200 });
    const matHover = mat(0xff7a5c, { emissive: 0x8a2a1a });
    const matLocked = mat(0x4a4a50, { roughness: 0.7 });

    /* ========================================================
       BUILD SEATS
       ======================================================== */
    const seats = [];
    const meshById = new Map();
    const born = performance.now();

    ROWS_DEF.forEach((row, r) => {
      const layer = Math.floor(r / 10);
      const y = layer;
      const z = r * DEPTH;
      const widths = row.sec.map((n) => n * 28 - 4);
      const last = row.sec.length - 1;
      const total = widths.reduce((a, b) => a + b, 0) + [0, 24, 76][last];
      const block = (row.parts || row.sec).flatMap((n, i) =>
        Array(n).fill(i)
      );

      let cursor = -total / 2 + (row.shift || 0);
      let k = 0;
      row.sec.forEach((n, s) => {
        const off = row.flat || !last ? 0 : s === 0 ? -8 : s === last ? 8 : 0;
        for (let i = 0; i < n; i++, k++) {
          const id = row.id + (k + 1);
          const partKey = layer + "-" + block[k];
          const isSelected = state.selectedSeats.has(id);
          const isLocked = lockedSeats.has(id);

          let material;
          if (isLocked) material = matLocked;
          else if (isSelected) material = matSelected;
          else material = matAvailable;

          const m = add(
            seatGeo,
            material,
            (cursor + off + i * 28 + 12) * PX,
            y,
            z
          );
          m.userData = {
            id,
            layer,
            part: partKey,
            selected: isSelected,
            locked: isLocked,
          };
          m.scale.setScalar(0.01);
          seats.push(m);
          meshById.set(id, m);
        }
        cursor += widths[s] + (s < last ? [24, 52][s] : 0);
      });
    });

    /* filter selectedSeats to valid IDs only */
    if (pickerMode === "admin") {
      const valid = new Set(meshById.keys());
      state.selectedSeats = new Set(
        [...state.selectedSeats].filter((id) => valid.has(id))
      );
    }

    /* ========================================================
       TIERS
       ======================================================== */
    const tier = carpet(12, 6);
    for (let L = 1; L < 3; L++) {
      const z0 = L * 10 * DEPTH - 0.62;
      box(23, L, 9.2 + 0.1, tier, 0, L / 2 - 0.01, z0 + 4.65);
      box(23, 0.05, 0.05, brass, 0, L - 0.04, z0 - 0.03);
    }

    /* aisle step lights */
    ROWS_DEF.forEach((row, r) => {
      const line = seats
        .filter((m) => Math.abs(m.position.z - r * DEPTH) < 0.01)
        .sort((a, b) => a.position.x - b.position.x);
      for (let i = 1; i < line.length; i++) {
        const a = line[i - 1].position;
        const b = line[i].position;
        if (b.x - a.x > 0.9)
          box(0.07, 0.03, 0.4, warm, (a.x + b.x) / 2, a.y + 0.03, a.z);
      }
    });

    /* ========================================================
       SECTION OUTLINES
       ======================================================== */
    const outlines = {};
    for (const id of new Set(seats.map((m) => m.userData.part))) {
      const b = new THREE.Box3();
      seats
        .filter((m) => m.userData.part === id)
        .forEach((m) => b.expandByPoint(m.position));

      const [x0, x1, z0, z1, y] = [
        b.min.x - 0.4,
        b.max.x + 0.4,
        b.min.z - 0.45,
        b.max.z + 0.45,
        b.min.y + 0.04,
      ];
      const stripMat = new THREE.MeshBasicMaterial({ color: 0x35617c });
      const w = x1 - x0;
      const d = z1 - z0;
      const cx = (x0 + x1) / 2;
      const cz = (z0 + z1) / 2;
      const c = 0.55;
      const pts = [
        [x0 + c, z0],
        [x1 - c, z0],
        [x1, z0 + c],
        [x1, z1 - c],
        [x1 - c, z1],
        [x0 + c, z1],
        [x0, z1 - c],
        [x0, z0 + c],
      ];
      pts.forEach(([ax, az], i) => {
        const [bx, bz] = pts[(i + 1) % 8];
        box(
          0.06,
          0.035,
          Math.hypot(bx - ax, bz - az),
          stripMat,
          (ax + bx) / 2,
          y,
          (az + bz) / 2
        ).rotation.y = Math.atan2(bx - ax, bz - az);
      });
      for (const px of [x0 + 0.14, x1 - 0.14])
        for (const pz of [z0 + 0.14, z1 - 0.14])
          add(new THREE.OctahedronGeometry(0.13), brass, px, y + 0.08, pz);

      const fillMat = new THREE.MeshBasicMaterial({
        color: 0xffb300,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      add(
        new THREE.PlaneGeometry(w, d),
        fillMat,
        cx,
        y - 0.01,
        cz
      ).rotation.x = -Math.PI / 2;

      outlines[id] = { stripMat, fillMat };
    }

    /* ========================================================
       MIRROR WALLS
       ======================================================== */
    const reflectors = [];
    const led = new THREE.MeshBasicMaterial({ color: 0x9fdcff });
    for (const s of [-1, 1]) {
      const mirror = new Reflector(new THREE.PlaneGeometry(38, 9.6), {
        color: 0x8a8f96,
        textureWidth: 1536,
        textureHeight: 512,
      });
      mirror.position.set(s * 13.7, 5.3, 11);
      mirror.rotation.y = (-s * Math.PI) / 2;
      scene.add(mirror);
      reflectors.push(mirror);

      for (let z = -8; z <= 30; z += 3.8)
        box(0.1, 9.6, 0.12, black, s * 13.65, 5.3, z);
      for (let z = -4.2; z < 30; z += 7.6)
        box(0.12, 9.6, 0.05, led, s * 13.58, 5.3, z);
      for (const y of [0.3, 10.3])
        box(0.14, 0.09, 38, led, s * 13.6, y, 11);
    }

    /* ========================================================
       STAGE
       ======================================================== */
    const stageMat = mat(0x3a4150, { roughness: 0.35, metalness: 0.3 });
    box(25, 2.2, 5.6, stageMat, 0, 1.1, -5.5);
    box(25, 0.06, 0.08, led, 0, 2.2, -2.68);
    [
      [1.47, -2.45],
      [0.73, -1.95],
    ].forEach(([h, z]) => {
      box(9, h, 0.5, stageMat, 0, h / 2, z);
      box(9, 0.04, 0.06, led, 0, h, z + 0.25);
    });
    box(19.6, 7.8, 0.12, black, 0, 6.2, -6.72);
    box(19.6, 0.06, 0.06, led, 0, 10.12, -6.6);
    for (const x of [-9.8, 9.8]) box(0.06, 7.8, 0.06, led, x, 6.2, -6.6);
    box(19.6, 0.22, 0.6, black, 0, 2.3, -6.4);

    /* ========================================================
       PROJECTOR BEAM
       ======================================================== */
    const lensPos = [0, 9.5, 30.6];
    const edge = Array.from({ length: 48 }, (_, i) => {
      const t = (i / 48) * Math.PI * 2;
      return [Math.cos(t) * 3.34, 6.2 + Math.sin(t) * 3.34, -6.45];
    });
    const coneGeo = new THREE.BufferGeometry().setFromPoints(
      edge.flatMap((c, i) => [
        V(...lensPos),
        V(...c),
        V(...edge[(i + 1) % edge.length]),
      ])
    );
    add(
      coneGeo,
      new THREE.MeshBasicMaterial({
        color: 0x9fd0ff,
        transparent: true,
        opacity: 0.07,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      0,
      0,
      0
    );
    box(0.9, 0.55, 0.5, black, 0, 9.5, 30.85);
    add(
      new THREE.CircleGeometry(0.16, 20),
      new THREE.MeshBasicMaterial({ color: 0xe6f4ff }),
      ...lensPos
    ).rotation.y = Math.PI;

    /* ========================================================
       DUST
       ======================================================== */
    const dustGeo = new THREE.BufferGeometry().setFromPoints(
      Array.from({ length: 320 }, () =>
        V(
          (Math.random() - 0.5) * 24,
          Math.random() * 11,
          Math.random() * 36 - 6
        )
      )
    );
    const dust = new THREE.Points(
      dustGeo,
      new THREE.PointsMaterial({
        color: 0xf0d0b0,
        size: 0.045,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      })
    );
    scene.add(dust);

    /* ========================================================
       STATE / CAMERA
       ======================================================== */
    let currentViewMode = "overview";
    let currentPart = null;
    let hover = null;
    let flight = null;
    let view = null;
    const picked = new Map();
    const aim = V(0, -3, 10.6);
    const look = aim.clone();
    const overview = () => V(0, 11.8, 30.6);
    const wide = () =>
      Math.min(
        100,
        THREE.MathUtils.radToDeg(
          2 * Math.atan(Math.tan(0.655) * Math.max(1, 1.3 / camera.aspect))
        )
      );
    const partName = (p) => {
      const [l, b] = p.split("-");
      return LAYERS[l] + ", " + BLOCKS[b].toLowerCase();
    };

    /* seed `picked` for admin */
    if (pickerMode === "admin") {
      state.selectedSeats.forEach((id) => {
        const mesh = meshById.get(id);
        if (mesh) picked.set(id, mesh);
      });
    }

    /* ---- UI sync ---- */
    function syncUI() {
      setViewMode(currentViewMode);
      setPanelTitle(
        currentViewMode === "seatview"
          ? view
            ? "Seat " + view
            : ""
          : currentViewMode === "partview"
          ? currentPart
            ? partName(currentPart)
            : ""
          : ""
      );
      setBarInfo({ count: picked.size, picked: [...picked.keys()] });
    }
    syncUI();

    /* ---- color refresh ---- */
    function colour() {
      for (const [id, line] of Object.entries(outlines)) {
        const lit = id === currentPart || id === hover?.userData.part;
        line.stripMat.color.setHex(lit ? 0x9fdcff : 0x35617c);
        line.fillMat.opacity = lit ? 0.14 : 0;
      }
      for (const m of seats) {
        const u = m.userData;
        const isHover =
          hover &&
          (currentViewMode === "overview"
            ? u.part === hover.userData.part
            : m === hover);
        if (u.locked) m.material = matLocked;
        else if (u.selected) m.material = matSelected;
        else if (isHover) m.material = matHover;
        else m.material = matAvailable;
      }
    }

    /* ---- camera flights ---- */
    function fly(pos, to, fov, next) {
      flight = {
        t: performance.now(),
        p: camera.position.clone(),
        l: look.clone(),
        f: camera.fov,
        pos,
        to,
        fov,
      };
      currentViewMode = next;
      hover = null;
      if (tipRef.current) tipRef.current.hidden = true;
      colour();
      syncUI();
    }

    function toOverview() {
      currentPart = null;
      view = null;
      fly(overview(), aim, wide(), "overview");
    }

    function toPart(p) {
      currentPart = p;
      view = null;
      const own = new THREE.Box3();
      seats
        .filter((m) => m.userData.part === p)
        .forEach((m) => own.expandByPoint(m.position));
      const c = own.getCenter(V(0, 0, 0));
      fly(
        V(c.x, c.y + 9, Math.max(-4.6, c.z - 7.5)),
        V(c.x, c.y + 0.5, c.z),
        60,
        "partview"
      );
    }

    function flyToSeat(mesh) {
      view = mesh.userData.id;
      fly(
        V(mesh.position.x, mesh.position.y + 1.42, mesh.position.z + 0.15),
        SCREEN.clone(),
        62,
        "seatview"
      );
    }

    /* ---- picking ---- */
    const ray = new THREE.Raycaster();
    function pick(e) {
      if (flight || currentViewMode === "seatview") return null;
      const rect = renderer.domElement.getBoundingClientRect();
      ray.setFromCamera(
        new THREE.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          1 - ((e.clientY - rect.top) / rect.height) * 2
        ),
        camera
      );
      const hit = ray.intersectObjects(seats)[0]?.object;
      return hit &&
        (currentViewMode === "overview" ||
          hit.userData.part === currentPart)
        ? hit
        : null;
    }

    /* ---- events ---- */
    const onPointerMove = (e) => {
      hover = pick(e);
      colour();
      renderer.domElement.style.cursor = hover ? "pointer" : "default";
      const tip = tipRef.current;
      if (tip) {
        tip.hidden = !hover;
        if (hover) {
          tip.textContent =
            currentViewMode === "overview"
              ? partName(hover.userData.part)
              : "Seat " + hover.userData.id;
          tip.style.left = e.clientX + "px";
          tip.style.top = e.clientY + "px";
        }
      }
    };

    const onClick = (e) => {
      const m = pick(e);
      if (!m) return;
      if (currentViewMode === "overview") return toPart(m.userData.part);

      const u = m.userData;
      if (u.locked) return;

      if (u.selected) {
        u.selected = false;
        state.selectedSeats.delete(u.id);
        picked.delete(u.id);
        colour();
        syncUI();
        return;
      }

      const max = propsRef.current.maxSelect;
      if (max && picked.size >= max) {
        if (max === 1) {
          /* dynamic swap */
          const oldIds = Array.from(picked.keys());
          oldIds.forEach((oldId) => {
            const oldMesh = meshById.get(oldId);
            if (oldMesh) {
              oldMesh.userData.selected = false;
              state.selectedSeats.delete(oldId);
              picked.delete(oldId);
            }
          });
          colour();
        } else {
          setWarn(true);
          setTimeout(() => setWarn(false), 650);
          return;
        }
      }

      u.selected = true;
      state.selectedSeats.add(u.id);
      picked.set(u.id, m);
      flyToSeat(m);
    };

    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("click", onClick);

    const onKeyDown = (e) => {
      if (e.key !== "Escape") return;
      if (currentViewMode === "seatview" && currentPart)
        toPart(currentPart);
      else if (currentViewMode === "partview") toOverview();
    };
    window.addEventListener("keydown", onKeyDown);

    /* ---- resize ---- */
    function resize() {
      const w = container.clientWidth;
      const h = container.clientHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (currentViewMode === "overview" && !flight) {
        camera.position.copy(overview());
        camera.fov = wide();
        camera.updateProjectionMatrix();
      }
    }
    window.addEventListener("resize", resize);
    resize();

    /* ---- mouse parallax ---- */
    const mouse = new THREE.Vector2();
    const drift = new THREE.Vector2();
    const onMouseMove = (e) => {
      mouse.set(
        (e.clientX / window.innerWidth) * 2 - 1,
        (e.clientY / window.innerHeight) * 2 - 1
      );
    };
    window.addEventListener("pointermove", onMouseMove);

    /* ---- loader hides after 500ms ---- */
    setTimeout(() => {
      if (!disposed) setLoaderDone(true);
    }, 500);

    /* ========================================================
       ANIMATION LOOP
       ======================================================== */
    renderer.setAnimationLoop((now) => {
      if (disposed) return;

      /* seat spawn */
      if (now - born < 2500) {
        seats.forEach((m, i) => {
          const k = Math.max(
            0.01,
            Math.min(1, (now - born - 500 - i) / 400)
          );
          m.scale.setScalar(k);
        });
      } else if (seats[seats.length - 1].scale.x < 1) {
        seats.forEach((m) => m.scale.setScalar(1));
      }

      /* dust */
      dust.position.y = Math.sin(now / 4000) * 0.4;
      dust.rotation.y = Math.sin(now / 9000) * 0.02;

      /* flight */
      if (flight) {
        const k = Math.max(0, Math.min(1, (now - flight.t) / 1200));
        const e = k * k * (3 - 2 * k);
        camera.position.lerpVectors(flight.p, flight.pos, e);
        look.lerpVectors(flight.l, flight.to, e);
        camera.fov = flight.f + (flight.fov - flight.f) * e;
        camera.updateProjectionMatrix();
        if (k === 1) flight = null;
      }

      /* parallax */
      drift.lerp(mouse, 0.06);
      const sway = flight
        ? 0
        : { overview: 1, partview: 0.5, seatview: 2.2 }[currentViewMode];
      camera.lookAt(
        look.x + drift.x * sway,
        look.y - drift.y * sway * 0.6,
        look.z
      );

      /* house lights dim in seat view */
      const level = currentViewMode === "seatview" ? 0.3 : 1;
      lights.forEach((l) => {
        l.intensity += (l.userData.full * level - l.intensity) * 0.04;
      });
      glow.intensity =
        220 +
        (currentViewMode === "seatview"
          ? Math.sin(now / 130) * 18 + Math.sin(now / 47) * 10
          : 0);

      renderer.render(scene, camera);
    });

    /* ========================================================
       CLEANUP
       ======================================================== */
    return () => {
      disposed = true;
      renderer.setAnimationLoop(null);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMouseMove);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("click", onClick);
      reflectors.forEach((r) => r.dispose?.());
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material))
            obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  /* ========================================================
     HANDLERS
     ======================================================== */
  const handleConfirm = async () => {
    setSaving(true);
    try {
      await propsRef.current.onConfirm(
        Array.from(stateRef.current.selectedSeats)
      );
    } finally {
      setSaving(false);
    }
  };

  const handleBack = () => {
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
  };

  /* ========================================================
     RENDER
     ======================================================== */
  return (
    <div className="fixed inset-0 z-50" style={{ background: "#10070d" }}>
      <div ref={containerRef} className="absolute inset-0" />

      {/* Fonts */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Limelight&family=Outfit:wght@400;600&display=swap');
      `}</style>

      {/* Loader */}
      <div
        className={`pointer-events-none absolute inset-0 z-40 grid place-items-center transition-opacity duration-500 ${
          loaderDone ? "invisible opacity-0" : "visible opacity-100"
        }`}
        style={{
          background: "#10070d",
          color: "#e9b872",
          fontFamily: "Limelight, Georgia, serif",
          fontSize: "24px",
        }}
      >
        Building the auditorium…
      </div>

      {/* Header */}
      <header
        className="pointer-events-none fixed z-10"
        style={{ top: "18px", left: "22px" }}
      >
        <h1
          className="m-0"
          style={{
            fontFamily: "Limelight, Georgia, serif",
            fontSize: "28px",
            fontWeight: 400,
            color: "#e9b872",
            textShadow: "0 0 18px rgba(233,184,114,.45)",
          }}
        >
          {title}
        </h1>
        <p className="mt-[6px] text-[13px]" style={{ color: "#b79c92" }}>
          {viewMode === "overview" && "Pick a section"}
          {viewMode === "partview" && "Choose your seat"}
          {viewMode === "seatview" && "This is your view"}
        </p>
      </header>

      {/* Panel */}
      {viewMode !== "overview" && (
        <div
          className="fixed left-1/2 top-[16px] z-20 flex -translate-x-1/2 flex-wrap items-center justify-center gap-3 rounded-[18px] px-[18px] py-[11px]"
          style={{
            background: "linear-gradient(#30141ef0, #14090ff0)",
            border: "1px solid #e9b87247",
            boxShadow: "0 14px 40px #0008",
            maxWidth: "calc(100vw - 24px)",
          }}
        >
          <span style={{ fontSize: "18px", fontWeight: 600, color: "#e9b872" }}>
            {panelTitle}
          </span>
          <button
            onClick={handleBack}
            style={{
              color: "#f6eadb",
              background: "#e9b87220",
              border: "1px solid #e9b87266",
              borderRadius: "99px",
              padding: "7px 14px",
              cursor: "pointer",
              font: "inherit",
            }}
          >
            Back
          </button>
        </div>
      )}

      {/* Bottom bar */}
      <div
        className="fixed bottom-[16px] left-1/2 z-20 flex -translate-x-1/2 flex-wrap items-center justify-center gap-3 rounded-[18px] px-[18px] py-[11px] text-[13px]"
        style={{
          background: "linear-gradient(#30141ef0, #14090ff0)",
          border: "1px solid #e9b87247",
          boxShadow: "0 14px 40px #0008",
          maxWidth: "calc(100vw - 24px)",
          color: "#f6eadb",
          fontFamily: "Outfit, system-ui, sans-serif",
        }}
      >
        <span>{TOTAL_SEATS} seats</span>
        <span style={{ color: warn ? "#ff4757" : "#f6eadb" }}>
          {barInfo.count} of {maxSelect ?? "∞"} selected
        </span>

        <span className="hidden sm:flex items-center gap-[5px]" style={{ color: "#b79c92" }}>
          <i
            className="inline-block h-[10px] w-[10px] rounded-[3px]"
            style={{ background: "#b3173a" }}
          />
          Available
        </span>
        <span className="hidden sm:flex items-center gap-[5px]" style={{ color: "#b79c92" }}>
          <i
            className="inline-block h-[10px] w-[10px] rounded-[3px]"
            style={{ background: "#ffb300" }}
          />
          {mode === "admin" ? "Reserved" : "Selected"}
        </span>
        {mode === "book" && (
          <span className="hidden sm:flex items-center gap-[5px]" style={{ color: "#b79c92" }}>
            <i
              className="inline-block h-[10px] w-[10px] rounded-[3px]"
              style={{ background: "#4a4a50" }}
            />
            Reserved
          </span>
        )}

        {barInfo.picked.map((id) => (
          <span
            key={id}
            style={{
              padding: "3px 10px",
              borderRadius: "6px",
              background: "#e9b872",
              color: "#14090f",
              fontWeight: 600,
            }}
          >
            {id}
          </span>
        ))}

        <button
          onClick={onCancel}
          style={{
            color: "#f6eadb",
            background: "#e9b87220",
            border: "1px solid #e9b87266",
            borderRadius: "99px",
            padding: "7px 14px",
            cursor: "pointer",
            font: "inherit",
          }}
        >
          Cancel
        </button>
        <button
          onClick={handleConfirm}
          disabled={saving}
          style={{
            color: "#14090f",
            background: "#e9b872",
            border: "1px solid #e9b872",
            borderRadius: "99px",
            padding: "7px 14px",
            fontWeight: 600,
            cursor: saving ? "not-allowed" : "pointer",
            opacity: saving ? 0.6 : 1,
            font: "inherit",
          }}
        >
          {saving ? "Saving..." : mode === "admin" ? "Save" : "Confirm Booking"}
        </button>
      </div>

      {/* Tooltip */}
      <div
        ref={tipRef}
        hidden
        style={{
          position: "fixed",
          transform: "translate(-50%, -150%)",
          padding: "6px 12px",
          borderRadius: "99px",
          background: "#1a0c12",
          border: "1px solid #e9b87255",
          fontSize: "12px",
          color: "#f6eadb",
          pointerEvents: "none",
          whiteSpace: "nowrap",
          zIndex: 50,
          fontFamily: "Outfit, system-ui, sans-serif",
        }}
      />
    </div>
  );
};

export default SeatPicker3D;