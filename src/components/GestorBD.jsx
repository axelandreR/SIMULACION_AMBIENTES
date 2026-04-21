import React, { useState, useMemo } from 'react';
import { mapAulaToPool } from '../utils/compiler';

const GestorBD = ({ masterDb, seedDb, onToggleAula }) => {
  const [activeSubTab, setActiveSubTab] = useState('aulas');
  const [searchTerm, setSearchTerm] = useState('');

  if (!masterDb) return <div style={{ padding: '2rem' }}>Cargando Bases de Datos Generales...</div>;

  const { aulas, carreras, bloques, estructura_curricular } = masterDb;

  // Filtrado optimizado simple
  const filteredAulas = useMemo(() => {
    if (!aulas) return [];
    return aulas.filter(a => 
      a.descripcion?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.edificio?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      mapAulaToPool(a.descripcion)?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [aulas, searchTerm]);

  const filteredCarreras = useMemo(() => {
    if (!carreras) return [];
    return carreras.filter(c => 
      c.codigo?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.nombre?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [carreras, searchTerm]);

  const filteredBloques = useMemo(() => {
    if (!bloques) return [];
    return bloques.filter(b => 
      b.bloque?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      b.cod_carrera?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [bloques, searchTerm]);

  const renderAulas = () => (
    <div style={{ overflowX: 'auto', background: 'var(--color-background-primary)', borderRadius: 'var(--border-radius-md)' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
        <thead>
          <tr>
            <th style={{ padding: '1rem', borderBottom: '1px solid var(--color-border-secondary)' }}>Edificio</th>
            <th style={{ padding: '1rem', borderBottom: '1px solid var(--color-border-secondary)' }}>Aula</th>
            <th style={{ padding: '1rem', borderBottom: '1px solid var(--color-border-secondary)' }}>Descripción</th>
            <th style={{ padding: '1rem', borderBottom: '1px solid var(--color-border-secondary)' }}>Aforo</th>
            <th style={{ padding: '1rem', borderBottom: '1px solid var(--color-border-secondary)' }}>Pool Designado</th>
            <th style={{ padding: '1rem', borderBottom: '1px solid var(--color-border-secondary)' }}>Estado</th>
          </tr>
        </thead>
        <tbody>
          {filteredAulas.slice(0, 100).map((a, i) => {
            const isInactive = a.estado && a.estado.toLowerCase() === 'inactiva';
            const poolDesignado = mapAulaToPool(a.descripcion, a.pool_asignado);
            return (
            <tr key={i} style={{ borderBottom: '1px solid var(--color-border-tertiary)', opacity: isInactive ? 0.6 : 1 }}>
              <td style={{ padding: '0.75rem 1rem' }}>{a.edificio}</td>
              <td style={{ padding: '0.75rem 1rem', fontWeight: 'bold' }}>{a.aula}</td>
              <td style={{ padding: '0.75rem 1rem' }}>{a.descripcion}</td>
              <td style={{ padding: '0.75rem 1rem' }}>{a.aforo_1}</td>
              <td style={{ padding: '0.75rem 1rem', fontWeight: 'bold', color: 'var(--primary-color)' }}>{poolDesignado}</td>
              <td style={{ padding: '0.75rem 1rem' }}>
                <button 
                  onClick={() => onToggleAula(`${a.edificio}-${a.aula}`)}
                  style={{ 
                    padding: '6px 12px', 
                    borderRadius: '12px', 
                    fontSize: '0.8rem', 
                    fontWeight: 'bold',
                    background: isInactive ? '#ffebee' : '#e8f5e9', 
                    color: isInactive ? '#c62828' : '#2e7d32',
                    border: '1px solid ' + (isInactive ? '#ef9a9a' : '#a5d6a7'),
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}>
                  {isInactive ? 'Deshabilitada (Activar)' : 'Activa (Inactivar)'}
                </button>
              </td>
            </tr>
            );
          })}
        </tbody>
      </table>
      {filteredAulas.length > 100 && <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--color-text-secondary)' }}>Mostrando los primeros 100 registros de {filteredAulas.length}...</div>}
    </div>
  );

  const renderCarreras = () => (
    <div style={{ overflowX: 'auto', background: 'var(--color-background-primary)', borderRadius: 'var(--border-radius-md)' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
        <thead>
          <tr>
            <th style={{ padding: '1rem', borderBottom: '1px solid var(--color-border-secondary)' }}>Cód</th>
            <th style={{ padding: '1rem', borderBottom: '1px solid var(--color-border-secondary)' }}>Nombre</th>
            <th style={{ padding: '1rem', borderBottom: '1px solid var(--color-border-secondary)' }}>Familia</th>
            <th style={{ padding: '1rem', borderBottom: '1px solid var(--color-border-secondary)' }}>Modalidad</th>
            <th style={{ padding: '1rem', borderBottom: '1px solid var(--color-border-secondary)' }}>ETI</th>
            <th style={{ padding: '1rem', borderBottom: '1px solid var(--color-border-secondary)' }}>Ambiente Típico</th>
          </tr>
        </thead>
        <tbody>
          {filteredCarreras.map((c, i) => (
            <tr key={i} style={{ borderBottom: '1px solid var(--color-border-tertiary)' }}>
              <td style={{ padding: '0.75rem 1rem', fontWeight: 'bold' }}>{c.codigo}</td>
              <td style={{ padding: '0.75rem 1rem' }}>{c.nombre}</td>
              <td style={{ padding: '0.75rem 1rem' }}>{c.familia}</td>
              <td style={{ padding: '0.75rem 1rem' }}>{c.modalidad} ({c.semestres} sem)</td>
              <td style={{ padding: '0.75rem 1rem' }}>{c.es_eti === 'SÍ' ? '✅' : '❌'}</td>
              <td style={{ padding: '0.75rem 1rem' }}>{c.tal_ambiente}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const renderBloques = () => (
    <div style={{ overflowX: 'auto', background: 'var(--color-background-primary)', borderRadius: 'var(--border-radius-md)' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
        <thead>
          <tr>
            <th style={{ padding: '1rem', borderBottom: '1px solid var(--color-border-secondary)' }}>Bloque</th>
            <th style={{ padding: '1rem', borderBottom: '1px solid var(--color-border-secondary)' }}>Carrera</th>
            <th style={{ padding: '1rem', borderBottom: '1px solid var(--color-border-secondary)' }}>Semestre</th>
            <th style={{ padding: '1rem', borderBottom: '1px solid var(--color-border-secondary)' }}>Meta (Alumnos)</th>
          </tr>
        </thead>
        <tbody>
          {filteredBloques.slice(0, 100).map((b, i) => (
            <tr key={i} style={{ borderBottom: '1px solid var(--color-border-tertiary)' }}>
              <td style={{ padding: '0.75rem 1rem', fontWeight: 'bold' }}>{b.bloque}</td>
              <td style={{ padding: '0.75rem 1rem' }}>{b.cod_carrera}</td>
              <td style={{ padding: '0.75rem 1rem' }}>{b.semestre_normalizado} ({b.semestre})</td>
              <td style={{ padding: '0.75rem 1rem', color: 'var(--primary-color)', fontWeight: 'bold' }}>{b.meta_bloque}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {filteredBloques.length > 100 && <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--color-text-secondary)' }}>Mostrando los primeros 100 registros de {filteredBloques.length}...</div>}
    </div>
  );

  // Funciones de validación
  const runDiagnostics = () => {
    let output = [];
    
    // Validar cantidad de aulas
    const totalAulasDB = aulas?.length || 0;
    output.push(`✓ Aulas Físicas detectadas: ${totalAulasDB}`);
    
    // Validar bloques
    const totalBloques = bloques?.length || 0;
    output.push(`✓ Bloques operativos programados para 202620: ${totalBloques}`);
    
    // Validar firmas en crudo
    const totalFirmas = estructura_curricular?.length || 0;
    output.push(`✓ Nodos de Estructura Curricular: ${totalFirmas.toLocaleString()}`);

    return output;
  };

  const diagnosticsLog = runDiagnostics();

  return (
    <div>
      <h2 style={{ marginBottom: '1rem' }}>Gestor de Bases de Datos</h2>
      <p style={{ color: 'var(--color-text-secondary)', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
        Vista en bruto de los registros maestros (`todas_las_bd_simulador.json`). A partir de estos datos moleculares se puede realizar el cálculo reverso para la capacidad del simulador.
      </p>

      {/* Controles y validación */}
      <div style={{ display: 'flex', gap: '2rem', marginBottom: '2rem' }}>
        
        <div className="card" style={{ flex: 1, padding: '1.5rem', borderLeft: '4px solid var(--primary-color)' }}>
          <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>Validador de Integridad vs Seed V2</h3>
          
          <div style={{ background: 'var(--color-background-secondary)', padding: '1rem', borderRadius: '4px', fontFamily: 'monospace', fontSize: '0.85rem' }}>
            {diagnosticsLog.map((log, i) => <div key={i} style={{ marginBottom: '0.5rem', color: '#3B6D11' }}>{log}</div>)}
            <div style={{ marginTop: '1rem', color: 'var(--color-text-secondary)', fontStyle: 'italic' }}>
              &gt; Próximo paso: Desarrollar algoritmo de reconstrucción que traduzca {diagnosticsLog[0].split(':')[1].trim()} aulas en pool_caps limitantes.
            </div>
          </div>
        </div>
      </div>

      {/* Mini-Tabs de navegación interna */}
      <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
        <button className={activeSubTab === 'aulas' ? 'primary' : 'theme-toggle'} onClick={() => setActiveSubTab('aulas')}>Aulas Físicas ({aulas?.length || 0})</button>
        <button className={activeSubTab === 'carreras' ? 'primary' : 'theme-toggle'} onClick={() => setActiveSubTab('carreras')}>Carreras ({carreras?.length || 0})</button>
        <button className={activeSubTab === 'bloques' ? 'primary' : 'theme-toggle'} onClick={() => setActiveSubTab('bloques')}>Bloques de Demanda ({bloques?.length || 0})</button>
      </div>

      {/* Buscador general de la pestaña */}
      <input 
        type="text" 
        placeholder={`Buscar en ${activeSubTab}...`}
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        style={{ width: '100%', padding: '0.8rem', marginBottom: '1rem', borderRadius: 'var(--border-radius-md)', border: '1px solid var(--color-border-secondary)', background: 'var(--color-background-primary)', color: 'var(--color-text-primary)' }}
      />

      {/* Contenido según la pestaña activa */}
      {activeSubTab === 'aulas' && renderAulas()}
      {activeSubTab === 'carreras' && renderCarreras()}
      {activeSubTab === 'bloques' && renderBloques()}

    </div>
  );
};

export default GestorBD;
