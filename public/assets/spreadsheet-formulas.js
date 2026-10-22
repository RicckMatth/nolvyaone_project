/* Nolvya spreadsheet formula evaluator — intentionally no eval/new Function.
 * Supported: cell/range references; +,-,*,/,comparisons; SUM/SOMA,
 * AVERAGE/MÉDIA, MIN, MAX, COUNT/CONT.NÚM, COUNTA, IF/SE, AND/E, OR/OU,
 * ROUND/ARRED, SUMIF/SOMASE, COUNTIF/CONT.SE.
 */
(function (root) {
  "use strict";
  const ALIASES = {
    SOMA:"SUM", MÉDIA:"AVERAGE", MEDIA:"AVERAGE", "CONT.NÚM":"COUNT",
    "CONT.NUM":"COUNT", SE:"IF", E:"AND", OU:"OR", ARRED:"ROUND",
    SOMASE:"SUMIF", "CONT.SE":"COUNTIF"
  };
  const cellRef = /^[A-Z]{1,2}[1-9][0-9]{0,3}$/;
  const tokenPattern = /\s*("(?:[^"]|"")*"|\d+(?:\.\d+)?|[A-Za-zÀ-ÿ_][A-Za-zÀ-ÿ_.0-9]*|>=|<=|<>|[()+*\/:,;=<>-])\s*/gy;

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
  function truthy(value) { return !!(typeof value === "string" ? value && value !== "0" : value); }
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
  function functionCall(name, args) {
    const op = ALIASES[name] || name;
    const all = flattened(args);
    const numbers = all.filter(v => v !== "" && v !== null && Number.isFinite(Number(v))).map(Number);
    switch (op) {
      case "SUM": return numbers.reduce((a,b)=>a+b,0);
      case "AVERAGE": return numbers.length ? numbers.reduce((a,b)=>a+b,0)/numbers.length : "#DIV/0!";
      case "MIN": return numbers.length ? Math.min(...numbers) : 0;
      case "MAX": return numbers.length ? Math.max(...numbers) : 0;
      case "COUNT": return numbers.length;
      case "COUNTA": return all.filter(v => v !== "" && v != null).length;
      case "IF": return truthy(args[0]) ? (args[1] ?? "") : (args[2] ?? "");
      case "AND": return all.every(truthy);
      case "OR": return all.some(truthy);
      case "ROUND": {
        const precision = numeric(args[1] ?? 0);
        if (!Number.isInteger(precision) || Math.abs(precision) > 12) throw Error("#VALUE!");
        const shift = 10 ** precision;
        return Math.round(numeric(args[0]) * shift) / shift;
      }
      case "SUMIF": {
        const range = Array.isArray(args[0]) ? flattened([args[0]]) : [args[0]];
        const sums = args.length > 2 ? flattened([args[2]]) : range;
        return range.reduce((total, v, i) => total + (criterionMatch(v,args[1]) && Number.isFinite(Number(sums[i])) && sums[i] !== "" ? Number(sums[i]) : 0),0);
      }
      case "COUNTIF": {
        const values = Array.isArray(args[0]) ? flattened([args[0]]) : [args[0]];
        return values.filter(v => criterionMatch(v,args[1])).length;
      }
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
        if (token[0] === '"') return token.slice(1,-1).replace(/""/g,'"');
        const identifier = token.toUpperCase();
        if (consume("(")) {
          const args = [];
          if (!consume(")")) {
            do { args.push(comparison()); } while (consume(",") || consume(";"));
            expect(")");
          }
          return functionCall(identifier,args);
        }
        if (identifier === "TRUE" || identifier === "VERDADEIRO") return true;
        if (identifier === "FALSE" || identifier === "FALSO") return false;
        if (!cellRef.test(identifier)) throw Error("#NAME?");
        if (consume(":")) {
          const end = String(tokens[position++] || "").toUpperCase();
          const p = cellParts(identifier), q = cellParts(end);
          const size = (Math.abs(q.row-p.row)+1) * (Math.abs(q.col-p.col)+1);
          if (size > 2000) throw Error("#LIMIT!");
          const out = [];
          for (let row=Math.min(p.row,q.row);row<=Math.max(p.row,q.row);row++)
            for (let col=Math.min(p.col,q.col);col<=Math.max(p.col,q.col);col++)
              out.push(getCell(colLabel(col)+row));
          return out;
        }
        return getCell(identifier);
      }
      function product() {
        let left = primary();
        while (peek()==="*" || peek()==="/") {
          const operator = tokens[position++], right = primary();
          if (operator === "/" && numeric(right) === 0) throw Error("#DIV/0!");
          left = operator==="*" ? numeric(left)*numeric(right) : numeric(left)/numeric(right);
        }
        return left;
      }
      function sum() {
        let left = product();
        while (peek()==="+" || peek()==="-") {
          const operator=tokens[position++],right=product();
          left = operator==="+" ? numeric(left)+numeric(right) : numeric(left)-numeric(right);
        }
        return left;
      }
      function comparison() {
        let left = sum();
        while (["=","<>",">","<",">=","<="].includes(peek())) {
          const operator=tokens[position++],right=sum();
          const a = left, b = right;
          switch(operator){
            case "=":left=a==b;break;
            case "<>":left=a!=b;break;
            case ">":left=a>b;break;
            case "<":left=a<b;break;
            case ">=":left=a>=b;break;
            case "<=":left=a<=b;break;
          }
        }
        return left;
      }
      const value = comparison();
      if (position !== tokens.length) throw Error("#ERROR!");
      return value;
    }
    try {
      const value=getCell(address);
      if (typeof value === "number" && !Number.isFinite(value)) return "#NUM!";
      return value;
    } catch (e) { return /^#/.test(e.message || "") ? e.message : "#ERROR!"; }
  }

  const api = Object.freeze({ calculate, colLabel, cellParts });
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.NolvyaFormulas = api;
})(typeof window !== "undefined" ? window : globalThis);
