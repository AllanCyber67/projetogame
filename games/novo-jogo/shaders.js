export const grassVertex = /* glsl */ `
  attribute vec4 plant;
  attribute float variation;
  uniform float time;
  uniform vec3 sunDirection;
  uniform sampler2D interactionMap;
  uniform vec2 interactionOrigin;
  uniform float interactionSize;
  uniform vec2 fieldOffset;
  uniform float castleClearing;
  uniform vec2 altarPosition;
  varying float bladeHeight;
  varying float tint;
  varying float lighting;
  varying float distanceToCamera;

  void main() {
    float height = position.y;
    float angle = plant.w;
    vec3 base = (modelMatrix * vec4(plant.x, 0.0, plant.y, 1.0)).xyz;
    vec2 fieldBase = base.xz + fieldOffset;
    float gust = sin(fieldBase.x * 0.18 + fieldBase.y * 0.13 - time * 0.95);
    float flutter = sin(fieldBase.x * 0.7 - fieldBase.y * 0.35 + time * 1.8);
    float bend = height * height;
    float width = 0.055 + variation * 0.065;
    float curve = (0.12 + variation * 0.2) * bend;
    vec3 local = vec3(
      plant.x + cos(angle) * position.x * width + sin(angle) * curve,
      height * plant.z,
      plant.y + sin(angle) * position.x * width - cos(angle) * curve
    );
    vec3 world = (modelMatrix * vec4(local, 1.0)).xyz;
    world.x += (gust * 0.16 + flutter * 0.035 + 0.12) * bend;
    world.z += (gust * 0.08 + 0.06) * bend;
    vec2 interactionUV = (fieldBase - interactionOrigin) / interactionSize;
    if (interactionUV.x >= 0.0 && interactionUV.y >= 0.0 &&
        interactionUV.x <= 1.0 && interactionUV.y <= 1.0) {
      vec4 contact = texture2D(interactionMap, interactionUV);
      float flattened = smoothstep(0.0, 1.0, contact.a);
      vec2 direction = contact.xy / max(length(contact.xy), 0.001);
      // Lay the whole blade almost horizontally, with roots fixed in the soil.
      // The stored pressure fades gradually, rotating it back up rather than
      // shortening it or letting it snap upright after the player moves away.
      float tilt = flattened * 1.55;
      world.xz += direction * sin(tilt) * height * plant.z * 0.85;
      world.xz += direction * contact.z * bend * 1.12 * (1.0 - flattened * 0.75);
      world.y = world.y * cos(tilt) + 0.035 * flattened * height;
    }
    // Clear paving and the hall, with short shoots around the perimeter.
    vec2 outside = abs(base.xz) - vec2(19.5, 17.5);
    float clearing = smoothstep(0.0, 2.5, max(outside.x, outside.y));
    float gatePath = smoothstep(2.7, 4.0, abs(base.x));
    if (base.z > 14.0 && base.z < 22.0) clearing *= gatePath;
    world.y = mix(world.y, mix(-0.15, world.y, clearing), castleClearing);
    world.y = mix(-0.12, world.y, smoothstep(2.1, 3.0, length(base.xz - altarPosition)));
    vec3 normal = normalize(mat3(modelMatrix) * vec3(-sin(angle), 0.16, cos(angle)));
    lighting = 0.65 + 0.35 * abs(dot(normal, sunDirection));
    bladeHeight = height;
    tint = variation;
    distanceToCamera = length(world - cameraPosition);
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
  }
`;

export const grassFragment = /* glsl */ `
  uniform vec3 hazeColor;
  uniform float night;
  varying float bladeHeight;
  varying float tint;
  varying float lighting;
  varying float distanceToCamera;

  void main() {
    vec3 root = mix(vec3(0.075, 0.15, 0.035), vec3(0.14, 0.205, 0.045), tint);
    vec3 tip = mix(vec3(0.32, 0.46, 0.09), vec3(0.59, 0.57, 0.22), pow(tint, 3.0));
    vec3 color = mix(root, tip, pow(bladeHeight, 0.8));
    color *= lighting;
    color += vec3(0.09, 0.115, 0.025) * pow(bladeHeight, 3.0);
    float vein = 0.975 + 0.025 * sin(bladeHeight * 100.0 + tint * 50.0);
    color *= vein;
    float haze = 1.0 - exp(-pow(distanceToCamera / 260.0, 2.0));
    color *= mix(vec3(1.0), vec3(0.015, 0.025, 0.045), night);
    gl_FragColor = vec4(mix(color, hazeColor, haze), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export const skyVertex = /* glsl */ `
  varying vec3 direction;
  void main() {
    direction = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const skyFragment = /* glsl */ `
  uniform vec3 sunDirection;
  uniform float night;
  uniform vec3 hazeColor;
  varying vec3 direction;
  void main() {
    vec3 ray = normalize(direction);
    float altitude = max(0.0, ray.y);
    vec3 horizon = vec3(0.40, 0.66, 0.87);
    vec3 zenith = vec3(0.018, 0.18, 0.52);
    vec3 color = mix(horizon, zenith, pow(altitude, 0.45));
    // The far meadow dissolves into haze, without a dark horizontal cutoff.
    color = mix(hazeColor, color, smoothstep(0.0, 0.055, ray.y));
    float alignment = max(0.0, dot(ray, sunDirection));
    float dusk = sin(night * 3.14159265) * pow(1.0 - altitude, 4.0);
    color = mix(color, vec3(0.68, 0.18, 0.055), dusk * 0.8);
    vec3 nightSky = mix(vec3(0.002, 0.003, 0.007), vec3(0.0005, 0.001, 0.003), altitude);
    color = mix(color, nightSky, night);
    float halo = pow(alignment, 60.0) * 0.24 + pow(alignment, 900.0) * 0.35;
    color += vec3(1.0, 0.65, 0.32) * halo * (1.0 - night);
    float sun = smoothstep(0.99980, 0.99988, alignment);
    color = mix(color, mix(vec3(5.0, 4.7, 3.7), vec3(2.0, 0.35, 0.06), night), sun * (1.0 - smoothstep(0.65, 0.9, night)));
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export const meadowVertex = /* glsl */ `
  varying vec3 worldPoint;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    world.y += sin(world.x * 0.11) * sin(world.z * 0.09) * 0.14;
    worldPoint = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

export const meadowFragment = /* glsl */ `
  uniform float time;
  uniform float night;
  uniform vec3 hazeColor;
  varying vec3 worldPoint;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main() {
    float distanceXZ = length(worldPoint.xz - cameraPosition.xz);
    float coverage = smoothstep(25.0, 40.0, distanceXZ);
    if (coverage < 0.001) discard;
    vec2 p = worldPoint.xz;
    float gust = sin(p.x * 0.18 + p.y * 0.13 - time * 0.95);
    float grain = hash(floor(p * 8.0));
    float detail = 1.0 - smoothstep(0.1, 1.5, length(fwidth(p)));
    float stems = pow(abs(sin(p.x * 27.0 + p.y * 3.7 + gust * 0.4)), 4.0);
    vec3 color = mix(vec3(0.22, 0.31, 0.065), vec3(0.46, 0.49, 0.16), grain * detail * 0.5 + stems * detail * 0.3 + 0.2);
    float haze = 1.0 - exp(-pow(distanceXZ / 260.0, 2.0));
    color *= mix(vec3(1.0), vec3(0.015, 0.025, 0.045), night);
    color = mix(color, hazeColor, haze);
    gl_FragColor = vec4(color, coverage);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

