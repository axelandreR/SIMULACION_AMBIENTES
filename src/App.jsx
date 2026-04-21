import React, { useState, useEffect } from 'react';
import Dashboard from './components/Dashboard';
import DemandasSemanal from './components/DemandasSemanal';
import SimularMeta from './components/SimularMeta';
import Crecimiento from './components/Crecimiento';
import GestorBD from './components/GestorBD';
import { getBaseMap, calcDemanda } from './utils/simulation';
import { buildPoolCaps, buildSignaturesAndDemand } from './utils/compiler';

function App() {
  const [activeTab, setActiveTab] = useState('gestor');
  const [theme, setTheme] = useState('light');
  
  const [data, setData] = useState(null);
  const [masterDb, setMasterDb] = useState(null);
  
  const [baseMap, setBaseMap] = useState(null);
  const [demandaBase, setDemandaBase] = useState(null);
  const [compiledDemand, setCompiledDemand] = useState(null);

  useEffect(() => {
    // 1. Cargar Seed Original (Comportamiento heredado)
    import('../seed_v2.json')
      .then((module) => {
        const jsonData = module.default || module;
        setData(jsonData);
        
        const bMap = getBaseMap(jsonData.signatures);
        setBaseMap(bMap);
        setDemandaBase(calcDemanda(bMap, jsonData.signatures));
      })
      .catch((err) => console.error('No se pudo cargar seed_v2.json', err));
      
      // 2. Cargar Base de Datos Maestra (Nueva funcionalidad estructural)
    import('./data/master_db.json')
      .then((module) => {
        const bdData = module.default || module;
        
        // Cargar estado de aulas inactivas desde localstorage para persistir tras recargar
        const inactiveIds = JSON.parse(localStorage.getItem('senati_inactive_aulas') || '[]');
        if (bdData.aulas && inactiveIds.length > 0) {
          bdData.aulas = bdData.aulas.map(a => ({
            ...a,
            estado: inactiveIds.includes(`${a.edificio}-${a.aula}`) ? 'Inactiva' : (a.estado || 'Activa')
          }));
        }
        
        setMasterDb(bdData);
      })
      .catch((err) => console.error('No se pudo cargar todas_las_bd_simulador.json', err));

    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setTheme('dark');
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const toggleAulaEstado = (aulaId) => {
    setMasterDb(prev => {
      if (!prev) return prev;
      
      const newAulas = prev.aulas.map(a => {
        const uniqueId = `${a.edificio}-${a.aula}`;
        if (uniqueId === aulaId) {
          const nextState = (a.estado && a.estado.toLowerCase() === 'inactiva') ? 'Activa' : 'Inactiva';
          return { ...a, estado: nextState };
        }
        return a;
      });
      
      // Guardar en memoria del navegador para que no desaparezca si damos F5
      const inactiveIds = newAulas.filter(a => a.estado === 'Inactiva').map(a => `${a.edificio}-${a.aula}`);
      localStorage.setItem('senati_inactive_aulas', JSON.stringify(inactiveIds));
      
      return { ...prev, aulas: newAulas };
    });
  };

  // Compilador dinámico de matriz curricular: Evalúa en vivo si tenemos masterDb
  useEffect(() => {
    const isCompiled = masterDb?.estructura_curricular && masterDb?.carreras && masterDb?.bloques;
    if (isCompiled && !compiledDemand) {
      setTimeout(() => {
        const calcData = buildSignaturesAndDemand(masterDb.estructura_curricular, masterDb.carreras, masterDb.bloques);
        setCompiledDemand(calcData);
        
        const newBM = getBaseMap(calcData.signatures);
        setBaseMap(newBM);
        setDemandaBase(calcDemanda(newBM, calcData.signatures));
      }, 100);
    }
  }, [masterDb, compiledDemand]);

  const renderTab = () => {
    if (!data || !baseMap || !demandaBase) return <div style={{padding: '2rem'}}>Cargando motor de simulación...</div>;

    // Inyectamos la capacidad en vivo desde las aulas si existe,
    // de lo contrario usamos las del seed_v2 heredadas
    const currentPoolCaps = masterDb?.aulas 
      ? buildPoolCaps(masterDb.aulas) 
      : data.pool_caps;

    const isCompiled = masterDb?.estructura_curricular && masterDb?.carreras && masterDb?.bloques;

    let bMapGlobal = baseMap;
    let demBaseGlobal = demandaBase;
    let sigGlobal = data.signatures;
    let wdGlobal = data.weekly_demand;
    let bBloquesGlobal = data.base_bloques;

    if (isCompiled && !compiledDemand) {
      return <div style={{padding: '2rem', textAlign: 'center', fontSize: '1.2rem', color: '#666'}}>Aplicando árbol de decisión matemático al currículo...</div>;
    }

    if (compiledDemand) {
      sigGlobal = compiledDemand.signatures;
      wdGlobal = compiledDemand.weekly_demand;
      bBloquesGlobal = compiledDemand.base_bloques;
    }

    switch(activeTab) {
      case 'gestor':
        return <GestorBD 
          masterDb={masterDb} 
          seedDb={data}
          onToggleAula={toggleAulaEstado}
        />;
      case 'dashboard': 
        return <Dashboard 
          demandaBase={demandaBase} 
          pool_caps={currentPoolCaps} 
          weekly_demand={wdGlobal} 
          base_bloques={bBloquesGlobal} 
          carreras={masterDb?.carreras || data.carreras} 
          totalBloques={masterDb?.bloques?.length}
        />;
      case 'demanda': 
        return <DemandasSemanal 
          weekly_demand={wdGlobal} 
          pool_caps={currentPoolCaps}
          masterDb={masterDb}
        />;
      case 'simular': 
        return <SimularMeta 
          signatures={sigGlobal} 
          carreras={masterDb?.carreras || data.carreras} 
          pool_caps={currentPoolCaps} 
          baseMap={baseMap} 
        />;
      case 'crecimiento': 
        return <Crecimiento 
          signatures={sigGlobal} 
          pool_caps={currentPoolCaps} 
          demandaBase={demandaBase} 
        />;
      default: 
        return null;
    }
  };

  return (
    <div className="container">
      <header>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <h1>Simulador de Capacidad SENATI</h1>
            <span className="badge verde" style={{ fontSize: '0.75rem', padding: '4px 8px' }}>v2.0 Híbrido</span>
          </div>
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>CFP Piura / UCP Piura-ZI | Período 202620</p>
        </div>
        <button className="theme-toggle" onClick={toggleTheme} style={{ background: 'var(--color-background-secondary)' }}>
          {theme === 'light' ? '🌙 Modo Oscuro' : '☀️ Modo Claro'}
        </button>
      </header>

      <nav className="tabs" style={{ overflowX: 'auto', display: 'flex', whiteSpace: 'nowrap' }}>
        <button className={`tab-btn ${activeTab === 'gestor' ? 'active' : ''}`} onClick={() => setActiveTab('gestor')}>
          🗄️ Gestor de Bases
        </button>
        <button className={`tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={() => setActiveTab('dashboard')}>
          Panel actual
        </button>
        <button className={`tab-btn ${activeTab === 'demanda' ? 'active' : ''}`} onClick={() => setActiveTab('demanda')}>
          Demanda semanal
        </button>
        <button className={`tab-btn ${activeTab === 'simular' ? 'active' : ''}`} onClick={() => setActiveTab('simular')}>
          Simular meta
        </button>
        <button className={`tab-btn ${activeTab === 'crecimiento' ? 'active' : ''}`} onClick={() => setActiveTab('crecimiento')}>
          ¿Cuánto puedo crecer?
        </button>
      </nav>

      <main className="tab-content fade-in" key={activeTab}>
        {renderTab()}
      </main>
    </div>
  );
}

export default App;
