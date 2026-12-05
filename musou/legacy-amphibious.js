// MS-07B Gouf and MSM-07 Z'Gok from the 0079 game. The archive retains their
// original joint coordinates, armor, cast markings, palette, and weapon apertures.
// Source and licenses: ../assets/gouf-CREDIT.txt and ../assets/classic-zeon-CREDIT.txt.
import {MeshoptDecoder} from '../vendor/meshopt_decoder.mjs';
import {pressedArmorPaint} from '../zeon-coating.js';

const models = new WeakMap();
const pending = new WeakMap();
const metadata = new Map();
const paintData = new WeakMap();
const painted = new WeakSet();
const empty = Object.freeze({solid:null, glow:null});
const dataURL = new URL('./legacy-amphibious.bin?v=27186b872a34', import.meta.url);

async function loadTile(T, bytes, mime, color) {
  const url = URL.createObjectURL(new Blob([bytes], {type:mime}));
  try {
    const texture = await new T.TextureLoader().loadAsync(url);
    texture.flipY = false;
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    if (color) texture.colorSpace = T.SRGBColorSpace;
    return texture;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function decodeGeometry(T, count, indexCount, vertexBlock, indexBlock, layers, commanderPaint) {
  const packed = new Uint8Array(count * 16);
  MeshoptDecoder.decodeVertexBuffer(packed, count, 16, vertexBlock);
  const indices = count <= 65535 ? new Uint16Array(indexCount) : new Uint32Array(indexCount);
  MeshoptDecoder.decodeIndexBuffer(new Uint8Array(indices.buffer), indexCount, indices.BYTES_PER_ELEMENT, indexBlock);

  const data = new DataView(packed.buffer);
  const position = new Float32Array(count * 3);
  const normal = new Float32Array(count * 3);
  const color = new Float32Array(count * 3);
  const uv = new Float32Array(count * 2);
  const commanderColor = commanderPaint && color.slice();
  let changed = false;
  for (let i = 0; i < count; i++) {
    const offset = i * 16;
    for (let k = 0; k < 3; k++) {
      position[i*3+k] = data.getInt16(offset + k*2, true) / 8192;
      normal[i*3+k] = data.getInt8(offset + 6 + k) / 127;
      color[i*3+k] = (packed[offset + 9 + k] / 255) ** 2.2;
    }
    if (commanderColor) {
      const rgb = packed[offset+9] * 65536 + packed[offset+10] * 256 + packed[offset+11];
      const replacement = commanderPaint.get(rgb);
      if (replacement) {
        commanderColor.set(replacement, i*3);
        changed = true;
      } else {
        for (let k = 0; k < 3; k++) commanderColor[i*3+k] = color[i*3+k];
      }
    }
    uv[i*2] = T.DataUtils.fromHalfFloat(data.getUint16(offset + 12, true));
    uv[i*2+1] = T.DataUtils.fromHalfFloat(data.getUint16(offset + 14, true));
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(position, 3));
  geometry.setAttribute('normal', new T.BufferAttribute(normal, 3));
  geometry.setAttribute('color', new T.BufferAttribute(color, 3));
  geometry.setAttribute('uv', new T.BufferAttribute(uv, 2));
  geometry.setIndex(new T.BufferAttribute(indices, 1));
  for (const [first, length, material] of layers) {
    if (material >= 0) geometry.addGroup(first, length, material);
  }
  geometry.computeBoundingSphere();
  // Both liveries use the exact same shell, UVs, joints, optics and cast markings.
  if (!changed) return [geometry, geometry];
  const painted = new T.BufferGeometry();
  for (const [name, attribute] of Object.entries(geometry.attributes)) painted.setAttribute(name, attribute);
  painted.setAttribute('color', new T.BufferAttribute(commanderColor, 3));
  painted.setIndex(geometry.index);
  painted.groups = geometry.groups;
  painted.boundingSphere = geometry.boundingSphere;
  return [geometry, painted];
}

async function readCastings(T) {
  const response = await fetch(dataURL);
  if (!response.ok) throw new Error('구프와 즈고크 모델을 불러오지 못했습니다.');
  const file = await response.arrayBuffer();
  const headerLength = new DataView(file).getUint32(0, true);
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, headerLength)));
  let offset = 4 + headerLength;
  function next(length) {
    const bytes = new Uint8Array(file, offset, length);
    offset += length;
    return bytes;
  }
  const tiles = header.textures.map(([mime,length], i) => loadTile(T, next(length), mime, i === 0));
  const [[paint, normals, metalRough]] = await Promise.all([Promise.all(tiles), MeshoptDecoder.ready]);
  const sea = pressedArmorPaint(T);
  const finishes = {
    gouf:{map:paint, normalMap:normals, normalScale:.65, metalnessMap:metalRough, roughnessMap:metalRough},
    zgok:{map:sea.map, normalMap:sea.normalMap, normalScale:.38, metalnessMap:null, roughnessMap:null}
  };
  const units = {};
  for (const [id, definition] of Object.entries(header.units)) {
    units[id] = {definition, geometry:{}, finish:finishes[id]};
    metadata.set(id, definition);
  }
  const commander = units['char-zgok'] = {...units.zgok, geometry:{}};
  metadata.set('char-zgok', commander.definition);
  // This palette was sampled from the original MSM-07S casting, including its baked shadows.
  const commanderPaint = new Map(Object.entries(header.zgokCommanderColors).map(([from,to]) => [
    parseInt(from, 16), to.match(/../g).map(byte => (parseInt(byte, 16) / 255) ** 2.2)
  ]));
  for (const [id, name, count, indexCount, vertexBytes, indexBytes, layers] of header.parts) {
    const unit = units[id], glowing = name.endsWith('*'), part = glowing ? name.slice(0,-1) : name;
    const [geometry, red] = decodeGeometry(T, count, indexCount, next(vertexBytes), next(indexBytes), layers,
      id === 'zgok' && !glowing ? commanderPaint : null);
    geometry.name = id + '/' + part + (glowing ? '/optics' : '/armor');
    if (!glowing) geometry.userData.armorMap = unit.finish.map;
    const channel = glowing ? 'glow' : 'solid';
    (unit.geometry[part] ??= {solid:null, glow:null})[channel] = geometry;
    if (id === 'zgok') {
      if (red !== geometry) {
        red.name = 'char-zgok/' + part + '/armor';
        red.userData.armorMap = unit.finish.map;
      }
      (commander.geometry[part] ??= {solid:null, glow:null})[channel] = red;
    }
  }
  if (offset !== file.byteLength) throw new Error('모빌슈트 모델 데이터의 길이가 맞지 않습니다.');
  models.set(T, units);
  const provider = (def,id) => buildCloseEnemies(T, def, id);
  provider.applyPaint = paintCloseEnemy;
  return provider;
}

