export const grassVertex = /* glsl */ `
  attribute vec4 plant;
  attribute float variation;
  attribute float densityRank;
  uniform vec4 lodDistances;
  uniform vec2 lodDensities;
  uniform float time;
  uniform float windStrength;
  uniform float windPulse;
  uniform float windPhase;
  uniform float windWaveAmplitude;
  uniform float windWaveLength;
  uniform float windFlutter;
  uniform vec2 windDirection;
  uniform float bendScale;
  uniform float widthScale;
  uniform vec3 sunDirection;
  uniform sampler2D interactionMap;
  uniform vec2 interactionOrigin;
  uniform float interactionSize;
  uniform vec2 fieldOffset;
  uniform float trainEnabled;
  uniform float trainX;
  uniform float rampProgress;
  uniform float industrialGrass;
  uniform vec4 trainRamp;
  uniform float gazeboEnabled;
  uniform vec2 gazeboPosition;
  uniform float castleClearing;
  uniform vec2 helipadPosition;
  uniform float helipadRadius;
  varying float bladeHeight;
  varying float tint;
  varying float lighting;
  varying float distanceToCamera;
  varying float windShade;
  varying float bladeVisibility;

  void main() {
    float height = position.y;
    float angle = plant.w;
    vec3 base = (modelMatrix * vec4(plant.x, 0.0, plant.y, 1.0)).xyz;
    vec2 fieldBase = base.xz + fieldOffset;
    vec2 windAxis = length(windDirection) > 0.01 ? normalize(windDirection) : vec2(0.0, -1.0);
    float alongWind = dot(fieldBase, windAxis);
    float crossWind = dot(fieldBase, vec2(-windAxis.y, windAxis.x));
    float gust = sin(alongWind * (6.283185 / windWaveLength) - windPhase + sin(crossWind * 0.13) * 0.35);
    float flutter = sin(alongWind * 2.1 - windPhase * 2.7 + variation * 6.283185);
    float bend = height * height;
    float plantDistance=length(base.xz-cameraPosition.xz);
    float density=mix(1.0,lodDensities.x,smoothstep(lodDistances.x,lodDistances.y,plantDistance));
    density=mix(density,lodDensities.y,smoothstep(lodDistances.y,lodDistances.z,plantDistance));
    density*=1.0-smoothstep(lodDistances.z,lodDistances.w,plantDistance);
    bladeVisibility=1.0-smoothstep(max(0.0,density-.015),max(.00001,density),densityRank);
    float width = (0.055 + variation * 0.065) * widthScale * min(2.0,inversesqrt(max(.05,density)));
    float curve = (0.12 + variation * 0.2) * bend * bendScale;
    vec3 local = vec3(
      plant.x + cos(angle) * position.x * width + sin(angle) * curve,
      height * plant.z,
      plant.y + sin(angle) * position.x * width - cos(angle) * curve
    );
    vec3 world = (modelMatrix * vec4(local, 1.0)).xyz;
    float windTilt = clamp(windStrength + gust * windWaveAmplitude + flutter * windFlutter * (0.45 + windPulse * 0.55), 0.01, 0.94) * 1.570796;
    vec2 bendDirection = length(windDirection) > 0.01 ? windAxis : vec2(sin(angle), -cos(angle));
    // Height-relative bending keeps short grass expressive too. Roots remain
    // fixed; tips lay down during a gust and rise in the relief phase.
    float stemAngle = windTilt * height;
    world.xz += bendDirection * sin(stemAngle) * height * plant.z;
    world.y = height * plant.z * cos(stemAngle);
    windShade = gust * windWaveAmplitude * 0.8;
    vec2 interactionUV = (fieldBase - interactionOrigin) / interactionSize;
    if (interactionUV.x >= 0.0 && interactionUV.y >= 0.0 &&
        interactionUV.x <= 1.0 && interactionUV.y <= 1.0) {
      vec4 contact = texture2D(interactionMap, interactionUV);
      float opened = smoothstep(0.0, 1.0, contact.a);
      vec2 direction = contact.xy / max(length(contact.xy), 0.001);
      // Bow the tops out of the passage while keeping stems upright near their
      // roots. A limited angle preserves height instead of laying grass flat.
      float tilt = opened * 0.4;
      world.xz += direction * sin(tilt) * bend * plant.z * 0.95;
      world.xz += direction * contact.z * bend * 0.28 * bendScale * (1.0 - opened * 0.75);
      world.y *= 1.0 - (1.0 - cos(tilt)) * height;
    }
    // Clear paving and the hall, with short shoots around the perimeter.
    vec2 outside = abs(base.xz) - vec2(19.5, 17.5);
    float clearing = smoothstep(0.0, 2.5, max(outside.x, outside.y));
    float gatePath = smoothstep(2.7, 4.0, abs(base.x));
    if (base.z > 14.0 && base.z < 22.0) clearing *= gatePath;
    world.y = mix(world.y, mix(-0.15, world.y, clearing), castleClearing);
    world.y = mix(-0.12, world.y, smoothstep(helipadRadius, helipadRadius + 0.65, length(base.xz - helipadPosition)));
    vec2 gazeboDelta = abs(base.xz - gazeboPosition);
    float stairDistance = min(max(gazeboDelta.x - 1.3, gazeboDelta.y - 6.16), max(gazeboDelta.x - 6.16, gazeboDelta.y - 1.3));
    float gazeboDistance = min(length(gazeboDelta) - 4.15, stairDistance);
    world.y = mix(world.y, -0.15, gazeboEnabled * (1.0 - smoothstep(0.0, 0.25, gazeboDistance)));
    world.xz=mix(base.xz,world.xz,bladeVisibility);world.y*=bladeVisibility;
    if(trainEnabled>.5){
      float track=1.0-smoothstep(4.05,4.3,abs(base.x-trainX));
      float onRamp=(1.0-smoothstep(trainRamp.w*.5,trainRamp.w*.5+.12,abs(base.z-trainRamp.x)))*step(trainRamp.y,base.x)*step(base.x,trainRamp.z)*step(.999,rampProgress);
      world.y=mix(world.y,-.15,max(track,onRamp));
    }
    vec3 normal = normalize(mat3(modelMatrix) * vec3(-sin(angle), 0.16, cos(angle)));
    lighting = 0.65 + 0.35 * abs(dot(normal, sunDirection));
    bladeHeight = height;
    tint = variation;
    distanceToCamera = length(world - cameraPosition);
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
  }
`;

