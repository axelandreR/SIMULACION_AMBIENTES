export function getBaseMap(signatures) {
  const map = {}
  if (!signatures) return map;
  signatures.forEach(s => {
    map[`${s.carrera}|${s.semestre}`] = s.n_bloques_actual || 0; // Fix added
  })
  return map
}

export function calcDemanda(bloquesMap, signatures) {
  const demanda = {}
  if (!signatures || !bloquesMap) return demanda;

  const dynamicPools = new Set();
  signatures.forEach(s => Object.keys(s).forEach(k => {
    if (!['carrera', 'semestre', 'n_bloques_actual', 'meta_bloque_avg'].includes(k)) dynamicPools.add(k);
  }));

  dynamicPools.forEach(p => demanda[p] = 0);
  
  Object.entries(bloquesMap).forEach(([key, n]) => {
    if (n === 0) return;
    const [carrera, semestre] = key.split('|')
    const sig = signatures.find(s => s.carrera === carrera && s.semestre === semestre)
    if (!sig) return
    dynamicPools.forEach(p => { 
      if (sig[p]) demanda[p] += sig[p] * n 
    });
  })
  return demanda
}

export function calcUtilizacion(demanda, pool_caps) {
  const util = {}
  if (!pool_caps) return util;
  Object.keys(pool_caps).forEach(p => {
    util[p] = pool_caps[p] ? (demanda[p] / pool_caps[p]) * 100 : 0;
  })
  return util
}

export function calcCrecimiento(demandaBase, umbral_pct, signatures, pool_caps) {
  if (!signatures || !pool_caps || !demandaBase) return [];
  const dynamicPools = Object.keys(pool_caps);
  
  return signatures.map(sig => {
    let maxExtra = Infinity
    let poolLimitante = null
    
    dynamicPools.forEach(pool => {
      if (!sig[pool] || sig[pool] === 0) return
      const capacidadObjetivo = pool_caps[pool] * (umbral_pct / 100);
      const holgura = capacidadObjetivo - (demandaBase[pool] || 0);
      const posibles = Math.floor(holgura / sig[pool]);
      
      if (posibles < maxExtra) {
        maxExtra = posibles
        poolLimitante = pool
      }
    })
    
    return {
      carrera: sig.carrera,
      semestre: sig.semestre,
      actual: sig.n_bloques_actual || 0,
      maxExtra: Math.max(0, maxExtra === Infinity ? 999 : maxExtra),
      poolLimitante
    }
  }).sort((a, b) => b.maxExtra - a.maxExtra)
}

export function getDemandaPico(weekly_demand) {
  const pico = {}
  if (!weekly_demand || weekly_demand.length === 0) return pico;
  
  const allPools = new Set();
  weekly_demand.forEach(w => Object.keys(w).forEach(k => allPools.add(k)));

  allPools.forEach(pool => {
    pico[pool] = Math.max(...weekly_demand.map(w => w[pool] || 0));
  });
  return pico
}

export function getColorAttr(utilPct) {
  if (utilPct < 80) return 'verde';
  if (utilPct < 95) return 'amarillo';
  return 'rojo';
}
