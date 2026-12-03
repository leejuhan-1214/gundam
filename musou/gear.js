import * as THREE from 'three';
import {voxelMesh as nativeMesh, VoxMat} from 'dwg-original/src/core/voxel.js?native';
import {equipmentProvider} from './models.js';
export * from 'dwg-original/src/core/voxel.js?native';

const shapes = new WeakMap();

export function voxelMesh(model, options = {}) {
  if (!model.armorEquipment) return nativeMesh(model, options);
  const {id, part} = model.armorEquipment;
  let shape = shapes.get(model);
  if (!shape) {
    shape = equipmentProvider(id)?.(part);
    if (!shape) return nativeMesh(model, options);
    shapes.set(model, shape);
  }
  const group = new THREE.Group();
  group.name = id + ' ' + part;
  if (shape.solid) {
    const metal = new THREE.Mesh(shape.solid, shape.material ?? VoxMat.solid);
    metal.castShadow = metal.receiveShadow = true;
    group.add(metal);
  }
  if (shape.glow) group.add(new THREE.Mesh(shape.glow, VoxMat.glow));
  return group;
}