export const grassFragment = /* glsl */ `
  uniform float industrialGrass;
  uniform float shortGrass;
  uniform vec3 hazeColor;
  uniform float night;
  varying float bladeHeight;
  varying float tint;
  varying float lighting;
  varying float distanceToCamera;
  varying float windShade;
  varying float bladeVisibility;

  void main() {
    if(bladeVisibility<.01)discard;
    vec3 root = mix(vec3(0.075, 0.15, 0.035), vec3(0.14, 0.205, 0.045), tint);
    vec3 tip = mix(vec3(0.32, 0.46, 0.09), vec3(0.59, 0.57, 0.22), pow(tint, 3.0));
    root = mix(root, vec3(0.09, 0.19, 0.035), shortGrass);
    tip = mix(tip, mix(vec3(0.25, 0.39, 0.07), vec3(0.40, 0.49, 0.12), tint), shortGrass);
    root=mix(root,vec3(.045,.065,.025),industrialGrass);tip=mix(tip,mix(vec3(.10,.15,.043),vec3(.16,.205,.075),tint),industrialGrass);
    vec3 color = mix(root, tip, pow(bladeHeight, 0.8));
    color *= lighting * (1.0 + windShade);
    color += vec3(0.09, 0.115, 0.025) * pow(bladeHeight, 3.0);
    float vein = 0.975 + 0.025 * sin(bladeHeight * 100.0 + tint * 50.0) * (1.0 - smoothstep(.005,.03,fwidth(bladeHeight)));
    color *= vein;
    float haze = 1.0 - exp(-pow(distanceToCamera / 260.0, 2.0));
    color *= mix(vec3(1.0), vec3(0.025, 0.04, 0.07), night);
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
  uniform vec3 moonDirection;
  uniform float industrialSky;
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
    color=mix(color,mix(hazeColor,vec3(.16,.205,.24),pow(altitude,.6)),industrialSky);
    float alignment = max(0.0, dot(ray, sunDirection));
    float twilight = (1.0 - smoothstep(0.0, 0.22, abs(sunDirection.y))) * pow(1.0 - altitude, 4.0);
    vec3 nightSky = mix(hazeColor, vec3(0.0007, 0.0015, 0.0045), pow(altitude, 0.5));
    color = mix(color, nightSky, night);
    float towardSun = pow(max(0.0, dot(normalize(vec3(ray.x, 0.001, ray.z)), normalize(vec3(sunDirection.x, 0.001, sunDirection.z)))), 8.0);
    color = mix(color, vec3(0.55, 0.20, 0.09), twilight * towardSun * 0.65);
    float aboveHorizon = smoothstep(-0.025, 0.02, sunDirection.y);
    float halo = pow(alignment, 60.0) * 0.24 + pow(alignment, 900.0) * 0.35;
    color += vec3(1.0, 0.65, 0.32) * halo * aboveHorizon;
    float sun = smoothstep(0.99980, 0.99988, alignment) * aboveHorizon;
    color = mix(color, mix(vec3(5.0, 4.7, 3.7), vec3(3.0, 0.75, 0.22), twilight), sun);
    float moonAlignment = max(0.0, dot(ray, moonDirection));
    float moonVisible = smoothstep(-0.015, 0.025, moonDirection.y);
    color += vec3(0.12, 0.18, 0.30) * pow(moonAlignment, 700.0) * 0.20 * moonVisible;
    float moon = smoothstep(0.99977, 0.99986, moonAlignment) * moonVisible;
    float crater = 0.88 + 0.09 * sin(ray.x * 1850.0) * sin(ray.z * 2200.0) + 0.03 * sin(ray.y * 3200.0);
    color = mix(color, vec3(1.6, 1.85, 2.2) * crater, moon);
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

// Flat undergrowth, anchored in world coordinates. No displaced overlay or
// high-frequency sine stripes: detail is filtered by its screen footprint.
export const meadowVertex = /* glsl */ `
  varying vec3 worldPoint;
  void main(){vec4 world=modelMatrix*vec4(position,1.0);worldPoint=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}
