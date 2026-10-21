const OPERATOR_CHARS = new Map([
  ["+", "+"], ["−", "-"], ["-", "-"], ["×", "*"], ["*", "*"], ["÷", "/"], ["/", "/"], ["^", "^"]
]);

function gcd(left, right) {
  let a = left < 0n ? -left : left;
  let b = right < 0n ? -right : right;
  while (b !== 0n) [a, b] = [b, a % b];
  return a || 1n;
}

export class Rational {
  constructor(numerator, denominator = 1n) {
    if (denominator === 0n) throw new Error("不能除以 0。");
    const sign = denominator < 0n ? -1n : 1n;
    const divisor = gcd(numerator, denominator);
    this.n = (numerator / divisor) * sign;
    this.d = (denominator / divisor) * sign;
  }

  add(other) { return new Rational(this.n * other.d + other.n * this.d, this.d * other.d); }
  subtract(other) { return new Rational(this.n * other.d - other.n * this.d, this.d * other.d); }
  multiply(other) { return new Rational(this.n * other.n, this.d * other.d); }
  divide(other) {
    if (other.n === 0n) throw new Error("不能除以 0。");
    return new Rational(this.n * other.d, this.d * other.n);
  }
  negate() { return new Rational(-this.n, this.d); }
  percent() { return new Rational(this.n, this.d * 100n); }
}

function decimalRational(raw) {
  const clean = raw.replaceAll(",", "");
  const [mantissa, exponentText = "0"] = clean.toLowerCase().split("e");
  const [integerPart, fractionalPart = ""] = mantissa.split(".");
  const digits = `${integerPart || "0"}${fractionalPart}`;
  const exponent = Number(exponentText);
  let numerator = BigInt(digits || "0");
  const scale = fractionalPart.length - exponent;
  if (scale > 0) return new Rational(numerator, 10n ** BigInt(scale));
  if (scale < 0) numerator *= 10n ** BigInt(-scale);
  return new Rational(numerator);
}

function readNumber(source, start) {
  let index = start;
  while (index < source.length && /[\d,]/.test(source[index])) index += 1;
  if (source[index] === ".") {
    index += 1;
    while (index < source.length && /\d/.test(source[index])) index += 1;
  }

  if (/[eE]/.test(source[index] || "")) {
    let exponentEnd = index + 1;
    if (/[+-]/.test(source[exponentEnd] || "")) exponentEnd += 1;
    const exponentDigitsStart = exponentEnd;
    while (exponentEnd < source.length && /\d/.test(source[exponentEnd])) exponentEnd += 1;
    if (exponentEnd > exponentDigitsStart) index = exponentEnd;
  }

  const raw = source.slice(start, index);
  const mantissa = raw.split(/[eE]/)[0];
  const pieces = mantissa.split(".");
  if (raw.length > 64) throw syntaxError("数字位数超出当前支持范围", start);
  if (pieces.length > 2 || (!pieces[0] && pieces.length === 1) || (!pieces[0] && !pieces[1])) {
    throw syntaxError("数字格式无效", start);
  }
  const integerPart = pieces[0] || "0";
  if (integerPart.includes(",")) {
    const groups = integerPart.split(",");
    if (!/^\d{1,3}$/.test(groups[0]) || groups.slice(1).some((group) => !/^\d{3}$/.test(group))) {
      throw syntaxError("千位分隔符位置不正确", start);
    }
  } else if (!/^\d*$/.test(integerPart)) {
    throw syntaxError("数字格式无效", start);
  }
  const fractionalPart = pieces[1];
  if (fractionalPart != null && !/^\d+$/.test(fractionalPart)) {
    throw syntaxError("小数点后需要数字", start + mantissa.indexOf(".") + 1);
  }
  const exponentText = raw.match(/[eE]([+-]?\d+)$/)?.[1];
  if (exponentText != null && Math.abs(Number(exponentText)) > 1000) {
    throw syntaxError("科学记数法指数超出支持范围（±1000）", start + raw.search(/[eE]/));
  }
  return { raw, end: index };
}

