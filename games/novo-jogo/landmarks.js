import {FIELD} from "./world-motion.js";
// Shared world coordinates for construction, vegetation, editor and radar.
export const GAZEBO=Object.freeze({x:FIELD.spawnX+13,z:FIELD.spawnZ-21,radius:4.15,height:.9,trackingRadius:12});
export const HELIPAD=Object.freeze({x:GAZEBO.x+32,z:GAZEBO.z+9,radius:10.5,clearingRadius:11.3});
