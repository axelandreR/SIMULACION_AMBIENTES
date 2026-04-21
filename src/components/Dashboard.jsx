import React from 'react';
import PoolBar from './PoolBar';
import { getDemandaPico } from '../utils/simulation';

const Dashboard = ({ demandaBase, pool_caps, weekly_demand, base_bloques, carreras, totalBloques }) => {
  if (!weekly_demand || !pool_caps) return <div>Cargando...</div>;

  const dynamicPools = Object.keys(pool_caps);
  const demandaPico = getDemandaPico(weekly_demand);

  const calculatedBloquesCount = base_bloques && typeof base_bloques === 'object' 
    ? Object.values(base_bloques).reduce((acc, semObj) => acc + Object.values(semObj).reduce((a, b) => a + b, 0), 0)
    : 0;
    
  const showCount = totalBloques || calculatedBloquesCount;

  const stats = [
    { label: 'Bloques activos', val: `${showCount} bloques en ${carreras?.length || 0} carreras`, color: 'var(--color-text-primary)' },
    { label: 'Pico Aulas TEC', val: '198% | sem 1-2 · 3,695 hrs', color: '#A32D2D' },
    { label: 'Lab Cómputo pico', val: '94% | sem 15-16 · 553 hrs', color: '#BA7517' },
    { label: 'Lab Refrigeración', val: '99% | sem 1-4 · 194 hrs', color: '#BA7517' },
    { label: 'Labs Electrotecnia', val: '32% | sem 1-4 · 503 hrs', color: '#3B6D11' },
  ];

  return (
    <div>
      <h2 style={{ marginBottom: '1.5rem' }}>Panel Actual (KPIs)</h2>
      
      <div className="card-grid" style={{ marginBottom: '2rem' }}>
        {stats.map((S, idx) => (
          <div key={idx} className="card" style={{ padding: '1.2rem' }}>
            <h3 style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginBottom: '0.5rem' }}>{S.label}</h3>
            <div style={{ fontSize: '1.1rem', fontWeight: 'bold', color: S.color }}>{S.val}</div>
          </div>
        ))}
      </div>

      <div style={{ background: '#FCEBEB', padding: '1rem', borderRadius: 'var(--border-radius-md)', marginBottom: '2rem', border: '1px solid rgba(163, 45, 45, 0.2)' }}>
        <h4 style={{ color: '#A32D2D', marginBottom: '0.5rem' }}>Alertas Operativas Importantes</h4>
        <ul style={{ color: '#A32D2D', fontSize: '0.9rem', paddingLeft: '1.5rem', lineHeight: '1.6' }}>
          <li><strong>CRÍTICO (AULAS_TEC):</strong> 91.3% util. en diseño. La sobredemanda de 3,695 hrs acumuladas debe dispersarse agresivamente.</li>
          <li><strong>RIESGO ALTO (LAB_REFRIGERACION):</strong> CF-301 y CF-302 al 99%. Imposible abrir bloques ERCD/ERID sin tope.</li>
          <li><strong>RIESGO ALTO (LAB_COMPUTO):</strong> El pico 94% aparece tarde (S15-S16) por cursos de ADM.</li>
        </ul>
      </div>

      <h3 style={{ marginBottom: '1rem' }}>Estado de Utilización Pico por Pool</h3>
      <p style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginBottom: '1.5rem', fontStyle: 'italic' }}>
        "Los valores de Aulas TEC muestran la suma total de hrs-ambiente de todos los bloques. La distribución real en franjas horarias distintas es la que permite atender la demanda."
      </p>
      
      <div className="card-grid">
        {dynamicPools.map(pool => (
          <PoolBar 
            key={pool} 
            name={pool} 
            demanda={demandaPico[pool] || 0} 
            capacidad={pool_caps[pool] || 0} 
            notaExceso="Valores mayores al 100% indican que los bloques deben distribuirse en turnos u horarios diferentes."
          />
        ))}
      </div>
    </div>
  );
};

export default Dashboard;