function tokenize(source) {
  if (source.length > 2048) throw syntaxError("算式过长，请分段计算", 2048);
  const tokens = [];
  let index = 0;
  let nesting = 0;
  while (index < source.length) {
    const character = source[index];
    if (/\s/.test(character)) { index += 1; continue; }
    if (/[0-9.]/.test(character)) {
      const start = index;
      const number = readNumber(source, start);
      index = number.end;
      tokens.push({ type: "number", raw: number.raw, start, end: index });
      if (tokens.length > 512) throw syntaxError("算式太复杂，请拆分后计算", start);
      continue;
    }
    if (/[A-Za-zπ]/u.test(character)) {
      const start = index;
      if (character === "π") index += 1;
      else while (index < source.length && /[A-Za-z0-9]/.test(source[index])) index += 1;
      const raw = source.slice(start, index);
      tokens.push({ type: "identifier", value: raw.toLowerCase(), raw, start, end: index });
      if (tokens.length > 512) throw syntaxError("算式太复杂，请拆分后计算", start);
      continue;
    }
    if (OPERATOR_CHARS.has(character)) {
      tokens.push({ type: "operator", value: OPERATOR_CHARS.get(character), raw: character, start: index, end: index + 1 });
      if (tokens.length > 512) throw syntaxError("算式太复杂，请拆分后计算", index);
      index += 1;
      continue;
    }
    if (character === "(" || character === ")" || character === "%" || character === "!") {
      tokens.push({ type: character, raw: character, start: index, end: index + 1 });
      if (character === "(") {
        nesting += 1;
        if (nesting > 64) throw syntaxError("括号嵌套过深", index);
      } else if (character === ")") {
        nesting = Math.max(0, nesting - 1);
      }
      if (tokens.length > 512) throw syntaxError("算式太复杂，请拆分后计算", index);
      index += 1;
      continue;
    }
    throw syntaxError(`不支持“${character}”`, index);
  }
  const expanded = [];
  const canEndValue = (token) => token.type === "number" || [")", "%", "!"].includes(token.type) ||
    (token.type === "identifier" && ["e", "pi", "π"].includes(token.value));
  const canStartValue = (token) => ["number", "identifier", "("].includes(token.type);
  tokens.forEach((token, tokenIndex) => {
    const previous = tokens[tokenIndex - 1];
    if (previous && canEndValue(previous) && canStartValue(token)) {
      expanded.push({ type: "operator", value: "*", raw: "×", start: previous.end, end: previous.end, implicit: true });
    }
    expanded.push(token);
  });
  return expanded;
}

function syntaxError(message, position) {
  const error = new Error(message);
  error.position = position;
  return error;
}

class Parser {
  constructor(tokens) { this.tokens = tokens; this.index = 0; }
  peek() { return this.tokens[this.index] || null; }
  take() { return this.tokens[this.index++] || null; }

  parse() {
    if (!this.tokens.length) throw syntaxError("请输入算式", 0);
    const node = this.expression();
    const extra = this.peek();
    if (extra) {
      const message = extra.type === ")" ? "这个右括号没有对应的左括号" : "这里缺少运算符";
      throw syntaxError(message, extra.start);
    }
    return node;
  }

  expression() {
    let node = this.term();
    while (this.peek()?.type === "operator" && ["+", "-"].includes(this.peek().value)) {
      const operator = this.take();
      const right = this.term();
      node = { type: "binary", operator: operator.value, left: node, right, start: node.start, end: right.end };
    }
    return node;
  }

  term() {
    let node = this.unary();
    while (this.peek()?.type === "operator" && ["*", "/"].includes(this.peek().value)) {
      const operator = this.take();
      const right = this.unary();
      node = { type: "binary", operator: operator.value, left: node, right, start: node.start, end: right.end };
    }
    return node;
  }

  unary() {
    const next = this.peek();
    if (next?.type === "operator" && ["+", "-"].includes(next.value)) {
      this.take();
      const child = this.unary();
      return { type: "unary", operator: next.value, child, start: next.start, end: child.end };
    }
    return this.power();
  }

  power() {
    let node = this.postfix();
    if (this.peek()?.type === "operator" && this.peek().value === "^") {
      this.take();
      const right = this.unary();
      node = { type: "binary", operator: "^", left: node, right, start: node.start, end: right.end };
    }
    return node;
  }

  postfix() {
    let node = this.primary();
    while (["%", "!"].includes(this.peek()?.type)) {
      const postfix = this.take();
      node = { type: postfix.type === "%" ? "percent" : "factorial", child: node, start: node.start, end: postfix.end };
    }
    return node;
  }