export function prepareCloseEnemies(T) {
  if (!pending.has(T)) pending.set(T, readCastings(T).catch(error => {
    pending.delete(T);
    throw error;
  }));
  return pending.get(T);
}

export function closeEnemySockets(id) {
  return metadata.get(id)?.sockets;
}

export function buildCloseEnemies(T, def, id) {
  if (id !== 'gouf' && id !== 'zgok' && id !== 'char-zgok') return null;
  const unit = models.get(T)?.[id];
  if (!unit) throw new Error('prepareCloseEnemies must finish before creating ' + id);
  const {definition, geometry} = unit, parts = {...def.parts};
  // Keep the native hawk/gun visibility channels, but integral weapons always
  // follow their actual attachment. Every replacement pivot belongs only to this def.
  for (const [name,[parent,position]] of Object.entries(definition.joints)) {
    parts[name] = {...parts[name], parent, pivot:position.map(x => x / def.scale), model:null};
  }
  def.parts = parts;
  def.hipHeight = definition.height / def.scale;
  def.enemySockets = definition.sockets;
  def.animateEnemyArmor = animateEnemyArmor;
  paintData.set(def, unit);
  return Object.fromEntries(Object.keys(parts).map(name => [name, geometry[name] ?? empty]));
}

// Keep newly split material groups on the actor's shared damage-flash emissive.
// The engine disposes the actor's primary material when the officer leaves.
export function paintCloseEnemy(rig) {
  const unit = paintData.get(rig.def);
  if (!unit || painted.has(rig)) return;
  painted.add(rig);
  const base = rig.solidMat, finish = unit.finish;
  const surfaces = unit.definition.materials.map((profile,i) => {
    const material = i ? base.clone() : base;
    material.name = profile.name;
    material.vertexColors = true;
    material.map = profile.texture ? finish.map : null;
    material.normalMap = profile.texture ? finish.normalMap : null;
    material.normalScale.setScalar(finish.normalScale);
    material.metalnessMap = profile.texture ? finish.metalnessMap : null;
    material.roughnessMap = profile.texture ? finish.roughnessMap : null;
    material.metalness = profile.metalness;
    material.roughness = profile.roughness;
    material.side = profile.side;
    material.polygonOffset = profile.ink;
    material.polygonOffsetFactor = material.polygonOffsetUnits = profile.ink ? -2 : 0;
    material.emissive = base.emissive;
    if (i) {
      // Native officers install their close-camera cutout on the primary
      // material after the rig constructor finishes. Follow that same hook.
      material.onBeforeCompile = (shader, renderer) => base.onBeforeCompile.call(material, shader, renderer);
      material.customProgramCacheKey = () => base.customProgramCacheKey();
    }
    material.needsUpdate = true;
    return material;
  });
  for (const node of Object.values(rig.nodes)) {
    for (const mesh of node.children) {
      const groups = mesh.geometry?.groups;
      if (!groups?.length || mesh.material !== base) continue;
      mesh.material = groups.length === 1 ? surfaces[groups[0].materialIndex] : surfaces;
    }
  }
  base.addEventListener('dispose', () => surfaces.slice(1).forEach(material => material.dispose()));
}

function animateEnemyArmor(rig, state = {}) {
  const node = rig.nodes, time = state.time || 0;
  const slash = Math.min(1, Math.max(0, state.melee || 0));
  node.scanner.rotation.y = Math.max(-.39, Math.min(.39, .38*(state.aimYaw || 0) + .05*Math.sin(time*.85)));
  if (node.rodElbow) {
    node.rodElbow.rotation.set(-.07+.06*Math.sin(time*1.8)-.46*slash, .035*Math.cos(time*2.1)+.43*slash, -.12*slash);
    node.rodTip.rotation.set(.12*Math.sin(time*1.8-.5)-.49*slash, .13*Math.cos(time*1.98-.6)+.52*slash, .14*slash);
  } else {
    // The domed head is integral to the torso. Only the camera carriage
    // rotates inside the slit, including during native hurt and knockdown poses.
    node.scanner.rotation.y = Math.max(-.39, Math.min(.39, node.scanner.rotation.y + node.head.rotation.y));
    node.head.rotation.set(0,0,0);
    for (const side of ['L','R']) for (let i = 0; i < 3; i++) {
      const claw = node['claw'+side+i];
      const x = claw.position.x, z = claw.position.z, r = Math.hypot(x,z);
      const half = -slash*(side === 'R' ? .24 : .095)*.5;
      claw.quaternion.set(-z/r*Math.sin(half), 0, x/r*Math.sin(half), Math.cos(half));
    }
  }
}
