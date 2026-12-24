// Bất ngờ Giáng Sinh: pháo hoa
// Tự bắn từ 18 giờ ngày 24/12 đến hết ngày 25/12 (theo giờ trên máy của người xem); thêm ?fireworks vào địa chỉ để xem trước bất cứ lúc nào
// Có hai tiết mục:
// "Chương hoa" (màn đầu tiên khi mở cây hoa, khoảng 20 giây): dùng đốm sáng ghép thành cát tường, hồng, cúc, mẫu đơn nhiều lớp, màu lấy từ hoa trên cây;
//    sau khi hình hoa tản ra, tia lửa biến thành cánh hoa rơi; cuối cùng là đầu chó con và đầu mèo
// "Pháo hoa thật" (bắn vào đầu mỗi giờ sau đó, khoảng 18 giây, phỏng theo lễ hội pháo hoa Nhật Bản): đại cầu warimono → senrin (nghìn đoá) → bắn liên hồi → kết bằng kamuro vàng
// Nhấp đúp vào cây hoa: hai loại bắn luân phiên

export function isXmas(d = new Date()) {
  const m = d.getMonth(), day = d.getDate();
  return m === 11 && ((day === 24 && d.getHours() >= 18) || day === 25);
}

const C = {
  red: [1.0, 0.26, 0.32], orange: [1.0, 0.58, 0.22], gold: [1.0, 0.80, 0.40], silver: [0.90, 0.93, 1.0],
  blue: [0.36, 0.58, 1.0], cyan: [0.40, 0.92, 1.0], green: [0.42, 1.0, 0.58], violet: [0.70, 0.42, 1.0],
  pink: [1.0, 0.46, 0.72], peach: [1.0, 0.70, 0.60], lavender: [0.78, 0.64, 1.0], pearl: [1.0, 0.95, 0.92],
};
const SPARK_COLORS = ['red', 'orange', 'gold', 'silver', 'blue', 'cyan', 'green', 'violet', 'pink'];
// Bảng màu rực cho pháo hoa năm mới (nam-moi.js, ket-thuc.js dùng chung); RAINBOW xếp theo vòng màu
export const VIVID = { ruby: [1, 0.14, 0.24], orange: [1, 0.46, 0.08], gold: [1, 0.76, 0.24], lime: [0.62, 1, 0.2], emerald: [0.1, 1, 0.46], cyan: [0.08, 0.88, 1], blue: [0.2, 0.42, 1], violet: [0.6, 0.24, 1], magenta: [1, 0.18, 0.76] };
const RAINBOW = Object.values(VIVID);
// Pháo hoa cánh hoa: dùng màu hoa sẵn có trên cây (hồng phấn thạch anh, hồng đậm, hồng tím nhạt, cát tường trắng, cát tường xanh, màu sâm panh)
const FLOWER = [[0.98, 0.72, 0.80], [0.95, 0.54, 0.68], [0.80, 0.70, 0.96], [1.0, 0.97, 0.95], [0.76, 0.92, 0.74], [0.98, 0.86, 0.66]];
// Thứ tự đổi màu của đại cầu warimono (lớp ngoài → lớp giữa → lõi, mỗi lớp lần lượt đổi màu)
const WARI = [
  [['pink', 'gold', 'silver'], ['lavender', 'pink'], ['gold', 'silver']],
  [['cyan', 'violet', 'pink'], ['gold', 'green'], ['silver', 'red']],
  [['gold', 'red', 'silver'], ['blue', 'cyan'], ['pink', 'gold']],
  [['violet', 'cyan', 'silver'], ['pink', 'gold'], ['green', 'silver']],
];
const SNOW = [0.96, 0.97, 1.0];