  primary() {
    const next = this.take();
    if (!next) throw syntaxError("算式还没有完成", this.tokens.at(-1)?.end || 0);
    if (next.type === "number") {
      return { type: "number", value: decimalRational(next.raw), start: next.start, end: next.end };
    }
    if (next.type === "identifier") {
      if (["pi", "π"].includes(next.value)) return { type: "constant", name: "pi", start: next.start, end: next.end };
      if (next.value === "e") return { type: "constant", name: "e", start: next.start, end: next.end };
      if (!["sin", "cos", "tan", "asin", "acos", "atan", "sinh", "cosh", "tanh", "asinh", "acosh", "atanh", "sqrt", "cbrt", "abs", "log", "log10", "log2", "ln", "exp", "pow10"].includes(next.value)) {
        throw syntaxError(`不支持函数“${next.raw}”`, next.start);
      }
      const open = this.peek();
      if (open?.type !== "(") throw syntaxError("函数名后需要左括号 (", next.end);
      this.take();
      if (this.peek()?.type === ")") throw syntaxError("函数括号里还没有内容", this.peek().start);
      const argument = this.expression();
      const close = this.peek();
      if (close?.type !== ")") throw syntaxError("函数缺少右括号 )", open.start);
      this.take();
      const group = { type: "group", child: argument, start: open.start, end: close.end };
      return { type: "function", name: next.value, child: group, start: next.start, end: close.end };
    }
    if (next.type === "(") {
      if (this.peek()?.type === ")") throw syntaxError("括号里还没有内容", this.peek().start);
      const child = this.expression();
      const close = this.peek();
      if (close?.type !== ")") throw syntaxError("缺少右括号 )", next.start);
      this.take();
      return { type: "group", child, start: next.start, end: close.end };
    }
    if (next.type === ")") throw syntaxError("这个右括号没有对应的左括号", next.start);
    if (next.type === "operator") throw syntaxError("这里需要一个数字或左括号", next.start);
    throw syntaxError("这里需要一个数字或左括号", next.start);
  }
}

function rationalToNumber(value) {
  if (value.n === 0n) return 0;
  const negative = value.n < 0n;
  const numerator = (negative ? -value.n : value.n).toString();
  const denominator = value.d.toString();
  const numeratorHead = numerator.slice(0, 16);
  const denominatorHead = denominator.slice(0, 16);
  const numeratorMantissa = Number(numeratorHead) / (10 ** (numeratorHead.length - 1));
  const denominatorMantissa = Number(denominatorHead) / (10 ** (denominatorHead.length - 1));
  const exponent = numerator.length - denominator.length;
  const result = (negative ? -1 : 1) * (numeratorMantissa / denominatorMantissa) * (10 ** exponent);
  if (result === 0) throw new Error("输入小于当前浮点计算范围，无法可靠计算。");
  if (!Number.isFinite(result)) throw new Error("输入超出科学运算范围。");
  return result;
}

function approximateRational(value) {
  if (!Number.isFinite(value)) throw new Error("结果超出科学运算范围。");
  if (value === 0) return new Rational(0n);
  const negative = value < 0;
  const [mantissa, exponentText] = Math.abs(value).toExponential(12).split("e");
  const exponent = Number(exponentText);
  const [integerPart, fractionalPart = ""] = mantissa.split(".");
  let numerator = BigInt(`${integerPart}${fractionalPart}`);
  let denominator = 10n ** BigInt(fractionalPart.length);
  if (exponent > 0) numerator *= 10n ** BigInt(exponent);
  else if (exponent < 0) denominator *= 10n ** BigInt(-exponent);
  return new Rational(negative ? -numerator : numerator, denominator);
}

function factorial(value) {
  if (value.d !== 1n || value.n < 0n || value.n > 500n) {
    throw new Error("阶乘只支持 0 到 500 的整数。");
  }
  let result = 1n;
  for (let factor = 2n; factor <= value.n; factor += 1n) result *= factor;
  return new Rational(result);
}

function power(left, right) {
  if (right.d === 1n && right.n >= -1000n && right.n <= 1000n) {
    if (right.n < 0n && left.n === 0n) throw new Error("0 不能取负指数。");
    const exponent = right.n < 0n ? -right.n : right.n;
    const numerator = left.n ** exponent;
    const denominator = left.d ** exponent;
    return right.n < 0n ? new Rational(denominator, numerator) : new Rational(numerator, denominator);
  }
  return approximateRational(Math.pow(rationalToNumber(left), rationalToNumber(right)));
}

