import React from 'react';
import { getColorAttr } from '../utils/simulation';
import { POOL_LABELS } from '../utils/constants';

const PoolBar = ({ name, demanda, capacidad, notaExceso }) => {
  const utilPct = capacidad > 0 ? (demanda / capacidad) * 100 : 0;
  const colorKey = getColorAttr(utilPct);
  
  // Limiting visual bar width to 100% just for UI rendering
  const widthPct = utilPct > 100 ? 100 : utilPct;

  return (
    <div style={{ padding: '1rem', border: '1px solid var(--color-border-tertiary)', borderRadius: 'var(--border-radius-md)', background: 'var(--color-background-primary)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
        <h4 style={{ margin: 0, fontSize: '0.9rem' }}>{POOL_LABELS[name] || name}</h4>
        <div className={`badge ${colorKey}`}>
          {utilPct.toFixed(1)}%
        </div>
      </div>
      <div style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginBottom: '0.8rem' }}>
        {demanda.toLocaleString()} / {capacidad.toLocaleString()} hrs/sem
      </div>
      
      <div style={{ height: '8px', background: 'var(--color-border-tertiary)', borderRadius: '4px', overflow: 'hidden' }}>
        <div className={`${colorKey}-bar`} style={{ height: '100%', width: `${widthPct}%`, transition: 'width 0.3s ease' }}></div>
      </div>
      
      {utilPct >= 100 && notaExceso && (
        <div style={{ fontSize: '0.75rem', marginTop: '0.5rem', color: '#A32D2D' }}>
          * {notaExceso}
        </div>
      )}
    </div>
  );
};

export default PoolBar;
