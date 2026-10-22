const assert = require("node:assert/strict");
const formulas = require("../public/assets/spreadsheet-formulas.js");
const cells = {
  A1:"10", A2:"20", A3:"15", B1:"=SOMA(A1:A3)",
  B2:"=AVERAGE(A1:A3)", B3:"=IF(A1>5;100;0)",
  C1:"=ROUND(10/3;2)", C2:"=SUMIF(A1:A3;\">10\")",
  C3:"=COUNTIF(A1:A3;\">=15\")",
  D1:"=1/0", D2:"=D3+1", D3:"=D2+1", E1:"=unknown(1)",
  E2:"=window.alert(1)"
};
const calc = (ref)=>formulas.calculate(cells,ref);
assert.equal(calc("B1"),45);
assert.equal(calc("B2"),15);
assert.equal(calc("B3"),100);
assert.equal(calc("C1"),3.33);
assert.equal(calc("C2"),35);
assert.equal(calc("C3"),2);
assert.equal(calc("D1"),"#DIV/0!");
assert.equal(calc("D2"),"#CIRC!");
assert.equal(calc("E1"),"#NAME?");
assert.equal(calc("E2"),"#NAME?");
assert.equal(formulas.calculate({A1:"=SUM(A1:A1)"},"A1"),"#CIRC!");
assert.equal(formulas.calculate({A1:"=SUM(A1:A3000)"},"A1"),"#LIMIT!");
assert.equal(formulas.calculate({A1:"=__proto__.constructor(1)"},"A1"),"#NAME?");
console.log("Spreadsheet formula tests passed");
