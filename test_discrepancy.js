import db from './src/data/master_db.json' with { type: 'json' };
import { buildSignaturesAndDemand, mapTalAmbiente } from './src/utils/compiler.js';

const c = buildSignaturesAndDemand(db.estructura_curricular, db.carreras, db.bloques);
console.log('Compiler weekly_demand S1 LAB_ELECTROTECNIA:', c.weekly_demand[0]['LAB_ELECTROTECNIA']);

let auditS1Sum = 0;
const carreraToPool = {};
db.carreras.forEach(c => { carreraToPool[c.codigo || c.CODIGO] = mapTalAmbiente(c.tal_ambiente); });

db.estructura_curricular.forEach(sesion => {
  const isExcluedREUNION = sesion.tipo_reunion === 'VAEE' || sesion.TIPO_REUNION === 'VAEE';
  const isExcluedTIPO = String(sesion.tipo) === '3' || String(sesion.TIPO) === '3' || String(sesion.tipo) === '4' || String(sesion.TIPO) === '4';
  const isExcluedMATERIA = sesion.mat_cur === 'CNIU-131' || sesion.materia === 'CNIU-131' || sesion.curso === 'CNIU-131';
  if (isExcluedREUNION || isExcluedTIPO || isExcluedMATERIA) return;

  const horas = Number(sesion.horas_semanales || sesion.HORAS_SEMANALES || 0);
  const bloque = sesion.bloque;
  if (horas <= 0 || !bloque) return;

  const carrera = sesion.codigo || sesion.carrera || '';
  const actividad = String(sesion.actividad || sesion.ACTIVIDAD || '').trim();
  const poolTaller = carreraToPool[carrera] || 'TALLER_MANTENIMIENTO';
  let poolCalculated = null;

  if (actividad === 'TEC') {
    if (poolTaller === 'LAB_COMPUTO') poolCalculated = 'LAB_COMPUTO';
    else if (poolTaller === 'LAB_ELECTROTECNIA') poolCalculated = 'LAB_ELECTROTECNIA';
    else if (poolTaller === 'LAB_REFRIGERACION') poolCalculated = 'LAB_REFRIGERACION';
    else poolCalculated = 'AULAS_TEC';
  } else if (actividad === 'TAL' || actividad === 'Taller') {
    poolCalculated = poolTaller;
    if (['PGDT', 'NAED', 'NMGD', 'NNID', 'NSID', 'NAID', 'NCBD', 'PIAD', 'PRID', 'PMSD'].includes(carrera)) {
      if (poolTaller === 'AULAS_TEC') poolCalculated = 'AULAS_TEC';
    }
  } else if (actividad === 'ACT') {
    poolCalculated = 'AULAS_TEC';
  } else {
    poolCalculated = 'AULAS_TEC';
  }

  if (poolCalculated === 'LAB_ELECTROTECNIA') {
    const s_in = Number(sesion.semana_inicio || sesion.SEMANA_INICIO || 1);
    const s_fin = Number(sesion.semana_fin || sesion.SEMANA_FIN || 16);
    if (s_in <= 1 && s_fin >= 1) {
      auditS1Sum += horas;
    }
  }
});
console.log('ExportExcel S1 Sum:', auditS1Sum);
