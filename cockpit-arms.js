// Rigid armor plates are each weighted to one joint. Reuse the existing UVs, paint and live skeleton.
export function createCockpitArms(THREE, armorMesh) {
  const names = new Set([
    'LeftUpperArm', 'LeftLowerArm', 'LeftHand', 'Shield',
    'RightUpperArm', 'RightLowerArm', 'RightHand', 'BeamRifle'
  ]);
  const source = armorMesh.geometry;
  const bones = armorMesh.skeleton.bones;
  const visibleJoint = bones.map(bone => names.has(bone.name));
  const skin = source.getAttribute('skinIndex');
  const original = source.getIndex();
  const index = [];
  for (let i = 0; i < original.count; i += 3) {
    const a = original.getX(i);
    if (visibleJoint[skin.getX(a)]) index.push(a, original.getX(i+1), original.getX(i+2));
  }

  const geometry = new THREE.BufferGeometry();
  for (const [name, attribute] of Object.entries(source.attributes)) geometry.setAttribute(name, attribute);
  geometry.setIndex(index);
  const arms = new THREE.SkinnedMesh(geometry, armorMesh.material);
  arms.name = 'CockpitExternalArms';
  arms.position.copy(armorMesh.position);
  arms.quaternion.copy(armorMesh.quaternion);
  arms.scale.copy(armorMesh.scale);
  arms.bindMode = armorMesh.bindMode;
  arms.bind(armorMesh.skeleton, armorMesh.bindMatrix);
  arms.receiveShadow = armorMesh.receiveShadow;
  arms.frustumCulled = false;
  arms.visible = false;
  armorMesh.parent.add(arms);
  return arms;
}
