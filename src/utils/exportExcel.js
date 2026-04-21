import * as XLSX from 'xlsx';
import { mapTalAmbiente } from './compiler';

export function exportPoolAuditToExcel(masterDb, targetPoolParam) {
  const { estructura_curricular, carreras } = masterDb;
  
  // Mapeamos carreras
  const carreraToPool = {};
  carreras.forEach(c => {
    carreraToPool[c.codigo || c.CODIGO] = mapTalAmbiente(c.tal_ambiente);
  });

  const auditRows = [];

  estructura_curricular.forEach(sesion => {
    const isExcluedREUNION = sesion.tipo_reunion === 'VAEE' || sesion.TIPO_REUNION === 'VAEE';
    const isExcluedTIPO = String(sesion.tipo) === '3' || String(sesion.TIPO) === '3' || String(sesion.tipo) === '4' || String(sesion.TIPO) === '4';
    const isExcluedMATERIA = sesion.mat_cur === 'CNIU-131' || sesion.materia === 'CNIU-131' || sesion.curso === 'CNIU-131';

    if (isExcluedREUNION || isExcluedTIPO || isExcluedMATERIA) return;

    const horas = Number(sesion.horas_semanales || sesion.HORAS_SEMANALES || 0);
    const carrera = sesion.codigo || sesion.carrera || '';
    const curso = sesion.mat_cur || sesion.materia || sesion.curso || '';
    const bloque = sesion.bloque || '';
    const actividad = String(sesion.actividad || sesion.ACTIVIDAD || '').trim();
    const s_in = Number(sesion.semana_inicio || sesion.SEMANA_INICIO || 1);
    const s_fin = Number(sesion.semana_fin || sesion.SEMANA_FIN || 16);
    
    if (horas <= 0 || !bloque) return;

    const tipo = String(sesion.tipo || sesion.TIPO);
    let targetPool = null;
    const poolTaller = carreraToPool[carrera] || 'TALLER_MANTENIMIENTO';

    if (tipo === '0') {
      targetPool = 'AULAS_TEC';
    } else if (tipo === '6') {
      if (['PGDT', 'NAED', 'NMGD', 'NNID', 'NSID', 'NAID', 'NCBD', 'PIAD', 'PRID', 'PMSD'].includes(carrera) && curso.includes('NCCU-266')) {
        targetPool = 'LAB_COMPUTO';
      } else {
        return;
      }
    } else if (tipo === '2') {
      targetPool = poolTaller;
    } else if (tipo === '1') {
      if (actividad === 'TEC') {
        if (poolTaller === 'LAB_COMPUTO') targetPool = 'LAB_COMPUTO';
        else if (poolTaller === 'LAB_ELECTROTECNIA') targetPool = 'LAB_ELECTROTECNIA';
        else if (poolTaller === 'LAB_REFRIGERACION') targetPool = 'LAB_REFRIGERACION';
        else targetPool = 'AULAS_TEC';
      } else if (actividad === 'TAL' || actividad === 'Taller') {
        targetPool = poolTaller;
        if (['PGDT', 'NAED', 'NMGD', 'NNID', 'NSID', 'NAID', 'NCBD', 'PIAD', 'PRID', 'PMSD'].includes(carrera)) {
          if (poolTaller === 'AULAS_TEC') targetPool = 'AULAS_TEC';
        }
      } else if (actividad === 'ACT') {
        targetPool = 'AULAS_TEC';
      } else {
        targetPool = 'AULAS_TEC';
      }
    }

    if (targetPool === targetPoolParam) {
      // Build row for Excel
      const row = {
        CARRERA: carrera,
        CURSO: curso,
        BLOQUE: bloque,
        ACTIVIDAD: actividad,
        HORAS: horas,
        S_INICIO: s_in,
        S_FIN: s_fin,
      };

      for (let w = 1; w <= 16; w++) {
        row[`S${w}`] = (w >= s_in && w <= s_fin) ? horas : 0;
      }
      auditRows.push(row);
    }
  });

  // Sort by Carrera and Bloque
  auditRows.sort((a, b) => {
    if (a.CARRERA !== b.CARRERA) return a.CARRERA.localeCompare(b.CARRERA);
    return a.BLOQUE.localeCompare(b.BLOQUE);
  });

  // Create sheet
  const ws = XLSX.utils.json_to_sheet(auditRows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Auditoria_" + targetPoolParam);
  
  // Download file
  XLSX.writeFile(wb, `Auditoria_${targetPoolParam}.xlsx`);
}
