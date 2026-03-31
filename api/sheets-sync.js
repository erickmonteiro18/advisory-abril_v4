// /api/sheets-sync.js — versão FINAL REAL (baseada na sua planilha)

export const config = { maxDuration: 30 };

const SHEET_ID = '1AFY4M75vhZpvN6oEs-t1XyOHDxqJcyqlJGybpP_SaeU';

// ═══════════════════════════════════
// CSV PARSER
// ═══════════════════════════════════
function parseCSV(text) {
  return text.split('\n').map(row => row.split(','));
}

// ═══════════════════════════════════
// FETCH
// ═══════════════════════════════════
async function fetchSheet(name) {
  const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(name)}&_t=${Date.now()}`;
  const res = await fetch(url, { headers: { 'Cache-Control': 'no-cache' } });
  if (!res.ok) return null;
  return parseCSV(await res.text());
}

// ═══════════════════════════════════
// HELPERS
// ═══════════════════════════════════
function toDate(v) {
  const d = new Date(v);
  return isNaN(d) ? null : d;
}

function num(v) {
  if (!v) return 0;
  const n = parseFloat(String(v).replace(/[^\d.-]/g, ''));
  return isNaN(n) ? 0 : n;
}

function isSameMonth(date) {
  const now = new Date();
  return date &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();
}

// ═══════════════════════════════════
// DETECTAR COLUNA DE DATA REAL
// ═══════════════════════════════════
function findDateColumn(rows) {
  for (let col = 0; col < 10; col++) {
    let valid = 0;

    for (let i = 0; i < rows.length; i++) {
      if (toDate(rows[i][col])) valid++;
    }

    if (valid > 5) return col;
  }
  return -1;
}

// ═══════════════════════════════════
// HANDLER
// ═══════════════════════════════════
export default async function handler(req, res) {

  try {
    const result = {
      vendas: {},
      leads: {},
      capacity: {},
      debug: {}
    };

    // ═══ VENDAS ═══
    const vendasRows = await fetchSheet('Acompanhamento de Vendas');

    const dateCol = findDateColumn(vendasRows);
    result.debug.dateColVendas = dateCol;

    if (dateCol === -1) {
      throw new Error("Não foi possível detectar coluna de DATA em vendas");
    }

    for (let row of vendasRows) {
      const date = toDate(row[dateCol]);
      if (!isSameMonth(date)) continue;

      const day = date.getDate();

      result.vendas[day] = {
        aum: num(row[13]),     // baseado na sua planilha real
        clientes: num(row[11]) // baseado na sua planilha real
      };
    }

    // ═══ LEADS ═══
    const leadsRows = await fetchSheet('Visão de Leads');

    const leadsDateCol = findDateColumn(leadsRows);
    result.debug.dateColLeads = leadsDateCol;

    for (let row of leadsRows) {
      const date = toDate(row[leadsDateCol]);
      if (!isSameMonth(date)) continue;

      const day = date.getDate();

      result.leads[day] = {
        aplicacao: num(row[7]),
        sessao: num(row[8]),
        leadmagnet: num(row[9]),
        mgm: num(row[10])
      };
    }

    return res.status(200).json({
      success: true,
      ...result
    });

  } catch (err) {
    return res.status(500).json({
      error: err.message
    });
  }
}