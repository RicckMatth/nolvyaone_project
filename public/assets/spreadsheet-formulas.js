/* Nolvya spreadsheet formula evaluator — intentionally no eval/new Function.
 * Supports standard English & Portuguese (PT-BR) formulas, cell/range references,
 * arithmetic (+,-,*,/,^), string concatenation (&), comparisons, and ';' or ',' separators.
 */
(function (root) {
  "use strict";
  const ALIASES = Object.assign(Object.create(null), {
    // Matemática e Estatística
    SOMA: "SUM",
    "MÉDIA": "AVERAGE",
    MEDIA: "AVERAGE",
    "MÉDIA.SE": "AVERAGEIF",
    "MEDIA.SE": "AVERAGEIF",
    "MÍNIMO": "MIN",
    MINIMO: "MIN",
    "MÍN": "MIN",
    "MÁXIMO": "MAX",
    MAXIMO: "MAX",
    "MÁX": "MAX",
    "CONT.NÚM": "COUNT",
    "CONT.NUM": "COUNT",
    "CONT.VALORES": "COUNTA",
    "CONTAR.VAZIO": "COUNTBLANK",
    "CONT.SE": "COUNTIF",
    "CONT.SES": "COUNTIFS",
    SOMASE: "SUMIF",
    SOMASES: "SUMIFS",
    ARRED: "ROUND",
    "ARREDONDAR.PARA.CIMA": "ROUNDUP",
    "ARREDONDAR.PARA.BAIXO": "ROUNDDOWN",
    TRUNCAR: "TRUNC",
    RAIZ: "SQRT",
    "POTÊNCIA": "POWER",
    POTENCIA: "POWER",
    MULT: "PRODUCT",
    MED: "MEDIAN",
    MAIOR: "LARGE",
    MENOR: "SMALL",
    "ALEATÓRIO": "RAND",
    ALEATORIO: "RAND",
    "ALEATÓRIOENTRE": "RANDBETWEEN",
    ALEATORIOENTRE: "RANDBETWEEN",
    // Lógica
    SE: "IF",
    SES: "IFS",
    SEERRO: "IFERROR",
    E: "AND",
    OU: "OR",
    "NÃO": "NOT",
    NAO: "NOT",
    // Texto
    CONCATENAR: "CONCAT",
    ARRUMAR: "TRIM",
    "MAIÚSCULA": "UPPER",
    MAIUSCULA: "UPPER",
    "MINÚSCULA": "LOWER",
    MINUSCULA: "LOWER",
    "PRI.MAIÚSCULA": "PROPER",
    "PRI.MAIUSCULA": "PROPER",
    "NÚM.CARACT": "LEN",
    "NUM.CARACT": "LEN",
    ESQUERDA: "LEFT",
    DIREITA: "RIGHT",
    "EXT.TEXTO": "MID",
    LOCALIZAR: "FIND",
    PROCURAR: "SEARCH",
    SUBSTITUIR: "SUBSTITUTE",
    VALOR: "VALUE",
    // Data e Hora
    HOJE: "TODAY",
    AGORA: "NOW",
    DATA: "DATE",
    ANO: "YEAR",
    "MÊS": "MONTH",
    MES: "MONTH",
    DIA: "DAY",
    "DIA.DA.SEMANA": "WEEKDAY",
    HORA: "HOUR",
    MINUTO: "MINUTE",
    SEGUNDO: "SECOND",
    // Pesquisa e Referência
    PROCV: "VLOOKUP",
    PROCH: "HLOOKUP",
    CORRESP: "MATCH",
    "ÍNDICE": "INDEX",
    INDICE: "INDEX",
    ESCOLHER: "CHOOSE",
    LINS: "ROWS",
    COLS: "COLUMNS",
    // Informação
    "ÉCÉL.VAZIA": "ISBLANK",
    "ECEL.VAZIA": "ISBLANK",
    "ÉNÚM": "ISNUMBER",
    ENUM: "ISNUMBER",
    "ÉTEXTO": "ISTEXT",
    ETEXTO: "ISTEXT",
    "ÉERROS": "ISERROR",
    EERROS: "ISERROR",
    "ÉLÓGICO": "ISLOGICAL",
    ELOGICO: "ISLOGICAL"
  });

  const cellRef = /^[A-Z]{1,2}[1-9][0-9]{0,3}$/;
  const tokenPattern = /\s*("(?:[^"]|"")*"|\d+(?:\.\d+)?|[A-Za-zÀ-ÿ_][A-Za-zÀ-ÿ_.0-9]*|>=|<=|<>|[()+*\/^&:,;=<>-])\s*/gy;

  function colNumber(s) {
    return [...s].reduce((sum, letter) => sum * 26 + letter.charCodeAt(0) - 64, 0);
  }
  function cellParts(s) {
    const m = /^([A-Z]{1,2})([1-9][0-9]{0,3})$/.exec(s);
    if (!m) throw Error("#REF!");
    return { col: colNumber(m[1]), row: Number(m[2]) };
  }
  function colLabel(n) {
    let result = "";
    while (n > 0) { n--; result = String.fromCharCode(65 + n % 26) + result; n = Math.floor(n / 26); }
    return result;
  }
  function numeric(value) {
    if (typeof value === "number") return value;
    if (typeof value === "boolean") return Number(value);
    if (value === "" || value == null) return 0;
    const n = Number(value);
    if (!Number.isFinite(n)) throw Error("#VALUE!");
    return n;
  }
  function flattened(args) { return args.flat(Infinity); }
  function toMatrix(arg) {
    if (!Array.isArray(arg)) return [[arg]];
    if (!arg.length) return [[]];
    return Array.isArray(arg[0]) ? arg : [arg];
  }
  function truthy(value) { return !!(typeof value === "string" ? value && value !== "0" : value); }
  function isNum(v) { return v !== "" && v !== null && typeof v !== "boolean" && Number.isFinite(Number(v)); }

  function criterionMatch(value, criterion) {
    const raw = String(criterion ?? "");
    const m = /^(>=|<=|<>|>|<|=)(.*)$/.exec(raw);
    const op = m ? m[1] : "=";
    const wanted = m ? m[2] : raw;
    const a = String(value ?? ""), b = wanted;
    const isNumber = a.trim() !== "" && b.trim() !== "" && Number.isFinite(Number(a)) && Number.isFinite(Number(b));
    const left = isNumber ? Number(a) : a.toLowerCase();
    const right = isNumber ? Number(b) : b.toLowerCase();
    switch (op) {
      case "=": return left === right;
      case "<>": return left !== right;
      case ">": return left > right;
      case "<": return left < right;
      case ">=": return left >= right;
      case "<=": return left <= right;
      default: return false;
    }
  }

  function parseDateVal(v) {
    if (v instanceof Date) return v;
    if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}/.test(v)) return new Date(v.slice(0, 10) + "T12:00:00");
    if (typeof v === "string" && /^\d{2}\/\d{2}\/\d{4}$/.test(v)) {
      const [d, m, y] = v.split("/");
      return new Date(`${y}-${m}-${d}T12:00:00`);
    }
    const d = new Date(v);
    if (Number.isNaN(+d)) throw Error("#VALUE!");
    return d;
  }

  function functionCall(name, args) {
    const op = ALIASES[name] || name;
    const all = flattened(args);
    const numbers = all.filter(isNum).map(Number);

    switch (op) {
      // Matemática e Estatística
      case "SUM": return numbers.reduce((a, b) => a + b, 0);
      case "PRODUCT": return numbers.length ? numbers.reduce((a, b) => a * b, 1) : 0;
      case "AVERAGE": return numbers.length ? numbers.reduce((a, b) => a + b, 0) / numbers.length : "#DIV/0!";
      case "MEDIAN": {
        if (!numbers.length) return "#NUM!";
        const s = numbers.slice().sort((a, b) => a - b);
        const mid = Math.floor(s.length / 2);
        return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
      }
      case "MIN": return numbers.length ? Math.min(...numbers) : 0;
      case "MAX": return numbers.length ? Math.max(...numbers) : 0;
      case "LARGE": {
        const k = Math.trunc(numeric(args[1]));
        const arr = flattened([args[0]]).filter(isNum).map(Number).sort((a, b) => b - a);
        if (k < 1 || k > arr.length) return "#NUM!";
        return arr[k - 1];
      }
      case "SMALL": {
        const k = Math.trunc(numeric(args[1]));
        const arr = flattened([args[0]]).filter(isNum).map(Number).sort((a, b) => a - b);
        if (k < 1 || k > arr.length) return "#NUM!";
        return arr[k - 1];
      }
      case "COUNT": return numbers.length;
      case "COUNTA": return all.filter(v => v !== "" && v != null).length;
      case "COUNTBLANK": return all.filter(v => v === "" || v == null).length;
      case "ABS": return Math.abs(numeric(args[0]));
      case "INT": return Math.floor(numeric(args[0]));
      case "TRUNC": {
        const n = numeric(args[0]), p = Math.trunc(numeric(args[1] ?? 0));
        const f = 10 ** p;
        return Math.trunc(n * f) / f;
      }
      case "SQRT": {
        const n = numeric(args[0]);
        if (n < 0) return "#NUM!";
        return Math.sqrt(n);
      }
      case "POWER": return numeric(args[0]) ** numeric(args[1]);
      case "MOD": {
        const d = numeric(args[1]);
        if (d === 0) return "#DIV/0!";
        const n = numeric(args[0]);
        return n - d * Math.floor(n / d);
      }
      case "PI": return Math.PI;
      case "EXP": return Math.exp(numeric(args[0]));
      case "LN": { const n = numeric(args[0]); return n > 0 ? Math.log(n) : "#NUM!"; }
      case "LOG10": { const n = numeric(args[0]); return n > 0 ? Math.log10(n) : "#NUM!"; }
      case "LOG": {
        const n = numeric(args[0]), b = numeric(args[1] ?? 10);
        return n > 0 && b > 0 && b !== 1 ? Math.log(n) / Math.log(b) : "#NUM!";
      }
      case "RAND": return Math.random();
      case "RANDBETWEEN": {
        const lo = Math.ceil(numeric(args[0])), hi = Math.floor(numeric(args[1]));
        if (lo > hi) return "#NUM!";
        return Math.floor(Math.random() * (hi - lo + 1)) + lo;
      }
      case "ROUND": {
        const precision = numeric(args[1] ?? 0);
        if (!Number.isInteger(precision) || Math.abs(precision) > 12) throw Error("#VALUE!");
        const shift = 10 ** precision;
        return Math.round(numeric(args[0]) * shift) / shift;
      }
      case "ROUNDUP": {
        const n = numeric(args[0]), p = Math.trunc(numeric(args[1] ?? 0)), s = 10 ** p;
        return (n >= 0 ? Math.ceil(n * s) : Math.floor(n * s)) / s;
      }
      case "ROUNDDOWN": {
        const n = numeric(args[0]), p = Math.trunc(numeric(args[1] ?? 0)), s = 10 ** p;
        return Math.trunc(n * s) / s;
      }
      case "SUMIF": {
        const range = Array.isArray(args[0]) ? flattened([args[0]]) : [args[0]];
        const sums = args.length > 2 ? flattened([args[2]]) : range;
        return range.reduce((total, v, i) => total + (criterionMatch(v, args[1]) && isNum(sums[i]) ? Number(sums[i]) : 0), 0);
      }
      case "AVERAGEIF": {
        const range = Array.isArray(args[0]) ? flattened([args[0]]) : [args[0]];
        const vals = args.length > 2 ? flattened([args[2]]) : range;
        let sum = 0, cnt = 0;
        range.forEach((v, i) => { if (criterionMatch(v, args[1]) && isNum(vals[i])) { sum += Number(vals[i]); cnt++; } });
        return cnt ? sum / cnt : "#DIV/0!";
      }
      case "COUNTIF": {
        const values = Array.isArray(args[0]) ? flattened([args[0]]) : [args[0]];
        return values.filter(v => criterionMatch(v, args[1])).length;
      }
      case "SUMIFS": {
        const sums = flattened([args[0]]);
        let total = 0;
        for (let i = 0; i < sums.length; i++) {
          let ok = true;
          for (let j = 1; j + 1 < args.length; j += 2) {
            const cr = flattened([args[j]]);
            if (!criterionMatch(cr[i], args[j + 1])) { ok = false; break; }
          }
          if (ok && isNum(sums[i])) total += Number(sums[i]);
        }
        return total;
      }
      case "COUNTIFS": {
        const first = flattened([args[0]]);
        let cnt = 0;
        for (let i = 0; i < first.length; i++) {
          let ok = true;
          for (let j = 0; j + 1 < args.length; j += 2) {
            const cr = flattened([args[j]]);
            if (!criterionMatch(cr[i], args[j + 1])) { ok = false; break; }
          }
          if (ok) cnt++;
        }
        return cnt;
      }

      // Lógica
      case "IF": return truthy(args[0]) ? (args[1] ?? "") : (args[2] ?? "");
      case "IFS": {
        for (let i = 0; i + 1 < args.length; i += 2) {
          if (truthy(args[i])) return args[i + 1];
        }
        return "#N/A";
      }
      case "IFERROR": {
        const v = args[0];
        return (typeof v === "string" && v.startsWith("#")) ? (args[1] ?? "") : v;
      }
      case "AND": return all.every(truthy);
      case "OR": return all.some(truthy);
      case "NOT": return !truthy(args[0]);
      case "XOR": return all.filter(truthy).length % 2 === 1;

      // Texto
      case "CONCAT": return all.map(v => v == null ? "" : String(v)).join("");
      case "TRIM": return String(args[0] ?? "").trim().replace(/\s+/g, " ");
      case "UPPER": return String(args[0] ?? "").toUpperCase();
      case "LOWER": return String(args[0] ?? "").toLowerCase();
      case "PROPER": return String(args[0] ?? "").toLowerCase().replace(/(^|\s)\S/g, c => c.toUpperCase());
      case "LEN": return String(args[0] ?? "").length;
      case "LEFT": return String(args[0] ?? "").slice(0, Math.max(0, Math.trunc(numeric(args[1] ?? 1))));
      case "RIGHT": {
        const s = String(args[0] ?? ""), n = Math.max(0, Math.trunc(numeric(args[1] ?? 1)));
        return n === 0 ? "" : s.slice(-n);
      }
      case "MID": {
        const s = String(args[0] ?? ""), start = Math.max(1, Math.trunc(numeric(args[1]))) - 1, len = Math.max(0, Math.trunc(numeric(args[2])));
        return s.slice(start, start + len);
      }
      case "FIND": {
        const needle = String(args[0] ?? ""), hay = String(args[1] ?? ""), start = Math.max(1, Math.trunc(numeric(args[2] ?? 1))) - 1;
        const idx = hay.indexOf(needle, start);
        return idx < 0 ? "#VALUE!" : idx + 1;
      }
      case "SEARCH": {
        const needle = String(args[0] ?? "").toLowerCase(), hay = String(args[1] ?? "").toLowerCase(), start = Math.max(1, Math.trunc(numeric(args[2] ?? 1))) - 1;
        const idx = hay.indexOf(needle, start);
        return idx < 0 ? "#VALUE!" : idx + 1;
      }
      case "SUBSTITUTE": {
        const s = String(args[0] ?? ""), oldStr = String(args[1] ?? ""), newStr = String(args[2] ?? "");
        if (!oldStr) return s;
        return s.split(oldStr).join(newStr);
      }
      case "REPT": return String(args[0] ?? "").repeat(Math.max(0, Math.min(500, Math.trunc(numeric(args[1])))));
      case "VALUE": return numeric(String(args[0] ?? "").replace(",", "."));
      case "TEXT": return String(args[0] ?? "");

      // Data e Hora
      case "TODAY": {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      }
      case "NOW": {
        const d = new Date();
        return d.toLocaleString("pt-BR");
      }
      case "DATE": {
        const y = Math.trunc(numeric(args[0])), m = Math.trunc(numeric(args[1])), day = Math.trunc(numeric(args[2]));
        const d = new Date(y, m - 1, day, 12, 0, 0);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      }
      case "YEAR": return parseDateVal(args[0]).getFullYear();
      case "MONTH": return parseDateVal(args[0]).getMonth() + 1;
      case "DAY": return parseDateVal(args[0]).getDate();
      case "WEEKDAY": return parseDateVal(args[0]).getDay() + 1;
      case "HOUR": return parseDateVal(args[0]).getHours();
      case "MINUTE": return parseDateVal(args[0]).getMinutes();
      case "SECOND": return parseDateVal(args[0]).getSeconds();

      // Pesquisa e Referência
      case "VLOOKUP": {
        const key = args[0], mat = toMatrix(args[1]), colIdx = Math.trunc(numeric(args[2]));
        const exact = args[3] === undefined ? true : !truthy(args[3]);
        if (colIdx < 1 || colIdx > (mat[0]?.length || 0)) return "#REF!";
        for (const row of mat) {
          if (exact ? String(row[0] ?? "").toLowerCase() === String(key ?? "").toLowerCase() : row[0] == key) {
            return row[colIdx - 1] ?? "";
          }
        }
        return "#N/A";
      }
      case "HLOOKUP": {
        const key = args[0], mat = toMatrix(args[1]), rowIdx = Math.trunc(numeric(args[2]));
        if (rowIdx < 1 || rowIdx > mat.length) return "#REF!";
        const firstRow = mat[0] || [];
        for (let c = 0; c < firstRow.length; c++) {
          if (String(firstRow[c] ?? "").toLowerCase() === String(key ?? "").toLowerCase()) {
            return mat[rowIdx - 1][c] ?? "";
          }
        }
        return "#N/A";
      }
      case "MATCH": {
        const key = args[0], arr = flattened([args[1]]);
        const idx = arr.findIndex(v => String(v ?? "").toLowerCase() === String(key ?? "").toLowerCase());
        return idx < 0 ? "#N/A" : idx + 1;
      }
      case "INDEX": {
        const mat = toMatrix(args[0]), r = Math.trunc(numeric(args[1])), c = Math.trunc(numeric(args[2] ?? 1));
        if (r < 1 || r > mat.length || c < 1 || c > (mat[0]?.length || 0)) return "#REF!";
        return mat[r - 1][c - 1] ?? "";
      }
      case "CHOOSE": {
        const idx = Math.trunc(numeric(args[0]));
        if (idx < 1 || idx >= args.length) return "#VALUE!";
        return args[idx];
      }
      case "ROWS": return toMatrix(args[0]).length;
      case "COLUMNS": return toMatrix(args[0])[0]?.length || 0;

      // Informação
      case "ISBLANK": return args[0] === "" || args[0] == null;
      case "ISNUMBER": return isNum(args[0]);
      case "ISTEXT": return typeof args[0] === "string" && args[0] !== "" && !args[0].startsWith("#");
      case "ISERROR": return typeof args[0] === "string" && args[0].startsWith("#");
      case "ISLOGICAL": return typeof args[0] === "boolean";

      default: throw Error("#NAME?");
    }
  }

  function calculate(cells, address, options = {}) {
    const visit = new Set(), budget = { steps: 0, max: options.maxSteps || 3000 };
    const getCell = (ref) => {
      if (++budget.steps > budget.max) throw Error("#LIMIT!");
      const key = ref.toUpperCase();
      if (!cellRef.test(key)) throw Error("#REF!");
      if (visit.has(key)) throw Error("#CIRC!");
      const raw = String((cells || {})[key] ?? "");
      if (!raw.startsWith("=")) return raw === "" ? "" : (Number.isFinite(Number(raw)) ? Number(raw) : raw);
      visit.add(key);
      try { return parse(raw.slice(1)); } finally { visit.delete(key); }
    };
    function parse(source) {
      const tokens = [], trimmed = source.trim();
      tokenPattern.lastIndex = 0;
      let offset = 0;
      while (offset < trimmed.length) {
        tokenPattern.lastIndex = offset;
        const m = tokenPattern.exec(trimmed);
        if (!m || m.index !== offset) throw Error("#ERROR!");
        tokens.push(m[1]);
        offset = tokenPattern.lastIndex;
        if (tokens.length > 1000) throw Error("#LIMIT!");
      }
      let position = 0;
      const peek = () => tokens[position];
      const consume = (token) => { if (peek() === token) { position++; return true; } return false; };
      const expect = token => { if (!consume(token)) throw Error("#ERROR!"); };
      function primary() {
        if (++budget.steps > budget.max) throw Error("#LIMIT!");
        if (consume("(")) { const v = comparison(); expect(")"); return v; }
        if (consume("-")) return -numeric(primary());
        if (consume("+")) return numeric(primary());
        const token = tokens[position++];
        if (token === undefined) throw Error("#ERROR!");
        if (/^\d/.test(token)) return Number(token);
        if (token[0] === '"') return token.slice(1, -1).replace(/""/g, '"');
        const identifier = token.toUpperCase();
        if (consume("(")) {
          const args = [];
          if (!consume(")")) {
            do { args.push(comparison()); } while (consume(",") || consume(";"));
            expect(")");
          }
          return functionCall(identifier, args);
        }
        if (identifier === "TRUE" || identifier === "VERDADEIRO") return true;
        if (identifier === "FALSE" || identifier === "FALSO") return false;
        if (!cellRef.test(identifier)) throw Error("#NAME?");
        if (consume(":")) {
          const end = String(tokens[position++] || "").toUpperCase();
          const p = cellParts(identifier), q = cellParts(end);
          const size = (Math.abs(q.row - p.row) + 1) * (Math.abs(q.col - p.col) + 1);
          if (size > 2000) throw Error("#LIMIT!");
          const out = [];
          for (let row = Math.min(p.row, q.row); row <= Math.max(p.row, q.row); row++) {
            const r = [];
            for (let col = Math.min(p.col, q.col); col <= Math.max(p.col, q.col); col++) {
              r.push(getCell(colLabel(col) + row));
            }
            out.push(r);
          }
          return out;
        }
        return getCell(identifier);
      }
      function power() {
        let left = primary();
        while (consume("^")) {
          const right = primary();
          left = numeric(left) ** numeric(right);
        }
        return left;
      }
      function product() {
        let left = power();
        while (peek() === "*" || peek() === "/") {
          const operator = tokens[position++], right = power();
          if (operator === "/" && numeric(right) === 0) throw Error("#DIV/0!");
          left = operator === "*" ? numeric(left) * numeric(right) : numeric(left) / numeric(right);
        }
        return left;
      }
      function sum() {
        let left = product();
        while (peek() === "+" || peek() === "-") {
          const operator = tokens[position++], right = product();
          left = operator === "+" ? numeric(left) + numeric(right) : numeric(left) - numeric(right);
        }
        return left;
      }
      function concat() {
        let left = sum();
        while (consume("&")) {
          const right = sum();
          left = String(left ?? "") + String(right ?? "");
        }
        return left;
      }
      function comparison() {
        let left = concat();
        while (["=", "<>", ">", "<", ">=", "<="].includes(peek())) {
          const operator = tokens[position++], right = concat();
          const a = left, b = right;
          switch (operator) {
            case "=": left = a == b; break;
            case "<>": left = a != b; break;
            case ">": left = a > b; break;
            case "<": left = a < b; break;
            case ">=": left = a >= b; break;
            case "<=": left = a <= b; break;
          }
        }
        return left;
      }
      const value = comparison();
      if (position !== tokens.length) throw Error("#ERROR!");
      return value;
    }
    try {
      const value = getCell(address);
      if (typeof value === "number" && !Number.isFinite(value)) return "#NUM!";
      return value;
    } catch (e) { return /^#/.test(e.message || "") ? e.message : "#ERROR!"; }
  }

  const api = Object.freeze({ calculate, colLabel, cellParts, ALIASES });
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.NolvyaFormulas = api;
})(typeof window !== "undefined" ? window : globalThis);
