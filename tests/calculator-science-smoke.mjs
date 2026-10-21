import assert from "node:assert/strict";
import { parseAndEvaluate, formatRational } from "../apps/calculator/expression-engine.js";
import { evaluateScienceTemplate, SCIENCE_TEMPLATES } from "../apps/calculator/science-formulas.js";

const numericValue = (source, options) => {
  const value = parseAndEvaluate(source, options).value;
  return Number(value.n) / Number(value.d);
};

const formulaIds = new Set();
for (const template of SCIENCE_TEMPLATES) {
  assert.equal(formulaIds.has(template.id), false, `公式 ID 重复：${template.id}`);
  formulaIds.add(template.id);
  const defaults = Object.fromEntries(template.fields.map((field) => [field.key, { value: field.defaultValue, unit: field.defaultUnit }]));
  const result = evaluateScienceTemplate(template.id, defaults);
  assert.ok(Number.isFinite(result.value), `${template.id} 默认值应可计算`);
  assert.ok(result.steps.length >= 2, `${template.id} 应展示计算过程`);
}

assert.equal(numericValue("-2^2"), -4);
assert.equal(numericValue("2^-2"), 0.25);
assert.equal(numericValue("2(3 + 4)"), 14);
assert.ok(Math.abs(numericValue("2π") - Math.PI * 2) < 1e-12);
assert.equal(numericValue("2e3"), 2000);
assert.equal(formatRational(parseAndEvaluate("1e-5").value, 8, false), "0.00001000");
assert.ok(Math.abs(numericValue("1,234.5e-3") - 1.2345) < 1e-12);
assert.ok(Math.abs(numericValue("sin(30)") - 0.5) < 1e-12);
assert.ok(Math.abs(numericValue("asin(0.5)") - 30) < 1e-10);
assert.ok(Math.abs(numericValue("asin(0.5)", { angleMode: "RAD" }) - Math.PI / 6) < 1e-12);
assert.ok(Math.abs(numericValue("sinh(1)") - Math.sinh(1)) < 1e-12);
assert.equal(numericValue("sqrt(81)"), 9);
assert.equal(numericValue("cbrt(-27)"), -3);
assert.equal(numericValue("abs(-3/2)"), 1.5);
assert.equal(numericValue("log2(32)"), 5);
assert.equal(numericValue("pow10(3)"), 1000);
assert.equal(numericValue("exp(0)"), 1);
assert.equal(numericValue("5!"), 120);
assert.throws(() => parseAndEvaluate("sqrt(-1)"), /负数不能/);
assert.throws(() => parseAndEvaluate("log(0)"), /必须大于 0/);
assert.throws(() => parseAndEvaluate("asin(2)"), /输入范围/);
assert.throws(() => parseAndEvaluate("tan(90)"), /未定义/);
assert.throws(() => parseAndEvaluate("1e1001"), /指数超出/);

const kinetic = evaluateScienceTemplate("kinetic-energy", {
  mass: { value: "2", unit: "kg" },
  speed: { value: "3", unit: "m/s" }
});
assert.equal(kinetic.value, 9);
assert.equal(kinetic.resultUnit, "J");
assert.match(kinetic.steps[1], /2 kg/);

const kineticConverted = evaluateScienceTemplate("kinetic-energy", {
  mass: { value: "2000", unit: "g" },
  speed: { value: "10.8", unit: "km/h" }
});
assert.ok(Math.abs(kineticConverted.value - 9) < 1e-12);

const concentration = evaluateScienceTemplate("molar-concentration", {
  amount: { value: "500", unit: "mmol" },
  volume: { value: "250", unit: "mL" }
});
assert.equal(concentration.value, 2);
assert.equal(concentration.resultUnit, "mol/L");

const parallax = evaluateScienceTemplate("parallax-distance", {
  parallax: { value: "100", unit: "mas" }
});
assert.equal(parallax.value, 10);
assert.equal(parallax.resultUnit, "pc");

const force = evaluateScienceTemplate("newtons-second-law", {
  mass: { value: "2", unit: "kg" },
  acceleration: { value: "300", unit: "cm/s²" }
});
assert.equal(force.value, 6);
assert.equal(force.resultUnit, "N");

const density = evaluateScienceTemplate("density", {
  mass: { value: "1000", unit: "g" },
  volume: { value: "1", unit: "L" }
});
assert.equal(density.value, 1000);
assert.equal(density.resultUnit, "kg/m³");

const power = evaluateScienceTemplate("electric-power", {
  voltage: { value: "12000", unit: "mV" },
  current: { value: "200", unit: "mA" }
});
assert.ok(Math.abs(power.value - 2.4) < 1e-12);
assert.equal(power.resultUnit, "W");

const resistance = evaluateScienceTemplate("ohms-law", {
  voltage: { value: "12", unit: "V" },
  current: { value: "2000", unit: "mA" }
});
assert.equal(resistance.value, 6);
assert.equal(resistance.resultUnit, "Ω");

const molarAmount = evaluateScienceTemplate("molar-amount", {
  mass: { value: "0.018", unit: "kg" },
  molarMass: { value: "18", unit: "g/mol" }
});
assert.equal(molarAmount.value, 1);
assert.equal(molarAmount.resultUnit, "mol");

const dilution = evaluateScienceTemplate("dilution", {
  initialConcentration: { value: "1000", unit: "mmol/L" },
  sampleVolume: { value: "100", unit: "mL" },
  finalVolume: { value: "500", unit: "mL" }
});
assert.equal(dilution.value, 0.2);
assert.equal(dilution.resultUnit, "mol/L");

assert.throws(() => evaluateScienceTemplate("molar-concentration", {
  amount: { value: "1", unit: "mol" },
  volume: { value: "0", unit: "L" }
}), /必须大于/);
assert.throws(() => evaluateScienceTemplate("parallax-distance", {
  parallax: { value: "", unit: "arcsec" }
}), /输入有效数字/);
assert.throws(() => evaluateScienceTemplate("ohms-law", {
  voltage: { value: "12", unit: "V" },
  current: { value: "0", unit: "A" }
}), /必须大于/);

console.log("科学公式与单位换算检查通过");
