// Adapted MS-05 limb hardware from "Red Zaku" by wintrez (CC BY 4.0).
// Attribution, source and alterations are in assets/ms05-hardware-CREDIT.txt.
const assetURL = new URL('./assets/ms05-hardware.bin', import.meta.url);
const libraries = new WeakMap();
let source;
let loading;

export function preloadMS05Hardware() {
  if (source) return Promise.resolve();
  if (!loading) {
    loading = fetch(assetURL).then(async response => {
      if (!response.ok) throw new Error('MS-05 hardware unavailable');
      const buffer = await response.arrayBuffer();
      const view = new DataView(buffer);
      const headerBytes = view.getUint32(0, true);
      const header = new Uint8Array(buffer, 4, headerBytes);
      const records = JSON.parse(new TextDecoder().decode(header));
      const offset = 4 + headerBytes;
      // Each vertex stores three int16 positions, three int8 normals and three
      // color bytes. The triangle indices which follow are unsigned 16-bit.
      const size = records.reduce((n, [, count, indexCount]) => n + count * 12 + indexCount * 2, offset);
      if (records.length !== 5 || buffer.byteLength !== size) throw new Error('Incomplete MS-05 hardware');
      source = {view, records, offset};
    }).catch(() => {
      loading = null;
    });
  }
  return loading;
}

export function earlyHardware(T) {
  if (!source) return null;
  if (libraries.has(T)) return libraries.get(T);

  const {view, records} = source;
  let offset = source.offset;
  const parts = new Map();
  for (const [name, count, indexCount] of records) {
    const positions = new Float32Array(count * 3);
    const normals = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const indices = new Uint16Array(indexCount);
    for (let i = 0; i < positions.length; i++, offset += 2) positions[i] = view.getInt16(offset, true) / 4096;
    for (let i = 0; i < normals.length; i++, offset++) normals[i] = view.getInt8(offset) / 127;
    for (let i = 0; i < colors.length; i++, offset++) colors[i] = (view.getUint8(offset) / 255) ** 2.2;
    for (let i = 0; i < indices.length; i++, offset += 2) indices[i] = view.getUint16(offset, true);

    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new T.BufferAttribute(normals, 3));
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
    geometry.setIndex(new T.BufferAttribute(indices, 1));
    geometry.computeBoundingSphere();
    parts.set(name, geometry);
  }

  const material = new T.MeshStandardMaterial({vertexColors: true, roughness: .43, metalness: .32});
  const library = {
    attach(joint, name, side) {
      const mesh = new T.Mesh(parts.get(name), material);
      mesh.name = 'MS-05 ' + name + ' assembly';
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.scale.x = side;
      joint.add(mesh);
    }
  };
  libraries.set(T, library);
  return library;
}
