// O ângulo da câmera continua sob controle do mouse. Só o modelo fica para trás.
const clamp=(x,max)=>Math.max(-max,Math.min(max,x));
const follow=(x,target,rate,dt)=>target+(x-target)*Math.exp(-rate*dt);

export class Handling {
  heat=0;
  age=1;
  lagX=0;
  lagY=0;
  glide=0;
  air=0;
  landing=0;
  kick=0;
  twist=0;
  velocity=0;

  get cooldown() { return this.age<.10; }

  shoot(ads) {
    // A dispersão usa o acúmulo anterior para preservar o primeiro tiro.
    const radius=.013*(1-ads)+this.heat*(.084-.034*ads);
    this.age=0;
    this.heat=Math.min(1,this.heat+.28);
    this.twist=(Math.random()-.5)*.12;
    return radius;
  }

  update(dt,yaw,pitch,player,ads) {
    // Integra a rotação ao longo do quadro para preservar o atraso em FPS baixo.
    const interval=dt*(18-5*ads);
    const decay=Math.exp(-interval);
    const gain=interval ? -Math.expm1(-interval)/interval : 1;
    this.lagX=clamp(this.lagX*decay+((this.pitch??pitch)-pitch)*gain,.075);
    this.lagY=clamp(this.lagY*decay+((this.yaw??yaw)-yaw)*gain,.095);
    this.pitch=pitch;
    this.yaw=yaw;
    this.glide=follow(this.glide,player.slide?1:0,13,dt);
    if(player.grounded && this.velocity<0) this.landing=Math.min(1,-this.velocity/7);
    this.velocity=player.grounded?0:player.velocity;
    this.landing*=Math.exp(-12*dt);
    this.air=follow(this.air,clamp(-this.velocity/7,1)-this.landing*1.45,16,dt);

    const recovery=Math.min(dt,Math.max(0,this.age+dt-.24));
    this.heat=Math.max(0,this.heat-recovery*1.85);
    this.age+=dt;
    // Impulso curto com retorno mais lento e pequena compensação do pulso.
    const t=this.age;
    this.kick=(1-Math.exp(-105*t))*Math.exp(-14*t)*1.55*(1+.32*this.heat);
  }
}
