import React, { useState } from 'react';
import { calcCrecimiento } from '../utils/simulation';
import { POOL_LABELS } from '../utils/constants';

const Crecimiento = ({ signatures, pool_caps, demandaBase }) => {
  const [umbral, setUmbral] = useState(85);

  if (!signatures || !demandaBase) return <div>Cargando cálculos...</div>;

  const limitData = calcCrecimiento(demandaBase, umbral, signatures, pool_caps);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h2>¿Cuánto puedo crecer?</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', background: 'var(--color-background-secondary)', padding: '0.5rem 1rem', borderRadius: 'var(--border-radius-md)' }}>
          <label style={{ fontSize: '0.9rem', fontWeight: 'bold' }}>Umbral Máximo de Uso: </label>
          <input 
            type="range" 
            min="60" 
            max="100" 
            value={umbral} 
            onChange={(e) => setUmbral(parseInt(e.target.value))} 
            style={{ width: '100px' }}
          />
          <span className="badge verde" style={{ background: 'var(--color-primary)', color: 'white' }}>{umbral}%</span>
        </div>
      </div>
      
      <p style={{ color: 'var(--color-text-secondary)', marginBottom: '2rem' }}>
        Cálculo dinámico del número máximo de bloques adicionales independientes por carrera antes de saturar un espacio.
      </p>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', background: 'var(--color-background-primary)' }} className="card">
          <thead>
            <tr>
              <th style={{ padding: '1rem', borderBottom: '1px solid var(--color-border-secondary)' }}>Carrera</th>
              <th style={{ padding: '1rem', borderBottom: '1px solid var(--color-border-secondary)' }}>Sem</th>
              <th style={{ padding: '1rem', borderBottom: '1px solid var(--color-border-secondary)' }}>Bloques Actuales</th>
              <th style={{ padding: '1rem', borderBottom: '1px solid var(--color-border-secondary)' }}>+ Bloques posibles</th>
              <th style={{ padding: '1rem', borderBottom: '1px solid var(--color-border-secondary)' }}>Pool Limitante</th>
            </tr>
          </thead>
          <tbody>
            {limitData.map((row, idx) => {
              let color = row.maxExtra === 0 ? '#A32D2D' : row.maxExtra <= 2 ? '#BA7517' : '#3B6D11';
              
              return (
                <tr key={`${row.carrera}-${row.semestre}`} style={{ borderBottom: '1px solid var(--color-border-tertiary)' }}>
                  <td style={{ padding: '1rem', fontWeight: 'bold' }}>{row.carrera}</td>
                  <td style={{ padding: '1rem' }}>{row.semestre}</td>
                  <td style={{ padding: '1rem' }}>{row.actual}</td>
                  <td style={{ padding: '1rem', fontWeight: 'bold', color: color }}>
                    +{row.maxExtra === 999 ? '∞' : row.maxExtra}
                  </td>
                  <td style={{ padding: '1rem', color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
                    {row.maxExtra === 999 ? 'Sin límite (0 firma de uso)' : (POOL_LABELS[row.poolLimitante] || row.poolLimitante)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Crecimiento;
