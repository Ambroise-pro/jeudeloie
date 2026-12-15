// Plateau 3D du jeu de l'oie (Three.js), avec thèmes au choix de l'enseignant.
// Utilisé par index.html (tir à l'arc) et laser.html (tir laser).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const TILE_HEIGHT = 0.26;
const TILE_TOP = TILE_HEIGHT / 2;
let S = null; // état de la scène

// ===================== Outils de texture =====================
const canvasTexture = (w, h, draw, { repeat = null, srgb = true } = {}) => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext('2d'), w, h);
    const texture = new THREE.CanvasTexture(canvas);
    if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 16;
    if (repeat) {
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(repeat[0], repeat[1]);
    }
    return texture;
};

const gradientTexture = (stops) => canvasTexture(2, 256, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    stops.forEach(([o, c]) => g.addColorStop(o, c));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 2, 256);
});

const makeTextSprite = (text, { fontSize = 56, color = '#1c1917', background = null, scale = 0.62 } = {}) => {
    const texture = canvasTexture(256, 256, (ctx) => {
        ctx.scale(2, 2);
        if (background) {
            ctx.fillStyle = background;
            ctx.beginPath();
            ctx.roundRect ? ctx.roundRect(4, 4, 120, 120, 16) : ctx.rect(4, 4, 120, 120);
            ctx.fill();
        }
        ctx.font = `bold ${fontSize}px sans-serif`;
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, 64, 68);
    });
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false }));
    sprite.scale.set(scale, scale, scale);
    return sprite;
};

