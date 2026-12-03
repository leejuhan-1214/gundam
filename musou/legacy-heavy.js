// Nommoc's GUNDAM DOM, CC BY 4.0. Source and modifications are detailed in
// assets/dom.glb. These parts include both 0079 campaign fittings from classic-zeon-gear.js.
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';

const modelURL = new URL('./legacy-heavy.bin?v=489a67e1ccdf', import.meta.url);
const libraries = new WeakMap();
const preparing = new WeakMap();

async function loadParts(T) {
  const [response] = await Promise.all([fetch(modelURL), MeshoptDecoder.ready]);
  if (!response.ok) throw new Error('돔의 장갑 데이터를 불러오지 못했습니다.');
  const file = await response.arrayBuffer();
  const size = new DataView(file).getUint32(0, true);
  const {chunks, units} = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, size)));
  let offset = 4 + size;
  const castings = chunks.map(([count, elements, vertexBytes, indexBytes]) => {
    const packed = new Uint8Array(count * 12);
    MeshoptDecoder.decodeVertexBuffer(packed, count, 12, new Uint8Array(file, offset, vertexBytes));
    offset += vertexBytes;
    const index = count > 65535 ? new Uint32Array(elements) : new Uint16Array(elements);
    MeshoptDecoder.decodeIndexBuffer(new Uint8Array(index.buffer), elements, index.BYTES_PER_ELEMENT,
      new Uint8Array(file, offset, indexBytes));
    offset += indexBytes;
    const view = new DataView(packed.buffer);
    const positions = new Float32Array(count * 3), normals = new Int8Array(count * 3), colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const start = i * 12;
      for (let axis = 0; axis < 3; axis++) {
        const target = i * 3 + axis;
        positions[target] = view.getInt16(start + 2 * axis, true) / 8192;
        normals[target] = view.getInt8(start + 6 + axis);
        colors[target] = (packed[start + 9 + axis] / 255) ** 2.2;
      }
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new T.BufferAttribute(normals, 3, true));
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3));
    geometry.setIndex(new T.BufferAttribute(index, 1));
    geometry.computeBoundingSphere();
    return geometry;
  });
  if (offset !== file.byteLength) throw new Error('돔의 장갑 데이터가 손상되었습니다.');
  for (const suit of Object.values(units)) {
    suit.geometry = {};
    for (const [name, chunk] of Object.entries(suit.parts)) {
      const optic = name.endsWith('*');
      const joint = optic ? name.slice(0, -1) : name;
      const channels = suit.geometry[joint] ??= {solid: null, glow: null};
      channels[optic ? 'glow' : 'solid'] = castings[chunk];
    }
  }
  return units;
}

export function buildHeavyEnemies(T, def, id) {
  if (id !== 'dom' && id !== 'rickdom') return null;
  const library = libraries.get(T);
  if (!library) throw new Error('Call prepareHeavyEnemies before building a Dom.');
  const suit = library[id];
  // The MS-09 has wide flared skirts and high-set knees. Retain its own hinges
  // and sole heights while driving them with all the standard Zeon pose channels.
  def.hipHeight = suit.hip / def.scale;
  def.enemySockets = {...def.enemySockets, muzzle: {part: 'gun', point: [0, .31, 1.2], axis: [0, 0, 1]}};
  if (id === 'rickdom') {
    def.parts.stowedSaber = {parent: 'torso', pivot: [0, 0, 0], model: null, bit: 2};
  }
  for (const [joint, metres] of Object.entries(suit.pivots)) {
    def.parts[joint].pivot = metres.map(value => value / def.scale);
  }
  return suit.geometry;
}

function attachRack(rig) {
  const rack = rig.nodes.stowedSaber;
  if (!rack) return;
  // The original officer switches its native gun/axe nodes directly. Follow that
  // same switch in solo and co-op so drawing the sword empties its rear clips.
  let enabled = true;
  Object.defineProperty(rack, 'visible', {
    configurable: true,
    get: () => enabled && rig.nodes.gun.visible,
    set: value => { enabled = value; }
  });
}

export function prepareHeavyEnemies(T) {
  if (!preparing.has(T)) {
    const ready = loadParts(T).then(library => {
      libraries.set(T, library);
      const provide = (def, id) => buildHeavyEnemies(T, def, id);
      provide.applyPaint = attachRack;
      return provide;
    }).catch(error => {
      preparing.delete(T);
      throw error;
    });
    preparing.set(T, ready);
  }
  return preparing.get(T);
}
