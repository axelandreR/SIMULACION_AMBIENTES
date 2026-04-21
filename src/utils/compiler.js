export const mapAulaToPool = (descripcion, overridePool = null) => {
  if (overridePool && overridePool.trim() !== '') return overridePool;
  
  // Como regla de respaldo en caso de que alguien inserte un aula nueva en la BD 
  // pero olvide escribir "pool_asignado", por defecto irá a TALLER_MECANICO
  return 'TALLER_MECANICO';
};

export const buildPoolCaps = (aulasList) => {
  const caps = {};
  
  // Regla de Negocio: Cada ambiente suma 98 hrs/semanales (14h * 7 días)
  const HORAS_POR_AULA = 98;
  
  if (!aulasList) return caps;

  aulasList.forEach(aula => {
    // Si el aula tiene un estado explícito de Inactiva, no suma capacidad
    if (aula.estado && aula.estado.toLowerCase() === 'inactiva') {
      return; 
    }

    const poolDestino = mapAulaToPool(aula.descripcion, aula.pool_asignado);
    if (caps[poolDestino] !== undefined) {
      caps[poolDestino] += HORAS_POR_AULA;
    } else {
      // Si el pool no existe en caps (ej. CREARON UN POOL NUEVO)
      caps[poolDestino] = HORAS_POR_AULA;
    }
  });

  return caps;
};

// -----------------------------------------------------------------------------------
// PROCESO 2: Clasificadores y Traductores

export const mapTalAmbiente = (rawEnv) => {
  if (!rawEnv) return 'AULAS_TEC';
  const str = rawEnv.toUpperCase();
  if (str.includes('CÓMPUTO') || str.includes('COMPUTO')) return 'LAB_COMPUTO';
  if (str.includes('REFRIGERACIÓN') || str.includes('REFRIGERACION')) return 'LAB_REFRIGERACION';
  if (str.includes('ELECTROTECNIA')) return 'LAB_ELECTROTECNIA';
  if (str.includes('AULA TEC')) return 'AULAS_TEC';
  if (str.includes('AUTOMOTRIZ')) return 'TALLER_AUTOMOTRIZ';
  if (str.includes('SOLDADURA')) return 'TALLER_SOLDADURA';
  if (str.includes('CONFECCIONES')) return 'TALLER_CONFECCIONES';
  if (str.includes('MANTENIMIENTO')) return 'TALLER_MANTENIMIENTO';
  if (str.includes('SOPORTE')) return 'TALLER_SOPORTE';
  if (str.includes('MECÁNICO') || str.includes('MECANICO')) return 'TALLER_MANTENIMIENTO';
  
  return rawEnv;
};

// -----------------------------------------------------------------------------------
// PROCESOS 3 y 4: Construir demanda semanal y firmas

