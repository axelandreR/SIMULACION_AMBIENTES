import React from 'react';
import { POOL_LABELS } from '../utils/constants';
import { exportPoolAuditToExcel } from '../utils/exportExcel';

const DemandasSemanal = ({ weekly_demand, pool_caps, masterDb }) => {
  if (!weekly_demand || weekly_demand.length === 0) return <div>No hay historial semanal.</div>;

  const dynamicPools = Object.keys(pool_caps);

  const getCellClass = (val, cap) => {
    const pct = (val / cap) * 100;
    if (pct < 80) return 'verde-bg verde-text';
    if (pct < 95) return 'amarillo-bg amarillo-text';
    return 'rojo-bg rojo-text';
  };

  const handleDownloadExcel = (pool) => {
    if (!masterDb) {
      alert("Base maestra aún cargando...");
      return;
    }
    exportPoolAuditToExcel(masterDb, pool);
  };

  return (
    <div>
      <h2 style={{ marginBottom: '1.5rem' }}>Demanda Semanal por Pool (Semanas 1-16)</h2>
      <p style={{ fontSize: '0.9rem', color: 'var(--color-text-secondary)', marginBottom: '1.5rem' }}>
        "Horas de demanda por pool en cada semana del semestre. Calculado con SEMANA_INICIO/FIN de cada sesión. Valores &gt; capacidad indican que los bloques deben distribuirse en franjas horarias distintas."
      </p>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'center', fontSize: '0.85rem' }}>
          <thead>
            <tr>
              <th style={{ padding: '0.75rem', borderBottom: '2px solid var(--color-border-secondary)', textAlign: 'left' }}>Pool (Capacidad)</th>
              {Array.from({ length: 16 }).map((_, i) => (
                <th key={i} style={{ padding: '0.75rem', borderBottom: '2px solid var(--color-border-secondary)' }}>S{i + 1}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {dynamicPools.map((pool) => {
              const cap = pool_caps[pool];
              return (
                <tr key={pool} style={{ borderBottom: '1px solid var(--color-border-tertiary)' }}>
                  <td style={{ padding: '0.75rem', textAlign: 'left', fontWeight: 'bold' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <div>
                        {POOL_LABELS[pool] || pool} <br/>
                        <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', fontWeight: 'normal' }}>({cap.toLocaleString()})</span>
                      </div>
                      <button 
                        onClick={() => handleDownloadExcel(pool)}
                        style={{ padding: '4px 8px', borderRadius: '4px', background: 'var(--primary-color)', color: 'white', fontSize: '0.7rem', border: 'none', cursor: 'pointer', marginLeft: 'auto' }}
                        title={`Descargar análisis completo de cursos que integran ${POOL_LABELS[pool] || pool} en Excel`}
                      >
                        ↓ Excel
                      </button>
                    </div>
                  </td>
                  {weekly_demand.map((wd, i) => {
                    const val = wd[pool] || 0;
                    return (
                      <td key={i} className={getCellClass(val, cap)} style={{ padding: '0.75rem', borderLeft: '1px solid var(--color-border-tertiary)' }}>
                        {val.toLocaleString()}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default DemandasSemanal;
