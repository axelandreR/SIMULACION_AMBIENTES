import React, { useState, useEffect } from 'react';
import PoolBar from './PoolBar';
import { calcDemanda } from '../utils/simulation';

const SimularMeta = ({ signatures, carreras, pool_caps, baseMap }) => {
  const [bloquesMap, setBloquesMap] = useState({});

  useEffect(() => {
    if (baseMap) {
      setBloquesMap({...baseMap});
    }
  }, [baseMap]);

  if (!signatures || !carreras) return <div>Cargando metas...</div>;

  const checkBoundsSum = () => {
    let baseSum = 0;
    let simSum = 0;
    Object.keys(baseMap).forEach(k => baseSum += baseMap[k]);
    Object.keys(bloquesMap).forEach(k => simSum += bloquesMap[k]);
    return simSum - baseSum;
  };

  const deltaBlocks = checkBoundsSum();
  const demandaSimulada = calcDemanda(bloquesMap, signatures);
  const demandaBase = calcDemanda(baseMap, signatures);

  // Exceso
  const dynamicPools = Object.keys(pool_caps || {});
  let hasExceso = false;
  dynamicPools.forEach(p => {
    if (pool_caps[p] > 0 && demandaSimulada[p] > pool_caps[p]) {
      hasExceso = true;
    }
  });

  const updateBlocks = (key, delta) => {
    setBloquesMap(prev => {
      const current = prev[key] || 0;
      const next = current + delta;
      if (next < 0) return prev;
      return { ...prev, [key]: next };
    });
  };

  const agruparCarreras = () => {
    const d = {};
    signatures.forEach(sig => {
      if (!d[sig.carrera]) d[sig.carrera] = [];
      d[sig.carrera].push(sig);
    });
    return d;
  };

  const carrerasGrouping = agruparCarreras();

  return (
    <div>
      <h2 style={{ marginBottom: '1.5rem' }}>Simular Meta de Período</h2>
      
      <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginBottom: '2rem' }}>
        <button className="primary" onClick={() => setBloquesMap({...baseMap})}>↺ Restablecer base</button>
        <div className={hasExceso ? 'banner-error' : 'banner-ok'} style={{ flex: 1, padding: '10px 14px', borderRadius: '8px', fontWeight: 'bold' }}>
          {deltaBlocks > 0 ? `+${deltaBlocks}` : deltaBlocks} bloques simulados ({hasExceso ? '⚠️ Ojo: Excede capacidad en un pool' : '✅ Todo cabe en la infraestructura'})
        </div>
      </div>

      <div className="card-grid" style={{ marginBottom: '2rem' }}>
        {dynamicPools.map(pool => (
          <PoolBar 
            key={pool}
            name={pool}
            demanda={demandaSimulada[pool] || 0}
            capacidad={pool_caps[pool] || 0}
            notaExceso={`Aumentó ${(demandaSimulada[pool] || 0) - (demandaBase[pool] || 0)} hrs respecto a la base.`}
          />
        ))}
      </div>

      <h3 style={{ marginBottom: '1.5rem' }}>Configuración de Bloques por Carrera</h3>
      <div className="card-grid">
        {carreras.map(c => {
          const cod = c.CODIGO || c.codigo;
          const nom = c.NOMBRE || c.nombre;
          if (!carrerasGrouping[cod]) return null;
          return (
            <div key={cod} className="card" style={{ padding: '1rem' }}>
              <h4 style={{ fontSize: '1rem', marginBottom: '1rem' }}>{cod} - {nom}</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                {carrerasGrouping[cod].map(sig => {
                  const key = `${sig.carrera}|${sig.semestre}`;
                  const currentBlocks = bloquesMap[key] || 0;
                  return (
                    <div key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem', background: 'var(--color-background-secondary)', borderRadius: 'var(--border-radius-md)' }}>
                      <div>
                        <span style={{ fontWeight: 'bold', marginRight: '0.5rem' }}>{sig.semestre}</span>
                        <span style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>~{sig.meta_bloque_avg} alum/blq</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <button onClick={() => updateBlocks(key, -1)} style={{ padding: '4px 8px', borderRadius: '4px' }}>-</button>
                        <span style={{ fontWeight: 'bold', minWidth: '1.5rem', textAlign: 'center' }}>{currentBlocks}</span>
                        <button onClick={() => updateBlocks(key, 1)} style={{ padding: '4px 8px', borderRadius: '4px' }}>+</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  );
};

export default SimularMeta;
