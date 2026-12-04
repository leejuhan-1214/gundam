// Local RX-77-2 and RX-75 sculpts fit to the Musou runtime's unmodified joint,
// barrel and hand coordinates. RX-77 hand credit: ../assets/rx77-hands-CREDIT.txt.
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';

const teams = new Set(['guncannon', 'guntank']);
const versions = new WeakMap();
let download;

async function readMeshes(T) {
  download ??= fetch(new URL('./support-armor.bin?v=1b475f31e1', import.meta.url)).then(response => {
    if (!response.ok) throw new Error('지원 기체 모델을 불러오지 못했습니다.');
    return response.arrayBuffer();
  }).catch(error => { download = undefined; throw error; });
  const [file] = await Promise.all([download, MeshoptDecoder.ready]);
  const headerSize = new DataView(file).getUint32(0, true);
  const header = new TextDecoder().decode(new Uint8Array(file, 4, headerSize));
  const suits = {guncannon: {}, guntank: {}};
  let offset = 4 + headerSize;

  for (const [id, label, count, indexCount, vertexBytes, indexBytes] of JSON.parse(header)) {
    const packed = new Uint8Array(count * 12);
    MeshoptDecoder.decodeVertexBuffer(packed, count, 12, new Uint8Array(file, offset, vertexBytes));
    offset += vertexBytes;
    const indices = count <= 65535 ? new Uint16Array(indexCount) : new Uint32Array(indexCount);
    MeshoptDecoder.decodeIndexBuffer(new Uint8Array(indices.buffer), indexCount, indices.BYTES_PER_ELEMENT,
      new Uint8Array(file, offset, indexBytes));
    offset += indexBytes;

    const view = new DataView(packed.buffer);
    const position = new Float32Array(count * 3);
    const normal = new Float32Array(count * 3);
    const color = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const start = i * 12;
      for (let j = 0; j < 3; j++) {
        position[i * 3 + j] = view.getInt16(start + 2 * j, true) / 8192;
        normal[i * 3 + j] = view.getInt8(start + 6 + j) / 127;
        color[i * 3 + j] = (packed[start + 9 + j] / 255) ** 2.2;
      }
    }
    const glow = label.endsWith('*');
    const part = glow ? label.slice(0, -1) : label;
    const geometry = new T.BufferGeometry();
    geometry.name = id + '/' + part + (glow ? '/optics' : '/armor');
    geometry.setAttribute('position', new T.BufferAttribute(position, 3));
    geometry.setAttribute('normal', new T.BufferAttribute(normal, 3));
    geometry.setAttribute('color', new T.BufferAttribute(color, 3));
    geometry.setIndex(new T.BufferAttribute(indices, 1));
    geometry.computeBoundingSphere();
    const entry = suits[id][part] ??= {solid: null, glow: null};
    entry[glow ? 'glow' : 'solid'] = geometry;
  }
  if (offset !== file.byteLength) throw new Error('지원 기체 모델 형식 오류');
  return suits;
}

// A RigObject may come from any model density. rigDef normalizes all pivot
// coordinates, so these metre-space parts work at the original stage scale.
export async function loadSupportArmor(T) {
  if (!versions.has(T)) {
    versions.set(T, readMeshes(T).catch(error => { versions.delete(T); throw error; }));
  }
  const suits = await versions.get(T);
  const provider = (def, id) => {
    if (!teams.has(id)) return null;
    // Ankle centres in the fitted RX-77 shell, measured from the knee pivots.
    if (id === 'guncannon') for (const side of ['L','R']) {
      def.parts['foot'+side] = {parent:'shin'+side,pivot:[0,-.92579144/def.scale,0],model:null};
    }
    const parts = {};
    for (const name of Object.keys(def.parts)) parts[name] = suits[id][name] ?? {solid:null, glow:null};
    return parts;
  };
  provider.equipment = part => part === 'rifle' ? suits.guncannon.rifle : null;
  return provider;
}
