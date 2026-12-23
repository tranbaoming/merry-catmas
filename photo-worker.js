// Xử lý ảnh mèo của người xem: tìm vị trí mèo (nhận diện vật thể), tách đường viền mèo (phân vùng ảnh)
// Chạy ở luồng nền, ngay trong trình duyệt của người xem, ảnh không bị tải lên bất cứ đâu
self.exports = {};
if (!self.document) self.document = {};   // chức năng tách nền của MediaPipe kiểm tra document của trang, luồng nền không có nên bù một đối tượng rỗng
importScripts('./lib/mediapipe/vision_bundle_worker.js');
const vision = self.exports;

let detector = null, segmenter = null;

async function make(Cls, fileset, opts) {
  try { return await Cls.createFromOptions(fileset, { ...opts, baseOptions: { ...opts.baseOptions, delegate: 'GPU' } }); }
  catch (e) { return await Cls.createFromOptions(fileset, { ...opts, baseOptions: { ...opts.baseOptions, delegate: 'CPU' } }); }
}

self.onmessage = async (e) => {
  const m = e.data;
  try {
    if (m.type === 'init') {
      const base = new URL('./lib/mediapipe/', self.location).href;
      const fileset = await vision.FilesetResolver.forVisionTasks(base + 'wasm');
      detector = await make(vision.ObjectDetector, fileset, {
        baseOptions: { modelAssetPath: base + 'efficientdet_lite0.tflite' }, runningMode: 'IMAGE',
        scoreThreshold: 0.15, maxResults: 1, categoryAllowlist: ['cat'],
      });
      segmenter = await make(vision.ImageSegmenter, fileset, {
        baseOptions: { modelAssetPath: base + 'deeplab_v3.tflite' }, runningMode: 'IMAGE',
        outputCategoryMask: true, outputConfidenceMasks: false,
      });
      self.postMessage({ id: m.id, ok: true });
    } else if (m.type === 'detect') {
      // Trả về khung bao mèo [x, y, rộng, cao] (điểm ảnh); không tìm thấy thì trả về null
      const r = detector.detect(m.bitmap);
      const d = r.detections && r.detections[0];
      const b = d && d.boundingBox;
      m.bitmap.close();
      self.postMessage({ id: m.id, box: b ? [b.originX, b.originY, b.width, b.height] : null });
    } else if (m.type === 'segment') {
      // Trả về từng điểm ảnh có phải mèo không (lớp số 8 của DeepLab = cat)
      const r = segmenter.segment(m.bitmap);
      const mk = r.categoryMask;
      const src = mk.getAsUint8Array();
      const cat = new Uint8Array(src.length);
      for (let i = 0; i < src.length; i++) cat[i] = src[i] === 8 ? 1 : 0;
      const w = mk.width, h = mk.height;
      r.close(); m.bitmap.close();
      self.postMessage({ id: m.id, mask: cat, w, h }, [cat.buffer]);
    }
  } catch (err) {
    self.postMessage({ id: m.id, error: String((err && err.message) || err) });
  }
};