export const buildSignaturesAndDemand = (estructura, carrerasDb, bloquesDb) => {
  // Mapa acelerador de carrers -> pool id de taller (tal_ambiente normalizado)
  const carreraToPool = {};
  carrerasDb.forEach(c => {
    carreraToPool[c.codigo] = mapTalAmbiente(c.tal_ambiente);
  });

  // Inicializar array base para 16 semanas x cada pool posible 
  // (Incluso pools detectables y dinámicos)
  const weekly_demand = Array.from({ length: 16 }, () => ({}));

  // Agrupador para Firmas (Signatures) temporales
  // [CARRERA] -> [SEMESTRE] -> listado de bloques independientes para sacar la media
  const signaturesBase = {};

  // Primero pre-filtramos TODO el curriculum excluyendo según la regla matemática
  const sesionesValidas = estructura.filter(sesion => {
    const isExcluedREUNION = sesion.tipo_reunion === 'VAEE' || sesion.TIPO_REUNION === 'VAEE';
    const isExcluedTIPO = String(sesion.tipo) === '3' || String(sesion.TIPO) === '3' || String(sesion.tipo) === '4' || String(sesion.TIPO) === '4';
    const isExcluedMATERIA = sesion.mat_cur === 'CNIU-131' || sesion.materia === 'CNIU-131' || sesion.curso === 'CNIU-131';

    if (isExcluedREUNION) return false;
    if (isExcluedTIPO) return false;
    if (isExcluedMATERIA) return false; 
    return true; // Pasa el filtro duro
  });

  sesionesValidas.forEach(sesion => {
    const { tipo, actividad, carrera, modulo_curso, horas, s_in, s_fin, bloque } = {
      tipo: String(sesion.tipo || sesion.TIPO),
      actividad: String(sesion.actividad || sesion.ACTIVIDAD || '').trim(),
      carrera: sesion.codigo || sesion.carrera || '', // 'codigo' holds AMOD, etc.
      modulo_curso: sesion.mat_cur || sesion.materia || sesion.curso || '',
      horas: Number(sesion.horas_semanales || sesion.HORAS_SEMANALES || 0),
      s_in: Number(sesion.semana_inicio || sesion.SEMANA_INICIO || 1),
      s_fin: Number(sesion.semana_fin || sesion.SEMANA_FIN || 16),
      bloque: sesion.bloque || ''
    };

    if (horas <= 0 || !bloque) return;

    let targetPool = null;
    const poolTaller = carreraToPool[carrera] || 'TALLER_MANTENIMIENTO';

    // ARBOL DE DECISION DE COMPILACION (Proceso 2 exacto)
    if (tipo === '0') {
      targetPool = 'AULAS_TEC';
    } else if (tipo === '6') {
      // Excluir si NO es un caso específico administrativo con NCCU-266
      if (['PGDT', 'NAED', 'NMGD', 'NNID', 'NSID', 'NAID', 'NCBD', 'PIAD', 'PRID', 'PMSD'].includes(carrera) && modulo_curso.includes('NCCU-266')) {
        targetPool = 'LAB_COMPUTO';
      } else {
        return; // Excluye el resto
      }
    } else if (tipo === '2') {
      targetPool = poolTaller; // El seminario va al mismo pool que su taller principal
    } else if (tipo === '1') {
      if (actividad === 'TEC') {
        if (poolTaller === 'LAB_COMPUTO') targetPool = 'LAB_COMPUTO';
        else if (poolTaller === 'LAB_ELECTROTECNIA') targetPool = 'LAB_ELECTROTECNIA';
        else if (poolTaller === 'LAB_REFRIGERACION') targetPool = 'LAB_REFRIGERACION';
        else targetPool = 'AULAS_TEC';
      } else if (actividad === 'TAL' || actividad === 'Taller') {
        targetPool = poolTaller;
        if (['PGDT', 'NAED', 'NMGD', 'NNID', 'NSID', 'NAID', 'NCBD', 'PIAD', 'PRID', 'PMSD'].includes(carrera)) {
          // Carreras administrativas fallback para Taller
          if (poolTaller === 'AULAS_TEC') targetPool = 'AULAS_TEC';
        }
      } else if (actividad === 'ACT') {
        targetPool = 'AULAS_TEC'; // Evaluación
      } else {
        // En caso de omisión o ambigüedad, teóricos a Aulas.
        targetPool = 'AULAS_TEC'; 
      }
    }

    if (!targetPool) return;

    // Buscamos a qué semestre pertenece el bloque
    const refBloque = bloquesDb.find(b => b.bloque === bloque);
    const semestreIndex = refBloque ? (refBloque.semestre_normalizado || refBloque.semestre) : null;
    
    // Proceso 3: Sumar a la macro matriz Weekly Demand
    for (let w = s_in; w <= s_fin; w++) {
      if (w >= 1 && w <= 16) {
        if (!weekly_demand[w-1][targetPool]) weekly_demand[w-1][targetPool] = 0;
        weekly_demand[w-1][targetPool] += horas;
      }
    }

    // Proceso 4: Registrar para las Firmas Base (Signatures)
    if (carrera && semestreIndex) {
      if (!signaturesBase[carrera]) signaturesBase[carrera] = {};
      if (!signaturesBase[carrera][semestreIndex]) signaturesBase[carrera][semestreIndex] = {};
      if (!signaturesBase[carrera][semestreIndex][bloque]) {
        signaturesBase[carrera][semestreIndex][bloque] = Array.from({ length: 16 }, () => ({}));
      }

      for (let w = s_in; w <= s_fin; w++) {
        if (w >= 1 && w <= 16) {
          if (!signaturesBase[carrera][semestreIndex][bloque][w-1][targetPool]) {
            signaturesBase[carrera][semestreIndex][bloque][w-1][targetPool] = 0;
          }
          signaturesBase[carrera][semestreIndex][bloque][w-1][targetPool] += horas;
        }
      }
    }
  });

  // Sintesis Final de Signatures: Extraer la "Semana Pico" para cada pool entre todos los bloques idénticos
  const signatures = {};
  const base_bloques = {}; // Contador de bloques reales activos en ese ciclo por carrera/semestre

  Object.keys(signaturesBase).forEach(carr => {
    signatures[carr] = {};
    base_bloques[carr] = {};

    Object.keys(signaturesBase[carr]).forEach(sem => {
      const bloquesActivos = Object.keys(signaturesBase[carr][sem]);
      base_bloques[carr][sem] = bloquesActivos.length;
      
      const signaturePools = {};
      
      // Combinar requerimientos de todas las semanas de cada bloque 
      // y buscar la "pequeña matriz semanal" combinada de esa carrera+sem
      const semDemandGlobal = Array.from({ length: 16 }, () => ({}));
      
      bloquesActivos.forEach(blId => {
        const blMatrix = signaturesBase[carr][sem][blId];
        blMatrix.forEach((semana, idx) => {
          Object.keys(semana).forEach(pl => {
            if (!semDemandGlobal[idx][pl]) semDemandGlobal[idx][pl] = 0;
            semDemandGlobal[idx][pl] += semana[pl];
          });
        });
      });

      // Calcular el Pico (Max) y dividirlo de vuelta entre la cantidad de bloques
      // Esto genera la "FIRMA" pura (Firma de 1 solo bloque)
      semDemandGlobal.forEach(semState => {
        Object.keys(semState).forEach(pl => {
          if (!signaturePools[pl]) signaturePools[pl] = 0;
          if (semState[pl] > signaturePools[pl]) signaturePools[pl] = semState[pl]; 
        });
      });

      signatures[carr][sem] = {};
      Object.keys(signaturePools).forEach(pl => {
        signatures[carr][sem][pl] = signaturePools[pl] / bloquesActivos.length;
      });
    });
  });

  // Aplanar signatures a un array de objetos compatible con SimularMeta y similation.js
  const flatSignatures = [];
  Object.keys(signatures).forEach(carr => {
    Object.keys(signatures[carr]).forEach(sem => {
      flatSignatures.push({
        carrera: carr,
        semestre: sem,
        meta_bloque_avg: 20, // aproximación para fallback visual
        n_bloques_actual: base_bloques[carr]?.[sem] || 0,
        ...signatures[carr][sem]
      });
    });
  });

  return { weekly_demand, signatures: flatSignatures, base_bloques };
};
