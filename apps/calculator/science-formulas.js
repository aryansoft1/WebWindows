const numberText = (value) => new Intl.NumberFormat("zh-CN", {
  maximumSignificantDigits: 8,
  useGrouping: false
}).format(value);

export const SCIENCE_TEMPLATES = [
  {
    id: "kinetic-energy",
    domain: "物理",
    title: "动能",
    description: "质量与速度 → 能量",
    equation: "Eₖ = ½mv²",
    kind: "经典力学关系",
    version: "physics.kinetic-energy · v1.0",
    source: "基本关系式：Eₖ = ½mv²。关系式在经典力学条件下使用。",
    conditions: "适用于速度远低于光速的情形；输入量统一换算到 kg 与 m/s。",
    resultLabel: "动能 Eₖ",
    resultUnit: "J",
    fields: [
      { key: "mass", symbol: "m", label: "质量", baseUnit: "kg", defaultValue: "2", defaultUnit: "kg", min: 0, units: [{ id: "kg", label: "kg", factor: 1 }, { id: "g", label: "g", factor: 0.001 }] },
      { key: "speed", symbol: "v", label: "速度", baseUnit: "m/s", defaultValue: "3", defaultUnit: "m/s", min: 0, units: [{ id: "m/s", label: "m/s", factor: 1 }, { id: "km/h", label: "km/h", factor: 1 / 3.6 }] }
    ],
    calculate(values, entered) {
      const value = 0.5 * values.mass * values.speed ** 2;
      return {
        value,
        steps: [
          `Eₖ = ½ × ${numberText(entered.mass.value)} ${entered.mass.unit} × (${numberText(entered.speed.value)} ${entered.speed.unit})²`,
          `= ½ × ${numberText(values.mass)} kg × (${numberText(values.speed)} m/s)²`,
          `= ${numberText(value)} J`
        ]
      };
    }
  },
  {
    id: "mean-speed",
    domain: "物理",
    title: "平均速度",
    description: "路程与用时 → 平均速度",
    equation: "v̄ = s / t",
    kind: "定义关系",
    version: "physics.mean-speed · v1.0",
    source: "定义关系：平均速度等于路程除以用时。",
    conditions: "按输入路程与时间计算区间平均值；不描述瞬时速度变化。",
    resultLabel: "平均速度 v̄",
    resultUnit: "m/s",
    fields: [
      { key: "distance", symbol: "s", label: "路程", baseUnit: "m", defaultValue: "1500", defaultUnit: "m", min: 0, exclusiveMin: true, units: [{ id: "m", label: "m", factor: 1 }, { id: "km", label: "km", factor: 1000 }] },
      { key: "duration", symbol: "t", label: "用时", baseUnit: "s", defaultValue: "30", defaultUnit: "min", min: 0, exclusiveMin: true, units: [{ id: "s", label: "s", factor: 1 }, { id: "min", label: "min", factor: 60 }, { id: "h", label: "h", factor: 3600 }] }
    ],
    calculate(values, entered) {
      const value = values.distance / values.duration;
      return {
        value,
        steps: [
          `v̄ = ${numberText(entered.distance.value)} ${entered.distance.unit} ÷ ${numberText(entered.duration.value)} ${entered.duration.unit}`,
          `= ${numberText(values.distance)} m ÷ ${numberText(values.duration)} s`,
          `= ${numberText(value)} m/s`
        ]
      };
    }
  },
  {
    id: "molar-concentration",
    domain: "化学",
    title: "物质的量浓度",
    description: "物质的量与体积 → 浓度",
    equation: "c = n / V",
    kind: "定义关系",
    version: "chemistry.molar-concentration · v1.0",
    source: "浓度定义：c = n / V。",
    conditions: "按溶液的最终体积计算；不包含活度系数或非理想溶液修正。",
    resultLabel: "物质的量浓度 c",
    resultUnit: "mol/L",
    fields: [
      { key: "amount", symbol: "n", label: "物质的量", baseUnit: "mol", defaultValue: "0.5", defaultUnit: "mol", min: 0, units: [{ id: "mol", label: "mol", factor: 1 }, { id: "mmol", label: "mmol", factor: 0.001 }] },
      { key: "volume", symbol: "V", label: "溶液体积", baseUnit: "L", defaultValue: "250", defaultUnit: "mL", min: 0, exclusiveMin: true, units: [{ id: "L", label: "L", factor: 1 }, { id: "mL", label: "mL", factor: 0.001 }] }
    ],
    calculate(values, entered) {
      const value = values.amount / values.volume;
      return {
        value,
        steps: [
          `c = ${numberText(entered.amount.value)} ${entered.amount.unit} ÷ ${numberText(entered.volume.value)} ${entered.volume.unit}`,
          `= ${numberText(values.amount)} mol ÷ ${numberText(values.volume)} L`,
          `= ${numberText(value)} mol/L`
        ]
      };
    }
  },
  {
    id: "parallax-distance",
    domain: "天文学",
    title: "视差距离",
    description: "视差角 → 秒差距",
    equation: "d(pc) = 1 / p(″)",
    kind: "定义关系",
    version: "astronomy.parallax-distance · v1.0",
    source: "秒差距定义关系：视差为 1 角秒时，距离为 1 秒差距。",
    conditions: "只按正视差计算；未纳入观测误差和模型修正。",
    resultLabel: "距离 d",
    resultUnit: "pc",
    fields: [
      { key: "parallax", symbol: "p", label: "视差角", baseUnit: "arcsec", defaultValue: "0.1", defaultUnit: "arcsec", min: 0, exclusiveMin: true, units: [{ id: "arcsec", label: "arcsec", factor: 1 }, { id: "mas", label: "mas", factor: 0.001 }] }
    ],
    calculate(values, entered) {
      const value = 1 / values.parallax;
      return {
        value,
        steps: [
          `d = 1 ÷ ${numberText(entered.parallax.value)} ${entered.parallax.unit}`,
          `= 1 ÷ ${numberText(values.parallax)} arcsec`,
          `= ${numberText(value)} pc`
        ]
      };
    }
  },
  {
    id: "newtons-second-law",
    domain: "物理",
    title: "牛顿第二定律",
    description: "质量与加速度 → 合力",
    equation: "F = ma",
    kind: "经典力学关系",
    version: "physics.newtons-second-law · v1.0",
    source: "经典力学关系式：合力等于质量乘以加速度。",
    conditions: "按惯性参考系中的经典力学计算；不处理相对论效应或复杂约束系统。",
    resultLabel: "合力 F",
    resultUnit: "N",
    fields: [
      { key: "mass", symbol: "m", label: "质量", baseUnit: "kg", defaultValue: "2", defaultUnit: "kg", min: 0, units: [{ id: "kg", label: "kg", factor: 1 }, { id: "g", label: "g", factor: 0.001 }] },
      { key: "acceleration", symbol: "a", label: "加速度", baseUnit: "m/s²", defaultValue: "3", defaultUnit: "m/s²", units: [{ id: "m/s²", label: "m/s²", factor: 1 }, { id: "cm/s²", label: "cm/s²", factor: 0.01 }] }
    ],
    calculate(values, entered) {
      const value = values.mass * values.acceleration;
      return { value, steps: [
        `F = ${numberText(entered.mass.value)} ${entered.mass.unit} × ${numberText(entered.acceleration.value)} ${entered.acceleration.unit}`,
        `= ${numberText(values.mass)} kg × ${numberText(values.acceleration)} m/s²`,
        `= ${numberText(value)} N`
      ] };
    }
  },
  {
    id: "density",
    domain: "物理",
    title: "密度",
    description: "质量与体积 → 密度",
    equation: "ρ = m / V",
    kind: "定义关系",
    version: "physics.density · v1.0",
    source: "密度定义：ρ = m / V。",
    conditions: "使用输入物体的质量和体积；计算时换算为 kg 与 m³。",
    resultLabel: "密度 ρ",
    resultUnit: "kg/m³",
    fields: [
      { key: "mass", symbol: "m", label: "质量", baseUnit: "kg", defaultValue: "1", defaultUnit: "kg", min: 0, units: [{ id: "kg", label: "kg", factor: 1 }, { id: "g", label: "g", factor: 0.001 }] },
      { key: "volume", symbol: "V", label: "体积", baseUnit: "m³", defaultValue: "1", defaultUnit: "L", min: 0, exclusiveMin: true, units: [{ id: "m³", label: "m³", factor: 1 }, { id: "L", label: "L", factor: 0.001 }, { id: "mL", label: "mL", factor: 0.000001 }, { id: "cm³", label: "cm³", factor: 0.000001 }] }
    ],
    calculate(values, entered) {
      const value = values.mass / values.volume;
      return { value, steps: [
        `ρ = ${numberText(entered.mass.value)} ${entered.mass.unit} ÷ ${numberText(entered.volume.value)} ${entered.volume.unit}`,
        `= ${numberText(values.mass)} kg ÷ ${numberText(values.volume)} m³`,
        `= ${numberText(value)} kg/m³`
      ] };
    }
  },
  {
    id: "electric-power",
    domain: "物理",
    title: "电功率",
    description: "电压与电流 → 功率",
    equation: "P = UI",
    kind: "直流关系",
    version: "physics.electric-power · v1.0",
    source: "直流电功率关系式：P = UI。",
    conditions: "适用于直流负载；交流电路需另外考虑有效值与功率因数。",
    resultLabel: "电功率 P",
    resultUnit: "W",
    fields: [
      { key: "voltage", symbol: "U", label: "电压", baseUnit: "V", defaultValue: "12", defaultUnit: "V", min: 0, units: [{ id: "V", label: "V", factor: 1 }, { id: "mV", label: "mV", factor: 0.001 }] },
      { key: "current", symbol: "I", label: "电流", baseUnit: "A", defaultValue: "2", defaultUnit: "A", min: 0, units: [{ id: "A", label: "A", factor: 1 }, { id: "mA", label: "mA", factor: 0.001 }] }
    ],
    calculate(values, entered) {
      const value = values.voltage * values.current;
      return { value, steps: [
        `P = ${numberText(entered.voltage.value)} ${entered.voltage.unit} × ${numberText(entered.current.value)} ${entered.current.unit}`,
        `= ${numberText(values.voltage)} V × ${numberText(values.current)} A`,
        `= ${numberText(value)} W`
      ] };
    }
  },
  {
    id: "ohms-law",
    domain: "物理",
    title: "欧姆定律",
    description: "电压与电流 → 电阻",
    equation: "R = U / I",
    kind: "直流关系",
    version: "physics.ohms-law · v1.0",
    source: "欧姆定律形式：R = U / I。",
    conditions: "适用于满足欧姆关系的元件工作点；电流必须大于 0。",
    resultLabel: "电阻 R",
    resultUnit: "Ω",
    fields: [
      { key: "voltage", symbol: "U", label: "电压", baseUnit: "V", defaultValue: "12", defaultUnit: "V", min: 0, units: [{ id: "V", label: "V", factor: 1 }, { id: "mV", label: "mV", factor: 0.001 }] },
      { key: "current", symbol: "I", label: "电流", baseUnit: "A", defaultValue: "2", defaultUnit: "A", min: 0, exclusiveMin: true, units: [{ id: "A", label: "A", factor: 1 }, { id: "mA", label: "mA", factor: 0.001 }] }
    ],
    calculate(values, entered) {
      const value = values.voltage / values.current;
      return { value, steps: [
        `R = ${numberText(entered.voltage.value)} ${entered.voltage.unit} ÷ ${numberText(entered.current.value)} ${entered.current.unit}`,
        `= ${numberText(values.voltage)} V ÷ ${numberText(values.current)} A`,
        `= ${numberText(value)} Ω`
      ] };
    }
  },
  {
    id: "molar-amount",
    domain: "化学",
    title: "物质的量",
    description: "质量与摩尔质量 → 物质的量",
    equation: "n = m / M",
    kind: "定义关系",
    version: "chemistry.molar-amount · v1.0",
    source: "物质的量关系式：n = m / M。",
    conditions: "摩尔质量由使用者按所选物质及其组成提供；不内置原子量表。",
    resultLabel: "物质的量 n",
    resultUnit: "mol",
    fields: [
      { key: "mass", symbol: "m", label: "质量", baseUnit: "g", defaultValue: "18", defaultUnit: "g", min: 0, units: [{ id: "g", label: "g", factor: 1 }, { id: "kg", label: "kg", factor: 1000 }] },
      { key: "molarMass", symbol: "M", label: "摩尔质量", baseUnit: "g/mol", defaultValue: "18", defaultUnit: "g/mol", min: 0, exclusiveMin: true, units: [{ id: "g/mol", label: "g/mol", factor: 1 }, { id: "kg/mol", label: "kg/mol", factor: 1000 }] }
    ],
    calculate(values, entered) {
      const value = values.mass / values.molarMass;
      return { value, steps: [
        `n = ${numberText(entered.mass.value)} ${entered.mass.unit} ÷ ${numberText(entered.molarMass.value)} ${entered.molarMass.unit}`,
        `= ${numberText(values.mass)} g ÷ ${numberText(values.molarMass)} g/mol`,
        `= ${numberText(value)} mol`
      ] };
    }
  },
  {
    id: "dilution",
    domain: "化学",
    title: "稀释后浓度",
    description: "原液浓度与取样、最终体积 → 新浓度",
    equation: "c₂ = c₁V₁ / V₂",
    kind: "稀释关系",
    version: "chemistry.dilution · v1.0",
    source: "稀释关系：溶质的量守恒，c₁V₁ = c₂V₂。",
    conditions: "输入的是稀释后的最终总体积；假设混合过程中溶质的量不变。",
    resultLabel: "稀释后浓度 c₂",
    resultUnit: "mol/L",
    fields: [
      { key: "initialConcentration", symbol: "c₁", label: "原液浓度", baseUnit: "mol/L", defaultValue: "1", defaultUnit: "mol/L", min: 0, units: [{ id: "mol/L", label: "mol/L", factor: 1 }, { id: "mmol/L", label: "mmol/L", factor: 0.001 }] },
      { key: "sampleVolume", symbol: "V₁", label: "取用原液体积", baseUnit: "L", defaultValue: "100", defaultUnit: "mL", min: 0, exclusiveMin: true, units: [{ id: "L", label: "L", factor: 1 }, { id: "mL", label: "mL", factor: 0.001 }] },
      { key: "finalVolume", symbol: "V₂", label: "稀释后总体积", baseUnit: "L", defaultValue: "500", defaultUnit: "mL", min: 0, exclusiveMin: true, units: [{ id: "L", label: "L", factor: 1 }, { id: "mL", label: "mL", factor: 0.001 }] }
    ],
    calculate(values, entered) {
      const value = values.initialConcentration * values.sampleVolume / values.finalVolume;
      return { value, steps: [
        `c₂ = ${numberText(entered.initialConcentration.value)} ${entered.initialConcentration.unit} × ${numberText(entered.sampleVolume.value)} ${entered.sampleVolume.unit} ÷ ${numberText(entered.finalVolume.value)} ${entered.finalVolume.unit}`,
        `= ${numberText(values.initialConcentration)} mol/L × ${numberText(values.sampleVolume)} L ÷ ${numberText(values.finalVolume)} L`,
        `= ${numberText(value)} mol/L`
      ] };
    }
  }
];

