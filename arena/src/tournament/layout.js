// Everything on stage is measured from the middle of the table, facing in.
import * as THREE from 'three';
import { DIM } from '../dims.js';
import { TEAM_ANGLE } from './teams.js';

export const DESK_R = 5.2;
export const SEATS = [-0.5, 0.4];
export const CHAIR_Z = 1.05;
export const STATIONS = TEAM_ANGLE.map(degrees => {
  const angle = THREE.MathUtils.degToRad(degrees);
  const position = new THREE.Vector3(DESK_R * Math.sin(angle), DIM.stageH, DESK_R * Math.cos(angle));
  const matrix = new THREE.Matrix4().makeRotationY(angle).setPosition(position);
  return { angle, position, matrix };
});