`;
export const meadowFragment = /* glsl */ `
  uniform vec2 helipadPosition;
  uniform float helipadRadius;
  uniform float trainEnabled;
  uniform float trainX;
  uniform float rampProgress;
  uniform float industrialGrass;
  uniform vec4 trainRamp;
  uniform float gazeboEnabled;
  uniform vec2 gazeboPosition;
  uniform vec2 fieldOffset;
  uniform vec2 windDirection;
  uniform float windStrength;
  uniform float windPhase;
  uniform float windWaveAmplitude;
  uniform float windWaveLength;
  uniform float shortGrass;
  uniform float night;
  uniform vec3 hazeColor;
  varying vec3 worldPoint;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float noise(vec2 p){vec2 cell=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(cell),hash(cell+vec2(1,0)),f.x),mix(hash(cell+vec2(0,1)),hash(cell+vec2(1,1)),f.x),f.y);}
  void main(){
    vec2 p=worldPoint.xz+fieldOffset;
    float footprint=max(length(dFdx(p)),length(dFdy(p)));
    float fine=1.0-smoothstep(.025,.16,footprint);
    float middle=1.0-smoothstep(.15,1.4,footprint);
    float coarse=1.0-smoothstep(.8,5.0,footprint);
    float textureValue=.42+.22*mix(.5,noise(p*.32),coarse)+.22*mix(.5,noise(p*2.3),middle)+.14*mix(.5,hash(floor(p*24.0)),fine);
    float distanceXZ=length(worldPoint.xz-cameraPosition.xz);
    vec3 understory=mix(vec3(.085,.15,.027),vec3(.18,.255,.060),textureValue);
    vec3 distant=mix(vec3(.19,.275,.055),vec3(.32,.41,.095),textureValue);
    vec3 color=mix(understory,distant,smoothstep(12.0,44.0,distanceXZ));
    color=mix(color,color*vec3(.94,1.0,.91),shortGrass);
    color=mix(color,mix(vec3(.065,.095,.032),vec3(.13,.17,.06),textureValue),industrialGrass);
    vec2 axis=length(windDirection)>.01?normalize(windDirection):vec2(0,-1);
    float wave=sin(dot(p,axis)*(6.283185/windWaveLength)-windPhase+sin(dot(p,vec2(-axis.y,axis.x))*.13)*.35);
    color*=1.0+wave*windWaveAmplitude*.85;
    vec2 gazeboDelta=abs(worldPoint.xz-gazeboPosition);
    float stairDistance=min(max(gazeboDelta.x-1.3,gazeboDelta.y-6.16),max(gazeboDelta.x-6.16,gazeboDelta.y-1.3));
    float paved=1.0-smoothstep(0.0,.25,min(length(gazeboDelta)-4.15,stairDistance));
    float pad=1.0-smoothstep(helipadRadius,helipadRadius+.65,length(worldPoint.xz-helipadPosition));
    color=mix(color,vec3(.10,.16,.035),max(pad,paved*gazeboEnabled));
    color*=mix(vec3(1),vec3(.025,.04,.07),night);
    float haze=1.0-exp(-pow(distanceXZ/260.0,2.0));
    gl_FragColor=vec4(mix(color,hazeColor,haze),1);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