export function createFireworks(THREE, scene, camera, shared, tree) {
  const MAX = 40000;
  const SC = tree.scale || 1;
  const pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 4), misc = new Float32Array(MAX * 3);   // misc: kích thước, hình dạng (0 đốm tròn / 1 cánh hoa), góc xoay
  const P = [], freeList = [];
  for (let i = 0; i < MAX; i++) { P.push({ alive: false, i }); freeList.push(MAX - 1 - i); }
  let hi = 0;                                                  // chỉ các ô từ 0 tới hi có thể đang dùng, phần sau khỏi duyệt và khỏi gửi lên card đồ hoạ
  const spawn = (o) => {
    if (!freeList.length) return null;
    const p = P[freeList.pop()]; if (p.i >= hi) hi = p.i + 1;
    p.alive = true; p.age = 0; p.vx = p.vy = p.vz = 0; p.rot = 0; p.shape = 0; p.a = 1;
    p.size0 = 0; p.drag = 0; p.grav = 0; p.trail = 0; p.seq = null; p.crackle = false; p.petalDrop = 0; p.big = false; p.fl = undefined; p.cn = 0; p.cs = 0; p.dim = 1; p.cc = null; p.kn = 0; p.cx = null;
    return Object.assign(p, o);
  };

  const g = new THREE.BufferGeometry();
  const aPos = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
  const aCol = new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage);
  const aMisc = new THREE.BufferAttribute(misc, 3).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', aPos); g.setAttribute('aCol', aCol); g.setAttribute('aMisc', aMisc);
  // Vẽ hai lớp: một lớp đốm sáng và cánh hoa màu đặc (nhìn rõ cả trên nền sáng), một lớp ánh sáng mềm cộng dồn (phát sáng trên nền tối)
  const uVivid = { value: 0 };                                 // 1: pháo năm mới, màu đậm và rực hơn; 0: pháo ở cảnh cây hoa
  const mat = (glow) => new THREE.ShaderMaterial({
    uniforms: { ...shared, uVivid }, transparent: true, depthWrite: false, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: /* glsl */`
      attribute vec4 aCol;
      attribute vec3 aMisc;
      uniform float uPR, uScale;
      varying vec4 vCol;
      varying vec2 vMisc;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aCol.a > 0.003 ? aMisc.x * ${glow ? '(aMisc.y > 2.5 ? 1.7 : 3.0)' : '1.0'} * uPR * uScale / -mv.z : 0.0;
        vCol = aCol; vMisc = ${glow ? 'vec2(0.0, 0.0)' : 'aMisc.yz'};
      }
    `,
    fragmentShader: /* glsl */`
      uniform float uVivid;
      varying vec4 vCol;
      varying vec2 vMisc;
      void main() {
        vec2 q = gl_PointCoord - 0.5;
        float c = cos(vMisc.y), s = sin(vMisc.y);
        q = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
        float a;
        if (vMisc.x > 1.5) discard;                    // tia chớp: chỉ cần lớp ánh sáng mềm bên ngoài
        if (vMisc.x > 0.5) {
          // Cánh hoa: hình bầu dục một đầu tròn, một đầu nhọn
          vec2 e = vec2(q.x * 2.3, q.y * 1.15 + 0.06);
          float w = 1.0 - smoothstep(0.0, 1.0, q.y + 0.5) * 0.35;
          a = smoothstep(0.5, 0.18, length(e) / w) + 0.2 * smoothstep(0.5, 0.0, length(q));
        } else {
          a = pow(max(1.0 - length(q) * 2.0, 0.0), 1.8);
        }
        if (a < 0.01) discard;
        ${glow
          ? 'gl_FragColor = vec4(vCol.rgb, a * a * min(vCol.a, 1.0) * mix(0.24, 0.36, uVivid));'
          : 'gl_FragColor = vec4(min(mix(vCol.rgb, vec3(1.0), (1.0 - vMisc.x) * a * a * mix(0.55, 0.32, uVivid)) * (0.85 + 0.3 * a), 1.0), min(a * 1.3, 1.0) * min(vCol.a, 1.0));'}
      }
    `,
  });
  // Lớp thứ ba: hoa dùng cho Chương hoa, lấy thẳng từ ảnh hoa của cây (tree.atlas, 4 cột × 3 hàng), cùng loại với hoa trên cây
  const flowerMat = new THREE.ShaderMaterial({
    uniforms: { ...shared, uAtlas: { value: tree.atlas } }, transparent: true, depthWrite: false,
    vertexShader: /* glsl */`
      attribute vec4 aCol;
      attribute vec3 aMisc;
      uniform float uPR, uScale;
      varying float vA, vIdx, vRot;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (aMisc.y > 2.5 && aCol.a > 0.003) ? aMisc.x * uPR * uScale / -mv.z : 0.0;
        vA = aCol.a; vIdx = aMisc.y - 3.0; vRot = aMisc.z;
      }
    `,
    fragmentShader: /* glsl */`
      uniform sampler2D uAtlas;
      varying float vA, vIdx, vRot;
      void main() {
        vec2 pc = gl_PointCoord - 0.5;
        float c = cos(vRot), s = sin(vRot);
        vec2 uv = mat2(c, -s, s, c) * pc + 0.5;
        if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) discard;
        float col = mod(vIdx, 4.0), row = floor(vIdx / 4.0);
        vec4 t = texture2D(uAtlas, vec2((col + uv.x) / 4.0, 1.0 - (row + uv.y) / 3.0));
        if (t.a < 0.45) discard;
        vec3 rgb = t.rgb * 1.05 + vec3(0.12, 0.05, 0.08) * min(vA, 1.0);   // hoa tự sáng, pha chút ánh hồng
        gl_FragColor = vec4(min(rgb, vec3(1.0)), min(vA, 1.0));
      }
    `,
  });
  const glowPts = new THREE.Points(g, mat(true)), pts = new THREE.Points(g, mat(false)), flowerPts = new THREE.Points(g, flowerMat);
  for (const p of [glowPts, pts, flowerPts]) { p.frustumCulled = false; scene.add(p); }
  glowPts.renderOrder = 4; pts.renderOrder = 6; flowerPts.renderOrder = 5;

  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const xyz = (v) => ({ vx: v[0], vy: v[1], vz: v[2] });
  const queue = [];   // đang chờ bắn: { at: giây, type }
  let T = 0;
  const v3 = new THREE.Vector3();

  // Tìm vị trí nổ: phía sau và phía trên cây, đảm bảo cả quả pháo nằm trong khung hình (cửa sổ mini cũng vậy)
  // Nếu không đủ chỗ cho cả quả thì thu nhỏ lại một chút rồi tìm tiếp (trong cửa sổ mini sẽ tự nhỏ đi)
  const fits = (x, y, z, R, big) => [[0, 0], [R, 0], [-R, 0], [0, R], [0, -R * 0.7]].every(([dx, dy]) => {
    v3.set(x + dx, y + dy, z).project(camera);
    return big ? Math.abs(v3.x) < 1.05 && v3.y < 1.35 && v3.y > -0.7 : Math.abs(v3.x) < 0.94 && v3.y < 0.94 && v3.y > -0.3;
  });
  let side = Math.random() < 0.5 ? -1 : 1;
  function pickBurst(R, center, pos) {
    const zb = tree.z - rnd(2.0, 4.0);
    if (pos !== undefined) {
      // chỉ định trái (-1), giữa (0), phải (1): ba quả chốt màn nằm cạnh nhau
      for (let k = 0; k < 14; k++, R *= 0.92) {
        const x = pos * R * 1.15, y = tree.top - R * (pos === 0 ? 0.1 : 0.35);
        if (fits(x, y, zb, R, true)) return [x, y, zb, R];
      }
    }
    if (center === 2) {
      // Đại cầu, kamuro: có thể phủ nửa bầu trời, cây chỉ che một dải hẹp ở giữa
      side = -side;
      for (let k = 0; k < 14; k++, R *= 0.92) {
        const x = side * R * rnd(0.3, 0.55), y = tree.top - R * rnd(0.2, 0.4);   // đại cầu có thể vượt ra khỏi mép trên khung hình để trông lớn hơn
        if (fits(x, y, zb, R, true)) return [x, y, zb, R];
      }
    }
    if (center === 1) {
      // Pháo tạo hình và đại cầu cần nhìn rõ: ưu tiên đặt ngay trên ngọn cây (cửa sổ mini), không đủ chỗ thì luân phiên hai bên trái / phải cây (bản web)
      side = -side;
      for (let k = 0; k < 12; k++, R *= 0.9) {
        const above = [rnd(-0.3, 0.3), tree.top + R * 0.75 + 0.6];
        if (fits(above[0], above[1], zb, R)) return [above[0], above[1], zb, R];
        for (const s of [side, -side]) {
          const x = s * (R * 0.95 + 1.3), y = tree.top - R * 0.35;
          if (fits(x, y, zb, R)) return [x, y, zb, R];
        }
      }
    }
    for (let k = 0; k < 40; k++) {
      if (k && k % 8 === 0) R *= 0.85;
      const x = rnd(-4.8, 4.8) * SC, y = tree.top + rnd(-3.0, 1.2 * SC);
      if (fits(x, y, zb, R)) return [x, y, zb, R];
    }
    return [0, tree.top - 1.0, zb, R];
  }

  // Bán kính sau khi nổ của từng loại pháo (đơn vị của cảnh)
  const SIZE = { petal: [2.4, 3.0], peony: [2.6, 3.2], mum: [2.8, 3.4], crackle: [2.5, 3.0], wari: [6.4, 7.0], senrin: [3.2, 3.6], kamuro: [4.2, 4.8], dog: [2.4, 2.4], cat: [2.4, 2.4], dogF: [2.6, 2.6], catF: [2.6, 2.6], giga: [7.6, 8.2], fwari: [6.0, 6.6], fpeony: [3.6, 4.2], fring: [3.4, 4.0], fsenrin: [3.8, 4.2], fkamuro: [4.4, 5.0] };
  const CENTER = { dog: 1, cat: 1, dogF: 1, catF: 1, wari: 2, kamuro: 2, fwari: 2, fkamuro: 2, giga: 2 };
  function rocket(type, pos) {
    const [bx, by, bz, R] = pickBurst(rnd(...SIZE[type]) * SC, CENTER[type], pos);
    const y0 = tree.bottom + rnd(0.5, 2.5), x0 = bx + rnd(-0.7, 0.7);
    spawn({ kind: 'rocket', type, x: x0, y: y0, z: bz, x0, y0, tx: bx, ty: by, R, life: /wari|giga/.test(type) ? 1.6 : rnd(1.0, 1.3), size: /wari|giga/.test(type) ? 0.34 : 0.24, c: [1.0, 0.9, 0.75] });
  }

  // Hướng ngẫu nhiên (hơi tản) và hướng đều (quả cầu rất tròn kiểu warimono Nhật)
  const sphere = (sp) => { const u = rnd(-1, 1), th = rnd(0, Math.PI * 2), s = Math.sqrt(1 - u * u); return [s * Math.cos(th) * sp, u * sp, s * Math.sin(th) * sp * 0.6]; };
  const fib = (k, n, sp) => { const y = 1 - 2 * (k + 0.5) / n, s = Math.sqrt(1 - y * y), th = k * 2.39996; return [s * Math.cos(th) * sp, y * sp, s * Math.sin(th) * sp * 0.7]; };
  // Vận tốc ban đầu của tia lửa = bán kính × lực cản không khí, nhờ vậy cuối cùng tản đúng tới bán kính này
  function spark(r, v, c, o = {}) {
    return spawn({ kind: 'spark', x: r.tx, y: r.ty, z: r.z, ...xyz(v), c: c.slice(), base: c, size: 0.11 * SC ** 0.3, drag: 1.6, grav: 0.7, life: rnd(1.6, 2.3), ...o });
  }
  function head(r, shape, c, o = {}) {
    // Pháo tạo hình: mọi điểm nằm trên cùng một mặt phẳng hướng thẳng ống kính, tản ra rồi dừng một lúc mới từ từ rơi
    // Giống pháo tạo hình thật: loé sáng một tiếng rồi tia lửa bật mạnh từ tâm ghép thành hình, kéo đuôi ngắn nhấp nháy, sau đó rủ xuống và lách tách khi tắt
    const sp = r.R * 0.7 * 4.0;
    for (const [x, y] of shape) {
      const cc = typeof c === 'function' ? c(x, y) : c;   // màu của từng điểm (với hình hoa, mỗi điểm một màu)
      for (let d = 0; d < 2; d++) {
      const j = d ? 0.02 : 0;
      spark(r, [(x + rnd(-j, j)) * sp, (y + rnd(-j, j)) * sp, rnd(-0.05, 0.05)], cc, { drag: 4.0, grav: 0.55, life: rnd(2.4, 2.9), size: 0.13 * SC ** 0.3, trail: 0.18, crackle: Math.random() < 0.4, ...o });
      }
    }
    glitter(r, 50);
  }
  // Chương hoa: khi nổ, thứ bay ra là chính những bông hoa thật trên cây (cát tường, hồng, White Litchi…), chuyển động giống pháo hoa thật:
  // bung mạnh → bị không khí hãm lại → dừng giữa không trung một chút → kéo theo đốm lửa vàng từ từ rủ xuống, vừa xoay vừa rơi
  // Mã số hoa (giống index.html): 0 cát tường trắng 1 cát tường hồng 2 cát tường xanh 3 hồng phấn 4 hồng tím nhạt 5 hồng trắng White Litchi
  //                                 6 hồng đen Black Baccara 7 cúc sô-cô-la 8 hồng tím khói 9 cúc lá bạc 10 khuynh diệp 11 hoa baby
  const FL = { 0: [1.0, 0.97, 0.95], 1: [0.98, 0.72, 0.80], 2: [0.76, 0.92, 0.74], 3: [0.95, 0.54, 0.68], 4: [0.80, 0.70, 0.96], 5: [1.0, 0.95, 0.92], 6: [0.45, 0.12, 0.2], 7: [0.5, 0.3, 0.25], 8: [0.78, 0.68, 0.84], 9: [0.8, 0.85, 0.82], 10: [0.6, 0.75, 0.65], 11: [1.0, 1.0, 1.0] };
  // Quả siêu lớn chốt màn: dùng nhiều loại hoa theo tỉ lệ của cây; hoa trắng và hoa baby nhiều (giữ cảm giác hoa bạc), lá chỉ điểm xuyết; hồng Black Baccara và cúc sô-cô-la quá tối nên không dùng
  const GIGA_MIX = [[5, 16], [0, 14], [11, 16], [1, 10], [3, 8], [4, 8], [8, 5], [2, 6], [9, 4], [10, 3]];
  const gigaPick = () => { let x = Math.random() * 90; for (const [i, w] of GIGA_MIX) { if ((x -= w) <= 0) return i; } return 5; };
  const BOUQUETS = [[1, 5], [3, 0], [4, 5], [1, 2], [8, 1], [0, 4], [3, 5, 2]];   // mỗi quả pháo dùng một hai loại hoa, như một bó hoa
  let bq = (Math.random() * BOUQUETS.length) | 0;
  function bloom(r, v, idx, o = {}) {
    const c = FL[idx];
    return spawn({ kind: 'bloom', x: r.tx, y: r.ty, z: r.z, ...xyz(v), c: c.slice(), base: c, shape: 3 + idx, rot: rnd(0, 6.28), rv: rnd(-1.5, 1.5),
      size: rnd(0.34, 0.46) * SC ** 0.5, drag: 1.8, grav: 0.4, life: rnd(3.4, 4.0), trail: 0.12, ph: rnd(0, 6.28), sw: rnd(0.2, 0.45), ...o });
  }
  function flower(r, t) {
    const R = r.R, set = BOUQUETS[bq++ % BOUQUETS.length], fpick = () => set[(Math.random() * set.length) | 0];
    if (t === 'fwari') {
      // Đại cầu hoa: vòng ngoài là quả cầu hoa lớn, bên trong là một vòng loại hoa khác, chính giữa là cụm đốm sáng đổi màu
      for (let k = 0; k < 260; k++) bloom(r, fib(k, 260, R * 1.8 * rnd(0.97, 1.03)), set[0]);
      for (let k = 0; k < 120; k++) bloom(r, fib(k, 120, R * 1.8 * 0.6), set[1 % set.length], { size: rnd(0.28, 0.36) * SC ** 0.5 });
      for (let k = 0; k < 90; k++) spark(r, fib(k, 90, R * 1.8 * 0.3), C.gold, { seq: [C.gold, C.pink, C.silver], drag: 1.8, grav: 0.3, life: rnd(2.6, 3.0), size: 0.12 * SC ** 0.3 });
    } else if (t === 'fpeony') {
      for (let k = 0; k < 170; k++) bloom(r, fib(k, 170, R * 1.8 * rnd(0.95, 1.03)), fpick());
      glitter(r, 50);
    } else if (t === 'fring') {
      // Vòng hoa: một vòng hoa nằm nghiêng
      const tilt = rnd(-0.9, 0.9), yaw = rnd(0, Math.PI), sp = R * 1.8;
      for (let k = 0; k < 90; k++) {
        const th = (k / 90) * Math.PI * 2, x = Math.cos(th), y = Math.sin(th), yy = y * Math.cos(tilt), zz = y * Math.sin(tilt);
        bloom(r, [(x * Math.cos(yaw) - zz * Math.sin(yaw)) * sp, yy * sp, (x * Math.sin(yaw) + zz * Math.cos(yaw)) * sp * 0.6], fpick());
      }
      for (let k = 0; k < 40; k++) spark(r, sphere(R * 1.8 * 0.35), C.gold, { drag: 1.8, life: rnd(1.4, 1.8) });
    } else if (t === 'fsenrin') {
      // Senrin bằng hoa: nổ ra hơn chục mồi lửa, mỗi mồi lại nở thành một cụm hoa nhỏ
      for (let k = 0; k < 14; k++) spawn({ kind: 'carrier', x: r.tx, y: r.ty, z: r.z, ...xyz(fib(k, 14, R * 2.0)), drag: 2.0, grav: 0.3, life: rnd(0.7, 1.0), size: 0.07, c: [1.0, 0.85, 0.6], R: R * 0.3, fl: fpick() });
    } else if (t === 'fkamuro') {
      // Kamuro bằng hoa: hoa kéo theo đuôi vàng dài rủ xuống
      for (let k = 0; k < 200; k++) bloom(r, fib(k, 200, R * 1.8 * rnd(0.95, 1.0)), fpick(), { trail: 0.35, grav: 0.75, life: rnd(4.2, 5.0), crackle: Math.random() < 0.25 });
      glitter(r, 80);
    }
  }
  // Tạo hình ghép bằng hoa: đường viền một loại hoa, ngũ quan (các điểm gần tâm) một loại khác, cạnh mỗi bông kèm một đốm lửa vàng nhỏ
  function headFlower(r, shape, outline, feature) {
    const sp = r.R * 0.7 * 4.0;
    for (const [x, y] of shape) {
      const v = [x * sp, y * sp, rnd(-0.05, 0.05)], inner = Math.hypot(x, y) < 0.6;
      bloom(r, v, inner ? feature : outline, { drag: 4.0, grav: 0.3, life: rnd(3.0, 3.4), trail: 0.08, size: rnd(0.24, 0.3) * SC ** 0.5 });
      if (Math.random() < 0.5) spark(r, [v[0] * rnd(0.97, 1.03), v[1] * rnd(0.97, 1.03), v[2]], C.gold, { drag: 4.0, grav: 0.45, life: rnd(2.0, 2.6), size: 0.09 * SC ** 0.3, crackle: Math.random() < 0.3 });
    }
    glitter(r, 40);
  }
  function glitter(r, n) {
    for (let k = 0; k < n; k++) spawn({ kind: 'glitter', x: r.tx, y: r.ty, z: r.z, ...xyz(sphere(r.R * rnd(1.2, 2.8))), life: rnd(1.4, 2.4), size: rnd(0.07, 0.11), c: [1.0, 0.9, 0.7], ph: rnd(0, 6.28) });
  }

  // Pháo năm mới: vị trí, màu, số tia do nam-moi.js đưa vào. kind: 'no' nở ngay tại chỗ, 'ru' tia rủ dài, 'tim' hình trái tim
  function rocketNY(q) {
    const at = { kind: 'rocket', type: 'ny', q, z: q.z, tx: q.x, ty: q.y, R: q.R, size: 0.2 * (q.size || 1), c: q.c1, dim: q.dim || 1 };
    if (q.kind === 'no') spawn({ ...at, x: q.x, y: q.y, x0: q.x, y0: q.y, life: 0.01 });
    else { const y0 = q.y - (q.rise || q.R * 2.6), x0 = q.x + rnd(-0.4, 0.4); spawn({ ...at, x: x0, y: y0, x0, y0, life: q.life || rnd(0.75, 0.9) }); }
  }
  // Màu cầu vồng theo hướng bay: mỗi phía một màu, chuyển dần sang màu bên cạnh
  const hue = (v, turn = 0) => { const n = RAINBOW.length; return RAINBOW[Math.floor(((Math.atan2(v[1], v[0]) / 6.2832 + 1 + turn) % 1) * n) % n]; };
  function burstNY(r) {
    const q = r.q, n = q.less && q.less() ? Math.round(q.n * 0.5) : q.n, seq = [q.c1, q.c1, q.c2], z = (q.size || 1) * 1.45, dim = q.dim || 1;   // size, dim: quả nhỏ và mờ hơn cho cảnh cuối
    spawn({ kind: 'flash', x: r.tx, y: r.ty, z: r.z, life: 0.3, size: q.R * 0.55, shape: 2, c: q.c2, dim });
    if (q.kind === 'tim') {
      const shape = [];
      for (let k = 0; k < 64; k++) { const t = k / 64 * Math.PI * 2, s = Math.sin(t); shape.push([s * s * s, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16 + 0.12]); }
      for (const [x, y] of shape) spark(r, [x * q.R * 4, y * q.R * 4, 0], q.c1, { seq, drag: 4, grav: 0.3, life: rnd(2.2, 2.6), size: 0.24 * z, dim, trail: q.trail });
      for (const [x, y] of shape) if (Math.random() < 0.6) spark(r, [x * q.R * 3.7, y * q.R * 3.7, 0], q.c2, { drag: 4, grav: 0.3, life: rnd(1.8, 2.4), size: 0.15 * z, dim });
      return;
    }
    const R = q.R, tr = q.trail, more = (seq2, frac, k0, size, life) => { for (let k = 0; k < k0; k++) spark(r, fib(k, k0, R * 1.8 * frac * rnd(0.98, 1.02)), seq2[0], { seq: seq2, drag: 1.8, grav: 0.3, life: rnd(life, life + 0.5), size: size * z, dim, trail: tr }); };
    if (q.kind === 'sac') {                                    // cầu vồng: mỗi phía một màu, lớp trong lệch nửa vòng màu nên hai lớp luôn khác nhau
      const turn = Math.random();
      for (const [f, m, s, t0, l] of [[1, 0.66, 0.19, 0, 2.3], [0.55, 0.34, 0.16, 0.5, 2]]) for (let k = 0, N = n * m | 0; k < N; k++) {
        const v = fib(k, N, R * 1.8 * f * rnd(0.97, 1.02)), a = hue(v, turn + t0), b = hue(v, turn + t0 + 0.22);
        spark(r, v, a, { seq: [a, a, b], drag: 1.8, grav: 0.32, life: rnd(l, l + 0.5), size: s * z, dim, trail: tr });
      }
    } else if (q.kind === 'no' || q.kind === 'cau') {                 // đại cầu ba lớp đồng tâm, mỗi lớp đổi màu lần lượt
      const c3 = q.c3 || q.c2;
      more([q.c1, c3, q.c2], 1, n * 0.58 | 0, 0.18, 2.4); more([c3, q.c2], 0.64, n * 0.28 | 0, 0.16, 2.2); more([q.c2, q.c1], 0.32, n * 0.14 | 0, 0.15, 2);
    } else if (q.kind === 'thac') {                            // thác vàng: kéo đuôi dài, từ từ rủ xuống
      for (let k = 0; k < n; k++) spark(r, fib(k, n, R * 1.65 * rnd(0.9, 1)), k % 3 ? q.c1 : q.c2, { seq: k % 3 ? [q.c1, q.c1, q.c2] : [q.c2, q.c1], trail: tr * 3.5, drag: 1.6, grav: 0.75, life: rnd(2.8, 3.6), size: 0.16 * z, dim, crackle: Math.random() < 0.25 });
    } else if (q.kind === 'nghin') {                           // nghìn đoá: nhiều mồi nhỏ, mỗi mồi nở thành một bông
      const m = Math.max(6, Math.min(15, n / 16 | 0));
      for (let k = 0; k < m; k++) spawn({ kind: 'carrier', x: r.tx, y: r.ty, z: r.z, ...xyz(fib(k, m, R * 1.7)), drag: 2, grav: 0.3, life: rnd(0.45, 0.8), size: 0.07, c: q.c2, R: R * 0.3, cc: q.many ? RAINBOW[(k * 4 + 1) % RAINBOW.length] : k % 2 ? q.c1 : q.c2, kn: Math.max(9, n / m | 0), dim });
    } else if (q.kind === 'lach') {                            // lách tách: tia tắt thì nổ thêm chùm chớp, nửa trắng nửa màu
      for (let k = 0; k < n; k++) spark(r, fib(k, n, R * 1.8 * rnd(0.8, 1.02)), k % 3 ? q.c1 : q.c2, { drag: 1.8, grav: 0.4, life: rnd(1.1, 1.8), size: 0.17 * z, dim, trail: tr * 1.5, crackle: true, cx: k % 2 ? q.c3 || q.c2 : null });
    } else if (q.kind === 'hoa') {                             // hoa thật trên cây bung ra rồi rơi, giữa là nhuỵ sáng
      const set = pick([[3, 1], [3, 4], [1, 3, 4]]), m = n * 0.45 | 0;
      for (let k = 0; k < m; k++) bloom(r, fib(k, m, R * 1.8 * rnd(0.72, 1.02)), pick(set), { size: rnd(0.26, 0.36) * z, life: rnd(2.6, 3.4), trail: tr, dim });
      more([q.c1, q.c2], 0.5, n * 0.3 | 0, 0.14, 1.8);
    } else if (q.kind === 'dai') {                             // quả chốt màn: tia cầu vồng ngả dần về một màu, trộn hoa, tắt thì lách tách cả vùng
      const turn = Math.random();
      for (let k = 0; k < n; k++) { const v = fib(k, n, R * 1.7 * rnd(0.88, 1.02)), a = k % 5 ? hue(v, turn) : q.c1; spark(r, v, a, { seq: [a, a, q.c2], cx: a, drag: 1.7, grav: 0.5, life: rnd(2.1, 3.2), size: 0.19 * z, dim, trail: tr * 2, crackle: Math.random() < 0.5 }); }
      const m = n * 0.3 | 0; for (let k = 0; k < m; k++) bloom(r, fib(k, m, R * 1.7 * rnd(0.6, 0.95)), gigaPick(), { drag: 1.7, grav: 0.45, life: rnd(2.4, 3.1), trail: 0, size: rnd(0.28, 0.38) * z, dim });
    } else {
      const soft = q.kind === 'ru';
      for (let k = 0; k < n; k++) spark(r, fib(k, n, R * 1.8 * rnd(0.94, 1.02)), q.c1, { seq, drag: 1.8, grav: soft ? 0.7 : 0.35, life: soft ? rnd(2.6, 3.3) : rnd(1.7, 2.3), size: 0.19 * z, dim, trail: tr * (soft ? 2.5 : 1) });
      more([q.c2], 0.47, n * 0.3 | 0, 0.15, 1.3);
    }
  }

  function burst(r) {
    if (r.type === 'ny') { burstNY(r); return; }
    const bigFlash = r.type === 'giga' || r.type === 'wari' || r.type === 'kamuro' || r.type === 'fwari' || r.type === 'fkamuro';
    spawn({ kind: 'flash', x: r.tx, y: r.ty, z: r.z, life: bigFlash ? 0.45 : 0.3, size: (bigFlash ? 4.0 : 2.2) * SC ** 0.5, big: bigFlash, shape: 2, c: [1.0, 0.94, 0.86] });
    const t = r.type, R = r.R;
    if (t === 'petal') {
      const main = pick(FLOWER), other = pick(FLOWER);
      const N = (140 + Math.random() * 50) | 0;
      for (let k = 0; k < N; k++) {
        const c = Math.random() < 0.7 ? main : other;
        spawn({ kind: 'petal', x: r.tx, y: r.ty, z: r.z, ...xyz(sphere(R * 3.2 * rnd(0.85, 1.0))), life: rnd(4.5, 6.5),
          size: rnd(0.22, 0.34), shape: 1, rot: rnd(0, 6.28), rv: rnd(-2, 2), c: c.slice(), base: c, ph: rnd(0, 6.28), sw: rnd(0.25, 0.55) });
      }
      glitter(r, 40);
    } else if (t === 'peony') {
      // Mẫu đơn: hình cầu, đi được nửa đường thì đổi sang màu khác
      const a = pick(SPARK_COLORS), b = pick(SPARK_COLORS);
      for (let k = 0; k < 170; k++) spark(r, sphere(R * 1.6 * rnd(0.92, 1.0)), C[a], { seq: [C[a], C[b]], trail: 0.05 });
      for (let k = 0; k < 40; k++) spark(r, sphere(R * 1.6 * 0.45), C.silver, { life: rnd(1.0, 1.4) });
    } else if (t === 'mum') {
      // Hoa cúc: mỗi tia lửa kéo theo một cái đuôi vàng
      const a = pick(SPARK_COLORS);
      for (let k = 0; k < 150; k++) spark(r, sphere(R * 1.6 * rnd(0.9, 1.0)), C[a], { trail: 0.3, life: rnd(1.8, 2.4) });
    } else if (t === 'crackle') {
      // Lách tách: khi tia lửa tắt lại nổ thêm một chuỗi chớp trắng
      const a = pick(SPARK_COLORS);
      for (let k = 0; k < 110; k++) spark(r, sphere(R * 1.6 * rnd(0.85, 1.0)), C[a], { crackle: true, life: rnd(1.1, 1.5), trail: 0.08 });
    } else if (t === 'wari') {
      // Đại cầu warimono: ba quả cầu đồng tâm gồm lớp ngoài, lớp giữa và lõi, mỗi lớp lần lượt đổi màu; nhiều tia lửa, rất tròn, dừng lâu trên không
      const scheme = WARI[wariNo++ % WARI.length];
      const layer = (n, frac, seq, size) => { for (let k = 0; k < n; k++) spark(r, fib(k, n, R * 1.8 * frac * rnd(0.98, 1.02)), C[seq[0]],
        { seq: seq.map((x) => C[x]), drag: 1.8, grav: 0.3, life: rnd(3.1, 3.6), size: size * SC ** 0.3, trail: 0.05 }); };
      layer(680, 1.0, scheme[0], 0.13); layer(340, 0.64, scheme[1], 0.12); layer(150, 0.32, scheme[2], 0.12);
    } else if (t === 'senrin') {
      // Senrin: nổ ra hơn chục mồi lửa nhỏ khó thấy, một lúc sau mỗi mồi nở thành một bông hoa nhỏ
      for (let k = 0; k < 16; k++) spawn({ kind: 'carrier', x: r.tx, y: r.ty, z: r.z, ...xyz(fib(k, 16, R * 2.0)), drag: 2.0, grav: 0.3, life: rnd(0.7, 1.0), size: 0.07, c: [1.0, 0.85, 0.6], R: R * 0.28 });
    } else if (t === 'kamuro') {
      // Kamuro: tia lửa vàng kéo đuôi dài, từ từ rủ xuống như thác vàng
      for (let k = 0; k < 380; k++) spark(r, fib(k, 380, R * 1.6 * rnd(0.93, 1.0)), C.gold, { trail: 0.2, life: rnd(4.0, 4.8), drag: 1.6, grav: 0.8, size: 0.11 * SC ** 0.3, crackle: Math.random() < 0.35 });
      glitter(r, 80);
    } else if (t === 'giga') {
      // Quả siêu lớn "cây lửa hoa bạc": tia lửa trắng bạc và vàng phủ kín hơn nửa bầu trời, kéo đuôi sáng, khi tắt lách tách nhấp nháy cả một vùng
      for (let k = 0; k < 760; k++) spark(r, fib(k, 760, R * 1.7 * rnd(0.9, 1.02)), Math.random() < 0.6 ? C.silver : C.gold,
        { drag: 1.7, grav: 0.5, life: rnd(2.6, 4.6), size: 0.17 * SC ** 0.3, trail: 0.18, crackle: Math.random() < 0.85, cn: 4, cs: 1.6 });
      for (let k = 0; k < 220; k++) spark(r, fib(k, 220, R * 1.7 * 0.5), C.gold, { drag: 1.7, grav: 0.4, life: rnd(2.0, 3.4), size: 0.15 * SC ** 0.3, trail: 0.15, crackle: true, cn: 4, cs: 1.6 });
      // Thêm một lớp hoa nữa (nhiều loại trộn theo tỉ lệ) cho quả cầu dày và đầy đặn hơn; hoa cũng kéo đuôi vàng nhỏ và lách tách khi tắt
      for (let k = 0; k < 520; k++) bloom(r, fib(k, 520, R * 1.7 * rnd(0.75, 1.0)), gigaPick(),
        { drag: 1.7, grav: 0.45, life: rnd(3.2, 4.4), trail: 0.15, crackle: Math.random() < 0.5, size: rnd(0.3, 0.4) * SC ** 0.5 });
      glitter(r, 200);
    } else if (t[0] === 'f') {
      flower(r, t);
    } else if (t === 'dog' || t === 'dogF') {
      // Đầu chó con: mặt tròn + hai tai cụp + mắt + mũi
      const shape = [];
      for (let k = 0; k < 80; k++) { const th = (k / 80) * Math.PI * 2; shape.push([Math.cos(th) * 0.9, Math.sin(th) * 0.82]); }
      for (const sgn of [-1, 1]) {
        for (let k = 0; k < 26; k++) {   // tai: hình bầu dục dài rủ từ hai bên đỉnh đầu xuống cạnh má
          const th = (k / 26) * Math.PI * 2, ex = Math.cos(th) * 0.26, ey = Math.sin(th) * 0.58, rot = sgn * 0.35;
          shape.push([sgn * 0.98 + ex * Math.cos(rot) - ey * Math.sin(rot), 0.05 + ex * Math.sin(rot) + ey * Math.cos(rot)]);
        }
        for (let k = 0; k < 5; k++) shape.push([sgn * 0.33, 0.14 + k * 0.012]);   // mắt
      }
      for (let k = 0; k < 10; k++) { const th = (k / 10) * Math.PI * 2; shape.push([Math.cos(th) * 0.11, -0.2 + Math.sin(th) * 0.07]); }   // mũi
      for (let k = 0; k <= 8; k++) { const u = k / 8 * Math.PI; shape.push([-0.12 - Math.cos(u) * 0.12, -0.36 - Math.sin(u) * 0.08]); shape.push([0.12 - Math.cos(u) * 0.12, -0.36 - Math.sin(u) * 0.08]); }   // miệng
      t === 'dogF' ? headFlower(r, shape, 5, 3) : head(r, shape, C.gold);   // Chương hoa: White Litchi ghép đường viền, hồng phấn ghép ngũ quan
    } else if (t === 'cat' || t === 'catF') {
      // Đầu mèo: mặt tròn + hai tai nhọn + mắt + ria
      const shape = [];
      for (let k = 0; k < 90; k++) {
        const th = (k / 90) * Math.PI * 2, ax = Math.abs(Math.cos(th));
        if (Math.sin(th) > 0.5 && ax > 0.18 && ax < 0.86) continue;       // chừa trống phần gốc tai
        shape.push([Math.cos(th), Math.sin(th) * 0.88]);
      }
      for (const sgn of [-1, 1]) {
        const A = [sgn * 0.86, 0.45], B = [sgn * 0.68, 1.12], D = [sgn * 0.18, 0.86];
        for (let k = 0; k <= 12; k++) { const u = k / 12; shape.push([A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u]); shape.push([B[0] + (D[0] - B[0]) * u, B[1] + (D[1] - B[1]) * u]); }
        for (let k = 0; k < 6; k++) shape.push([sgn * 0.38, 0.12 + k * 0.012]);                 // mắt
        for (const dy of [0.06, -0.06]) for (let k = 0; k < 6; k++) shape.push([sgn * (0.48 + k * 0.08), -0.18 + dy * (1 + k * 0.4)]);   // ria
      }
      t === 'catF' ? headFlower(r, shape, 1, 4) : head(r, shape, C.pink);   // Chương hoa: cát tường hồng ghép đường viền, hồng tím nhạt ghép ngũ quan
    }
  }

  let warm = 3;
  function update(dt) {
    T += dt;
    while (queue.length && queue[0].at <= T) { const q = queue.shift(); if (q.ny) rocketNY(q.ny); else rocket(q.type, q.pos); }
    let any = false;
    for (let i = 0; i < hi; i++) {                               // hi có thể tăng ngay trong vòng lặp khi pháo nổ ra tia mới
      const p = P[i];
      if (!p.alive) { col[i * 4 + 3] = 0; continue; }
      any = true;
      p.age += dt;
      const k = p.age / p.life;
      if (k >= 1) {
        p.alive = false; col[i * 4 + 3] = 0;
        if (p.kind === 'rocket') burst(p);
        if (p.petalDrop && Math.random() < p.petalDrop) spawn({ kind: 'petal', x: p.x, y: p.y, z: p.z, vx: rnd(-0.1, 0.1), vy: -0.2, life: rnd(3.0, 4.5),
          size: rnd(0.2, 0.3), shape: 1, rot: rnd(0, 6.28), rv: rnd(-2, 2), c: p.base.slice(), base: p.base, ph: rnd(0, 6.28), sw: rnd(0.25, 0.5), age: 0.6 });
        if (p.kind === 'carrier') {   // mồi lửa nhỏ của senrin: nở thành một bông hoa nhỏ
          const c = p.cc || C[pick(SPARK_COLORS)], kn = p.kn || 36;
          if (p.fl !== undefined) for (let j = 0; j < 22; j++) bloom({ tx: p.x, ty: p.y, z: p.z }, fib(j, 22, p.R * 1.8), p.fl, { size: rnd(0.26, 0.34) * SC ** 0.5, life: rnd(2.4, 3.0) });
          spawn({ kind: 'flash', x: p.x, y: p.y, z: p.z, life: 0.2, size: 0.45 * SC ** 0.5, shape: 2, c: [1.0, 0.94, 0.86] });
          if (p.fl === undefined) for (let j = 0; j < kn; j++) spark({ tx: p.x, ty: p.y, z: p.z }, fib(j, kn, p.R * 1.6), c, { life: rnd(1.0, 1.4), size: (p.cc ? 0.13 : 0.09) * SC ** 0.3, dim: p.dim });
        }
        if (p.crackle) { const cs = p.cs || 1, cn = p.cn || 3;   // lách tách: khi tắt nổ ra vài đốm trắng nhấp nháy (quả chốt màn thì nhiều và lớn hơn)
          for (let j = 0; j < cn; j++) spawn({ kind: 'strobe', x: p.x, y: p.y, z: p.z, vx: rnd(-0.5, 0.5) * cs, vy: rnd(-0.5, 0.5) * cs, life: rnd(0.25, 0.55) * cs, size: rnd(0.08, 0.13) * cs, c: p.cx || [1, 1, 0.95], dim: p.dim, ph: rnd(0, 6.28) }); }
        freeList.push(i);                                          // đợi các tia lửa mới do nó nổ ra được tạo xong rồi mới trả lại chỗ
        continue;
      }
      if (p.kind === 'rocket') {
        const e = 1 - Math.pow(1 - k, 2.2);                      // bay lên nhanh trước, chậm sau
        p.y = p.y0 + (p.ty - p.y0) * e; p.x = p.x0 + (p.tx - p.x0) * e;
        p.a = 0.9 + 0.1 * Math.sin(p.age * 40);
        for (let j = 0; j < 2; j++) spawn({ kind: 'ember', x: p.x + rnd(-0.03, 0.03), y: p.y - 0.05, z: p.z, vx: rnd(-0.15, 0.15), vy: rnd(-0.6, -0.2), life: rnd(0.4, 0.7), size: rnd(0.08, 0.12), c: [1.0, 0.82, 0.6], dim: p.dim });
      } else if (p.kind === 'flash') {
        if (!p.size0) p.size0 = p.size;
        p.a = 0.8 * Math.pow(1 - k, 2); p.size = p.size0 * (1 + k * 0.5);
      } else if (p.kind === 'carrier') {
        const drag = Math.exp(-p.drag * dt);
        p.vx *= drag; p.vz *= drag; p.vy = p.vy * drag - p.grav * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a = 0.6;
      } else if (p.kind === 'ember') {
        p.vy -= 0.4 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a = (1 - k) * 0.8;
      } else if (p.kind === 'strobe') {
        p.x += p.vx * dt; p.y += p.vy * dt; p.a = Math.sin(p.age * 45 + p.ph) > 0 ? 1.2 * (1 - k) : 0.05;
      } else if (p.kind === 'glitter') {
        const drag = Math.exp(-2.6 * dt);
        p.vx *= drag; p.vy = p.vy * drag - 0.5 * dt; p.vz *= drag;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        p.a = (1 - k) * (0.5 + 0.5 * Math.sin(p.age * 22 + p.ph));
      } else if (p.kind === 'bloom') {
        // Nửa đầu lao ra, giảm tốc, rủ xuống như tia pháo hoa; nửa sau đung đưa trái phải rồi rơi như cánh hoa
        const drag = Math.exp(-p.drag * dt);
        p.vx *= drag; p.vz *= drag; p.vy = p.vy * drag - p.grav * dt;
        if (p.age > 1.2 && p.vy < -0.55) p.vy += (-0.55 - p.vy) * Math.min(dt * 2, 1);   // sau khi tản ra, tốc độ rơi dần gần bằng tuyết
        const sway = Math.sin(p.age * 1.5 + p.ph) * p.sw * Math.min(Math.max(k - 0.35, 0) * 3, 1);
        p.x += (p.vx + sway) * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        p.rot += p.rv * dt * (1 - 0.6 * k);
        p.a = (k < 0.06 ? 1.3 : 1.0) * (k < 0.72 ? 1 : 1 - (k - 0.72) / 0.28);
        if (!p.size0) p.size0 = p.size;
        p.size = p.size0 * (k < 0.08 ? 0.5 + k / 0.16 : 1);         // khi nổ lớn dần lên, như hoa bung nở
        if (p.trail && Math.random() < p.trail * (1 - k)) spawn({ kind: 'ember', x: p.x, y: p.y, z: p.z, vx: 0, vy: -0.1, life: rnd(0.35, 0.6), size: 0.09 * SC ** 0.3, c: [1.0, 0.8, 0.45] });
      } else if (p.kind === 'spark') {
        const drag = Math.exp(-p.drag * dt);
        p.vx *= drag; p.vz *= drag; p.vy = p.vy * drag - p.grav * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.seq) {   // đổi màu lần lượt: chia đều vòng đời thành mấy đoạn, đầu mỗi đoạn dùng 0.1 thời gian để chuyển sang màu tiếp theo
          const n = p.seq.length, f = Math.min(k * n * 1.25, n - 0.001), idx = Math.floor(f);
          const A = p.seq[Math.max(idx - 1, 0)], B = p.seq[idx], m = idx === 0 ? 1 : Math.min((f - idx) / 0.15, 1);
          for (let j = 0; j < 3; j++) p.c[j] = A[j] + (B[j] - A[j]) * m;
        }
        p.a = (k < 0.08 ? 1.4 : 1.0) * (k < 0.65 ? 1 : 1 - (k - 0.65) / 0.35) * (k > 0.75 ? 0.75 + 0.25 * Math.sin(p.age * 30 + i) : 1);
        if (p.trail && Math.random() < p.trail) spawn({ kind: 'ember', x: p.x, y: p.y, z: p.z, vx: 0, vy: -0.1, life: rnd(0.35, 0.6), size: p.size * 0.8, c: p.trail > 0.2 ? [1.0, 0.76, 0.38] : p.c.slice() });
      } else {
        // Cánh hoa: tản nhanh, sớm bị lực cản không khí hãm lại, rồi đung đưa trái phải rơi chậm như tuyết
        const drag = Math.exp(-3.2 * dt);
        p.vx *= drag; p.vz *= drag;
        p.vy = -0.38 + (p.vy + 0.38) * drag;
        const sway = Math.sin(p.age * 1.6 + p.ph) * p.sw * Math.min(p.age, 1);
        p.x += (p.vx + sway) * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        p.rot += p.rv * dt;
        const toSnow = Math.min(Math.max((k - 0.25) / 0.6, 0), 1);   // màu dần chuyển sang trắng tuyết
        for (let j = 0; j < 3; j++) p.c[j] = p.base[j] + (SNOW[j] - p.base[j]) * toSnow;
        p.a = (1.0 + 0.4 * Math.max(0, 1 - k / 0.12)) * (k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3) * (1 - 0.45 * toSnow);
        if (!p.size0) p.size0 = p.size;
        p.size = p.size0 * (1 - 0.35 * toSnow);
      }
      pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
      col[i * 4] = p.c[0]; col[i * 4 + 1] = p.c[1]; col[i * 4 + 2] = p.c[2]; col[i * 4 + 3] = Math.max(p.a, 0) * p.dim;
      misc[i * 3] = p.size; misc[i * 3 + 1] = p.shape; misc[i * 3 + 2] = p.rot;
    }
    while (hi && !P[hi - 1].alive) hi--;
    if (warm) warm--;                                          // hai khung hình đầu tiên vẽ thử một hạt trong suốt để dựng sẵn shader và bộ nhớ, khỏi khựng lúc quả đầu tiên nổ
    pts.visible = glowPts.visible = flowerPts.visible = any || queue.length > 0 || warm > 0;
    if (pts.visible) {
      const n = Math.max(1, hi); g.setDrawRange(0, n);
      for (const a of [aPos, aCol, aMisc]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
    }
  }

  // Bắn một màn (khoảng 25 giây): thời gian là lúc đốm sáng bay lên, khoảng 1 giây sau thì nổ
  let wariNo = (Math.random() * WARI.length) | 0;
  const SHOWS = {
    // Chương hoa: màn đầu tiên khi mở cây hoa
    flower: [
      [0.0, 'fwari'], [2.8, 'fwari'],                                // đại cầu hoa
      [5.4, 'fpeony'], [5.6, 'fring'], [7.4, 'fpeony'], [7.6, 'fring'],
      [9.6, 'fsenrin'],                                              // senrin bằng hoa
      [11.4, 'fpeony'], [11.6, 'fring'], [11.8, 'fpeony'], [12.0, 'fring'], [12.2, 'fpeony'], [12.4, 'fpeony'],   // bắn liên hồi
      [13.4, 'fkamuro'], [13.6, 'fkamuro'], [13.8, 'fkamuro'],       // kamuro bằng hoa
      [17.4, 'dogF'], [20.4, 'catF'],                                // đầu chó con, đầu mèo ghép bằng hoa
      [23.4, 'giga', -1], [23.55, 'giga', 1], [23.85, 'giga', 0],    // chốt màn: quả siêu lớn "cây lửa hoa bạc", ba quả trái, phải, giữa
    ],
    // Pháo hoa thật: vào đầu mỗi giờ sau đó
    real: [
      [0.0, 'wari'], [2.7, 'wari'], [5.2, 'wari'],                 // đại cầu warimono, bắn từng quả một
      [7.7, 'senrin'],                                              // senrin
      [9.4, 'peony'], [9.6, 'mum'], [9.8, 'crackle'], [10.0, 'peony'], [10.2, 'mum'], [10.4, 'peony'],   // bắn liên hồi
      [10.6, 'crackle'], [10.8, 'mum'], [11.0, 'peony'], [11.2, 'crackle'], [11.4, 'mum'], [11.6, 'peony'],
      [12.4, 'kamuro'], [12.55, 'kamuro'], [12.7, 'kamuro'], [12.85, 'kamuro'], [13.0, 'kamuro'],   // kết màn bằng kamuro vàng
    ],
  };
  let shows = 0;
  // launch(): Chương hoa và pháo hoa thật bắn luân phiên (màn đầu là Chương hoa); launch('real') / launch('flower'): chỉ định loại muốn bắn
  function launch(which, list) {
    uVivid.value = which === 'newyear' ? 1 : 0;
    if (which === 'newyear') { for (const q of list) queue.push({ at: T + q.at, ny: q }); queue.sort((a, b) => a.at - b.at); return; }   // màn năm mới, danh sách quả pháo do nam-moi.js đưa vào
    if (queue.length > 3) return;                              // đang bắn thì không chồng thêm màn nữa
    const name = which || (shows % 2 === 0 ? 'flower' : 'real');
    shows++;
    for (const [t, type, pos] of SHOWS[name]) queue.push({ at: T + t, type, pos });
    queue.sort((a, b) => a.at - b.at);
  }

  // Ngừng bắn: bỏ các quả đang chờ, tia lửa trên trời tự tắt nốt. all: xoá sạch ngay
  function stop(all) {
    queue.length = 0;
    if (all) for (let i = 0; i < hi; i++) if (P[i].alive) { P[i].alive = false; col[i * 4 + 3] = 0; freeList.push(i); }
  }

  // Điểm trên màn hình (−1…1) nằm ở đâu trong cảnh, tại mặt phẳng sâu z; tính theo đúng ống kính lúc này
  const eye = new THREE.Vector3();
  function at(nx, ny, z) {
    camera.getWorldPosition(eye); v3.set(nx, ny, 0.5).unproject(camera).sub(eye);
    const k = (z - eye.z) / v3.z; return { x: eye.x + v3.x * k, y: eye.y + v3.y * k };
  }

  return { update, launch, stop, at, get busy() { return queue.length > 0; } };
}