function evaluateFunction(name, value, angleMode) {
  const input = rationalToNumber(value);
  const radians = angleMode === "RAD" ? input : input * Math.PI / 180;
  const degrees = (result) => angleMode === "RAD" ? result : result * 180 / Math.PI;
  if (name === "tan" && Math.abs(Math.cos(radians)) < 1e-12) throw new Error("tan 在这个角度未定义。");
  if (name === "asin" || name === "acos") {
    if (input < -1 || input > 1) throw new Error(`${name} 的输入范围是 −1 到 1。`);
  }
  if (name === "acosh" && input < 1) throw new Error("acosh 的输入必须大于或等于 1。");
  if (name === "atanh" && Math.abs(input) >= 1) throw new Error("atanh 的输入必须介于 −1 和 1 之间。");
  if (name === "sqrt" && input < 0) throw new Error("负数不能在实数范围内开平方。");
  if (["log", "log10", "log2", "ln"].includes(name) && input <= 0) throw new Error("对数的输入必须大于 0。");
  if (name === "abs") return new Rational(value.n < 0n ? -value.n : value.n, value.d);
  switch (name) {
    case "sin": return approximateRational(Math.sin(radians));
    case "cos": return approximateRational(Math.cos(radians));
    case "tan": return approximateRational(Math.tan(radians));
    case "asin": return approximateRational(degrees(Math.asin(input)));
    case "acos": return approximateRational(degrees(Math.acos(input)));
    case "atan": return approximateRational(degrees(Math.atan(input)));
    case "sinh": return approximateRational(Math.sinh(input));
    case "cosh": return approximateRational(Math.cosh(input));
    case "tanh": return approximateRational(Math.tanh(input));
    case "asinh": return approximateRational(Math.asinh(input));
    case "acosh": return approximateRational(Math.acosh(input));
    case "atanh": return approximateRational(Math.atanh(input));
    case "sqrt": return approximateRational(Math.sqrt(input));
    case "cbrt": return approximateRational(Math.cbrt(input));
    case "log":
    case "log10": return approximateRational(Math.log10(input));
    case "log2": return approximateRational(Math.log2(input));
    case "ln": return approximateRational(Math.log(input));
    case "exp": {
      const result = Math.exp(input);
      if (result === 0) throw new Error("结果小于当前浮点计算范围，无法可靠显示。");
      return approximateRational(result);
    }
    case "pow10": {
      const result = 10 ** input;
      if (result === 0) throw new Error("结果小于当前浮点计算范围，无法可靠显示。");
      return approximateRational(result);
    }
    default: throw new Error("不支持这个科学函数。");
  }
}

function evaluateNode(node, groups, angleMode) {
  if (node.type === "number") return node.value;
  if (node.type === "constant") return approximateRational(node.name === "pi" ? Math.PI : Math.E);
  if (node.type === "group") {
    const value = evaluateNode(node.child, groups, angleMode);
    groups.push({ start: node.start, end: node.end, depth: depthOf(node.child), value });
    return value;
  }
  if (node.type === "function") return evaluateFunction(node.name, evaluateNode(node.child, groups, angleMode), angleMode);
  if (node.type === "unary") {
    const value = evaluateNode(node.child, groups, angleMode);
    return node.operator === "-" ? value.negate() : value;
  }
  if (node.type === "percent") return evaluateNode(node.child, groups, angleMode).percent();
  if (node.type === "factorial") return factorial(evaluateNode(node.child, groups, angleMode));
  const left = evaluateNode(node.left, groups, angleMode);
  const right = evaluateNode(node.right, groups, angleMode);
  switch (node.operator) {
    case "+": return left.add(right);
    case "-": return left.subtract(right);
    case "*": return left.multiply(right);
    case "/": return left.divide(right);
    case "^": return power(left, right);
    default: throw new Error("无法计算这个运算符。");
  }
}

function depthOf(node) {
  if (node.type === "group") return 1 + depthOf(node.child);
  if (["unary", "percent", "factorial", "function"].includes(node.type)) return depthOf(node.child);
  if (node.type === "binary") return Math.max(depthOf(node.left), depthOf(node.right));
  return 0;
}

export function parseAndEvaluate(source, options = {}) {
  if (typeof source !== "string") throw new TypeError("算式必须是文本。");
  const angleMode = options.angleMode === "RAD" ? "RAD" : "DEG";
  const tokens = tokenize(source);
  const ast = new Parser(tokens).parse();
  const groups = [];
  const value = evaluateNode(ast, groups, angleMode);
  groups.sort((left, right) => left.start - right.start || right.end - left.end);
  return { ast, groups, value };
}

export function formatRational(value, decimalPlaces = 2, useGrouping = true) {
  const places = Math.max(0, Math.min(12, Number(decimalPlaces) || 0));
  const scale = 10n ** BigInt(places);
  const negative = value.n < 0n;
  const numerator = negative ? -value.n : value.n;
  let rounded = numerator * scale / value.d;
  const remainder = numerator * scale % value.d;
  if (remainder * 2n >= value.d) rounded += 1n;
  const integerPart = rounded / scale;
  const fractionPart = places ? (rounded % scale).toString().padStart(places, "0") : "";
  const integerText = useGrouping ? integerPart.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",") : integerPart.toString();
  const sign = negative && rounded !== 0n ? "−" : "";
  return places ? `${sign}${integerText}.${fractionPart}` : `${sign}${integerText}`;
}