const makeFlatLabel = (text, { fontSize = 120, color = '#000000', size = 0.8 } = {}) => {
    const texture = canvasTexture(512, 512, (ctx) => {
        ctx.scale(2, 2);
        ctx.font = `800 ${fontSize}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        ctx.lineWidth = fontSize * 0.1;
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.strokeText(text, 128, 134);
        ctx.fillStyle = color;
        ctx.fillText(text, 128, 134);
    });
    const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(size, size),
        new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false })
    );
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
};

let woodCanvas = null;
const getWoodCanvas = () => {
    if (woodCanvas) return woodCanvas;
    const w = 512, h = 512, planks = 5, ph = h / planks;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    const tones = ['#b9803f', '#a87034', '#c28b4a', '#9c6a33', '#b57a3b', '#a9733a'];
    for (let p = 0; p < planks; p++) {
        const y0 = p * ph;
        ctx.fillStyle = tones[Math.floor(Math.random() * tones.length)];
        ctx.fillRect(0, y0, w, ph);
        for (let i = 0; i < 70; i++) {
            const y = y0 + Math.random() * ph;
            const amp = 0.8 + Math.random() * 2.5, freq = 0.01 + Math.random() * 0.03, phase = Math.random() * 6;
            ctx.strokeStyle = Math.random() < 0.7 ? `rgba(60,30,10,${0.06 + Math.random() * 0.2})` : `rgba(255,220,160,${0.05 + Math.random() * 0.1})`;
            ctx.lineWidth = 0.5 + Math.random() * 1.6;
            ctx.beginPath();
            for (let x = 0; x <= w; x += 12) {
                const yy = y + Math.sin(x * freq + phase) * amp;
                x === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
            }
            ctx.stroke();
        }
        if (Math.random() < 0.7) {
            const kx = 40 + Math.random() * (w - 80), ky = y0 + ph * (0.3 + Math.random() * 0.4);
            for (let r = 14; r > 1; r -= 3) {
                ctx.strokeStyle = `rgba(50,22,8,${0.25 + (14 - r) * 0.04})`;
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.ellipse(kx, ky, r * 1.8, r * 0.7, 0, 0, Math.PI * 2);
                ctx.stroke();
            }
        }
        ctx.fillStyle = 'rgba(30,14,5,0.55)';
        ctx.fillRect(Math.random() * w, y0, 2.5, ph);
        ctx.fillStyle = 'rgba(25,12,4,0.8)';
        ctx.fillRect(0, y0, w, 3);
        ctx.fillStyle = 'rgba(255,230,180,0.18)';
        ctx.fillRect(0, y0 + 3, w, 1.5);
    }
    woodCanvas = canvas;
    return canvas;
};
const woodTexture = (repX, repY) => {
    const texture = new THREE.CanvasTexture(getWoodCanvas());
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repX, repY);
    texture.anisotropy = 16;
    return texture;
};

let puffTex = null;
const getPuffTexture = () => puffTex || (puffTex = canvasTexture(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
}, { srgb: false }));

const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...extra });
const shadowed = (mesh) => { mesh.castShadow = true; mesh.receiveShadow = true; return mesh; };

// ===================== Objets de décor =====================
const makeCloud = (size, top, bottom) => {
    const cloud = new THREE.Group();
    const count = 8 + Math.floor(Math.random() * 6);
    for (let i = 0; i < count; i++) {
        const t = i / (count - 1) - 0.5;
        const lower = Math.random() < 0.35;
        const puff = new THREE.Sprite(new THREE.SpriteMaterial({
            map: getPuffTexture(), transparent: true, depthWrite: false, fog: false,
            color: lower ? bottom : top, opacity: 0.8 + Math.random() * 0.2
        }));
        const s = size * (0.55 + Math.random() * 0.6) * (1 - Math.abs(t) * 0.7);
        puff.scale.set(s * 1.3, s, 1);
        puff.position.set(t * size * 2.2 + (Math.random() - 0.5) * size * 0.3, (lower ? -0.12 : 0.1 + Math.random() * 0.25) * size, (Math.random() - 0.5) * size * 0.4);
        cloud.add(puff);
    }
    return cloud;
};

const makeLeafyTree = () => {
    const tree = new THREE.Group();
    const h = 0.8 + Math.random() * 0.6;
    const trunk = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, h, 8), std(0x6b4423)));
    trunk.position.y = h / 2;
    tree.add(trunk);
    const greens = [0x3f8f3a, 0x4ea546, 0x367a32];
    for (let i = 0; i < 3; i++) {
        const leaf = shadowed(new THREE.Mesh(new THREE.IcosahedronGeometry(0.45 + Math.random() * 0.2, 1), std(greens[i], { flatShading: true })));
        leaf.position.set((Math.random() - 0.5) * 0.4, h + 0.2 + i * 0.2, (Math.random() - 0.5) * 0.4);
        tree.add(leaf);
    }
    return tree;
};

const makePine = (snow = false) => {
    const tree = new THREE.Group();
    const trunk = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.4, 8), std(0x5a3a22)));
    trunk.position.y = 0.2;
    tree.add(trunk);
    [[0.6, 0.8, 0.7], [0.45, 0.7, 1.15], [0.3, 0.55, 1.55]].forEach(([r, h, y]) => {
        const cone = shadowed(new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), std(0x24603a, { flatShading: true })));
        cone.position.y = y;
        tree.add(cone);
        if (snow) {
            const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.55, h * 0.45, 9), std(0xffffff, { roughness: 1 }));
            cap.position.y = y + h * 0.28;
            tree.add(cap);
        }
    });
    tree.scale.setScalar(0.9 + Math.random() * 0.8);
    return tree;
};

const makePalm = (height = 2.6 + Math.random() * 2.2) => {
    const palm = new THREE.Group();
    const trunkMat = std(0x8a6a4a, { roughness: 0.9 });
    const segs = 7, lean = 0.25 + Math.random() * 0.35, dir = Math.random() * Math.PI * 2;
    let x = 0, y = 0, z = 0;
    for (let i = 0; i < segs; i++) {
        const h = height / segs;
        const r = 0.13 - i * 0.008;
        const k = (i / segs) ** 2 * lean;
        const nx = Math.cos(dir) * k * height * 0.35, nz = Math.sin(dir) * k * height * 0.35;
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r, h * 1.02, 8), trunkMat);
        seg.position.set((x + nx) / 2, y + h / 2, (z + nz) / 2);
        seg.castShadow = true;
        palm.add(seg);
        x = nx; z = nz; y += h;
    }
    const leafMat = std(0x2f8f46, { side: THREE.DoubleSide, flatShading: true });
    for (let i = 0; i < 8; i++) {
        const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.22, height * 0.55, 4, 1, true), leafMat);
        leaf.scale.set(1, 1, 0.18);
        const pivot = new THREE.Group();
        pivot.position.set(x, y, z);
        pivot.rotation.y = (i / 8) * Math.PI * 2 + Math.random() * 0.3;
        leaf.position.set(0, 0, height * 0.24);
        leaf.rotation.x = Math.PI / 2 + 0.45 + Math.random() * 0.25;
        leaf.castShadow = true;
        pivot.add(leaf);
        palm.add(pivot);
    }
    return palm;
};

const makeDiscSprite = (draw, scale) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTexture(256, 256, draw), transparent: true, depthWrite: false, fog: false }));
    sprite.scale.set(scale, scale, 1);
    return sprite;
};
const makeRetroSun = (scale) => makeDiscSprite((ctx) => {
    const glow = ctx.createRadialGradient(128, 128, 40, 128, 128, 128);
    glow.addColorStop(0, 'rgba(255,200,90,0.9)');
    glow.addColorStop(1, 'rgba(255,90,120,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 256, 256);
    const disc = ctx.createLinearGradient(0, 70, 0, 186);
    disc.addColorStop(0, '#fff3a0');
    disc.addColorStop(1, '#ff5f8f');
    ctx.fillStyle = disc;
    ctx.beginPath(); ctx.arc(128, 128, 58, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 6; i++) ctx.fillRect(0, 140 + i * 9, 256, 2 + i * 0.8);
}, scale);
const makeMoon = (scale, tint = '#fff6d0') => makeDiscSprite((ctx) => {
    const glow = ctx.createRadialGradient(128, 128, 50, 128, 128, 128);
    glow.addColorStop(0, 'rgba(255,240,200,0.5)');
    glow.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = tint;
    ctx.beginPath(); ctx.arc(128, 128, 60, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(180,170,140,0.35)';
    [[105, 110, 14], [150, 140, 10], [130, 165, 8], [155, 100, 7], [110, 150, 6]].forEach(([x, y, r]) => {
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    });
}, scale);

const makeSnowman = () => {
    const g = new THREE.Group();
    const white = std(0xffffff, { roughness: 1 });
    [[0.45, 0.45], [0.32, 1.1], [0.22, 1.55]].forEach(([r, y]) => {
        const b = shadowed(new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), white));
        b.position.y = y;
        g.add(b);
    });
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.25, 8), std(0xff7a1a));
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 1.55, 0.3);
    g.add(nose);
    [-0.08, 0.08].forEach((x) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), std(0x111111));
        eye.position.set(x, 1.62, 0.19);
        g.add(eye);
    });
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.25, 16), std(0x222222));
    hat.position.y = 1.85;
    g.add(hat);
    return g;
};

const makePumpkin = () => {
    const g = new THREE.Group();
    const s = 0.6 + Math.random() * 0.6;
    const body = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 12), std(0xff7a1a, { emissive: 0xff5a00, emissiveIntensity: 0.35, roughness: 0.6 })));
    body.scale.y = 0.75;
    body.position.y = 0.26;
    g.add(body);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.16, 6), std(0x3b6b2a));
    stem.position.y = 0.58;
    g.add(stem);
    g.scale.setScalar(s);
    return g;
};

const makeBareTree = () => {
    const g = new THREE.Group();
    const mat = std(0x2a1d24, { roughness: 1 });
    const branch = (parent, len, rad, depth) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.6, rad, len, 6), mat);
        m.position.y = len / 2;
        m.castShadow = true;
        const holder = new THREE.Group();
        holder.add(m);
        parent.add(holder);
        if (depth > 0) {
            for (let i = 0; i < 3; i++) {
                const child = new THREE.Group();
                child.position.y = len * (0.6 + Math.random() * 0.4);
                child.rotation.set((Math.random() - 0.5) * 1.4, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 1.4);
                holder.add(child);
                branch(child, len * 0.6, rad * 0.6, depth - 1);
            }
        }
    };
    branch(g, 1.4 + Math.random() * 0.6, 0.12, 2);
    return g;
};

const makeGravestone = () => {
    const stone = shadowed(new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.75, 0.16, 3, 0.08), std(0x8a8f99, { roughness: 1 })));
    stone.position.y = 0.3;
    stone.rotation.z = (Math.random() - 0.5) * 0.2;
    const g = new THREE.Group();
    g.add(stone);
    return g;
};

const makePyramid = (size) => {
    const p = shadowed(new THREE.Mesh(new THREE.ConeGeometry(size, size * 0.95, 4), std(0xe0b878, { flatShading: true, roughness: 1 })));
    p.rotation.y = Math.PI / 4;
    p.position.y = size * 0.47;
    const g = new THREE.Group();
    g.add(p);
    return g;
};

const makeRock = (color = 0x8a7a6a) => {
    const r = shadowed(new THREE.Mesh(new THREE.DodecahedronGeometry(0.3 + Math.random() * 0.4, 0), std(color, { flatShading: true, roughness: 1 })));
    r.scale.y = 0.6;
    r.rotation.set(Math.random(), Math.random(), Math.random());
    const g = new THREE.Group();
    g.add(r);
    return g;
};

const makeCactus = () => {
    const g = new THREE.Group();
    const mat = std(0x4f8f3a, { roughness: 0.9 });
    const h = 1.2 + Math.random() * 0.8;
    const body = shadowed(new THREE.Mesh(new THREE.CapsuleGeometry(0.16, h, 4, 10), mat));
    body.position.y = h / 2 + 0.16;
    g.add(body);
    [-1, 1].forEach((side) => {
        if (Math.random() < 0.3) return;
        const arm = shadowed(new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.45, 4, 8), mat));
        arm.position.set(side * 0.3, h * (0.45 + Math.random() * 0.25), 0);
        g.add(arm);
        const link = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.3, 8), mat);
        link.rotation.z = Math.PI / 2;
        link.position.set(side * 0.15, arm.position.y - 0.2, 0);
        g.add(link);
    });
    return g;
};

const makeCoral = () => {
    const g = new THREE.Group();
    const colors = [0xff6f91, 0xff9671, 0xffc75f, 0xc56cf0, 0xff5e78];
    const mat = std(colors[Math.floor(Math.random() * colors.length)], { roughness: 0.7 });
    for (let i = 0; i < 6; i++) {
        const h = 0.4 + Math.random() * 0.7;
        const c = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, h, 6), mat));
        c.position.set((Math.random() - 0.5) * 0.3, h / 2, (Math.random() - 0.5) * 0.3);
        c.rotation.set((Math.random() - 0.5) * 0.8, 0, (Math.random() - 0.5) * 0.8);
        g.add(c);
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), mat);
        tip.position.set(c.position.x + Math.sin(c.rotation.z) * -h / 2, h * 0.95, c.position.z + Math.sin(c.rotation.x) * h / 2);
        g.add(tip);
    }
    return g;
};

const makeSeaweed = (updaters) => {
    const g = new THREE.Group();
    const blades = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < blades; i++) {
        const h = 1.2 + Math.random() * 1.8;
        const blade = new THREE.Mesh(new THREE.ConeGeometry(0.08, h, 5), std(0x2e9e5b, { roughness: 0.6 }));
        const pivot = new THREE.Group();
        pivot.position.set((Math.random() - 0.5) * 0.3, 0, (Math.random() - 0.5) * 0.3);
        blade.position.y = h / 2;
        pivot.add(blade);
        g.add(pivot);
        const phase = Math.random() * 6;
        updaters.push((t) => { pivot.rotation.z = Math.sin(t * 1.3 + phase) * 0.18; pivot.rotation.x = Math.cos(t + phase) * 0.1; });
    }
    return g;
};

const makeFishSchool = (radius, y, color, updaters) => {
    const school = new THREE.Group();
    const mat = std(color, { roughness: 0.4, metalness: 0.2 });
    for (let i = 0; i < 7; i++) {
        const fish = new THREE.Group();
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), mat);
        body.scale.set(1.4, 0.7, 0.45);
        fish.add(body);
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.2, 4), mat);
        tail.rotation.z = Math.PI / 2;
        tail.position.x = -0.32;
        fish.add(tail);
        fish.position.set(radius + (Math.random() - 0.5), y + (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 1.2);
        fish.rotation.y = -Math.PI / 2;
        school.add(fish);
    }
    const speed = 0.12 + Math.random() * 0.12, phase = Math.random() * 6;
    updaters.push((t) => { school.rotation.y = t * speed + phase; });
    return school;
};

const makeBuilding = () => {
    const h = 3 + Math.random() * 9, w = 1.2 + Math.random() * 1.2;
    const windows = canvasTexture(64, 128, (ctx) => {
        ctx.fillStyle = '#05010f';
        ctx.fillRect(0, 0, 64, 128);
        for (let y = 4; y < 128; y += 8) for (let x = 4; x < 64; x += 8) {
            if (Math.random() < 0.45) {
                ctx.fillStyle = ['#00e5ff', '#ff2fb3', '#fff200', '#8a5cff'][Math.floor(Math.random() * 4)];
                ctx.fillRect(x, y, 4, 4);
            }
        }
    }, { repeat: [1, Math.max(1, Math.round(h / 4))] });
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), new THREE.MeshStandardMaterial({ color: 0x0a0618, emissive: 0xffffff, emissiveMap: windows, emissiveIntensity: 0.9, roughness: 0.4 }));
    b.position.y = h / 2;
    const g = new THREE.Group();
    g.add(b);
    return g;
};

const swirlTexture = (c1, c2) => canvasTexture(128, 128, (ctx) => {
    ctx.fillStyle = c1;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = c2;
    ctx.lineWidth = 9;
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 8; a += 0.1) {
        const r = a * 2.3;
        const x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r;
        a === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
});
const makeLollipop = () => {
    const g = new THREE.Group();
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 8), std(0xffffff, { roughness: 0.5 }));
    stick.position.y = 0.8;
    g.add(stick);
    const pairs = [['#ff6fb5', '#ffffff'], ['#7cd6ff', '#ffffff'], ['#ffd23c', '#ff6f3c'], ['#9dff9d', '#ff6fb5']];
    const [c1, c2] = pairs[Math.floor(Math.random() * pairs.length)];
    const face = new THREE.MeshStandardMaterial({ map: swirlTexture(c1, c2), roughness: 0.25 });
    const disc = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.12, 32), [std(c1, { roughness: 0.3 }), face, face]));
    disc.rotation.x = Math.PI / 2;
    disc.position.y = 1.9;
    g.add(disc);
    g.rotation.y = Math.random() * Math.PI * 2;
    return g;
};
const makeCandyCane = () => {
    const path = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1.2, 0), new THREE.Vector3(0, 1.7, 0),
        new THREE.Vector3(0.2, 1.95, 0), new THREE.Vector3(0.45, 1.85, 0), new THREE.Vector3(0.5, 1.6, 0)
    ]);
    const stripes = canvasTexture(64, 64, (ctx) => {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 64, 64);
        ctx.fillStyle = '#e8283a';
        for (let i = -64; i < 128; i += 22) {
            ctx.beginPath();
            ctx.moveTo(i, 0); ctx.lineTo(i + 10, 0); ctx.lineTo(i + 74, 64); ctx.lineTo(i + 64, 64);
            ctx.fill();
        }
    }, { repeat: [10, 1] });
    const cane = shadowed(new THREE.Mesh(new THREE.TubeGeometry(path, 40, 0.09, 10), new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.3 })));
    const g = new THREE.Group();
    g.add(cane);
    g.rotation.y = Math.random() * Math.PI * 2;
    return g;
};
const makeGumdrop = () => {
    const colors = [0xff5c8a, 0x5cd6ff, 0xffd23c, 0x7cff8a, 0xb67cff, 0xff9a3c];
    const drop = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.4, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        std(colors[Math.floor(Math.random() * colors.length)], { roughness: 0.25, emissiveIntensity: 0.1 })));
    drop.scale.y = 1.2;
    const g = new THREE.Group();
    g.add(drop);
    g.scale.setScalar(0.7 + Math.random() * 0.8);
    return g;
};

const makePlanet = (radius, colors, ring = false) => {
    const tex = canvasTexture(256, 128, (ctx) => {
        for (let y = 0; y < 128; y += 4) {
            ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)];
            ctx.fillRect(0, y, 256, 4 + Math.random() * 6);
        }
    });
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 20), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, fog: false })));
    if (ring) {
        const r = new THREE.Mesh(new THREE.RingGeometry(radius * 1.4, radius * 2.1, 48),
            new THREE.MeshBasicMaterial({ color: 0xd9c7a0, side: THREE.DoubleSide, transparent: true, opacity: 0.7, fog: false }));
        r.rotation.x = Math.PI / 2.4;
        g.add(r);
    }
    return g;
};

// --- Course de karts : boîtes à objets, bananes, bombes, bordures ---
const makeItemBox = (updaters) => {
    const tex = canvasTexture(256, 256, (ctx) => {
        const g = ctx.createLinearGradient(0, 0, 256, 256);
        ['#ff4d4d', '#ffb84d', '#fff04d', '#4dff88', '#4dc3ff', '#b84dff'].forEach((c, i, a) => g.addColorStop(i / (a.length - 1), c));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(12, 12, 232, 232);
        ctx.font = '900 180px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 14;
        ctx.strokeStyle = '#333';
        ctx.strokeText('?', 128, 140);
        ctx.fillStyle = '#ffffff';
        ctx.fillText('?', 128, 140);
    });
    const box = new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.8, 0.8, 3, 0.1),
        new THREE.MeshStandardMaterial({ map: tex, transparent: true, opacity: 0.88, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.35, roughness: 0.2 }));
    const g = new THREE.Group();
    box.position.y = 1.2;
    g.add(box);
    const phase = Math.random() * 6;
    updaters.push((t) => { box.rotation.y = t * 1.5 + phase; box.rotation.x = Math.sin(t + phase) * 0.3; box.position.y = 1.2 + Math.sin(t * 2 + phase) * 0.15; });
    return g;
};
const makeBanana = () => {
    const path = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.35, 0.1, 0), new THREE.Vector3(0, -0.15, 0), new THREE.Vector3(0.35, 0.12, 0));
    const banana = shadowed(new THREE.Mesh(new THREE.TubeGeometry(path, 16, 0.11, 10), std(0xffd93b, { roughness: 0.5 })));
    banana.position.y = 0.2;
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.12, 6), std(0x5a3a1a));
    tip.position.set(0.37, 0.33, 0);
    const g = new THREE.Group();
    g.add(banana, tip);
    g.scale.setScalar(1.3);
    return g;
};
const makeBomb = () => {
    const g = new THREE.Group();
    const body = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.38, 20, 14), std(0x1d1d24, { roughness: 0.3, metalness: 0.4 })));
    body.position.y = 0.38;
    g.add(body);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.12, 10), std(0x777788, { metalness: 0.6 }));
    cap.position.y = 0.8;
    g.add(cap);
    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 6), std(0xc8a060));
    fuse.position.set(0.04, 0.94, 0);
    fuse.rotation.z = -0.4;
    g.add(fuse);
    const spark = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffb020 }));
    spark.position.set(0.09, 1.04, 0);
    g.add(spark);
    [[-0.38, 0], [0.38, 0]].forEach(([x]) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), std(0xffffff));
        eye.position.set(x * 0.3, 0.45, 0.33);
        g.add(eye);
    });
    return g;
};
const kerbTexture = () => canvasTexture(64, 64, (ctx) => {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#e8283a'; ctx.fillRect(0, 0, 32, 64);
}, { repeat: [24, 1] });

// Particules (neige, bulles, étoiles, lucioles)
const makeParticles = ({ type, color = 0xffffff, count = 400, size = 0.15 }, center, maxDim, groundY, updaters) => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const R = type === 'stars' ? maxDim * 7 : maxDim * 1.6;
    const H = maxDim * 1.2;
    for (let i = 0; i < count; i++) {
        if (type === 'stars') {
            const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2;
            const s = Math.sqrt(1 - u * u);
            pos.set([center.x + R * s * Math.cos(th), Math.abs(u) * R * 0.8 - R * 0.1, center.z + R * s * Math.sin(th)], i * 3);
        } else {
            pos.set([center.x + (Math.random() * 2 - 1) * R, groundY + Math.random() * H, center.z + (Math.random() * 2 - 1) * R], i * 3);
        }
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
        color, size, map: getPuffTexture(), transparent: true, depthWrite: false,
        sizeAttenuation: type !== 'stars', fog: type !== 'stars',
        blending: type === 'fireflies' ? THREE.AdditiveBlending : THREE.NormalBlending
    });
    if (type === 'stars') mat.size = 2.5;
    const points = new THREE.Points(geo, mat);
    if (type === 'snow' || type === 'bubbles' || type === 'fireflies') {
        const dir = type === 'snow' ? -1 : 1;
        const speed = type === 'snow' ? 0.6 : type === 'bubbles' ? 0.9 : 0.15;
        updaters.push((t, dt) => {
            const a = geo.attributes.position.array;
            for (let i = 0; i < count; i++) {
                a[i * 3 + 1] += dir * speed * dt * (0.6 + (i % 7) * 0.08);
                a[i * 3] += Math.sin(t + i) * 0.004;
                if (dir < 0 && a[i * 3 + 1] < groundY) a[i * 3 + 1] = groundY + H;
                if (dir > 0 && a[i * 3 + 1] > groundY + H) a[i * 3 + 1] = groundY;
            }
            geo.attributes.position.needsUpdate = true;
            if (type === 'fireflies') mat.opacity = 0.6 + 0.4 * Math.sin(t * 3);
        });
    }
    return points;
};

// ===================== Univers de jeux vidéo : personnages et décors =====================
const SKIN = 0xffd2a6;
const pixelTex = (draw, size = 16) => {
    const t = canvasTexture(size, size, draw);
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    return t;
};
const noisePixels = (ctx, base, alt, n = 16, density = 0.35) => {
    ctx.fillStyle = base; ctx.fillRect(0, 0, n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (Math.random() < density) { ctx.fillStyle = alt[Math.floor(Math.random() * alt.length)]; ctx.fillRect(x, y, 1, 1); }
};
const eyes = (g, y, z, spread = 0.07, r = 0.035, pupil = 0x1a1a2e) => {
    [-spread, spread].forEach((x) => {
        const w = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), std(0xffffff, { roughness: 0.3 }));
        w.position.set(x, y, z);
        g.add(w);
        const p = new THREE.Mesh(new THREE.SphereGeometry(r * 0.5, 8, 6), std(pupil));
        p.position.set(x, y, z + r * 0.7);
        g.add(p);
    });
};

// --- Pions-personnages (couleur = couleur de l'équipe) ---
const pawnKart = (color) => {
    const g = new THREE.Group();
    const body = shadowed(new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.16, 0.34, 3, 0.05), std(color, { roughness: 0.3, metalness: 0.3 })));
    body.position.y = 0.14;
    g.add(body);
    const nose = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.1, 0.26, 2, 0.04), std(color, { roughness: 0.3, metalness: 0.3 }));
    nose.position.set(0.3, 0.12, 0);
    g.add(nose);
    [[0.17, 0.18], [0.17, -0.18], [-0.17, 0.18], [-0.17, -0.18]].forEach(([x, z]) => {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.07, 14), std(0x1a1a1a));
        w.rotation.x = Math.PI / 2;
        w.position.set(x, 0.08, z);
        g.add(w);
    });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), std(SKIN));
    head.position.set(-0.05, 0.36, 0);
    g.add(head);
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 10, 0, Math.PI * 2, 0, Math.PI / 1.8), std(0xffffff, { roughness: 0.2 }));
    helmet.position.copy(head.position);
    helmet.rotation.z = 0.5;
    g.add(helmet);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 16), std(0x222222));
    wheel.position.set(0.08, 0.3, 0);
    wheel.rotation.y = Math.PI / 2;
    g.add(wheel);
    return g;
};
const pawnGorilla = (color) => {
    const g = new THREE.Group();
    const fur = std(0x6b3e1f, { roughness: 0.9 }), tan = std(0xd9a066, { roughness: 0.8 });
    const body = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), fur));
    body.scale.set(1, 1.1, 0.9);
    body.position.y = 0.26;
    g.add(body);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), tan);
    belly.position.set(0, 0.24, 0.1);
    belly.scale.set(1, 1.1, 0.6);
    g.add(belly);
    const head = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), fur));
    head.position.y = 0.56;
    g.add(head);
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), tan);
    muzzle.scale.set(1.3, 0.8, 0.8);
    muzzle.position.set(0, 0.52, 0.11);
    g.add(muzzle);
    eyes(g, 0.6, 0.12, 0.05, 0.03);
    [-1, 1].forEach((s) => {
        const arm = shadowed(new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.28, 4, 8), fur));
        arm.position.set(s * 0.25, 0.22, 0.02);
        arm.rotation.z = s * 0.25;
        g.add(arm);
    });
    const tie = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 4), std(color, { roughness: 0.4 }));
    tie.rotation.x = Math.PI;
    tie.position.set(0, 0.33, 0.2);
    g.add(tie);
    const knot = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.04), std(color));
    knot.position.set(0, 0.42, 0.19);
    g.add(knot);
    return g;
};
const pawnPlumber = (color) => {
    const g = new THREE.Group();
    const overalls = std(0x2949c8, { roughness: 0.7 }), shirt = std(color, { roughness: 0.6 });
    [-0.06, 0.06].forEach((x) => {
        const shoe = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.06, 0.14, 2, 0.02), std(0x5a3216));
        shoe.position.set(x, 0.03, 0.02);
        g.add(shoe);
    });
    const legs = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.2, 14), overalls));
    legs.position.y = 0.15;
    g.add(legs);
    const torso = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.17, 14), shirt));
    torso.position.y = 0.33;
    g.add(torso);
    const bib = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.1, 0.04), overalls);
    bib.position.set(0, 0.33, 0.12);
    g.add(bib);
    [-0.04, 0.04].forEach((x) => {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 4), std(0xffd23c, { metalness: 0.6 }));
        b.position.set(x, 0.37, 0.14);
        g.add(b);
    });
    const head = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), std(SKIN)));
    head.position.y = 0.52;
    g.add(head);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), std(0xffb894));
    nose.position.set(0, 0.5, 0.12);
    g.add(nose);
    const stache = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.03, 0.03, 2, 0.01), std(0x2a1a0e));
    stache.position.set(0, 0.46, 0.115);
    g.add(stache);
    eyes(g, 0.55, 0.1, 0.04, 0.022, 0x1d4ed8);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), shirt);
    cap.position.y = 0.55;
    g.add(cap);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 14, 1, false, -Math.PI / 2, Math.PI), shirt);
    brim.position.set(0, 0.56, 0.08);
    g.add(brim);
    return g;
};
const blockFaceTex = () => pixelTex((ctx) => {
    ctx.fillStyle = '#e0ac7d'; ctx.fillRect(0, 0, 8, 8);
    ctx.fillStyle = '#4a2f1b'; ctx.fillRect(0, 0, 8, 2); ctx.fillRect(0, 2, 1, 1); ctx.fillRect(7, 2, 1, 1);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(1, 4, 2, 1); ctx.fillRect(5, 4, 2, 1);
    ctx.fillStyle = '#3d4fd6'; ctx.fillRect(2, 4, 1, 1); ctx.fillRect(5, 4, 1, 1);
    ctx.fillStyle = '#8a5a3c'; ctx.fillRect(3, 6, 2, 1);
}, 8);
const pawnBlocky = (color) => {
    const g = new THREE.Group();
    const skin = std(0xe0ac7d, { roughness: 0.9 }), pants = std(0x3b4fb0, { roughness: 0.9 }), shirt = std(color, { roughness: 0.9 });
    const box = (w, h, d, mat, x, y, z) => { const m = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)); m.position.set(x, y, z); g.add(m); return m; };
    box(0.08, 0.24, 0.08, pants, -0.045, 0.12, 0);
    box(0.08, 0.24, 0.08, pants, 0.045, 0.12, 0);
    box(0.17, 0.24, 0.09, shirt, 0, 0.36, 0);
    box(0.07, 0.24, 0.07, skin, -0.125, 0.36, 0);
    box(0.07, 0.24, 0.07, skin, 0.125, 0.36, 0);
    const hair = std(0x4a2f1b, { roughness: 1 });
    const head = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.17, 0.17), [skin, skin, hair, skin, new THREE.MeshStandardMaterial({ map: blockFaceTex(), roughness: 0.9 }), skin]));
    head.position.y = 0.565;
    g.add(head);
    return g;
};
const pawnChomper = (color) => {
    const g = new THREE.Group();
    const mat = std(color, { roughness: 0.35, emissive: color, emissiveIntensity: 0.25, side: THREE.DoubleSide });
    const ball = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 16, 0.45, Math.PI * 2 - 0.9), mat));
    ball.rotation.y = Math.PI / 2; // bouche tournée vers la caméra
    ball.position.y = 0.26;
    g.add(ball);
    const inside = new THREE.Mesh(new THREE.CircleGeometry(0.235, 20), std(0x3a0a0a, { side: THREE.DoubleSide }));
    inside.position.y = 0.26;
    g.add(inside);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), std(0x111111));
    eye.position.set(0.06, 0.4, 0.13);
    g.add(eye);
    return g;
};
const pawnHedgehog = (color) => {
    const g = new THREE.Group();
    const fur = std(color, { roughness: 0.5 });
    const body = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 14), fur));
    body.position.y = 0.36;
    g.add(body);
    for (let i = 0; i < 5; i++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.26, 8), fur);
        const a = -0.9 + i * 0.45;
        spike.position.set(Math.sin(a) * 0.1, 0.42 + Math.cos(a) * 0.08, -0.17);
        spike.rotation.set(-1.9, 0, a * 0.6);
        spike.castShadow = true;
        g.add(spike);
    }
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), std(0xf4c99a));
    muzzle.scale.set(1.2, 0.8, 0.9);
    muzzle.position.set(0, 0.31, 0.14);
    g.add(muzzle);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), std(0x111111));
    nose.position.set(0, 0.33, 0.24);
    g.add(nose);
    eyes(g, 0.42, 0.16, 0.05, 0.04, 0x16a34a);
    [-0.08, 0.08].forEach((x) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 8), fur);
        leg.position.set(x, 0.12, 0);
        g.add(leg);
        const shoe = shadowed(new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.07, 0.17, 2, 0.03), std(0xdc2626, { roughness: 0.4 })));
        shoe.position.set(x, 0.04, 0.03);
        g.add(shoe);
        const band = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.025, 0.06), std(0xffffff));
        band.position.set(x, 0.06, 0.02);
        g.add(band);
    });
    return g;
};

// --- Décors ---
const makeBarrel = () => {
    const g = new THREE.Group();
    const wood = std(0x8b5a2b, { roughness: 0.8 });
    const b = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.6, 16), wood));
    b.position.y = 0.3;
    g.add(b);
    [0.12, 0.48].forEach((y) => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.305, 0.025, 6, 20), std(0x333333, { metalness: 0.6 }));
        ring.rotation.x = Math.PI / 2;
        ring.position.y = y;
        g.add(ring);
    });
    return g;
};
const makeGirders = (d) => {
    // Échafaudages rouges inclinés, avec tonneaux, derrière le plateau
    const red = std(0xc0392b, { roughness: 0.5, metalness: 0.3 });
    const holes = canvasTexture(128, 16, (ctx) => {
        ctx.fillStyle = '#c0392b'; ctx.fillRect(0, 0, 128, 16);
        ctx.fillStyle = '#5a1510';
        for (let x = 4; x < 128; x += 16) { ctx.beginPath(); ctx.moveTo(x, 13); ctx.lineTo(x + 6, 3); ctx.lineTo(x + 12, 13); ctx.fill(); }
    }, { repeat: [6, 1] });
    const girderMat = new THREE.MeshStandardMaterial({ map: holes, roughness: 0.5, metalness: 0.3 });
    const W = d.maxDim * 1.3;
    for (let i = 0; i < 4; i++) {
        const y = d.groundY + 1.2 + i * 1.6;
        const beam = shadowed(new THREE.Mesh(new THREE.BoxGeometry(W, 0.22, 0.6), [red, red, red, red, girderMat, girderMat]));
        beam.position.set(d.center.x, y, d.center.z - d.maxDim * 1.05);
        beam.rotation.z = (i % 2 ? 1 : -1) * 0.05;
        d.add(beam);
        for (let k = 0; k < 3; k++) {
            const barrel = makeBarrel();
            barrel.rotation.x = Math.PI / 2;
            barrel.position.set(d.center.x + (Math.random() - 0.5) * W * 0.8, y + 0.4, d.center.z - d.maxDim * 1.05);
            d.add(barrel);
        }
    }
    const ladderMat = std(0x46c0e8, { roughness: 0.5 });
    [-0.3, 0.25].forEach((fx) => {
        const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6.4, 0.08), ladderMat);
        ladder.position.set(d.center.x + fx * W, d.groundY + 3.2, d.center.z - d.maxDim * 1.05 + 0.35);
        d.add(ladder);
    });
};
const makeBananaBunch = () => {
    const g = new THREE.Group();
    for (let i = 0; i < 4; i++) { const b = makeBanana(); b.rotation.set(0, i * 0.5, 0.4 * i); b.position.y = i * 0.05; g.add(b); }
    return g;
};

const brickTex = () => canvasTexture(64, 64, (ctx) => {
    ctx.fillStyle = '#e8d8c8'; ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#b5502a';
    for (let r = 0; r < 4; r++) for (let c = -1; c < 2; c++) ctx.fillRect(c * 32 + (r % 2) * 16 + 2, r * 16 + 2, 28, 12);
});
const questionTex = () => canvasTexture(64, 64, (ctx) => {
    ctx.fillStyle = '#f5a623'; ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#ffd23c'; ctx.fillRect(4, 4, 56, 56);
    ctx.fillStyle = '#7a4a10'; [[8, 8], [52, 8], [8, 52], [52, 52]].forEach(([x, y]) => ctx.fillRect(x, y, 4, 4));
    ctx.font = '900 40px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#7a4a10'; ctx.fillText('?', 34, 36);
    ctx.fillStyle = '#ffffff'; ctx.fillText('?', 32, 34);
});
const makePipe = () => {
    const g = new THREE.Group();
    const green = std(0x2fb344, { roughness: 0.35 });
    const h = 0.8 + Math.random() * 1.2;
    const body = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, h, 20), green));
    body.position.y = h / 2;
    g.add(body);
    const lip = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.3, 20), green));
    lip.position.y = h + 0.15;
    g.add(lip);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.4, 20), std(0x0a2a0a));
    hole.rotation.x = -Math.PI / 2;
    hole.position.y = h + 0.31;
    g.add(hole);
    return g;
};
const makeMushroom = () => {
    const g = new THREE.Group();
    const stem = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.3, 14), std(0xfff3dc)));
    stem.position.y = 0.15;
    g.add(stem);
    const dots = canvasTexture(128, 64, (ctx) => {
        ctx.fillStyle = '#e52521'; ctx.fillRect(0, 0, 128, 64);
        ctx.fillStyle = '#ffffff'; [[20, 20], [64, 14], [108, 22], [42, 44], [88, 46]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill(); });
    });
    const cap = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ map: dots, roughness: 0.4 })));
    cap.position.y = 0.28;
    g.add(cap);
    eyes(g, 0.2, 0.17, 0.05, 0.03);
    return g;
};
const makeBlockRow = (d, updaters) => {
    const q = new THREE.MeshStandardMaterial({ map: questionTex(), roughness: 0.4, emissive: 0x553300, emissiveIntensity: 0.3 });
    const br = new THREE.MeshStandardMaterial({ map: brickTex(), roughness: 0.8 });
    const g = new THREE.Group();
    for (let i = 0; i < 5; i++) {
        const b = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), i % 2 ? q : br));
        b.position.x = i * 0.7;
        g.add(b);
    }
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 20), std(0xffd23c, { metalness: 0.8, roughness: 0.2, emissive: 0x806000, emissiveIntensity: 0.4 }));
    coin.rotation.x = Math.PI / 2;
    coin.position.set(1.4, 0.8, 0);
    g.add(coin);
    const ph = Math.random() * 6;
    updaters.push((t) => { coin.rotation.z = t * 3 + ph; coin.position.y = 0.8 + Math.abs(Math.sin(t * 2 + ph)) * 0.2; });
    return g;
};
const makeHill = () => {
    const g = new THREE.Group();
    const r = 1.5 + Math.random() * 2;
    const hill = shadowed(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), std(0x55c34a, { roughness: 0.9 })));
    hill.scale.y = 1.2;
    g.add(hill);
    [[0.3, 0.6], [-0.4, 0.4]].forEach(([x, y]) => {
        const eye = new THREE.Mesh(new THREE.CapsuleGeometry(0.08 * r, 0.18 * r, 4, 8), std(0x111111));
        eye.position.set(x * r * 0.4 + (x > 0 ? 0.1 : -0.1) * r, y * r, r * 0.8);
        g.add(eye);
    });
    return g;
};

const cubeMats = () => {
    const grassTop = new THREE.MeshStandardMaterial({ roughness: 1, map: pixelTex((ctx) => noisePixels(ctx, '#5da83a', ['#4f9631', '#6fbf45', '#468a2c'])) });
    const grassSide = new THREE.MeshStandardMaterial({ roughness: 1, map: pixelTex((ctx) => { noisePixels(ctx, '#8b5a34', ['#7a4c2a', '#9c6a40', '#6e4426']); ctx.fillStyle = '#5da83a'; ctx.fillRect(0, 0, 16, 3); for (let x = 0; x < 16; x++) if (Math.random() < 0.5) ctx.fillRect(x, 3, 1, 1); }) });
    const dirt = new THREE.MeshStandardMaterial({ roughness: 1, map: pixelTex((ctx) => noisePixels(ctx, '#8b5a34', ['#7a4c2a', '#9c6a40', '#6e4426'])) });
    const log = new THREE.MeshStandardMaterial({ roughness: 1, map: pixelTex((ctx) => { noisePixels(ctx, '#6b4a2b', ['#5a3c22', '#7a5634'], 16, 0.3); ctx.fillStyle = '#4e351e'; for (let x = 1; x < 16; x += 4) ctx.fillRect(x, 0, 1, 16); }) });
    const leaf = new THREE.MeshStandardMaterial({ roughness: 1, map: pixelTex((ctx) => noisePixels(ctx, '#3f8f2e', ['#2f7524', '#4ea33a', '#2a6620'], 16, 0.5)) });
    const stone = new THREE.MeshStandardMaterial({ roughness: 1, map: pixelTex((ctx) => noisePixels(ctx, '#8a8a8a', ['#7a7a7a', '#9a9a9a', '#6d6d6d'])) });
    const planks = new THREE.MeshStandardMaterial({ roughness: 1, map: pixelTex((ctx) => { noisePixels(ctx, '#b0884f', ['#a07a45', '#bf955a'], 16, 0.3); ctx.fillStyle = '#7a5a30'; [3, 7, 11, 15].forEach((y) => ctx.fillRect(0, y, 16, 1)); }) });
    return { grass: [grassSide, grassSide, grassTop, dirt, grassSide, grassSide], dirt, log, leaf, stone, planks };
};
const voxelWorld = (d) => {
    const m = cubeMats();
    const cells = { grass: [], log: [], leaf: [], stone: [] };
    const free = (x, z) => !(Math.abs(x - d.center.x) < d.bw / 2 + 1 && Math.abs(z - d.center.z) < d.bd / 2 + 1) && !(z > d.center.z + d.bd / 2 && Math.abs(x - d.center.x) < d.bw * 0.75);
    // Collines en blocs
    for (let h = 0; h < 14; h++) {
        const cx = d.center.x + (Math.random() * 2 - 1) * d.maxDim * 1.8, cz = d.center.z + (Math.random() * 2 - 1) * d.maxDim * 1.8;
        const r = 1 + Math.floor(Math.random() * 3);
        for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) {
            const px = Math.round(cx) + x, pz = Math.round(cz) + z;
            if (!free(px, pz)) continue;
            const height = Math.max(0, r - Math.max(Math.abs(x), Math.abs(z)) + (Math.random() < 0.3 ? 1 : 0));
            for (let y = 0; y < height; y++) cells[y === height - 1 ? 'grass' : 'stone'].push([px, y, pz]);
        }
    }
    // Arbres en blocs
    for (let i = 0; i < 18; i++) {
        const x = Math.round(d.center.x + (Math.random() * 2 - 1) * d.maxDim * 1.7), z = Math.round(d.center.z + (Math.random() * 2 - 1) * d.maxDim * 1.7);
        if (!free(x, z)) continue;
        const h = 3 + Math.floor(Math.random() * 2);
        for (let y = 0; y < h; y++) cells.log.push([x, y, z]);
        for (let lx = -1; lx <= 1; lx++) for (let lz = -1; lz <= 1; lz++) for (let ly = 0; ly < 2; ly++) cells.leaf.push([x + lx, h - 1 + ly, z + lz]);
        cells.leaf.push([x, h + 1, z]);
    }
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const dummy = new THREE.Object3D();
    Object.entries(cells).forEach(([k, list]) => {
        if (!list.length) return;
        const inst = new THREE.InstancedMesh(geo, m[k], list.length);
        list.forEach(([x, y, z], i) => { dummy.position.set(x, d.groundY + 0.5 + y, z); dummy.updateMatrix(); inst.setMatrixAt(i, dummy.matrix); });
        inst.castShadow = true;
        inst.receiveShadow = true;
        d.add(inst);
    });
};

const makeGhost = (color) => {
    const g = new THREE.Group();
    const mat = std(color, { roughness: 0.4, emissive: color, emissiveIntensity: 0.4 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.4, 18), mat);
    body.position.y = 0.2;
    g.add(body);
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.35, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat);
    top.position.y = 0.4;
    g.add(top);
    for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.16, 6), mat);
        skirt.rotation.x = Math.PI;
        skirt.position.set(Math.cos(a) * 0.26, -0.07, Math.sin(a) * 0.26);
        g.add(skirt);
    }
    eyes(g, 0.48, 0.28, 0.12, 0.08, 0x1d4ed8);
    g.scale.setScalar(1.6);
    return g;
};
const mazeWorld = (d) => {
    const wall = std(0x0a0a40, { emissive: 0x2244ff, emissiveIntensity: 0.7, roughness: 0.3 });
    const R = Math.hypot(d.bw, d.bd) / 2 + 1;
    for (let ring = 0; ring < 3; ring++) {
        const r = R + ring * 2.2;
        const segs = Math.round(2 * Math.PI * r / 1.6);
        for (let i = 0; i < segs; i++) {
            if (Math.random() < 0.35) continue;
            const a = (i / segs) * Math.PI * 2;
            if (Math.sin(a) > 0.75 && ring === 0) continue; // ouvert devant la caméra
            const w = shadowed(new THREE.Mesh(new RoundedBoxGeometry(2 * Math.PI * r / segs * 0.9, 0.5, 0.3, 2, 0.1), wall));
            w.position.set(d.center.x + Math.cos(a) * r, d.groundY + 0.25, d.center.z + Math.sin(a) * r);
            w.rotation.y = -a + Math.PI / 2;
            d.add(w);
            if (i % 2 === 0) {
                const dot = new THREE.Mesh(new THREE.SphereGeometry(i % 6 === 0 ? 0.2 : 0.08, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd8b0 }));
                dot.position.set(d.center.x + Math.cos(a) * (r + 1.1), d.groundY + 0.3, d.center.z + Math.sin(a) * (r + 1.1));
                d.add(dot);
            }
        }
    }
    [0xff3b3b, 0xffb8ff, 0x3bf0ff, 0xffb347].forEach((c, i) => {
        const ghost = makeGhost(c);
        const orbit = new THREE.Group();
        orbit.position.set(d.center.x, 0, d.center.z);
        ghost.position.set(R + 1.1, d.groundY + 0.4, 0);
        orbit.add(ghost);
        d.add(orbit);
        const sp = 0.15 + i * 0.04, ph = i * 1.6;
        d.updaters.push((t) => { orbit.rotation.y = t * sp + ph; ghost.position.y = d.groundY + 0.5 + Math.sin(t * 2 + i) * 0.15; });
    });
};

const checkerTex = (c1, c2, rep) => canvasTexture(64, 64, (ctx) => {
    ctx.fillStyle = c1; ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = c2; ctx.fillRect(0, 0, 32, 32); ctx.fillRect(32, 32, 32, 32);
}, { repeat: rep });
const speedWorld = (d) => {
    const chk = new THREE.MeshStandardMaterial({ map: checkerTex('#c46a1f', '#8a4214', [24, 2]), roughness: 0.8 });
    [[-1.2, -1.6, 0.3], [1.4, -1.4, -0.4], [0, -2.2, 0]].forEach(([fx, fz, rot], i) => {
        const R = 1.8 + i * 0.6;
        const loop = shadowed(new THREE.Mesh(new THREE.TorusGeometry(R, 0.35, 12, 48), chk));
        loop.position.set(d.center.x + fx * d.maxDim * 0.75, d.groundY + R, d.center.z + fz * d.maxDim * 0.6);
        loop.rotation.y = rot;
        d.add(loop);
    });
    const gold = std(0xffd23c, { metalness: 0.9, roughness: 0.15, emissive: 0x7a5a00, emissiveIntensity: 0.4 });
    for (let i = 0; i < 26; i++) {
        const a = Math.random() * Math.PI * 2, r = d.maxDim * (0.7 + Math.random() * 0.9);
        const x = d.center.x + Math.cos(a) * r, z = d.center.z + Math.sin(a) * r;
        if (Math.abs(x - d.center.x) < d.bw / 2 + 0.5 && Math.abs(z - d.center.z) < d.bd / 2 + 0.5) continue;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 8, 24), gold);
        ring.position.set(x, d.groundY + 1 + Math.random(), z);
        d.add(ring);
        const ph = Math.random() * 6;
        d.updaters.push((t) => { ring.rotation.y = t * 2.5 + ph; });
    }
    const steel = std(0xc8ccd4, { metalness: 0.8, roughness: 0.25 });
    d.scatter(10, () => {
        const g = new THREE.Group();
        for (let k = 0; k < 4; k++) { const s = shadowed(new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.45, 8), steel)); s.position.set(k * 0.25 - 0.375, 0.22, 0); g.add(s); }
        return g;
    }, { min: 0.65, max: 1.3 });
    d.scatter(14, () => makePalm(2.4 + Math.random() * 1.5), { min: 0.8, max: 2.0 });
};

// ===================== Thèmes =====================
const T = (o) => o;
export const THEMES = {
    bois: T({
        label: 'Bois classique',
        sky: [[0, '#5aa9e6'], [0.5, '#a9d6f5'], [1, '#eaf4fb']], fog: 0xcfe6f5, exposure: 1.05,
        hemi: [0xffffff, 0xd6c8a8, 0.9], sun: [0xfff3d6, 1.5, 'front'],
        tiles: { normal: 0xf5e6c8, normalAlt: 0xe9d3a6, bonus: 0x4ade80, malus: 0xf87171, start: 0x34d399, end: 0xfbbf24 }, glow: 0.12,
        slab: { wood: true }, frame: { wood: true, color: 0xd9a46a },
        ground: { color: 0xa3d98f }, clouds: [0xffffff, 0xd5e0f0],
        decor: (d) => d.scatter(30, makeLeafyTree)
    }),
    vice: T({
        label: 'Vice City (coucher de soleil)',
        sky: [[0, '#1b0b3a'], [0.3, '#5b1a8c'], [0.55, '#e0407e'], [0.78, '#ff8a3d'], [1, '#ffd36b']], fog: 0xff8f6b, exposure: 1.12,
        hemi: [0xffd6e8, 0x4a2a6a, 1.35], sun: [0xffa35c, 2.0, 'back'], rim: [0x4ee6ff, 0.5],
        tiles: { normal: 0xffd3e6, normalAlt: 0xbff3ee, bonus: 0x5cf2a6, malus: 0xff5a7e, start: 0x4ee6ff, end: 0xffc24a }, glow: 0.3,
        slab: { color: 0x1c1030, roughness: 0.25, metalness: 0.5 }, frame: { color: 0x120a20, metalness: 0.6, neon: [0xff2fb3, 0x2ff3ff] },
        ground: { color: 0xf2d0a0, r: 1.9 }, water: { color: 0x168fa8, emissive: 0x3a0f3a }, clouds: [0xffc6a8, 0xb06cc0],
        decor: (d) => {
            d.scatter(22, () => makePalm(), { min: 0.62, max: 1.8 });
            const sun = makeRetroSun(d.maxDim * 2.4);
            sun.position.set(d.center.x, d.maxDim * 0.55, d.center.z - d.maxDim * 6);
            d.add(sun);
        }
    }),
    stade: T({
        label: 'Stade olympique',
        sky: [[0, '#3d8be0'], [0.6, '#9fd0f5'], [1, '#e8f4fc']], fog: 0xd6eaf7, exposure: 1.05,
        hemi: [0xffffff, 0x7fae6a, 1.0], sun: [0xfff6e0, 1.6, 'front'],
        tiles: { normal: 0xffffff, normalAlt: 0xf1f1f1, bonus: 0x3ccf6e, malus: 0xf05252, start: 0x3b82f6, end: 0xffc21a }, glow: 0.15,
        slab: { color: 0x2b5fb3, roughness: 0.7 }, frame: { color: 0xffffff, roughness: 0.6 },
        ground: { stripes: ['#3f8f3a', '#4b9e45'] }, clouds: [0xffffff, 0xdde6f0],
        decor: (d) => {
            const inner = Math.hypot(d.bw, d.bd) / 2 + 0.8, lanes = 6, laneW = 0.45, outer = inner + lanes * laneW;
            const track = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 96), std(0xc1443a, { roughness: 1 }));
            track.rotation.x = -Math.PI / 2;
            track.position.set(d.center.x, d.groundY + 0.02, d.center.z);
            track.receiveShadow = true;
            d.add(track);
            for (let i = 0; i <= lanes; i++) {
                const r = inner + i * laneW;
                const line = new THREE.Mesh(new THREE.RingGeometry(r - 0.025, r + 0.025, 96), new THREE.MeshBasicMaterial({ color: 0xffffff }));
                line.rotation.x = -Math.PI / 2;
                line.position.set(d.center.x, d.groundY + 0.03, d.center.z);
                d.add(line);
            }
            // Tribunes (ouvertes côté caméra)
            const seats = [0xe63946, 0xf1c40f, 0x2a9df4, 0xffffff, 0x2ecc71];
            const segs = 30;
            for (let k = 0; k < 4; k++) {
                const r = outer + 1.2 + k * 0.7;
                for (let i = 0; i < segs; i++) {
                    const a = (i / segs) * Math.PI * 2;
                    if (Math.abs(Math.atan2(Math.cos(a), Math.sin(a))) < 0.7) continue;
                    const w = (2 * Math.PI * r / segs) * 0.96, h = 0.35 * (k + 1);
                    const block = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.7), std(seats[(i + k) % seats.length], { roughness: 0.7 })));
                    block.position.set(d.center.x + Math.sin(a) * r, d.groundY + h / 2, d.center.z + Math.cos(a) * r);
                    block.rotation.y = a;
                    d.add(block);
                }
            }
            // Pylônes d'éclairage
            [0.8, 2.35, 3.9, 5.5].forEach((a) => {
                const r = outer + 5;
                const pole = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 7, 8), std(0x9aa3ad, { metalness: 0.6, roughness: 0.4 })));
                pole.position.set(d.center.x + Math.sin(a) * r, d.groundY + 3.5, d.center.z + Math.cos(a) * r);
                d.add(pole);
                const head = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 0.2), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffee, emissiveIntensity: 1.2 }));
                head.position.set(pole.position.x, d.groundY + 7.2, pole.position.z);
                head.lookAt(d.center.x, d.groundY, d.center.z);
                d.add(head);
            });
        }
    }),
    espace: T({
        label: 'Espace',
        sky: [[0, '#02010a'], [0.6, '#0d0826'], [1, '#1b1145']], fog: 0x0d0826, exposure: 1.1,
        hemi: [0xb8c8ff, 0x1a1040, 0.9], sun: [0xffffff, 1.8, 'front'], rim: [0x7a5cff, 0.8],
        tiles: { normal: 0xe3e8f2, normalAlt: 0xcdd6e6, bonus: 0x39ff88, malus: 0xff3d6e, start: 0x00e5ff, end: 0xffd23c }, glow: 0.45, tileMetal: 0.4,
        slab: { color: 0x2a2f3a, roughness: 0.3, metalness: 0.8 }, frame: { color: 0x15181f, metalness: 0.8, neon: [0x00e5ff, 0x8a5cff] },
        particles: { type: 'stars', count: 1500 },
        decor: (d) => {
            const saturn = makePlanet(d.maxDim * 0.45, ['#e3c79a', '#c9a777', '#f0dcb5', '#b88f5c'], true);
            saturn.position.set(d.center.x - d.maxDim * 2.2, d.maxDim * 1.3, d.center.z - d.maxDim * 4);
            d.add(saturn);
            const blue = makePlanet(d.maxDim * 0.25, ['#2f6fdb', '#4c8ff0', '#1d4fa8', '#6fb0ff']);
            blue.position.set(d.center.x + d.maxDim * 2.6, d.maxDim * 0.9, d.center.z - d.maxDim * 3);
            d.add(blue);
            d.scatter(26, () => makeRock(0x6d6a75), { min: 0.7, max: 2.2, y: () => (Math.random() - 0.3) * d.maxDim * 0.6, spin: true });
        }
    }),
    hiver: T({
        label: 'Hiver enneigé',
        sky: [[0, '#7f9fbf'], [0.6, '#bcd0e3'], [1, '#eef3f8']], fog: 0xe3ecf4, exposure: 1.0,
        hemi: [0xffffff, 0xb8c8d8, 1.1], sun: [0xfff2e0, 1.2, 'front'],
        tiles: { normal: 0xf4f9ff, normalAlt: 0xd8ecfb, bonus: 0x6ee7a8, malus: 0xff7b7b, start: 0x7cc7ff, end: 0xffd36b }, glow: 0.15,
        slab: { wood: true, color: 0x9a7a62 }, frame: { color: 0xffffff, roughness: 1 },
        ground: { color: 0xf7fbff }, clouds: [0xf0f4f8, 0xb9c6d4], particles: { type: 'snow', count: 900, size: 0.12 },
        decor: (d) => {
            d.scatter(34, () => makePine(true));
            d.scatter(3, makeSnowman, { min: 0.65, max: 1.0 });
        }
    }),
    desert: T({
        label: 'Désert d\'Égypte',
        sky: [[0, '#3f8fd8'], [0.65, '#a8d0ee'], [1, '#f7dca8']], fog: 0xf3d9a8, exposure: 1.1,
        hemi: [0xfff3dc, 0xd9a860, 1.0], sun: [0xffe0a0, 2.0, 'front'],
        tiles: { normal: 0xf8e7c2, normalAlt: 0xefd29d, bonus: 0x7ccf6a, malus: 0xd9573b, start: 0x4fb3d9, end: 0xffc93c }, glow: 0.12,
        slab: { color: 0xd8b277, roughness: 0.95 }, frame: { color: 0xb88a4a, roughness: 0.95 },
        ground: { color: 0xe8c48a }, clouds: null,
        decor: (d) => {
            [[-2.2, 3.2, 3.2], [0.3, 4.0, 4.2], [2.6, 3.4, 2.6]].forEach(([x, z, s]) => {
                const p = makePyramid(s * d.maxDim * 0.22);
                p.position.set(d.center.x + x * d.maxDim * 0.5, d.groundY, d.center.z - z * d.maxDim * 0.5);
                d.add(p);
            });
            d.scatter(12, makeCactus);
            d.scatter(14, () => makeRock(0xc79a62));
            d.scatter(5, () => makePalm(2.4 + Math.random()), { min: 0.65, max: 1.1 });
        }
    }),
    ocean: T({
        label: 'Fond marin',
        sky: [[0, '#5cc8e8'], [0.5, '#1a7fb0'], [1, '#03304f']], fog: 0x0f5f86, exposure: 1.05, fogNear: 1.2, fogFar: 4.5,
        hemi: [0x9be8ff, 0x1a4a5a, 1.2], sun: [0xc8f4ff, 1.3, 'front'],
        tiles: { normal: 0xe0f7f3, normalAlt: 0xc8ecf7, bonus: 0x5cf2a6, malus: 0xff6f6f, start: 0x7cd6ff, end: 0xffd36b }, glow: 0.2,
        slab: { color: 0x4f6f7d, roughness: 0.9 }, frame: { color: 0xff8f8f, roughness: 0.7 },
        ground: { color: 0xdccb9c }, particles: { type: 'bubbles', count: 260, size: 0.18, color: 0xdff8ff },
        decor: (d) => {
            d.scatter(26, makeCoral, { max: 1.6 });
            d.scatter(24, () => makeSeaweed(d.updaters), { max: 1.6 });
            d.scatter(10, () => makeRock(0x6d7f86), { max: 1.6 });
            [[0xffb347, 0.9], [0x6ec6ff, 1.2], [0xff6fb5, 0.7]].forEach(([c, r], i) => {
                const school = makeFishSchool(d.maxDim * r, d.groundY + 1.5 + i, c, d.updaters);
                school.position.set(d.center.x, 0, d.center.z);
                d.add(school);
            });
        }
    }),
    halloween: T({
        label: 'Halloween',
        sky: [[0, '#0d0617'], [0.45, '#3b1648'], [0.8, '#a2361f'], [1, '#ff8a2a']], fog: 0x2b1638, exposure: 1.15,
        hemi: [0xb89cff, 0x241a22, 0.9], sun: [0xffb36b, 1.3, 'back'], rim: [0x8a5cff, 0.6],
        tiles: { normal: 0xffe0bd, normalAlt: 0xeadcff, bonus: 0x9be15d, malus: 0xff4d4d, start: 0xff9a3c, end: 0xffd23c }, glow: 0.35,
        slab: { wood: true, color: 0x6a5a6a }, frame: { color: 0x1a1020, neon: [0xff7a1a, 0x9b5cff] },
        ground: { color: 0x3a4632 }, clouds: [0x6a5a7a, 0x2a1d36], particles: { type: 'fireflies', count: 120, size: 0.2, color: 0xffb347 },
        decor: (d) => {
            d.scatter(16, makePumpkin, { min: 0.62, max: 1.2 });
            d.scatter(14, makeBareTree);
            d.scatter(14, makeGravestone, { min: 0.65, max: 1.3 });
            const moon = makeMoon(d.maxDim * 1.6);
            moon.position.set(d.center.x + d.maxDim * 1.5, d.maxDim * 1.1, d.center.z - d.maxDim * 5);
            d.add(moon);
        }
    }),
    cyber: T({
        label: 'Cyber néon',
        sky: [[0, '#000000'], [0.6, '#14002e'], [1, '#3a0066']], fog: 0x14002e, exposure: 1.1,
        hemi: [0xb48cff, 0x100020, 1.0], sun: [0xff6fd8, 1.2, 'back'], rim: [0x00e5ff, 0.9],
        tiles: { normal: 0xe6fbff, normalAlt: 0xffe3f7, bonus: 0x39ff88, malus: 0xff2e63, start: 0x00e5ff, end: 0xfff200 }, glow: 0.5,
        slab: { color: 0x07050f, roughness: 0.2, metalness: 0.7 }, frame: { color: 0x07050f, metalness: 0.7, neon: [0x00e5ff, 0xff2fb3] },
        ground: { grid: true },
        decor: (d) => {
            d.scatter(40, makeBuilding, { min: 1.6, max: 3.2, avoidFront: true });
        }
    }),
    jungle: T({
        label: 'Jungle aux tonneaux', group: 'jeux', pawn: pawnGorilla, pawnTop: 0.95,
        sacrifice: {
            back: { icon: '🛢️', title: "Faire rouler un tonneau", desc: "Un tonneau dévale sur l'équipe ciblée : elle recule de 10 cases.", msg: "🛢️ L'équipe {equipe} vous a envoyé un tonneau : vous reculez de 10 cases !" },
            lose: { icon: '🥥', title: "Lancer une noix de coco", desc: "L'équipe ciblée est sonnée et perd {perte} {quand}.", msg: "🥥 L'équipe {equipe} vous a lancé une noix de coco : vous perdez {perte} {quand}." }
        },
        sky: [[0, '#2e7d4f'], [0.5, '#9ccf6a'], [1, '#fff1b0']], fog: 0xb9d88a, exposure: 1.05,
        hemi: [0xfff3c4, 0x2e5a2a, 1.1], sun: [0xffe7a0, 1.7, 'front'],
        tiles: { normal: 0xfff0c2, normalAlt: 0xe2f5b5, bonus: 0x4ade80, malus: 0xff6b4a, start: 0x5ec8ff, end: 0xffd23c }, glow: 0.2,
        slab: { wood: true, color: 0xb07a50 }, frame: { color: 0xc0392b, roughness: 0.5, metalness: 0.3 },
        ground: { color: 0x3f7f2f }, clouds: [0xffffff, 0xdfe8c8],
        decor: (d) => {
            makeGirders(d);
            d.scatter(26, makeLeafyTree, { min: 0.7, max: 2.0 });
            d.scatter(12, () => makePalm(), { min: 0.65, max: 1.6 });
            d.scatter(10, makeBarrel, { min: 0.62, max: 1.1 });
            d.scatter(8, makeBananaBunch, { min: 0.62, max: 1.0 });
        }
    }),
    plateforme: T({
        label: 'Plateforme rétro (tuyaux et champignons)', group: 'jeux', pawn: pawnPlumber, pawnTop: 0.95,
        sacrifice: {
            back: { icon: '🐢', title: "Lancer une carapace", desc: "La carapace percute l'équipe ciblée : elle recule de 10 cases.", msg: "🐢 L'équipe {equipe} vous a lancé une carapace : vous reculez de 10 cases !" },
            lose: { icon: '🌱', title: "Réveiller une plante carnivore", desc: "La plante croque l'équipe ciblée : elle perd {perte} {quand}.", msg: "🌱 L'équipe {equipe} a réveillé une plante carnivore : vous perdez {perte} {quand}." }
        },
        sky: [[0, '#4a9cff'], [0.7, '#8ec5ff'], [1, '#bfe0ff']], fog: 0xbfe0ff, exposure: 1.05,
        hemi: [0xffffff, 0x6fbf4a, 1.1], sun: [0xfff6dc, 1.6, 'front'],
        tiles: { normal: 0xfff3c4, normalAlt: 0xffe0b0, bonus: 0x4ade80, malus: 0xff5252, start: 0x5ec8ff, end: 0xffd23c }, glow: 0.2,
        slab: { brick: true }, frame: { color: 0xc8742c, roughness: 0.7 },
        ground: { color: 0x55c34a }, clouds: [0xffffff, 0xe8f2ff],
        decor: (d) => {
            d.scatter(10, makePipe, { min: 0.65, max: 1.5 });
            d.scatter(8, makeMushroom, { min: 0.62, max: 1.2 });
            d.scatter(7, makeHill, { min: 1.3, max: 2.4 });
            d.scatter(6, () => { const r = makeBlockRow(d, d.updaters); r.position.y = 2.2; const g = new THREE.Group(); g.add(r); return g; }, { min: 0.8, max: 1.6 });
        }
    }),
    cubes: T({
        label: 'Monde en cubes', group: 'jeux', pawn: pawnBlocky, pawnTop: 0.95,
        sacrifice: {
            back: { icon: '💥', title: "Envoyer un monstre explosif", desc: "Le monstre explose près de l'équipe ciblée : elle recule de 10 cases.", msg: "💥 L'équipe {equipe} vous a envoyé un monstre explosif : vous reculez de 10 cases !" },
            lose: { icon: '🕸️', title: "Poser une toile d'araignée", desc: "L'équipe ciblée est prise dans la toile et perd {perte} {quand}.", msg: "🕸️ L'équipe {equipe} vous a piégés dans une toile d'araignée : vous perdez {perte} {quand}." }
        },
        sky: [[0, '#6fa8ff'], [0.7, '#a6c8ff'], [1, '#d2e4ff']], fog: 0xc4dcff, exposure: 1.05,
        hemi: [0xffffff, 0x6a8a4a, 1.1], sun: [0xfff6e8, 1.6, 'front'],
        tiles: { normal: 0xf2f2f2, normalAlt: 0xe2d4b8, bonus: 0x7cff6a, malus: 0xff5a5a, start: 0x6ad8ff, end: 0xffd23c }, glow: 0.2,
        slab: { pixel: 'planks' }, frame: { pixel: 'log' },
        ground: { pixelGrass: true }, blockClouds: true,
        decor: (d) => voxelWorld(d)
    }),
    fantomes: T({
        label: 'Labyrinthe à fantômes', group: 'jeux', pawn: pawnChomper, pawnTop: 0.75,
        sacrifice: {
            back: { icon: '👻', title: "Lâcher un fantôme", desc: "Un fantôme poursuit l'équipe ciblée : elle recule de 10 cases.", msg: "👻 L'équipe {equipe} vous a lâché un fantôme : vous reculez de 10 cases !" },
            lose: { icon: '🍒', title: "Offrir une cerise empoisonnée", desc: "L'équipe ciblée a mal au ventre et perd {perte} {quand}.", msg: "🍒 L'équipe {equipe} vous a offert une cerise empoisonnée : vous perdez {perte} {quand}." }
        },
        sky: [[0, '#000000'], [0.7, '#050520'], [1, '#0d0d3a']], fog: 0x050520, exposure: 1.1,
        hemi: [0x9aa8ff, 0x101030, 1.0], sun: [0xffffff, 1.2, 'front'], rim: [0x2244ff, 0.8],
        tiles: { normal: 0xfff1d6, normalAlt: 0xd6e0ff, bonus: 0x4dff88, malus: 0xff4d6d, start: 0x3bf0ff, end: 0xffe14d }, glow: 0.45,
        slab: { color: 0x05051a, roughness: 0.3, metalness: 0.5 }, frame: { color: 0x05051a, neon: [0x2244ff, 0x2244ff] },
        ground: { color: 0x020210 },
        decor: (d) => mazeWorld(d)
    }),
    vitesse: T({
        label: 'Zone supersonique (anneaux et loopings)', group: 'jeux', pawn: pawnHedgehog, pawnTop: 0.85,
        sacrifice: {
            back: { icon: '🔻', title: "Poser des piques", desc: "L'équipe ciblée tombe sur des piques : elle recule de 10 cases.", msg: "🔻 L'équipe {equipe} a posé des piques : vous reculez de 10 cases !" },
            lose: { icon: '💍', title: "Faire perdre les anneaux", desc: "L'équipe ciblée lâche ses anneaux et perd {perte} {quand}.", msg: "💍 L'équipe {equipe} vous a fait perdre vos anneaux : vous perdez {perte} {quand}." }
        },
        sky: [[0, '#1f7fff'], [0.6, '#6ec0ff'], [1, '#d8f1ff']], fog: 0xcde9ff, exposure: 1.08,
        hemi: [0xffffff, 0x5fae3a, 1.1], sun: [0xfff6dc, 1.8, 'front'],
        tiles: { normal: 0xfff6c8, normalAlt: 0xc8ecff, bonus: 0x4ade80, malus: 0xff4d4d, start: 0x3b82f6, end: 0xffd23c }, glow: 0.25,
        slab: { checker: ['#c46a1f', '#8a4214'] }, frame: { color: 0x2fa84f, roughness: 0.7 },
        ground: { color: 0x58b947 }, clouds: [0xffffff, 0xe0ecff],
        decor: (d) => speedWorld(d)
    }),
    kart: T({
        label: 'Course de karts', group: 'jeux', pawn: pawnKart, pawnTop: 0.7,
        sacrifice: {
            back: { icon: '🍌', title: "Lancer une banane", desc: "L'équipe ciblée glisse et recule immédiatement de 10 cases.", msg: "🍌 L'équipe {equipe} vous a lancé une banane : vous glissez et reculez de 10 cases !" },
            lose: { icon: '💣', title: "Lancer une bombe", desc: "L'équipe ciblée perd {perte} {quand}.", msg: "💣 L'équipe {equipe} vous a lancé une bombe : vous perdez {perte} {quand}." }
        },
        sky: [[0, '#2f8fff'], [0.6, '#7cc4ff'], [1, '#d6f0ff']], fog: 0xcfe9ff, exposure: 1.08,
        hemi: [0xffffff, 0x6fbf4a, 1.1], sun: [0xfff6dc, 1.7, 'front'],
        tiles: { normal: 0xfff2a8, normalAlt: 0xa8e6ff, bonus: 0x4dff88, malus: 0xff4d4d, start: 0xffffff, end: 0xffd23c }, glow: 0.3,
        slab: { color: 0x3a3d44, roughness: 0.85 }, frame: { kerb: true },
        ground: { color: 0x5cc94a }, clouds: [0xffffff, 0xe0ecff],
        decor: (d) => {
            // Piste autour du plateau, avec ligne d'arrivée en damier
            const inner = Math.hypot(d.bw, d.bd) / 2 + 0.9, outer = inner + 2.6;
            const road = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 96), std(0x45484f, { roughness: 0.9 }));
            road.rotation.x = -Math.PI / 2;
            road.position.set(d.center.x, d.groundY + 0.02, d.center.z);
            road.receiveShadow = true;
            d.add(road);
            const red = std(0xe8283a, { roughness: 0.6 }), white = std(0xffffff, { roughness: 0.6 });
            [inner, outer].forEach((r) => {
                const segs = Math.round(2 * Math.PI * r / 0.5);
                for (let i = 0; i < segs; i++) {
                    const a = (i / segs) * Math.PI * 2;
                    const block = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 2 * Math.PI * r / segs), i % 2 ? red : white);
                    block.position.set(d.center.x + Math.cos(a) * r, d.groundY + 0.05, d.center.z + Math.sin(a) * r);
                    block.rotation.y = -a;
                    block.receiveShadow = true;
                    d.add(block);
                }
            });
            const checker = new THREE.Mesh(new THREE.PlaneGeometry(outer - inner, 0.8), new THREE.MeshStandardMaterial({ roughness: 0.8, map: canvasTexture(128, 32, (ctx) => {
                for (let r = 0; r < 2; r++) for (let c = 0; c < 8; c++) { ctx.fillStyle = (r + c) % 2 ? '#111' : '#fff'; ctx.fillRect(c * 16, r * 16, 16, 16); }
            }) }));
            checker.rotation.x = -Math.PI / 2;
            checker.position.set(d.center.x - (inner + outer) / 2, d.groundY + 0.04, d.center.z);
            checker.rotation.z = Math.PI / 2;
            d.add(checker);
            // Bananes et bombes sur la piste, boîtes à objets au-dessus
            const onTrack = (make, count, y = () => d.groundY + 0.02) => {
                for (let i = 0; i < count; i++) {
                    const a = Math.random() * Math.PI * 2, r = inner + 0.4 + Math.random() * (outer - inner - 0.8);
                    const o = make();
                    o.position.set(d.center.x + Math.cos(a) * r, y(), d.center.z + Math.sin(a) * r);
                    o.rotation.y = Math.random() * 6;
                    d.add(o);
                }
            };
            onTrack(makeBanana, 10);
            onTrack(makeBomb, 6);
            onTrack(() => makeItemBox(d.updaters), 10);
            d.scatter(18, makeLeafyTree, { min: 1.3, max: 2.4 });
        }
    }),
    bonbons: T({
        label: 'Pays des bonbons',
        sky: [[0, '#c9b8ff'], [0.55, '#ffc9ec'], [1, '#fff0f8']], fog: 0xffe4f5, exposure: 1.05,
        hemi: [0xffffff, 0xffc0e0, 1.15], sun: [0xfff0f5, 1.4, 'front'],
        tiles: { normal: 0xfff3b8, normalAlt: 0xd7f6ff, bonus: 0x9dffb0, malus: 0xff8fa3, start: 0x9fd8ff, end: 0xffd36b }, glow: 0.2,
        slab: { color: 0x5a3220, roughness: 0.35 }, frame: { color: 0xff9ccf, roughness: 0.5 },
        ground: { color: 0xbff5d8 }, clouds: [0xffe0f4, 0xf3b6e6],
        decor: (d) => {
            d.scatter(14, makeLollipop);
            d.scatter(12, makeCandyCane);
            d.scatter(30, makeGumdrop, { min: 0.62, max: 1.6 });
        }
    })
};
export const THEME_IDS = Object.keys(THEMES);

// ===================== Géométrie du plateau =====================
const makePawnGeometry = () => {
    const profile = [
        [0.00, 0.00], [0.20, 0.00], [0.22, 0.04], [0.17, 0.09], [0.11, 0.20],
        [0.09, 0.30], [0.14, 0.34], [0.14, 0.38], [0.07, 0.40], [0.10, 0.46],
        [0.09, 0.52], [0.05, 0.57], [0.00, 0.58]
    ].map(([r, y]) => new THREE.Vector2(r, y));
    return new THREE.LatheGeometry(profile, 24);
};

const makeSpecialMarker = (type) => {
    if (type === 'bonus') return new THREE.Mesh(new THREE.OctahedronGeometry(0.2), std(0x22c55e, { emissive: 0x166534, roughness: 0.25, metalness: 0.2 }));
    if (type === 'malus') return new THREE.Mesh(new THREE.TetrahedronGeometry(0.24), std(0xef4444, { emissive: 0x7f1d1d, roughness: 0.3, metalness: 0.2 }));
    if (type === 'end') return new THREE.Mesh(new THREE.IcosahedronGeometry(0.22), std(0xfacc15, { emissive: 0xa16207, roughness: 0.2, metalness: 0.6 }));
    return null;
};

const layoutBoardTiles = (board, boardSize) => {
    const positions = [];
    let x = 0, z = 0;
    const step = 1.15;
    let direction = 3;
    let stepsInCurrentDirection = 0;
    const segments = boardSize === 89 ? [11, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1] : [9, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
    let segmentIndex = 0;
    let countToChange = segments[segmentIndex];
    for (let i = 0; i < boardSize; i++) {
        const caseNumber = i + 1;
        const squareData = board.find(s => s.number === caseNumber);
        positions.push({ number: caseNumber, type: squareData ? squareData.type : 'normal', x, z });
        switch (direction) {
            case 1: z -= step; break;
            case 2: x += step; break;
            case 3: z += step; break;
            case 4: x -= step; break;
        }
        stepsInCurrentDirection++;
        if (stepsInCurrentDirection === countToChange) {
            stepsInCurrentDirection = 0;
            direction = direction === 1 ? 4 : direction - 1;
            segmentIndex++;
            if (segmentIndex < segments.length) countToChange = segments[segmentIndex];
        }
    }
    return positions;
};

// ===================== Scène =====================
const resize = (container) => {
    if (!S || !container) return;
    const width = container.clientWidth || 300;
    const height = container.clientHeight || 300;
    S.renderer.setSize(width, height, false);
    S.camera.aspect = width / height;
    S.camera.updateProjectionMatrix();
};

const ensureScene = (container) => {
    if (!S) {
        const renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 3));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.outputColorSpace = THREE.SRGBColorSpace;

        const scene = new THREE.Scene();
        scene.fog = new THREE.Fog(0xffffff, 40, 140);
        const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 800);
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.08;
        controls.minDistance = 4;
        controls.maxDistance = 60;
        controls.maxPolarAngle = Math.PI / 2.1;

        const hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1);
        scene.add(hemi);
        const rim = new THREE.DirectionalLight(0xffffff, 0);
        rim.position.set(-15, 10, 20);
        scene.add(rim);
        const sun = new THREE.DirectionalLight(0xffffff, 1.5);
        sun.castShadow = true;
        sun.shadow.mapSize.set(2048, 2048);
        sun.shadow.bias = -0.0004;
        scene.add(sun);
        scene.add(sun.target);

        const worldGroup = new THREE.Group();
        const pawnGroup = new THREE.Group();
        scene.add(worldGroup);
        scene.add(pawnGroup);

        S = { renderer, scene, camera, controls, hemi, rim, sun, worldGroup, pawnGroup, floaters: [], updaters: [], neons: [], key: null, boardSize: null, pawnStates: new Map() };

        const clock = new THREE.Clock();
        let lastT = 0;
        const animate = () => {
            requestAnimationFrame(animate);
            if (!S.renderer.domElement.isConnected) return;
            const t = clock.getElapsedTime();
            const dt = Math.min(t - lastT, 0.1);
            lastT = t;
            S.pawnStates.forEach((p) => {
                p.current.x += (p.target.x - p.current.x) * 0.12;
                p.current.z += (p.target.z - p.current.z) * 0.12;
                const remaining = Math.hypot(p.target.x - p.current.x, p.target.z - p.current.z);
                const hop = Math.min(remaining, 1) * 0.55 * Math.abs(Math.sin(t * 9));
                p.mesh.position.set(p.current.x, TILE_TOP + hop, p.current.z);
                if (p.ring) p.ring.rotation.z = t * 1.5;
            });
            S.updaters.forEach((u) => u(t, dt));
            S.neons.forEach((n, i) => { n.material.opacity = 0.35 + 0.15 * Math.sin(t * 3 + i); });
            S.floaters.forEach((f) => {
                f.mesh.rotation.y = t * 1.2 + f.phase;
                f.mesh.position.y = TILE_TOP + 0.5 + Math.sin(t * 2 + f.phase) * 0.07;
            });
            S.controls.update();
            S.renderer.render(S.scene, S.camera);
        };
        animate();
        window.addEventListener('resize', () => resize(S.renderer.domElement.parentElement));
    }
    if (S.renderer.domElement.parentElement !== container) container.appendChild(S.renderer.domElement);
    resize(container);
    return S;
};

const buildWorld = (positions, boardSize, themeId) => {
    const theme = THEMES[themeId] || THEMES.bois;
    const world = S.worldGroup;
    while (world.children.length) world.remove(world.children[0]);
    S.floaters = [];
    S.updaters = [];
    S.neons = [];

    // Ciel, brume, lumières
    S.scene.background = gradientTexture(theme.sky);
    S.scene.fog.color.set(theme.fog);
    S.renderer.toneMappingExposure = theme.exposure || 1.05;
    S.hemi.color.set(theme.hemi[0]);
    S.hemi.groundColor.set(theme.hemi[1]);
    S.hemi.intensity = theme.hemi[2];
    S.sun.color.set(theme.sun[0]);
    S.sun.intensity = theme.sun[1];
    S.rim.color.set(theme.rim ? theme.rim[0] : 0xffffff);
    S.rim.intensity = theme.rim ? theme.rim[1] : 0;

    // Cases
    const geometry = new RoundedBoxGeometry(1, TILE_HEIGHT, 1, 3, 0.07);
    const tileGroup = new THREE.Group();
    world.add(tileGroup);
    positions.forEach((tile) => {
        const special = tile.type !== 'normal';
        const baseColor = special ? theme.tiles[tile.type] : (tile.number % 2 ? theme.tiles.normal : theme.tiles.normalAlt);
        const mesh = shadowed(new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
            color: baseColor, roughness: 0.55, metalness: theme.tileMetal || 0.05,
            emissive: special ? baseColor : 0x000000, emissiveIntensity: special ? theme.glow : 0
        })));
        mesh.position.set(tile.x, 0, tile.z);
        tileGroup.add(mesh);

        const isEdge = tile.number === 1 || tile.number === boardSize;
        let label = String(tile.number);
        if (tile.number === 1) label = 'Départ';
        if (tile.number === boardSize) label = 'Arrivée';
        const flat = makeFlatLabel(label, { fontSize: isEdge ? 66 : 140, size: 0.95 });
        flat.position.set(tile.x, TILE_TOP + 0.004, tile.z + (isEdge ? 0.28 : 0.12));
        tileGroup.add(flat);

        const marker = makeSpecialMarker(tile.type);
        if (marker) {
            marker.castShadow = true;
            marker.position.set(tile.x, TILE_TOP + 0.5, tile.z - 0.05);
            tileGroup.add(marker);
            S.floaters.push({ mesh: marker, phase: tile.number });
        }
    });

    const box = new THREE.Box3().setFromObject(tileGroup);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.z, 1);
    const bw = size.x + 1.6, bd = size.z + 1.6;
    const groundY = -TILE_TOP - 0.5;

    // Socle
    let slabMat;
    if (theme.slab.wood) slabMat = new THREE.MeshStandardMaterial({ map: woodTexture(bw / 4, bd / 4), bumpMap: woodTexture(bw / 4, bd / 4), bumpScale: 1.5, roughness: 0.55, color: theme.slab.color || 0xffffff });
    else if (theme.slab.brick) { const t = brickTex(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(bw / 1.5, bd / 1.5); slabMat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }); }
    else if (theme.slab.pixel) { const m = cubeMats()[theme.slab.pixel]; m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping; m.map.repeat.set(bw, bd); slabMat = m; }
    else if (theme.slab.checker) slabMat = new THREE.MeshStandardMaterial({ map: checkerTex(theme.slab.checker[0], theme.slab.checker[1], [bw / 2, bd / 2]), roughness: 0.8 });
    else slabMat = std(theme.slab.color, { roughness: theme.slab.roughness ?? 0.6, metalness: theme.slab.metalness || 0 });
    const slab = shadowed(new THREE.Mesh(new RoundedBoxGeometry(bw, 0.5, bd, 3, 0.1), slabMat));
    slab.position.set(center.x, -TILE_TOP - 0.25 + 0.02, center.z);
    world.add(slab);

    // Cadre (bois, couleur, néons)
    const rimH = 0.34, rimW = 0.36, slabTop = -TILE_TOP + 0.02;
    const f = theme.frame;
    const frameMat = () => f.wood
        ? new THREE.MeshStandardMaterial({ map: woodTexture(bw / 5, 0.5), bumpMap: woodTexture(bw / 5, 0.5), bumpScale: 1.2, roughness: 0.5, color: f.color })
        : f.kerb
            ? new THREE.MeshStandardMaterial({ map: kerbTexture(), roughness: 0.6 })
            : f.pixel
            ? (() => { const m = cubeMats()[f.pixel]; m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping; m.map.repeat.set(bw / 2, 1); return m; })()
            : std(f.color, { roughness: f.roughness ?? 0.35, metalness: f.metalness || 0 });
    const addRim = (w, d, x, z, neonColor) => {
        const bar = shadowed(new THREE.Mesh(new RoundedBoxGeometry(w, rimH, d, 3, 0.07), frameMat()));
        bar.position.set(x, slabTop + rimH / 2 - 0.02, z);
        world.add(bar);
        if (neonColor) {
            const tw = w > d ? w - 0.1 : 0.07, td = w > d ? 0.07 : d - 0.1;
            const tube = new THREE.Mesh(new THREE.BoxGeometry(tw, 0.05, td), new THREE.MeshBasicMaterial({ color: neonColor }));
            tube.position.set(x, slabTop + rimH + 0.005, z);
            world.add(tube);
            const halo = new THREE.Mesh(new THREE.BoxGeometry(tw + 0.25, 0.14, td + 0.25), new THREE.MeshBasicMaterial({ color: neonColor, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }));
            halo.position.copy(tube.position);
            world.add(halo);
            S.neons.push(halo);
        }
    };
    const n = f.neon || [null, null];
    addRim(bw, rimW, center.x, center.z + bd / 2 - rimW / 2, n[0]);
    addRim(bw, rimW, center.x, center.z - bd / 2 + rimW / 2, n[0]);
    addRim(rimW, bd - rimW * 2 + 0.1, center.x + bw / 2 - rimW / 2, center.z, n[1]);
    addRim(rimW, bd - rimW * 2 + 0.1, center.x - bw / 2 + rimW / 2, center.z, n[1]);

    // Sol
    if (theme.ground) {
        const g = theme.ground;
        let mat;
        if (g.stripes) {
            mat = new THREE.MeshStandardMaterial({ roughness: 1, map: canvasTexture(64, 64, (ctx) => {
                ctx.fillStyle = g.stripes[0]; ctx.fillRect(0, 0, 64, 64);
                ctx.fillStyle = g.stripes[1]; ctx.fillRect(0, 0, 32, 64);
            }, { repeat: [maxDim * 0.6, 1] }) });
        } else if (g.pixelGrass) {
            const t = cubeMats().grass[2].map;
            t.wrapS = t.wrapT = THREE.RepeatWrapping;
            t.repeat.set(maxDim * 12, maxDim * 12);
            mat = new THREE.MeshStandardMaterial({ map: t, roughness: 1 });
        } else if (g.grid) {
            const grid = canvasTexture(128, 128, (ctx) => {
                ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, 128, 128);
                ctx.strokeStyle = '#00e5ff'; ctx.lineWidth = 3; ctx.strokeRect(0, 0, 128, 128);
                ctx.strokeStyle = 'rgba(255,47,179,0.5)'; ctx.lineWidth = 1; ctx.strokeRect(64, 64, 128, 128);
            }, { repeat: [maxDim * 3, maxDim * 3] });
            mat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: grid, roughness: 0.3, metalness: 0.5 });
        } else {
            mat = std(g.color, { roughness: 1 });
        }
        const ground = new THREE.Mesh(new THREE.CircleGeometry(maxDim * (g.r || 6), 96), mat);
        ground.rotation.x = -Math.PI / 2;
        ground.position.set(center.x, groundY + 0.01, center.z);
        ground.receiveShadow = true;
        world.add(ground);
    }
    if (theme.water) {
        const ocean = new THREE.Mesh(new THREE.CircleGeometry(maxDim * 9, 64),
            std(theme.water.color, { roughness: 0.12, metalness: 0.45, emissive: theme.water.emissive || 0x000000, emissiveIntensity: 0.25 }));
        ocean.rotation.x = -Math.PI / 2;
        ocean.position.set(center.x, groundY - 0.05, center.z);
        ocean.receiveShadow = true;
        world.add(ocean);
    }

    // Nuages
    if (theme.clouds) {
        const R = maxDim * 3.5;
        for (let i = 0; i < 12; i++) {
            const cloud = makeCloud(maxDim * (0.35 + Math.random() * 0.35), theme.clouds[0], theme.clouds[1]);
            cloud.position.set(center.x + (Math.random() * 2 - 1) * R, maxDim * (0.55 + Math.random() * 0.9), center.z - R * 0.3 - Math.random() * R * 0.9);
            const speed = 0.15 + Math.random() * 0.25;
            S.updaters.push((t, dt) => {
                cloud.position.x += speed * dt;
                if (cloud.position.x > center.x + R) cloud.position.x = center.x - R;
            });
            world.add(cloud);
        }
    }

    if (theme.blockClouds) {
        const R = maxDim * 3.5, white = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, fog: false });
        for (let i = 0; i < 10; i++) {
            const c = new THREE.Mesh(new THREE.BoxGeometry(3 + Math.random() * 5, 0.8, 2 + Math.random() * 3), white);
            c.position.set(center.x + (Math.random() * 2 - 1) * R, maxDim * (0.8 + Math.random() * 0.6), center.z - R * 0.2 - Math.random() * R);
            const speed = 0.2 + Math.random() * 0.2;
            S.updaters.push((t, dt) => { c.position.x += speed * dt; if (c.position.x > center.x + R) c.position.x = center.x - R; });
            world.add(c);
        }
    }

    // Particules
    if (theme.particles) world.add(makeParticles(theme.particles, center, maxDim, groundY, S.updaters));

    // Décor propre au thème
    const d = {
        center, maxDim, bw, bd, groundY, updaters: S.updaters,
        add: (o) => world.add(o),
        scatter: (count, make, { min = 0.62, max = 2.0, avoidFront = true, y = null, spin = false } = {}) => {
            let placed = 0, tries = 0;
            while (placed < count && tries < count * 40) {
                tries++;
                const ang = Math.random() * Math.PI * 2;
                const rad = maxDim * (min + Math.random() * (max - min));
                const x = center.x + Math.cos(ang) * rad, z = center.z + Math.sin(ang) * rad;
                if (Math.abs(x - center.x) < bw / 2 + 0.6 && Math.abs(z - center.z) < bd / 2 + 0.6) continue;
                if (avoidFront && z > center.z + bd / 2 && Math.abs(x - center.x) < bw * 0.75) continue;
                const o = make();
                o.position.set(x, y ? y() : groundY, z);
                if (spin) o.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
                else o.rotation.y = Math.random() * Math.PI * 2;
                world.add(o);
                placed++;
            }
        }
    };
    theme.decor && theme.decor(d);

    S.scene.fog.near = maxDim * (theme.fogNear || 2.5);
    S.scene.fog.far = maxDim * (theme.fogFar || 9);

    // Ombres couvrant le plateau
    const half = maxDim * 0.8;
    const cam = S.sun.shadow.camera;
    cam.left = -half; cam.right = half; cam.top = half; cam.bottom = -half;
    cam.near = 1; cam.far = maxDim * 4;
    cam.updateProjectionMatrix();
    S.sun.target.position.copy(center);
    if (theme.sun[2] === 'back') S.sun.position.set(center.x + maxDim * 0.5, maxDim * 1.0, center.z - maxDim * 0.9);
    else S.sun.position.set(center.x + maxDim * 0.6, maxDim * 1.4, center.z + maxDim * 0.4);

    // Caméra : seulement quand la taille du plateau change (on garde la vue lors d'un changement de thème)
    if (S.boardSize !== boardSize) {
        S.camera.position.set(center.x, maxDim * 0.68, center.z + maxDim * 1.2);
        S.controls.target.copy(center);
        S.controls.update();
    }
};

const makePawn = (theme, color) => {
    if (theme.pawn) {
        const g = theme.pawn(color);
        g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
        return g;
    }
    const pawnGeometry = S.pawnGeometry || (S.pawnGeometry = makePawnGeometry());
    const mesh = new THREE.Mesh(pawnGeometry, new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.15 }));
    mesh.castShadow = true;
    return mesh;
};

const updatePawns = (teams, positions, { showNames, userId, teamColors }) => {
    const theme = THEMES[S.themeId] || THEMES.bois;
    const byTile = new Map();
    teams.forEach((team) => {
        const num = Math.min(Math.max(team.position, 1), positions.length);
        if (!byTile.has(num)) byTile.set(num, []);
        byTile.get(num).push(team);
    });
    const seenIds = new Set();
    teams.forEach((team, index) => {
        seenIds.add(team.id);
        const num = Math.min(Math.max(team.position, 1), positions.length);
        const tile = positions[num - 1];
        const siblings = byTile.get(num);
        const siblingIndex = siblings.indexOf(team);
        const offsetRadius = siblings.length > 1 ? 0.28 : 0;
        const angle = (siblingIndex / siblings.length) * Math.PI * 2;
        const targetX = tile.x + Math.cos(angle) * offsetRadius;
        const targetZ = tile.z + Math.sin(angle) * offsetRadius;
        const color = teamColors[index % teamColors.length];

        let p = S.pawnStates.get(team.id);
        if (p && p.color !== color) { S.pawnGroup.remove(p.mesh); S.pawnStates.delete(team.id); p = null; }
        if (!p) {
            const mesh = makePawn(theme, color);
            mesh.position.set(targetX, TILE_TOP, targetZ);
            S.pawnGroup.add(mesh);
            p = { mesh, color, current: { x: targetX, z: targetZ }, target: { x: targetX, z: targetZ }, label: null, labelText: null, ring: null, isMine: false };
            S.pawnStates.set(team.id, p);
        }
        p.target.x = targetX;
        p.target.z = targetZ;

        const isMine = team.id === userId;
        if (isMine !== p.isMine) {
            p.mesh.scale.setScalar(isMine ? 1.35 : 1);
            if (p.mesh.material) p.mesh.material.emissive = new THREE.Color(isMine ? 0x554400 : 0x000000);
            if (isMine) {
                const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 8, 40), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
                ring.rotation.x = -Math.PI / 2;
                ring.position.y = 0.03;
                p.mesh.add(ring);
                p.ring = ring;
            } else if (p.ring) {
                p.mesh.remove(p.ring);
                p.ring = null;
            }
            p.isMine = isMine;
        }

        if (showNames) {
            if (!p.label || p.labelText !== team.name) {
                if (p.label) p.mesh.remove(p.label);
                const sprite = makeTextSprite(team.name, { fontSize: 34, background: 'rgba(0,0,0,0.75)', color: '#ffffff', scale: 0.85 });
                sprite.position.set(0, theme.pawnTop || 0.85, 0);
                p.mesh.add(sprite);
                p.label = sprite;
                p.labelText = team.name;
            }
        } else if (p.label) {
            p.mesh.remove(p.label);
            p.label = null;
            p.labelText = null;
        }
    });
    Array.from(S.pawnStates.keys()).forEach((id) => {
        if (!seenIds.has(id)) {
            S.pawnGroup.remove(S.pawnStates.get(id).mesh);
            S.pawnStates.delete(id);
        }
    });
};

// Point d'entrée : dessine (ou met à jour) le plateau dans `container`.
export const renderBoard3D = (container, board, teams, { boardSize = 64, theme = 'bois', showNames = false, userId = null, teamColors = ['#ef4444', '#3b82f6', '#22c55e', '#eab308'] } = {}) => {
    if (!container) return;
    ensureScene(container);
    const themeId = THEMES[theme] ? theme : 'bois';
    const positions = layoutBoardTiles(board, boardSize);
    const key = `${boardSize}|${themeId}`;
    if (S.key !== key) {
        if (S.themeId !== themeId) {
            S.pawnStates.forEach((p) => S.pawnGroup.remove(p.mesh));
            S.pawnStates.clear();
        }
        S.themeId = themeId;
        buildWorld(positions, boardSize, themeId);
        S.key = key;
        S.boardSize = boardSize;
    }
    updatePawns(teams, positions, { showNames, userId, teamColors });
};

// Options HTML pour un <select> de thèmes.
const optionHtml = (id, selected) => `<option value="${id}" ${id === selected ? 'selected' : ''}>${THEMES[id].label}</option>`;
export const themeOptionsHtml = (selected) =>
    `<optgroup label="🎮 Jeux vidéo">${THEME_IDS.filter((id) => THEMES[id].group === 'jeux').map((id) => optionHtml(id, selected)).join('')}</optgroup>` +
    `<optgroup label="🌍 Ambiances">${THEME_IDS.filter((id) => THEMES[id].group !== 'jeux').map((id) => optionHtml(id, selected)).join('')}</optgroup>`;

// Pénalités de sacrifice propres au thème (null = pénalités classiques).
export const getSacrifice = (themeId) => (THEMES[themeId] && THEMES[themeId].sacrifice) || null;

// ===================== Style de l'application assorti au plateau =====================
// Chaque style de plateau a sa palette d'interface : fond, panneaux, couleurs, polices, boutons.
const UI = {
    bois: { bg: 'linear-gradient(180deg,#a9d6f5 0%,#eaf4fb 55%,#d9c3a0 100%)', panel: 'rgba(255,250,240,0.94)', panel2: '#f3e6cf', text: '#3b2a1a', muted: '#7a5f45', accent: '#8a5a2b', accentText: '#fff8ec', border: '#c9a878', head: 'Lora', body: 'Nunito', radius: '14px' },
    vice: { bg: 'linear-gradient(180deg,#1b0b3a 0%,#5b1a8c 35%,#e0407e 70%,#ff8a3d 100%)', panel: 'rgba(28,12,52,0.88)', panel2: 'rgba(255,255,255,0.1)', text: '#ffe9f4', muted: '#f3b6d8', accent: '#ff2fb3', accentText: '#ffffff', border: '#2ff3ff', head: 'Bungee', body: 'Rubik', radius: '10px', glow: '#ff2fb3', dark: true },
    stade: { bg: 'repeating-linear-gradient(90deg,#3f8f3a 0 60px,#4b9e45 60px 120px)', panel: 'rgba(255,255,255,0.95)', panel2: '#eef3f8', text: '#16233a', muted: '#4a5a72', accent: '#2b5fb3', accentText: '#ffffff', border: '#c1443a', head: 'Oswald', body: 'Nunito', radius: '6px' },
    espace: { bg: 'radial-gradient(2px 2px at 20% 30%,#fff 50%,transparent 51%),radial-gradient(1.5px 1.5px at 70% 20%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 40% 80%,#fff 50%,transparent 51%),radial-gradient(1.5px 1.5px at 85% 65%,#cfd8ff 50%,transparent 51%),linear-gradient(180deg,#02010a,#1b1145)', bgSize: '220px 220px,300px 300px,180px 180px,260px 260px,100% 100%', panel: 'rgba(18,16,48,0.88)', panel2: 'rgba(255,255,255,0.08)', text: '#e6ecff', muted: '#a9b4e8', accent: '#00e5ff', accentText: '#02010a', border: '#8a5cff', head: 'Orbitron', body: 'Exo 2', radius: '12px', glow: '#00e5ff', dark: true },
    hiver: { bg: 'radial-gradient(3px 3px at 15% 20%,#fff 50%,transparent 51%),radial-gradient(2px 2px at 60% 40%,#fff 50%,transparent 51%),radial-gradient(2.5px 2.5px at 80% 75%,#fff 50%,transparent 51%),linear-gradient(180deg,#7f9fbf,#eef3f8)', bgSize: '160px 160px,210px 210px,190px 190px,100% 100%', panel: 'rgba(255,255,255,0.92)', panel2: '#e8f2fb', text: '#1d3550', muted: '#56708c', accent: '#2f7fc1', accentText: '#ffffff', border: '#b9d4ec', head: 'Fredoka', body: 'Nunito', radius: '18px' },
    desert: { bg: 'linear-gradient(180deg,#3f8fd8 0%,#a8d0ee 45%,#f7dca8 70%,#e8c48a 100%)', panel: 'rgba(253,244,225,0.95)', panel2: '#f4e2bd', text: '#4a3214', muted: '#86633a', accent: '#b8862e', accentText: '#fffaf0', border: '#d6b47a', head: 'Cinzel', body: 'Nunito', radius: '6px' },
    ocean: { bg: 'radial-gradient(circle at 20% 80%,rgba(255,255,255,0.18) 0 6px,transparent 7px),radial-gradient(circle at 70% 60%,rgba(255,255,255,0.15) 0 4px,transparent 5px),linear-gradient(180deg,#5cc8e8,#1a7fb0 50%,#03304f)', bgSize: '140px 140px,90px 90px,100% 100%', panel: 'rgba(230,250,255,0.92)', panel2: '#d2f1f8', text: '#073a52', muted: '#2f6a84', accent: '#ff7f6f', accentText: '#ffffff', border: '#7cd6ff', head: 'Baloo 2', body: 'Nunito', radius: '20px' },
    halloween: { bg: 'linear-gradient(180deg,#0d0617 0%,#3b1648 50%,#a2361f 85%,#ff8a2a 100%)', panel: 'rgba(26,14,32,0.9)', panel2: 'rgba(255,255,255,0.08)', text: '#ffe6cc', muted: '#d9a6ff', accent: '#ff7a1a', accentText: '#1a0a00', border: '#9b5cff', head: 'Creepster', body: 'Nunito', radius: '10px', glow: '#ff7a1a', dark: true },
    cyber: { bg: 'linear-gradient(rgba(0,229,255,0.12) 1px,transparent 1px),linear-gradient(90deg,rgba(0,229,255,0.12) 1px,transparent 1px),linear-gradient(180deg,#000,#14002e 60%,#3a0066)', bgSize: '40px 40px,40px 40px,100% 100%', panel: 'rgba(8,4,20,0.9)', panel2: 'rgba(0,229,255,0.08)', text: '#e6fbff', muted: '#9fd8ff', accent: '#00e5ff', accentText: '#000000', border: '#ff2fb3', head: 'Audiowide', body: 'Exo 2', radius: '4px', glow: '#00e5ff', dark: true },
    bonbons: { bg: 'radial-gradient(circle at 25% 25%,rgba(255,255,255,0.6) 0 8px,transparent 9px),radial-gradient(circle at 75% 75%,rgba(255,111,181,0.25) 0 10px,transparent 11px),linear-gradient(180deg,#c9b8ff,#ffc9ec 55%,#fff0f8)', bgSize: '80px 80px,110px 110px,100% 100%', panel: 'rgba(255,250,253,0.94)', panel2: '#ffe4f3', text: '#5a2350', muted: '#9a5a8a', accent: '#ff5ca8', accentText: '#ffffff', border: '#ffb3dc', head: 'Chewy', body: 'Nunito', radius: '26px' },
    kart: { bg: 'repeating-conic-gradient(#ffffff 0 25%,#e8edf2 0 50%) 0 0/48px 48px,linear-gradient(180deg,#2f8fff,#d6f0ff)', bgBlend: true, panel: 'rgba(255,255,255,0.95)', panel2: '#fff4c2', text: '#1a1a2e', muted: '#4a4a6a', accent: '#e8283a', accentText: '#ffffff', border: '#ffd23c', head: 'Luckiest Guy', body: 'Nunito', radius: '14px', italic: true },
    jungle: { bg: 'linear-gradient(180deg,#2e7d4f 0%,#5aa64f 45%,#9ccf6a 75%,#fff1b0 100%)', panel: 'rgba(255,248,225,0.94)', panel2: '#f4e5b8', text: '#2b1a0a', muted: '#6a4a24', accent: '#c0392b', accentText: '#fff6dc', border: '#8b5a2b', head: 'Bangers', body: 'Nunito', radius: '10px', letter: '0.06em' },
    plateforme: { bg: 'linear-gradient(180deg,#4a9cff 0%,#8ec5ff 70%,#55c34a 70%,#55c34a 76%,#c8742c 76%)', panel: '#fff8e8', panel2: '#ffe9b8', text: '#2a1608', muted: '#6a4020', accent: '#e52521', accentText: '#ffffff', border: '#2a1608', head: 'Press Start 2P', body: 'Nunito', radius: '0px', pixel: true, headSize: '0.7em' },
    cubes: { bg: 'linear-gradient(180deg,#6fa8ff 0%,#d2e4ff 60%,#5da83a 60%,#5da83a 64%,#8b5a34 64%)', panel: '#c6c6c6', panel2: '#8b8b8b', text: '#1a1a1a', muted: '#3a3a3a', accent: '#5da83a', accentText: '#ffffff', border: '#1a1a1a', head: 'Silkscreen', body: 'VT323', bodySize: '1.2em', radius: '0px', pixel: true },
    fantomes: { bg: 'radial-gradient(circle,#ffd8b0 0 3px,transparent 4px) 0 0/36px 36px,#000', panel: 'rgba(0,0,20,0.92)', panel2: 'rgba(34,68,255,0.15)', text: '#fff1d6', muted: '#ffd8b0', accent: '#ffe14d', accentText: '#000000', border: '#2244ff', head: 'Press Start 2P', body: 'Nunito', radius: '6px', glow: '#2244ff', dark: true, headSize: '0.7em' },
    vitesse: { bg: 'repeating-conic-gradient(#c46a1f 0 25%,#8a4214 0 50%) 0 0/60px 60px', panel: 'rgba(255,255,255,0.95)', panel2: '#e8f4ff', text: '#0f2a5c', muted: '#3a5a8a', accent: '#1f6fff', accentText: '#ffffff', border: '#ffd23c', head: 'Bungee', body: 'Nunito', radius: '18px', italic: true }
};

let loadedFonts = new Set();
const loadFonts = (fonts) => {
    const missing = fonts.filter((f) => f && !loadedFonts.has(f));
    if (!missing.length) return;
    missing.forEach((f) => loadedFonts.add(f));
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?' + missing.map((f) => 'family=' + f.replace(/ /g, '+') + ':wght@400;700').join('&') + '&display=swap';
    // Certaines polices n'ont qu'une graisse : on retombe sur une requête simple si besoin.
    link.onerror = () => missing.forEach((f) => {
        const l = document.createElement('link');
        l.rel = 'stylesheet';
        l.href = 'https://fonts.googleapis.com/css2?family=' + f.replace(/ /g, '+') + '&display=swap';
        document.head.appendChild(l);
    });
    document.head.appendChild(link);
};

export const applyAppTheme = (themeId) => {
    const u = UI[themeId] || UI.bois;
    loadFonts([u.head, u.body]);
    const head = `'${u.head}', system-ui, sans-serif`;
    const body = `'${u.body}', system-ui, sans-serif`;
    const panelShadow = u.pixel ? '6px 6px 0 rgba(0,0,0,0.85)' : u.glow ? `0 0 18px ${u.glow}66, 0 10px 30px rgba(0,0,0,0.45)` : '0 10px 30px rgba(0,0,0,0.18)';
    const btnShadow = u.pixel ? '4px 4px 0 rgba(0,0,0,0.85)' : u.glow ? `0 0 14px ${u.glow}` : '0 4px 0 rgba(0,0,0,0.25)';
    const css = `
body.app-themed { background: ${u.bg} !important; ${u.bgSize ? `background-size: ${u.bgSize} !important;` : ''} background-attachment: fixed !important; color: ${u.text} !important; font-family: ${body} !important; ${u.bodySize ? `font-size: ${u.bodySize};` : ''} }
body.app-themed .bg-stone-100 { background: transparent !important; }
body.app-themed .bg-white, body.app-themed .bg-stone-50, body.app-themed .bg-amber-50,
body.app-themed #message-modal > div, body.app-themed #tutorial-modal > div, body.app-themed #sacrifice-arrow-modal > div {
    background: ${u.panel} !important; color: ${u.text} !important; border: ${u.pixel ? 4 : 2}px solid ${u.border} !important;
    border-radius: ${u.radius} !important; box-shadow: ${panelShadow} !important; ${u.dark ? 'backdrop-filter: blur(6px);' : ''}
}
body.app-themed h1, body.app-themed h2, body.app-themed h3, body.app-themed h4 {
    font-family: ${head} !important; color: ${u.accent} !important; ${u.italic ? 'font-style: italic;' : ''} ${u.letter ? `letter-spacing: ${u.letter};` : ''}
    ${u.headSize ? `font-size: ${u.headSize} !important; line-height: 1.6 !important;` : ''}
    ${u.glow ? `text-shadow: 0 0 10px ${u.glow};` : u.pixel ? 'text-shadow: 3px 3px 0 rgba(0,0,0,0.35);' : 'text-shadow: 0 2px 0 rgba(0,0,0,0.12);'}
}
body.app-themed h1 { font-size: ${u.headSize ? '1.6rem' : '2.6rem'} !important; }
body.app-themed h1, body.app-themed h2 { ${u.glow ? '' : `text-shadow: 0 0 2px #fff, 0 0 8px rgba(255,255,255,0.95), 0 0 16px rgba(255,255,255,0.7), 0 3px 0 rgba(0,0,0,0.25) !important;`} }
body.app-themed .bg-white h2, body.app-themed .bg-white h3 { text-shadow: none !important; }
body.app-themed .text-amber-700, body.app-themed .text-amber-600 { color: ${u.accent} !important; }
body.app-themed .text-stone-800, body.app-themed .text-stone-900, body.app-themed .text-gray-900 { color: ${u.text} !important; }
body.app-themed .text-stone-700, body.app-themed .text-stone-600, body.app-themed .text-stone-500, body.app-themed .board-hint { color: ${u.muted} !important; }
body.app-themed .border-stone-300, body.app-themed .border-stone-200, body.app-themed .border-gray-300 { border-color: ${u.border} !important; }
body.app-themed .border-amber-600 { border-color: ${u.accent} !important; }
body.app-themed button { border-radius: ${u.radius} !important; font-family: ${u.pixel ? head : body} !important; ${u.pixel ? 'font-size: 0.8em;' : ''} }
body.app-themed button.bg-amber-700, body.app-themed button.bg-amber-600, body.app-themed button.bg-stone-700, body.app-themed button.bg-blue-600, body.app-themed #create-game-btn {
    background: ${u.accent} !important; color: ${u.accentText} !important; box-shadow: ${btnShadow} !important; ${u.pixel ? 'border: 3px solid #000 !important;' : ''}
}
body.app-themed button.bg-stone-200, body.app-themed button.bg-stone-500 { background: ${u.panel2} !important; color: ${u.text} !important; border: 2px solid ${u.border} !important; }
body.app-themed button.bg-red-700, body.app-themed button.bg-green-700 { box-shadow: ${btnShadow} !important; }
body.app-themed button:hover { filter: brightness(1.1); }
body.app-themed input, body.app-themed select { background: ${u.panel2} !important; color: ${u.text} !important; border: 2px solid ${u.border} !important; border-radius: ${u.radius} !important; }
body.app-themed select option, body.app-themed select optgroup { background: ${u.dark ? '#1a1530' : '#ffffff'}; color: ${u.dark ? '#ffffff' : '#111111'}; }
body.app-themed #game-board { background: transparent !important; padding: 0 !important; border: ${u.pixel ? 4 : 3}px solid ${u.border} !important; border-radius: ${u.radius} !important; box-shadow: ${panelShadow} !important; overflow: hidden; }
body.app-themed #game-board canvas { border-radius: 0 !important; }
body.app-themed .bg-stone-300 { background: ${u.panel2} !important; color: ${u.text} !important; border: 1px solid ${u.border}; }
body.app-themed .font-mono { font-family: ${u.pixel ? head : 'ui-monospace, monospace'} !important; }
body.app-themed a { color: ${u.accent} !important; }
`;
    let tag = document.getElementById('app-theme-style');
    if (!tag) {
        tag = document.createElement('style');
        tag.id = 'app-theme-style';
        document.head.appendChild(tag);
    }
    if (tag.textContent !== css) tag.textContent = css;
    document.body.classList.add('app-themed');
    document.body.dataset.theme = themeId;
};
