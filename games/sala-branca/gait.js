// Fase 0 = contato, 1 = saída do pé, 2 = novo contato.
// A passada lateral conserva o tempo de apoio para não deslizar.
export function stridePhase(phase,side,run) {
  const u=(phase/Math.PI+(side<0?1:0))%2;
  const support=1-.29*run;
  const t=Math.max(0,(u-support)/(2-support));
  const swing=Math.sin(Math.PI*t);
  const reach=u<=support?1-2*u/support:2*t*t*(3-2*t)-1;
  const heel=swing*(1-.46*reach);
  const drive=swing*(1+.55*reach);
  return {reach,heel,drive,swing};
}