export function evaluateScienceTemplate(templateId, entries) {
  const template = SCIENCE_TEMPLATES.find((item) => item.id === templateId);
  if (!template) throw new Error("找不到这个公式模板。");

  const values = {};
  const entered = {};
  for (const field of template.fields) {
    const entry = entries?.[field.key] || {};
    if (entry.value == null || String(entry.value).trim() === "") throw new Error(`请为“${field.label}”输入有效数字。`);
    const value = Number(entry.value);
    if (!Number.isFinite(value)) throw new Error(`请为“${field.label}”输入有效数字。`);

    const unit = field.units.find((item) => item.id === entry.unit);
    if (!unit) throw new Error(`请选择“${field.label}”的单位。`);
    const baseValue = value * unit.factor;
    if (!Number.isFinite(baseValue)) throw new Error(`“${field.label}”超出可计算范围。`);
    if (field.min != null && (field.exclusiveMin ? baseValue <= field.min : baseValue < field.min)) {
      throw new Error(field.exclusiveMin ? `“${field.label}”必须大于 ${field.min}。` : `“${field.label}”不能小于 ${field.min}。`);
    }

    values[field.key] = baseValue;
    entered[field.key] = { value, unit: unit.label };
  }

  const calculation = template.calculate(values, entered);
  if (!Number.isFinite(calculation.value)) throw new Error("结果超出可计算范围。");
  return { template, ...calculation, resultUnit: template.resultUnit };
}
