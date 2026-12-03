import * as THREE from 'three';
import {voxelMesh as nativeMesh, VoxMat} from 'dwg-original/src/core/voxel.js?native';
import {equipmentProvider} from './models.js';
import {formShell} from './roster-surface.js';
export * from 'dwg-original/src/core/voxel.js?native';

const shapes = new WeakMap();

export function voxelMesh(model, options = {}) {
  if (!model.armorEquipment) return nativeMesh(model, options);
  const {id, part} = model.armorEquipment;
  const scale = options.scale ?? .1;
  let dimensions = shapes.get(model);
  if (!dimensions) shapes.set(model, dimensions = new Map());
  let shape = dimensions.get(scale);
  if (!shape) {
    shape = equipmentProvider(id)?.(part) ?? formShell(THREE, model, scale, 2);
    dimensions.set(scale, shape);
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
