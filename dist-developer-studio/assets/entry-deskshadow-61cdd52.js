/**
* @vue/shared v3.5.21
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/
// @__NO_SIDE_EFFECTS__
function Mn(e) {
  const t = /* @__PURE__ */ Object.create(null);
  for (const r of e.split(",")) t[r] = 1;
  return (r) => r in t;
}
const oe = {}, us = [], mt = () => {
}, ro = () => !1, Wr = (e) => e.charCodeAt(0) === 111 && e.charCodeAt(1) === 110 && // uppercase letter
(e.charCodeAt(2) > 122 || e.charCodeAt(2) < 97), Nn = (e) => e.startsWith("onUpdate:"), We = Object.assign, Ln = (e, t) => {
  const r = e.indexOf(t);
  r > -1 && e.splice(r, 1);
}, Ea = Object.prototype.hasOwnProperty, re = (e, t) => Ea.call(e, t), H = Array.isArray, cs = (e) => nr(e) === "[object Map]", Rr = (e) => nr(e) === "[object Set]", ci = (e) => nr(e) === "[object Date]", B = (e) => typeof e == "function", be = (e) => typeof e == "string", ht = (e) => typeof e == "symbol", ce = (e) => e !== null && typeof e == "object", no = (e) => (ce(e) || B(e)) && B(e.then) && B(e.catch), io = Object.prototype.toString, nr = (e) => io.call(e), ja = (e) => nr(e).slice(8, -1), oo = (e) => nr(e) === "[object Object]", Dn = (e) => be(e) && e !== "NaN" && e[0] !== "-" && "" + parseInt(e, 10) === e, Ws = /* @__PURE__ */ Mn(
  // the leading comma is intentional so empty string "" is also included
  ",key,ref,ref_for,ref_key,onVnodeBeforeMount,onVnodeMounted,onVnodeBeforeUpdate,onVnodeUpdated,onVnodeBeforeUnmount,onVnodeUnmounted"
), Fr = (e) => {
  const t = /* @__PURE__ */ Object.create(null);
  return ((r) => t[r] || (t[r] = e(r)));
}, Ta = /-\w/g, rt = Fr(
  (e) => e.replace(Ta, (t) => t.slice(1).toUpperCase())
), Ca = /\B([A-Z])/g, Ht = Fr(
  (e) => e.replace(Ca, "-$1").toLowerCase()
), Hr = Fr((e) => e.charAt(0).toUpperCase() + e.slice(1)), on = Fr(
  (e) => e ? `on${Hr(e)}` : ""
), zt = (e, t) => !Object.is(e, t), kr = (e, ...t) => {
  for (let r = 0; r < e.length; r++)
    e[r](...t);
}, ao = (e, t, r, a = !1) => {
  Object.defineProperty(e, t, {
    configurable: !0,
    enumerable: !1,
    writable: a,
    value: r
  });
}, Sr = (e) => {
  const t = parseFloat(e);
  return isNaN(t) ? e : t;
};
let di;
const Vr = () => di || (di = typeof globalThis < "u" ? globalThis : typeof self < "u" ? self : typeof window < "u" ? window : typeof global < "u" ? global : {});
function zn(e) {
  if (H(e)) {
    const t = {};
    for (let r = 0; r < e.length; r++) {
      const a = e[r], l = be(a) ? Na(a) : zn(a);
      if (l)
        for (const u in l)
          t[u] = l[u];
    }
    return t;
  } else if (be(e) || ce(e))
    return e;
}
const Oa = /;(?![^(]*\))/g, _a = /:([^]+)/, Ma = /\/\*[^]*?\*\//g;
function Na(e) {
  const t = {};
  return e.replace(Ma, "").split(Oa).forEach((r) => {
    if (r) {
      const a = r.split(_a);
      a.length > 1 && (t[a[0].trim()] = a[1].trim());
    }
  }), t;
}
function ue(e) {
  let t = "";
  if (be(e))
    t = e;
  else if (H(e))
    for (let r = 0; r < e.length; r++) {
      const a = ue(e[r]);
      a && (t += a + " ");
    }
  else if (ce(e))
    for (const r in e)
      e[r] && (t += r + " ");
  return t.trim();
}
const La = "itemscope,allowfullscreen,formnovalidate,ismap,nomodule,novalidate,readonly", Da = /* @__PURE__ */ Mn(La);
function lo(e) {
  return !!e || e === "";
}
function za(e, t) {
  if (e.length !== t.length) return !1;
  let r = !0;
  for (let a = 0; r && a < e.length; a++)
    r = qs(e[a], t[a]);
  return r;
}
function qs(e, t) {
  if (e === t) return !0;
  let r = ci(e), a = ci(t);
  if (r || a)
    return r && a ? e.getTime() === t.getTime() : !1;
  if (r = ht(e), a = ht(t), r || a)
    return e === t;
  if (r = H(e), a = H(t), r || a)
    return r && a ? za(e, t) : !1;
  if (r = ce(e), a = ce(t), r || a) {
    if (!r || !a)
      return !1;
    const l = Object.keys(e).length, u = Object.keys(t).length;
    if (l !== u)
      return !1;
    for (const s in e) {
      const o = e.hasOwnProperty(s), c = t.hasOwnProperty(s);
      if (o && !c || !o && c || !qs(e[s], t[s]))
        return !1;
    }
  }
  return String(e) === String(t);
}
function Wa(e, t) {
  return e.findIndex((r) => qs(r, t));
}
const uo = (e) => !!(e && e.__v_isRef === !0), A = (e) => be(e) ? e : e == null ? "" : H(e) || ce(e) && (e.toString === io || !B(e.toString)) ? uo(e) ? A(e.value) : JSON.stringify(e, co, 2) : String(e), co = (e, t) => uo(t) ? co(e, t.value) : cs(t) ? {
  [`Map(${t.size})`]: [...t.entries()].reduce(
    (r, [a, l], u) => (r[an(a, u) + " =>"] = l, r),
    {}
  )
} : Rr(t) ? {
  [`Set(${t.size})`]: [...t.values()].map((r) => an(r))
} : ht(t) ? an(t) : ce(t) && !H(t) && !oo(t) ? String(t) : t, an = (e, t = "") => {
  var r;
  return (
    // Symbol.description in es2019+ so we need to cast here to pass
    // the lib: es2016 check
    ht(e) ? `Symbol(${(r = e.description) != null ? r : t})` : e
  );
};
/**
* @vue/reactivity v3.5.21
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/
let Be;
class Ra {
  constructor(t = !1) {
    this.detached = t, this._active = !0, this._on = 0, this.effects = [], this.cleanups = [], this._isPaused = !1, this.parent = Be, !t && Be && (this.index = (Be.scopes || (Be.scopes = [])).push(
      this
    ) - 1);
  }
  get active() {
    return this._active;
  }
  pause() {
    if (this._active) {
      this._isPaused = !0;
      let t, r;
      if (this.scopes)
        for (t = 0, r = this.scopes.length; t < r; t++)
          this.scopes[t].pause();
      for (t = 0, r = this.effects.length; t < r; t++)
        this.effects[t].pause();
    }
  }
  /**
   * Resumes the effect scope, including all child scopes and effects.
   */
  resume() {
    if (this._active && this._isPaused) {
      this._isPaused = !1;
      let t, r;
      if (this.scopes)
        for (t = 0, r = this.scopes.length; t < r; t++)
          this.scopes[t].resume();
      for (t = 0, r = this.effects.length; t < r; t++)
        this.effects[t].resume();
    }
  }
  run(t) {
    if (this._active) {
      const r = Be;
      try {
        return Be = this, t();
      } finally {
        Be = r;
      }
    }
  }
  /**
   * This should only be called on non-detached scopes
   * @internal
   */
  on() {
    ++this._on === 1 && (this.prevScope = Be, Be = this);
  }
  /**
   * This should only be called on non-detached scopes
   * @internal
   */
  off() {
    this._on > 0 && --this._on === 0 && (Be = this.prevScope, this.prevScope = void 0);
  }
  stop(t) {
    if (this._active) {
      this._active = !1;
      let r, a;
      for (r = 0, a = this.effects.length; r < a; r++)
        this.effects[r].stop();
      for (this.effects.length = 0, r = 0, a = this.cleanups.length; r < a; r++)
        this.cleanups[r]();
      if (this.cleanups.length = 0, this.scopes) {
        for (r = 0, a = this.scopes.length; r < a; r++)
          this.scopes[r].stop(!0);
        this.scopes.length = 0;
      }
      if (!this.detached && this.parent && !t) {
        const l = this.parent.scopes.pop();
        l && l !== this && (this.parent.scopes[this.index] = l, l.index = this.index);
      }
      this.parent = void 0;
    }
  }
}
function Fa() {
  return Be;
}
let le;
const ln = /* @__PURE__ */ new WeakSet();
class po {
  constructor(t) {
    this.fn = t, this.deps = void 0, this.depsTail = void 0, this.flags = 5, this.next = void 0, this.cleanup = void 0, this.scheduler = void 0, Be && Be.active && Be.effects.push(this);
  }
  pause() {
    this.flags |= 64;
  }
  resume() {
    this.flags & 64 && (this.flags &= -65, ln.has(this) && (ln.delete(this), this.trigger()));
  }
  /**
   * @internal
   */
  notify() {
    this.flags & 2 && !(this.flags & 32) || this.flags & 8 || mo(this);
  }
  run() {
    if (!(this.flags & 1))
      return this.fn();
    this.flags |= 2, pi(this), ho(this);
    const t = le, r = at;
    le = this, at = !0;
    try {
      return this.fn();
    } finally {
      yo(this), le = t, at = r, this.flags &= -3;
    }
  }
  stop() {
    if (this.flags & 1) {
      for (let t = this.deps; t; t = t.nextDep)
        Fn(t);
      this.deps = this.depsTail = void 0, pi(this), this.onStop && this.onStop(), this.flags &= -2;
    }
  }
  trigger() {
    this.flags & 64 ? ln.add(this) : this.scheduler ? this.scheduler() : this.runIfDirty();
  }
  /**
   * @internal
   */
  runIfDirty() {
    bn(this) && this.run();
  }
  get dirty() {
    return bn(this);
  }
}
let fo = 0, Rs, Fs;
function mo(e, t = !1) {
  if (e.flags |= 8, t) {
    e.next = Fs, Fs = e;
    return;
  }
  e.next = Rs, Rs = e;
}
function Wn() {
  fo++;
}
function Rn() {
  if (--fo > 0)
    return;
  if (Fs) {
    let t = Fs;
    for (Fs = void 0; t; ) {
      const r = t.next;
      t.next = void 0, t.flags &= -9, t = r;
    }
  }
  let e;
  for (; Rs; ) {
    let t = Rs;
    for (Rs = void 0; t; ) {
      const r = t.next;
      if (t.next = void 0, t.flags &= -9, t.flags & 1)
        try {
          t.trigger();
        } catch (a) {
          e || (e = a);
        }
      t = r;
    }
  }
  if (e) throw e;
}
function ho(e) {
  for (let t = e.deps; t; t = t.nextDep)
    t.version = -1, t.prevActiveLink = t.dep.activeLink, t.dep.activeLink = t;
}
function yo(e) {
  let t, r = e.depsTail, a = r;
  for (; a; ) {
    const l = a.prevDep;
    a.version === -1 ? (a === r && (r = l), Fn(a), Ha(a)) : t = a, a.dep.activeLink = a.prevActiveLink, a.prevActiveLink = void 0, a = l;
  }
  e.deps = t, e.depsTail = r;
}
function bn(e) {
  for (let t = e.deps; t; t = t.nextDep)
    if (t.dep.version !== t.version || t.dep.computed && (go(t.dep.computed) || t.dep.version !== t.version))
      return !0;
  return !!e._dirty;
}
function go(e) {
  if (e.flags & 4 && !(e.flags & 16) || (e.flags &= -17, e.globalVersion === Zs) || (e.globalVersion = Zs, !e.isSSR && e.flags & 128 && (!e.deps && !e._dirty || !bn(e))))
    return;
  e.flags |= 2;
  const t = e.dep, r = le, a = at;
  le = e, at = !0;
  try {
    ho(e);
    const l = e.fn(e._value);
    (t.version === 0 || zt(l, e._value)) && (e.flags |= 128, e._value = l, t.version++);
  } catch (l) {
    throw t.version++, l;
  } finally {
    le = r, at = a, yo(e), e.flags &= -3;
  }
}
function Fn(e, t = !1) {
  const { dep: r, prevSub: a, nextSub: l } = e;
  if (a && (a.nextSub = l, e.prevSub = void 0), l && (l.prevSub = a, e.nextSub = void 0), r.subs === e && (r.subs = a, !a && r.computed)) {
    r.computed.flags &= -5;
    for (let u = r.computed.deps; u; u = u.nextDep)
      Fn(u, !0);
  }
  !t && !--r.sc && r.map && r.map.delete(r.key);
}
function Ha(e) {
  const { prevDep: t, nextDep: r } = e;
  t && (t.nextDep = r, e.prevDep = void 0), r && (r.prevDep = t, e.nextDep = void 0);
}
let at = !0;
const vo = [];
function At() {
  vo.push(at), at = !1;
}
function Et() {
  const e = vo.pop();
  at = e === void 0 ? !0 : e;
}
function pi(e) {
  const { cleanup: t } = e;
  if (e.cleanup = void 0, t) {
    const r = le;
    le = void 0;
    try {
      t();
    } finally {
      le = r;
    }
  }
}
let Zs = 0;
class Va {
  constructor(t, r) {
    this.sub = t, this.dep = r, this.version = r.version, this.nextDep = this.prevDep = this.nextSub = this.prevSub = this.prevActiveLink = void 0;
  }
}
class Hn {
  // TODO isolatedDeclarations "__v_skip"
  constructor(t) {
    this.computed = t, this.version = 0, this.activeLink = void 0, this.subs = void 0, this.map = void 0, this.key = void 0, this.sc = 0, this.__v_skip = !0;
  }
  track(t) {
    if (!le || !at || le === this.computed)
      return;
    let r = this.activeLink;
    if (r === void 0 || r.sub !== le)
      r = this.activeLink = new Va(le, this), le.deps ? (r.prevDep = le.depsTail, le.depsTail.nextDep = r, le.depsTail = r) : le.deps = le.depsTail = r, wo(r);
    else if (r.version === -1 && (r.version = this.version, r.nextDep)) {
      const a = r.nextDep;
      a.prevDep = r.prevDep, r.prevDep && (r.prevDep.nextDep = a), r.prevDep = le.depsTail, r.nextDep = void 0, le.depsTail.nextDep = r, le.depsTail = r, le.deps === r && (le.deps = a);
    }
    return r;
  }
  trigger(t) {
    this.version++, Zs++, this.notify(t);
  }
  notify(t) {
    Wn();
    try {
      for (let r = this.subs; r; r = r.prevSub)
        r.sub.notify() && r.sub.dep.notify();
    } finally {
      Rn();
    }
  }
}
function wo(e) {
  if (e.dep.sc++, e.sub.flags & 4) {
    const t = e.dep.computed;
    if (t && !e.dep.subs) {
      t.flags |= 20;
      for (let a = t.deps; a; a = a.nextDep)
        wo(a);
    }
    const r = e.dep.subs;
    r !== e && (e.prevSub = r, r && (r.nextSub = e)), e.dep.subs = e;
  }
}
const kn = /* @__PURE__ */ new WeakMap(), ss = Symbol(
  ""
), Pn = Symbol(
  ""
), Js = Symbol(
  ""
);
function Ce(e, t, r) {
  if (at && le) {
    let a = kn.get(e);
    a || kn.set(e, a = /* @__PURE__ */ new Map());
    let l = a.get(r);
    l || (a.set(r, l = new Hn()), l.map = a, l.key = r), l.track();
  }
}
function Pt(e, t, r, a, l, u) {
  const s = kn.get(e);
  if (!s) {
    Zs++;
    return;
  }
  const o = (c) => {
    c && c.trigger();
  };
  if (Wn(), t === "clear")
    s.forEach(o);
  else {
    const c = H(e), n = c && Dn(r);
    if (c && r === "length") {
      const i = Number(a);
      s.forEach((d, y) => {
        (y === "length" || y === Js || !ht(y) && y >= i) && o(d);
      });
    } else
      switch ((r !== void 0 || s.has(void 0)) && o(s.get(r)), n && o(s.get(Js)), t) {
        case "add":
          c ? n && o(s.get("length")) : (o(s.get(ss)), cs(e) && o(s.get(Pn)));
          break;
        case "delete":
          c || (o(s.get(ss)), cs(e) && o(s.get(Pn)));
          break;
        case "set":
          cs(e) && o(s.get(ss));
          break;
      }
  }
  Rn();
}
function is(e) {
  const t = se(e);
  return t === e ? t : (Ce(t, "iterate", Js), st(e) ? t : t.map(xe));
}
function Br(e) {
  return Ce(e = se(e), "iterate", Js), e;
}
const Ba = {
  __proto__: null,
  [Symbol.iterator]() {
    return un(this, Symbol.iterator, xe);
  },
  concat(...e) {
    return is(this).concat(
      ...e.map((t) => H(t) ? is(t) : t)
    );
  },
  entries() {
    return un(this, "entries", (e) => (e[1] = xe(e[1]), e));
  },
  every(e, t) {
    return gt(this, "every", e, t, void 0, arguments);
  },
  filter(e, t) {
    return gt(this, "filter", e, t, (r) => r.map(xe), arguments);
  },
  find(e, t) {
    return gt(this, "find", e, t, xe, arguments);
  },
  findIndex(e, t) {
    return gt(this, "findIndex", e, t, void 0, arguments);
  },
  findLast(e, t) {
    return gt(this, "findLast", e, t, xe, arguments);
  },
  findLastIndex(e, t) {
    return gt(this, "findLastIndex", e, t, void 0, arguments);
  },
  // flat, flatMap could benefit from ARRAY_ITERATE but are not straight-forward to implement
  forEach(e, t) {
    return gt(this, "forEach", e, t, void 0, arguments);
  },
  includes(...e) {
    return cn(this, "includes", e);
  },
  indexOf(...e) {
    return cn(this, "indexOf", e);
  },
  join(e) {
    return is(this).join(e);
  },
  // keys() iterator only reads `length`, no optimization required
  lastIndexOf(...e) {
    return cn(this, "lastIndexOf", e);
  },
  map(e, t) {
    return gt(this, "map", e, t, void 0, arguments);
  },
  pop() {
    return Cs(this, "pop");
  },
  push(...e) {
    return Cs(this, "push", e);
  },
  reduce(e, ...t) {
    return fi(this, "reduce", e, t);
  },
  reduceRight(e, ...t) {
    return fi(this, "reduceRight", e, t);
  },
  shift() {
    return Cs(this, "shift");
  },
  // slice could use ARRAY_ITERATE but also seems to beg for range tracking
  some(e, t) {
    return gt(this, "some", e, t, void 0, arguments);
  },
  splice(...e) {
    return Cs(this, "splice", e);
  },
  toReversed() {
    return is(this).toReversed();
  },
  toSorted(e) {
    return is(this).toSorted(e);
  },
  toSpliced(...e) {
    return is(this).toSpliced(...e);
  },
  unshift(...e) {
    return Cs(this, "unshift", e);
  },
  values() {
    return un(this, "values", xe);
  }
};
function un(e, t, r) {
  const a = Br(e), l = a[t]();
  return a !== e && !st(e) && (l._next = l.next, l.next = () => {
    const u = l._next();
    return u.value && (u.value = r(u.value)), u;
  }), l;
}
const Ua = Array.prototype;
function gt(e, t, r, a, l, u) {
  const s = Br(e), o = s !== e && !st(e), c = s[t];
  if (c !== Ua[t]) {
    const d = c.apply(e, u);
    return o ? xe(d) : d;
  }
  let n = r;
  s !== e && (o ? n = function(d, y) {
    return r.call(this, xe(d), y, e);
  } : r.length > 2 && (n = function(d, y) {
    return r.call(this, d, y, e);
  }));
  const i = c.call(s, n, a);
  return o && l ? l(i) : i;
}
function fi(e, t, r, a) {
  const l = Br(e);
  let u = r;
  return l !== e && (st(e) ? r.length > 3 && (u = function(s, o, c) {
    return r.call(this, s, o, c, e);
  }) : u = function(s, o, c) {
    return r.call(this, s, xe(o), c, e);
  }), l[t](u, ...a);
}
function cn(e, t, r) {
  const a = se(e);
  Ce(a, "iterate", Js);
  const l = a[t](...r);
  return (l === -1 || l === !1) && Kn(r[0]) ? (r[0] = se(r[0]), a[t](...r)) : l;
}
function Cs(e, t, r = []) {
  At(), Wn();
  const a = se(e)[t].apply(e, r);
  return Rn(), Et(), a;
}
const Ka = /* @__PURE__ */ Mn("__proto__,__v_isRef,__isVue"), bo = new Set(
  /* @__PURE__ */ Object.getOwnPropertyNames(Symbol).filter((e) => e !== "arguments" && e !== "caller").map((e) => Symbol[e]).filter(ht)
);
function Za(e) {
  ht(e) || (e = String(e));
  const t = se(this);
  return Ce(t, "has", e), t.hasOwnProperty(e);
}
class ko {
  constructor(t = !1, r = !1) {
    this._isReadonly = t, this._isShallow = r;
  }
  get(t, r, a) {
    if (r === "__v_skip") return t.__v_skip;
    const l = this._isReadonly, u = this._isShallow;
    if (r === "__v_isReactive")
      return !l;
    if (r === "__v_isReadonly")
      return l;
    if (r === "__v_isShallow")
      return u;
    if (r === "__v_raw")
      return a === (l ? u ? nl : So : u ? Io : $o).get(t) || // receiver is not the reactive proxy, but has the same prototype
      // this means the receiver is a user proxy of the reactive proxy
      Object.getPrototypeOf(t) === Object.getPrototypeOf(a) ? t : void 0;
    const s = H(t);
    if (!l) {
      let c;
      if (s && (c = Ba[r]))
        return c;
      if (r === "hasOwnProperty")
        return Za;
    }
    const o = Reflect.get(
      t,
      r,
      // if this is a proxy wrapping a ref, return methods using the raw ref
      // as receiver so that we don't have to call `toRaw` on the ref in all
      // its class methods
      _e(t) ? t : a
    );
    return (ht(r) ? bo.has(r) : Ka(r)) || (l || Ce(t, "get", r), u) ? o : _e(o) ? s && Dn(r) ? o : o.value : ce(o) ? l ? qo(o) : Bn(o) : o;
  }
}
class Po extends ko {
  constructor(t = !1) {
    super(!1, t);
  }
  set(t, r, a, l) {
    let u = t[r];
    if (!this._isShallow) {
      const c = Wt(u);
      if (!st(a) && !Wt(a) && (u = se(u), a = se(a)), !H(t) && _e(u) && !_e(a))
        return c || (u.value = a), !0;
    }
    const s = H(t) && Dn(r) ? Number(r) < t.length : re(t, r), o = Reflect.set(
      t,
      r,
      a,
      _e(t) ? t : l
    );
    return t === se(l) && (s ? zt(a, u) && Pt(t, "set", r, a) : Pt(t, "add", r, a)), o;
  }
  deleteProperty(t, r) {
    const a = re(t, r);
    t[r];
    const l = Reflect.deleteProperty(t, r);
    return l && a && Pt(t, "delete", r, void 0), l;
  }
  has(t, r) {
    const a = Reflect.has(t, r);
    return (!ht(r) || !bo.has(r)) && Ce(t, "has", r), a;
  }
  ownKeys(t) {
    return Ce(
      t,
      "iterate",
      H(t) ? "length" : ss
    ), Reflect.ownKeys(t);
  }
}
class Ja extends ko {
  constructor(t = !1) {
    super(!0, t);
  }
  set(t, r) {
    return !0;
  }
  deleteProperty(t, r) {
    return !0;
  }
}
const Ga = /* @__PURE__ */ new Po(), Xa = /* @__PURE__ */ new Ja(), Ya = /* @__PURE__ */ new Po(!0);
const $n = (e) => e, mr = (e) => Reflect.getPrototypeOf(e);
function Qa(e, t, r) {
  return function(...a) {
    const l = this.__v_raw, u = se(l), s = cs(u), o = e === "entries" || e === Symbol.iterator && s, c = e === "keys" && s, n = l[e](...a), i = r ? $n : t ? qr : xe;
    return !t && Ce(
      u,
      "iterate",
      c ? Pn : ss
    ), {
      // iterator protocol
      next() {
        const { value: d, done: y } = n.next();
        return y ? { value: d, done: y } : {
          value: o ? [i(d[0]), i(d[1])] : i(d),
          done: y
        };
      },
      // iterable protocol
      [Symbol.iterator]() {
        return this;
      }
    };
  };
}
function hr(e) {
  return function(...t) {
    return e === "delete" ? !1 : e === "clear" ? void 0 : this;
  };
}
function el(e, t) {
  const r = {
    get(l) {
      const u = this.__v_raw, s = se(u), o = se(l);
      e || (zt(l, o) && Ce(s, "get", l), Ce(s, "get", o));
      const { has: c } = mr(s), n = t ? $n : e ? qr : xe;
      if (c.call(s, l))
        return n(u.get(l));
      if (c.call(s, o))
        return n(u.get(o));
      u !== s && u.get(l);
    },
    get size() {
      const l = this.__v_raw;
      return !e && Ce(se(l), "iterate", ss), l.size;
    },
    has(l) {
      const u = this.__v_raw, s = se(u), o = se(l);
      return e || (zt(l, o) && Ce(s, "has", l), Ce(s, "has", o)), l === o ? u.has(l) : u.has(l) || u.has(o);
    },
    forEach(l, u) {
      const s = this, o = s.__v_raw, c = se(o), n = t ? $n : e ? qr : xe;
      return !e && Ce(c, "iterate", ss), o.forEach((i, d) => l.call(u, n(i), n(d), s));
    }
  };
  return We(
    r,
    e ? {
      add: hr("add"),
      set: hr("set"),
      delete: hr("delete"),
      clear: hr("clear")
    } : {
      add(l) {
        !t && !st(l) && !Wt(l) && (l = se(l));
        const u = se(this);
        return mr(u).has.call(u, l) || (u.add(l), Pt(u, "add", l, l)), this;
      },
      set(l, u) {
        !t && !st(u) && !Wt(u) && (u = se(u));
        const s = se(this), { has: o, get: c } = mr(s);
        let n = o.call(s, l);
        n || (l = se(l), n = o.call(s, l));
        const i = c.call(s, l);
        return s.set(l, u), n ? zt(u, i) && Pt(s, "set", l, u) : Pt(s, "add", l, u), this;
      },
      delete(l) {
        const u = se(this), { has: s, get: o } = mr(u);
        let c = s.call(u, l);
        c || (l = se(l), c = s.call(u, l)), o && o.call(u, l);
        const n = u.delete(l);
        return c && Pt(u, "delete", l, void 0), n;
      },
      clear() {
        const l = se(this), u = l.size !== 0, s = l.clear();
        return u && Pt(
          l,
          "clear",
          void 0,
          void 0
        ), s;
      }
    }
  ), [
    "keys",
    "values",
    "entries",
    Symbol.iterator
  ].forEach((l) => {
    r[l] = Qa(l, e, t);
  }), r;
}
function Vn(e, t) {
  const r = el(e, t);
  return (a, l, u) => l === "__v_isReactive" ? !e : l === "__v_isReadonly" ? e : l === "__v_raw" ? a : Reflect.get(
    re(r, l) && l in a ? r : a,
    l,
    u
  );
}
const tl = {
  get: /* @__PURE__ */ Vn(!1, !1)
}, sl = {
  get: /* @__PURE__ */ Vn(!1, !0)
}, rl = {
  get: /* @__PURE__ */ Vn(!0, !1)
};
const $o = /* @__PURE__ */ new WeakMap(), Io = /* @__PURE__ */ new WeakMap(), So = /* @__PURE__ */ new WeakMap(), nl = /* @__PURE__ */ new WeakMap();
function il(e) {
  switch (e) {
    case "Object":
    case "Array":
      return 1;
    case "Map":
    case "Set":
    case "WeakMap":
    case "WeakSet":
      return 2;
    default:
      return 0;
  }
}
function ol(e) {
  return e.__v_skip || !Object.isExtensible(e) ? 0 : il(ja(e));
}
function Bn(e) {
  return Wt(e) ? e : Un(
    e,
    !1,
    Ga,
    tl,
    $o
  );
}
function al(e) {
  return Un(
    e,
    !1,
    Ya,
    sl,
    Io
  );
}
function qo(e) {
  return Un(
    e,
    !0,
    Xa,
    rl,
    So
  );
}
function Un(e, t, r, a, l) {
  if (!ce(e) || e.__v_raw && !(t && e.__v_isReactive))
    return e;
  const u = ol(e);
  if (u === 0)
    return e;
  const s = l.get(e);
  if (s)
    return s;
  const o = new Proxy(
    e,
    u === 2 ? a : r
  );
  return l.set(e, o), o;
}
function ds(e) {
  return Wt(e) ? ds(e.__v_raw) : !!(e && e.__v_isReactive);
}
function Wt(e) {
  return !!(e && e.__v_isReadonly);
}
function st(e) {
  return !!(e && e.__v_isShallow);
}
function Kn(e) {
  return e ? !!e.__v_raw : !1;
}
function se(e) {
  const t = e && e.__v_raw;
  return t ? se(t) : e;
}
function ll(e) {
  return !re(e, "__v_skip") && Object.isExtensible(e) && ao(e, "__v_skip", !0), e;
}
const xe = (e) => ce(e) ? Bn(e) : e, qr = (e) => ce(e) ? qo(e) : e;
function _e(e) {
  return e ? e.__v_isRef === !0 : !1;
}
function K(e) {
  return ul(e, !1);
}
function ul(e, t) {
  return _e(e) ? e : new cl(e, t);
}
class cl {
  constructor(t, r) {
    this.dep = new Hn(), this.__v_isRef = !0, this.__v_isShallow = !1, this._rawValue = r ? t : se(t), this._value = r ? t : xe(t), this.__v_isShallow = r;
  }
  get value() {
    return this.dep.track(), this._value;
  }
  set value(t) {
    const r = this._rawValue, a = this.__v_isShallow || st(t) || Wt(t);
    t = a ? t : se(t), zt(t, r) && (this._rawValue = t, this._value = a ? t : xe(t), this.dep.trigger());
  }
}
function xo(e) {
  return _e(e) ? e.value : e;
}
const dl = {
  get: (e, t, r) => t === "__v_raw" ? e : xo(Reflect.get(e, t, r)),
  set: (e, t, r, a) => {
    const l = e[t];
    return _e(l) && !_e(r) ? (l.value = r, !0) : Reflect.set(e, t, r, a);
  }
};
function Ao(e) {
  return ds(e) ? e : new Proxy(e, dl);
}
class pl {
  constructor(t, r, a) {
    this.fn = t, this.setter = r, this._value = void 0, this.dep = new Hn(this), this.__v_isRef = !0, this.deps = void 0, this.depsTail = void 0, this.flags = 16, this.globalVersion = Zs - 1, this.next = void 0, this.effect = this, this.__v_isReadonly = !r, this.isSSR = a;
  }
  /**
   * @internal
   */
  notify() {
    if (this.flags |= 16, !(this.flags & 8) && // avoid infinite self recursion
    le !== this)
      return mo(this, !0), !0;
  }
  get value() {
    const t = this.dep.track();
    return go(this), t && (t.version = this.dep.version), this._value;
  }
  set value(t) {
    this.setter && this.setter(t);
  }
}
function fl(e, t, r = !1) {
  let a, l;
  return B(e) ? a = e : (a = e.get, l = e.set), new pl(a, l, r);
}
const yr = {}, xr = /* @__PURE__ */ new WeakMap();
let Qt;
function ml(e, t = !1, r = Qt) {
  if (r) {
    let a = xr.get(r);
    a || xr.set(r, a = []), a.push(e);
  }
}
function hl(e, t, r = oe) {
  const { immediate: a, deep: l, once: u, scheduler: s, augmentJob: o, call: c } = r, n = (N) => l ? N : st(N) || l === !1 || l === 0 ? $t(N, 1) : $t(N);
  let i, d, y, m, h = !1, k = !1;
  if (_e(e) ? (d = () => e.value, h = st(e)) : ds(e) ? (d = () => n(e), h = !0) : H(e) ? (k = !0, h = e.some((N) => ds(N) || st(N)), d = () => e.map((N) => {
    if (_e(N))
      return N.value;
    if (ds(N))
      return n(N);
    if (B(N))
      return c ? c(N, 2) : N();
  })) : B(e) ? t ? d = c ? () => c(e, 2) : e : d = () => {
    if (y) {
      At();
      try {
        y();
      } finally {
        Et();
      }
    }
    const N = Qt;
    Qt = i;
    try {
      return c ? c(e, 3, [m]) : e(m);
    } finally {
      Qt = N;
    }
  } : d = mt, t && l) {
    const N = d, U = l === !0 ? 1 / 0 : l;
    d = () => $t(N(), U);
  }
  const E = Fa(), $ = () => {
    i.stop(), E && E.active && Ln(E.effects, i);
  };
  if (u && t) {
    const N = t;
    t = (...U) => {
      N(...U), $();
    };
  }
  let j = k ? new Array(e.length).fill(yr) : yr;
  const O = (N) => {
    if (!(!(i.flags & 1) || !i.dirty && !N))
      if (t) {
        const U = i.run();
        if (l || h || (k ? U.some((Q, fe) => zt(Q, j[fe])) : zt(U, j))) {
          y && y();
          const Q = Qt;
          Qt = i;
          try {
            const fe = [
              U,
              // pass undefined as the old value when it's changed for the first time
              j === yr ? void 0 : k && j[0] === yr ? [] : j,
              m
            ];
            j = U, c ? c(t, 3, fe) : (
              // @ts-expect-error
              t(...fe)
            );
          } finally {
            Qt = Q;
          }
        }
      } else
        i.run();
  };
  return o && o(O), i = new po(d), i.scheduler = s ? () => s(O, !1) : O, m = (N) => ml(N, !1, i), y = i.onStop = () => {
    const N = xr.get(i);
    if (N) {
      if (c)
        c(N, 4);
      else
        for (const U of N) U();
      xr.delete(i);
    }
  }, t ? a ? O(!0) : j = i.run() : s ? s(O.bind(null, !0), !0) : i.run(), $.pause = i.pause.bind(i), $.resume = i.resume.bind(i), $.stop = $, $;
}
function $t(e, t = 1 / 0, r) {
  if (t <= 0 || !ce(e) || e.__v_skip || (r = r || /* @__PURE__ */ new Map(), (r.get(e) || 0) >= t))
    return e;
  if (r.set(e, t), t--, _e(e))
    $t(e.value, t, r);
  else if (H(e))
    for (let a = 0; a < e.length; a++)
      $t(e[a], t, r);
  else if (Rr(e) || cs(e))
    e.forEach((a) => {
      $t(a, t, r);
    });
  else if (oo(e)) {
    for (const a in e)
      $t(e[a], t, r);
    for (const a of Object.getOwnPropertySymbols(e))
      Object.prototype.propertyIsEnumerable.call(e, a) && $t(e[a], t, r);
  }
  return e;
}
/**
* @vue/runtime-core v3.5.21
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/
function ir(e, t, r, a) {
  try {
    return a ? e(...a) : e();
  } catch (l) {
    Ur(l, t, r);
  }
}
function yt(e, t, r, a) {
  if (B(e)) {
    const l = ir(e, t, r, a);
    return l && no(l) && l.catch((u) => {
      Ur(u, t, r);
    }), l;
  }
  if (H(e)) {
    const l = [];
    for (let u = 0; u < e.length; u++)
      l.push(yt(e[u], t, r, a));
    return l;
  }
}
function Ur(e, t, r, a = !0) {
  const l = t ? t.vnode : null, { errorHandler: u, throwUnhandledErrorInProduction: s } = t && t.appContext.config || oe;
  if (t) {
    let o = t.parent;
    const c = t.proxy, n = `https://vuejs.org/error-reference/#runtime-${r}`;
    for (; o; ) {
      const i = o.ec;
      if (i) {
        for (let d = 0; d < i.length; d++)
          if (i[d](e, c, n) === !1)
            return;
      }
      o = o.parent;
    }
    if (u) {
      At(), ir(u, null, 10, [
        e,
        c,
        n
      ]), Et();
      return;
    }
  }
  yl(e, r, l, a, s);
}
function yl(e, t, r, a = !0, l = !1) {
  if (l)
    throw e;
  console.error(e);
}
const ze = [];
let pt = -1;
const ps = [];
let Nt = null, ls = 0;
const Eo = /* @__PURE__ */ Promise.resolve();
let Ar = null;
function Zn(e) {
  const t = Ar || Eo;
  return e ? t.then(this ? e.bind(this) : e) : t;
}
function gl(e) {
  let t = pt + 1, r = ze.length;
  for (; t < r; ) {
    const a = t + r >>> 1, l = ze[a], u = Gs(l);
    u < e || u === e && l.flags & 2 ? t = a + 1 : r = a;
  }
  return t;
}
function Jn(e) {
  if (!(e.flags & 1)) {
    const t = Gs(e), r = ze[ze.length - 1];
    !r || // fast path when the job id is larger than the tail
    !(e.flags & 2) && t >= Gs(r) ? ze.push(e) : ze.splice(gl(t), 0, e), e.flags |= 1, jo();
  }
}
function jo() {
  Ar || (Ar = Eo.then(Co));
}
function vl(e) {
  H(e) ? ps.push(...e) : Nt && e.id === -1 ? Nt.splice(ls + 1, 0, e) : e.flags & 1 || (ps.push(e), e.flags |= 1), jo();
}
function mi(e, t, r = pt + 1) {
  for (; r < ze.length; r++) {
    const a = ze[r];
    if (a && a.flags & 2) {
      if (e && a.id !== e.uid)
        continue;
      ze.splice(r, 1), r--, a.flags & 4 && (a.flags &= -2), a(), a.flags & 4 || (a.flags &= -2);
    }
  }
}
function To(e) {
  if (ps.length) {
    const t = [...new Set(ps)].sort(
      (r, a) => Gs(r) - Gs(a)
    );
    if (ps.length = 0, Nt) {
      Nt.push(...t);
      return;
    }
    for (Nt = t, ls = 0; ls < Nt.length; ls++) {
      const r = Nt[ls];
      r.flags & 4 && (r.flags &= -2), r.flags & 8 || r(), r.flags &= -2;
    }
    Nt = null, ls = 0;
  }
}
const Gs = (e) => e.id == null ? e.flags & 2 ? -1 : 1 / 0 : e.id;
function Co(e) {
  try {
    for (pt = 0; pt < ze.length; pt++) {
      const t = ze[pt];
      t && !(t.flags & 8) && (t.flags & 4 && (t.flags &= -2), ir(
        t,
        t.i,
        t.i ? 15 : 14
      ), t.flags & 4 || (t.flags &= -2));
    }
  } finally {
    for (; pt < ze.length; pt++) {
      const t = ze[pt];
      t && (t.flags &= -2);
    }
    pt = -1, ze.length = 0, To(), Ar = null, (ze.length || ps.length) && Co();
  }
}
let Xe = null, Oo = null;
function Er(e) {
  const t = Xe;
  return Xe = e, Oo = e && e.type.__scopeId || null, t;
}
function wl(e, t = Xe, r) {
  if (!t || e._n)
    return e;
  const a = (...l) => {
    a._d && Si(-1);
    const u = Er(t);
    let s;
    try {
      s = e(...l);
    } finally {
      Er(u), a._d && Si(1);
    }
    return s;
  };
  return a._n = !0, a._c = !0, a._d = !0, a;
}
function vt(e, t) {
  if (Xe === null)
    return e;
  const r = Gr(Xe), a = e.dirs || (e.dirs = []);
  for (let l = 0; l < t.length; l++) {
    let [u, s, o, c = oe] = t[l];
    u && (B(u) && (u = {
      mounted: u,
      updated: u
    }), u.deep && $t(s), a.push({
      dir: u,
      instance: r,
      value: s,
      oldValue: void 0,
      arg: o,
      modifiers: c
    }));
  }
  return e;
}
function Jt(e, t, r, a) {
  const l = e.dirs, u = t && t.dirs;
  for (let s = 0; s < l.length; s++) {
    const o = l[s];
    u && (o.oldValue = u[s].value);
    let c = o.dir[a];
    c && (At(), yt(c, r, 8, [
      e.el,
      o,
      e,
      t
    ]), Et());
  }
}
const bl = Symbol("_vte"), kl = (e) => e.__isTeleport, Pl = Symbol("_leaveCb");
function Gn(e, t) {
  e.shapeFlag & 6 && e.component ? (e.transition = t, Gn(e.component.subTree, t)) : e.shapeFlag & 128 ? (e.ssContent.transition = t.clone(e.ssContent), e.ssFallback.transition = t.clone(e.ssFallback)) : e.transition = t;
}
function _o(e) {
  e.ids = [e.ids[0] + e.ids[2]++ + "-", 0, 0];
}
const jr = /* @__PURE__ */ new WeakMap();
function Hs(e, t, r, a, l = !1) {
  if (H(e)) {
    e.forEach(
      (h, k) => Hs(
        h,
        t && (H(t) ? t[k] : t),
        r,
        a,
        l
      )
    );
    return;
  }
  if (Vs(a) && !l) {
    a.shapeFlag & 512 && a.type.__asyncResolved && a.component.subTree.component && Hs(e, t, r, a.component.subTree);
    return;
  }
  const u = a.shapeFlag & 4 ? Gr(a.component) : a.el, s = l ? null : u, { i: o, r: c } = e, n = t && t.r, i = o.refs === oe ? o.refs = {} : o.refs, d = o.setupState, y = se(d), m = d === oe ? ro : (h) => re(y, h);
  if (n != null && n !== c) {
    if (hi(t), be(n))
      i[n] = null, m(n) && (d[n] = null);
    else if (_e(n)) {
      n.value = null;
      const h = t;
      h.k && (i[h.k] = null);
    }
  }
  if (B(c))
    ir(c, o, 12, [s, i]);
  else {
    const h = be(c), k = _e(c);
    if (h || k) {
      const E = () => {
        if (e.f) {
          const $ = h ? m(c) ? d[c] : i[c] : c.value;
          if (l)
            H($) && Ln($, u);
          else if (H($))
            $.includes(u) || $.push(u);
          else if (h)
            i[c] = [u], m(c) && (d[c] = i[c]);
          else {
            const j = [u];
            c.value = j, e.k && (i[e.k] = j);
          }
        } else h ? (i[c] = s, m(c) && (d[c] = s)) : k && (c.value = s, e.k && (i[e.k] = s));
      };
      if (s) {
        const $ = () => {
          E(), jr.delete(e);
        };
        $.id = -1, jr.set(e, $), Ze($, r);
      } else
        hi(e), E();
    }
  }
}
function hi(e) {
  const t = jr.get(e);
  t && (t.flags |= 8, jr.delete(e));
}
Vr().requestIdleCallback;
Vr().cancelIdleCallback;
const Vs = (e) => !!e.type.__asyncLoader, Mo = (e) => e.type.__isKeepAlive;
function $l(e, t) {
  No(e, "a", t);
}
function Il(e, t) {
  No(e, "da", t);
}
function No(e, t, r = Oe) {
  const a = e.__wdc || (e.__wdc = () => {
    let l = r;
    for (; l; ) {
      if (l.isDeactivated)
        return;
      l = l.parent;
    }
    return e();
  });
  if (Kr(t, a, r), r) {
    let l = r.parent;
    for (; l && l.parent; )
      Mo(l.parent.vnode) && Sl(a, t, r, l), l = l.parent;
  }
}
function Sl(e, t, r, a) {
  const l = Kr(
    t,
    e,
    a,
    !0
    /* prepend */
  );
  Lo(() => {
    Ln(a[t], l);
  }, r);
}
function Kr(e, t, r = Oe, a = !1) {
  if (r) {
    const l = r[e] || (r[e] = []), u = t.__weh || (t.__weh = (...s) => {
      At();
      const o = or(r), c = yt(t, r, e, s);
      return o(), Et(), c;
    });
    return a ? l.unshift(u) : l.push(u), u;
  }
}
const jt = (e) => (t, r = Oe) => {
  (!Ys || e === "sp") && Kr(e, (...a) => t(...a), r);
}, ql = jt("bm"), Xn = jt("m"), xl = jt(
  "bu"
), Al = jt("u"), Yn = jt(
  "bum"
), Lo = jt("um"), El = jt(
  "sp"
), jl = jt("rtg"), Tl = jt("rtc");
function Cl(e, t = Oe) {
  Kr("ec", e, t);
}
const Ol = "components";
function _l(e, t) {
  return Nl(Ol, e, !0, t) || e;
}
const Ml = Symbol.for("v-ndc");
function Nl(e, t, r = !0, a = !1) {
  const l = Xe || Oe;
  if (l) {
    const u = l.type;
    {
      const o = Su(
        u,
        !1
      );
      if (o && (o === t || o === rt(t) || o === Hr(rt(t))))
        return u;
    }
    const s = (
      // local registration
      // check instance[type] first which is resolved for options API
      yi(l[e] || u[e], t) || // global registration
      yi(l.appContext[e], t)
    );
    return !s && a ? u : s;
  }
}
function yi(e, t) {
  return e && (e[t] || e[rt(t)] || e[Hr(rt(t))]);
}
function Ue(e, t, r, a) {
  let l;
  const u = r, s = H(e);
  if (s || be(e)) {
    const o = s && ds(e);
    let c = !1, n = !1;
    o && (c = !st(e), n = Wt(e), e = Br(e)), l = new Array(e.length);
    for (let i = 0, d = e.length; i < d; i++)
      l[i] = t(
        c ? n ? qr(xe(e[i])) : xe(e[i]) : e[i],
        i,
        void 0,
        u
      );
  } else if (typeof e == "number") {
    l = new Array(e);
    for (let o = 0; o < e; o++)
      l[o] = t(o + 1, o, void 0, u);
  } else if (ce(e))
    if (e[Symbol.iterator])
      l = Array.from(
        e,
        (o, c) => t(o, c, void 0, u)
      );
    else {
      const o = Object.keys(e);
      l = new Array(o.length);
      for (let c = 0, n = o.length; c < n; c++) {
        const i = o[c];
        l[c] = t(e[i], i, c, u);
      }
    }
  else
    l = [];
  return l;
}
const In = (e) => e ? na(e) ? Gr(e) : In(e.parent) : null, Bs = (
  // Move PURE marker to new line to workaround compiler discarding it
  // due to type annotation
  /* @__PURE__ */ We(/* @__PURE__ */ Object.create(null), {
    $: (e) => e,
    $el: (e) => e.vnode.el,
    $data: (e) => e.data,
    $props: (e) => e.props,
    $attrs: (e) => e.attrs,
    $slots: (e) => e.slots,
    $refs: (e) => e.refs,
    $parent: (e) => In(e.parent),
    $root: (e) => In(e.root),
    $host: (e) => e.ce,
    $emit: (e) => e.emit,
    $options: (e) => zo(e),
    $forceUpdate: (e) => e.f || (e.f = () => {
      Jn(e.update);
    }),
    $nextTick: (e) => e.n || (e.n = Zn.bind(e.proxy)),
    $watch: (e) => nu.bind(e)
  })
), dn = (e, t) => e !== oe && !e.__isScriptSetup && re(e, t), Ll = {
  get({ _: e }, t) {
    if (t === "__v_skip")
      return !0;
    const { ctx: r, setupState: a, data: l, props: u, accessCache: s, type: o, appContext: c } = e;
    let n;
    if (t[0] !== "$") {
      const m = s[t];
      if (m !== void 0)
        switch (m) {
          case 1:
            return a[t];
          case 2:
            return l[t];
          case 4:
            return r[t];
          case 3:
            return u[t];
        }
      else {
        if (dn(a, t))
          return s[t] = 1, a[t];
        if (l !== oe && re(l, t))
          return s[t] = 2, l[t];
        if (
          // only cache other properties when instance has declared (thus stable)
          // props
          (n = e.propsOptions[0]) && re(n, t)
        )
          return s[t] = 3, u[t];
        if (r !== oe && re(r, t))
          return s[t] = 4, r[t];
        Sn && (s[t] = 0);
      }
    }
    const i = Bs[t];
    let d, y;
    if (i)
      return t === "$attrs" && Ce(e.attrs, "get", ""), i(e);
    if (
      // css module (injected by vue-loader)
      (d = o.__cssModules) && (d = d[t])
    )
      return d;
    if (r !== oe && re(r, t))
      return s[t] = 4, r[t];
    if (
      // global properties
      y = c.config.globalProperties, re(y, t)
    )
      return y[t];
  },
  set({ _: e }, t, r) {
    const { data: a, setupState: l, ctx: u } = e;
    return dn(l, t) ? (l[t] = r, !0) : a !== oe && re(a, t) ? (a[t] = r, !0) : re(e.props, t) || t[0] === "$" && t.slice(1) in e ? !1 : (u[t] = r, !0);
  },
  has({
    _: { data: e, setupState: t, accessCache: r, ctx: a, appContext: l, propsOptions: u, type: s }
  }, o) {
    let c, n;
    return !!(r[o] || e !== oe && o[0] !== "$" && re(e, o) || dn(t, o) || (c = u[0]) && re(c, o) || re(a, o) || re(Bs, o) || re(l.config.globalProperties, o) || (n = s.__cssModules) && n[o]);
  },
  defineProperty(e, t, r) {
    return r.get != null ? e._.accessCache[t] = 0 : re(r, "value") && this.set(e, t, r.value, null), Reflect.defineProperty(e, t, r);
  }
};
function gi(e) {
  return H(e) ? e.reduce(
    (t, r) => (t[r] = null, t),
    {}
  ) : e;
}
let Sn = !0;
function Dl(e) {
  const t = zo(e), r = e.proxy, a = e.ctx;
  Sn = !1, t.beforeCreate && vi(t.beforeCreate, e, "bc");
  const {
    // state
    data: l,
    computed: u,
    methods: s,
    watch: o,
    provide: c,
    inject: n,
    // lifecycle
    created: i,
    beforeMount: d,
    mounted: y,
    beforeUpdate: m,
    updated: h,
    activated: k,
    deactivated: E,
    beforeDestroy: $,
    beforeUnmount: j,
    destroyed: O,
    unmounted: N,
    render: U,
    renderTracked: Q,
    renderTriggered: fe,
    errorCaptured: ke,
    serverPrefetch: Ae,
    // public API
    expose: Pe,
    inheritAttrs: lt,
    // assets
    components: nt,
    directives: Tt,
    filters: Vt
  } = t;
  if (n && zl(n, a, null), s)
    for (const ee in s) {
      const G = s[ee];
      B(G) && (a[ee] = G.bind(r));
    }
  if (l) {
    const ee = l.call(r, r);
    ce(ee) && (e.data = Bn(ee));
  }
  if (Sn = !0, u)
    for (const ee in u) {
      const G = u[ee], Ee = B(G) ? G.bind(r, r) : B(G.get) ? G.get.bind(r, r) : mt, Y = !B(G) && B(G.set) ? G.set.bind(r) : mt, Re = De({
        get: Ee,
        set: Y
      });
      Object.defineProperty(a, ee, {
        enumerable: !0,
        configurable: !0,
        get: () => Re.value,
        set: (Se) => Re.value = Se
      });
    }
  if (o)
    for (const ee in o)
      Do(o[ee], a, r, ee);
  if (c) {
    const ee = B(c) ? c.call(r) : c;
    Reflect.ownKeys(ee).forEach((G) => {
      Bl(G, ee[G]);
    });
  }
  i && vi(i, e, "c");
  function J(ee, G) {
    H(G) ? G.forEach((Ee) => ee(Ee.bind(r))) : G && ee(G.bind(r));
  }
  if (J(ql, d), J(Xn, y), J(xl, m), J(Al, h), J($l, k), J(Il, E), J(Cl, ke), J(Tl, Q), J(jl, fe), J(Yn, j), J(Lo, N), J(El, Ae), H(Pe))
    if (Pe.length) {
      const ee = e.exposed || (e.exposed = {});
      Pe.forEach((G) => {
        Object.defineProperty(ee, G, {
          get: () => r[G],
          set: (Ee) => r[G] = Ee,
          enumerable: !0
        });
      });
    } else e.exposed || (e.exposed = {});
  U && e.render === mt && (e.render = U), lt != null && (e.inheritAttrs = lt), nt && (e.components = nt), Tt && (e.directives = Tt), Ae && _o(e);
}
function zl(e, t, r = mt) {
  H(e) && (e = qn(e));
  for (const a in e) {
    const l = e[a];
    let u;
    ce(l) ? "default" in l ? u = Pr(
      l.from || a,
      l.default,
      !0
    ) : u = Pr(l.from || a) : u = Pr(l), _e(u) ? Object.defineProperty(t, a, {
      enumerable: !0,
      configurable: !0,
      get: () => u.value,
      set: (s) => u.value = s
    }) : t[a] = u;
  }
}
function vi(e, t, r) {
  yt(
    H(e) ? e.map((a) => a.bind(t.proxy)) : e.bind(t.proxy),
    t,
    r
  );
}
function Do(e, t, r, a) {
  let l = a.includes(".") ? Yo(r, a) : () => r[a];
  if (be(e)) {
    const u = t[e];
    B(u) && ms(l, u);
  } else if (B(e))
    ms(l, e.bind(r));
  else if (ce(e))
    if (H(e))
      e.forEach((u) => Do(u, t, r, a));
    else {
      const u = B(e.handler) ? e.handler.bind(r) : t[e.handler];
      B(u) && ms(l, u, e);
    }
}
function zo(e) {
  const t = e.type, { mixins: r, extends: a } = t, {
    mixins: l,
    optionsCache: u,
    config: { optionMergeStrategies: s }
  } = e.appContext, o = u.get(t);
  let c;
  return o ? c = o : !l.length && !r && !a ? c = t : (c = {}, l.length && l.forEach(
    (n) => Tr(c, n, s, !0)
  ), Tr(c, t, s)), ce(t) && u.set(t, c), c;
}
function Tr(e, t, r, a = !1) {
  const { mixins: l, extends: u } = t;
  u && Tr(e, u, r, !0), l && l.forEach(
    (s) => Tr(e, s, r, !0)
  );
  for (const s in t)
    if (!(a && s === "expose")) {
      const o = Wl[s] || r && r[s];
      e[s] = o ? o(e[s], t[s]) : t[s];
    }
  return e;
}
const Wl = {
  data: wi,
  props: bi,
  emits: bi,
  // objects
  methods: Ls,
  computed: Ls,
  // lifecycle
  beforeCreate: Le,
  created: Le,
  beforeMount: Le,
  mounted: Le,
  beforeUpdate: Le,
  updated: Le,
  beforeDestroy: Le,
  beforeUnmount: Le,
  destroyed: Le,
  unmounted: Le,
  activated: Le,
  deactivated: Le,
  errorCaptured: Le,
  serverPrefetch: Le,
  // assets
  components: Ls,
  directives: Ls,
  // watch
  watch: Fl,
  // provide / inject
  provide: wi,
  inject: Rl
};
function wi(e, t) {
  return t ? e ? function() {
    return We(
      B(e) ? e.call(this, this) : e,
      B(t) ? t.call(this, this) : t
    );
  } : t : e;
}
function Rl(e, t) {
  return Ls(qn(e), qn(t));
}
function qn(e) {
  if (H(e)) {
    const t = {};
    for (let r = 0; r < e.length; r++)
      t[e[r]] = e[r];
    return t;
  }
  return e;
}
function Le(e, t) {
  return e ? [...new Set([].concat(e, t))] : t;
}
function Ls(e, t) {
  return e ? We(/* @__PURE__ */ Object.create(null), e, t) : t;
}
function bi(e, t) {
  return e ? H(e) && H(t) ? [.../* @__PURE__ */ new Set([...e, ...t])] : We(
    /* @__PURE__ */ Object.create(null),
    gi(e),
    gi(t ?? {})
  ) : t;
}
function Fl(e, t) {
  if (!e) return t;
  if (!t) return e;
  const r = We(/* @__PURE__ */ Object.create(null), e);
  for (const a in t)
    r[a] = Le(e[a], t[a]);
  return r;
}
function Wo() {
  return {
    app: null,
    config: {
      isNativeTag: ro,
      performance: !1,
      globalProperties: {},
      optionMergeStrategies: {},
      errorHandler: void 0,
      warnHandler: void 0,
      compilerOptions: {}
    },
    mixins: [],
    components: {},
    directives: {},
    provides: /* @__PURE__ */ Object.create(null),
    optionsCache: /* @__PURE__ */ new WeakMap(),
    propsCache: /* @__PURE__ */ new WeakMap(),
    emitsCache: /* @__PURE__ */ new WeakMap()
  };
}
let Hl = 0;
function Vl(e, t) {
  return function(a, l = null) {
    B(a) || (a = We({}, a)), l != null && !ce(l) && (l = null);
    const u = Wo(), s = /* @__PURE__ */ new WeakSet(), o = [];
    let c = !1;
    const n = u.app = {
      _uid: Hl++,
      _component: a,
      _props: l,
      _container: null,
      _context: u,
      _instance: null,
      version: xu,
      get config() {
        return u.config;
      },
      set config(i) {
      },
      use(i, ...d) {
        return s.has(i) || (i && B(i.install) ? (s.add(i), i.install(n, ...d)) : B(i) && (s.add(i), i(n, ...d))), n;
      },
      mixin(i) {
        return u.mixins.includes(i) || u.mixins.push(i), n;
      },
      component(i, d) {
        return d ? (u.components[i] = d, n) : u.components[i];
      },
      directive(i, d) {
        return d ? (u.directives[i] = d, n) : u.directives[i];
      },
      mount(i, d, y) {
        if (!c) {
          const m = n._ceVNode || Ie(a, l);
          return m.appContext = u, y === !0 ? y = "svg" : y === !1 && (y = void 0), e(m, i, y), c = !0, n._container = i, i.__vue_app__ = n, Gr(m.component);
        }
      },
      onUnmount(i) {
        o.push(i);
      },
      unmount() {
        c && (yt(
          o,
          n._instance,
          16
        ), e(null, n._container), delete n._container.__vue_app__);
      },
      provide(i, d) {
        return u.provides[i] = d, n;
      },
      runWithContext(i) {
        const d = fs;
        fs = n;
        try {
          return i();
        } finally {
          fs = d;
        }
      }
    };
    return n;
  };
}
let fs = null;
function Bl(e, t) {
  if (Oe) {
    let r = Oe.provides;
    const a = Oe.parent && Oe.parent.provides;
    a === r && (r = Oe.provides = Object.create(a)), r[e] = t;
  }
}
function Pr(e, t, r = !1) {
  const a = bu();
  if (a || fs) {
    let l = fs ? fs._context.provides : a ? a.parent == null || a.ce ? a.vnode.appContext && a.vnode.appContext.provides : a.parent.provides : void 0;
    if (l && e in l)
      return l[e];
    if (arguments.length > 1)
      return r && B(t) ? t.call(a && a.proxy) : t;
  }
}
const Ro = {}, Fo = () => Object.create(Ro), Ho = (e) => Object.getPrototypeOf(e) === Ro;
function Ul(e, t, r, a = !1) {
  const l = {}, u = Fo();
  e.propsDefaults = /* @__PURE__ */ Object.create(null), Vo(e, t, l, u);
  for (const s in e.propsOptions[0])
    s in l || (l[s] = void 0);
  r ? e.props = a ? l : al(l) : e.type.props ? e.props = l : e.props = u, e.attrs = u;
}
function Kl(e, t, r, a) {
  const {
    props: l,
    attrs: u,
    vnode: { patchFlag: s }
  } = e, o = se(l), [c] = e.propsOptions;
  let n = !1;
  if (
    // always force full diff in dev
    // - #1942 if hmr is enabled with sfc component
    // - vite#872 non-sfc component used by sfc component
    (a || s > 0) && !(s & 16)
  ) {
    if (s & 8) {
      const i = e.vnode.dynamicProps;
      for (let d = 0; d < i.length; d++) {
        let y = i[d];
        if (Zr(e.emitsOptions, y))
          continue;
        const m = t[y];
        if (c)
          if (re(u, y))
            m !== u[y] && (u[y] = m, n = !0);
          else {
            const h = rt(y);
            l[h] = xn(
              c,
              o,
              h,
              m,
              e,
              !1
            );
          }
        else
          m !== u[y] && (u[y] = m, n = !0);
      }
    }
  } else {
    Vo(e, t, l, u) && (n = !0);
    let i;
    for (const d in o)
      (!t || // for camelCase
      !re(t, d) && // it's possible the original props was passed in as kebab-case
      // and converted to camelCase (#955)
      ((i = Ht(d)) === d || !re(t, i))) && (c ? r && // for camelCase
      (r[d] !== void 0 || // for kebab-case
      r[i] !== void 0) && (l[d] = xn(
        c,
        o,
        d,
        void 0,
        e,
        !0
      )) : delete l[d]);
    if (u !== o)
      for (const d in u)
        (!t || !re(t, d)) && (delete u[d], n = !0);
  }
  n && Pt(e.attrs, "set", "");
}
function Vo(e, t, r, a) {
  const [l, u] = e.propsOptions;
  let s = !1, o;
  if (t)
    for (let c in t) {
      if (Ws(c))
        continue;
      const n = t[c];
      let i;
      l && re(l, i = rt(c)) ? !u || !u.includes(i) ? r[i] = n : (o || (o = {}))[i] = n : Zr(e.emitsOptions, c) || (!(c in a) || n !== a[c]) && (a[c] = n, s = !0);
    }
  if (u) {
    const c = se(r), n = o || oe;
    for (let i = 0; i < u.length; i++) {
      const d = u[i];
      r[d] = xn(
        l,
        c,
        d,
        n[d],
        e,
        !re(n, d)
      );
    }
  }
  return s;
}
function xn(e, t, r, a, l, u) {
  const s = e[r];
  if (s != null) {
    const o = re(s, "default");
    if (o && a === void 0) {
      const c = s.default;
      if (s.type !== Function && !s.skipFactory && B(c)) {
        const { propsDefaults: n } = l;
        if (r in n)
          a = n[r];
        else {
          const i = or(l);
          a = n[r] = c.call(
            null,
            t
          ), i();
        }
      } else
        a = c;
      l.ce && l.ce._setProp(r, a);
    }
    s[
      0
      /* shouldCast */
    ] && (u && !o ? a = !1 : s[
      1
      /* shouldCastTrue */
    ] && (a === "" || a === Ht(r)) && (a = !0));
  }
  return a;
}
const Zl = /* @__PURE__ */ new WeakMap();
function Bo(e, t, r = !1) {
  const a = r ? Zl : t.propsCache, l = a.get(e);
  if (l)
    return l;
  const u = e.props, s = {}, o = [];
  let c = !1;
  if (!B(e)) {
    const i = (d) => {
      c = !0;
      const [y, m] = Bo(d, t, !0);
      We(s, y), m && o.push(...m);
    };
    !r && t.mixins.length && t.mixins.forEach(i), e.extends && i(e.extends), e.mixins && e.mixins.forEach(i);
  }
  if (!u && !c)
    return ce(e) && a.set(e, us), us;
  if (H(u))
    for (let i = 0; i < u.length; i++) {
      const d = rt(u[i]);
      ki(d) && (s[d] = oe);
    }
  else if (u)
    for (const i in u) {
      const d = rt(i);
      if (ki(d)) {
        const y = u[i], m = s[d] = H(y) || B(y) ? { type: y } : We({}, y), h = m.type;
        let k = !1, E = !0;
        if (H(h))
          for (let $ = 0; $ < h.length; ++$) {
            const j = h[$], O = B(j) && j.name;
            if (O === "Boolean") {
              k = !0;
              break;
            } else O === "String" && (E = !1);
          }
        else
          k = B(h) && h.name === "Boolean";
        m[
          0
          /* shouldCast */
        ] = k, m[
          1
          /* shouldCastTrue */
        ] = E, (k || re(m, "default")) && o.push(d);
      }
    }
  const n = [s, o];
  return ce(e) && a.set(e, n), n;
}
function ki(e) {
  return e[0] !== "$" && !Ws(e);
}
const Qn = (e) => e === "_" || e === "_ctx" || e === "$stable", ei = (e) => H(e) ? e.map(ft) : [ft(e)], Jl = (e, t, r) => {
  if (t._n)
    return t;
  const a = wl((...l) => ei(t(...l)), r);
  return a._c = !1, a;
}, Uo = (e, t, r) => {
  const a = e._ctx;
  for (const l in e) {
    if (Qn(l)) continue;
    const u = e[l];
    if (B(u))
      t[l] = Jl(l, u, a);
    else if (u != null) {
      const s = ei(u);
      t[l] = () => s;
    }
  }
}, Ko = (e, t) => {
  const r = ei(t);
  e.slots.default = () => r;
}, Zo = (e, t, r) => {
  for (const a in t)
    (r || !Qn(a)) && (e[a] = t[a]);
}, Gl = (e, t, r) => {
  const a = e.slots = Fo();
  if (e.vnode.shapeFlag & 32) {
    const l = t._;
    l ? (Zo(a, t, r), r && ao(a, "_", l, !0)) : Uo(t, a);
  } else t && Ko(e, t);
}, Xl = (e, t, r) => {
  const { vnode: a, slots: l } = e;
  let u = !0, s = oe;
  if (a.shapeFlag & 32) {
    const o = t._;
    o ? r && o === 1 ? u = !1 : Zo(l, t, r) : (u = !t.$stable, Uo(t, l)), s = t;
  } else t && (Ko(e, t), s = { default: 1 });
  if (u)
    for (const o in l)
      !Qn(o) && s[o] == null && delete l[o];
}, Ze = pu;
function Yl(e) {
  return Ql(e);
}
function Ql(e, t) {
  const r = Vr();
  r.__VUE__ = !0;
  const {
    insert: a,
    remove: l,
    patchProp: u,
    createElement: s,
    createText: o,
    createComment: c,
    setText: n,
    setElementText: i,
    parentNode: d,
    nextSibling: y,
    setScopeId: m = mt,
    insertStaticContent: h
  } = e, k = (g, w, P, q = null, I = null, S = null, L = void 0, _ = null, C = !!w.dynamicChildren) => {
    if (g === w)
      return;
    g && !Os(g, w) && (q = Ot(g), Se(g, I, S, !0), g = null), w.patchFlag === -2 && (C = !1, w.dynamicChildren = null);
    const { type: x, ref: R, shapeFlag: D } = w;
    switch (x) {
      case Jr:
        E(g, w, P, q);
        break;
      case Rt:
        $(g, w, P, q);
        break;
      case fn:
        g == null && j(w, P, q, L);
        break;
      case ie:
        nt(
          g,
          w,
          P,
          q,
          I,
          S,
          L,
          _,
          C
        );
        break;
      default:
        D & 1 ? U(
          g,
          w,
          P,
          q,
          I,
          S,
          L,
          _,
          C
        ) : D & 6 ? Tt(
          g,
          w,
          P,
          q,
          I,
          S,
          L,
          _,
          C
        ) : (D & 64 || D & 128) && x.process(
          g,
          w,
          P,
          q,
          I,
          S,
          L,
          _,
          C,
          Kt
        );
    }
    R != null && I ? Hs(R, g && g.ref, S, w || g, !w) : R == null && g && g.ref != null && Hs(g.ref, null, S, g, !0);
  }, E = (g, w, P, q) => {
    if (g == null)
      a(
        w.el = o(w.children),
        P,
        q
      );
    else {
      const I = w.el = g.el;
      w.children !== g.children && n(I, w.children);
    }
  }, $ = (g, w, P, q) => {
    g == null ? a(
      w.el = c(w.children || ""),
      P,
      q
    ) : w.el = g.el;
  }, j = (g, w, P, q) => {
    [g.el, g.anchor] = h(
      g.children,
      w,
      P,
      q,
      g.el,
      g.anchor
    );
  }, O = ({ el: g, anchor: w }, P, q) => {
    let I;
    for (; g && g !== w; )
      I = y(g), a(g, P, q), g = I;
    a(w, P, q);
  }, N = ({ el: g, anchor: w }) => {
    let P;
    for (; g && g !== w; )
      P = y(g), l(g), g = P;
    l(w);
  }, U = (g, w, P, q, I, S, L, _, C) => {
    w.type === "svg" ? L = "svg" : w.type === "math" && (L = "mathml"), g == null ? Q(
      w,
      P,
      q,
      I,
      S,
      L,
      _,
      C
    ) : Ae(
      g,
      w,
      I,
      S,
      L,
      _,
      C
    );
  }, Q = (g, w, P, q, I, S, L, _) => {
    let C, x;
    const { props: R, shapeFlag: D, transition: W, dirs: z } = g;
    if (C = g.el = s(
      g.type,
      S,
      R && R.is,
      R
    ), D & 8 ? i(C, g.children) : D & 16 && ke(
      g.children,
      C,
      null,
      q,
      I,
      pn(g, S),
      L,
      _
    ), z && Jt(g, null, q, "created"), fe(C, g, g.scopeId, L, q), R) {
      for (const ne in R)
        ne !== "value" && !Ws(ne) && u(C, ne, null, R[ne], S, q);
      "value" in R && u(C, "value", null, R.value, S), (x = R.onVnodeBeforeMount) && dt(x, q, g);
    }
    z && Jt(g, null, q, "beforeMount");
    const Z = eu(I, W);
    Z && W.beforeEnter(C), a(C, w, P), ((x = R && R.onVnodeMounted) || Z || z) && Ze(() => {
      x && dt(x, q, g), Z && W.enter(C), z && Jt(g, null, q, "mounted");
    }, I);
  }, fe = (g, w, P, q, I) => {
    if (P && m(g, P), q)
      for (let S = 0; S < q.length; S++)
        m(g, q[S]);
    if (I) {
      let S = I.subTree;
      if (w === S || ea(S.type) && (S.ssContent === w || S.ssFallback === w)) {
        const L = I.vnode;
        fe(
          g,
          L,
          L.scopeId,
          L.slotScopeIds,
          I.parent
        );
      }
    }
  }, ke = (g, w, P, q, I, S, L, _, C = 0) => {
    for (let x = C; x < g.length; x++) {
      const R = g[x] = _ ? Lt(g[x]) : ft(g[x]);
      k(
        null,
        R,
        w,
        P,
        q,
        I,
        S,
        L,
        _
      );
    }
  }, Ae = (g, w, P, q, I, S, L) => {
    const _ = w.el = g.el;
    let { patchFlag: C, dynamicChildren: x, dirs: R } = w;
    C |= g.patchFlag & 16;
    const D = g.props || oe, W = w.props || oe;
    let z;
    if (P && Gt(P, !1), (z = W.onVnodeBeforeUpdate) && dt(z, P, w, g), R && Jt(w, g, P, "beforeUpdate"), P && Gt(P, !0), (D.innerHTML && W.innerHTML == null || D.textContent && W.textContent == null) && i(_, ""), x ? Pe(
      g.dynamicChildren,
      x,
      _,
      P,
      q,
      pn(w, I),
      S
    ) : L || G(
      g,
      w,
      _,
      null,
      P,
      q,
      pn(w, I),
      S,
      !1
    ), C > 0) {
      if (C & 16)
        lt(_, D, W, P, I);
      else if (C & 2 && D.class !== W.class && u(_, "class", null, W.class, I), C & 4 && u(_, "style", D.style, W.style, I), C & 8) {
        const Z = w.dynamicProps;
        for (let ne = 0; ne < Z.length; ne++) {
          const te = Z[ne], he = D[te], qe = W[te];
          (qe !== he || te === "value") && u(_, te, he, qe, I, P);
        }
      }
      C & 1 && g.children !== w.children && i(_, w.children);
    } else !L && x == null && lt(_, D, W, P, I);
    ((z = W.onVnodeUpdated) || R) && Ze(() => {
      z && dt(z, P, w, g), R && Jt(w, g, P, "updated");
    }, q);
  }, Pe = (g, w, P, q, I, S, L) => {
    for (let _ = 0; _ < w.length; _++) {
      const C = g[_], x = w[_], R = (
        // oldVNode may be an errored async setup() component inside Suspense
        // which will not have a mounted element
        C.el && // - In the case of a Fragment, we need to provide the actual parent
        // of the Fragment itself so it can move its children.
        (C.type === ie || // - In the case of different nodes, there is going to be a replacement
        // which also requires the correct parent container
        !Os(C, x) || // - In the case of a component, it could contain anything.
        C.shapeFlag & 198) ? d(C.el) : (
          // In other cases, the parent container is not actually used so we
          // just pass the block element here to avoid a DOM parentNode call.
          P
        )
      );
      k(
        C,
        x,
        R,
        null,
        q,
        I,
        S,
        L,
        !0
      );
    }
  }, lt = (g, w, P, q, I) => {
    if (w !== P) {
      if (w !== oe)
        for (const S in w)
          !Ws(S) && !(S in P) && u(
            g,
            S,
            w[S],
            null,
            I,
            q
          );
      for (const S in P) {
        if (Ws(S)) continue;
        const L = P[S], _ = w[S];
        L !== _ && S !== "value" && u(g, S, _, L, I, q);
      }
      "value" in P && u(g, "value", w.value, P.value, I);
    }
  }, nt = (g, w, P, q, I, S, L, _, C) => {
    const x = w.el = g ? g.el : o(""), R = w.anchor = g ? g.anchor : o("");
    let { patchFlag: D, dynamicChildren: W, slotScopeIds: z } = w;
    z && (_ = _ ? _.concat(z) : z), g == null ? (a(x, P, q), a(R, P, q), ke(
      // #10007
      // such fragment like `<></>` will be compiled into
      // a fragment which doesn't have a children.
      // In this case fallback to an empty array
      w.children || [],
      P,
      R,
      I,
      S,
      L,
      _,
      C
    )) : D > 0 && D & 64 && W && // #2715 the previous fragment could've been a BAILed one as a result
    // of renderSlot() with no valid children
    g.dynamicChildren ? (Pe(
      g.dynamicChildren,
      W,
      P,
      I,
      S,
      L,
      _
    ), // #2080 if the stable fragment has a key, it's a <template v-for> that may
    //  get moved around. Make sure all root level vnodes inherit el.
    // #2134 or if it's a component root, it may also get moved around
    // as the component is being moved.
    (w.key != null || I && w === I.subTree) && Jo(
      g,
      w,
      !0
      /* shallow */
    )) : G(
      g,
      w,
      P,
      R,
      I,
      S,
      L,
      _,
      C
    );
  }, Tt = (g, w, P, q, I, S, L, _, C) => {
    w.slotScopeIds = _, g == null ? w.shapeFlag & 512 ? I.ctx.activate(
      w,
      P,
      q,
      L,
      C
    ) : Vt(
      w,
      P,
      q,
      I,
      S,
      L,
      C
    ) : Es(g, w, C);
  }, Vt = (g, w, P, q, I, S, L) => {
    const _ = g.component = wu(
      g,
      q,
      I
    );
    if (Mo(g) && (_.ctx.renderer = Kt), ku(_, !1, L), _.asyncDep) {
      if (I && I.registerDep(_, J, L), !g.el) {
        const C = _.subTree = Ie(Rt);
        $(null, C, w, P), g.placeholder = C.el;
      }
    } else
      J(
        _,
        g,
        w,
        P,
        I,
        S,
        L
      );
  }, Es = (g, w, P) => {
    const q = w.component = g.component;
    if (cu(g, w, P))
      if (q.asyncDep && !q.asyncResolved) {
        ee(q, w, P);
        return;
      } else
        q.next = w, q.update();
    else
      w.el = g.el, q.vnode = w;
  }, J = (g, w, P, q, I, S, L) => {
    const _ = () => {
      if (g.isMounted) {
        let { next: D, bu: W, u: z, parent: Z, vnode: ne } = g;
        {
          const je = Go(g);
          if (je) {
            D && (D.el = ne.el, ee(g, D, L)), je.asyncDep.then(() => {
              g.isUnmounted || _();
            });
            return;
          }
        }
        let te = D, he;
        Gt(g, !1), D ? (D.el = ne.el, ee(g, D, L)) : D = ne, W && kr(W), (he = D.props && D.props.onVnodeBeforeUpdate) && dt(he, Z, D, ne), Gt(g, !0);
        const qe = $i(g), Ke = g.subTree;
        g.subTree = qe, k(
          Ke,
          qe,
          // parent may have changed if it's in a teleport
          d(Ke.el),
          // anchor may have changed if it's in a fragment
          Ot(Ke),
          g,
          I,
          S
        ), D.el = qe.el, te === null && du(g, qe.el), z && Ze(z, I), (he = D.props && D.props.onVnodeUpdated) && Ze(
          () => dt(he, Z, D, ne),
          I
        );
      } else {
        let D;
        const { el: W, props: z } = w, { bm: Z, m: ne, parent: te, root: he, type: qe } = g, Ke = Vs(w);
        Gt(g, !1), Z && kr(Z), !Ke && (D = z && z.onVnodeBeforeMount) && dt(D, te, w), Gt(g, !0);
        {
          he.ce && // @ts-expect-error _def is private
          he.ce._def.shadowRoot !== !1 && he.ce._injectChildStyle(qe);
          const je = g.subTree = $i(g);
          k(
            null,
            je,
            P,
            q,
            g,
            I,
            S
          ), w.el = je.el;
        }
        if (ne && Ze(ne, I), !Ke && (D = z && z.onVnodeMounted)) {
          const je = w;
          Ze(
            () => dt(D, te, je),
            I
          );
        }
        (w.shapeFlag & 256 || te && Vs(te.vnode) && te.vnode.shapeFlag & 256) && g.a && Ze(g.a, I), g.isMounted = !0, w = P = q = null;
      }
    };
    g.scope.on();
    const C = g.effect = new po(_);
    g.scope.off();
    const x = g.update = C.run.bind(C), R = g.job = C.runIfDirty.bind(C);
    R.i = g, R.id = g.uid, C.scheduler = () => Jn(R), Gt(g, !0), x();
  }, ee = (g, w, P) => {
    w.component = g;
    const q = g.vnode.props;
    g.vnode = w, g.next = null, Kl(g, w.props, q, P), Xl(g, w.children, P), At(), mi(g), Et();
  }, G = (g, w, P, q, I, S, L, _, C = !1) => {
    const x = g && g.children, R = g ? g.shapeFlag : 0, D = w.children, { patchFlag: W, shapeFlag: z } = w;
    if (W > 0) {
      if (W & 128) {
        Y(
          x,
          D,
          P,
          q,
          I,
          S,
          L,
          _,
          C
        );
        return;
      } else if (W & 256) {
        Ee(
          x,
          D,
          P,
          q,
          I,
          S,
          L,
          _,
          C
        );
        return;
      }
    }
    z & 8 ? (R & 16 && Ct(x, I, S), D !== x && i(P, D)) : R & 16 ? z & 16 ? Y(
      x,
      D,
      P,
      q,
      I,
      S,
      L,
      _,
      C
    ) : Ct(x, I, S, !0) : (R & 8 && i(P, ""), z & 16 && ke(
      D,
      P,
      q,
      I,
      S,
      L,
      _,
      C
    ));
  }, Ee = (g, w, P, q, I, S, L, _, C) => {
    g = g || us, w = w || us;
    const x = g.length, R = w.length, D = Math.min(x, R);
    let W;
    for (W = 0; W < D; W++) {
      const z = w[W] = C ? Lt(w[W]) : ft(w[W]);
      k(
        g[W],
        z,
        P,
        null,
        I,
        S,
        L,
        _,
        C
      );
    }
    x > R ? Ct(
      g,
      I,
      S,
      !0,
      !1,
      D
    ) : ke(
      w,
      P,
      q,
      I,
      S,
      L,
      _,
      C,
      D
    );
  }, Y = (g, w, P, q, I, S, L, _, C) => {
    let x = 0;
    const R = w.length;
    let D = g.length - 1, W = R - 1;
    for (; x <= D && x <= W; ) {
      const z = g[x], Z = w[x] = C ? Lt(w[x]) : ft(w[x]);
      if (Os(z, Z))
        k(
          z,
          Z,
          P,
          null,
          I,
          S,
          L,
          _,
          C
        );
      else
        break;
      x++;
    }
    for (; x <= D && x <= W; ) {
      const z = g[D], Z = w[W] = C ? Lt(w[W]) : ft(w[W]);
      if (Os(z, Z))
        k(
          z,
          Z,
          P,
          null,
          I,
          S,
          L,
          _,
          C
        );
      else
        break;
      D--, W--;
    }
    if (x > D) {
      if (x <= W) {
        const z = W + 1, Z = z < R ? w[z].el : q;
        for (; x <= W; )
          k(
            null,
            w[x] = C ? Lt(w[x]) : ft(w[x]),
            P,
            Z,
            I,
            S,
            L,
            _,
            C
          ), x++;
      }
    } else if (x > W)
      for (; x <= D; )
        Se(g[x], I, S, !0), x++;
    else {
      const z = x, Z = x, ne = /* @__PURE__ */ new Map();
      for (x = Z; x <= W; x++) {
        const Me = w[x] = C ? Lt(w[x]) : ft(w[x]);
        Me.key != null && ne.set(Me.key, x);
      }
      let te, he = 0;
      const qe = W - Z + 1;
      let Ke = !1, je = 0;
      const ut = new Array(qe);
      for (x = 0; x < qe; x++) ut[x] = 0;
      for (x = z; x <= D; x++) {
        const Me = g[x];
        if (he >= qe) {
          Se(Me, I, S, !0);
          continue;
        }
        let et;
        if (Me.key != null)
          et = ne.get(Me.key);
        else
          for (te = Z; te <= W; te++)
            if (ut[te - Z] === 0 && Os(Me, w[te])) {
              et = te;
              break;
            }
        et === void 0 ? Se(Me, I, S, !0) : (ut[et - Z] = x + 1, et >= je ? je = et : Ke = !0, k(
          Me,
          w[et],
          P,
          null,
          I,
          S,
          L,
          _,
          C
        ), he++);
      }
      const Zt = Ke ? tu(ut) : us;
      for (te = Zt.length - 1, x = qe - 1; x >= 0; x--) {
        const Me = Z + x, et = w[Me], ur = w[Me + 1], ct = Me + 1 < R ? (
          // #13559, fallback to el placeholder for unresolved async component
          ur.el || ur.placeholder
        ) : q;
        ut[x] === 0 ? k(
          null,
          et,
          P,
          ct,
          I,
          S,
          L,
          _,
          C
        ) : Ke && (te < 0 || x !== Zt[te] ? Re(et, P, ct, 2) : te--);
      }
    }
  }, Re = (g, w, P, q, I = null) => {
    const { el: S, type: L, transition: _, children: C, shapeFlag: x } = g;
    if (x & 6) {
      Re(g.component.subTree, w, P, q);
      return;
    }
    if (x & 128) {
      g.suspense.move(w, P, q);
      return;
    }
    if (x & 64) {
      L.move(g, w, P, Kt);
      return;
    }
    if (L === ie) {
      a(S, w, P);
      for (let D = 0; D < C.length; D++)
        Re(C[D], w, P, q);
      a(g.anchor, w, P);
      return;
    }
    if (L === fn) {
      O(g, w, P);
      return;
    }
    if (q !== 2 && x & 1 && _)
      if (q === 0)
        _.beforeEnter(S), a(S, w, P), Ze(() => _.enter(S), I);
      else {
        const { leave: D, delayLeave: W, afterLeave: z } = _, Z = () => {
          g.ctx.isUnmounted ? l(S) : a(S, w, P);
        }, ne = () => {
          S._isLeaving && S[Pl](
            !0
            /* cancelled */
          ), D(S, () => {
            Z(), z && z();
          });
        };
        W ? W(S, Z, ne) : ne();
      }
    else
      a(S, w, P);
  }, Se = (g, w, P, q = !1, I = !1) => {
    const {
      type: S,
      props: L,
      ref: _,
      children: C,
      dynamicChildren: x,
      shapeFlag: R,
      patchFlag: D,
      dirs: W,
      cacheIndex: z
    } = g;
    if (D === -2 && (I = !1), _ != null && (At(), Hs(_, null, P, g, !0), Et()), z != null && (w.renderCache[z] = void 0), R & 256) {
      w.ctx.deactivate(g);
      return;
    }
    const Z = R & 1 && W, ne = !Vs(g);
    let te;
    if (ne && (te = L && L.onVnodeBeforeUnmount) && dt(te, w, g), R & 6)
      Ut(g.component, P, q);
    else {
      if (R & 128) {
        g.suspense.unmount(P, q);
        return;
      }
      Z && Jt(g, null, w, "beforeUnmount"), R & 64 ? g.type.remove(
        g,
        w,
        P,
        Kt,
        q
      ) : x && // #5154
      // when v-once is used inside a block, setBlockTracking(-1) marks the
      // parent block with hasOnce: true
      // so that it doesn't take the fast path during unmount - otherwise
      // components nested in v-once are never unmounted.
      !x.hasOnce && // #1153: fast path should not be taken for non-stable (v-for) fragments
      (S !== ie || D > 0 && D & 64) ? Ct(
        x,
        w,
        P,
        !1,
        !0
      ) : (S === ie && D & 384 || !I && R & 16) && Ct(C, w, P), q && ae(g);
    }
    (ne && (te = L && L.onVnodeUnmounted) || Z) && Ze(() => {
      te && dt(te, w, g), Z && Jt(g, null, w, "unmounted");
    }, P);
  }, ae = (g) => {
    const { type: w, el: P, anchor: q, transition: I } = g;
    if (w === ie) {
      Bt(P, q);
      return;
    }
    if (w === fn) {
      N(g);
      return;
    }
    const S = () => {
      l(P), I && !I.persisted && I.afterLeave && I.afterLeave();
    };
    if (g.shapeFlag & 1 && I && !I.persisted) {
      const { leave: L, delayLeave: _ } = I, C = () => L(P, S);
      _ ? _(g.el, S, C) : C();
    } else
      S();
  }, Bt = (g, w) => {
    let P;
    for (; g !== w; )
      P = y(g), l(g), g = P;
    l(w);
  }, Ut = (g, w, P) => {
    const { bum: q, scope: I, job: S, subTree: L, um: _, m: C, a: x } = g;
    Pi(C), Pi(x), q && kr(q), I.stop(), S && (S.flags |= 8, Se(L, g, w, P)), _ && Ze(_, w), Ze(() => {
      g.isUnmounted = !0;
    }, w);
  }, Ct = (g, w, P, q = !1, I = !1, S = 0) => {
    for (let L = S; L < g.length; L++)
      Se(g[L], w, P, q, I);
  }, Ot = (g) => {
    if (g.shapeFlag & 6)
      return Ot(g.component.subTree);
    if (g.shapeFlag & 128)
      return g.suspense.next();
    const w = y(g.anchor || g.el), P = w && w[bl];
    return P ? y(P) : w;
  };
  let Fe = !1;
  const Qe = (g, w, P) => {
    g == null ? w._vnode && Se(w._vnode, null, null, !0) : k(
      w._vnode || null,
      g,
      w,
      null,
      null,
      null,
      P
    ), w._vnode = g, Fe || (Fe = !0, mi(), To(), Fe = !1);
  }, Kt = {
    p: k,
    um: Se,
    m: Re,
    r: ae,
    mt: Vt,
    mc: ke,
    pc: G,
    pbc: Pe,
    n: Ot,
    o: e
  };
  return {
    render: Qe,
    hydrate: void 0,
    createApp: Vl(Qe)
  };
}
function pn({ type: e, props: t }, r) {
  return r === "svg" && e === "foreignObject" || r === "mathml" && e === "annotation-xml" && t && t.encoding && t.encoding.includes("html") ? void 0 : r;
}
function Gt({ effect: e, job: t }, r) {
  r ? (e.flags |= 32, t.flags |= 4) : (e.flags &= -33, t.flags &= -5);
}
function eu(e, t) {
  return (!e || e && !e.pendingBranch) && t && !t.persisted;
}
function Jo(e, t, r = !1) {
  const a = e.children, l = t.children;
  if (H(a) && H(l))
    for (let u = 0; u < a.length; u++) {
      const s = a[u];
      let o = l[u];
      o.shapeFlag & 1 && !o.dynamicChildren && ((o.patchFlag <= 0 || o.patchFlag === 32) && (o = l[u] = Lt(l[u]), o.el = s.el), !r && o.patchFlag !== -2 && Jo(s, o)), o.type === Jr && // avoid cached text nodes retaining detached dom nodes
      o.patchFlag !== -1 && (o.el = s.el), o.type === Rt && !o.el && (o.el = s.el);
    }
}
function tu(e) {
  const t = e.slice(), r = [0];
  let a, l, u, s, o;
  const c = e.length;
  for (a = 0; a < c; a++) {
    const n = e[a];
    if (n !== 0) {
      if (l = r[r.length - 1], e[l] < n) {
        t[a] = l, r.push(a);
        continue;
      }
      for (u = 0, s = r.length - 1; u < s; )
        o = u + s >> 1, e[r[o]] < n ? u = o + 1 : s = o;
      n < e[r[u]] && (u > 0 && (t[a] = r[u - 1]), r[u] = a);
    }
  }
  for (u = r.length, s = r[u - 1]; u-- > 0; )
    r[u] = s, s = t[s];
  return r;
}
function Go(e) {
  const t = e.subTree.component;
  if (t)
    return t.asyncDep && !t.asyncResolved ? t : Go(t);
}
function Pi(e) {
  if (e)
    for (let t = 0; t < e.length; t++)
      e[t].flags |= 8;
}
const su = Symbol.for("v-scx"), ru = () => Pr(su);
function ms(e, t, r) {
  return Xo(e, t, r);
}
function Xo(e, t, r = oe) {
  const { immediate: a, deep: l, flush: u, once: s } = r, o = We({}, r), c = t && a || !t && u !== "post";
  let n;
  if (Ys) {
    if (u === "sync") {
      const m = ru();
      n = m.__watcherHandles || (m.__watcherHandles = []);
    } else if (!c) {
      const m = () => {
      };
      return m.stop = mt, m.resume = mt, m.pause = mt, m;
    }
  }
  const i = Oe;
  o.call = (m, h, k) => yt(m, i, h, k);
  let d = !1;
  u === "post" ? o.scheduler = (m) => {
    Ze(m, i && i.suspense);
  } : u !== "sync" && (d = !0, o.scheduler = (m, h) => {
    h ? m() : Jn(m);
  }), o.augmentJob = (m) => {
    t && (m.flags |= 4), d && (m.flags |= 2, i && (m.id = i.uid, m.i = i));
  };
  const y = hl(e, t, o);
  return Ys && (n ? n.push(y) : c && y()), y;
}
function nu(e, t, r) {
  const a = this.proxy, l = be(e) ? e.includes(".") ? Yo(a, e) : () => a[e] : e.bind(a, a);
  let u;
  B(t) ? u = t : (u = t.handler, r = t);
  const s = or(this), o = Xo(l, u.bind(a), r);
  return s(), o;
}
function Yo(e, t) {
  const r = t.split(".");
  return () => {
    let a = e;
    for (let l = 0; l < r.length && a; l++)
      a = a[r[l]];
    return a;
  };
}
const iu = (e, t) => t === "modelValue" || t === "model-value" ? e.modelModifiers : e[`${t}Modifiers`] || e[`${rt(t)}Modifiers`] || e[`${Ht(t)}Modifiers`];
function ou(e, t, ...r) {
  if (e.isUnmounted) return;
  const a = e.vnode.props || oe;
  let l = r;
  const u = t.startsWith("update:"), s = u && iu(a, t.slice(7));
  s && (s.trim && (l = r.map((i) => be(i) ? i.trim() : i)), s.number && (l = r.map(Sr)));
  let o, c = a[o = on(t)] || // also try camelCase event handler (#2249)
  a[o = on(rt(t))];
  !c && u && (c = a[o = on(Ht(t))]), c && yt(
    c,
    e,
    6,
    l
  );
  const n = a[o + "Once"];
  if (n) {
    if (!e.emitted)
      e.emitted = {};
    else if (e.emitted[o])
      return;
    e.emitted[o] = !0, yt(
      n,
      e,
      6,
      l
    );
  }
}
const au = /* @__PURE__ */ new WeakMap();
function Qo(e, t, r = !1) {
  const a = r ? au : t.emitsCache, l = a.get(e);
  if (l !== void 0)
    return l;
  const u = e.emits;
  let s = {}, o = !1;
  if (!B(e)) {
    const c = (n) => {
      const i = Qo(n, t, !0);
      i && (o = !0, We(s, i));
    };
    !r && t.mixins.length && t.mixins.forEach(c), e.extends && c(e.extends), e.mixins && e.mixins.forEach(c);
  }
  return !u && !o ? (ce(e) && a.set(e, null), null) : (H(u) ? u.forEach((c) => s[c] = null) : We(s, u), ce(e) && a.set(e, s), s);
}
function Zr(e, t) {
  return !e || !Wr(t) ? !1 : (t = t.slice(2).replace(/Once$/, ""), re(e, t[0].toLowerCase() + t.slice(1)) || re(e, Ht(t)) || re(e, t));
}
function $i(e) {
  const {
    type: t,
    vnode: r,
    proxy: a,
    withProxy: l,
    propsOptions: [u],
    slots: s,
    attrs: o,
    emit: c,
    render: n,
    renderCache: i,
    props: d,
    data: y,
    setupState: m,
    ctx: h,
    inheritAttrs: k
  } = e, E = Er(e);
  let $, j;
  try {
    if (r.shapeFlag & 4) {
      const N = l || a, U = N;
      $ = ft(
        n.call(
          U,
          N,
          i,
          d,
          m,
          y,
          h
        )
      ), j = o;
    } else {
      const N = t;
      $ = ft(
        N.length > 1 ? N(
          d,
          { attrs: o, slots: s, emit: c }
        ) : N(
          d,
          null
        )
      ), j = t.props ? o : lu(o);
    }
  } catch (N) {
    Us.length = 0, Ur(N, e, 1), $ = Ie(Rt);
  }
  let O = $;
  if (j && k !== !1) {
    const N = Object.keys(j), { shapeFlag: U } = O;
    N.length && U & 7 && (u && N.some(Nn) && (j = uu(
      j,
      u
    )), O = xs(O, j, !1, !0));
  }
  return r.dirs && (O = xs(O, null, !1, !0), O.dirs = O.dirs ? O.dirs.concat(r.dirs) : r.dirs), r.transition && Gn(O, r.transition), $ = O, Er(E), $;
}
const lu = (e) => {
  let t;
  for (const r in e)
    (r === "class" || r === "style" || Wr(r)) && ((t || (t = {}))[r] = e[r]);
  return t;
}, uu = (e, t) => {
  const r = {};
  for (const a in e)
    (!Nn(a) || !(a.slice(9) in t)) && (r[a] = e[a]);
  return r;
};
function cu(e, t, r) {
  const { props: a, children: l, component: u } = e, { props: s, children: o, patchFlag: c } = t, n = u.emitsOptions;
  if (t.dirs || t.transition)
    return !0;
  if (r && c >= 0) {
    if (c & 1024)
      return !0;
    if (c & 16)
      return a ? Ii(a, s, n) : !!s;
    if (c & 8) {
      const i = t.dynamicProps;
      for (let d = 0; d < i.length; d++) {
        const y = i[d];
        if (s[y] !== a[y] && !Zr(n, y))
          return !0;
      }
    }
  } else
    return (l || o) && (!o || !o.$stable) ? !0 : a === s ? !1 : a ? s ? Ii(a, s, n) : !0 : !!s;
  return !1;
}
function Ii(e, t, r) {
  const a = Object.keys(t);
  if (a.length !== Object.keys(e).length)
    return !0;
  for (let l = 0; l < a.length; l++) {
    const u = a[l];
    if (t[u] !== e[u] && !Zr(r, u))
      return !0;
  }
  return !1;
}
function du({ vnode: e, parent: t }, r) {
  for (; t; ) {
    const a = t.subTree;
    if (a.suspense && a.suspense.activeBranch === e && (a.el = e.el), a === e)
      (e = t.vnode).el = r, t = t.parent;
    else
      break;
  }
}
const ea = (e) => e.__isSuspense;
function pu(e, t) {
  t && t.pendingBranch ? H(e) ? t.effects.push(...e) : t.effects.push(e) : vl(e);
}
const ie = Symbol.for("v-fgt"), Jr = Symbol.for("v-txt"), Rt = Symbol.for("v-cmt"), fn = Symbol.for("v-stc"), Us = [];
let Ye = null;
function T(e = !1) {
  Us.push(Ye = e ? null : []);
}
function fu() {
  Us.pop(), Ye = Us[Us.length - 1] || null;
}
let Xs = 1;
function Si(e, t = !1) {
  Xs += e, e < 0 && Ye && t && (Ye.hasOnce = !0);
}
function ta(e) {
  return e.dynamicChildren = Xs > 0 ? Ye || us : null, fu(), Xs > 0 && Ye && Ye.push(e), e;
}
function M(e, t, r, a, l, u) {
  return ta(
    f(
      e,
      t,
      r,
      a,
      l,
      u,
      !0
    )
  );
}
function Cr(e, t, r, a, l) {
  return ta(
    Ie(
      e,
      t,
      r,
      a,
      l,
      !0
    )
  );
}
function sa(e) {
  return e ? e.__v_isVNode === !0 : !1;
}
function Os(e, t) {
  return e.type === t.type && e.key === t.key;
}
const ra = ({ key: e }) => e ?? null, $r = ({
  ref: e,
  ref_key: t,
  ref_for: r
}) => (typeof e == "number" && (e = "" + e), e != null ? be(e) || _e(e) || B(e) ? { i: Xe, r: e, k: t, f: !!r } : e : null);
function f(e, t = null, r = null, a = 0, l = null, u = e === ie ? 0 : 1, s = !1, o = !1) {
  const c = {
    __v_isVNode: !0,
    __v_skip: !0,
    type: e,
    props: t,
    key: t && ra(t),
    ref: t && $r(t),
    scopeId: Oo,
    slotScopeIds: null,
    children: r,
    component: null,
    suspense: null,
    ssContent: null,
    ssFallback: null,
    dirs: null,
    transition: null,
    el: null,
    anchor: null,
    target: null,
    targetStart: null,
    targetAnchor: null,
    staticCount: 0,
    shapeFlag: u,
    patchFlag: a,
    dynamicProps: l,
    dynamicChildren: null,
    appContext: null,
    ctx: Xe
  };
  return o ? (ti(c, r), u & 128 && e.normalize(c)) : r && (c.shapeFlag |= be(r) ? 8 : 16), Xs > 0 && // avoid a block node from tracking itself
  !s && // has current parent block
  Ye && // presence of a patch flag indicates this node needs patching on updates.
  // component nodes also should always be patched, because even if the
  // component doesn't need to update, it needs to persist the instance on to
  // the next vnode so that it can be properly unmounted later.
  (c.patchFlag > 0 || u & 6) && // the EVENTS flag is only for hydration and if it is the only flag, the
  // vnode should not be considered dynamic due to handler caching.
  c.patchFlag !== 32 && Ye.push(c), c;
}
const Ie = mu;
function mu(e, t = null, r = null, a = 0, l = null, u = !1) {
  if ((!e || e === Ml) && (e = Rt), sa(e)) {
    const o = xs(
      e,
      t,
      !0
      /* mergeRef: true */
    );
    return r && ti(o, r), Xs > 0 && !u && Ye && (o.shapeFlag & 6 ? Ye[Ye.indexOf(e)] = o : Ye.push(o)), o.patchFlag = -2, o;
  }
  if (qu(e) && (e = e.__vccOpts), t) {
    t = hu(t);
    let { class: o, style: c } = t;
    o && !be(o) && (t.class = ue(o)), ce(c) && (Kn(c) && !H(c) && (c = We({}, c)), t.style = zn(c));
  }
  const s = be(e) ? 1 : ea(e) ? 128 : kl(e) ? 64 : ce(e) ? 4 : B(e) ? 2 : 0;
  return f(
    e,
    t,
    r,
    a,
    l,
    s,
    u,
    !0
  );
}
function hu(e) {
  return e ? Kn(e) || Ho(e) ? We({}, e) : e : null;
}
function xs(e, t, r = !1, a = !1) {
  const { props: l, ref: u, patchFlag: s, children: o, transition: c } = e, n = t ? yu(l || {}, t) : l, i = {
    __v_isVNode: !0,
    __v_skip: !0,
    type: e.type,
    props: n,
    key: n && ra(n),
    ref: t && t.ref ? (
      // #2078 in the case of <component :is="vnode" ref="extra"/>
      // if the vnode itself already has a ref, cloneVNode will need to merge
      // the refs so the single vnode can be set on multiple refs
      r && u ? H(u) ? u.concat($r(t)) : [u, $r(t)] : $r(t)
    ) : u,
    scopeId: e.scopeId,
    slotScopeIds: e.slotScopeIds,
    children: o,
    target: e.target,
    targetStart: e.targetStart,
    targetAnchor: e.targetAnchor,
    staticCount: e.staticCount,
    shapeFlag: e.shapeFlag,
    // if the vnode is cloned with extra props, we can no longer assume its
    // existing patch flag to be reliable and need to add the FULL_PROPS flag.
    // note: preserve flag for fragments since they use the flag for children
    // fast paths only.
    patchFlag: t && e.type !== ie ? s === -1 ? 16 : s | 16 : s,
    dynamicProps: e.dynamicProps,
    dynamicChildren: e.dynamicChildren,
    appContext: e.appContext,
    dirs: e.dirs,
    transition: c,
    // These should technically only be non-null on mounted VNodes. However,
    // they *should* be copied for kept-alive vnodes. So we just always copy
    // them since them being non-null during a mount doesn't affect the logic as
    // they will simply be overwritten.
    component: e.component,
    suspense: e.suspense,
    ssContent: e.ssContent && xs(e.ssContent),
    ssFallback: e.ssFallback && xs(e.ssFallback),
    placeholder: e.placeholder,
    el: e.el,
    anchor: e.anchor,
    ctx: e.ctx,
    ce: e.ce
  };
  return c && a && Gn(
    i,
    c.clone(i)
  ), i;
}
function ye(e = " ", t = 0) {
  return Ie(Jr, null, e, t);
}
function de(e = "", t = !1) {
  return t ? (T(), Cr(Rt, null, e)) : Ie(Rt, null, e);
}
function ft(e) {
  return e == null || typeof e == "boolean" ? Ie(Rt) : H(e) ? Ie(
    ie,
    null,
    // #3666, avoid reference pollution when reusing vnode
    e.slice()
  ) : sa(e) ? Lt(e) : Ie(Jr, null, String(e));
}
function Lt(e) {
  return e.el === null && e.patchFlag !== -1 || e.memo ? e : xs(e);
}
function ti(e, t) {
  let r = 0;
  const { shapeFlag: a } = e;
  if (t == null)
    t = null;
  else if (H(t))
    r = 16;
  else if (typeof t == "object")
    if (a & 65) {
      const l = t.default;
      l && (l._c && (l._d = !1), ti(e, l()), l._c && (l._d = !0));
      return;
    } else {
      r = 32;
      const l = t._;
      !l && !Ho(t) ? t._ctx = Xe : l === 3 && Xe && (Xe.slots._ === 1 ? t._ = 1 : (t._ = 2, e.patchFlag |= 1024));
    }
  else B(t) ? (t = { default: t, _ctx: Xe }, r = 32) : (t = String(t), a & 64 ? (r = 16, t = [ye(t)]) : r = 8);
  e.children = t, e.shapeFlag |= r;
}
function yu(...e) {
  const t = {};
  for (let r = 0; r < e.length; r++) {
    const a = e[r];
    for (const l in a)
      if (l === "class")
        t.class !== a.class && (t.class = ue([t.class, a.class]));
      else if (l === "style")
        t.style = zn([t.style, a.style]);
      else if (Wr(l)) {
        const u = t[l], s = a[l];
        s && u !== s && !(H(u) && u.includes(s)) && (t[l] = u ? [].concat(u, s) : s);
      } else l !== "" && (t[l] = a[l]);
  }
  return t;
}
function dt(e, t, r, a = null) {
  yt(e, t, 7, [
    r,
    a
  ]);
}
const gu = Wo();
let vu = 0;
function wu(e, t, r) {
  const a = e.type, l = (t ? t.appContext : e.appContext) || gu, u = {
    uid: vu++,
    vnode: e,
    type: a,
    parent: t,
    appContext: l,
    root: null,
    // to be immediately set
    next: null,
    subTree: null,
    // will be set synchronously right after creation
    effect: null,
    update: null,
    // will be set synchronously right after creation
    job: null,
    scope: new Ra(
      !0
      /* detached */
    ),
    render: null,
    proxy: null,
    exposed: null,
    exposeProxy: null,
    withProxy: null,
    provides: t ? t.provides : Object.create(l.provides),
    ids: t ? t.ids : ["", 0, 0],
    accessCache: null,
    renderCache: [],
    // local resolved assets
    components: null,
    directives: null,
    // resolved props and emits options
    propsOptions: Bo(a, l),
    emitsOptions: Qo(a, l),
    // emit
    emit: null,
    // to be set immediately
    emitted: null,
    // props default value
    propsDefaults: oe,
    // inheritAttrs
    inheritAttrs: a.inheritAttrs,
    // state
    ctx: oe,
    data: oe,
    props: oe,
    attrs: oe,
    slots: oe,
    refs: oe,
    setupState: oe,
    setupContext: null,
    // suspense related
    suspense: r,
    suspenseId: r ? r.pendingId : 0,
    asyncDep: null,
    asyncResolved: !1,
    // lifecycle hooks
    // not using enums here because it results in computed properties
    isMounted: !1,
    isUnmounted: !1,
    isDeactivated: !1,
    bc: null,
    c: null,
    bm: null,
    m: null,
    bu: null,
    u: null,
    um: null,
    bum: null,
    da: null,
    a: null,
    rtg: null,
    rtc: null,
    ec: null,
    sp: null
  };
  return u.ctx = { _: u }, u.root = t ? t.root : u, u.emit = ou.bind(null, u), e.ce && e.ce(u), u;
}
let Oe = null;
const bu = () => Oe || Xe;
let Or, An;
{
  const e = Vr(), t = (r, a) => {
    let l;
    return (l = e[r]) || (l = e[r] = []), l.push(a), (u) => {
      l.length > 1 ? l.forEach((s) => s(u)) : l[0](u);
    };
  };
  Or = t(
    "__VUE_INSTANCE_SETTERS__",
    (r) => Oe = r
  ), An = t(
    "__VUE_SSR_SETTERS__",
    (r) => Ys = r
  );
}
const or = (e) => {
  const t = Oe;
  return Or(e), e.scope.on(), () => {
    e.scope.off(), Or(t);
  };
}, qi = () => {
  Oe && Oe.scope.off(), Or(null);
};
function na(e) {
  return e.vnode.shapeFlag & 4;
}
let Ys = !1;
function ku(e, t = !1, r = !1) {
  t && An(t);
  const { props: a, children: l } = e.vnode, u = na(e);
  Ul(e, a, u, t), Gl(e, l, r || t);
  const s = u ? Pu(e, t) : void 0;
  return t && An(!1), s;
}
function Pu(e, t) {
  const r = e.type;
  e.accessCache = /* @__PURE__ */ Object.create(null), e.proxy = new Proxy(e.ctx, Ll);
  const { setup: a } = r;
  if (a) {
    At();
    const l = e.setupContext = a.length > 1 ? Iu(e) : null, u = or(e), s = ir(
      a,
      e,
      0,
      [
        e.props,
        l
      ]
    ), o = no(s);
    if (Et(), u(), (o || e.sp) && !Vs(e) && _o(e), o) {
      if (s.then(qi, qi), t)
        return s.then((c) => {
          xi(e, c);
        }).catch((c) => {
          Ur(c, e, 0);
        });
      e.asyncDep = s;
    } else
      xi(e, s);
  } else
    ia(e);
}
function xi(e, t, r) {
  B(t) ? e.type.__ssrInlineRender ? e.ssrRender = t : e.render = t : ce(t) && (e.setupState = Ao(t)), ia(e);
}
function ia(e, t, r) {
  const a = e.type;
  e.render || (e.render = a.render || mt);
  {
    const l = or(e);
    At();
    try {
      Dl(e);
    } finally {
      Et(), l();
    }
  }
}
const $u = {
  get(e, t) {
    return Ce(e, "get", ""), e[t];
  }
};
function Iu(e) {
  const t = (r) => {
    e.exposed = r || {};
  };
  return {
    attrs: new Proxy(e.attrs, $u),
    slots: e.slots,
    emit: e.emit,
    expose: t
  };
}
function Gr(e) {
  return e.exposed ? e.exposeProxy || (e.exposeProxy = new Proxy(Ao(ll(e.exposed)), {
    get(t, r) {
      if (r in t)
        return t[r];
      if (r in Bs)
        return Bs[r](e);
    },
    has(t, r) {
      return r in t || r in Bs;
    }
  })) : e.proxy;
}
function Su(e, t = !0) {
  return B(e) ? e.displayName || e.name : e.name || t && e.__name;
}
function qu(e) {
  return B(e) && "__vccOpts" in e;
}
const De = (e, t) => fl(e, t, Ys), xu = "3.5.21";
/**
* @vue/runtime-dom v3.5.21
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/
let En;
const Ai = typeof window < "u" && window.trustedTypes;
if (Ai)
  try {
    En = /* @__PURE__ */ Ai.createPolicy("vue", {
      createHTML: (e) => e
    });
  } catch {
  }
const oa = En ? (e) => En.createHTML(e) : (e) => e, Au = "http://www.w3.org/2000/svg", Eu = "http://www.w3.org/1998/Math/MathML", kt = typeof document < "u" ? document : null, Ei = kt && /* @__PURE__ */ kt.createElement("template"), ju = {
  insert: (e, t, r) => {
    t.insertBefore(e, r || null);
  },
  remove: (e) => {
    const t = e.parentNode;
    t && t.removeChild(e);
  },
  createElement: (e, t, r, a) => {
    const l = t === "svg" ? kt.createElementNS(Au, e) : t === "mathml" ? kt.createElementNS(Eu, e) : r ? kt.createElement(e, { is: r }) : kt.createElement(e);
    return e === "select" && a && a.multiple != null && l.setAttribute("multiple", a.multiple), l;
  },
  createText: (e) => kt.createTextNode(e),
  createComment: (e) => kt.createComment(e),
  setText: (e, t) => {
    e.nodeValue = t;
  },
  setElementText: (e, t) => {
    e.textContent = t;
  },
  parentNode: (e) => e.parentNode,
  nextSibling: (e) => e.nextSibling,
  querySelector: (e) => kt.querySelector(e),
  setScopeId(e, t) {
    e.setAttribute(t, "");
  },
  // __UNSAFE__
  // Reason: innerHTML.
  // Static content here can only come from compiled templates.
  // As long as the user only uses trusted templates, this is safe.
  insertStaticContent(e, t, r, a, l, u) {
    const s = r ? r.previousSibling : t.lastChild;
    if (l && (l === u || l.nextSibling))
      for (; t.insertBefore(l.cloneNode(!0), r), !(l === u || !(l = l.nextSibling)); )
        ;
    else {
      Ei.innerHTML = oa(
        a === "svg" ? `<svg>${e}</svg>` : a === "mathml" ? `<math>${e}</math>` : e
      );
      const o = Ei.content;
      if (a === "svg" || a === "mathml") {
        const c = o.firstChild;
        for (; c.firstChild; )
          o.appendChild(c.firstChild);
        o.removeChild(c);
      }
      t.insertBefore(o, r);
    }
    return [
      // first
      s ? s.nextSibling : t.firstChild,
      // last
      r ? r.previousSibling : t.lastChild
    ];
  }
}, Tu = Symbol("_vtc");
function Cu(e, t, r) {
  const a = e[Tu];
  a && (t = (t ? [t, ...a] : [...a]).join(" ")), t == null ? e.removeAttribute("class") : r ? e.setAttribute("class", t) : e.className = t;
}
const _r = Symbol("_vod"), aa = Symbol("_vsh"), os = {
  // used for prop mismatch check during hydration
  name: "show",
  beforeMount(e, { value: t }, { transition: r }) {
    e[_r] = e.style.display === "none" ? "" : e.style.display, r && t ? r.beforeEnter(e) : _s(e, t);
  },
  mounted(e, { value: t }, { transition: r }) {
    r && t && r.enter(e);
  },
  updated(e, { value: t, oldValue: r }, { transition: a }) {
    !t != !r && (a ? t ? (a.beforeEnter(e), _s(e, !0), a.enter(e)) : a.leave(e, () => {
      _s(e, !1);
    }) : _s(e, t));
  },
  beforeUnmount(e, { value: t }) {
    _s(e, t);
  }
};
function _s(e, t) {
  e.style.display = t ? e[_r] : "none", e[aa] = !t;
}
const Ou = Symbol(""), _u = /(?:^|;)\s*display\s*:/;
function Mu(e, t, r) {
  const a = e.style, l = be(r);
  let u = !1;
  if (r && !l) {
    if (t)
      if (be(t))
        for (const s of t.split(";")) {
          const o = s.slice(0, s.indexOf(":")).trim();
          r[o] == null && Ir(a, o, "");
        }
      else
        for (const s in t)
          r[s] == null && Ir(a, s, "");
    for (const s in r)
      s === "display" && (u = !0), Ir(a, s, r[s]);
  } else if (l) {
    if (t !== r) {
      const s = a[Ou];
      s && (r += ";" + s), a.cssText = r, u = _u.test(r);
    }
  } else t && e.removeAttribute("style");
  _r in e && (e[_r] = u ? a.display : "", e[aa] && (a.display = "none"));
}
const ji = /\s*!important$/;
function Ir(e, t, r) {
  if (H(r))
    r.forEach((a) => Ir(e, t, a));
  else if (r == null && (r = ""), t.startsWith("--"))
    e.setProperty(t, r);
  else {
    const a = Nu(e, t);
    ji.test(r) ? e.setProperty(
      Ht(a),
      r.replace(ji, ""),
      "important"
    ) : e[a] = r;
  }
}
const Ti = ["Webkit", "Moz", "ms"], mn = {};
function Nu(e, t) {
  const r = mn[t];
  if (r)
    return r;
  let a = rt(t);
  if (a !== "filter" && a in e)
    return mn[t] = a;
  a = Hr(a);
  for (let l = 0; l < Ti.length; l++) {
    const u = Ti[l] + a;
    if (u in e)
      return mn[t] = u;
  }
  return t;
}
const Ci = "http://www.w3.org/1999/xlink";
function Oi(e, t, r, a, l, u = Da(t)) {
  a && t.startsWith("xlink:") ? r == null ? e.removeAttributeNS(Ci, t.slice(6, t.length)) : e.setAttributeNS(Ci, t, r) : r == null || u && !lo(r) ? e.removeAttribute(t) : e.setAttribute(
    t,
    u ? "" : ht(r) ? String(r) : r
  );
}
function _i(e, t, r, a, l) {
  if (t === "innerHTML" || t === "textContent") {
    r != null && (e[t] = t === "innerHTML" ? oa(r) : r);
    return;
  }
  const u = e.tagName;
  if (t === "value" && u !== "PROGRESS" && // custom elements may use _value internally
  !u.includes("-")) {
    const o = u === "OPTION" ? e.getAttribute("value") || "" : e.value, c = r == null ? (
      // #11647: value should be set as empty string for null and undefined,
      // but <input type="checkbox"> should be set as 'on'.
      e.type === "checkbox" ? "on" : ""
    ) : String(r);
    (o !== c || !("_value" in e)) && (e.value = c), r == null && e.removeAttribute(t), e._value = r;
    return;
  }
  let s = !1;
  if (r === "" || r == null) {
    const o = typeof e[t];
    o === "boolean" ? r = lo(r) : r == null && o === "string" ? (r = "", s = !0) : o === "number" && (r = 0, s = !0);
  }
  try {
    e[t] = r;
  } catch {
  }
  s && e.removeAttribute(l || t);
}
function Dt(e, t, r, a) {
  e.addEventListener(t, r, a);
}
function Lu(e, t, r, a) {
  e.removeEventListener(t, r, a);
}
const Mi = Symbol("_vei");
function Du(e, t, r, a, l = null) {
  const u = e[Mi] || (e[Mi] = {}), s = u[t];
  if (a && s)
    s.value = a;
  else {
    const [o, c] = zu(t);
    if (a) {
      const n = u[t] = Fu(
        a,
        l
      );
      Dt(e, o, n, c);
    } else s && (Lu(e, o, s, c), u[t] = void 0);
  }
}
const Ni = /(?:Once|Passive|Capture)$/;
function zu(e) {
  let t;
  if (Ni.test(e)) {
    t = {};
    let a;
    for (; a = e.match(Ni); )
      e = e.slice(0, e.length - a[0].length), t[a[0].toLowerCase()] = !0;
  }
  return [e[2] === ":" ? e.slice(3) : Ht(e.slice(2)), t];
}
let hn = 0;
const Wu = /* @__PURE__ */ Promise.resolve(), Ru = () => hn || (Wu.then(() => hn = 0), hn = Date.now());
function Fu(e, t) {
  const r = (a) => {
    if (!a._vts)
      a._vts = Date.now();
    else if (a._vts <= r.attached)
      return;
    yt(
      Hu(a, r.value),
      t,
      5,
      [a]
    );
  };
  return r.value = e, r.attached = Ru(), r;
}
function Hu(e, t) {
  if (H(t)) {
    const r = e.stopImmediatePropagation;
    return e.stopImmediatePropagation = () => {
      r.call(e), e._stopped = !0;
    }, t.map(
      (a) => (l) => !l._stopped && a && a(l)
    );
  } else
    return t;
}
const Li = (e) => e.charCodeAt(0) === 111 && e.charCodeAt(1) === 110 && // lowercase letter
e.charCodeAt(2) > 96 && e.charCodeAt(2) < 123, Vu = (e, t, r, a, l, u) => {
  const s = l === "svg";
  t === "class" ? Cu(e, a, s) : t === "style" ? Mu(e, r, a) : Wr(t) ? Nn(t) || Du(e, t, r, a, u) : (t[0] === "." ? (t = t.slice(1), !0) : t[0] === "^" ? (t = t.slice(1), !1) : Bu(e, t, a, s)) ? (_i(e, t, a), !e.tagName.includes("-") && (t === "value" || t === "checked" || t === "selected") && Oi(e, t, a, s, u, t !== "value")) : /* #11081 force set props for possible async custom element */ e._isVueCE && (/[A-Z]/.test(t) || !be(a)) ? _i(e, rt(t), a, u, t) : (t === "true-value" ? e._trueValue = a : t === "false-value" && (e._falseValue = a), Oi(e, t, a, s));
};
function Bu(e, t, r, a) {
  if (a)
    return !!(t === "innerHTML" || t === "textContent" || t in e && Li(t) && B(r));
  if (t === "spellcheck" || t === "draggable" || t === "translate" || t === "autocorrect" || t === "form" || t === "list" && e.tagName === "INPUT" || t === "type" && e.tagName === "TEXTAREA")
    return !1;
  if (t === "width" || t === "height") {
    const l = e.tagName;
    if (l === "IMG" || l === "VIDEO" || l === "CANVAS" || l === "SOURCE")
      return !1;
  }
  return Li(t) && be(r) ? !1 : t in e;
}
const As = (e) => {
  const t = e.props["onUpdate:modelValue"] || !1;
  return H(t) ? (r) => kr(t, r) : t;
};
function Uu(e) {
  e.target.composing = !0;
}
function Di(e) {
  const t = e.target;
  t.composing && (t.composing = !1, t.dispatchEvent(new Event("input")));
}
const St = Symbol("_assign"), Ku = {
  created(e, { modifiers: { lazy: t, trim: r, number: a } }, l) {
    e[St] = As(l);
    const u = a || l.props && l.props.type === "number";
    Dt(e, t ? "change" : "input", (s) => {
      if (s.target.composing) return;
      let o = e.value;
      r && (o = o.trim()), u && (o = Sr(o)), e[St](o);
    }), r && Dt(e, "change", () => {
      e.value = e.value.trim();
    }), t || (Dt(e, "compositionstart", Uu), Dt(e, "compositionend", Di), Dt(e, "change", Di));
  },
  // set value on mounted so it's after min/max for type="range"
  mounted(e, { value: t }) {
    e.value = t ?? "";
  },
  beforeUpdate(e, { value: t, oldValue: r, modifiers: { lazy: a, trim: l, number: u } }, s) {
    if (e[St] = As(s), e.composing) return;
    const o = (u || e.type === "number") && !/^0\d/.test(e.value) ? Sr(e.value) : e.value, c = t ?? "";
    o !== c && (document.activeElement === e && e.type !== "range" && (a && t === r || l && e.value.trim() === c) || (e.value = c));
  }
}, Zu = {
  created(e, { value: t }, r) {
    e.checked = qs(t, r.props.value), e[St] = As(r), Dt(e, "change", () => {
      e[St](Qs(e));
    });
  },
  beforeUpdate(e, { value: t, oldValue: r }, a) {
    e[St] = As(a), t !== r && (e.checked = qs(t, a.props.value));
  }
}, Ju = {
  // <select multiple> value need to be deep traversed
  deep: !0,
  created(e, { value: t, modifiers: { number: r } }, a) {
    const l = Rr(t);
    Dt(e, "change", () => {
      const u = Array.prototype.filter.call(e.options, (s) => s.selected).map(
        (s) => r ? Sr(Qs(s)) : Qs(s)
      );
      e[St](
        e.multiple ? l ? new Set(u) : u : u[0]
      ), e._assigning = !0, Zn(() => {
        e._assigning = !1;
      });
    }), e[St] = As(a);
  },
  // set value in mounted & updated because <select> relies on its children
  // <option>s.
  mounted(e, { value: t }) {
    zi(e, t);
  },
  beforeUpdate(e, t, r) {
    e[St] = As(r);
  },
  updated(e, { value: t }) {
    e._assigning || zi(e, t);
  }
};
function zi(e, t) {
  const r = e.multiple, a = H(t);
  if (!(r && !a && !Rr(t))) {
    for (let l = 0, u = e.options.length; l < u; l++) {
      const s = e.options[l], o = Qs(s);
      if (r)
        if (a) {
          const c = typeof o;
          c === "string" || c === "number" ? s.selected = t.some((n) => String(n) === String(o)) : s.selected = Wa(t, o) > -1;
        } else
          s.selected = t.has(o);
      else if (qs(Qs(s), t)) {
        e.selectedIndex !== l && (e.selectedIndex = l);
        return;
      }
    }
    !r && e.selectedIndex !== -1 && (e.selectedIndex = -1);
  }
}
function Qs(e) {
  return "_value" in e ? e._value : e.value;
}
const Gu = ["ctrl", "shift", "alt", "meta"], Xu = {
  stop: (e) => e.stopPropagation(),
  prevent: (e) => e.preventDefault(),
  self: (e) => e.target !== e.currentTarget,
  ctrl: (e) => !e.ctrlKey,
  shift: (e) => !e.shiftKey,
  alt: (e) => !e.altKey,
  meta: (e) => !e.metaKey,
  left: (e) => "button" in e && e.button !== 0,
  middle: (e) => "button" in e && e.button !== 1,
  right: (e) => "button" in e && e.button !== 2,
  exact: (e, t) => Gu.some((r) => e[`${r}Key`] && !t.includes(r))
}, Ks = (e, t) => {
  const r = e._withMods || (e._withMods = {}), a = t.join(".");
  return r[a] || (r[a] = ((l, ...u) => {
    for (let s = 0; s < t.length; s++) {
      const o = Xu[t[s]];
      if (o && o(l, t)) return;
    }
    return e(l, ...u);
  }));
}, Yu = {
  esc: "escape",
  space: " ",
  up: "arrow-up",
  left: "arrow-left",
  right: "arrow-right",
  down: "arrow-down",
  delete: "backspace"
}, Qu = (e, t) => {
  const r = e._withKeys || (e._withKeys = {}), a = t.join(".");
  return r[a] || (r[a] = ((l) => {
    if (!("key" in l))
      return;
    const u = Ht(l.key);
    if (t.some(
      (s) => s === u || Yu[s] === u
    ))
      return e(l);
  }));
}, ec = /* @__PURE__ */ We({ patchProp: Vu }, ju);
let Wi;
function tc() {
  return Wi || (Wi = Yl(ec));
}
const sc = ((...e) => {
  const t = tc().createApp(...e), { mount: r } = t;
  return t.mount = (a) => {
    const l = nc(a);
    if (!l) return;
    const u = t._component;
    !B(u) && !u.render && !u.template && (u.template = l.innerHTML), l.nodeType === 1 && (l.textContent = "");
    const s = r(l, !1, rc(l));
    return l instanceof Element && (l.removeAttribute("v-cloak"), l.setAttribute("data-v-app", "")), s;
  }, t;
});
function rc(e) {
  if (e instanceof SVGElement)
    return "svg";
  if (typeof MathMLElement == "function" && e instanceof MathMLElement)
    return "mathml";
}
function nc(e) {
  return be(e) ? document.querySelector(e) : e;
}
const ic = { class: "tree-node" }, oc = ["title"], ac = {
  key: 0,
  class: "tree-children"
}, lc = /* @__PURE__ */ Object.assign({ name: "FileTreeNode" }, {
  __name: "FileTreeNode",
  props: {
    node: { type: Object, required: !0 },
    selectedPath: { type: String, default: "" }
  },
  emits: ["select"],
  setup(e, { emit: t }) {
    const r = t, a = K(!0);
    function l(s) {
      if (s.kind === "directory") return "▰";
      const o = s.name.split(".").pop()?.toLowerCase();
      return { html: "<>", css: "#", js: "JS", json: "{}", svg: "◇" }[o] || "·";
    }
    function u(s) {
      return s.kind === "directory" ? "directory" : `file-${s.name.split(".").pop()?.toLowerCase() || "text"}`;
    }
    return (s, o) => {
      const c = _l("FileTreeNode", !0);
      return T(), M("div", ic, [
        f("div", {
          class: ue(["tree-row", { selected: e.selectedPath === e.node.path }]),
          title: e.node.path,
          onClick: o[1] || (o[1] = (n) => r("select", e.node)),
          onDblclick: o[2] || (o[2] = (n) => e.node.kind === "directory" && (a.value = !a.value))
        }, [
          f("span", {
            class: "tree-toggle",
            onClick: o[0] || (o[0] = Ks((n) => e.node.kind === "directory" && (a.value = !a.value), ["stop"]))
          }, A(e.node.kind === "directory" ? a.value ? "⌄" : "›" : ""), 1),
          f("span", {
            class: ue(["tree-icon", u(e.node)])
          }, A(l(e.node)), 3),
          f("span", null, A(e.node.name), 1)
        ], 42, oc),
        e.node.kind === "directory" && a.value ? (T(), M("div", ac, [
          (T(!0), M(ie, null, Ue(e.node.children, (n) => (T(), Cr(c, {
            key: n.path,
            node: n,
            "selected-path": e.selectedPath,
            onSelect: o[3] || (o[3] = (i) => r("select", i))
          }, null, 8, ["node", "selected-path"]))), 128))
        ])) : de("", !0)
      ]);
    };
  }
}), la = (e, t) => {
  const r = e.__vccOpts || e;
  for (const [a, l] of t)
    r[a] = l;
  return r;
}, uc = ["width", "height"], cc = {
  key: 0,
  d: "M6 2.75h7l5 5V21.25H6zM13 3v5h5M12 11v7m-3.5-3.5h7"
}, dc = {
  key: 1,
  d: "M3 6.25h7l2 2h9v11H3zM12 11v6m-3-3h6"
}, pc = {
  key: 2,
  d: "m4 17.5 1-4L15.75 2.75l3.5 3.5L8.5 17zM13.75 4.75l3.5 3.5M3.5 21h17"
}, fc = {
  key: 3,
  d: "M4 6.5h16M9 6.5V3.25h6V6.5m3 0-1 14.25H7L6 6.5m4 4v6.5m4-6.5V17"
}, mc = {
  key: 4,
  d: "M3.5 4h17v16h-17zM9 4v16M5.5 8h1M5.5 12h1"
}, hc = {
  key: 5,
  d: "M3.5 4h17v16h-17zM3.5 14.5h17"
}, yc = {
  key: 6,
  d: "M3.5 4h17v16h-17zM15 4v16M17.5 8h1"
}, gc = {
  key: 7,
  d: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-5v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"
}, vc = {
  key: 8,
  d: "M19.5 15.5A8 8 0 0 1 8.5 4.5a8 8 0 1 0 11 11Z"
}, wc = {
  key: 9,
  d: "M5 12h.01M12 12h.01M19 12h.01"
}, bc = {
  __name: "StudioIcon",
  props: {
    name: { type: String, required: !0 },
    size: { type: Number, default: 16 }
  },
  setup(e) {
    return (t, r) => (T(), M("svg", {
      class: "studio-icon",
      width: e.size,
      height: e.size,
      viewBox: "0 0 24 24",
      "aria-hidden": "true"
    }, [
      e.name === "file-add" ? (T(), M("path", cc)) : e.name === "folder-add" ? (T(), M("path", dc)) : e.name === "rename" ? (T(), M("path", pc)) : e.name === "delete" ? (T(), M("path", fc)) : e.name === "explorer" ? (T(), M("path", mc)) : e.name === "panel" ? (T(), M("path", hc)) : e.name === "inspector" ? (T(), M("path", yc)) : e.name === "sun" ? (T(), M("path", gc)) : e.name === "moon" ? (T(), M("path", vc)) : e.name === "more" ? (T(), M("path", wc)) : de("", !0)
    ], 8, uc));
  }
}, Xt = /* @__PURE__ */ la(bc, [["__scopeId", "data-v-6aaa9340"]]), kc = { class: "monaco-editor-shell" }, Pc = {
  key: 0,
  class: "editor-loading"
}, $c = {
  __name: "MonacoEditor",
  props: {
    projectId: { type: String, required: !0 },
    path: { type: String, required: !0 },
    language: { type: String, default: "plaintext" },
    theme: { type: String, default: "light" },
    value: { type: String, default: "" },
    markers: { type: Array, default: () => [] }
  },
  emits: ["update:value", "save", "ready", "error"],
  setup(e, { expose: t, emit: r }) {
    const a = e, l = r, u = K(null), s = K(!0);
    let o, c, n, i, d = !1, y, m = !1;
    const h = /* @__PURE__ */ new Map();
    Xn(async () => {
      try {
        const N = await import("./monaco-runtime-deskshadow-61cdd52.js").then((U) => U.ic);
        if ({ monaco: n } = await N.configureStudioMonaco(), m) return;
        y = N.configureManifestSchemaForText, c = $(), O(c.getValue()), o = n.editor.create(u.value, {
          model: c,
          theme: a.theme === "dark" ? "webwindows-studio-dark" : "webwindows-studio-light",
          automaticLayout: !0,
          minimap: { enabled: !1 },
          fontFamily: "Cascadia Code, Cascadia Mono, Consolas, ui-monospace, monospace",
          fontLigatures: !0,
          fontSize: 13.5,
          lineHeight: 21,
          tabSize: 2,
          insertSpaces: !0,
          folding: !0,
          foldingHighlight: !0,
          glyphMargin: !0,
          lineNumbersMinChars: 3,
          scrollBeyondLastLine: !1,
          wordWrap: "off",
          renderWhitespace: "selection",
          renderLineHighlight: "all",
          bracketPairColorization: { enabled: !0, independentColorPoolPerBracketType: !0 },
          guides: { bracketPairs: !0, indentation: !0, highlightActiveIndentation: !0 },
          stickyScroll: { enabled: !0, maxLineCount: 4 },
          smoothScrolling: !0,
          cursorBlinking: "smooth",
          cursorSmoothCaretAnimation: "on",
          padding: { top: 8, bottom: 12 },
          suggest: {
            showStatusBar: !0,
            preview: !0,
            showMethods: !0,
            showFunctions: !0,
            showProperties: !0,
            showKeywords: !0,
            showSnippets: !0
          },
          quickSuggestions: { other: !0, comments: !1, strings: !0 },
          suggestOnTriggerCharacters: !0,
          hover: { enabled: !0, delay: 250, sticky: !0 },
          parameterHints: { enabled: !0 },
          formatOnPaste: !0,
          formatOnType: !0,
          tabCompletion: "on",
          snippetSuggestions: "top",
          accessibilityPageSize: 20
        }), i = o.onDidChangeModelContent(() => {
          const U = c.getValue();
          O(U), d || l("update:value", U);
        }), o.addCommand(n.KeyMod.CtrlCmd | n.KeyCode.KeyS, () => l("save")), s.value = !1, j(), o.focus(), l("ready");
      } catch (N) {
        s.value = !1, l("error", N);
      }
    }), ms(() => [a.projectId, a.path, a.language, a.value], () => {
      if (o) {
        d = !0;
        try {
          const N = k();
          if (c.uri.toString() !== N.toString()) {
            h.set(c.uri.toString(), o.saveViewState()), c = $(), o.setModel(c), o.restoreViewState(h.get(c.uri.toString()) || null);
            for (const U of h.keys())
              U.startsWith(`inmemory://webwindows-studio/${encodeURIComponent(a.projectId)}/`) || h.delete(U);
            o.focus();
          } else
            c.getLanguageId() !== a.language && n.editor.setModelLanguage(c, a.language), c.getValue() !== a.value && c.setValue(a.value);
          O(a.value), j();
        } finally {
          d = !1;
        }
      }
    }, { flush: "post" }), ms(() => a.markers, j, { deep: !0 }), ms(() => a.theme, (N) => {
      n && n.editor.setTheme(N === "dark" ? "webwindows-studio-dark" : "webwindows-studio-light");
    }), Yn(() => {
      m = !0, i?.dispose(), o?.dispose();
    });
    function k() {
      return n.Uri.parse(`inmemory://webwindows-studio/${encodeURIComponent(a.projectId)}/${a.path}`);
    }
    async function E(N) {
      if (!o) return !1;
      if (o.focus(), N === "undo" || N === "redo") o.trigger("studio", N, null);
      else {
        const U = o.getAction(N);
        if (!U || !U.isSupported()) return !1;
        await U.run();
      }
      return !0;
    }
    t({ runAction: E });
    function $() {
      const N = `/${encodeURIComponent(a.projectId)}/`;
      for (const fe of n.editor.getModels())
        fe.uri.scheme === "inmemory" && fe.uri.authority === "webwindows-studio" && !fe.uri.path.startsWith(N) && fe.dispose();
      const U = k(), Q = n.editor.getModel(U);
      return Q ? (n.editor.setModelLanguage(Q, a.language), Q.getValue() !== a.value && Q.setValue(a.value), Q) : n.editor.createModel(a.value, a.language, U);
    }
    function j() {
      !n || !c || n.editor.setModelMarkers(c, "webwindows-manifest", a.markers.map((N) => ({
        severity: N.severity === "warning" ? n.MarkerSeverity.Warning : n.MarkerSeverity.Error,
        message: `${N.path}: ${N.message}`,
        startLineNumber: N.line || 1,
        startColumn: N.column || 1,
        endLineNumber: N.endLine || N.line || 1,
        endColumn: N.endColumn || Math.max(2, (N.column || 1) + 1)
      })));
    }
    function O(N) {
      a.path === "manifest.json" && y?.(N);
    }
    return (N, U) => (T(), M("div", kc, [
      f("div", {
        ref_key: "host",
        ref: u,
        class: "monaco-editor-host"
      }, null, 512),
      s.value ? (T(), M("div", Pc, "正在载入本地编辑器…")) : de("", !0)
    ]));
  }
};
function Ic(e, t, r, a = "one") {
  const l = [...e], u = l.includes(t) ? t : l[0] || "";
  if (a === "all") return { openFiles: [], activeFile: "" };
  if (a !== "one" && a !== "others") throw new RangeError(`Unknown tab close mode: ${a}`);
  const s = l.indexOf(r);
  return s < 0 ? { openFiles: l, activeFile: u } : a === "others" ? { openFiles: [r], activeFile: r } : (l.splice(s, 1), {
    openFiles: l,
    activeFile: u === r ? l[s] || l[s - 1] || "" : u
  });
}
function Sc(e, t, r = 1) {
  if (!e.length) return "";
  const a = e.indexOf(t);
  if (a < 0) return r < 0 ? e[e.length - 1] : e[0];
  const l = r < 0 ? -1 : 1;
  return e[(a + l + e.length) % e.length];
}
function qc({ write: e, onSaved: t = () => {
} }) {
  if (typeof e != "function" || typeof t != "function")
    throw new TypeError("Save coordinator callbacks must be functions.");
  const r = /* @__PURE__ */ new Map();
  return {
    save({ projectId: a, path: l, text: u, revision: s }) {
      const o = Object.freeze({ projectId: a, path: l, text: u, revision: s }), c = JSON.stringify([a, l]), i = (r.get(c) || Promise.resolve()).catch(() => {
      }).then(async () => {
        const y = await e(o);
        return await t(o), y;
      });
      r.set(c, i);
      const d = () => {
        r.get(c) === i && r.delete(c);
      };
      return i.then(d, d), i;
    }
  };
}
const Ri = {
  zh: {
    closeSaved: "保存并关闭标签",
    closeOthers: "关闭其他标签",
    closeAll: "关闭全部标签",
    undo: "撤销",
    redo: "重做",
    find: "查找",
    replace: "替换",
    suggest: "智能提示",
    parameterHints: "参数提示",
    formatDocument: "格式化文档",
    formatSelection: "格式化选区",
    trimWhitespace: "清理行尾空白",
    toggleComment: "切换行注释",
    unsaved: "未保存",
    autosave: "自动保存",
    format: "格式化",
    emptyHint: "从左侧选择文件；可同时打开多个编辑标签。",
    unsupportedAction: "当前文件不支持此操作，或编辑器仍在载入。"
  },
  tw: {
    closeSaved: "儲存並關閉分頁",
    closeOthers: "關閉其他分頁",
    closeAll: "關閉全部分頁",
    undo: "復原",
    redo: "重做",
    find: "尋找",
    replace: "取代",
    suggest: "智慧提示",
    parameterHints: "參數提示",
    formatDocument: "格式化文件",
    formatSelection: "格式化選取範圍",
    trimWhitespace: "清理行尾空白",
    toggleComment: "切換行註解",
    unsaved: "未儲存",
    autosave: "自動儲存",
    format: "格式化",
    emptyHint: "從左側選擇檔案；可同時開啟多個編輯分頁。",
    unsupportedAction: "目前檔案不支援此操作，或編輯器仍在載入。"
  },
  en: {
    closeSaved: "Save and Close Tab",
    closeOthers: "Close Other Tabs",
    closeAll: "Close All Tabs",
    undo: "Undo",
    redo: "Redo",
    find: "Find",
    replace: "Replace",
    suggest: "Suggestions",
    parameterHints: "Parameter Hints",
    formatDocument: "Format Document",
    formatSelection: "Format Selection",
    trimWhitespace: "Trim Trailing Whitespace",
    toggleComment: "Toggle Line Comment",
    unsaved: "Unsaved",
    autosave: "Autosave",
    format: "Format",
    emptyHint: "Select a file on the left. You can open multiple editor tabs.",
    unsupportedAction: "This file does not support this action, or the editor is still loading."
  },
  jp: {
    closeSaved: "保存してタブを閉じる",
    closeOthers: "他のタブを閉じる",
    closeAll: "すべてのタブを閉じる",
    undo: "元に戻す",
    redo: "やり直す",
    find: "検索",
    replace: "置換",
    suggest: "入力候補",
    parameterHints: "パラメーターヒント",
    formatDocument: "ドキュメントの整形",
    formatSelection: "選択範囲の整形",
    trimWhitespace: "行末の空白を削除",
    toggleComment: "行コメントの切り替え",
    unsaved: "未保存",
    autosave: "自動保存",
    format: "整形",
    emptyHint: "左側からファイルを選択してください。複数の編集タブを開けます。",
    unsupportedAction: "このファイルでは操作できないか、エディターを読み込み中です。"
  }
};
function xc(e, t) {
  const r = String(e || "zh").trim().toLowerCase().replaceAll("_", "-");
  let a = "zh";
  return r === "tw" || /^zh-(?:tw|hk|mo|hant)(?:-|$)/.test(r) ? a = "tw" : r === "jp" || /^ja(?:-|$)/.test(r) ? a = "jp" : /^en(?:-|$)/.test(r) && (a = "en"), Ri[a][t] ?? Ri.zh[t] ?? t;
}
const Ac = 1, Fi = 2;
function Ft(e) {
  return !e || typeof e != "object" || Array.isArray(e) ? null : Object.prototype.hasOwnProperty.call(e, "manifestVersion") ? e.manifestVersion === Fi ? Fi : null : Ac;
}
const Ec = { class: "manifest-inspector" }, jc = { class: "inspector-mode-tabs" }, Tc = {
  key: 0,
  class: "inspector-note"
}, Cc = {
  key: 1,
  class: "inspector-note error"
}, Oc = ["value"], _c = { key: 0 }, Mc = ["value"], Nc = ["value"], Lc = ["value"], Dc = ["value"], zc = ["value"], Wc = ["value"], Rc = ["value"], Fc = ["value"], Hc = ["value"], Vc = ["value"], Bc = { class: "check" }, Uc = ["checked"], Kc = { class: "check" }, Zc = ["checked"], Jc = { class: "check" }, Gc = ["checked"], Xc = { class: "check" }, Yc = ["checked"], Qc = { class: "check" }, ed = ["checked"], td = {
  key: 1,
  class: "permission-fieldset"
}, sd = { class: "permission-heading" }, rd = ["checked", "onChange"], nd = { class: "permission-meta" }, id = { key: 0 }, od = {
  key: 2,
  class: "inspector-note"
}, ad = { class: "inspector-summary" }, ld = {
  __name: "ManifestInspector",
  props: {
    manifest: { type: Object, default: null },
    diagnostics: { type: Array, default: () => [] },
    language: { type: String, default: "zh" },
    permissionRegistry: { type: Object, default: null },
    brokerMethods: { type: Object, default: null }
  },
  emits: ["update:manifest", "open-json"],
  setup(e, { emit: t }) {
    const r = e, a = t, l = K("form"), u = De(() => r.manifest && typeof r.manifest == "object" && !Array.isArray(r.manifest)), s = De(() => {
      if (!u.value) return "—";
      const y = Ft(r.manifest);
      return y === 1 ? {
        en: "1 (legacy implicit)",
        tw: "1（相容隱含版本）",
        jp: "1（互換の暗黙バージョン）"
      }[r.language] || "1（兼容隐式版本）" : y === 2 ? "2" : `不支持（${String(r.manifest.manifestVersion)}）`;
    }), o = De(() => Ft(r.manifest) === 2), c = De(() => {
      const y = new Set(r.permissionRegistry?.sourceDeclaration?.declarablePermissionIds || []);
      return (r.permissionRegistry?.permissions || []).filter((m) => m.sourceDeclarable === !0 && y.has(m.id));
    });
    function n(y) {
      const m = (r.brokerMethods?.methods || []).filter((h) => h.requiredPermission === y.id);
      return {
        description: y.description || y.publicApiTargets?.join(", ") || "未登记公共 API 目标",
        consent: m[0]?.consent || y.prompt || "未指定",
        pilot: m.some((h) => h.currentStatus === "enabled") ? "预览试点已启用" : "仅有试点契约",
        methods: m.map((h) => h.id)
      };
    }
    function i(y, m) {
      const h = new Set(Array.isArray(r.manifest.permissions) ? r.manifest.permissions : []);
      m ? h.add(y) : h.delete(y);
      const k = c.value.map((E) => E.id);
      d(["permissions"], k.filter((E) => h.has(E)));
    }
    function d(y, m) {
      if (!u.value) return;
      const h = JSON.parse(JSON.stringify(r.manifest));
      let k = h;
      y.slice(0, -1).forEach((E) => {
        (!k[E] || typeof k[E] != "object") && (k[E] = {}), k = k[E];
      }), k[y.at(-1)] = m, a("update:manifest", h);
    }
    return (y, m) => (T(), M("div", Ec, [
      f("div", jc, [
        f("button", {
          type: "button",
          class: ue({ active: l.value === "form" }),
          onClick: m[0] || (m[0] = (h) => l.value = "form")
        }, "表单", 2),
        f("button", {
          type: "button",
          class: ue({ active: l.value === "json" }),
          onClick: m[1] || (m[1] = (h) => {
            l.value = "json", a("open-json");
          })
        }, "JSON", 2)
      ]),
      l.value === "json" ? (T(), M("div", Tc, [
        m[18] || (m[18] = ye(" Manifest JSON 在中央编辑器中编辑；表单和 JSON 使用同一份项目文件。 ", -1)),
        f("button", {
          type: "button",
          onClick: m[2] || (m[2] = (h) => a("open-json"))
        }, "打开 manifest.json")
      ])) : u.value ? (T(), M("form", {
        key: 2,
        class: "manifest-form",
        onSubmit: m[17] || (m[17] = Ks(() => {
        }, ["prevent"]))
      }, [
        f("label", null, [
          m[19] || (m[19] = ye("Manifest 版本", -1)),
          f("input", {
            value: s.value,
            readonly: ""
          }, null, 8, Oc)
        ]),
        o.value ? (T(), M("label", _c, [
          m[20] || (m[20] = ye("SDK API 版本", -1)),
          f("input", {
            value: e.manifest.sdk?.apiVersion,
            readonly: ""
          }, null, 8, Mc)
        ])) : de("", !0),
        f("label", null, [
          m[21] || (m[21] = ye("ID", -1)),
          f("input", {
            value: e.manifest.id,
            onInput: m[3] || (m[3] = (h) => d(["id"], h.target.value))
          }, null, 40, Nc)
        ]),
        f("label", null, [
          m[22] || (m[22] = ye("名称", -1)),
          f("input", {
            value: e.manifest.name,
            onInput: m[4] || (m[4] = (h) => d(["name"], h.target.value))
          }, null, 40, Lc)
        ]),
        f("label", null, [
          m[23] || (m[23] = ye("版本", -1)),
          f("input", {
            value: e.manifest.version,
            onInput: m[5] || (m[5] = (h) => d(["version"], h.target.value))
          }, null, 40, Dc)
        ]),
        f("label", null, [
          m[24] || (m[24] = ye("描述", -1)),
          f("textarea", {
            value: e.manifest.description,
            onInput: m[6] || (m[6] = (h) => d(["description"], h.target.value))
          }, null, 40, zc)
        ]),
        f("label", null, [
          m[25] || (m[25] = ye("分类", -1)),
          f("input", {
            value: e.manifest.category,
            onInput: m[7] || (m[7] = (h) => d(["category"], h.target.value))
          }, null, 40, Wc)
        ]),
        f("label", null, [
          m[26] || (m[26] = ye("入口", -1)),
          f("input", {
            value: e.manifest.entry,
            onInput: m[8] || (m[8] = (h) => d(["entry"], h.target.value))
          }, null, 40, Rc)
        ]),
        f("label", null, [
          m[27] || (m[27] = ye("图标", -1)),
          f("input", {
            value: e.manifest.icon,
            onInput: m[9] || (m[9] = (h) => d(["icon"], h.target.value))
          }, null, 40, Fc)
        ]),
        f("fieldset", null, [
          m[31] || (m[31] = f("legend", null, "窗口", -1)),
          f("label", null, [
            m[28] || (m[28] = ye("宽度", -1)),
            f("input", {
              value: e.manifest.window?.width,
              onInput: m[10] || (m[10] = (h) => d(["window", "width"], h.target.value))
            }, null, 40, Hc)
          ]),
          f("label", null, [
            m[29] || (m[29] = ye("高度", -1)),
            f("input", {
              value: e.manifest.window?.height,
              onInput: m[11] || (m[11] = (h) => d(["window", "height"], h.target.value))
            }, null, 40, Vc)
          ]),
          f("label", Bc, [
            f("input", {
              type: "checkbox",
              checked: e.manifest.window?.singleton,
              onChange: m[12] || (m[12] = (h) => d(["window", "singleton"], h.target.checked))
            }, null, 40, Uc),
            m[30] || (m[30] = ye(" 单实例", -1))
          ])
        ]),
        f("fieldset", null, [
          m[36] || (m[36] = f("legend", null, "显示位置", -1)),
          f("label", Kc, [
            f("input", {
              type: "checkbox",
              checked: e.manifest.placement?.startMenu,
              onChange: m[13] || (m[13] = (h) => d(["placement", "startMenu"], h.target.checked))
            }, null, 40, Zc),
            m[32] || (m[32] = ye(" 开始菜单", -1))
          ]),
          f("label", Jc, [
            f("input", {
              type: "checkbox",
              checked: e.manifest.placement?.allFunctions,
              onChange: m[14] || (m[14] = (h) => d(["placement", "allFunctions"], h.target.checked))
            }, null, 40, Gc),
            m[33] || (m[33] = ye(" 全部功能", -1))
          ]),
          f("label", Xc, [
            f("input", {
              type: "checkbox",
              checked: e.manifest.placement?.desktop,
              onChange: m[15] || (m[15] = (h) => d(["placement", "desktop"], h.target.checked))
            }, null, 40, Yc),
            m[34] || (m[34] = ye(" 桌面", -1))
          ]),
          f("label", Qc, [
            f("input", {
              type: "checkbox",
              checked: e.manifest.placement?.taskbar,
              onChange: m[16] || (m[16] = (h) => d(["placement", "taskbar"], h.target.checked))
            }, null, 40, ed),
            m[35] || (m[35] = ye(" 任务栏", -1))
          ])
        ]),
        o.value ? (T(), M("fieldset", td, [
          m[37] || (m[37] = f("legend", null, "请求的权限", -1)),
          m[38] || (m[38] = f("p", { class: "inspector-note" }, "声明仅表示请求授权，不表示 policy allowed、grant 或 Runtime capability。", -1)),
          (T(!0), M(ie, null, Ue(c.value, (h) => (T(), M("label", {
            key: h.id,
            class: "permission-option"
          }, [
            f("span", sd, [
              f("input", {
                type: "checkbox",
                checked: e.manifest.permissions?.includes(h.id),
                onChange: (k) => i(h.id, k.target.checked)
              }, null, 40, rd),
              f("code", null, A(h.displayName || h.id) + " · " + A(h.id), 1)
            ]),
            f("small", null, A(n(h).description), 1),
            f("span", nd, [
              f("b", null, A(h.risk), 1),
              f("span", null, A(n(h).consent), 1),
              f("span", null, A(n(h).pilot), 1)
            ]),
            n(h).methods.length ? (T(), M("small", id, A(n(h).methods.join(", ")), 1)) : de("", !0)
          ]))), 128))
        ])) : (T(), M("p", od, "Manifest v1 不承载权限。升级到 v2 必须由开发者显式确认权限，Studio 不会从源码自动推断。")),
        m[39] || (m[39] = f("p", { class: "inspector-note" }, "catalog、package、runtime 为 published-only 字段，不在 Source Manifest 表单中开放。launch 保持平台保留。", -1))
      ], 32)) : (T(), M("div", Cc, "修复 JSON 错误后才能使用可视化表单。")),
      f("div", ad, A(e.diagnostics.length) + " 个 Manifest 问题", 1)
    ]));
  }
}, ud = { class: "permission-inspector" }, cd = {
  key: 0,
  class: "problems-empty"
}, dd = {
  __name: "PermissionInspector",
  props: {
    manifest: { type: Object, default: null },
    permissionRegistry: { type: Object, default: null },
    brokerMethods: { type: Object, default: null },
    runtimeCompatibility: { type: Object, default: null },
    decisions: { type: Array, default: () => [] }
  },
  setup(e) {
    const t = e, r = De(() => {
      const a = new Set(t.permissionRegistry?.sourceDeclaration?.declarablePermissionIds || []);
      return (t.permissionRegistry?.permissions || []).filter((l) => l.sourceDeclarable === !0 && a.has(l.id)).map((l) => {
        const u = (t.brokerMethods?.methods || []).filter((n) => n.requiredPermission === l.id), s = [...t.decisions].reverse().find((n) => n.permission === l.id), o = u[0]?.requiredRuntimeCapability, c = (t.runtimeCompatibility?.hostRuntimes || []).filter((n) => n.capabilities?.[o]).map((n) => `${n.id}: ${n.capabilities[o].status}`);
        return {
          ...l,
          methods: u,
          latest: s,
          declared: Array.isArray(t.manifest?.permissions) && t.manifest.permissions.includes(l.id),
          consent: u[0]?.consent || l.prompt || "未指定",
          capability: s?.capabilityState || (c.length ? c.join(" · ") : "未指定")
        };
      });
    });
    return (a, l) => (T(), M("div", ud, [
      l[9] || (l[9] = f("p", { class: "inspector-note" }, "Declaration、review policy、Host grant 与 Runtime capability 是独立事实。", -1)),
      (T(!0), M(ie, null, Ue(r.value, (u) => (T(), M("article", {
        key: u.id,
        class: "permission-card"
      }, [
        f("h3", null, A(u.displayName || u.id), 1),
        f("code", null, A(u.id), 1),
        f("p", null, A(u.description), 1),
        f("dl", null, [
          f("div", null, [
            l[0] || (l[0] = f("dt", null, "风险", -1)),
            f("dd", null, A(u.risk), 1)
          ]),
          f("div", null, [
            l[1] || (l[1] = f("dt", null, "同意方式", -1)),
            f("dd", null, A(u.consent), 1)
          ]),
          f("div", null, [
            l[2] || (l[2] = f("dt", null, "已声明", -1)),
            f("dd", null, A(u.declared ? "是" : "否"), 1)
          ]),
          f("div", null, [
            l[3] || (l[3] = f("dt", null, "策略", -1)),
            f("dd", null, A(u.latest?.policyDecision || "未评估"), 1)
          ]),
          f("div", null, [
            l[4] || (l[4] = f("dt", null, "授权", -1)),
            f("dd", null, A(u.latest?.grantState || "未评估"), 1)
          ]),
          f("div", null, [
            l[5] || (l[5] = f("dt", null, "运行时能力", -1)),
            f("dd", null, A(u.capability), 1)
          ]),
          f("div", null, [
            l[6] || (l[6] = f("dt", null, "生效结果", -1)),
            f("dd", null, A(u.latest ? u.latest.finalDecision : "未评估"), 1)
          ]),
          f("div", null, [
            l[7] || (l[7] = f("dt", null, "策略版本", -1)),
            f("dd", null, A(u.latest?.policyVersion || "—"), 1)
          ])
        ]),
        l[8] || (l[8] = f("h4", null, "Broker 方法", -1)),
        (T(!0), M(ie, null, Ue(u.methods, (s) => (T(), M("code", {
          key: s.id,
          class: "permission-method"
        }, A(s.id), 1))), 128))
      ]))), 128)),
      r.value.length ? de("", !0) : (T(), M("div", cd, "当前权限注册表没有可声明的预览权限。"))
    ]));
  }
};
function pd(e) {
  let t = 0;
  for (let r = 0; r < e.length; r += 1) {
    const a = e.charCodeAt(r);
    if (a >= 55296 && a <= 56319 && r + 1 < e.length) {
      const l = e.charCodeAt(r + 1);
      l >= 56320 && l <= 57343 && (r += 1);
    }
    t += 1;
  }
  return t;
}
const fd = { properties: { type: { enum: ["application", "system"] } } }, Hi = { properties: { defaultState: { enum: ["available", "installed"] }, source: { enum: ["repository", "preinstalled", "system"] } } }, md = { properties: { startMenuGroup: { enum: ["user", "system"] } } }, hd = { properties: { mode: { enum: ["iframe", "native", "shell"] } } }, yd = { properties: { status: { enum: ["published", "disabled"] } } }, Je = pd, gd = new RegExp("^[a-z0-9]+(?:[._-][a-z0-9]+)+$", "u"), vd = new RegExp("^[0-9]+(?:\\.[0-9]+){1,3}(?:[._-][a-z0-9]+)?$", "u"), ua = new RegExp("^(?!/)(?![A-Za-z]:)(?!.*\\\\)(?!.*(?:^|/)\\.{1,2}(?:/|$))(?!.*//).+$", "u"), wd = new RegExp("^\\.[a-z0-9]+$", "u"), bd = new RegExp("^[^/\\s]+/[^/\\s]+$", "u"), kd = new RegExp("\\.[Hh][Tt][Mm][Ll]?$", "u");
function qt(e, { instancePath: t = "", parentData: r, parentDataProperty: a, rootData: l = e, dynamicAnchors: u = {} } = {}) {
  let s = null, o = 0;
  const c = qt.evaluated;
  if (c.dynamicProps && (c.props = void 0), c.dynamicItems && (c.items = void 0), typeof e == "string") {
    if (Je(e) > 240) {
      const n = { instancePath: t, schemaPath: "#/$defs/safePackagePath/maxLength", keyword: "maxLength", params: { limit: 240 }, message: "must NOT have more than 240 characters" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (Je(e) < 1) {
      const n = { instancePath: t, schemaPath: "#/$defs/safePackagePath/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (!ua.test(e)) {
      const n = { instancePath: t, schemaPath: "#/$defs/safePackagePath/pattern", keyword: "pattern", params: { pattern: "^(?!/)(?![A-Za-z]:)(?!.*\\\\)(?!.*(?:^|/)\\.{1,2}(?:/|$))(?!.*//).+$" }, message: 'must match pattern "^(?!/)(?![A-Za-z]:)(?!.*\\\\)(?!.*(?:^|/)\\.{1,2}(?:/|$))(?!.*//).+$"' };
      s === null ? s = [n] : s.push(n), o++;
    }
  } else {
    const n = { instancePath: t, schemaPath: "#/$defs/safePackagePath/type", keyword: "type", params: { type: "string" }, message: "must be string" };
    s === null ? s = [n] : s.push(n), o++;
  }
  if (typeof e == "string" && !kd.test(e)) {
    const n = { instancePath: t, schemaPath: "#/allOf/1/pattern", keyword: "pattern", params: { pattern: "\\.[Hh][Tt][Mm][Ll]?$" }, message: 'must match pattern "\\.[Hh][Tt][Mm][Ll]?$"' };
    s === null ? s = [n] : s.push(n), o++;
  }
  return qt.errors = s, o === 0;
}
qt.evaluated = { dynamicProps: !1, dynamicItems: !1 };
const Pd = new RegExp("^[a-f0-9]{64}$", "u"), $d = new RegExp("^/api/function-package\\.asp\\?", "u");
function hs(e, { instancePath: t = "", parentData: r, parentDataProperty: a, rootData: l = e, dynamicAnchors: u = {} } = {}) {
  let s = null, o = 0;
  const c = hs.evaluated;
  if (c.dynamicProps && (c.props = void 0), c.dynamicItems && (c.items = void 0), e && typeof e == "object" && !Array.isArray(e)) {
    if (e.format === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "format" }, message: "must have required property 'format'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.size === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "size" }, message: "must have required property 'size'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.sha256 === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "sha256" }, message: "must have required property 'sha256'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.entry === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "entry" }, message: "must have required property 'entry'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.downloadUrl === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "downloadUrl" }, message: "must have required property 'downloadUrl'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.format !== void 0 && e.format !== "zip") {
      const n = { instancePath: t + "/format", schemaPath: "#/properties/format/const", keyword: "const", params: { allowedValue: "zip" }, message: "must be equal to constant" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.size !== void 0) {
      let n = e.size;
      if (!(typeof n == "number" && !(n % 1) && !isNaN(n))) {
        const i = { instancePath: t + "/size", schemaPath: "#/properties/size/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
        s === null ? s = [i] : s.push(i), o++;
      }
      if (typeof n == "number" && (n < 0 || isNaN(n))) {
        const i = { instancePath: t + "/size", schemaPath: "#/properties/size/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.sha256 !== void 0) {
      let n = e.sha256;
      if (typeof n == "string") {
        if (!Pd.test(n)) {
          const i = { instancePath: t + "/sha256", schemaPath: "#/properties/sha256/pattern", keyword: "pattern", params: { pattern: "^[a-f0-9]{64}$" }, message: 'must match pattern "^[a-f0-9]{64}$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/sha256", schemaPath: "#/properties/sha256/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.entry !== void 0 && (qt(e.entry, { instancePath: t + "/entry", parentData: e, parentDataProperty: "entry", rootData: l, dynamicAnchors: u }) || (s = s === null ? qt.errors : s.concat(qt.errors), o = s.length)), e.downloadUrl !== void 0) {
      let n = e.downloadUrl;
      if (typeof n == "string") {
        if (!$d.test(n)) {
          const i = { instancePath: t + "/downloadUrl", schemaPath: "#/properties/downloadUrl/pattern", keyword: "pattern", params: { pattern: "^/api/function-package\\.asp\\?" }, message: 'must match pattern "^/api/function-package\\.asp\\?"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/downloadUrl", schemaPath: "#/properties/downloadUrl/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
  } else {
    const n = { instancePath: t, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    s === null ? s = [n] : s.push(n), o++;
  }
  return hs.errors = s, o === 0;
}
hs.evaluated = { props: !0, dynamicProps: !1, dynamicItems: !1 };
function ys(e, { instancePath: t = "", parentData: r, parentDataProperty: a, rootData: l = e, dynamicAnchors: u = {} } = {}) {
  let s = null, o = 0;
  const c = ys.evaluated;
  if (c.dynamicProps && (c.props = void 0), c.dynamicItems && (c.items = void 0), e && typeof e == "object" && !Array.isArray(e)) {
    if (e.id === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "id" }, message: "must have required property 'id'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.type === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "type" }, message: "must have required property 'type'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.name === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "name" }, message: "must have required property 'name'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.version === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "version" }, message: "must have required property 'version'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.icon === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "icon" }, message: "must have required property 'icon'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.entry === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "entry" }, message: "must have required property 'entry'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.install === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "install" }, message: "must have required property 'install'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.placement === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "placement" }, message: "must have required property 'placement'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.window === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "window" }, message: "must have required property 'window'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.id !== void 0) {
      let n = e.id;
      if (typeof n == "string") {
        if (Je(n) > 160) {
          const i = { instancePath: t + "/id", schemaPath: "#/$defs/appId/maxLength", keyword: "maxLength", params: { limit: 160 }, message: "must NOT have more than 160 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (!gd.test(n)) {
          const i = { instancePath: t + "/id", schemaPath: "#/$defs/appId/pattern", keyword: "pattern", params: { pattern: "^[a-z0-9]+(?:[._-][a-z0-9]+)+$" }, message: 'must match pattern "^[a-z0-9]+(?:[._-][a-z0-9]+)+$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/id", schemaPath: "#/$defs/appId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.legacyIds !== void 0) {
      let n = e.legacyIds;
      if (Array.isArray(n)) {
        const i = n.length;
        for (let m = 0; m < i; m++) {
          let h = n[m];
          if (typeof h == "string") {
            if (Je(h) < 1) {
              const k = { instancePath: t + "/legacyIds/" + m, schemaPath: "#/properties/legacyIds/items/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
              s === null ? s = [k] : s.push(k), o++;
            }
          } else {
            const k = { instancePath: t + "/legacyIds/" + m, schemaPath: "#/properties/legacyIds/items/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            s === null ? s = [k] : s.push(k), o++;
          }
        }
        let d = n.length, y;
        if (d > 1) {
          const m = {};
          for (; d--; ) {
            let h = n[d];
            if (typeof h == "string") {
              if (typeof m[h] == "number") {
                y = m[h];
                const k = { instancePath: t + "/legacyIds", schemaPath: "#/properties/legacyIds/uniqueItems", keyword: "uniqueItems", params: { i: d, j: y }, message: "must NOT have duplicate items (items ## " + y + " and " + d + " are identical)" };
                s === null ? s = [k] : s.push(k), o++;
                break;
              }
              m[h] = d;
            }
          }
        }
      } else {
        const i = { instancePath: t + "/legacyIds", schemaPath: "#/properties/legacyIds/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.type !== void 0) {
      let n = e.type;
      if (!(n === "application" || n === "system")) {
        const i = { instancePath: t + "/type", schemaPath: "#/properties/type/enum", keyword: "enum", params: { allowedValues: fd.properties.type.enum }, message: "must be equal to one of the allowed values" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.name !== void 0) {
      let n = e.name;
      if (typeof n == "string") {
        if (Je(n) < 1) {
          const i = { instancePath: t + "/name", schemaPath: "#/properties/name/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/name", schemaPath: "#/properties/name/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.description !== void 0 && typeof e.description != "string") {
      const n = { instancePath: t + "/description", schemaPath: "#/properties/description/type", keyword: "type", params: { type: "string" }, message: "must be string" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.category !== void 0 && typeof e.category != "string") {
      const n = { instancePath: t + "/category", schemaPath: "#/properties/category/type", keyword: "type", params: { type: "string" }, message: "must be string" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.version !== void 0) {
      let n = e.version;
      if (typeof n == "string") {
        if (Je(n) > 40) {
          const i = { instancePath: t + "/version", schemaPath: "#/$defs/version/maxLength", keyword: "maxLength", params: { limit: 40 }, message: "must NOT have more than 40 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (!vd.test(n)) {
          const i = { instancePath: t + "/version", schemaPath: "#/$defs/version/pattern", keyword: "pattern", params: { pattern: "^[0-9]+(?:\\.[0-9]+){1,3}(?:[._-][a-z0-9]+)?$" }, message: 'must match pattern "^[0-9]+(?:\\.[0-9]+){1,3}(?:[._-][a-z0-9]+)?$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/version", schemaPath: "#/$defs/version/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.icon !== void 0) {
      let n = e.icon;
      if (typeof n == "string") {
        if (Je(n) > 240) {
          const i = { instancePath: t + "/icon", schemaPath: "#/$defs/safePackagePath/maxLength", keyword: "maxLength", params: { limit: 240 }, message: "must NOT have more than 240 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (Je(n) < 1) {
          const i = { instancePath: t + "/icon", schemaPath: "#/$defs/safePackagePath/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (!ua.test(n)) {
          const i = { instancePath: t + "/icon", schemaPath: "#/$defs/safePackagePath/pattern", keyword: "pattern", params: { pattern: "^(?!/)(?![A-Za-z]:)(?!.*\\\\)(?!.*(?:^|/)\\.{1,2}(?:/|$))(?!.*//).+$" }, message: 'must match pattern "^(?!/)(?![A-Za-z]:)(?!.*\\\\)(?!.*(?:^|/)\\.{1,2}(?:/|$))(?!.*//).+$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/icon", schemaPath: "#/$defs/safePackagePath/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.entry !== void 0 && (qt(e.entry, { instancePath: t + "/entry", parentData: e, parentDataProperty: "entry", rootData: l, dynamicAnchors: u }) || (s = s === null ? qt.errors : s.concat(qt.errors), o = s.length)), e.install !== void 0) {
      let n = e.install;
      if (n && typeof n == "object" && !Array.isArray(n)) {
        if (n.defaultState === void 0) {
          const i = { instancePath: t + "/install", schemaPath: "#/$defs/install/required", keyword: "required", params: { missingProperty: "defaultState" }, message: "must have required property 'defaultState'" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.source === void 0) {
          const i = { instancePath: t + "/install", schemaPath: "#/$defs/install/required", keyword: "required", params: { missingProperty: "source" }, message: "must have required property 'source'" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.uninstallable === void 0) {
          const i = { instancePath: t + "/install", schemaPath: "#/$defs/install/required", keyword: "required", params: { missingProperty: "uninstallable" }, message: "must have required property 'uninstallable'" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.defaultState !== void 0) {
          let i = n.defaultState;
          if (!(i === "available" || i === "installed")) {
            const d = { instancePath: t + "/install/defaultState", schemaPath: "#/$defs/install/properties/defaultState/enum", keyword: "enum", params: { allowedValues: Hi.properties.defaultState.enum }, message: "must be equal to one of the allowed values" };
            s === null ? s = [d] : s.push(d), o++;
          }
        }
        if (n.source !== void 0) {
          let i = n.source;
          if (!(i === "repository" || i === "preinstalled" || i === "system")) {
            const d = { instancePath: t + "/install/source", schemaPath: "#/$defs/install/properties/source/enum", keyword: "enum", params: { allowedValues: Hi.properties.source.enum }, message: "must be equal to one of the allowed values" };
            s === null ? s = [d] : s.push(d), o++;
          }
        }
        if (n.uninstallable !== void 0 && typeof n.uninstallable != "boolean") {
          const i = { instancePath: t + "/install/uninstallable", schemaPath: "#/$defs/install/properties/uninstallable/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/install", schemaPath: "#/$defs/install/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.placement !== void 0) {
      let n = e.placement;
      if (n && typeof n == "object" && !Array.isArray(n)) {
        if (n.desktop === void 0) {
          const i = { instancePath: t + "/placement", schemaPath: "#/$defs/placement/required", keyword: "required", params: { missingProperty: "desktop" }, message: "must have required property 'desktop'" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.startMenu === void 0) {
          const i = { instancePath: t + "/placement", schemaPath: "#/$defs/placement/required", keyword: "required", params: { missingProperty: "startMenu" }, message: "must have required property 'startMenu'" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.allFunctions === void 0) {
          const i = { instancePath: t + "/placement", schemaPath: "#/$defs/placement/required", keyword: "required", params: { missingProperty: "allFunctions" }, message: "must have required property 'allFunctions'" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.taskbar === void 0) {
          const i = { instancePath: t + "/placement", schemaPath: "#/$defs/placement/required", keyword: "required", params: { missingProperty: "taskbar" }, message: "must have required property 'taskbar'" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.desktop !== void 0 && typeof n.desktop != "boolean") {
          const i = { instancePath: t + "/placement/desktop", schemaPath: "#/$defs/placement/properties/desktop/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.startMenu !== void 0 && typeof n.startMenu != "boolean") {
          const i = { instancePath: t + "/placement/startMenu", schemaPath: "#/$defs/placement/properties/startMenu/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.startMenuGroup !== void 0) {
          let i = n.startMenuGroup;
          if (!(i === "user" || i === "system")) {
            const d = { instancePath: t + "/placement/startMenuGroup", schemaPath: "#/$defs/placement/properties/startMenuGroup/enum", keyword: "enum", params: { allowedValues: md.properties.startMenuGroup.enum }, message: "must be equal to one of the allowed values" };
            s === null ? s = [d] : s.push(d), o++;
          }
        }
        if (n.startMenuOrder !== void 0) {
          let i = n.startMenuOrder;
          if (!(typeof i == "number" && !(i % 1) && !isNaN(i))) {
            const d = { instancePath: t + "/placement/startMenuOrder", schemaPath: "#/$defs/placement/properties/startMenuOrder/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
            s === null ? s = [d] : s.push(d), o++;
          }
          if (typeof i == "number" && (i < 0 || isNaN(i))) {
            const d = { instancePath: t + "/placement/startMenuOrder", schemaPath: "#/$defs/placement/properties/startMenuOrder/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
            s === null ? s = [d] : s.push(d), o++;
          }
        }
        if (n.allFunctions !== void 0 && typeof n.allFunctions != "boolean") {
          const i = { instancePath: t + "/placement/allFunctions", schemaPath: "#/$defs/placement/properties/allFunctions/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.taskbar !== void 0 && typeof n.taskbar != "boolean") {
          const i = { instancePath: t + "/placement/taskbar", schemaPath: "#/$defs/placement/properties/taskbar/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/placement", schemaPath: "#/$defs/placement/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.window !== void 0) {
      let n = e.window;
      if (n && typeof n == "object" && !Array.isArray(n)) {
        if (n.mode === void 0) {
          const i = { instancePath: t + "/window", schemaPath: "#/$defs/window/required", keyword: "required", params: { missingProperty: "mode" }, message: "must have required property 'mode'" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.singleton === void 0) {
          const i = { instancePath: t + "/window", schemaPath: "#/$defs/window/required", keyword: "required", params: { missingProperty: "singleton" }, message: "must have required property 'singleton'" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.width === void 0) {
          const i = { instancePath: t + "/window", schemaPath: "#/$defs/window/required", keyword: "required", params: { missingProperty: "width" }, message: "must have required property 'width'" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.height === void 0) {
          const i = { instancePath: t + "/window", schemaPath: "#/$defs/window/required", keyword: "required", params: { missingProperty: "height" }, message: "must have required property 'height'" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.mode !== void 0) {
          let i = n.mode;
          if (!(i === "iframe" || i === "native" || i === "shell")) {
            const d = { instancePath: t + "/window/mode", schemaPath: "#/$defs/window/properties/mode/enum", keyword: "enum", params: { allowedValues: hd.properties.mode.enum }, message: "must be equal to one of the allowed values" };
            s === null ? s = [d] : s.push(d), o++;
          }
        }
        if (n.singleton !== void 0 && typeof n.singleton != "boolean") {
          const i = { instancePath: t + "/window/singleton", schemaPath: "#/$defs/window/properties/singleton/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.width !== void 0) {
          let i = n.width;
          if (typeof i == "string") {
            if (Je(i) < 1) {
              const d = { instancePath: t + "/window/width", schemaPath: "#/$defs/window/properties/width/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
              s === null ? s = [d] : s.push(d), o++;
            }
          } else {
            const d = { instancePath: t + "/window/width", schemaPath: "#/$defs/window/properties/width/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            s === null ? s = [d] : s.push(d), o++;
          }
        }
        if (n.height !== void 0) {
          let i = n.height;
          if (typeof i == "string") {
            if (Je(i) < 1) {
              const d = { instancePath: t + "/window/height", schemaPath: "#/$defs/window/properties/height/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
              s === null ? s = [d] : s.push(d), o++;
            }
          } else {
            const d = { instancePath: t + "/window/height", schemaPath: "#/$defs/window/properties/height/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            s === null ? s = [d] : s.push(d), o++;
          }
        }
        if (n.className !== void 0 && typeof n.className != "string") {
          const i = { instancePath: t + "/window/className", schemaPath: "#/$defs/window/properties/className/type", keyword: "type", params: { type: "string" }, message: "must be string" };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/window", schemaPath: "#/$defs/window/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.fileHandlers !== void 0) {
      let n = e.fileHandlers;
      if (Array.isArray(n)) {
        const i = n.length;
        for (let d = 0; d < i; d++) {
          let y = n[d];
          if (y && typeof y == "object" && !Array.isArray(y)) {
            if (y.action === void 0) {
              const m = { instancePath: t + "/fileHandlers/" + d, schemaPath: "#/$defs/fileHandler/required", keyword: "required", params: { missingProperty: "action" }, message: "must have required property 'action'" };
              s === null ? s = [m] : s.push(m), o++;
            }
            if (y.adapter === void 0) {
              const m = { instancePath: t + "/fileHandlers/" + d, schemaPath: "#/$defs/fileHandler/required", keyword: "required", params: { missingProperty: "adapter" }, message: "must have required property 'adapter'" };
              s === null ? s = [m] : s.push(m), o++;
            }
            if (y.action !== void 0) {
              let m = y.action;
              if (typeof m == "string") {
                if (Je(m) < 1) {
                  const h = { instancePath: t + "/fileHandlers/" + d + "/action", schemaPath: "#/$defs/fileHandler/properties/action/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                  s === null ? s = [h] : s.push(h), o++;
                }
              } else {
                const h = { instancePath: t + "/fileHandlers/" + d + "/action", schemaPath: "#/$defs/fileHandler/properties/action/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                s === null ? s = [h] : s.push(h), o++;
              }
            }
            if (y.adapter !== void 0) {
              let m = y.adapter;
              if (typeof m == "string") {
                if (Je(m) < 1) {
                  const h = { instancePath: t + "/fileHandlers/" + d + "/adapter", schemaPath: "#/$defs/fileHandler/properties/adapter/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                  s === null ? s = [h] : s.push(h), o++;
                }
              } else {
                const h = { instancePath: t + "/fileHandlers/" + d + "/adapter", schemaPath: "#/$defs/fileHandler/properties/adapter/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                s === null ? s = [h] : s.push(h), o++;
              }
            }
            if (y.extensions !== void 0) {
              let m = y.extensions;
              if (Array.isArray(m)) {
                const h = m.length;
                for (let $ = 0; $ < h; $++) {
                  let j = m[$];
                  if (typeof j == "string") {
                    if (!wd.test(j)) {
                      const O = { instancePath: t + "/fileHandlers/" + d + "/extensions/" + $, schemaPath: "#/$defs/fileHandler/properties/extensions/items/pattern", keyword: "pattern", params: { pattern: "^\\.[a-z0-9]+$" }, message: 'must match pattern "^\\.[a-z0-9]+$"' };
                      s === null ? s = [O] : s.push(O), o++;
                    }
                  } else {
                    const O = { instancePath: t + "/fileHandlers/" + d + "/extensions/" + $, schemaPath: "#/$defs/fileHandler/properties/extensions/items/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    s === null ? s = [O] : s.push(O), o++;
                  }
                }
                let k = m.length, E;
                if (k > 1) {
                  const $ = {};
                  for (; k--; ) {
                    let j = m[k];
                    if (typeof j == "string") {
                      if (typeof $[j] == "number") {
                        E = $[j];
                        const O = { instancePath: t + "/fileHandlers/" + d + "/extensions", schemaPath: "#/$defs/fileHandler/properties/extensions/uniqueItems", keyword: "uniqueItems", params: { i: k, j: E }, message: "must NOT have duplicate items (items ## " + E + " and " + k + " are identical)" };
                        s === null ? s = [O] : s.push(O), o++;
                        break;
                      }
                      $[j] = k;
                    }
                  }
                }
              } else {
                const h = { instancePath: t + "/fileHandlers/" + d + "/extensions", schemaPath: "#/$defs/fileHandler/properties/extensions/type", keyword: "type", params: { type: "array" }, message: "must be array" };
                s === null ? s = [h] : s.push(h), o++;
              }
            }
            if (y.mimeTypes !== void 0) {
              let m = y.mimeTypes;
              if (Array.isArray(m)) {
                const h = m.length;
                for (let $ = 0; $ < h; $++) {
                  let j = m[$];
                  if (typeof j == "string") {
                    if (!bd.test(j)) {
                      const O = { instancePath: t + "/fileHandlers/" + d + "/mimeTypes/" + $, schemaPath: "#/$defs/fileHandler/properties/mimeTypes/items/pattern", keyword: "pattern", params: { pattern: "^[^/\\s]+/[^/\\s]+$" }, message: 'must match pattern "^[^/\\s]+/[^/\\s]+$"' };
                      s === null ? s = [O] : s.push(O), o++;
                    }
                  } else {
                    const O = { instancePath: t + "/fileHandlers/" + d + "/mimeTypes/" + $, schemaPath: "#/$defs/fileHandler/properties/mimeTypes/items/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    s === null ? s = [O] : s.push(O), o++;
                  }
                }
                let k = m.length, E;
                if (k > 1) {
                  const $ = {};
                  for (; k--; ) {
                    let j = m[k];
                    if (typeof j == "string") {
                      if (typeof $[j] == "number") {
                        E = $[j];
                        const O = { instancePath: t + "/fileHandlers/" + d + "/mimeTypes", schemaPath: "#/$defs/fileHandler/properties/mimeTypes/uniqueItems", keyword: "uniqueItems", params: { i: k, j: E }, message: "must NOT have duplicate items (items ## " + E + " and " + k + " are identical)" };
                        s === null ? s = [O] : s.push(O), o++;
                        break;
                      }
                      $[j] = k;
                    }
                  }
                }
              } else {
                const h = { instancePath: t + "/fileHandlers/" + d + "/mimeTypes", schemaPath: "#/$defs/fileHandler/properties/mimeTypes/type", keyword: "type", params: { type: "array" }, message: "must be array" };
                s === null ? s = [h] : s.push(h), o++;
              }
            }
            if (y.priority !== void 0 && typeof y.priority != "number") {
              const m = { instancePath: t + "/fileHandlers/" + d + "/priority", schemaPath: "#/$defs/fileHandler/properties/priority/type", keyword: "type", params: { type: "number" }, message: "must be number" };
              s === null ? s = [m] : s.push(m), o++;
            }
          } else {
            const m = { instancePath: t + "/fileHandlers/" + d, schemaPath: "#/$defs/fileHandler/type", keyword: "type", params: { type: "object" }, message: "must be object" };
            s === null ? s = [m] : s.push(m), o++;
          }
        }
      } else {
        const i = { instancePath: t + "/fileHandlers", schemaPath: "#/properties/fileHandlers/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.launch !== void 0) {
      let n = e.launch;
      if (n && typeof n == "object" && !Array.isArray(n)) {
        if (n.adapter !== void 0) {
          let i = n.adapter;
          if (typeof i == "string") {
            if (Je(i) < 1) {
              const d = { instancePath: t + "/launch/adapter", schemaPath: "#/$defs/launch/properties/adapter/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
              s === null ? s = [d] : s.push(d), o++;
            }
          } else {
            const d = { instancePath: t + "/launch/adapter", schemaPath: "#/$defs/launch/properties/adapter/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            s === null ? s = [d] : s.push(d), o++;
          }
        }
      } else {
        const i = { instancePath: t + "/launch", schemaPath: "#/$defs/launch/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.catalog !== void 0) {
      let n = e.catalog;
      if (n && typeof n == "object" && !Array.isArray(n)) {
        if (n.status !== void 0) {
          let i = n.status;
          if (!(i === "published" || i === "disabled")) {
            const d = { instancePath: t + "/catalog/status", schemaPath: "#/$defs/catalog/properties/status/enum", keyword: "enum", params: { allowedValues: yd.properties.status.enum }, message: "must be equal to one of the allowed values" };
            s === null ? s = [d] : s.push(d), o++;
          }
        }
      } else {
        const i = { instancePath: t + "/catalog", schemaPath: "#/$defs/catalog/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.package !== void 0 && (hs(e.package, { instancePath: t + "/package", parentData: e, parentDataProperty: "package", rootData: l, dynamicAnchors: u }) || (s = s === null ? hs.errors : s.concat(hs.errors), o = s.length)), e.runtime !== void 0) {
      let n = e.runtime;
      if (n && typeof n == "object" && !Array.isArray(n)) {
        if (n.model === void 0) {
          const i = { instancePath: t + "/runtime", schemaPath: "#/$defs/runtime/required", keyword: "required", params: { missingProperty: "model" }, message: "must have required property 'model'" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.network === void 0) {
          const i = { instancePath: t + "/runtime", schemaPath: "#/$defs/runtime/required", keyword: "required", params: { missingProperty: "network" }, message: "must have required property 'network'" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.sameOrigin === void 0) {
          const i = { instancePath: t + "/runtime", schemaPath: "#/$defs/runtime/required", keyword: "required", params: { missingProperty: "sameOrigin" }, message: "must have required property 'sameOrigin'" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.model !== void 0 && n.model !== "browser-zip-sandbox-v1") {
          const i = { instancePath: t + "/runtime/model", schemaPath: "#/$defs/runtime/properties/model/const", keyword: "const", params: { allowedValue: "browser-zip-sandbox-v1" }, message: "must be equal to constant" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.network !== void 0 && n.network !== "none") {
          const i = { instancePath: t + "/runtime/network", schemaPath: "#/$defs/runtime/properties/network/const", keyword: "const", params: { allowedValue: "none" }, message: "must be equal to constant" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.sameOrigin !== void 0 && n.sameOrigin !== !1) {
          const i = { instancePath: t + "/runtime/sameOrigin", schemaPath: "#/$defs/runtime/properties/sameOrigin/const", keyword: "const", params: { allowedValue: !1 }, message: "must be equal to constant" };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/runtime", schemaPath: "#/$defs/runtime/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
  } else {
    const n = { instancePath: t, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    s === null ? s = [n] : s.push(n), o++;
  }
  return ys.errors = s, o === 0;
}
ys.evaluated = { props: !0, dynamicProps: !1, dynamicItems: !1 };
function er(e, { instancePath: t = "", parentData: r, parentDataProperty: a, rootData: l = e, dynamicAnchors: u = {} } = {}) {
  let s = null, o = 0;
  const c = er.evaluated;
  return c.dynamicProps && (c.props = void 0), c.dynamicItems && (c.items = void 0), ys(e, { instancePath: t, parentData: r, parentDataProperty: a, rootData: l, dynamicAnchors: u }) || (s = s === null ? ys.errors : s.concat(ys.errors), o = s.length), er.errors = s, o === 0;
}
er.evaluated = { props: !0, dynamicProps: !1, dynamicItems: !1 };
function Id(e) {
  let t = 0;
  for (let r = 0; r < e.length; r += 1) {
    const a = e.charCodeAt(r);
    if (a >= 55296 && a <= 56319 && r + 1 < e.length) {
      const l = e.charCodeAt(r + 1);
      l >= 56320 && l <= 57343 && (r += 1);
    }
    t += 1;
  }
  return t;
}
function Sd(e, t) {
  return e === t;
}
const qd = { properties: { type: { enum: ["application", "system"] } } }, Vi = { properties: { defaultState: { enum: ["available", "installed"] }, source: { enum: ["repository", "preinstalled", "system"] } } }, xd = { properties: { startMenuGroup: { enum: ["user", "system"] } } }, Ad = { properties: { mode: { enum: ["iframe", "native", "shell"] } } }, Ed = { properties: { status: { enum: ["published", "disabled"] } } }, jd = { enum: ["device.battery-status.read", "app.actions.invoke"] }, Td = Sd;
function gs(e, { instancePath: t = "", parentData: r, parentDataProperty: a, rootData: l = e, dynamicAnchors: u = {} } = {}) {
  let s = null, o = 0;
  const c = gs.evaluated;
  if (c.dynamicProps && (c.props = void 0), c.dynamicItems && (c.items = void 0), Array.isArray(e)) {
    const n = e.length;
    for (let y = 0; y < n; y++) {
      let m = e[y];
      if (typeof m != "string") {
        const h = { instancePath: t + "/" + y, schemaPath: "https://www.y0.hk/data/sdk/permissions-v1.json#/$defs/permissionId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [h] : s.push(h), o++;
      }
      if (!(m === "device.battery-status.read" || m === "app.actions.invoke")) {
        const h = { instancePath: t + "/" + y, schemaPath: "https://www.y0.hk/data/sdk/permissions-v1.json#/$defs/permissionId/enum", keyword: "enum", params: { allowedValues: jd.enum }, message: "must be equal to one of the allowed values" };
        s === null ? s = [h] : s.push(h), o++;
      }
    }
    let i = e.length, d;
    if (i > 1) {
      e: for (; i--; )
        for (d = i; d--; )
          if (Td(e[i], e[d])) {
            const y = { instancePath: t, schemaPath: "#/uniqueItems", keyword: "uniqueItems", params: { i, j: d }, message: "must NOT have duplicate items (items ## " + d + " and " + i + " are identical)" };
            s === null ? s = [y] : s.push(y), o++;
            break e;
          }
    }
  } else {
    const n = { instancePath: t, schemaPath: "#/type", keyword: "type", params: { type: "array" }, message: "must be array" };
    s === null ? s = [n] : s.push(n), o++;
  }
  return gs.errors = s, o === 0;
}
gs.evaluated = { items: !0, dynamicProps: !1, dynamicItems: !1 };
const Ge = Id, ca = new RegExp("^(?!/)(?![A-Za-z]:)(?!.*\\\\)(?!.*(?:^|/)\\.{1,2}(?:/|$))(?!.*//).+$", "u"), Cd = new RegExp("\\.[Hh][Tt][Mm][Ll]?$", "u");
function xt(e, { instancePath: t = "", parentData: r, parentDataProperty: a, rootData: l = e, dynamicAnchors: u = {} } = {}) {
  let s = null, o = 0;
  const c = xt.evaluated;
  if (c.dynamicProps && (c.props = void 0), c.dynamicItems && (c.items = void 0), typeof e == "string") {
    if (Ge(e) > 240) {
      const n = { instancePath: t, schemaPath: "#/$defs/safePackagePath/maxLength", keyword: "maxLength", params: { limit: 240 }, message: "must NOT have more than 240 characters" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (Ge(e) < 1) {
      const n = { instancePath: t, schemaPath: "#/$defs/safePackagePath/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (!ca.test(e)) {
      const n = { instancePath: t, schemaPath: "#/$defs/safePackagePath/pattern", keyword: "pattern", params: { pattern: "^(?!/)(?![A-Za-z]:)(?!.*\\\\)(?!.*(?:^|/)\\.{1,2}(?:/|$))(?!.*//).+$" }, message: 'must match pattern "^(?!/)(?![A-Za-z]:)(?!.*\\\\)(?!.*(?:^|/)\\.{1,2}(?:/|$))(?!.*//).+$"' };
      s === null ? s = [n] : s.push(n), o++;
    }
  } else {
    const n = { instancePath: t, schemaPath: "#/$defs/safePackagePath/type", keyword: "type", params: { type: "string" }, message: "must be string" };
    s === null ? s = [n] : s.push(n), o++;
  }
  if (typeof e == "string" && !Cd.test(e)) {
    const n = { instancePath: t, schemaPath: "#/allOf/1/pattern", keyword: "pattern", params: { pattern: "\\.[Hh][Tt][Mm][Ll]?$" }, message: 'must match pattern "\\.[Hh][Tt][Mm][Ll]?$"' };
    s === null ? s = [n] : s.push(n), o++;
  }
  return xt.errors = s, o === 0;
}
xt.evaluated = { dynamicProps: !1, dynamicItems: !1 };
const Od = new RegExp("^[a-f0-9]{64}$", "u"), _d = new RegExp("^/api/function-package\\.asp\\?", "u");
function vs(e, { instancePath: t = "", parentData: r, parentDataProperty: a, rootData: l = e, dynamicAnchors: u = {} } = {}) {
  let s = null, o = 0;
  const c = vs.evaluated;
  if (c.dynamicProps && (c.props = void 0), c.dynamicItems && (c.items = void 0), e && typeof e == "object" && !Array.isArray(e)) {
    if (e.format === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "format" }, message: "must have required property 'format'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.size === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "size" }, message: "must have required property 'size'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.sha256 === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "sha256" }, message: "must have required property 'sha256'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.entry === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "entry" }, message: "must have required property 'entry'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.downloadUrl === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "downloadUrl" }, message: "must have required property 'downloadUrl'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.format !== void 0 && e.format !== "zip") {
      const n = { instancePath: t + "/format", schemaPath: "#/properties/format/const", keyword: "const", params: { allowedValue: "zip" }, message: "must be equal to constant" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.size !== void 0) {
      let n = e.size;
      if (!(typeof n == "number" && !(n % 1) && !isNaN(n))) {
        const i = { instancePath: t + "/size", schemaPath: "#/properties/size/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
        s === null ? s = [i] : s.push(i), o++;
      }
      if (typeof n == "number" && (n < 0 || isNaN(n))) {
        const i = { instancePath: t + "/size", schemaPath: "#/properties/size/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.sha256 !== void 0) {
      let n = e.sha256;
      if (typeof n == "string") {
        if (!Od.test(n)) {
          const i = { instancePath: t + "/sha256", schemaPath: "#/properties/sha256/pattern", keyword: "pattern", params: { pattern: "^[a-f0-9]{64}$" }, message: 'must match pattern "^[a-f0-9]{64}$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/sha256", schemaPath: "#/properties/sha256/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.entry !== void 0 && (xt(e.entry, { instancePath: t + "/entry", parentData: e, parentDataProperty: "entry", rootData: l, dynamicAnchors: u }) || (s = s === null ? xt.errors : s.concat(xt.errors), o = s.length)), e.downloadUrl !== void 0) {
      let n = e.downloadUrl;
      if (typeof n == "string") {
        if (!_d.test(n)) {
          const i = { instancePath: t + "/downloadUrl", schemaPath: "#/properties/downloadUrl/pattern", keyword: "pattern", params: { pattern: "^/api/function-package\\.asp\\?" }, message: 'must match pattern "^/api/function-package\\.asp\\?"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/downloadUrl", schemaPath: "#/properties/downloadUrl/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
  } else {
    const n = { instancePath: t, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    s === null ? s = [n] : s.push(n), o++;
  }
  return vs.errors = s, o === 0;
}
vs.evaluated = { props: !0, dynamicProps: !1, dynamicItems: !1 };
const Md = new RegExp("^[a-z0-9]+(?:[._-][a-z0-9]+)+$", "u"), Nd = new RegExp("^[0-9]+(?:\\.[0-9]+){1,3}(?:[._-][a-z0-9]+)?$", "u"), Ld = new RegExp("^\\.[a-z0-9]+$", "u"), Dd = new RegExp("^[^/\\s]+/[^/\\s]+$", "u");
function ws(e, { instancePath: t = "", parentData: r, parentDataProperty: a, rootData: l = e, dynamicAnchors: u = {} } = {}) {
  let s = null, o = 0;
  const c = ws.evaluated;
  if (c.dynamicProps && (c.props = void 0), c.dynamicItems && (c.items = void 0), e && typeof e == "object" && !Array.isArray(e)) {
    if (e.manifestVersion === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "manifestVersion" }, message: "must have required property 'manifestVersion'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.sdk === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "sdk" }, message: "must have required property 'sdk'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.permissions === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "permissions" }, message: "must have required property 'permissions'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.id === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "id" }, message: "must have required property 'id'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.type === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "type" }, message: "must have required property 'type'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.name === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "name" }, message: "must have required property 'name'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.version === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "version" }, message: "must have required property 'version'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.icon === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "icon" }, message: "must have required property 'icon'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.entry === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "entry" }, message: "must have required property 'entry'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.install === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "install" }, message: "must have required property 'install'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.placement === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "placement" }, message: "must have required property 'placement'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.window === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "window" }, message: "must have required property 'window'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.manifestVersion !== void 0 && e.manifestVersion !== 2) {
      const n = { instancePath: t + "/manifestVersion", schemaPath: "#/properties/manifestVersion/const", keyword: "const", params: { allowedValue: 2 }, message: "must be equal to constant" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.sdk !== void 0) {
      let n = e.sdk;
      if (n && typeof n == "object" && !Array.isArray(n)) {
        if (n.apiVersion === void 0) {
          const i = { instancePath: t + "/sdk", schemaPath: "#/$defs/sdk/required", keyword: "required", params: { missingProperty: "apiVersion" }, message: "must have required property 'apiVersion'" };
          s === null ? s = [i] : s.push(i), o++;
        }
        for (const i in n)
          if (i !== "apiVersion") {
            const d = { instancePath: t + "/sdk", schemaPath: "#/$defs/sdk/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: i }, message: "must NOT have additional properties" };
            s === null ? s = [d] : s.push(d), o++;
          }
        if (n.apiVersion !== void 0 && n.apiVersion !== "1") {
          const i = { instancePath: t + "/sdk/apiVersion", schemaPath: "#/$defs/sdk/properties/apiVersion/const", keyword: "const", params: { allowedValue: "1" }, message: "must be equal to constant" };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/sdk", schemaPath: "#/$defs/sdk/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.permissions !== void 0 && (gs(e.permissions, { instancePath: t + "/permissions", parentData: e, parentDataProperty: "permissions", rootData: l, dynamicAnchors: u }) || (s = s === null ? gs.errors : s.concat(gs.errors), o = s.length)), e.id !== void 0) {
      let n = e.id;
      if (typeof n == "string") {
        if (Ge(n) > 160) {
          const i = { instancePath: t + "/id", schemaPath: "#/$defs/appId/maxLength", keyword: "maxLength", params: { limit: 160 }, message: "must NOT have more than 160 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (!Md.test(n)) {
          const i = { instancePath: t + "/id", schemaPath: "#/$defs/appId/pattern", keyword: "pattern", params: { pattern: "^[a-z0-9]+(?:[._-][a-z0-9]+)+$" }, message: 'must match pattern "^[a-z0-9]+(?:[._-][a-z0-9]+)+$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/id", schemaPath: "#/$defs/appId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.legacyIds !== void 0) {
      let n = e.legacyIds;
      if (Array.isArray(n)) {
        const i = n.length;
        for (let m = 0; m < i; m++) {
          let h = n[m];
          if (typeof h == "string") {
            if (Ge(h) < 1) {
              const k = { instancePath: t + "/legacyIds/" + m, schemaPath: "#/properties/legacyIds/items/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
              s === null ? s = [k] : s.push(k), o++;
            }
          } else {
            const k = { instancePath: t + "/legacyIds/" + m, schemaPath: "#/properties/legacyIds/items/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            s === null ? s = [k] : s.push(k), o++;
          }
        }
        let d = n.length, y;
        if (d > 1) {
          const m = {};
          for (; d--; ) {
            let h = n[d];
            if (typeof h == "string") {
              if (typeof m[h] == "number") {
                y = m[h];
                const k = { instancePath: t + "/legacyIds", schemaPath: "#/properties/legacyIds/uniqueItems", keyword: "uniqueItems", params: { i: d, j: y }, message: "must NOT have duplicate items (items ## " + y + " and " + d + " are identical)" };
                s === null ? s = [k] : s.push(k), o++;
                break;
              }
              m[h] = d;
            }
          }
        }
      } else {
        const i = { instancePath: t + "/legacyIds", schemaPath: "#/properties/legacyIds/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.type !== void 0) {
      let n = e.type;
      if (!(n === "application" || n === "system")) {
        const i = { instancePath: t + "/type", schemaPath: "#/properties/type/enum", keyword: "enum", params: { allowedValues: qd.properties.type.enum }, message: "must be equal to one of the allowed values" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.name !== void 0) {
      let n = e.name;
      if (typeof n == "string") {
        if (Ge(n) < 1) {
          const i = { instancePath: t + "/name", schemaPath: "#/properties/name/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/name", schemaPath: "#/properties/name/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.description !== void 0 && typeof e.description != "string") {
      const n = { instancePath: t + "/description", schemaPath: "#/properties/description/type", keyword: "type", params: { type: "string" }, message: "must be string" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.category !== void 0 && typeof e.category != "string") {
      const n = { instancePath: t + "/category", schemaPath: "#/properties/category/type", keyword: "type", params: { type: "string" }, message: "must be string" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.version !== void 0) {
      let n = e.version;
      if (typeof n == "string") {
        if (Ge(n) > 40) {
          const i = { instancePath: t + "/version", schemaPath: "#/$defs/version/maxLength", keyword: "maxLength", params: { limit: 40 }, message: "must NOT have more than 40 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (!Nd.test(n)) {
          const i = { instancePath: t + "/version", schemaPath: "#/$defs/version/pattern", keyword: "pattern", params: { pattern: "^[0-9]+(?:\\.[0-9]+){1,3}(?:[._-][a-z0-9]+)?$" }, message: 'must match pattern "^[0-9]+(?:\\.[0-9]+){1,3}(?:[._-][a-z0-9]+)?$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/version", schemaPath: "#/$defs/version/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.icon !== void 0) {
      let n = e.icon;
      if (typeof n == "string") {
        if (Ge(n) > 240) {
          const i = { instancePath: t + "/icon", schemaPath: "#/$defs/safePackagePath/maxLength", keyword: "maxLength", params: { limit: 240 }, message: "must NOT have more than 240 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (Ge(n) < 1) {
          const i = { instancePath: t + "/icon", schemaPath: "#/$defs/safePackagePath/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (!ca.test(n)) {
          const i = { instancePath: t + "/icon", schemaPath: "#/$defs/safePackagePath/pattern", keyword: "pattern", params: { pattern: "^(?!/)(?![A-Za-z]:)(?!.*\\\\)(?!.*(?:^|/)\\.{1,2}(?:/|$))(?!.*//).+$" }, message: 'must match pattern "^(?!/)(?![A-Za-z]:)(?!.*\\\\)(?!.*(?:^|/)\\.{1,2}(?:/|$))(?!.*//).+$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/icon", schemaPath: "#/$defs/safePackagePath/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.entry !== void 0 && (xt(e.entry, { instancePath: t + "/entry", parentData: e, parentDataProperty: "entry", rootData: l, dynamicAnchors: u }) || (s = s === null ? xt.errors : s.concat(xt.errors), o = s.length)), e.install !== void 0) {
      let n = e.install;
      if (n && typeof n == "object" && !Array.isArray(n)) {
        if (n.defaultState === void 0) {
          const i = { instancePath: t + "/install", schemaPath: "#/$defs/install/required", keyword: "required", params: { missingProperty: "defaultState" }, message: "must have required property 'defaultState'" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.source === void 0) {
          const i = { instancePath: t + "/install", schemaPath: "#/$defs/install/required", keyword: "required", params: { missingProperty: "source" }, message: "must have required property 'source'" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.uninstallable === void 0) {
          const i = { instancePath: t + "/install", schemaPath: "#/$defs/install/required", keyword: "required", params: { missingProperty: "uninstallable" }, message: "must have required property 'uninstallable'" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.defaultState !== void 0) {
          let i = n.defaultState;
          if (!(i === "available" || i === "installed")) {
            const d = { instancePath: t + "/install/defaultState", schemaPath: "#/$defs/install/properties/defaultState/enum", keyword: "enum", params: { allowedValues: Vi.properties.defaultState.enum }, message: "must be equal to one of the allowed values" };
            s === null ? s = [d] : s.push(d), o++;
          }
        }
        if (n.source !== void 0) {
          let i = n.source;
          if (!(i === "repository" || i === "preinstalled" || i === "system")) {
            const d = { instancePath: t + "/install/source", schemaPath: "#/$defs/install/properties/source/enum", keyword: "enum", params: { allowedValues: Vi.properties.source.enum }, message: "must be equal to one of the allowed values" };
            s === null ? s = [d] : s.push(d), o++;
          }
        }
        if (n.uninstallable !== void 0 && typeof n.uninstallable != "boolean") {
          const i = { instancePath: t + "/install/uninstallable", schemaPath: "#/$defs/install/properties/uninstallable/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/install", schemaPath: "#/$defs/install/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.placement !== void 0) {
      let n = e.placement;
      if (n && typeof n == "object" && !Array.isArray(n)) {
        if (n.desktop === void 0) {
          const i = { instancePath: t + "/placement", schemaPath: "#/$defs/placement/required", keyword: "required", params: { missingProperty: "desktop" }, message: "must have required property 'desktop'" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.startMenu === void 0) {
          const i = { instancePath: t + "/placement", schemaPath: "#/$defs/placement/required", keyword: "required", params: { missingProperty: "startMenu" }, message: "must have required property 'startMenu'" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.allFunctions === void 0) {
          const i = { instancePath: t + "/placement", schemaPath: "#/$defs/placement/required", keyword: "required", params: { missingProperty: "allFunctions" }, message: "must have required property 'allFunctions'" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.taskbar === void 0) {
          const i = { instancePath: t + "/placement", schemaPath: "#/$defs/placement/required", keyword: "required", params: { missingProperty: "taskbar" }, message: "must have required property 'taskbar'" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.desktop !== void 0 && typeof n.desktop != "boolean") {
          const i = { instancePath: t + "/placement/desktop", schemaPath: "#/$defs/placement/properties/desktop/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.startMenu !== void 0 && typeof n.startMenu != "boolean") {
          const i = { instancePath: t + "/placement/startMenu", schemaPath: "#/$defs/placement/properties/startMenu/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.startMenuGroup !== void 0) {
          let i = n.startMenuGroup;
          if (!(i === "user" || i === "system")) {
            const d = { instancePath: t + "/placement/startMenuGroup", schemaPath: "#/$defs/placement/properties/startMenuGroup/enum", keyword: "enum", params: { allowedValues: xd.properties.startMenuGroup.enum }, message: "must be equal to one of the allowed values" };
            s === null ? s = [d] : s.push(d), o++;
          }
        }
        if (n.startMenuOrder !== void 0) {
          let i = n.startMenuOrder;
          if (!(typeof i == "number" && !(i % 1) && !isNaN(i))) {
            const d = { instancePath: t + "/placement/startMenuOrder", schemaPath: "#/$defs/placement/properties/startMenuOrder/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
            s === null ? s = [d] : s.push(d), o++;
          }
          if (typeof i == "number" && (i < 0 || isNaN(i))) {
            const d = { instancePath: t + "/placement/startMenuOrder", schemaPath: "#/$defs/placement/properties/startMenuOrder/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
            s === null ? s = [d] : s.push(d), o++;
          }
        }
        if (n.allFunctions !== void 0 && typeof n.allFunctions != "boolean") {
          const i = { instancePath: t + "/placement/allFunctions", schemaPath: "#/$defs/placement/properties/allFunctions/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.taskbar !== void 0 && typeof n.taskbar != "boolean") {
          const i = { instancePath: t + "/placement/taskbar", schemaPath: "#/$defs/placement/properties/taskbar/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/placement", schemaPath: "#/$defs/placement/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.window !== void 0) {
      let n = e.window;
      if (n && typeof n == "object" && !Array.isArray(n)) {
        if (n.mode === void 0) {
          const i = { instancePath: t + "/window", schemaPath: "#/$defs/window/required", keyword: "required", params: { missingProperty: "mode" }, message: "must have required property 'mode'" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.singleton === void 0) {
          const i = { instancePath: t + "/window", schemaPath: "#/$defs/window/required", keyword: "required", params: { missingProperty: "singleton" }, message: "must have required property 'singleton'" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.width === void 0) {
          const i = { instancePath: t + "/window", schemaPath: "#/$defs/window/required", keyword: "required", params: { missingProperty: "width" }, message: "must have required property 'width'" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.height === void 0) {
          const i = { instancePath: t + "/window", schemaPath: "#/$defs/window/required", keyword: "required", params: { missingProperty: "height" }, message: "must have required property 'height'" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.mode !== void 0) {
          let i = n.mode;
          if (!(i === "iframe" || i === "native" || i === "shell")) {
            const d = { instancePath: t + "/window/mode", schemaPath: "#/$defs/window/properties/mode/enum", keyword: "enum", params: { allowedValues: Ad.properties.mode.enum }, message: "must be equal to one of the allowed values" };
            s === null ? s = [d] : s.push(d), o++;
          }
        }
        if (n.singleton !== void 0 && typeof n.singleton != "boolean") {
          const i = { instancePath: t + "/window/singleton", schemaPath: "#/$defs/window/properties/singleton/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.width !== void 0) {
          let i = n.width;
          if (typeof i == "string") {
            if (Ge(i) < 1) {
              const d = { instancePath: t + "/window/width", schemaPath: "#/$defs/window/properties/width/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
              s === null ? s = [d] : s.push(d), o++;
            }
          } else {
            const d = { instancePath: t + "/window/width", schemaPath: "#/$defs/window/properties/width/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            s === null ? s = [d] : s.push(d), o++;
          }
        }
        if (n.height !== void 0) {
          let i = n.height;
          if (typeof i == "string") {
            if (Ge(i) < 1) {
              const d = { instancePath: t + "/window/height", schemaPath: "#/$defs/window/properties/height/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
              s === null ? s = [d] : s.push(d), o++;
            }
          } else {
            const d = { instancePath: t + "/window/height", schemaPath: "#/$defs/window/properties/height/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            s === null ? s = [d] : s.push(d), o++;
          }
        }
        if (n.className !== void 0 && typeof n.className != "string") {
          const i = { instancePath: t + "/window/className", schemaPath: "#/$defs/window/properties/className/type", keyword: "type", params: { type: "string" }, message: "must be string" };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/window", schemaPath: "#/$defs/window/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.fileHandlers !== void 0) {
      let n = e.fileHandlers;
      if (Array.isArray(n)) {
        const i = n.length;
        for (let d = 0; d < i; d++) {
          let y = n[d];
          if (y && typeof y == "object" && !Array.isArray(y)) {
            if (y.action === void 0) {
              const m = { instancePath: t + "/fileHandlers/" + d, schemaPath: "#/$defs/fileHandler/required", keyword: "required", params: { missingProperty: "action" }, message: "must have required property 'action'" };
              s === null ? s = [m] : s.push(m), o++;
            }
            if (y.adapter === void 0) {
              const m = { instancePath: t + "/fileHandlers/" + d, schemaPath: "#/$defs/fileHandler/required", keyword: "required", params: { missingProperty: "adapter" }, message: "must have required property 'adapter'" };
              s === null ? s = [m] : s.push(m), o++;
            }
            if (y.action !== void 0) {
              let m = y.action;
              if (typeof m == "string") {
                if (Ge(m) < 1) {
                  const h = { instancePath: t + "/fileHandlers/" + d + "/action", schemaPath: "#/$defs/fileHandler/properties/action/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                  s === null ? s = [h] : s.push(h), o++;
                }
              } else {
                const h = { instancePath: t + "/fileHandlers/" + d + "/action", schemaPath: "#/$defs/fileHandler/properties/action/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                s === null ? s = [h] : s.push(h), o++;
              }
            }
            if (y.adapter !== void 0) {
              let m = y.adapter;
              if (typeof m == "string") {
                if (Ge(m) < 1) {
                  const h = { instancePath: t + "/fileHandlers/" + d + "/adapter", schemaPath: "#/$defs/fileHandler/properties/adapter/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
                  s === null ? s = [h] : s.push(h), o++;
                }
              } else {
                const h = { instancePath: t + "/fileHandlers/" + d + "/adapter", schemaPath: "#/$defs/fileHandler/properties/adapter/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                s === null ? s = [h] : s.push(h), o++;
              }
            }
            if (y.extensions !== void 0) {
              let m = y.extensions;
              if (Array.isArray(m)) {
                const h = m.length;
                for (let $ = 0; $ < h; $++) {
                  let j = m[$];
                  if (typeof j == "string") {
                    if (!Ld.test(j)) {
                      const O = { instancePath: t + "/fileHandlers/" + d + "/extensions/" + $, schemaPath: "#/$defs/fileHandler/properties/extensions/items/pattern", keyword: "pattern", params: { pattern: "^\\.[a-z0-9]+$" }, message: 'must match pattern "^\\.[a-z0-9]+$"' };
                      s === null ? s = [O] : s.push(O), o++;
                    }
                  } else {
                    const O = { instancePath: t + "/fileHandlers/" + d + "/extensions/" + $, schemaPath: "#/$defs/fileHandler/properties/extensions/items/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    s === null ? s = [O] : s.push(O), o++;
                  }
                }
                let k = m.length, E;
                if (k > 1) {
                  const $ = {};
                  for (; k--; ) {
                    let j = m[k];
                    if (typeof j == "string") {
                      if (typeof $[j] == "number") {
                        E = $[j];
                        const O = { instancePath: t + "/fileHandlers/" + d + "/extensions", schemaPath: "#/$defs/fileHandler/properties/extensions/uniqueItems", keyword: "uniqueItems", params: { i: k, j: E }, message: "must NOT have duplicate items (items ## " + E + " and " + k + " are identical)" };
                        s === null ? s = [O] : s.push(O), o++;
                        break;
                      }
                      $[j] = k;
                    }
                  }
                }
              } else {
                const h = { instancePath: t + "/fileHandlers/" + d + "/extensions", schemaPath: "#/$defs/fileHandler/properties/extensions/type", keyword: "type", params: { type: "array" }, message: "must be array" };
                s === null ? s = [h] : s.push(h), o++;
              }
            }
            if (y.mimeTypes !== void 0) {
              let m = y.mimeTypes;
              if (Array.isArray(m)) {
                const h = m.length;
                for (let $ = 0; $ < h; $++) {
                  let j = m[$];
                  if (typeof j == "string") {
                    if (!Dd.test(j)) {
                      const O = { instancePath: t + "/fileHandlers/" + d + "/mimeTypes/" + $, schemaPath: "#/$defs/fileHandler/properties/mimeTypes/items/pattern", keyword: "pattern", params: { pattern: "^[^/\\s]+/[^/\\s]+$" }, message: 'must match pattern "^[^/\\s]+/[^/\\s]+$"' };
                      s === null ? s = [O] : s.push(O), o++;
                    }
                  } else {
                    const O = { instancePath: t + "/fileHandlers/" + d + "/mimeTypes/" + $, schemaPath: "#/$defs/fileHandler/properties/mimeTypes/items/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                    s === null ? s = [O] : s.push(O), o++;
                  }
                }
                let k = m.length, E;
                if (k > 1) {
                  const $ = {};
                  for (; k--; ) {
                    let j = m[k];
                    if (typeof j == "string") {
                      if (typeof $[j] == "number") {
                        E = $[j];
                        const O = { instancePath: t + "/fileHandlers/" + d + "/mimeTypes", schemaPath: "#/$defs/fileHandler/properties/mimeTypes/uniqueItems", keyword: "uniqueItems", params: { i: k, j: E }, message: "must NOT have duplicate items (items ## " + E + " and " + k + " are identical)" };
                        s === null ? s = [O] : s.push(O), o++;
                        break;
                      }
                      $[j] = k;
                    }
                  }
                }
              } else {
                const h = { instancePath: t + "/fileHandlers/" + d + "/mimeTypes", schemaPath: "#/$defs/fileHandler/properties/mimeTypes/type", keyword: "type", params: { type: "array" }, message: "must be array" };
                s === null ? s = [h] : s.push(h), o++;
              }
            }
            if (y.priority !== void 0 && typeof y.priority != "number") {
              const m = { instancePath: t + "/fileHandlers/" + d + "/priority", schemaPath: "#/$defs/fileHandler/properties/priority/type", keyword: "type", params: { type: "number" }, message: "must be number" };
              s === null ? s = [m] : s.push(m), o++;
            }
          } else {
            const m = { instancePath: t + "/fileHandlers/" + d, schemaPath: "#/$defs/fileHandler/type", keyword: "type", params: { type: "object" }, message: "must be object" };
            s === null ? s = [m] : s.push(m), o++;
          }
        }
      } else {
        const i = { instancePath: t + "/fileHandlers", schemaPath: "#/properties/fileHandlers/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.launch !== void 0) {
      let n = e.launch;
      if (n && typeof n == "object" && !Array.isArray(n)) {
        if (n.adapter !== void 0) {
          let i = n.adapter;
          if (typeof i == "string") {
            if (Ge(i) < 1) {
              const d = { instancePath: t + "/launch/adapter", schemaPath: "#/$defs/launch/properties/adapter/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
              s === null ? s = [d] : s.push(d), o++;
            }
          } else {
            const d = { instancePath: t + "/launch/adapter", schemaPath: "#/$defs/launch/properties/adapter/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            s === null ? s = [d] : s.push(d), o++;
          }
        }
      } else {
        const i = { instancePath: t + "/launch", schemaPath: "#/$defs/launch/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.catalog !== void 0) {
      let n = e.catalog;
      if (n && typeof n == "object" && !Array.isArray(n)) {
        if (n.status !== void 0) {
          let i = n.status;
          if (!(i === "published" || i === "disabled")) {
            const d = { instancePath: t + "/catalog/status", schemaPath: "#/$defs/catalog/properties/status/enum", keyword: "enum", params: { allowedValues: Ed.properties.status.enum }, message: "must be equal to one of the allowed values" };
            s === null ? s = [d] : s.push(d), o++;
          }
        }
      } else {
        const i = { instancePath: t + "/catalog", schemaPath: "#/$defs/catalog/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.package !== void 0 && (vs(e.package, { instancePath: t + "/package", parentData: e, parentDataProperty: "package", rootData: l, dynamicAnchors: u }) || (s = s === null ? vs.errors : s.concat(vs.errors), o = s.length)), e.runtime !== void 0) {
      let n = e.runtime;
      if (n && typeof n == "object" && !Array.isArray(n)) {
        if (n.model === void 0) {
          const i = { instancePath: t + "/runtime", schemaPath: "#/$defs/runtime/required", keyword: "required", params: { missingProperty: "model" }, message: "must have required property 'model'" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.network === void 0) {
          const i = { instancePath: t + "/runtime", schemaPath: "#/$defs/runtime/required", keyword: "required", params: { missingProperty: "network" }, message: "must have required property 'network'" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.sameOrigin === void 0) {
          const i = { instancePath: t + "/runtime", schemaPath: "#/$defs/runtime/required", keyword: "required", params: { missingProperty: "sameOrigin" }, message: "must have required property 'sameOrigin'" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.model !== void 0 && n.model !== "browser-zip-sandbox-v1") {
          const i = { instancePath: t + "/runtime/model", schemaPath: "#/$defs/runtime/properties/model/const", keyword: "const", params: { allowedValue: "browser-zip-sandbox-v1" }, message: "must be equal to constant" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.network !== void 0 && n.network !== "none") {
          const i = { instancePath: t + "/runtime/network", schemaPath: "#/$defs/runtime/properties/network/const", keyword: "const", params: { allowedValue: "none" }, message: "must be equal to constant" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.sameOrigin !== void 0 && n.sameOrigin !== !1) {
          const i = { instancePath: t + "/runtime/sameOrigin", schemaPath: "#/$defs/runtime/properties/sameOrigin/const", keyword: "const", params: { allowedValue: !1 }, message: "must be equal to constant" };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/runtime", schemaPath: "#/$defs/runtime/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
  } else {
    const n = { instancePath: t, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    s === null ? s = [n] : s.push(n), o++;
  }
  return ws.errors = s, o === 0;
}
ws.evaluated = { props: !0, dynamicProps: !1, dynamicItems: !1 };
function tr(e, { instancePath: t = "", parentData: r, parentDataProperty: a, rootData: l = e, dynamicAnchors: u = {} } = {}) {
  let s = null, o = 0;
  const c = tr.evaluated;
  return c.dynamicProps && (c.props = void 0), c.dynamicItems && (c.items = void 0), ws(e, { instancePath: t, parentData: r, parentDataProperty: a, rootData: l, dynamicAnchors: u }) || (s = s === null ? ws.errors : s.concat(ws.errors), o = s.length), tr.errors = s, o === 0;
}
tr.evaluated = { props: !0, dynamicProps: !1, dynamicItems: !1 };
let yn;
async function zd() {
  return yn || (yn = Wd()), yn;
}
async function Wd() {
  const e = await Promise.all([
    fetch("/data/sdk/manifest-v1.schema.json", { credentials: "same-origin" }),
    fetch("/data/sdk/manifest-v2.schema.json", { credentials: "same-origin" }),
    fetch("/data/sdk/permissions-v1.json", { credentials: "same-origin" })
  ]);
  if (e.some((l) => !l.ok)) throw new Error("无法载入 Manifest 平台契约。");
  const [t, r, a] = await Promise.all(e.map((l) => l.json()));
  return {
    schemas: { 1: t, 2: r },
    validators: { 1: er, 2: tr },
    permissionRegistry: a,
    permissionIds: new Set(a.permissions.map((l) => l.id)),
    sourceDeclarableIds: new Set(a.sourceDeclaration?.declarablePermissionIds || [])
  };
}
async function Rd(e) {
  let t;
  try {
    t = JSON.parse(e);
  } catch (n) {
    return {
      manifest: null,
      diagnostics: [{
        severity: "error",
        path: "$",
        message: n.message,
        ...Ud(e, n.message)
      }]
    };
  }
  const r = Ft(t);
  if (r == null)
    return {
      manifest: t,
      manifestVersion: null,
      diagnostics: [{
        ruleId: "WWM005",
        severity: "error",
        path: "$.manifestVersion",
        message: "不支持的 Manifest 版本；v1 必须省略 manifestVersion，v2 必须显式使用数字 2。"
      }]
    };
  const a = await zd(), l = a.schemas[r], u = a.validators[r];
  u(t);
  const s = (u.errors || []).filter((n) => !Vd(r, n)).map((n) => ({
    ruleId: "WWM002",
    severity: "error",
    path: Bd(n.instancePath || n.params?.missingProperty || ""),
    message: n.message || n.keyword
  }));
  Fd(t, r, a.permissionIds, a.sourceDeclarableIds, s), r === 2 && t.sdk?.apiVersion !== void 0 && t.sdk.apiVersion !== "1" && s.push({
    ruleId: "WWM009",
    severity: "error",
    path: "$.sdk.apiVersion",
    message: "当前只支持 WebWindows Public SDK API version 1。"
  });
  const o = l.$defs?.sourceManifest?.properties || {};
  return Object.entries(o).filter(([, n]) => n.readOnly === !0 || n.description?.includes("Reserved") || n.description?.includes("Platform-reserved")).map(([n]) => n).forEach((n) => {
    Object.prototype.hasOwnProperty.call(t, n) && s.push({
      ruleId: n === "launch" ? "WWM004" : "WWM003",
      severity: "warning",
      path: `$.${n}`,
      message: `${n} 是平台保留或发布阶段只读字段，不应由 Source Manifest 编辑。`
    });
  }), { manifest: t, manifestVersion: r, diagnostics: s };
}
function Fd(e, t, r, a, l) {
  if (t === 1) {
    Object.prototype.hasOwnProperty.call(e, "permissions") && l.push({
      ruleId: "WWM008",
      severity: "error",
      path: "$.permissions",
      message: "Manifest v1 不承载权限声明；请显式迁移到 Manifest v2。"
    });
    return;
  }
  if (!Array.isArray(e.permissions)) return;
  const u = /* @__PURE__ */ new Set();
  e.permissions.forEach((s, o) => {
    if (typeof s != "string") return;
    const c = `$.permissions[${o}]`;
    u.has(s) && l.push({ ruleId: "WWM007", severity: "error", path: c, message: `重复权限：${s}` }), u.add(s), Hd(s) ? l.push({ ruleId: "WWM008", severity: "error", path: c, message: `禁止声明超级或私有权限：${s}` }) : r.has(s) ? a.has(s) || l.push({ ruleId: "WWM008", severity: "error", path: c, message: `权限尚未开放 Source Manifest 声明：${s}` }) : l.push({ ruleId: "WWM006", severity: "error", path: c, message: `未知权限：${s}` });
  });
}
function Hd(e) {
  return e === "native" || e === "system" || e === "device.*" || e.includes("*") || /(?:^|[.-])(?:private|internal)(?:[.-]|$)/i.test(e);
}
function Vd(e, t) {
  return e !== 2 ? !1 : t.instancePath === "/sdk/apiVersion" && t.keyword === "const" || t.instancePath === "/permissions" && t.keyword === "uniqueItems" || t.instancePath.startsWith("/permissions/") && t.keyword === "enum";
}
function Bd(e) {
  return e ? e.startsWith("/") ? `$${e.split("/").slice(1).map((t) => {
    const r = t.replace(/~1/g, "/").replace(/~0/g, "~");
    return /^\d+$/.test(r) ? `[${r}]` : `.${r}`;
  }).join("")}` : `$.${e}` : "$";
}
function Ud(e, t) {
  const r = /position\s+(\d+)/i.exec(t);
  if (!r) return { line: 1, column: 1 };
  const a = Math.min(Number(r[1]), e.length), l = e.slice(0, a).split(`
`);
  return { line: l.length, column: l.at(-1).length + 1 };
}
const Kd = {
  id: "com.example.hello",
  legacyIds: [],
  type: "application",
  name: "Hello WebWindows",
  description: "WebWindows 最小功能项目。",
  category: "tools",
  version: "1.0.0",
  icon: "assets/icon.svg",
  entry: "index.html",
  install: {
    defaultState: "available",
    source: "repository",
    uninstallable: !0
  },
  placement: {
    desktop: !1,
    startMenu: !0,
    startMenuGroup: "user",
    startMenuOrder: 100,
    allFunctions: !0,
    taskbar: !1
  },
  window: {
    mode: "iframe",
    singleton: !0,
    width: "760px",
    height: "520px"
  }
};
function Zd() {
  return {
    displayName: "Hello WebWindows",
    files: [
      { path: "manifest.json", kind: "file", content: `${JSON.stringify(Kd, null, 2)}
` },
      {
        path: "index.html",
        kind: "file",
        content: `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Hello WebWindows</title>
  <link rel="stylesheet" href="styles/app.css">
</head>
<body>
  <main class="app-shell">
    <img src="assets/icon.svg" alt="" width="72" height="72">
    <h1>Hello WebWindows</h1>
    <p id="status">功能项目已经准备好。</p>
    <button id="hello" type="button">开始</button>
  </main>
  <script src="scripts/app.js"><\/script>
</body>
</html>
`
      },
      { path: "styles", kind: "directory" },
      {
        path: "styles/app.css",
        kind: "file",
        content: `:root {
  color-scheme: light dark;
  font-family: system-ui, sans-serif;
}

body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: #f4f7fb;
  color: #172033;
}

.app-shell {
  width: min(420px, calc(100% - 48px));
  padding: 32px;
  border: 1px solid #d8e0ed;
  border-radius: 18px;
  background: white;
  text-align: center;
  box-shadow: 0 18px 50px rgba(28, 45, 78, 0.12);
}

button {
  border: 0;
  border-radius: 9px;
  padding: 10px 18px;
  background: #1769e0;
  color: white;
  cursor: var(--ww-cursor-link, pointer);
}
`
      },
      { path: "scripts", kind: "directory" },
      {
        path: "scripts/app.js",
        kind: "file",
        content: `const button = document.getElementById("hello");
const statusElement = document.getElementById("status");

button.addEventListener("click", async () => {
  if (!window.WebWindows?.dialog) {
    statusElement.textContent = "当前预览环境未提供系统对话框 API。";
    return;
  }
  const confirmed = await window.WebWindows.dialog.confirm("开始体验这个 WebWindows 功能吗？", {
    title: "Hello WebWindows",
    confirmLabel: "开始",
    cancelLabel: "稍后"
  });
  statusElement.textContent = confirmed ? "Hello from WebWindows." : "已取消。";
});
`
      },
      { path: "assets", kind: "directory" },
      {
        path: "assets/icon.svg",
        kind: "file",
        content: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <rect width="128" height="128" rx="28" fill="#1769e0"/>
  <path d="M31 38h28v28H31zm38 0h28v28H69zM31 76h28v28H31zm38 0h28v28H69z" fill="#fff"/>
</svg>
`
      }
    ],
    editorState: {
      openFiles: ["index.html", "manifest.json"],
      activeFile: "index.html",
      recentFiles: ["index.html", "manifest.json"]
    }
  };
}
const da = [
  {
    id: "hello",
    name: "Hello WebWindows",
    description: "最小功能项目，演示 WebWindows 系统确认对话框。",
    apis: ["dialog.confirm"],
    preview: "系统对话框尚未接入隔离预览",
    create: Zd
  },
  {
    id: "device-dashboard",
    name: "设备能力面板",
    description: "按 capability 检查系统、运行时、网络、电池、显示、音频、存储和电源 API。",
    apis: ["device.*", "device.battery.refresh"],
    preview: "Preview 当前仅接入 Battery Broker；其余能力会显示为不可用",
    create: Xd
  },
  {
    id: "cloud-files",
    name: "云文件导入与编辑",
    description: "演示云文件选择、带 revision 读取、并发安全保存和导出。",
    apis: ["fileDialog.open", "readWithRevision", "write", "saveBlob"],
    preview: "Cloud FileDialog 尚未接入隔离预览",
    create: Yd
  },
  {
    id: "dialog-form",
    name: "系统对话框表单",
    description: "演示系统 prompt、confirm、alert 和关闭活动对话框的交互流程。",
    apis: ["dialog.prompt", "dialog.confirm", "dialog.alert", "dialog.close"],
    preview: "系统对话框尚未接入隔离预览",
    create: Qd
  },
  {
    id: "graphics-actions",
    name: "Graphics 应用动作",
    description: "演示在受支持的应用会话中新增图形、文本和修改所选对象。",
    apis: ["WebWindowsApplicationActionsV1.invoke", "graphics.layer.addShape", "graphics.layer.addText"],
    preview: "Application Actions 尚未接入 Studio Preview",
    create: ep
  }
];
function Jd() {
  return da.map(({ create: e, ...t }) => ({ ...t }));
}
function Gd(e) {
  const t = da.find((r) => r.id === e);
  if (!t) throw new RangeError(`Unknown Developer Studio template: ${e}`);
  return t.create();
}
function Xd() {
  return Xr({
    id: "device-dashboard",
    displayName: "设备能力面板",
    description: "展示 WebWindows Device API 的能力状态。不同设备和预览环境支持的接口会有所不同。",
    manifestVersion: 2,
    permissions: ["device.battery-status.read"],
    script: `const output = document.getElementById("output");
const refreshButton = document.getElementById("refresh");
const device = window.WebWindows?.device;

const probes = [
  { label: "系统信息", read: () => device?.system?.getInfo?.() },
  { label: "运行时", read: () => device?.runtime?.getInfo?.() },
  { label: "网络", read: () => device?.network?.getState?.() },
  { label: "电池", read: () => device?.battery?.getState?.() },
  { label: "显示", read: () => device?.display?.getInfo?.() },
  { label: "音频", read: () => device?.audio?.getVolume?.() },
  { label: "存储", read: () => device?.storage?.getState?.() },
  { label: "电源", read: () => device?.power?.getState?.() }
];

async function refresh() {
  const lines = [];
  for (const { label, read } of probes) {
    try {
      const value = await read();
      lines.push(value === undefined
        ? label + "：当前运行环境未提供此 API。"
        : label + "：\\n" + JSON.stringify(value, null, 2));
    } catch (error) {
      lines.push(label + "：" + (error.code || error.name) + " — " + error.message);
    }
  }
  output.textContent = lines.join("\\n\\n");
}

refreshButton.addEventListener("click", async () => {
  try {
    if (device?.battery?.refresh) await device.battery.refresh();
    await refresh();
  } catch (error) {
    output.textContent = (error.code || error.name) + " — " + error.message;
  }
});

refresh().catch((error) => {
  output.textContent = (error.code || error.name) + " — " + error.message;
});
`
  });
}
function Yd() {
  return Xr({
    id: "cloud-files",
    displayName: "云文件导入与编辑",
    description: "通过 WebWindows File Dialog 选择云文件、检查 revision 并保存结果。",
    script: `const statusElement = document.getElementById("status");
const editor = /** @type {HTMLTextAreaElement} */ (document.getElementById("editor"));
const fileApi = window.WebWindows?.fileDialog;
let resource = null;
let revision = null;

document.getElementById("open").addEventListener("click", async () => {
  if (!fileApi) {
    statusElement.textContent = "当前 Studio Preview 尚未接入 Cloud FileDialog；请在支持该 API 的 WebWindows 主机中运行。";
    return;
  }
  try {
    const selectedResource = await fileApi.open({
      title: "选择文本文件",
      location: "private",
      fileTypes: [{ name: "文本文件", extensions: ["txt", "md"] }],
      multiple: false
    });
    if (!selectedResource) return;
    const result = await fileApi.readWithRevision(selectedResource);
    const text = await result.blob.text();
    resource = selectedResource;
    revision = result.revision;
    editor.value = text;
    statusElement.textContent = "已载入 " + resource.name + "。";
  } catch (error) {
    statusElement.textContent = (error.code || error.name) + " — " + error.message;
  }
});

document.getElementById("save").addEventListener("click", async () => {
  if (!fileApi) {
    statusElement.textContent = "当前 Studio Preview 尚未接入 Cloud FileDialog。";
    return;
  }
  if (!editor.value.length) {
    statusElement.textContent = "请输入内容后保存。";
    return;
  }
  try {
    if (resource?.scope === "private" && resource.writeUrl && revision) {
      resource = await fileApi.write(resource, editor.value, {
        overwrite: true,
        expectedRevision: revision || undefined
      });
      revision = resource.revision || null;
      statusElement.textContent = "已保存到 " + resource.name + "。";
      return;
    }
    const saved = await fileApi.saveBlob({
      title: "导出文本",
      location: "private",
      suggestedName: "webwindows-note.txt",
      fileTypes: [{ name: "文本文件", extensions: ["txt"] }]
    }, new Blob([editor.value], { type: "text/plain;charset=utf-8" }));
    if (saved) {
      resource = saved;
      revision = saved.revision || null;
    }
    statusElement.textContent = saved ? "已导出 " + saved.name + "。" : "已取消导出。";
  } catch (error) {
    statusElement.textContent = (error.code || error.name) + " — " + error.message;
  }
});

document.getElementById("save-as").addEventListener("click", async () => {
  if (!fileApi) {
    statusElement.textContent = "当前 Studio Preview 尚未接入 Cloud FileDialog。";
    return;
  }
  if (!editor.value.length) {
    statusElement.textContent = "请输入内容后保存。";
    return;
  }
  try {
    const target = await fileApi.save({
      title: "选择保存位置",
      location: "private",
      suggestedName: "webwindows-note.txt",
      fileTypes: [{ name: "文本文件", extensions: ["txt"] }]
    });
    if (!target) return;
    resource = await fileApi.write(target, editor.value, {
      overwrite: target.overwrite === true,
      expectedRevision: target.revision || undefined
    });
    revision = resource.revision || null;
    statusElement.textContent = "已保存副本 " + resource.name + "。";
  } catch (error) {
    statusElement.textContent = (error.code || error.name) + " — " + error.message;
  }
});
`
  });
}
function Qd() {
  return Xr({
    id: "dialog-form",
    displayName: "系统对话框表单",
    description: "使用 WebWindows 系统对话框完成输入、确认和反馈。",
    script: `const statusElement = document.getElementById("status");
const dialogApi = window.WebWindows?.dialog;

document.getElementById("collect").addEventListener("click", async () => {
  if (!dialogApi?.prompt || !dialogApi.confirm || !dialogApi.alert) {
    statusElement.textContent = "当前 Studio Preview 尚未接入系统对话框 API；请在 WebWindows 主机中运行。";
    return;
  }
  try {
    const name = await dialogApi.prompt("请输入名称", {
      title: "新建记录",
      placeholder: "例如：项目计划",
      defaultValue: ""
    });
    if (name === null) {
      statusElement.textContent = "已取消输入。";
      return;
    }
    const accepted = await dialogApi.confirm("保存“" + name + "”吗？", {
      title: "确认保存",
      confirmLabel: "保存",
      cancelLabel: "返回"
    });
    if (!accepted) return;
    await dialogApi.alert("已保存“" + name + "”。", { title: "完成" });
    statusElement.textContent = "最后一次确认：" + name;
  } catch (error) {
    statusElement.textContent = (error.code || error.name) + " — " + error.message;
  }
});

document.getElementById("close-dialog").addEventListener("click", () => {
  dialogApi?.close?.();
});
`
  });
}
function ep() {
  return Xr({
    id: "graphics-actions",
    displayName: "Graphics 应用动作",
    description: "通过受限的 Application Actions 合约与 WebWindows Graphics 协作。",
    manifestVersion: 2,
    permissions: ["app.actions.invoke"],
    script: `const statusElement = document.getElementById("status");
const actions = window.WebWindowsApplicationActionsV1;
const targetAppId = "com.aryansoft.webwindows.graphics";

/** @param {WebWindowsPublicAPI.GraphicsApplicationActionRequest} request */
async function invoke(request) {
  if (!actions?.isSupported()) {
    statusElement.textContent = "当前运行会话没有 Application Actions 权限；请在支持的已发布应用会话中运行。";
    return;
  }
  try {
    const result = await actions.invoke(request);
    statusElement.textContent = "动作已应用，文档版本：" + result.revision;
  } catch (error) {
    statusElement.textContent = (error.code || error.name) + " — " + error.message;
  }
}

document.getElementById("add-shape").addEventListener("click", () => invoke({ targetAppId, actionId: "graphics.layer.addShape", params: {
  kind: "rect", x: 120, y: 90, width: 180, height: 110,
  fill: "#7c3aed", stroke: "#4c1d95", strokeWidth: 2
}
}));

document.getElementById("add-text").addEventListener("click", () => invoke({ targetAppId, actionId: "graphics.layer.addText", params: {
  text: "Hello Graphics", x: 140, y: 145, fontSize: 24, fill: "#ffffff"
}
}));

document.getElementById("delete-selection").addEventListener("click", () => invoke({ targetAppId, actionId: "graphics.selection.delete", params: {} }));

document.getElementById("move-selection").addEventListener("click", () => invoke({ targetAppId, actionId: "graphics.selection.setProperties", params: {
  x: 160, y: 120
}
}));
`
  });
}
function Xr({ id: e, displayName: t, description: r, script: a, manifestVersion: l = 1, permissions: u = [] }) {
  const s = {
    ...l === 2 ? { manifestVersion: 2, sdk: { apiVersion: "1" }, permissions: u } : {},
    id: `com.example.${e}`,
    legacyIds: [],
    type: "application",
    name: t,
    description: r,
    category: "tools",
    version: "1.0.0",
    icon: "assets/icon.svg",
    entry: "index.html",
    install: { defaultState: "available", source: "repository", uninstallable: !0 },
    placement: { desktop: !1, startMenu: !0, startMenuGroup: "user", startMenuOrder: 100, allFunctions: !0, taskbar: !1 },
    window: { mode: "iframe", singleton: !0, width: "760px", height: "560px" }
  }, o = tp(e);
  return {
    displayName: t,
    files: [
      { path: "manifest.json", kind: "file", content: `${JSON.stringify(s, null, 2)}
` },
      { path: "index.html", kind: "file", content: `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${t}</title>
  <link rel="stylesheet" href="styles/app.css">
</head>
<body>
  <main class="app-shell">
    <header><img src="assets/icon.svg" alt="" width="44" height="44"><div><h1>${t}</h1><p>${r}</p></div></header>
    ${o}
  </main>
  <script src="scripts/app.js"><\/script>
</body>
</html>
` },
      { path: "styles", kind: "directory" },
      { path: "styles/app.css", kind: "file", content: sp },
      { path: "scripts", kind: "directory" },
      { path: "scripts/app.js", kind: "file", content: a },
      { path: "assets", kind: "directory" },
      { path: "assets/icon.svg", kind: "file", content: rp }
    ],
    editorState: { openFiles: ["index.html", "scripts/app.js", "manifest.json"], activeFile: "scripts/app.js", recentFiles: ["scripts/app.js", "index.html", "manifest.json"] }
  };
}
function tp(e) {
  return e === "device-dashboard" ? `<p>逐项检查主机能力；只有当前运行环境实际提供的 API 才会显示数据。</p>
    <button id="refresh" type="button">刷新能力状态</button><pre id="output" aria-live="polite">正在检查…</pre>` : e === "cloud-files" ? `<p>导入云端文本、编辑后并发安全地保存，或另存为新文件。</p>
    <div class="actions"><button id="open" type="button">导入文件</button><button id="save" type="button">保存</button><button id="save-as" type="button">另存为</button></div>
    <textarea id="editor" rows="14" aria-label="文件内容"></textarea><p id="status" role="status">尚未打开文件。</p>` : e === "dialog-form" ? `<p>点击按钮开始一个由系统对话框管理的输入与确认流程。</p>
    <div class="actions"><button id="collect" type="button">创建记录</button><button id="close-dialog" type="button">关闭活动对话框</button></div><p id="status" role="status">等待操作。</p>` : `<p>这些动作通过公开的 Application Actions 合约发送给 WebWindows Graphics。</p>
    <div class="actions"><button id="add-shape" type="button">添加矩形</button><button id="add-text" type="button">添加文字</button></div>
    <div class="actions"><button id="move-selection" type="button">移动所选对象</button><button id="delete-selection" type="button">删除所选对象</button></div>
    <p id="status" role="status">等待 Graphics 应用会话。</p>`;
}
const sp = `:root { font-family: system-ui, sans-serif; color: #172033; background: #f4f7fb; }
body { margin: 0; min-height: 100vh; padding: 24px; box-sizing: border-box; }
.app-shell { width: min(760px, 100%); margin: 0 auto; padding: 28px; border: 1px solid #d8e0ed; border-radius: 18px; background: #fff; box-shadow: 0 18px 50px rgba(28, 45, 78, .1); }
header { display: flex; align-items: center; gap: 16px; margin-bottom: 24px; }
h1 { margin: 0 0 6px; font-size: 22px; } p { color: #516077; line-height: 1.6; }
button { border: 0; border-radius: 9px; padding: 10px 16px; background: #1769e0; color: #fff; font: inherit; cursor: pointer; }
button:hover { background: #0f56c3; } .actions { display: flex; flex-wrap: wrap; gap: 10px; margin: 14px 0; }
pre, textarea { width: 100%; min-height: 180px; box-sizing: border-box; padding: 14px; border: 1px solid #d8e0ed; border-radius: 10px; background: #f8fafc; color: #172033; font: 13px/1.55 ui-monospace, monospace; white-space: pre-wrap; overflow: auto; }
textarea { resize: vertical; }`, rp = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <rect width="128" height="128" rx="28" fill="#1769e0"/>
  <path d="M31 38h28v28H31zm38 0h28v28H69zM31 76h28v28H31zm38 0h28v28H69z" fill="#fff"/>
</svg>
`, jn = "deskshadow-editor", pa = {
  id: jn,
  name: "桌影媒体编辑器",
  description: "将在线试用版完整复制为 Studio 项目，包含剪辑模板库、程序生成样例、素材替换、时间线与 MP4 导出源码。",
  apis: ["WebCodecs", "fileDialog.open", "fileDialog.saveBlob", "ai.desktalk-assist"],
  preview: "WebCodecs 需由浏览器支持；Studio Preview 的云文件与 AI Host 接口仍待接入。"
}, np = "/developer-samples/zhuoying-deskshadow/", ip = [
  "icon.svg",
  "index.html",
  "manifest.json",
  "TEMPLATES.md",
  "js/ai.js",
  "js/app.js",
  "js/clips.js",
  "js/export.js",
  "js/i18n.js",
  "js/media-pipeline.js",
  "js/player.js",
  "js/template-catalog.js",
  "js/sample-media.js",
  "js/templates.js",
  "js/SOURCE-mp4box.txt",
  "js/timeline.js",
  "js/vendor/LICENSE-mp4box.txt",
  "js/vendor/mp4box.all.min.js",
  "styles/app.css",
  "styles/templates.css"
];
async function op() {
  const e = await Promise.all(ip.map(async (a) => {
    const l = await fetch(`${np}${a}`, {
      credentials: "same-origin",
      cache: "no-store"
    });
    if (!l.ok)
      throw new Error(`桌影样例加载失败：${a}（HTTP ${l.status}）。`);
    return { path: a, kind: "file", content: await l.text() };
  })), t = e.find((a) => a.path === "manifest.json");
  let r;
  try {
    r = JSON.parse(t.content);
  } catch (a) {
    throw new Error(`桌影样例 Manifest 无法解析：${a.message}`);
  }
  return r.id = "com.example.deskshadow", r.name = "桌影媒体编辑器样例", r.version = "0.1.0", delete r["com.aryansoft.deskshadow"], t.content = `${JSON.stringify(r, null, 2)}
`, {
    displayName: pa.name,
    files: [
      { path: "js", kind: "directory" },
      { path: "js/vendor", kind: "directory" },
      { path: "styles", kind: "directory" },
      ...e
    ],
    editorState: {
      openFiles: ["index.html", "js/app.js", "manifest.json"],
      activeFile: "js/app.js",
      recentFiles: ["js/app.js", "index.html", "manifest.json"]
    }
  };
}
const Bi = 240;
function ve(e, t = {}) {
  const r = String(e ?? "");
  if (r.includes("\0")) throw es("项目路径不能包含 NUL。", e);
  if (/^[a-z]:/i.test(r)) throw es("项目路径不能使用盘符。", e);
  const a = r.replace(/\\/g, "/").replace(/^\.\/+/, "");
  if (!a) {
    if (t.allowRoot === !0) return "";
    throw es("项目路径不能为空。", e);
  }
  if (a.startsWith("/")) throw es("项目路径必须是相对路径。", e);
  if (a.length > Bi)
    throw es(`项目路径不能超过 ${Bi} 个字符。`, e);
  const l = a.split("/");
  if (l.some((u) => !u || u === "." || u === ".."))
    throw es("项目路径包含不安全的路径段。", e);
  return l.join("/");
}
function sr(e) {
  const t = ve(e), r = t.lastIndexOf("/");
  return r < 0 ? "" : t.slice(0, r);
}
function Tn(e) {
  const t = ve(e);
  return t.slice(t.lastIndexOf("/") + 1);
}
function ap(e, t) {
  const r = ve(e, { allowRoot: !0 }), a = String(t ?? "");
  if (!a || a.includes("/") || a.includes("\\"))
    throw es("文件或目录名称必须是单个安全路径段。", t);
  return ve(r ? `${r}/${a}` : a);
}
function es(e, t) {
  const r = new TypeError(e);
  return r.code = "invalid-project-path", r.value = t, r;
}
const fa = 1;
class lp {
  constructor(t, r) {
    this.storage = t, this.key = r, this.onversionchange = null;
  }
  transaction(t, r = "readonly") {
    return new up(this, t, r);
  }
  close() {
  }
  readDocument() {
    const t = this.storage.getItem(this.key);
    if (!t) return dp();
    const r = JSON.parse(t);
    if (r?.schemaVersion !== fa || !Array.isArray(r.projects) || !Array.isArray(r.files))
      throw new DOMException("Developer Studio fallback storage is invalid.", "DataError");
    return structuredClone(r);
  }
  writeDocument(t) {
    this.storage.setItem(this.key, JSON.stringify(t));
  }
}
class up {
  constructor(t, r, a) {
    this.database = t, this.storeNames = new Set(Array.isArray(r) ? r : [r]), this.mode = a, this.document = t.readDocument(), this.error = null, this.oncomplete = null, this.onerror = null, this.onabort = null, this.pending = 0, this.failed = !1, this.completionTimer = 0;
  }
  objectStore(t) {
    if (!this.storeNames.has(t)) throw new DOMException(`Store ${t} is not in this transaction.`, "NotFoundError");
    return new cp(this, t);
  }
  request(t) {
    const r = { result: void 0, error: null, onsuccess: null, onerror: null };
    return this.pending += 1, clearTimeout(this.completionTimer), queueMicrotask(() => {
      try {
        if (this.failed) throw this.error;
        r.result = t(), r.onsuccess?.({ target: r });
      } catch (a) {
        r.error = a, this.error = a, this.failed = !0, r.onerror?.({ target: r }), this.onerror?.({ target: this }), this.onabort?.({ target: this });
      } finally {
        this.pending -= 1, this.scheduleCompletion();
      }
    }), r;
  }
  scheduleCompletion() {
    this.failed || this.pending > 0 || (clearTimeout(this.completionTimer), this.completionTimer = setTimeout(() => {
      if (!(this.failed || this.pending > 0))
        try {
          this.mode === "readwrite" && this.database.writeDocument(this.document), this.oncomplete?.({ target: this });
        } catch (t) {
          this.error = t, this.failed = !0, this.onerror?.({ target: this }), this.onabort?.({ target: this });
        }
    }, 0));
  }
}
class cp {
  constructor(t, r) {
    this.transaction = t, this.name = r;
  }
  get(t) {
    return this.transaction.request(() => as(this.records().find((r) => gr(this.name, r, t))));
  }
  getAll() {
    return this.transaction.request(() => this.records().map(as));
  }
  add(t) {
    return this.transaction.request(() => {
      if (this.requireWritable(), this.records().some((r) => gr(this.name, r, gn(this.name, t))))
        throw new DOMException("The key already exists.", "ConstraintError");
      return this.records().push(as(t)), gn(this.name, t);
    });
  }
  put(t) {
    return this.transaction.request(() => {
      this.requireWritable();
      const r = gn(this.name, t), a = this.records().findIndex((l) => gr(this.name, l, r));
      return a >= 0 ? this.records()[a] = as(t) : this.records().push(as(t)), r;
    });
  }
  delete(t) {
    return this.transaction.request(() => {
      this.requireWritable();
      const r = this.records().findIndex((a) => gr(this.name, a, t));
      r >= 0 && this.records().splice(r, 1);
    });
  }
  index(t) {
    if (this.name !== "files" || t !== "projectId")
      throw new DOMException(`Index ${t} does not exist.`, "NotFoundError");
    return {
      getAll: (r) => this.transaction.request(() => this.records().filter((a) => a.projectId === r).map(as))
    };
  }
  records() {
    return this.name === "projects" ? this.transaction.document.projects : this.transaction.document.files;
  }
  requireWritable() {
    if (this.transaction.mode !== "readwrite")
      throw new DOMException("The transaction is read-only.", "ReadOnlyError");
  }
}
function dp() {
  return { schemaVersion: fa, projects: [], files: [] };
}
function gn(e, t) {
  return e === "projects" ? t.uuid : [t.projectId, t.path];
}
function gr(e, t, r) {
  return e === "projects" ? t.uuid === r : Array.isArray(r) && t.projectId === r[0] && t.path === r[1];
}
function as(e) {
  return e === void 0 ? void 0 : structuredClone(e);
}
const pp = "webwindows-developer-studio-v1", Ui = 1, fp = 1, mp = "localstorage-fallback-v1", pe = "projects", ge = "files", Yt = "projectId", hp = Object.freeze({
  open: "打开",
  "open-blocked": "升级",
  "create-project": "写入",
  reset: "重建",
  "reset-blocked": "重建"
});
class yp extends Error {
  constructor(t, r, a) {
    const l = String(r?.name || "StorageError"), u = String(r?.message || a || "未知错误"), s = hp[t] || "访问";
    super(a || `Developer Studio 项目存储${s}失败（${l}: ${u}）。`), this.name = "StudioStorageError", this.code = "studio-storage-failure", this.stage = t, this.causeName = l, this.causeMessage = u, this.recoverable = t !== "open-blocked" && t !== "reset-blocked", this.cause = r;
  }
}
function si(e) {
  return e?.code === "studio-storage-failure";
}
class gp {
  constructor(t = {}) {
    if (this.indexedDB = t.indexedDB || globalThis.indexedDB, this.localStorage = t.localStorage || globalThis.localStorage, this.crypto = t.crypto || globalThis.crypto, this.databaseName = t.databaseName || pp, this.fallbackStorageKey = `${this.databaseName}:${mp}`, this.now = t.now || (() => (/* @__PURE__ */ new Date()).toISOString()), this.databasePromise = null, this.storageMode = "indexeddb", this.storageModeCause = null, !this.indexedDB && !this.localStorage)
      throw new Error("IndexedDB or localStorage is required by Developer Studio.");
  }
  getStorageStatus() {
    return Object.freeze({
      mode: this.storageMode,
      degraded: this.storageMode !== "indexeddb",
      causeName: this.storageModeCause?.causeName || this.storageModeCause?.name || null,
      causeMessage: this.storageModeCause?.causeMessage || this.storageModeCause?.message || null
    });
  }
  async listProjects() {
    const t = await this.open();
    return (await Ve(
      t.transaction(pe, "readonly").objectStore(pe).getAll()
    )).sort((a, l) => String(l.updatedAt).localeCompare(String(a.updatedAt))).map(wt);
  }
  async createProject(t = {}) {
    return this.runStorageOperation("create-project", () => this.createProjectAttempt(t), { retry: !0 });
  }
  async createProjectAttempt(t = {}) {
    const r = wp(this.crypto), a = this.now(), l = {
      uuid: r,
      displayName: Zi(t.displayName || "Untitled WebWindows Function"),
      schemaVersion: fp,
      storageVersion: Ui,
      createdAt: a,
      updatedAt: a,
      editorState: Mr(t.editorState)
    }, u = vp(t.files || [], r, a), o = (await this.open()).transaction([pe, ge], "readwrite");
    o.objectStore(pe).add(l);
    const c = o.objectStore(ge);
    return u.forEach((n) => c.add(n)), await Mt(o), wt(l);
  }
  async getProject(t) {
    const r = await this.open(), a = await Ve(
      r.transaction(pe, "readonly").objectStore(pe).get(t)
    );
    if (!a) throw $e("project-not-found", "找不到项目。");
    return wt(a);
  }
  async renameProject(t, r) {
    return this.updateProject(t, (a) => {
      a.displayName = Zi(r);
    });
  }
  async saveEditorState(t, r) {
    return this.updateProject(t, (a) => {
      a.editorState = Mr(r);
    });
  }
  async deleteProject(t) {
    const a = (await this.open()).transaction([pe, ge], "readwrite"), l = a.objectStore(pe);
    if (!await Ve(l.get(t))) throw $e("project-not-found", "找不到项目。");
    const s = a.objectStore(ge);
    (await Ve(s.index(Yt).getAll(t))).forEach((c) => s.delete([t, c.path])), l.delete(t), await Mt(a);
  }
  async listEntries(t) {
    await this.getProject(t);
    const r = await this.open();
    return (await Ve(
      r.transaction(ge, "readonly").objectStore(ge).index(Yt).getAll(t)
    )).sort(Ji).map(wt);
  }
  async readProjectState(t) {
    const a = (await this.open()).transaction([pe, ge], "readonly"), l = await Ve(a.objectStore(pe).get(t));
    if (!l) throw $e("project-not-found", "找不到项目。");
    const u = await Ve(
      a.objectStore(ge).index(Yt).getAll(t)
    );
    return await Mt(a), {
      project: wt(l),
      entries: u.sort(Ji).map(wt)
    };
  }
  async readTextFile(t, r) {
    const a = await this.getEntry(t, r);
    if (a.kind !== "file") throw $e("not-a-file", "目标不是文本文件。");
    return a.content;
  }
  async writeTextFile(t, r, a) {
    const l = ve(r), s = (await this.open()).transaction([pe, ge], "readwrite"), o = await vr(s, t), c = s.objectStore(ge), n = await Ve(c.get([t, l]));
    if (!n) throw $e("file-not-found", "找不到文件。");
    if (n.kind !== "file") throw $e("not-a-file", "目标不是文本文件。");
    const i = this.now();
    c.put({ ...n, content: String(a), updatedAt: i }), o.updatedAt = i, s.objectStore(pe).put(o), await Mt(s);
  }
  async createFile(t, r, a = "") {
    return this.createEntry(t, r, "file", String(a));
  }
  async createDirectory(t, r) {
    return this.createEntry(t, r, "directory", void 0);
  }
  async renameEntry(t, r, a) {
    const l = ve(r), u = ve(a);
    if (l === u) return this.getEntry(t, l);
    if (u.startsWith(`${l}/`))
      throw $e("invalid-project-path", "目录不能移动到自身内部。");
    const o = (await this.open()).transaction([pe, ge], "readwrite"), c = await vr(o, t), n = o.objectStore(ge), i = await Ve(n.index(Yt).getAll(t)), d = i.filter((k) => k.path === l || k.path.startsWith(`${l}/`));
    if (!d.length) throw $e("entry-not-found", "找不到文件或目录。");
    await Ki(i, u);
    const y = new Set(d.map((k) => k.path)), m = new Set(d.map((k) => k.path === l ? u : `${u}${k.path.slice(l.length)}`));
    if (i.some((k) => !y.has(k.path) && m.has(k.path)))
      throw $e("entry-exists", "目标路径已经存在。");
    const h = this.now();
    return d.forEach((k) => {
      const E = k.path === l ? u : `${u}${k.path.slice(l.length)}`;
      n.delete([t, k.path]), n.add({ ...k, path: E, updatedAt: h });
    }), c.editorState = bp(c.editorState, l, u), c.updatedAt = h, o.objectStore(pe).put(c), await Mt(o), this.getEntry(t, u);
  }
  async deleteEntry(t, r) {
    const a = ve(r), u = (await this.open()).transaction([pe, ge], "readwrite"), s = await vr(u, t), o = u.objectStore(ge), n = (await Ve(o.index(Yt).getAll(t))).filter((d) => d.path === a || d.path.startsWith(`${a}/`));
    if (!n.length) throw $e("entry-not-found", "找不到文件或目录。");
    n.forEach((d) => o.delete([t, d.path]));
    const i = this.now();
    s.editorState = kp(s.editorState, a), s.updatedAt = i, u.objectStore(pe).put(s), await Mt(u);
  }
  async getEntry(t, r) {
    const a = ve(r);
    await this.getProject(t);
    const l = await this.open(), u = await Ve(
      l.transaction(ge, "readonly").objectStore(ge).get([t, a])
    );
    if (!u) throw $e("entry-not-found", "找不到文件或目录。");
    return wt(u);
  }
  async close() {
    if (!this.databasePromise) return;
    (await this.databasePromise).close(), this.databasePromise = null;
  }
  async resetStorage() {
    if (await this.close(), this.storageMode === "localstorage-fallback")
      try {
        this.localStorage.removeItem(this.fallbackStorageKey);
        return;
      } catch (t) {
        throw bt("reset", t, "Developer Studio 浏览器降级存储重建失败。");
      }
    await new Promise((t, r) => {
      const a = this.indexedDB.deleteDatabase(this.databaseName);
      a.onsuccess = () => t(), a.onerror = () => r(bt("reset", a.error)), a.onblocked = () => r(bt(
        "reset-blocked",
        null,
        "Developer Studio 项目存储正在被其他窗口使用。请关闭其他 Developer Studio 窗口后重试。"
      ));
    });
  }
  async open() {
    if (this.databasePromise) return this.databasePromise;
    if (this.storageMode === "localstorage-fallback") return this.openFallback(this.storageModeCause);
    if (!this.indexedDB)
      return this.openFallback(bt("open", null, "当前浏览器不支持 IndexedDB。"));
    this.databasePromise = new Promise((t, r) => {
      const a = this.indexedDB.open(this.databaseName, Ui);
      a.onupgradeneeded = () => {
        const l = a.result;
        l.objectStoreNames.contains(pe) || l.createObjectStore(pe, { keyPath: "uuid" }), l.objectStoreNames.contains(ge) || l.createObjectStore(ge, { keyPath: ["projectId", "path"] }).createIndex(Yt, "projectId", { unique: !1 });
      }, a.onsuccess = () => t(a.result), a.onerror = () => r(bt("open", a.error)), a.onblocked = () => r(bt(
        "open-blocked",
        null,
        "Developer Studio 项目存储升级被其他窗口阻止。请关闭其他 Developer Studio 窗口后重试。"
      ));
    });
    try {
      const t = await this.databasePromise;
      return t.onversionchange = () => t.close(), t;
    } catch (t) {
      if (this.databasePromise = null, $p(t, this.localStorage)) return this.openFallback(t);
      throw t;
    }
  }
  async openFallback(t) {
    if (!this.localStorage) throw t;
    try {
      const r = this.storageMode !== "localstorage-fallback", a = new lp(this.localStorage, this.fallbackStorageKey);
      return a.readDocument(), this.storageMode = "localstorage-fallback", this.storageModeCause = t, this.databasePromise = Promise.resolve(a), r && console.warn("[DeveloperStudio] IndexedDB 不可用，启用受限的 localStorage 项目工作区。", t), a;
    } catch (r) {
      throw this.databasePromise = null, bt("open", r, "Developer Studio 的 IndexedDB 与浏览器降级存储均不可用。");
    }
  }
  async runStorageOperation(t, r, a = {}) {
    const l = a.retry ? 2 : 1;
    for (let u = 0; u < l; u += 1)
      try {
        return await r();
      } catch (s) {
        if (!ma(s)) throw s;
        const o = si(s) ? s : bt(t, s);
        if (u + 1 >= l || !Pp(o)) throw o;
        await this.close();
      }
    throw bt(t, null);
  }
  async updateProject(t, r) {
    const l = (await this.open()).transaction(pe, "readwrite"), u = l.objectStore(pe), s = await Ve(u.get(t));
    if (!s) throw $e("project-not-found", "找不到项目。");
    return r(s), s.updatedAt = this.now(), u.put(s), await Mt(l), wt(s);
  }
  async createEntry(t, r, a, l) {
    const u = ve(r), o = (await this.open()).transaction([pe, ge], "readwrite"), c = await vr(o, t), n = o.objectStore(ge), i = await Ve(n.index(Yt).getAll(t));
    if (i.some((m) => m.path === u))
      throw $e("entry-exists", "目标路径已经存在。");
    await Ki(i, u);
    const d = this.now(), y = {
      projectId: t,
      path: u,
      kind: a,
      ...a === "file" ? { content: String(l ?? "") } : {},
      createdAt: d,
      updatedAt: d
    };
    return n.add(y), c.updatedAt = d, o.objectStore(pe).put(c), await Mt(o), wt(y);
  }
}
function vp(e, t, r) {
  const a = /* @__PURE__ */ new Set(), l = e.map((u) => {
    const s = ve(u.path);
    if (a.has(s)) throw $e("entry-exists", `模板包含重复路径：${s}`);
    a.add(s);
    const o = u.kind === "directory" ? "directory" : "file";
    return {
      projectId: t,
      path: s,
      kind: o,
      ...o === "file" ? { content: String(u.content ?? "") } : {},
      createdAt: r,
      updatedAt: r
    };
  });
  return l.forEach((u) => {
    const s = sr(u.path);
    if (!s) return;
    const o = l.find((c) => c.path === s);
    if (!o || o.kind !== "directory")
      throw $e("parent-directory-not-found", `模板缺少父目录：${s}`);
  }), l;
}
async function vr(e, t) {
  const r = await Ve(e.objectStore(pe).get(t));
  if (!r) throw $e("project-not-found", "找不到项目。");
  return r;
}
async function Ki(e, t) {
  const r = sr(t);
  if (!r) return;
  const a = e.find((l) => l.path === r);
  if (!a || a.kind !== "directory")
    throw $e("parent-directory-not-found", "父目录不存在。");
}
function wp(e) {
  if (typeof e?.randomUUID == "function") return e.randomUUID();
  if (typeof e?.getRandomValues != "function")
    throw new Error("Secure random UUID generation is unavailable.");
  const t = e.getRandomValues(new Uint8Array(16));
  t[6] = t[6] & 15 | 64, t[8] = t[8] & 63 | 128;
  const r = [...t].map((a) => a.toString(16).padStart(2, "0"));
  return `${r.slice(0, 4).join("")}-${r.slice(4, 6).join("")}-${r.slice(6, 8).join("")}-${r.slice(8, 10).join("")}-${r.slice(10).join("")}`;
}
function Zi(e) {
  const t = String(e || "").trim().slice(0, 120);
  if (!t) throw $e("invalid-project-name", "项目名称不能为空。");
  return t;
}
function Mr(e) {
  const t = e && typeof e == "object" ? e : {}, r = (u) => [...new Set((Array.isArray(u) ? u : []).map((s) => {
    try {
      return ve(s);
    } catch {
      return null;
    }
  }).filter(Boolean))], a = r(t.openFiles), l = t.activeFile ? ve(t.activeFile) : a[0] || null;
  return {
    openFiles: a,
    activeFile: l,
    recentFiles: r(t.recentFiles).slice(0, 20)
  };
}
function bp(e, t, r) {
  const a = (l) => l === t || l?.startsWith(`${t}/`) ? `${r}${l.slice(t.length)}` : l;
  return Mr({
    openFiles: e?.openFiles?.map(a),
    activeFile: a(e?.activeFile),
    recentFiles: e?.recentFiles?.map(a)
  });
}
function kp(e, t) {
  const r = (l) => l !== t && !l.startsWith(`${t}/`), a = (e?.openFiles || []).filter(r);
  return Mr({
    openFiles: a,
    activeFile: e?.activeFile && r(e.activeFile) ? e.activeFile : a[0] || null,
    recentFiles: (e?.recentFiles || []).filter(r)
  });
}
function Ji(e, t) {
  return e.path === t.path ? 0 : e.path.localeCompare(t.path);
}
function wt(e) {
  return structuredClone(e);
}
function Ve(e) {
  return new Promise((t, r) => {
    e.onsuccess = () => t(e.result), e.onerror = () => r(e.error || new Error("IndexedDB request failed."));
  });
}
function Mt(e) {
  return new Promise((t, r) => {
    let a = null;
    e.oncomplete = () => t(), e.onerror = () => {
      a = e.error || a;
    }, e.onabort = () => r(e.error || a || new DOMException(
      "IndexedDB transaction was aborted.",
      "AbortError"
    ));
  });
}
function bt(e, t, r) {
  return new yp(e, t, r);
}
function ma(e) {
  return si(e) ? !0 : ["UnknownError", "InvalidStateError", "AbortError", "QuotaExceededError", "SecurityError"].includes(String(e?.name || "")) || /internal error/i.test(String(e?.message || ""));
}
function Pp(e) {
  return ["UnknownError", "InvalidStateError", "AbortError"].includes(String(e?.causeName || e?.name || "")) || /internal error/i.test(String(e?.causeMessage || e?.message || ""));
}
function $p(e, t) {
  if (!t || !ma(e)) return !1;
  const r = String(e?.causeName || e?.name || "");
  return ["UnknownError", "InvalidStateError", "SecurityError"].includes(r) || /internal error/i.test(String(e?.causeMessage || e?.message || ""));
}
function $e(e, t) {
  const r = new Error(t);
  return r.code = e, r;
}
function Gi(e, t) {
  return ap(e, t);
}
function Ip(e) {
  const t = [], r = /* @__PURE__ */ new Map();
  e.forEach((l) => r.set(l.path, {
    ...l,
    name: Tn(l.path),
    children: []
  })), r.forEach((l) => {
    const u = sr(l.path);
    u ? r.get(u)?.children.push(l) : t.push(l);
  });
  const a = (l) => l.sort((u, s) => u.kind !== s.kind ? u.kind === "directory" ? -1 : 1 : u.name.localeCompare(s.name)).forEach((u) => a(u.children));
  return a(t), t;
}
function Sp(e) {
  const t = String(e).toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] || "";
  return {
    html: "html",
    htm: "html",
    css: "css",
    js: "javascript",
    ts: "typescript",
    json: "json",
    // Monaco's bundled HTML language service tokenizes SVG markup and keeps
    // its worker local; the standalone XML language is not part of this build.
    svg: "html",
    md: "markdown",
    txt: "plaintext"
  }[t] || "plaintext";
}
const ha = "webwindows-project-snapshot-v1";
async function qp(e, t, r = {}) {
  if (!e || typeof e.readProjectState != "function")
    throw new TypeError("ProjectRepository with atomic readProjectState() is required.");
  const a = await e.readProjectState(t), l = a.entries.filter((n) => n.kind === "file").map((n) => Object.freeze({
    path: ve(n.path),
    content: String(n.content ?? ""),
    byteLength: bs(n.content ?? "").byteLength
  })).sort((n, i) => Ep(n.path, i.path)), u = /* @__PURE__ */ new Set();
  for (const n of l) {
    if (u.has(n.path)) throw new Error(`Snapshot contains duplicate path: ${n.path}`);
    u.add(n.path);
  }
  const s = l.reduce((n, i) => n + i.byteLength, 0), o = await xp(Ap(a.project.uuid, l)), c = {
    contract: ha,
    schemaVersion: 1,
    projectUuid: a.project.uuid,
    projectDisplayName: a.project.displayName,
    snapshotId: `wws1-${o}`,
    revisionHash: o,
    createdAt: r.createdAt || (/* @__PURE__ */ new Date()).toISOString(),
    manifestPath: "manifest.json",
    fileCount: l.length,
    totalBytes: s,
    files: Object.freeze(l)
  };
  return Object.freeze(c);
}
function Nr(e, t) {
  const r = ve(t);
  return e.files.find((a) => a.path === r) || null;
}
async function xp(e) {
  const t = globalThis.crypto;
  if (!t?.subtle) throw new Error("Web Crypto SHA-256 is required.");
  const r = await t.subtle.digest("SHA-256", e);
  return [...new Uint8Array(r)].map((a) => a.toString(16).padStart(2, "0")).join("");
}
function Ap(e, t) {
  const r = [bs(`${ha}\0${e}\0`)];
  for (const s of t) {
    const o = bs(s.path), c = bs(s.content);
    r.push(Xi(o.byteLength), o, Xi(c.byteLength), c);
  }
  const a = r.reduce((s, o) => s + o.byteLength, 0), l = new Uint8Array(a);
  let u = 0;
  for (const s of r)
    l.set(s, u), u += s.byteLength;
  return l;
}
function Xi(e) {
  const t = new Uint8Array(4);
  return new DataView(t.buffer).setUint32(0, e, !1), t;
}
function bs(e) {
  return new TextEncoder().encode(String(e));
}
function Ep(e, t) {
  const r = bs(e), a = bs(t), l = Math.min(r.length, a.length);
  for (let u = 0; u < l; u += 1)
    if (r[u] !== a[u]) return r[u] - a[u];
  return r.length - a.length;
}
let vn;
async function Ds() {
  return vn || (vn = jp()), vn;
}
async function jp() {
  const e = await Promise.all([
    it("/data/sdk/manifest-v1.schema.json"),
    it("/data/sdk/manifest-v2.schema.json"),
    it("/data/sdk/permissions-v1.json"),
    it("/data/sdk/capability-broker-v1.schema.json"),
    it("/data/sdk/capability-broker-methods-v1.json"),
    it("/data/sdk/capability-broker-errors-v1.json"),
    it("/data/sdk/capability-broker-policy-v1.json"),
    it("/data/sdk/permission-decision-v1.json"),
    it("/data/sdk/package-runtime-policy-v1.json"),
    it("/data/sdk/runtime-compatibility-v1.json"),
    it("/data/sdk/studio-validator-rules-v1.json"),
    Tp("/data/sdk/webwindows-public-api-v1.d.ts")
  ]);
  return Object.freeze({
    manifestSchema: e[0],
    manifestSchemas: Object.freeze({ 1: e[0], 2: e[1] }),
    permissionRegistry: e[2],
    brokerSchema: e[3],
    brokerMethods: e[4],
    brokerErrors: e[5],
    brokerPolicy: e[6],
    permissionDecision: e[7],
    packagePolicy: e[8],
    runtimeCompatibility: e[9],
    ruleCatalog: e[10],
    publicApiText: e[11]
  });
}
async function it(e) {
  const t = await fetch(e, { credentials: "same-origin" });
  if (!t.ok) throw new Error(`无法载入平台契约：${e}`);
  return t.json();
}
async function Tp(e) {
  const t = await fetch(e, { credentials: "same-origin" });
  if (!t.ok) throw new Error(`无法载入平台契约：${e}`);
  return t.text();
}
function Cp(e) {
  if (typeof e != "string" || e.charCodeAt(0) === 65279) throw Te("JSON BOM is forbidden");
  let t = 0;
  const r = () => {
    for (; /[\u0009\u000a\u000d\u0020]/.test(e[t] || ""); ) t += 1;
  }, a = () => {
    if (e[t++] !== '"') throw Te("Expected JSON string");
    let u = "";
    for (; t < e.length; ) {
      const s = e[t++];
      if (s === '"')
        return Op(u), u;
      if (s.charCodeAt(0) < 32) throw Te("Control character in JSON string");
      if (s !== "\\") {
        u += s;
        continue;
      }
      const o = e[t++], c = { '"': '"', "\\": "\\", "/": "/", b: "\b", f: "\f", n: `
`, r: "\r", t: "	" };
      if (Object.prototype.hasOwnProperty.call(c, o)) {
        u += c[o];
        continue;
      }
      if (o !== "u") throw Te("Invalid JSON escape");
      const n = e.slice(t, t + 4);
      if (!/^[0-9a-fA-F]{4}$/.test(n)) throw Te("Invalid JSON Unicode escape");
      u += String.fromCharCode(Number.parseInt(n, 16)), t += 4;
    }
    throw Te("Unterminated JSON string");
  }, l = (u = 0) => {
    if (u > 100) throw Te("JSON nesting limit exceeded");
    if (r(), e[t] === "{") {
      t += 1, r();
      const o = /* @__PURE__ */ new Set();
      if (e[t] === "}") {
        t += 1;
        return;
      }
      for (; ; ) {
        const c = a();
        if (o.has(c)) throw Te(`Duplicate JSON property: ${c}`);
        if (o.add(c), r(), e[t++] !== ":") throw Te("Expected JSON colon");
        if (l(u + 1), r(), e[t] === "}") {
          t += 1;
          return;
        }
        if (e[t++] !== ",") throw Te("Expected JSON comma");
        r();
      }
    }
    if (e[t] === "[") {
      if (t += 1, r(), e[t] === "]") {
        t += 1;
        return;
      }
      for (; ; ) {
        if (l(u + 1), r(), e[t] === "]") {
          t += 1;
          return;
        }
        if (e[t++] !== ",") throw Te("Expected JSON comma");
        r();
      }
    }
    if (e[t] === '"') {
      a();
      return;
    }
    for (const o of ["true", "false", "null"]) if (e.startsWith(o, t)) {
      t += o.length;
      return;
    }
    const s = e.slice(t).match(/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/);
    if (!s) throw Te("Invalid JSON value");
    if (!Number.isFinite(Number(s[0]))) throw Te("Non-finite JSON number");
    t += s[0].length;
  };
  if (r(), l(), r(), t !== e.length) throw Te("Trailing JSON data is forbidden");
}
function Op(e) {
  for (let t = 0; t < e.length; t += 1) {
    const r = e.charCodeAt(t);
    if (r >= 55296 && r <= 56319) {
      const a = e.charCodeAt(t + 1);
      if (!(a >= 56320 && a <= 57343)) throw Te("Unpaired JSON surrogate");
      t += 1;
    } else if (r >= 56320 && r <= 57343) throw Te("Unpaired JSON surrogate");
  }
}
function Te(e) {
  const t = new SyntaxError(e);
  return t.code = "ambiguous-json", t;
}
const _p = "webwindows-studio-validation-report-v1";
async function Cn(e, t = {}) {
  const r = t.contracts || await Ds(), a = Up(r.ruleCatalog), l = [], u = (y, m = {}) => l.push(Kp(a, y, m));
  Mp(r, u), Np(e, r.packagePolicy, u);
  const s = e.files.find((y) => y.path === "manifest.json");
  let o = null;
  if (!s)
    u("WWP001", { path: "manifest.json", message: "ZIP root 必须包含 manifest.json。" });
  else
    try {
      Cp(s.content), o = JSON.parse(s.content);
    } catch (y) {
      u("WWM001", {
        path: "manifest.json",
        location: Yp(s.content, y.message),
        message: y.message
      });
    }
  o && (Lp(o, r, u), Rp(e, o, r.packagePolicy, u)), Fp(e, o, r, u);
  const c = [...new Map(l.map((y) => [sf(y), y])).values()].sort(tf), n = c.filter((y) => y.severity === "error").length, i = c.filter((y) => y.severity === "warning").length, d = typeof o?.entry == "string" ? o.entry : null;
  return {
    contract: _p,
    schemaVersion: 1,
    validatorVersion: r.ruleCatalog.validatorVersion,
    snapshotId: e.snapshotId,
    projectUuid: e.projectUuid,
    manifestIdentity: ef(o),
    passed: n === 0,
    errorCount: n,
    warningCount: i,
    diagnostics: c,
    packageFacts: {
      fileCount: e.fileCount,
      unpackedBytes: e.totalBytes,
      entry: d,
      runtimeModel: r.packagePolicy.runtimeModel
    },
    scannerLimitations: [
      "Source diagnostics are conservative static checks, not a complete JavaScript security analysis.",
      "Dynamic URLs and computed property access may require future server/admin review."
    ]
  };
}
function Mp(e, t) {
  const r = e.runtimeCompatibility.packageRuntime;
  (r?.status !== "supported" || r?.model !== e.packagePolicy.runtimeModel) && t("WWC001", { message: "Runtime compatibility baseline 与 Package Runtime Policy 不一致。" });
}
function Np(e, t, r) {
  (!e.files.length || e.fileCount !== e.files.length || e.fileCount > t.limits.maxFiles) && r("WWP003", {
    message: `文件数量必须为 1-${t.limits.maxFiles}，当前为 ${e.fileCount}。`,
    metadata: { limit: t.limits.maxFiles, actual: e.fileCount }
  }), e.totalBytes > t.limits.maxUnpackedBytes && r("WWP004", {
    message: `项目解压后不能超过 ${t.limits.maxUnpackedBytes} bytes。`,
    metadata: { limit: t.limits.maxUnpackedBytes, actual: e.totalBytes }
  });
  const a = new Set(t.allowedExtensions);
  for (const l of e.files) {
    try {
      const s = ve(l.path);
      if (s !== l.path || s.length > t.limits.maxPathCharacters)
        throw new Error("not canonical");
    } catch {
      r("WWP002", { path: l.path, message: "文件路径不符合冻结的 normalized path policy。" });
      continue;
    }
    const u = ri(l.path);
    a.has(u) || r("WWP005", {
      path: l.path,
      message: `Package Runtime 不允许文件类型 ${u || "(none)"}。`,
      metadata: { extension: u }
    });
  }
}
function Lp(e, t, r) {
  const a = Ft(e);
  if (a == null) {
    r("WWM005", {
      path: "manifest.json$.manifestVersion",
      message: "不支持的 Manifest 版本；legacy v1 省略 manifestVersion，v2 显式使用数字 2。"
    });
    return;
  }
  const l = t.manifestSchemas?.[a] || t.manifestSchema, u = a === 2 ? tr : er;
  if (!u(e))
    for (const c of u.errors || [])
      Wp(a, c) || r("WWM002", {
        path: `manifest.json${Qp(c.instancePath, c.params?.missingProperty)}`,
        message: c.message || c.keyword,
        metadata: { keyword: c.keyword, schemaPath: c.schemaPath }
      });
  Dp(e, a, t.permissionRegistry, r), a === 2 && e.sdk?.apiVersion !== void 0 && e.sdk.apiVersion !== "1" && r("WWM009", {
    path: "manifest.json$.sdk.apiVersion",
    message: "当前只支持 WebWindows Public SDK API version 1。",
    metadata: { actual: e.sdk.apiVersion }
  });
  const s = l.$defs?.sourceManifest?.properties || {};
  for (const [c, n] of Object.entries(s)) {
    if (!Object.prototype.hasOwnProperty.call(e, c)) continue;
    const i = Jp(l, n), d = `${n.description || ""} ${i.description || ""}`;
    i.readOnly === !0 || /server-(?:managed|generated)|published catalog/i.test(d) ? r("WWM003", {
      path: `manifest.json$.${c}`,
      message: `${c} 是发布端生成的只读字段，不能进入 Source Manifest。`
    }) : /platform-reserved/i.test(d) && r("WWM004", {
      path: `manifest.json$.${c}`,
      message: `${c} 是平台保留字段。`
    });
  }
  const o = [
    [e.type === "system", "$.type", "system 类型属于第一方平台能力。"],
    [e.install?.source && e.install.source !== "repository", "$.install.source", "第三方 Source Manifest 应使用 repository source。"],
    [e.window?.mode && e.window.mode !== "iframe", "$.window.mode", "第三方功能当前仅兼容 iframe window mode。"]
  ];
  for (const [c, n, i] of o)
    c && r("WWM004", { path: `manifest.json${n}`, message: i });
}
function Dp(e, t, r, a) {
  if (t === 1) {
    Object.prototype.hasOwnProperty.call(e, "permissions") && a("WWM008", {
      path: "manifest.json$.permissions",
      message: "Manifest v1 不承载权限声明；该字段不会授予能力，请显式迁移到 v2。"
    });
    return;
  }
  if (!Array.isArray(e.permissions)) return;
  const l = new Set((r?.permissions || []).map((o) => o.id)), u = new Set(r?.sourceDeclaration?.declarablePermissionIds || []), s = /* @__PURE__ */ new Set();
  e.permissions.forEach((o, c) => {
    if (typeof o != "string") return;
    const n = `manifest.json$.permissions[${c}]`;
    s.has(o) && a("WWM007", { path: n, message: `重复权限：${o}`, metadata: { permission: o } }), s.add(o), zp(o) ? a("WWM008", { path: n, message: `禁止声明超级或私有权限：${o}`, metadata: { permission: o } }) : l.has(o) ? u.has(o) || a("WWM008", { path: n, message: `权限尚未开放 Source Manifest 声明：${o}`, metadata: { permission: o } }) : a("WWM006", { path: n, message: `未知权限：${o}`, metadata: { permission: o } });
  });
}
function zp(e) {
  return e === "native" || e === "system" || e === "device.*" || e.includes("*") || /(?:^|[.-])(?:private|internal)(?:[.-]|$)/i.test(e);
}
function Wp(e, t) {
  return e !== 2 ? !1 : t.instancePath === "/sdk/apiVersion" && t.keyword === "const" || t.instancePath === "/permissions" && t.keyword === "uniqueItems" || t.instancePath.startsWith("/permissions/") && t.keyword === "enum";
}
function Rp(e, t, r, a) {
  if (typeof t.entry != "string") return;
  let l;
  try {
    l = ve(t.entry);
  } catch {
    a("WWP006", { path: "manifest.json$.entry", message: "Manifest entry 不是安全相对路径。" });
    return;
  }
  (!r.entryExtensions.includes(ri(l)) || !Nr(e, l)) && a("WWP006", {
    path: "manifest.json$.entry",
    message: "Manifest 指定的 HTML 入口不存在或不是 .html/.htm。",
    metadata: { entry: l }
  });
}
function Fp(e, t, r, a) {
  const l = Zp(r.publicApiText), u = new Set(e.files.map((s) => s.path));
  for (const s of e.files) {
    const o = ri(s.path);
    o === ".js" && Hp(s, l, t, a), (o === ".html" || o === ".htm") && Vp(s, u, a), o === ".css" && Bp(s, a);
  }
  (r.runtimeCompatibility.packageRuntime.execution.modules !== "unsupported" || r.runtimeCompatibility.packageRuntime.execution.network !== "none") && a("WWC001", { message: "Source scanner assumptions do not match Runtime compatibility baseline." });
}
function Hp(e, t, r, a) {
  const l = Xp(e.content);
  It(l, /(^|[;\n{}])\s*(?:import\s|export\s)/gm, (s, o) => {
    a("WWS001", { path: e.path, location: ot(e.content, o), message: "Package Runtime 仅支持 classic JavaScript。" });
  }), It(l, /\b(?:window\s*\.\s*)?WebWindowsNative\b|\bNativeAdapter\b/g, (s, o) => {
    a("WWS003", { path: e.path, location: ot(e.content, o), message: "功能代码不能引用私有 Native API。" });
  }), It(l, /\bparent\s*\.\s*WebWindows\b/g, (s, o) => {
    a("WWS004", { path: e.path, location: ot(e.content, o), message: "功能代码不能访问 parent.WebWindows。" });
  }), It(l, /\b(?:window\s*\.\s*)?WebWindows\s*\.\s*([A-Za-z_$][\w$]*)/g, (s, o) => {
    const c = s[1];
    t.has(c) || a("WWS004", {
      path: e.path,
      location: ot(e.content, o),
      message: `WebWindows.${c} 不属于 Public API v1。`,
      metadata: { namespace: c }
    });
  }), It(l, /\b(?:fetch|XMLHttpRequest|WebSocket|EventSource)\b/g, (s, o) => {
    a("WWS005", {
      path: e.path,
      location: ot(e.content, o),
      message: `${s[0]} 可能依赖网络，但当前 Package Runtime 的 connect-src 为 none。`
    });
  });
  const u = /\b(?:window\s*\.\s*)?WebWindows\s*\.\s*device\s*\.\s*battery\s*\.\s*(?:getState|refresh)\s*\(/g.exec(l);
  u && (Ft(r) !== 2 || !r.permissions?.includes("device.battery-status.read")) && a("WWM010", {
    path: e.path,
    location: ot(e.content, u.index),
    message: "Battery Broker API 需要 Manifest v2 声明 device.battery-status.read；静态提示不会自动授予权限。",
    metadata: { requiredPermission: "device.battery-status.read" }
  });
}
function Vp(e, t, r) {
  It(e.content, /<script\b[^>]*\btype\s*=\s*["']module["'][^>]*>/gi, (a, l) => {
    r("WWS001", { path: e.path, location: ot(e.content, l), message: "Package Runtime 不支持 script type=module。" });
  }), It(e.content, /<(script|link)\b[^>]*\b(?:src|href)\s*=\s*["']([^"']+)["'][^>]*>/gi, (a, l) => {
    const u = a[2], s = Gp(e.path, u);
    (!s || !t.has(s)) && r("WWS002", {
      path: e.path,
      location: ot(e.content, l),
      message: `脚本或样式依赖必须包含在功能包内：${u}`,
      metadata: { reference: u }
    });
  }), It(e.content, /\b(?:src|href|poster)\s*=\s*["']((?:https?:)?\/\/[^"']+)["']/gi, (a, l) => {
    r("WWS002", {
      path: e.path,
      location: ot(e.content, l),
      message: `外部资源在无网络 Runtime 中不可用：${a[1]}`,
      metadata: { reference: a[1] }
    });
  });
}
function Bp(e, t) {
  It(e.content, /(?:url\(|@import\s+)["']?((?:https?:)?\/\/[^"')\s]+)/gi, (r, a) => {
    t("WWS002", {
      path: e.path,
      location: ot(e.content, a),
      message: `外部 CSS 资源在无网络 Runtime 中不可用：${r[1]}`,
      metadata: { reference: r[1] }
    });
  });
}
function Up(e) {
  return new Map(e.rules.map((t) => [t.ruleId, t]));
}
function Kp(e, t, r) {
  const a = e.get(t);
  if (!a) throw new Error(`Unknown validator rule: ${t}`);
  return {
    ruleId: t,
    category: a.category,
    severity: r.severity || a.defaultSeverity,
    path: r.path || null,
    location: r.location || null,
    message: r.message || a.title,
    ...r.metadata ? { metadata: r.metadata } : {}
  };
}
function Zp(e) {
  const t = /interface\s+WebWindowsNamespace\s*\{([\s\S]*?)\n\s*\}/.exec(e)?.[1] || "";
  return new Set([...t.matchAll(/readonly\s+([A-Za-z_$][\w$]*)\s*:/g)].map((r) => r[1]));
}
function Jp(e, t) {
  return t?.$ref?.startsWith("#/$defs/") ? e.$defs?.[t.$ref.slice(8)] || t : t || {};
}
function Gp(e, t) {
  const r = String(t || "").split(/[?#]/, 1)[0];
  if (!r || /^(?:[a-z]+:|\/\/|#|data:|blob:)/i.test(r)) return null;
  const a = e.split("/").slice(0, -1);
  for (const l of r.replace(/\\/g, "/").split("/"))
    !l || l === "." || (l === ".." ? a.pop() : a.push(l));
  return a.join("/");
}
function Xp(e) {
  return e.replace(
    /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\/\/[^\n]*|\/\*[\s\S]*?\*\/)/g,
    (t) => t.replace(/[^\n]/g, " ")
  );
}
function It(e, t, r) {
  for (const a of e.matchAll(t)) r(a, a.index || 0);
}
function ot(e, t) {
  const r = e.slice(0, t).split(`
`);
  return { line: r.length, column: r.at(-1).length + 1 };
}
function Yp(e, t) {
  const r = /position\s+(\d+)/i.exec(t);
  return ot(e, r ? Number(r[1]) : 0);
}
function Qp(e, t) {
  return `$${(e || (t ? `/${t}` : "")).split("/").slice(1).map((a) => /^\d+$/.test(a) ? `[${a}]` : `.${a.replace(/~1/g, "/").replace(/~0/g, "~")}`).join("")}`;
}
function ef(e) {
  return !e || typeof e.id != "string" || typeof e.version != "string" ? null : {
    id: e.id,
    version: e.version,
    name: typeof e.name == "string" ? e.name : null,
    manifestVersion: Ft(e),
    sdkApiVersion: typeof e.sdk?.apiVersion == "string" ? e.sdk.apiVersion : null
  };
}
function ri(e) {
  return String(e).toLowerCase().match(/(\.[a-z0-9]+)$/)?.[1] || "";
}
function tf(e, t) {
  return e.ruleId.localeCompare(t.ruleId) || String(e.path || "").localeCompare(String(t.path || "")) || (e.location?.line || 0) - (t.location?.line || 0) || e.message.localeCompare(t.message);
}
function sf(e) {
  return [
    e.ruleId,
    e.severity,
    e.path || "",
    e.location?.line || 0,
    e.location?.column || 0,
    e.message
  ].join("\0");
}
const wr = "webwindows-studio-preview-control-v1", rf = "webwindows-studio-preview-console-v1", nf = "webwindows-studio-preview-console-init-v1", of = "webwindows-studio-preview-sdk-init-v1", af = "webwindows-studio-preview-session-v1", lf = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; media-src data:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'", uf = 30 * 1024 * 1024;
function rr(e = "preview") {
  const t = globalThis.crypto;
  if (!t?.getRandomValues) throw new Error("Web Crypto is required for Preview sessions.");
  const r = new Uint8Array(24);
  t.getRandomValues(r);
  const a = [...r].map((l) => l.toString(16).padStart(2, "0")).join("");
  return `${e}-${a}`;
}
function ya(e) {
  return !!e && typeof e == "object" && !Array.isArray(e) && (Object.getPrototypeOf(e) === Object.prototype || Object.getPrototypeOf(e) === null);
}
class cf {
  constructor({ onConsole: t, onState: r, onBroker: a } = {}) {
    this.onConsole = t || (() => {
    }), this.onState = r || (() => {
    }), this.onBroker = a || null, this.port = null, this.hostNonce = null, this.requests = /* @__PURE__ */ new Map();
  }
  async connect(t) {
    if (this.disconnect(), !t?.contentWindow) throw new Error("Developer Preview Host 尚未加载。");
    this.hostNonce = rr("host");
    const r = new MessageChannel();
    this.port = r.port1, this.port.onmessage = (a) => this.#n(a.data), this.port.start(), t.contentWindow.postMessage({
      protocol: wr,
      version: 1,
      type: "host.connect",
      hostNonce: this.hostNonce
    }, location.origin, [r.port2]), await this.#t("host.ping", {}, 5e3);
  }
  async start(t, r, a = { facadeEnabled: !1 }) {
    const l = new TextEncoder().encode(r).byteLength;
    if (l > uf) throw new Error("Preview document 超过 30 MB 上限。");
    return this.#t("preview.start", {
      session: df(t),
      token: t.token,
      documentHtml: r,
      documentBytes: l,
      brokerLaunch: a
    }, 1e4);
  }
  stop(t) {
    return !this.port || !t ? Promise.resolve() : this.#t("preview.stop", { sessionId: t.sessionId, token: t.token }, 5e3);
  }
  disconnect() {
    this.port?.close(), this.port = null, this.hostNonce = null;
    for (const t of this.requests.values()) t.reject(new Error("Developer Preview Host 已断开。"));
    this.requests.clear();
  }
  #t(t, r, a) {
    if (!this.port || !this.hostNonce) return Promise.reject(new Error("Developer Preview Host 未连接。"));
    const l = rr("request");
    return new Promise((u, s) => {
      const o = setTimeout(() => {
        this.requests.delete(l), s(new Error(`Developer Preview Host 请求超时：${t}`));
      }, a);
      this.requests.set(l, {
        resolve: (c) => {
          clearTimeout(o), u(c);
        },
        reject: (c) => {
          clearTimeout(o), s(c);
        }
      }), this.port.postMessage({
        protocol: wr,
        version: 1,
        type: t,
        hostNonce: this.hostNonce,
        requestId: l,
        payload: r
      });
    });
  }
  #n(t) {
    if (!ya(t) || t.protocol !== wr || t.version !== 1 || t.hostNonce !== this.hostNonce || typeof t.type != "string") return;
    if (t.type === "preview.console") {
      this.onConsole(t.payload);
      return;
    }
    if (t.type === "preview.state") {
      this.onState(t.payload);
      return;
    }
    if (t.type === "preview.broker") {
      const a = this.port, l = this.hostNonce;
      Promise.resolve(this.onBroker?.(t.payload)).then((u) => {
        !u || this.port !== a || this.hostNonce !== l || a.postMessage({
          protocol: wr,
          version: 1,
          type: "preview.broker.response",
          hostNonce: l,
          payload: u
        });
      }).catch(() => {
      });
      return;
    }
    if (t.type !== "host.response" || typeof t.requestId != "string") return;
    const r = this.requests.get(t.requestId);
    r && (this.requests.delete(t.requestId), t.ok === !0 ? r.resolve(t.payload) : r.reject(new Error(t.error || "Developer Preview Host 请求失败。")));
  }
}
function df(e) {
  return {
    contract: e.contract,
    sessionId: e.sessionId,
    projectUuid: e.projectUuid,
    snapshotId: e.snapshotId,
    createdAt: e.createdAt,
    expiresAt: e.expiresAt,
    state: e.state
  };
}
function pf({ sessionId: e, snapshotId: t, token: r }) {
  const a = JSON.stringify({
    initProtocol: nf,
    protocol: rf,
    sessionId: e,
    snapshotId: t,
    token: r
  }).replace(/</g, "\\u003c");
  return `;(${ff.toString()})(${a});`;
}
function ff(e) {
  let u = null, s = 0;
  const o = [];
  function c(y) {
    const m = String(y);
    return m.length <= 4096 ? m : `${m.slice(0, 4096)}…[truncated]`;
  }
  function n(y, m, h) {
    if (y == null || typeof y == "boolean") return y;
    if (typeof y == "string" || typeof y == "number") return c(y);
    if (typeof y == "bigint") return `${y}n`;
    if (typeof y > "u") return "[undefined]";
    if (typeof y == "function") return `[Function${y.name ? ` ${y.name}` : ""}]`;
    if (typeof y == "symbol") return c(y.toString());
    if (y === globalThis || y === globalThis.window) return "[Window]";
    if (m >= 4) return "[Max depth]";
    if (h.has(y)) return "[Circular]";
    h.add(y);
    try {
      if (typeof Error < "u" && y instanceof Error)
        return { name: c(y.name), message: c(y.message), stack: c(y.stack || "") };
      if (typeof Node < "u" && y instanceof Node)
        return `[DOM ${y.nodeName || "Node"}]`;
      if (Array.isArray(y)) {
        const $ = y.slice(0, 40).map((j) => n(j, m + 1, h));
        return y.length > 40 && $.push(`[${y.length - 40} more items]`), $;
      }
      const k = {}, E = Object.keys(y).slice(0, 40);
      for (const $ of E)
        try {
          k[c($)] = n(y[$], m + 1, h);
        } catch (j) {
          k[c($)] = `[Unreadable: ${c(j?.message || j)}]`;
        }
      return Object.keys(y).length > 40 && (k["…"] = "[truncated properties]"), k;
    } catch (k) {
      return `[Unserializable: ${c(k?.message || k)}]`;
    } finally {
      h.delete(y);
    }
  }
  function i(y, m) {
    return {
      protocol: e.protocol,
      version: 1,
      type: "console.event",
      sessionId: e.sessionId,
      snapshotId: e.snapshotId,
      token: e.token,
      sequence: s++,
      timestamp: (/* @__PURE__ */ new Date()).toISOString(),
      level: y,
      arguments: Array.from(m).map((h) => n(h, 0, /* @__PURE__ */ new Set()))
    };
  }
  function d(y, m) {
    const h = i(y, m);
    if (u)
      try {
        u.postMessage(h);
      } catch {
      }
    else o.length < 200 && o.push(h);
  }
  for (const y of ["log", "info", "warn", "error", "debug"]) {
    const m = console[y]?.bind(console) || console.log.bind(console);
    console[y] = function(...h) {
      d(y, h), m(...h);
    };
  }
  addEventListener("error", (y) => d("error", [{
    name: "UncaughtError",
    message: y.message || "Uncaught error",
    file: y.filename || null,
    line: y.lineno || null,
    column: y.colno || null,
    error: y.error || null
  }])), addEventListener("unhandledrejection", (y) => d("error", [{
    name: "UnhandledRejection",
    reason: y.reason
  }])), addEventListener("message", function(m) {
    const h = m.data;
    if (!(!h || h.protocol !== e.initProtocol || h.version !== 1 || h.sessionId !== e.sessionId || h.snapshotId !== e.snapshotId || h.token !== e.token || m.ports.length !== 1 || u))
      for (u = m.ports[0], u.start?.(); o.length; ) u.postMessage(o.shift());
  });
}
function mf(e, t, r) {
  if (!t?.facadeEnabled) return "";
  const a = JSON.stringify({
    initProtocol: r,
    protocol: t.protocol,
    version: t.version,
    sessionId: e.sessionId,
    snapshotId: e.snapshotId,
    channelId: t.channelId,
    refreshTimeoutMs: t.refreshTimeoutMs,
    clientErrors: t.clientErrors,
    handshake: t.handshake
  }).replace(/</g, "\\u003c");
  return `;(${hf.toString()})(${a});`;
}
function hf(e) {
  let t = null, r = 0, a = e.handshake?.ok === !0 ? o(e.handshake.result) : null;
  const l = e.handshake?.ok === !1 ? e.handshake.error : null, u = /* @__PURE__ */ new Map(), s = [];
  function o(h) {
    return { supported: h.supported, present: h.present, level: h.level, charging: h.charging, connected: h.connected, source: h.source };
  }
  function c(h) {
    const k = new Error(h?.message || "The WebWindows capability request failed.");
    return k.name = "WebWindowsCapabilityError", k.code = h?.code || "broker-unavailable", k.retryable = h?.retryable === !0, k;
  }
  function n() {
    const h = new Uint8Array(16);
    return crypto.getRandomValues(h), `sdk-${r++}-${Array.from(h, (k) => k.toString(16).padStart(2, "0")).join("")}`;
  }
  function i(h) {
    t ? t.postMessage(h) : s.push(h);
  }
  function d() {
    const h = n(), k = {
      protocol: e.protocol,
      version: e.version,
      type: "request",
      sessionId: e.sessionId,
      snapshotId: e.snapshotId,
      channelId: e.channelId,
      requestId: h,
      method: "device.battery.refresh",
      params: {}
    };
    return new Promise((E, $) => {
      const j = setTimeout(() => {
        if (!u.delete(h)) return;
        const { params: O, ...N } = k;
        i({ ...N, type: "cancel" }), $(c(e.clientErrors?.["request-timeout"]));
      }, e.refreshTimeoutMs);
      u.set(h, { resolve: E, reject: $, timer: j }), i(k);
    });
  }
  function y(h) {
    if (!h || h.protocol !== e.protocol || h.version !== e.version || h.type !== "response" || h.sessionId !== e.sessionId || h.snapshotId !== e.snapshotId || h.channelId !== e.channelId || h.method !== "device.battery.refresh" || typeof h.requestId != "string") return;
    const k = u.get(h.requestId);
    k && (u.delete(h.requestId), clearTimeout(k.timer), h.ok === !0 ? (a = o(h.result), k.resolve(o(a))) : k.reject(c(h.error)));
  }
  const m = Object.freeze({ getState() {
    if (!a) throw c(l || e.clientErrors?.["broker-unavailable"]);
    return o(a);
  }, refresh: d });
  Object.defineProperty(globalThis, "WebWindows", { value: Object.freeze({ device: Object.freeze({ battery: m }) }), configurable: !1, enumerable: !0, writable: !1 }), addEventListener("message", function(k) {
    const E = k.data;
    if (!(!E || E.protocol !== e.initProtocol || E.version !== 1 || E.sessionId !== e.sessionId || E.snapshotId !== e.snapshotId || E.channelId !== e.channelId || k.ports.length !== 1 || t))
      for (t = k.ports[0], t.onmessage = ($) => y($.data), t.start?.(); s.length; ) t.postMessage(s.shift());
  });
}
function yf({ sessionId: e, snapshotId: t }, r) {
  return mf({ sessionId: e, snapshotId: t }, r, of);
}
const On = Object.freeze({
  ".css": "text/css;charset=utf-8",
  ".js": "text/javascript;charset=utf-8",
  ".json": "application/json;charset=utf-8",
  ".txt": "text/plain;charset=utf-8",
  ".md": "text/markdown;charset=utf-8",
  ".svg": "image/svg+xml;charset=utf-8"
}), gf = /* @__PURE__ */ new Set([".html", ".htm", ...Object.keys(On)]);
function vf(e, t, r = {}) {
  const a = Nr(e, "manifest.json");
  if (!a) throw new Error("Preview Snapshot 缺少 manifest.json。");
  const l = JSON.parse(a.content), u = ve(l.entry), s = Nr(e, u);
  if (!s || ![".html", ".htm"].includes(Ms(u)))
    throw new Error("Preview Snapshot 的 HTML entry 不存在。");
  const c = (r.domParser || new DOMParser()).parseFromString(s.content, "text/html");
  if (c.querySelector('script[type="module"]')) throw new Error("Developer Preview 不支持 ES Module。");
  const n = /* @__PURE__ */ new Map(), i = /* @__PURE__ */ new Map();
  for (const h of e.files) {
    const k = Ms(h.path);
    gf.has(k) && Object.prototype.hasOwnProperty.call(On, k) && ![".css", ".js"].includes(k) && n.set(h.path, wf(h.content, On[k]));
  }
  for (const h of e.files) {
    const k = Ms(h.path);
    k === ".js" && i.set(h.path, h.content), k === ".css" && i.set(h.path, Yi(h.content, h.path, n));
  }
  const d = c.createElement("meta");
  d.httpEquiv = "Content-Security-Policy", d.content = lf, c.head.prepend(d);
  const y = c.createElement("script");
  y.setAttribute("data-webwindows-preview-bootstrap", "v1"), y.textContent = pf(t), c.head.insertBefore(y, d.nextSibling);
  const m = yf(t, r.sdkLaunch);
  if (m) {
    const h = c.createElement("script");
    h.setAttribute("data-webwindows-preview-sdk", "v1"), h.textContent = m, c.head.insertBefore(h, y.nextSibling);
  }
  return c.querySelectorAll("script[src]").forEach((h) => {
    const k = h.getAttribute("src"), E = zs(u, k);
    if (!E || Ms(E) !== ".js" || !i.has(E))
      throw new Error(`Preview 脚本必须来自 Snapshot：${k}`);
    h.removeAttribute("src"), h.textContent = i.get(E);
  }), c.querySelectorAll('link[rel~="stylesheet"][href]').forEach((h) => {
    const k = h.getAttribute("href"), E = zs(u, k);
    if (!E || Ms(E) !== ".css" || !i.has(E))
      throw new Error(`Preview 样式必须来自 Snapshot：${k}`);
    const $ = c.createElement("style");
    $.textContent = i.get(E), h.replaceWith($);
  }), c.querySelectorAll("style").forEach((h) => {
    h.textContent = Yi(h.textContent, u, n);
  }), c.querySelectorAll("[src],[href],[poster]").forEach((h) => {
    for (const k of ["src", "href", "poster"]) {
      if (!h.hasAttribute(k)) continue;
      const E = zs(u, h.getAttribute(k));
      E && n.has(E) && h.setAttribute(k, n.get(E));
    }
  }), c.querySelectorAll("[srcset]").forEach((h) => {
    const k = h.getAttribute("srcset").split(",").map((E) => {
      const $ = E.trim().split(/\s+/), j = zs(u, $[0]);
      return j && n.has(j) && ($[0] = n.get(j)), $.join(" ");
    });
    h.setAttribute("srcset", k.join(", "));
  }), `<!DOCTYPE html>
` + c.documentElement.outerHTML;
}
function zs(e, t) {
  const r = String(t || "").split(/[?#]/, 1)[0];
  if (!r || /^(?:[a-z]+:|\/\/|#|data:|blob:)/i.test(r)) return null;
  const a = e.split("/").slice(0, -1);
  for (const l of r.replace(/\\/g, "/").split("/"))
    !l || l === "." || (l === ".." ? a.pop() : a.push(l));
  try {
    return ve(a.join("/"));
  } catch {
    return null;
  }
}
function Yi(e, t, r) {
  return String(e).replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/gi, (a, l, u) => {
    const s = zs(t, u);
    return s && r.has(s) ? `url("${r.get(s)}")` : a;
  });
}
function wf(e, t) {
  const r = new TextEncoder().encode(String(e));
  let a = "";
  for (let l = 0; l < r.length; l += 32768)
    a += String.fromCharCode(...r.subarray(l, l + 32768));
  return `data:${t};base64,${btoa(a)}`;
}
function Ms(e) {
  return String(e).toLowerCase().match(/(\.[a-z0-9]+)$/)?.[1] || "";
}
function bf(e) {
  let t = 0;
  for (let r = 0; r < e.length; r += 1) {
    const a = e.charCodeAt(r);
    if (a >= 55296 && a <= 56319 && r + 1 < e.length) {
      const l = e.charCodeAt(r + 1);
      l >= 56320 && l <= 57343 && (r += 1);
    }
    t += 1;
  }
  return t;
}
const Qi = Lr, kf = { properties: { protocol: { $ref: "#/$defs/protocol" }, version: { $ref: "#/$defs/version" }, type: { const: "request" }, sessionId: { $ref: "#/$defs/opaqueId" }, snapshotId: { $ref: "#/$defs/opaqueId" }, channelId: { $ref: "#/$defs/opaqueId" }, requestId: { $ref: "#/$defs/requestId" }, method: { $ref: "#/$defs/methodId" }, params: { type: "object", maxProperties: 64 } } }, Yr = Object.prototype.hasOwnProperty, F = bf, we = new RegExp("^[A-Za-z0-9._:-]+$", "u"), ar = new RegExp("^[a-z][a-z0-9]*(?:\\.[a-z][A-Za-z0-9]*)+$", "u");
function ks(e, { instancePath: t = "", parentData: r, parentDataProperty: a, rootData: l = e, dynamicAnchors: u = {} } = {}) {
  let s = null, o = 0;
  const c = ks.evaluated;
  if (c.dynamicProps && (c.props = void 0), c.dynamicItems && (c.items = void 0), e && typeof e == "object" && !Array.isArray(e)) {
    if (e.protocol === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "protocol" }, message: "must have required property 'protocol'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.version === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "version" }, message: "must have required property 'version'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.type === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "type" }, message: "must have required property 'type'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.sessionId === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "sessionId" }, message: "must have required property 'sessionId'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.snapshotId === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "snapshotId" }, message: "must have required property 'snapshotId'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.channelId === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "channelId" }, message: "must have required property 'channelId'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.requestId === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "requestId" }, message: "must have required property 'requestId'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.method === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "method" }, message: "must have required property 'method'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.params === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "params" }, message: "must have required property 'params'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    for (const n in e)
      if (!Yr.call(kf.properties, n)) {
        const i = { instancePath: t, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: n }, message: "must NOT have additional properties" };
        s === null ? s = [i] : s.push(i), o++;
      }
    if (e.protocol !== void 0 && e.protocol !== "webwindows-capability-broker-v1") {
      const n = { instancePath: t + "/protocol", schemaPath: "#/$defs/protocol/const", keyword: "const", params: { allowedValue: "webwindows-capability-broker-v1" }, message: "must be equal to constant" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.version !== void 0 && e.version !== 1) {
      const n = { instancePath: t + "/version", schemaPath: "#/$defs/version/const", keyword: "const", params: { allowedValue: 1 }, message: "must be equal to constant" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.type !== void 0 && e.type !== "request") {
      const n = { instancePath: t + "/type", schemaPath: "#/properties/type/const", keyword: "const", params: { allowedValue: "request" }, message: "must be equal to constant" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.sessionId !== void 0) {
      let n = e.sessionId;
      if (typeof n == "string") {
        if (F(n) > 160) {
          const i = { instancePath: t + "/sessionId", schemaPath: "#/$defs/opaqueId/maxLength", keyword: "maxLength", params: { limit: 160 }, message: "must NOT have more than 160 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (F(n) < 16) {
          const i = { instancePath: t + "/sessionId", schemaPath: "#/$defs/opaqueId/minLength", keyword: "minLength", params: { limit: 16 }, message: "must NOT have fewer than 16 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (!we.test(n)) {
          const i = { instancePath: t + "/sessionId", schemaPath: "#/$defs/opaqueId/pattern", keyword: "pattern", params: { pattern: "^[A-Za-z0-9._:-]+$" }, message: 'must match pattern "^[A-Za-z0-9._:-]+$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/sessionId", schemaPath: "#/$defs/opaqueId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.snapshotId !== void 0) {
      let n = e.snapshotId;
      if (typeof n == "string") {
        if (F(n) > 160) {
          const i = { instancePath: t + "/snapshotId", schemaPath: "#/$defs/opaqueId/maxLength", keyword: "maxLength", params: { limit: 160 }, message: "must NOT have more than 160 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (F(n) < 16) {
          const i = { instancePath: t + "/snapshotId", schemaPath: "#/$defs/opaqueId/minLength", keyword: "minLength", params: { limit: 16 }, message: "must NOT have fewer than 16 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (!we.test(n)) {
          const i = { instancePath: t + "/snapshotId", schemaPath: "#/$defs/opaqueId/pattern", keyword: "pattern", params: { pattern: "^[A-Za-z0-9._:-]+$" }, message: 'must match pattern "^[A-Za-z0-9._:-]+$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/snapshotId", schemaPath: "#/$defs/opaqueId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.channelId !== void 0) {
      let n = e.channelId;
      if (typeof n == "string") {
        if (F(n) > 160) {
          const i = { instancePath: t + "/channelId", schemaPath: "#/$defs/opaqueId/maxLength", keyword: "maxLength", params: { limit: 160 }, message: "must NOT have more than 160 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (F(n) < 16) {
          const i = { instancePath: t + "/channelId", schemaPath: "#/$defs/opaqueId/minLength", keyword: "minLength", params: { limit: 16 }, message: "must NOT have fewer than 16 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (!we.test(n)) {
          const i = { instancePath: t + "/channelId", schemaPath: "#/$defs/opaqueId/pattern", keyword: "pattern", params: { pattern: "^[A-Za-z0-9._:-]+$" }, message: 'must match pattern "^[A-Za-z0-9._:-]+$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/channelId", schemaPath: "#/$defs/opaqueId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.requestId !== void 0) {
      let n = e.requestId;
      if (typeof n == "string") {
        if (F(n) > 128) {
          const i = { instancePath: t + "/requestId", schemaPath: "#/$defs/requestId/maxLength", keyword: "maxLength", params: { limit: 128 }, message: "must NOT have more than 128 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (F(n) < 1) {
          const i = { instancePath: t + "/requestId", schemaPath: "#/$defs/requestId/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (!we.test(n)) {
          const i = { instancePath: t + "/requestId", schemaPath: "#/$defs/requestId/pattern", keyword: "pattern", params: { pattern: "^[A-Za-z0-9._:-]+$" }, message: 'must match pattern "^[A-Za-z0-9._:-]+$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/requestId", schemaPath: "#/$defs/requestId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.method !== void 0) {
      let n = e.method;
      if (typeof n == "string") {
        if (F(n) > 160) {
          const i = { instancePath: t + "/method", schemaPath: "#/$defs/methodId/maxLength", keyword: "maxLength", params: { limit: 160 }, message: "must NOT have more than 160 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (F(n) < 3) {
          const i = { instancePath: t + "/method", schemaPath: "#/$defs/methodId/minLength", keyword: "minLength", params: { limit: 3 }, message: "must NOT have fewer than 3 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (!ar.test(n)) {
          const i = { instancePath: t + "/method", schemaPath: "#/$defs/methodId/pattern", keyword: "pattern", params: { pattern: "^[a-z][a-z0-9]*(?:\\.[a-z][A-Za-z0-9]*)+$" }, message: 'must match pattern "^[a-z][a-z0-9]*(?:\\.[a-z][A-Za-z0-9]*)+$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/method", schemaPath: "#/$defs/methodId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.params !== void 0) {
      let n = e.params;
      if (n && typeof n == "object" && !Array.isArray(n)) {
        if (Object.keys(n).length > 64) {
          const i = { instancePath: t + "/params", schemaPath: "#/properties/params/maxProperties", keyword: "maxProperties", params: { limit: 64 }, message: "must NOT have more than 64 properties" };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/params", schemaPath: "#/properties/params/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
  } else {
    const n = { instancePath: t, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    s === null ? s = [n] : s.push(n), o++;
  }
  return ks.errors = s, o === 0;
}
ks.evaluated = { props: !0, dynamicProps: !1, dynamicItems: !1 };
const Pf = { properties: { protocol: { $ref: "#/$defs/protocol" }, version: { $ref: "#/$defs/version" }, type: { const: "response" }, sessionId: { $ref: "#/$defs/opaqueId" }, snapshotId: { $ref: "#/$defs/opaqueId" }, channelId: { $ref: "#/$defs/opaqueId" }, requestId: { $ref: "#/$defs/requestId" }, method: { $ref: "#/$defs/methodId" }, ok: { const: !0 }, result: {} } };
function Ps(e, { instancePath: t = "", parentData: r, parentDataProperty: a, rootData: l = e, dynamicAnchors: u = {} } = {}) {
  let s = null, o = 0;
  const c = Ps.evaluated;
  if (c.dynamicProps && (c.props = void 0), c.dynamicItems && (c.items = void 0), e && typeof e == "object" && !Array.isArray(e)) {
    if (e.protocol === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "protocol" }, message: "must have required property 'protocol'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.version === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "version" }, message: "must have required property 'version'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.type === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "type" }, message: "must have required property 'type'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.sessionId === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "sessionId" }, message: "must have required property 'sessionId'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.snapshotId === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "snapshotId" }, message: "must have required property 'snapshotId'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.channelId === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "channelId" }, message: "must have required property 'channelId'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.requestId === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "requestId" }, message: "must have required property 'requestId'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.method === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "method" }, message: "must have required property 'method'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.ok === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "ok" }, message: "must have required property 'ok'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.result === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "result" }, message: "must have required property 'result'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    for (const n in e)
      if (!Yr.call(Pf.properties, n)) {
        const i = { instancePath: t, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: n }, message: "must NOT have additional properties" };
        s === null ? s = [i] : s.push(i), o++;
      }
    if (e.protocol !== void 0 && e.protocol !== "webwindows-capability-broker-v1") {
      const n = { instancePath: t + "/protocol", schemaPath: "#/$defs/protocol/const", keyword: "const", params: { allowedValue: "webwindows-capability-broker-v1" }, message: "must be equal to constant" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.version !== void 0 && e.version !== 1) {
      const n = { instancePath: t + "/version", schemaPath: "#/$defs/version/const", keyword: "const", params: { allowedValue: 1 }, message: "must be equal to constant" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.type !== void 0 && e.type !== "response") {
      const n = { instancePath: t + "/type", schemaPath: "#/properties/type/const", keyword: "const", params: { allowedValue: "response" }, message: "must be equal to constant" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.sessionId !== void 0) {
      let n = e.sessionId;
      if (typeof n == "string") {
        if (F(n) > 160) {
          const i = { instancePath: t + "/sessionId", schemaPath: "#/$defs/opaqueId/maxLength", keyword: "maxLength", params: { limit: 160 }, message: "must NOT have more than 160 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (F(n) < 16) {
          const i = { instancePath: t + "/sessionId", schemaPath: "#/$defs/opaqueId/minLength", keyword: "minLength", params: { limit: 16 }, message: "must NOT have fewer than 16 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (!we.test(n)) {
          const i = { instancePath: t + "/sessionId", schemaPath: "#/$defs/opaqueId/pattern", keyword: "pattern", params: { pattern: "^[A-Za-z0-9._:-]+$" }, message: 'must match pattern "^[A-Za-z0-9._:-]+$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/sessionId", schemaPath: "#/$defs/opaqueId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.snapshotId !== void 0) {
      let n = e.snapshotId;
      if (typeof n == "string") {
        if (F(n) > 160) {
          const i = { instancePath: t + "/snapshotId", schemaPath: "#/$defs/opaqueId/maxLength", keyword: "maxLength", params: { limit: 160 }, message: "must NOT have more than 160 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (F(n) < 16) {
          const i = { instancePath: t + "/snapshotId", schemaPath: "#/$defs/opaqueId/minLength", keyword: "minLength", params: { limit: 16 }, message: "must NOT have fewer than 16 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (!we.test(n)) {
          const i = { instancePath: t + "/snapshotId", schemaPath: "#/$defs/opaqueId/pattern", keyword: "pattern", params: { pattern: "^[A-Za-z0-9._:-]+$" }, message: 'must match pattern "^[A-Za-z0-9._:-]+$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/snapshotId", schemaPath: "#/$defs/opaqueId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.channelId !== void 0) {
      let n = e.channelId;
      if (typeof n == "string") {
        if (F(n) > 160) {
          const i = { instancePath: t + "/channelId", schemaPath: "#/$defs/opaqueId/maxLength", keyword: "maxLength", params: { limit: 160 }, message: "must NOT have more than 160 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (F(n) < 16) {
          const i = { instancePath: t + "/channelId", schemaPath: "#/$defs/opaqueId/minLength", keyword: "minLength", params: { limit: 16 }, message: "must NOT have fewer than 16 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (!we.test(n)) {
          const i = { instancePath: t + "/channelId", schemaPath: "#/$defs/opaqueId/pattern", keyword: "pattern", params: { pattern: "^[A-Za-z0-9._:-]+$" }, message: 'must match pattern "^[A-Za-z0-9._:-]+$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/channelId", schemaPath: "#/$defs/opaqueId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.requestId !== void 0) {
      let n = e.requestId;
      if (typeof n == "string") {
        if (F(n) > 128) {
          const i = { instancePath: t + "/requestId", schemaPath: "#/$defs/requestId/maxLength", keyword: "maxLength", params: { limit: 128 }, message: "must NOT have more than 128 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (F(n) < 1) {
          const i = { instancePath: t + "/requestId", schemaPath: "#/$defs/requestId/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (!we.test(n)) {
          const i = { instancePath: t + "/requestId", schemaPath: "#/$defs/requestId/pattern", keyword: "pattern", params: { pattern: "^[A-Za-z0-9._:-]+$" }, message: 'must match pattern "^[A-Za-z0-9._:-]+$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/requestId", schemaPath: "#/$defs/requestId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.method !== void 0) {
      let n = e.method;
      if (typeof n == "string") {
        if (F(n) > 160) {
          const i = { instancePath: t + "/method", schemaPath: "#/$defs/methodId/maxLength", keyword: "maxLength", params: { limit: 160 }, message: "must NOT have more than 160 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (F(n) < 3) {
          const i = { instancePath: t + "/method", schemaPath: "#/$defs/methodId/minLength", keyword: "minLength", params: { limit: 3 }, message: "must NOT have fewer than 3 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (!ar.test(n)) {
          const i = { instancePath: t + "/method", schemaPath: "#/$defs/methodId/pattern", keyword: "pattern", params: { pattern: "^[a-z][a-z0-9]*(?:\\.[a-z][A-Za-z0-9]*)+$" }, message: 'must match pattern "^[a-z][a-z0-9]*(?:\\.[a-z][A-Za-z0-9]*)+$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/method", schemaPath: "#/$defs/methodId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.ok !== void 0 && e.ok !== !0) {
      const n = { instancePath: t + "/ok", schemaPath: "#/properties/ok/const", keyword: "const", params: { allowedValue: !0 }, message: "must be equal to constant" };
      s === null ? s = [n] : s.push(n), o++;
    }
  } else {
    const n = { instancePath: t, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    s === null ? s = [n] : s.push(n), o++;
  }
  return Ps.errors = s, o === 0;
}
Ps.evaluated = { props: !0, dynamicProps: !1, dynamicItems: !1 };
const $f = { properties: { protocol: { $ref: "#/$defs/protocol" }, version: { $ref: "#/$defs/version" }, type: { const: "response" }, sessionId: { $ref: "#/$defs/opaqueId" }, snapshotId: { $ref: "#/$defs/opaqueId" }, channelId: { $ref: "#/$defs/opaqueId" }, requestId: { $ref: "#/$defs/requestId" }, method: { $ref: "#/$defs/methodId" }, ok: { const: !1 }, error: { $ref: "#/$defs/publicError" } } }, If = new RegExp("^[a-z]+(?:-[a-z]+)*$", "u");
function $s(e, { instancePath: t = "", parentData: r, parentDataProperty: a, rootData: l = e, dynamicAnchors: u = {} } = {}) {
  let s = null, o = 0;
  const c = $s.evaluated;
  if (c.dynamicProps && (c.props = void 0), c.dynamicItems && (c.items = void 0), e && typeof e == "object" && !Array.isArray(e)) {
    if (e.protocol === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "protocol" }, message: "must have required property 'protocol'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.version === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "version" }, message: "must have required property 'version'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.type === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "type" }, message: "must have required property 'type'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.sessionId === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "sessionId" }, message: "must have required property 'sessionId'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.snapshotId === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "snapshotId" }, message: "must have required property 'snapshotId'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.channelId === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "channelId" }, message: "must have required property 'channelId'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.requestId === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "requestId" }, message: "must have required property 'requestId'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.method === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "method" }, message: "must have required property 'method'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.ok === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "ok" }, message: "must have required property 'ok'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.error === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "error" }, message: "must have required property 'error'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    for (const n in e)
      if (!Yr.call($f.properties, n)) {
        const i = { instancePath: t, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: n }, message: "must NOT have additional properties" };
        s === null ? s = [i] : s.push(i), o++;
      }
    if (e.protocol !== void 0 && e.protocol !== "webwindows-capability-broker-v1") {
      const n = { instancePath: t + "/protocol", schemaPath: "#/$defs/protocol/const", keyword: "const", params: { allowedValue: "webwindows-capability-broker-v1" }, message: "must be equal to constant" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.version !== void 0 && e.version !== 1) {
      const n = { instancePath: t + "/version", schemaPath: "#/$defs/version/const", keyword: "const", params: { allowedValue: 1 }, message: "must be equal to constant" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.type !== void 0 && e.type !== "response") {
      const n = { instancePath: t + "/type", schemaPath: "#/properties/type/const", keyword: "const", params: { allowedValue: "response" }, message: "must be equal to constant" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.sessionId !== void 0) {
      let n = e.sessionId;
      if (typeof n == "string") {
        if (F(n) > 160) {
          const i = { instancePath: t + "/sessionId", schemaPath: "#/$defs/opaqueId/maxLength", keyword: "maxLength", params: { limit: 160 }, message: "must NOT have more than 160 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (F(n) < 16) {
          const i = { instancePath: t + "/sessionId", schemaPath: "#/$defs/opaqueId/minLength", keyword: "minLength", params: { limit: 16 }, message: "must NOT have fewer than 16 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (!we.test(n)) {
          const i = { instancePath: t + "/sessionId", schemaPath: "#/$defs/opaqueId/pattern", keyword: "pattern", params: { pattern: "^[A-Za-z0-9._:-]+$" }, message: 'must match pattern "^[A-Za-z0-9._:-]+$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/sessionId", schemaPath: "#/$defs/opaqueId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.snapshotId !== void 0) {
      let n = e.snapshotId;
      if (typeof n == "string") {
        if (F(n) > 160) {
          const i = { instancePath: t + "/snapshotId", schemaPath: "#/$defs/opaqueId/maxLength", keyword: "maxLength", params: { limit: 160 }, message: "must NOT have more than 160 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (F(n) < 16) {
          const i = { instancePath: t + "/snapshotId", schemaPath: "#/$defs/opaqueId/minLength", keyword: "minLength", params: { limit: 16 }, message: "must NOT have fewer than 16 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (!we.test(n)) {
          const i = { instancePath: t + "/snapshotId", schemaPath: "#/$defs/opaqueId/pattern", keyword: "pattern", params: { pattern: "^[A-Za-z0-9._:-]+$" }, message: 'must match pattern "^[A-Za-z0-9._:-]+$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/snapshotId", schemaPath: "#/$defs/opaqueId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.channelId !== void 0) {
      let n = e.channelId;
      if (typeof n == "string") {
        if (F(n) > 160) {
          const i = { instancePath: t + "/channelId", schemaPath: "#/$defs/opaqueId/maxLength", keyword: "maxLength", params: { limit: 160 }, message: "must NOT have more than 160 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (F(n) < 16) {
          const i = { instancePath: t + "/channelId", schemaPath: "#/$defs/opaqueId/minLength", keyword: "minLength", params: { limit: 16 }, message: "must NOT have fewer than 16 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (!we.test(n)) {
          const i = { instancePath: t + "/channelId", schemaPath: "#/$defs/opaqueId/pattern", keyword: "pattern", params: { pattern: "^[A-Za-z0-9._:-]+$" }, message: 'must match pattern "^[A-Za-z0-9._:-]+$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/channelId", schemaPath: "#/$defs/opaqueId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.requestId !== void 0) {
      let n = e.requestId;
      if (typeof n == "string") {
        if (F(n) > 128) {
          const i = { instancePath: t + "/requestId", schemaPath: "#/$defs/requestId/maxLength", keyword: "maxLength", params: { limit: 128 }, message: "must NOT have more than 128 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (F(n) < 1) {
          const i = { instancePath: t + "/requestId", schemaPath: "#/$defs/requestId/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (!we.test(n)) {
          const i = { instancePath: t + "/requestId", schemaPath: "#/$defs/requestId/pattern", keyword: "pattern", params: { pattern: "^[A-Za-z0-9._:-]+$" }, message: 'must match pattern "^[A-Za-z0-9._:-]+$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/requestId", schemaPath: "#/$defs/requestId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.method !== void 0) {
      let n = e.method;
      if (typeof n == "string") {
        if (F(n) > 160) {
          const i = { instancePath: t + "/method", schemaPath: "#/$defs/methodId/maxLength", keyword: "maxLength", params: { limit: 160 }, message: "must NOT have more than 160 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (F(n) < 3) {
          const i = { instancePath: t + "/method", schemaPath: "#/$defs/methodId/minLength", keyword: "minLength", params: { limit: 3 }, message: "must NOT have fewer than 3 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (!ar.test(n)) {
          const i = { instancePath: t + "/method", schemaPath: "#/$defs/methodId/pattern", keyword: "pattern", params: { pattern: "^[a-z][a-z0-9]*(?:\\.[a-z][A-Za-z0-9]*)+$" }, message: 'must match pattern "^[a-z][a-z0-9]*(?:\\.[a-z][A-Za-z0-9]*)+$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/method", schemaPath: "#/$defs/methodId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.ok !== void 0 && e.ok !== !1) {
      const n = { instancePath: t + "/ok", schemaPath: "#/properties/ok/const", keyword: "const", params: { allowedValue: !1 }, message: "must be equal to constant" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.error !== void 0) {
      let n = e.error;
      if (n && typeof n == "object" && !Array.isArray(n)) {
        if (n.code === void 0) {
          const i = { instancePath: t + "/error", schemaPath: "#/$defs/publicError/required", keyword: "required", params: { missingProperty: "code" }, message: "must have required property 'code'" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.message === void 0) {
          const i = { instancePath: t + "/error", schemaPath: "#/$defs/publicError/required", keyword: "required", params: { missingProperty: "message" }, message: "must have required property 'message'" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n.retryable === void 0) {
          const i = { instancePath: t + "/error", schemaPath: "#/$defs/publicError/required", keyword: "required", params: { missingProperty: "retryable" }, message: "must have required property 'retryable'" };
          s === null ? s = [i] : s.push(i), o++;
        }
        for (const i in n)
          if (!(i === "code" || i === "message" || i === "retryable")) {
            const d = { instancePath: t + "/error", schemaPath: "#/$defs/publicError/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: i }, message: "must NOT have additional properties" };
            s === null ? s = [d] : s.push(d), o++;
          }
        if (n.code !== void 0) {
          let i = n.code;
          if (typeof i == "string") {
            if (F(i) > 64) {
              const d = { instancePath: t + "/error/code", schemaPath: "#/$defs/publicError/properties/code/maxLength", keyword: "maxLength", params: { limit: 64 }, message: "must NOT have more than 64 characters" };
              s === null ? s = [d] : s.push(d), o++;
            }
            if (!If.test(i)) {
              const d = { instancePath: t + "/error/code", schemaPath: "#/$defs/publicError/properties/code/pattern", keyword: "pattern", params: { pattern: "^[a-z]+(?:-[a-z]+)*$" }, message: 'must match pattern "^[a-z]+(?:-[a-z]+)*$"' };
              s === null ? s = [d] : s.push(d), o++;
            }
          } else {
            const d = { instancePath: t + "/error/code", schemaPath: "#/$defs/publicError/properties/code/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            s === null ? s = [d] : s.push(d), o++;
          }
        }
        if (n.message !== void 0) {
          let i = n.message;
          if (typeof i == "string") {
            if (F(i) > 240) {
              const d = { instancePath: t + "/error/message", schemaPath: "#/$defs/publicError/properties/message/maxLength", keyword: "maxLength", params: { limit: 240 }, message: "must NOT have more than 240 characters" };
              s === null ? s = [d] : s.push(d), o++;
            }
            if (F(i) < 1) {
              const d = { instancePath: t + "/error/message", schemaPath: "#/$defs/publicError/properties/message/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
              s === null ? s = [d] : s.push(d), o++;
            }
          } else {
            const d = { instancePath: t + "/error/message", schemaPath: "#/$defs/publicError/properties/message/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            s === null ? s = [d] : s.push(d), o++;
          }
        }
        if (n.retryable !== void 0 && typeof n.retryable != "boolean") {
          const i = { instancePath: t + "/error/retryable", schemaPath: "#/$defs/publicError/properties/retryable/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/error", schemaPath: "#/$defs/publicError/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
  } else {
    const n = { instancePath: t, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    s === null ? s = [n] : s.push(n), o++;
  }
  return $s.errors = s, o === 0;
}
$s.evaluated = { props: !0, dynamicProps: !1, dynamicItems: !1 };
function ts(e, { instancePath: t = "", parentData: r, parentDataProperty: a, rootData: l = e, dynamicAnchors: u = {} } = {}) {
  let s = null, o = 0;
  const c = ts.evaluated;
  c.dynamicProps && (c.props = void 0), c.dynamicItems && (c.items = void 0);
  const n = o;
  let i = !1, d = null;
  const y = o;
  Ps(e, { instancePath: t, parentData: r, parentDataProperty: a, rootData: l, dynamicAnchors: u }) || (s = s === null ? Ps.errors : s.concat(Ps.errors), o = s.length);
  var k = y === o;
  if (k) {
    i = !0, d = 0;
    var m = !0;
  }
  const h = o;
  $s(e, { instancePath: t, parentData: r, parentDataProperty: a, rootData: l, dynamicAnchors: u }) || (s = s === null ? $s.errors : s.concat($s.errors), o = s.length);
  var k = h === o;
  if (k && i ? (i = !1, d = [d, 1]) : k && (i = !0, d = 1, m !== !0 && (m = !0)), i)
    o = n, s !== null && (n ? s.length = n : s = null);
  else {
    const E = { instancePath: t, schemaPath: "#/oneOf", keyword: "oneOf", params: { passingSchemas: d }, message: "must match exactly one schema in oneOf" };
    s === null ? s = [E] : s.push(E), o++;
  }
  return ts.errors = s, c.props = m, o === 0;
}
ts.evaluated = { dynamicProps: !0, dynamicItems: !1 };
function Is(e, { instancePath: t = "", parentData: r, parentDataProperty: a, rootData: l = e, dynamicAnchors: u = {} } = {}) {
  let s = null, o = 0;
  const c = Is.evaluated;
  if (c.dynamicProps && (c.props = void 0), c.dynamicItems && (c.items = void 0), e && typeof e == "object" && !Array.isArray(e)) {
    if (e.protocol === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "protocol" }, message: "must have required property 'protocol'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.version === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "version" }, message: "must have required property 'version'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.type === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "type" }, message: "must have required property 'type'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.sessionId === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "sessionId" }, message: "must have required property 'sessionId'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.snapshotId === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "snapshotId" }, message: "must have required property 'snapshotId'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.channelId === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "channelId" }, message: "must have required property 'channelId'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.requestId === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "requestId" }, message: "must have required property 'requestId'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.method === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "method" }, message: "must have required property 'method'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    for (const n in e)
      if (!(n === "protocol" || n === "version" || n === "type" || n === "sessionId" || n === "snapshotId" || n === "channelId" || n === "requestId" || n === "method")) {
        const i = { instancePath: t, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: n }, message: "must NOT have additional properties" };
        s === null ? s = [i] : s.push(i), o++;
      }
    if (e.protocol !== void 0 && e.protocol !== "webwindows-capability-broker-v1") {
      const n = { instancePath: t + "/protocol", schemaPath: "#/$defs/protocol/const", keyword: "const", params: { allowedValue: "webwindows-capability-broker-v1" }, message: "must be equal to constant" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.version !== void 0 && e.version !== 1) {
      const n = { instancePath: t + "/version", schemaPath: "#/$defs/version/const", keyword: "const", params: { allowedValue: 1 }, message: "must be equal to constant" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.type !== void 0 && e.type !== "cancel") {
      const n = { instancePath: t + "/type", schemaPath: "#/properties/type/const", keyword: "const", params: { allowedValue: "cancel" }, message: "must be equal to constant" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.sessionId !== void 0) {
      let n = e.sessionId;
      if (typeof n == "string") {
        if (F(n) > 160) {
          const i = { instancePath: t + "/sessionId", schemaPath: "#/$defs/opaqueId/maxLength", keyword: "maxLength", params: { limit: 160 }, message: "must NOT have more than 160 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (F(n) < 16) {
          const i = { instancePath: t + "/sessionId", schemaPath: "#/$defs/opaqueId/minLength", keyword: "minLength", params: { limit: 16 }, message: "must NOT have fewer than 16 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (!we.test(n)) {
          const i = { instancePath: t + "/sessionId", schemaPath: "#/$defs/opaqueId/pattern", keyword: "pattern", params: { pattern: "^[A-Za-z0-9._:-]+$" }, message: 'must match pattern "^[A-Za-z0-9._:-]+$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/sessionId", schemaPath: "#/$defs/opaqueId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.snapshotId !== void 0) {
      let n = e.snapshotId;
      if (typeof n == "string") {
        if (F(n) > 160) {
          const i = { instancePath: t + "/snapshotId", schemaPath: "#/$defs/opaqueId/maxLength", keyword: "maxLength", params: { limit: 160 }, message: "must NOT have more than 160 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (F(n) < 16) {
          const i = { instancePath: t + "/snapshotId", schemaPath: "#/$defs/opaqueId/minLength", keyword: "minLength", params: { limit: 16 }, message: "must NOT have fewer than 16 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (!we.test(n)) {
          const i = { instancePath: t + "/snapshotId", schemaPath: "#/$defs/opaqueId/pattern", keyword: "pattern", params: { pattern: "^[A-Za-z0-9._:-]+$" }, message: 'must match pattern "^[A-Za-z0-9._:-]+$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/snapshotId", schemaPath: "#/$defs/opaqueId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.channelId !== void 0) {
      let n = e.channelId;
      if (typeof n == "string") {
        if (F(n) > 160) {
          const i = { instancePath: t + "/channelId", schemaPath: "#/$defs/opaqueId/maxLength", keyword: "maxLength", params: { limit: 160 }, message: "must NOT have more than 160 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (F(n) < 16) {
          const i = { instancePath: t + "/channelId", schemaPath: "#/$defs/opaqueId/minLength", keyword: "minLength", params: { limit: 16 }, message: "must NOT have fewer than 16 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (!we.test(n)) {
          const i = { instancePath: t + "/channelId", schemaPath: "#/$defs/opaqueId/pattern", keyword: "pattern", params: { pattern: "^[A-Za-z0-9._:-]+$" }, message: 'must match pattern "^[A-Za-z0-9._:-]+$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/channelId", schemaPath: "#/$defs/opaqueId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.requestId !== void 0) {
      let n = e.requestId;
      if (typeof n == "string") {
        if (F(n) > 128) {
          const i = { instancePath: t + "/requestId", schemaPath: "#/$defs/requestId/maxLength", keyword: "maxLength", params: { limit: 128 }, message: "must NOT have more than 128 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (F(n) < 1) {
          const i = { instancePath: t + "/requestId", schemaPath: "#/$defs/requestId/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (!we.test(n)) {
          const i = { instancePath: t + "/requestId", schemaPath: "#/$defs/requestId/pattern", keyword: "pattern", params: { pattern: "^[A-Za-z0-9._:-]+$" }, message: 'must match pattern "^[A-Za-z0-9._:-]+$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/requestId", schemaPath: "#/$defs/requestId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.method !== void 0) {
      let n = e.method;
      if (typeof n == "string") {
        if (F(n) > 160) {
          const i = { instancePath: t + "/method", schemaPath: "#/$defs/methodId/maxLength", keyword: "maxLength", params: { limit: 160 }, message: "must NOT have more than 160 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (F(n) < 3) {
          const i = { instancePath: t + "/method", schemaPath: "#/$defs/methodId/minLength", keyword: "minLength", params: { limit: 3 }, message: "must NOT have fewer than 3 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (!ar.test(n)) {
          const i = { instancePath: t + "/method", schemaPath: "#/$defs/methodId/pattern", keyword: "pattern", params: { pattern: "^[a-z][a-z0-9]*(?:\\.[a-z][A-Za-z0-9]*)+$" }, message: 'must match pattern "^[a-z][a-z0-9]*(?:\\.[a-z][A-Za-z0-9]*)+$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/method", schemaPath: "#/$defs/methodId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
  } else {
    const n = { instancePath: t, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    s === null ? s = [n] : s.push(n), o++;
  }
  return Is.errors = s, o === 0;
}
Is.evaluated = { props: !0, dynamicProps: !1, dynamicItems: !1 };
const eo = { properties: { protocol: { $ref: "#/$defs/protocol" }, version: { $ref: "#/$defs/version" }, type: { const: "event" }, sessionId: { $ref: "#/$defs/opaqueId" }, snapshotId: { $ref: "#/$defs/opaqueId" }, channelId: { $ref: "#/$defs/opaqueId" }, requestId: { $ref: "#/$defs/requestId" }, method: { $ref: "#/$defs/methodId" }, event: { enum: ["snapshot.update", "capability.change"] }, detail: { type: "object", maxProperties: 64 } } };
function Ss(e, { instancePath: t = "", parentData: r, parentDataProperty: a, rootData: l = e, dynamicAnchors: u = {} } = {}) {
  let s = null, o = 0;
  const c = Ss.evaluated;
  if (c.dynamicProps && (c.props = void 0), c.dynamicItems && (c.items = void 0), e && typeof e == "object" && !Array.isArray(e)) {
    if (e.protocol === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "protocol" }, message: "must have required property 'protocol'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.version === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "version" }, message: "must have required property 'version'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.type === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "type" }, message: "must have required property 'type'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.sessionId === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "sessionId" }, message: "must have required property 'sessionId'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.snapshotId === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "snapshotId" }, message: "must have required property 'snapshotId'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.channelId === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "channelId" }, message: "must have required property 'channelId'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.requestId === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "requestId" }, message: "must have required property 'requestId'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.method === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "method" }, message: "must have required property 'method'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.event === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "event" }, message: "must have required property 'event'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.detail === void 0) {
      const n = { instancePath: t, schemaPath: "#/required", keyword: "required", params: { missingProperty: "detail" }, message: "must have required property 'detail'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    for (const n in e)
      if (!Yr.call(eo.properties, n)) {
        const i = { instancePath: t, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: n }, message: "must NOT have additional properties" };
        s === null ? s = [i] : s.push(i), o++;
      }
    if (e.protocol !== void 0 && e.protocol !== "webwindows-capability-broker-v1") {
      const n = { instancePath: t + "/protocol", schemaPath: "#/$defs/protocol/const", keyword: "const", params: { allowedValue: "webwindows-capability-broker-v1" }, message: "must be equal to constant" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.version !== void 0 && e.version !== 1) {
      const n = { instancePath: t + "/version", schemaPath: "#/$defs/version/const", keyword: "const", params: { allowedValue: 1 }, message: "must be equal to constant" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.type !== void 0 && e.type !== "event") {
      const n = { instancePath: t + "/type", schemaPath: "#/properties/type/const", keyword: "const", params: { allowedValue: "event" }, message: "must be equal to constant" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.sessionId !== void 0) {
      let n = e.sessionId;
      if (typeof n == "string") {
        if (F(n) > 160) {
          const i = { instancePath: t + "/sessionId", schemaPath: "#/$defs/opaqueId/maxLength", keyword: "maxLength", params: { limit: 160 }, message: "must NOT have more than 160 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (F(n) < 16) {
          const i = { instancePath: t + "/sessionId", schemaPath: "#/$defs/opaqueId/minLength", keyword: "minLength", params: { limit: 16 }, message: "must NOT have fewer than 16 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (!we.test(n)) {
          const i = { instancePath: t + "/sessionId", schemaPath: "#/$defs/opaqueId/pattern", keyword: "pattern", params: { pattern: "^[A-Za-z0-9._:-]+$" }, message: 'must match pattern "^[A-Za-z0-9._:-]+$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/sessionId", schemaPath: "#/$defs/opaqueId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.snapshotId !== void 0) {
      let n = e.snapshotId;
      if (typeof n == "string") {
        if (F(n) > 160) {
          const i = { instancePath: t + "/snapshotId", schemaPath: "#/$defs/opaqueId/maxLength", keyword: "maxLength", params: { limit: 160 }, message: "must NOT have more than 160 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (F(n) < 16) {
          const i = { instancePath: t + "/snapshotId", schemaPath: "#/$defs/opaqueId/minLength", keyword: "minLength", params: { limit: 16 }, message: "must NOT have fewer than 16 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (!we.test(n)) {
          const i = { instancePath: t + "/snapshotId", schemaPath: "#/$defs/opaqueId/pattern", keyword: "pattern", params: { pattern: "^[A-Za-z0-9._:-]+$" }, message: 'must match pattern "^[A-Za-z0-9._:-]+$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/snapshotId", schemaPath: "#/$defs/opaqueId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.channelId !== void 0) {
      let n = e.channelId;
      if (typeof n == "string") {
        if (F(n) > 160) {
          const i = { instancePath: t + "/channelId", schemaPath: "#/$defs/opaqueId/maxLength", keyword: "maxLength", params: { limit: 160 }, message: "must NOT have more than 160 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (F(n) < 16) {
          const i = { instancePath: t + "/channelId", schemaPath: "#/$defs/opaqueId/minLength", keyword: "minLength", params: { limit: 16 }, message: "must NOT have fewer than 16 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (!we.test(n)) {
          const i = { instancePath: t + "/channelId", schemaPath: "#/$defs/opaqueId/pattern", keyword: "pattern", params: { pattern: "^[A-Za-z0-9._:-]+$" }, message: 'must match pattern "^[A-Za-z0-9._:-]+$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/channelId", schemaPath: "#/$defs/opaqueId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.requestId !== void 0) {
      let n = e.requestId;
      if (typeof n == "string") {
        if (F(n) > 128) {
          const i = { instancePath: t + "/requestId", schemaPath: "#/$defs/requestId/maxLength", keyword: "maxLength", params: { limit: 128 }, message: "must NOT have more than 128 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (F(n) < 1) {
          const i = { instancePath: t + "/requestId", schemaPath: "#/$defs/requestId/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (!we.test(n)) {
          const i = { instancePath: t + "/requestId", schemaPath: "#/$defs/requestId/pattern", keyword: "pattern", params: { pattern: "^[A-Za-z0-9._:-]+$" }, message: 'must match pattern "^[A-Za-z0-9._:-]+$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/requestId", schemaPath: "#/$defs/requestId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.method !== void 0) {
      let n = e.method;
      if (typeof n == "string") {
        if (F(n) > 160) {
          const i = { instancePath: t + "/method", schemaPath: "#/$defs/methodId/maxLength", keyword: "maxLength", params: { limit: 160 }, message: "must NOT have more than 160 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (F(n) < 3) {
          const i = { instancePath: t + "/method", schemaPath: "#/$defs/methodId/minLength", keyword: "minLength", params: { limit: 3 }, message: "must NOT have fewer than 3 characters" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (!ar.test(n)) {
          const i = { instancePath: t + "/method", schemaPath: "#/$defs/methodId/pattern", keyword: "pattern", params: { pattern: "^[a-z][a-z0-9]*(?:\\.[a-z][A-Za-z0-9]*)+$" }, message: 'must match pattern "^[a-z][a-z0-9]*(?:\\.[a-z][A-Za-z0-9]*)+$"' };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/method", schemaPath: "#/$defs/methodId/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.event !== void 0) {
      let n = e.event;
      if (!(n === "snapshot.update" || n === "capability.change")) {
        const i = { instancePath: t + "/event", schemaPath: "#/properties/event/enum", keyword: "enum", params: { allowedValues: eo.properties.event.enum }, message: "must be equal to one of the allowed values" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.detail !== void 0) {
      let n = e.detail;
      if (n && typeof n == "object" && !Array.isArray(n)) {
        if (Object.keys(n).length > 64) {
          const i = { instancePath: t + "/detail", schemaPath: "#/properties/detail/maxProperties", keyword: "maxProperties", params: { limit: 64 }, message: "must NOT have more than 64 properties" };
          s === null ? s = [i] : s.push(i), o++;
        }
      } else {
        const i = { instancePath: t + "/detail", schemaPath: "#/properties/detail/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
  } else {
    const n = { instancePath: t, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    s === null ? s = [n] : s.push(n), o++;
  }
  return Ss.errors = s, o === 0;
}
Ss.evaluated = { props: !0, dynamicProps: !1, dynamicItems: !1 };
function Lr(e, { instancePath: t = "", parentData: r, parentDataProperty: a, rootData: l = e, dynamicAnchors: u = {} } = {}) {
  let s = null, o = 0;
  const c = Lr.evaluated;
  c.dynamicProps && (c.props = void 0), c.dynamicItems && (c.items = void 0);
  const n = o;
  let i = !1, d = null;
  const y = o;
  ks(e, { instancePath: t, parentData: r, parentDataProperty: a, rootData: l, dynamicAnchors: u }) || (s = s === null ? ks.errors : s.concat(ks.errors), o = s.length);
  var E = y === o;
  if (E) {
    i = !0, d = 0;
    var m = !0;
  }
  const h = o;
  if (!ts(e, { instancePath: t, parentData: r, parentDataProperty: a, rootData: l, dynamicAnchors: u }))
    s = s === null ? ts.errors : s.concat(ts.errors), o = s.length;
  else
    var k = ts.evaluated.props;
  var E = h === o;
  if (E && i)
    i = !1, d = [d, 1];
  else {
    E && (i = !0, d = 1, m !== !0 && k !== void 0 && (k === !0 ? m = !0 : (m = m || {}, Object.assign(m, k))));
    const $ = o;
    Is(e, { instancePath: t, parentData: r, parentDataProperty: a, rootData: l, dynamicAnchors: u }) || (s = s === null ? Is.errors : s.concat(Is.errors), o = s.length);
    var E = $ === o;
    if (E && i)
      i = !1, d = [d, 2];
    else {
      E && (i = !0, d = 2, m !== !0 && (m = !0));
      const O = o;
      Ss(e, { instancePath: t, parentData: r, parentDataProperty: a, rootData: l, dynamicAnchors: u }) || (s = s === null ? Ss.errors : s.concat(Ss.errors), o = s.length);
      var E = O === o;
      E && i ? (i = !1, d = [d, 3]) : E && (i = !0, d = 3, m !== !0 && (m = !0));
    }
  }
  if (i)
    o = n, s !== null && (n ? s.length = n : s = null);
  else {
    const $ = { instancePath: t, schemaPath: "#/oneOf", keyword: "oneOf", params: { passingSchemas: d }, message: "must match exactly one schema in oneOf" };
    s === null ? s = [$] : s.push($), o++;
  }
  return Lr.errors = s, c.props = m, o === 0;
}
Lr.evaluated = { dynamicProps: !0, dynamicItems: !1 };
const Sf = Dr;
function Dr(e, { instancePath: t = "", parentData: r, parentDataProperty: a, rootData: l = e, dynamicAnchors: u = {} } = {}) {
  let s = null, o = 0;
  const c = Dr.evaluated;
  if (c.dynamicProps && (c.props = void 0), c.dynamicItems && (c.items = void 0), e && typeof e == "object" && !Array.isArray(e)) {
    if (Object.keys(e).length > 0) {
      const n = { instancePath: t, schemaPath: "#/maxProperties", keyword: "maxProperties", params: { limit: 0 }, message: "must NOT have more than 0 properties" };
      s === null ? s = [n] : s.push(n), o++;
    }
    for (const n in e) {
      const i = { instancePath: t, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: n }, message: "must NOT have additional properties" };
      s === null ? s = [i] : s.push(i), o++;
    }
  } else {
    const n = { instancePath: t, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    s === null ? s = [n] : s.push(n), o++;
  }
  return Dr.errors = s, o === 0;
}
Dr.evaluated = { props: !0, dynamicProps: !1, dynamicItems: !1 };
const qf = zr, Ns = { properties: { present: { type: ["boolean", "null"] }, level: { type: ["number", "null"] }, charging: { type: ["boolean", "null"] }, connected: { type: ["boolean", "null"] }, source: { enum: ["browser", "runtime", "unsupported"] } } };
function zr(e, { instancePath: t = "", parentData: r, parentDataProperty: a, rootData: l = e, dynamicAnchors: u = {} } = {}) {
  let s = null, o = 0;
  const c = zr.evaluated;
  if (c.dynamicProps && (c.props = void 0), c.dynamicItems && (c.items = void 0), e && typeof e == "object" && !Array.isArray(e)) {
    if (e.supported === void 0) {
      const n = { instancePath: t, schemaPath: "#/$defs/sanitizedBatteryState/required", keyword: "required", params: { missingProperty: "supported" }, message: "must have required property 'supported'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.present === void 0) {
      const n = { instancePath: t, schemaPath: "#/$defs/sanitizedBatteryState/required", keyword: "required", params: { missingProperty: "present" }, message: "must have required property 'present'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.level === void 0) {
      const n = { instancePath: t, schemaPath: "#/$defs/sanitizedBatteryState/required", keyword: "required", params: { missingProperty: "level" }, message: "must have required property 'level'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.charging === void 0) {
      const n = { instancePath: t, schemaPath: "#/$defs/sanitizedBatteryState/required", keyword: "required", params: { missingProperty: "charging" }, message: "must have required property 'charging'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.connected === void 0) {
      const n = { instancePath: t, schemaPath: "#/$defs/sanitizedBatteryState/required", keyword: "required", params: { missingProperty: "connected" }, message: "must have required property 'connected'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.source === void 0) {
      const n = { instancePath: t, schemaPath: "#/$defs/sanitizedBatteryState/required", keyword: "required", params: { missingProperty: "source" }, message: "must have required property 'source'" };
      s === null ? s = [n] : s.push(n), o++;
    }
    for (const n in e)
      if (!(n === "supported" || n === "present" || n === "level" || n === "charging" || n === "connected" || n === "source")) {
        const i = { instancePath: t, schemaPath: "#/$defs/sanitizedBatteryState/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: n }, message: "must NOT have additional properties" };
        s === null ? s = [i] : s.push(i), o++;
      }
    if (e.supported !== void 0 && typeof e.supported != "boolean") {
      const n = { instancePath: t + "/supported", schemaPath: "#/$defs/sanitizedBatteryState/properties/supported/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
      s === null ? s = [n] : s.push(n), o++;
    }
    if (e.present !== void 0) {
      let n = e.present;
      if (typeof n != "boolean" && n !== null) {
        const i = { instancePath: t + "/present", schemaPath: "#/$defs/sanitizedBatteryState/properties/present/type", keyword: "type", params: { type: Ns.properties.present.type }, message: "must be boolean,null" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.level !== void 0) {
      let n = e.level;
      if (typeof n != "number" && n !== null) {
        const i = { instancePath: t + "/level", schemaPath: "#/$defs/sanitizedBatteryState/properties/level/type", keyword: "type", params: { type: Ns.properties.level.type }, message: "must be number,null" };
        s === null ? s = [i] : s.push(i), o++;
      }
      if (typeof n == "number") {
        if (n > 1 || isNaN(n)) {
          const i = { instancePath: t + "/level", schemaPath: "#/$defs/sanitizedBatteryState/properties/level/maximum", keyword: "maximum", params: { comparison: "<=", limit: 1 }, message: "must be <= 1" };
          s === null ? s = [i] : s.push(i), o++;
        }
        if (n < 0 || isNaN(n)) {
          const i = { instancePath: t + "/level", schemaPath: "#/$defs/sanitizedBatteryState/properties/level/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
          s === null ? s = [i] : s.push(i), o++;
        }
      }
    }
    if (e.charging !== void 0) {
      let n = e.charging;
      if (typeof n != "boolean" && n !== null) {
        const i = { instancePath: t + "/charging", schemaPath: "#/$defs/sanitizedBatteryState/properties/charging/type", keyword: "type", params: { type: Ns.properties.charging.type }, message: "must be boolean,null" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.connected !== void 0) {
      let n = e.connected;
      if (typeof n != "boolean" && n !== null) {
        const i = { instancePath: t + "/connected", schemaPath: "#/$defs/sanitizedBatteryState/properties/connected/type", keyword: "type", params: { type: Ns.properties.connected.type }, message: "must be boolean,null" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
    if (e.source !== void 0) {
      let n = e.source;
      if (!(n === "browser" || n === "runtime" || n === "unsupported")) {
        const i = { instancePath: t + "/source", schemaPath: "#/$defs/sanitizedBatteryState/properties/source/enum", keyword: "enum", params: { allowedValues: Ns.properties.source.enum }, message: "must be equal to one of the allowed values" };
        s === null ? s = [i] : s.push(i), o++;
      }
    }
  } else {
    const n = { instancePath: t, schemaPath: "#/$defs/sanitizedBatteryState/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    s === null ? s = [n] : s.push(n), o++;
  }
  return zr.errors = s, o === 0;
}
zr.evaluated = { props: !0, dynamicProps: !1, dynamicItems: !1 };
function xf({
  manifest: e,
  method: t,
  decisionContract: r,
  platformPolicyAllowed: a,
  hostGrant: l,
  capabilitySupported: u
}) {
  if (!r || r.policyVersion !== 1)
    throw new TypeError("Permission decision contract v1 is required.");
  const s = t?.requiredPermission || null, o = t?.id || null, c = !!(s && Array.isArray(e?.permissions) && e.permissions.includes(s)), n = t?.previewAvailability === "enabled" && t?.currentStatus === "enabled" ? "enabled" : "disabled";
  let i = "not-evaluated", d = "denied", y = "not-evaluated", m = null;
  if (!c)
    m = "not-declared";
  else if (i = (typeof a == "function" ? a() : a) === !0 ? "allowed" : "denied", i === "denied")
    m = "policy-denied";
  else {
    const E = typeof l == "function" ? l() : l;
    d = Af(t?.consent, E), d === "denied" ? m = "grant-denied" : (y = (typeof u == "function" ? u() : u) === !0 ? "supported" : "unsupported", y === "unsupported" ? m = "capability-unsupported" : n !== "enabled" && (m = "method-disabled"));
  }
  const h = m ? r.stableDenialReasons[m] || "permission-denied" : null;
  return Object.freeze({
    contract: r.contract,
    permissionId: s,
    methodId: o,
    declared: c,
    policy: i,
    consentMode: t?.consent || "unspecified",
    grantState: d,
    capability: y,
    methodPolicy: n,
    effective: m === null,
    denialReason: m,
    publicErrorCode: h,
    policyVersion: r.policyVersion
  });
}
function Af(e, t) {
  if (t === !1 || t?.allowed === !1 || t?.state === "denied") return "denied";
  if (e === "no-consent") return "not-required";
  const r = t?.state;
  return t?.allowed === !0 && [
    "session-grant",
    "persistent-user-grant",
    "resource-scoped-grant"
  ].includes(r) ? r : "denied";
}
function to(e) {
  return e?.effective ? null : e?.publicErrorCode || "permission-denied";
}
function Ef(e, t) {
  if (_n(e) > t.maximumResponseBytes) throw br("response-too-large");
  if (!Tf(e)) throw br("internal-error");
  const r = {
    supported: e.supported,
    present: e.present,
    level: e.level,
    charging: e.charging,
    connected: e.connected,
    source: jf(e.supported, e.source)
  };
  if (!qf(r)) throw br("internal-error");
  if (_n(r) > t.maximumResponseBytes) throw br("response-too-large");
  return Object.freeze(r);
}
function _n(e) {
  try {
    return new TextEncoder().encode(JSON.stringify(e)).byteLength;
  } catch {
    return Number.POSITIVE_INFINITY;
  }
}
function br(e) {
  const t = new Error(e);
  return t.code = e, t;
}
function jf(e, t) {
  return !e || t === "unsupported" ? "unsupported" : t === "battery-status-api" || t === "browser" ? "browser" : "runtime";
}
function Tf(e) {
  return !!e && typeof e == "object" && !Array.isArray(e) && (Object.getPrototypeOf(e) === Object.prototype || Object.getPrototypeOf(e) === null);
}
class Cf {
  constructor(t) {
    this.session = t.session, this.manifest = t.manifest, this.contracts = t.contracts, this.publicApi = t.publicApi || null, this.platformPolicyPermits = t.platformPolicyPermits ?? !0, this.grantResolver = t.grantResolver || Of, this.now = t.now || (() => Date.now()), this.setTimer = t.setTimer || ((r, a) => setTimeout(r, a)), this.clearTimer = t.clearTimer || ((r) => clearTimeout(r)), this.onDiagnostic = typeof t.onDiagnostic == "function" ? t.onDiagnostic : null, this.channelId = t.channelId || rr("broker"), this.methods = new Map(this.contracts.brokerMethods.methods.map((r) => [r.id, r])), this.errors = new Map(this.contracts.brokerErrors.errors.map((r) => [r.code, r])), this.seen = /* @__PURE__ */ new Set(), this.pending = /* @__PURE__ */ new Map(), this.requestTimes = [], this.audit = [], this.diagnostics = [], this.closed = !1;
  }
  async createLaunchDescriptor() {
    if (Ft(this.manifest) !== 2 || this.manifest.sdk?.apiVersion !== "1")
      return Object.freeze({ facadeEnabled: !1 });
    const t = this.methods.get("device.battery.getState"), r = this.#t(t), a = to(r);
    let l;
    if (a)
      l = { ok: !1, error: this.#a(a) }, this.#s("handshake", t, "deny", a, 0, r);
    else {
      const o = this.now();
      try {
        const c = this.#i().getState();
        l = { ok: !0, result: this.#l(c, t) }, this.#s("handshake", t, "allow", "success", this.now() - o, r);
      } catch (c) {
        const n = so(c);
        l = { ok: !1, error: this.#a(n) }, this.#s("handshake", t, "allow", n, this.now() - o, r);
      }
    }
    const u = this.methods.get("device.battery.refresh"), s = ["request-timeout", "broker-unavailable"];
    return Object.freeze({
      facadeEnabled: !0,
      protocol: this.contracts.brokerPolicy.protocol,
      version: this.contracts.brokerPolicy.protocolVersion,
      channelId: this.channelId,
      refreshTimeoutMs: u.timeoutMs,
      clientErrors: Object.fromEntries(s.map((o) => [o, this.#a(o)])),
      handshake: structuredClone(l)
    });
  }
  handleEnvelope(t) {
    if (!this.#c(t) || this.closed) return Promise.resolve(this.#e(t, "session-invalid"));
    if (this.now() >= Date.parse(this.session.expiresAt))
      return Promise.resolve(this.#e(t, "session-expired"));
    if (t?.protocol !== this.contracts.brokerPolicy.protocol || t?.version !== this.contracts.brokerPolicy.protocolVersion)
      return Promise.resolve(this.#e(t, "protocol-unsupported"));
    if (t.type === "cancel") return Promise.resolve(this.#u(t));
    if (t.type !== "request" || typeof t.requestId != "string")
      return Promise.resolve(this.#e(t, "invalid-params"));
    if (this.seen.has(t.requestId)) return Promise.resolve(this.#e(t, "duplicate-request-id"));
    if (this.seen.add(t.requestId), _n(t) > this.contracts.brokerPolicy.limits.maximumRequestBytes)
      return Promise.resolve(this.#e(t, "request-too-large"));
    const r = this.methods.get(t.method);
    if (!r || r.invocation !== "request-response" || r.previewAvailability !== "enabled")
      return Promise.resolve(this.#e(t, "method-not-allowed", r));
    const a = this.#t(r), l = to(a);
    if (l) return Promise.resolve(this.#e(t, l, r, !0, a));
    if (!Qi(t) || !Sf(t.params))
      return Promise.resolve(this.#e(t, "invalid-params", r, !0, a));
    if (r.userGesture === "host-required")
      return Promise.resolve(this.#e(t, "gesture-required", r, !0, a));
    this.#p();
    const u = this.contracts.brokerPolicy.limits;
    return this.pending.size >= u.maximumConcurrentRequests || this.requestTimes.length >= u.maximumRequestsPerMinute ? Promise.resolve(this.#e(t, "rate-limited", r, !0, a)) : (this.requestTimes.push(this.now()), this.#o(t, r, a));
  }
  close(t = "request-cancelled") {
    if (!this.closed) {
      this.closed = !0;
      for (const r of [...this.pending.values()]) this.#r(r, this.#e(r.message, t, r.method, !1));
    }
  }
  getAudit() {
    return this.audit.map((t) => Object.freeze({ ...t }));
  }
  getDiagnostics() {
    return this.diagnostics.map((t) => Object.freeze({ ...t }));
  }
  clearDiagnostics() {
    this.diagnostics = [];
  }
  #t(t) {
    return xf({
      manifest: this.manifest,
      method: t,
      decisionContract: this.contracts.permissionDecision,
      platformPolicyAllowed: () => typeof this.platformPolicyPermits == "function" ? this.platformPolicyPermits(t, this.manifest, this.session) === !0 : this.platformPolicyPermits === !0,
      hostGrant: () => this.grantResolver(t, this.manifest, this.session),
      capabilitySupported: () => this.#n(t.requiredRuntimeCapability)
    });
  }
  #n(t) {
    if (t !== "battery.status") return !1;
    try {
      const r = this.#i();
      return typeof r.getState == "function" && typeof r.refresh == "function" && r.getCapabilities?.().status?.supported === !0;
    } catch {
      return !1;
    }
  }
  #i() {
    const t = this.publicApi?.device?.battery;
    if (!t) throw Mf("capability-unsupported");
    return t;
  }
  #o(t, r, a) {
    const l = this.now(), u = r.timeoutMs || this.contracts.brokerPolicy.limits.defaultRequestTimeoutMs, s = Math.max(0, Date.parse(this.session.expiresAt) - this.now()), o = Math.min(u, this.contracts.brokerPolicy.limits.maximumRequestTimeoutMs, s);
    return new Promise((c) => {
      const n = { message: t, method: r, permissionDecision: a, startedAt: l, resolve: c, timer: null, settled: !1 };
      n.timer = this.setTimer(() => {
        this.#r(n, this.#e(t, "request-timeout", r, !1));
      }, o), this.pending.set(t.requestId, n), this.#s(t.requestId, r, "allow", "pending", 0, a), Promise.resolve().then(() => this.#i().refresh()).then(
        (i) => {
          if (n.settled) {
            this.#s(t.requestId, r, "allow", "late-result-ignored", this.now() - l);
            return;
          }
          try {
            const d = this.#l(i, r);
            this.#r(n, this.#d(t, d));
          } catch (d) {
            this.#r(n, this.#e(t, so(d), r, !1));
          }
        },
        () => {
          if (n.settled) {
            this.#s(t.requestId, r, "allow", "late-result-ignored", this.now() - l);
            return;
          }
          this.#r(n, this.#e(t, "internal-error", r, !1));
        }
      );
    });
  }
  #u(t) {
    if (!Qi(t)) return null;
    const r = this.pending.get(t.requestId);
    return !r || r.message.method !== t.method || this.#r(r, this.#e(r.message, "request-cancelled", r.method, !1)), null;
  }
  #r(t, r) {
    if (t.settled) return;
    t.settled = !0, this.clearTimer(t.timer), this.pending.delete(t.message.requestId);
    const a = r.ok ? "success" : r.error.code;
    this.#s(t.message.requestId, t.method, r.ok ? "allow" : Nf(a), a, this.now() - t.startedAt, t.permissionDecision), t.resolve(r);
  }
  #l(t, r) {
    return Ef(t, r);
  }
  #c(t) {
    return ya(t) && t.sessionId === this.session.sessionId && t.snapshotId === this.session.snapshotId && t.channelId === this.channelId;
  }
  #d(t, r) {
    return {
      protocol: this.contracts.brokerPolicy.protocol,
      version: this.contracts.brokerPolicy.protocolVersion,
      type: "response",
      sessionId: this.session.sessionId,
      snapshotId: this.session.snapshotId,
      channelId: this.channelId,
      requestId: t.requestId,
      method: t.method,
      ok: !0,
      result: structuredClone(r)
    };
  }
  #e(t, r, a = null, l = !0, u = null) {
    return l && this.#s(t?.requestId || null, a, "deny", r, 0, u), {
      protocol: this.contracts.brokerPolicy.protocol,
      version: this.contracts.brokerPolicy.protocolVersion,
      type: "response",
      sessionId: this.session.sessionId,
      snapshotId: this.session.snapshotId,
      channelId: this.channelId,
      requestId: typeof t?.requestId == "string" && t.requestId ? t.requestId : "invalid-request",
      method: typeof t?.method == "string" && t.method ? t.method : "device.battery.refresh",
      ok: !1,
      error: this.#a(r)
    };
  }
  #a(t) {
    const r = this.errors.get(t) || this.errors.get("internal-error");
    return { code: r.code, message: r.message, retryable: r.retryable };
  }
  #s(t, r, a, l, u, s = null) {
    const o = Object.freeze({
      timestamp: new Date(this.now()).toISOString(),
      mode: "preview",
      appIdentity: typeof this.manifest.id == "string" ? this.manifest.id : null,
      projectIdentity: this.session.projectUuid,
      sessionId: this.session.sessionId,
      snapshotId: this.session.snapshotId,
      requestId: t,
      method: r?.id || null,
      permission: r?.requiredPermission || null,
      decision: a,
      resultCategory: l,
      latencyMs: u
    });
    this.audit.push(o);
    const c = s?.denialReason || _f(l), n = Object.freeze({
      timestamp: o.timestamp,
      sessionId: o.sessionId,
      snapshotId: o.snapshotId,
      projectIdentity: o.projectIdentity,
      appIdentity: o.appIdentity,
      requestId: t,
      method: o.method,
      permission: o.permission,
      declared: s?.declared ?? null,
      policyDecision: s?.policy || "not-evaluated",
      consentMode: s?.consentMode || r?.consent || null,
      grantState: s?.grantState || null,
      capabilityState: s?.capability || "not-evaluated",
      methodPolicy: s?.methodPolicy || (r ? "enabled" : "not-evaluated"),
      finalDecision: a,
      resultCategory: l,
      publicError: this.errors.has(l) ? l : null,
      denialReason: c,
      latencyMs: u,
      policyVersion: this.contracts.permissionDecision.policyVersion
    });
    this.diagnostics.push(n);
    try {
      this.onDiagnostic?.(Object.freeze({ ...n }));
    } catch {
    }
  }
  #p() {
    const t = this.now() - 6e4;
    this.requestTimes = this.requestTimes.filter((r) => r > t);
  }
}
function Of(e) {
  return e.consent === "no-consent";
}
function _f(e) {
  return {
    "permission-not-declared": "not-declared",
    "policy-denied": "policy-denied",
    "permission-denied": "grant-denied",
    "capability-unsupported": "capability-unsupported",
    "method-not-allowed": "method-disabled",
    "gesture-required": "gesture-required",
    "rate-limited": "rate-limited"
  }[e] || null;
}
function Mf(e) {
  const t = new Error(e);
  return t.code = e, t;
}
function so(e) {
  return ["response-too-large", "capability-unsupported"].includes(e?.code) ? e.code : "internal-error";
}
function Nf(e) {
  return [
    "session-invalid",
    "session-expired",
    "protocol-unsupported",
    "duplicate-request-id",
    "method-not-allowed",
    "permission-not-declared",
    "policy-denied",
    "permission-denied",
    "capability-unsupported",
    "invalid-params",
    "request-too-large",
    "gesture-required",
    "rate-limited"
  ].includes(e) ? "deny" : "allow";
}
const Lf = 1800 * 1e3;
class Df {
  constructor({
    hostClient: t,
    ttlMs: r = Lf,
    now: a = () => Date.now(),
    publicApiProvider: l = zf,
    platformPolicyPermits: u = !0,
    grantResolver: s,
    onBrokerDiagnostic: o
  }) {
    if (!t) throw new TypeError("PreviewHostClient is required.");
    this.hostClient = t, this.ttlMs = r, this.now = a, this.publicApiProvider = l, this.platformPolicyPermits = u, this.grantResolver = s, this.onBrokerDiagnostic = typeof o == "function" ? o : null, this.sessions = /* @__PURE__ */ new Map(), this.activeSessionId = null, this.hostClient.onBroker = (c) => this.#n(c);
  }
  get activeSession() {
    return this.activeSessionId && this.sessions.get(this.activeSessionId) || null;
  }
  async run(t, { contracts: r, domParser: a } = {}) {
    const l = await Cn(t, { contracts: r });
    if (!l.passed) return { started: !1, validationReport: l, session: null };
    this.activeSession && await this.stop(this.activeSession.sessionId);
    const u = this.#t(t);
    this.sessions.set(u.sessionId, u), this.activeSessionId = u.sessionId;
    try {
      const s = JSON.parse(Nr(t, "manifest.json").content);
      u.broker = new Cf({
        session: u,
        manifest: s,
        contracts: r,
        publicApi: this.publicApiProvider(),
        platformPolicyPermits: this.platformPolicyPermits,
        grantResolver: this.grantResolver,
        onDiagnostic: this.onBrokerDiagnostic,
        now: this.now
      }), u.brokerLaunch = await u.broker.createLaunchDescriptor();
      const o = vf(t, u, { domParser: a, sdkLaunch: u.brokerLaunch });
      return await this.hostClient.start(u, o, u.brokerLaunch), u.state = "running", u.expiryTimer = setTimeout(() => this.#i(u.sessionId).catch(() => {
      }), this.ttlMs), { started: !0, validationReport: l, session: wn(u) };
    } catch (s) {
      throw u.state = "failed", u.failure = s?.message || String(s), this.#o(u), s;
    }
  }
  async reload(t, r = {}) {
    const a = this.activeSession;
    a && (a.state = "reloading");
    const l = await Cn(t, { contracts: r.contracts });
    return l.passed ? (a && await this.stop(a.sessionId), this.run(t, r)) : (a && (a.state = "running"), { started: !1, validationReport: l, session: a ? wn(a) : null });
  }
  async stop(t = this.activeSessionId) {
    const r = t ? this.sessions.get(t) : null;
    if (!r) return null;
    r.broker?.close("request-cancelled");
    try {
      await this.hostClient.stop(r);
    } finally {
      r.state = "closed", this.#o(r);
    }
    return wn(r);
  }
  async dispose() {
    const t = [...this.sessions.keys()];
    for (const r of t) await this.stop(r).catch(() => {
    });
    this.hostClient.disconnect?.(), this.hostClient.onBroker = null;
  }
  getBrokerAudit(t = this.activeSessionId) {
    return t ? this.sessions.get(t)?.broker?.getAudit() || [] : [];
  }
  getBrokerDiagnostics(t = this.activeSessionId) {
    return t ? this.sessions.get(t)?.broker?.getDiagnostics() || [] : [];
  }
  clearBrokerDiagnostics(t = this.activeSessionId) {
    t && this.sessions.get(t)?.broker?.clearDiagnostics();
  }
  #t(t) {
    const r = this.now();
    return {
      contract: af,
      sessionId: rr("session"),
      projectUuid: t.projectUuid,
      snapshotId: t.snapshotId,
      token: rr("token"),
      createdAt: new Date(r).toISOString(),
      expiresAt: new Date(r + this.ttlMs).toISOString(),
      state: "created",
      snapshot: t,
      expiryTimer: null,
      failure: null,
      broker: null,
      brokerLaunch: null
    };
  }
  #n(t) {
    const r = t?.sessionId ? this.sessions.get(t.sessionId) : null;
    return r?.broker ? r.broker.handleEnvelope(t) : Promise.resolve(null);
  }
  async #i(t) {
    const r = this.sessions.get(t);
    if (r) {
      r.broker?.close("session-expired");
      try {
        await this.hostClient.stop(r);
      } finally {
        r.state = "closed", this.#o(r);
      }
    }
  }
  #o(t) {
    clearTimeout(t.expiryTimer), t.expiryTimer = null, t.token = null, t.snapshot = null, t.broker?.close("request-cancelled"), t.broker = null, t.brokerLaunch = null, this.sessions.delete(t.sessionId), this.activeSessionId === t.sessionId && (this.activeSessionId = null);
  }
}
function wn(e) {
  return Object.freeze({
    contract: e.contract,
    sessionId: e.sessionId,
    projectUuid: e.projectUuid,
    snapshotId: e.snapshotId,
    createdAt: e.createdAt,
    expiresAt: e.expiresAt,
    state: e.state,
    brokerEnabled: e.brokerLaunch?.facadeEnabled === !0,
    ...e.failure ? { failure: e.failure } : {}
  });
}
function zf() {
  return globalThis.top?.WebWindows || globalThis.WebWindows || null;
}
const Wf = { class: "studio-toolbar" }, Rf = { class: "toolbar-group project-actions" }, Ff = ["value"], Hf = ["value"], Vf = ["disabled"], Bf = ["disabled"], Uf = { class: "toolbar-group run-actions" }, Kf = ["disabled"], Zf = ["disabled"], Jf = ["disabled"], Gf = ["disabled"], Xf = ["disabled"], Yf = {
  class: "toolbar-group panel-toolbar",
  "aria-label": "面板管理"
}, Qf = {
  class: "studio-menubar",
  "aria-label": "Developer Studio 菜单栏"
}, em = { class: "studio-menu" }, tm = {
  key: 0,
  class: "studio-menu-popup"
}, sm = ["disabled"], rm = ["disabled"], nm = { "data-i18n-ignore": "" }, im = ["disabled"], om = ["disabled"], am = ["disabled"], lm = { class: "studio-menu" }, um = {
  key: 0,
  class: "studio-menu-popup"
}, cm = ["disabled"], dm = ["disabled"], pm = ["disabled"], fm = { "data-i18n-ignore": "" }, mm = ["disabled"], hm = ["disabled"], ym = ["disabled"], gm = ["disabled"], vm = ["disabled"], wm = ["disabled"], bm = ["disabled"], km = ["disabled"], Pm = ["disabled"], $m = ["disabled"], Im = { class: "studio-menu" }, Sm = {
  key: 0,
  class: "studio-menu-popup"
}, qm = { class: "studio-menu" }, xm = {
  key: 0,
  class: "studio-menu-popup"
}, Am = ["disabled"], Em = ["disabled"], jm = { class: "studio-menu" }, Tm = {
  key: 0,
  class: "studio-menu-popup"
}, Cm = ["disabled"], Om = ["disabled"], _m = { class: "studio-menu" }, Mm = {
  key: 0,
  class: "studio-menu-popup"
}, Nm = ["onClick"], Lm = { class: "explorer-panel" }, Dm = { class: "panel-heading" }, zm = { class: "panel-actions" }, Wm = ["disabled"], Rm = ["disabled"], Fm = { class: "file-tree" }, Hm = { class: "editor-workbench" }, Vm = {
  class: "editor-tabs",
  role: "tablist",
  "aria-label": "打开的文件 (Ctrl+Tab 切换)"
}, Bm = ["data-path", "title", "onAuxclick"], Um = ["aria-selected", "aria-label", "onClick"], Km = ["aria-label"], Zm = ["aria-label", "title", "onClick"], Jm = { class: "editor-host" }, Gm = {
  key: 1,
  class: "empty-editor"
}, Xm = { "data-i18n-ignore": "" }, Ym = { class: "editor-statusbar" }, Qm = { class: "status-path" }, eh = ["disabled", "title"], th = ["disabled", "title"], sh = { "data-i18n-ignore": "" }, rh = { class: "inspector-panel" }, nh = { class: "panel-heading" }, ih = { class: "panel-switcher" }, oh = { class: "inspector-content" }, ah = { class: "project-uuid" }, lh = { class: "build-inspector" }, uh = { key: 0 }, ch = { key: 1 }, dh = {
  key: 0,
  class: "build-blocked"
}, ph = { key: 1 }, fh = { class: "hash-row" }, mh = ["disabled"], hh = { class: "inspector-content" }, yh = { class: "preview-inspector" }, gh = { class: "preview-session-banner" }, vh = { key: 0 }, wh = { key: 1 }, bh = {
  key: 1,
  class: "empty-workspace studio-main"
}, kh = {
  key: 2,
  class: "storage-recovery",
  role: "alert"
}, Ph = { class: "problems-panel" }, $h = { class: "bottom-tabs" }, Ih = {
  key: 0,
  class: "storage-mode-badge",
  title: "IndexedDB 不可用；项目正在使用容量受限的隔离 localStorage 工作区。"
}, Sh = ["value"], qh = {
  key: 0,
  class: "problems-empty"
}, xh = ["onClick"], Ah = {
  key: 0,
  class: "problems-empty"
}, Eh = {
  key: 0,
  class: "problems-empty"
}, jh = {
  key: 0,
  class: "studio-template-list"
}, Th = ["value"], Ch = { class: "studio-template-content" }, Oh = { class: "studio-template-apis" }, _h = { class: "studio-dialog-actions" }, Mh = {
  class: "primary",
  type: "submit"
}, Nh = {
  __name: "DeveloperStudio",
  setup(e) {
    const t = new gp(), r = [...Jd(), pa], a = K([]), l = K(null), u = K([]), s = K(""), o = K([]), c = K(""), n = K(""), i = K(null), d = K(/* @__PURE__ */ new Set()), y = K(null), m = K([]), h = K(null), k = K(null), E = K(null), $ = K(null), j = K(null), O = K(!1), N = K(null), U = K(!1), Q = K(null), fe = K([]), ke = K([]), Ae = K("problems"), Pe = K("manifest"), lt = K("all"), nt = K(""), Tt = K(""), Vt = K(!1), Es = K(t.getStorageStatus()), J = K(null), ee = K(!0), G = K(!0), Ee = K(!0), Y = K(""), Re = K("light"), Se = K("zh"), ae = (v) => xc(Se.value, v);
    let Bt = null, Ut = 0, Ct = 0, Ot = null, Fe = null, Qe = 0, Kt = 0;
    const lr = /* @__PURE__ */ new Map(), g = qc({
      write: ({ projectId: v, path: p, text: b }) => t.writeTextFile(v, p, b),
      onSaved: ({ projectId: v, path: p, revision: b }) => {
        if (l.value?.uuid !== v || lr.get(JSON.stringify([v, p])) !== b) return;
        const V = new Set(d.value);
        V.delete(p), d.value = V;
      }
    }), w = De(() => Ip(u.value)), P = De(() => u.value.find((v) => v.path === c.value)), q = De(() => Sp(c.value)), I = De(() => c.value === "manifest.json" ? m.value : []), S = De(() => Ft(y.value)), L = De(() => $.value?.diagnostics || m.value.map((v) => ({
      ruleId: "Manifest",
      severity: v.severity,
      path: v.path,
      message: v.message
    }))), _ = De(() => lt.value === "all" ? fe.value : fe.value.filter((v) => v.level === lt.value)), C = De(() => ({
      "explorer-hidden": !ee.value,
      "inspector-hidden": !G.value
    })), x = De(() => ({
      "theme-dark": Re.value === "dark",
      "bottom-panel-hidden": !Ee.value
    }));
    Xn(async () => {
      D(), window.addEventListener("keydown", Ke), window.addEventListener("beforeunload", R), window.addEventListener("webwindows:language-changed", te), document.addEventListener("pointerdown", qe);
      try {
        const v = await Ds();
        h.value = v.permissionRegistry, k.value = v.brokerMethods, E.value = v.runtimeCompatibility, await je(), a.value.length && await Zt(a.value[0].uuid);
      } catch (v) {
        X(v);
      }
    }), Yn(() => {
      clearTimeout(Ut), window.removeEventListener("keydown", Ke), window.removeEventListener("beforeunload", R), window.removeEventListener("webwindows:language-changed", te), document.removeEventListener("pointerdown", qe), Fe?.dispose().catch(() => {
      }), He().catch(X).finally(() => t.close());
    });
    function R(v) {
      d.value.size && (v.preventDefault(), v.returnValue = "");
    }
    function D() {
      Se.value = localStorage.getItem("lang") || "zh";
      const v = localStorage.getItem("webwindows-developer-studio-theme");
      Re.value = v === "dark" || v === "light" ? v : window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      try {
        const p = JSON.parse(localStorage.getItem("webwindows-developer-studio-layout") || "{}");
        typeof p.explorer == "boolean" && (ee.value = p.explorer), typeof p.inspector == "boolean" && (G.value = p.inspector), typeof p.bottom == "boolean" && (Ee.value = p.bottom);
      } catch {
      }
    }
    function W() {
      localStorage.setItem("webwindows-developer-studio-layout", JSON.stringify({
        explorer: ee.value,
        inspector: G.value,
        bottom: Ee.value
      }));
    }
    function z(v) {
      v === "explorer" && (ee.value = !ee.value), v === "inspector" && (G.value = !G.value), v === "bottom" && (Ee.value = !Ee.value), W(), Y.value = "";
    }
    function Z(v) {
      Re.value = v, localStorage.setItem("webwindows-developer-studio-theme", v), Y.value = "";
    }
    function ne(v) {
      Se.value = v, window.WebWindowsI18n?.setLanguage(v), Y.value = "";
    }
    function te(v) {
      Se.value = v.detail?.language || localStorage.getItem("lang") || "zh";
    }
    function he(v) {
      Y.value = Y.value === v ? "" : v;
    }
    function qe(v) {
      v.target.closest?.(".studio-menu") || (Y.value = "");
    }
    function Ke(v) {
      if (J.value) return;
      const p = v.ctrlKey || v.metaKey;
      if (p && !v.altKey && !v.shiftKey && v.key.toLowerCase() === "w")
        v.preventDefault(), rs(c.value).catch(X);
      else if (v.ctrlKey && !v.altKey && v.key === "Tab") {
        v.preventDefault();
        const b = Sc(o.value, c.value, v.shiftKey ? -1 : 1);
        b && ct(b).catch(X);
      } else p && !v.altKey && v.key.toLowerCase() === "n" ? (v.preventDefault(), ut()) : p && !v.altKey && v.key.toLowerCase() === "s" ? (v.preventDefault(), He().then(() => Ne("已保存。")).catch(X)) : p && v.shiftKey && v.key.toLowerCase() === "b" ? (v.preventDefault(), tn()) : p && !v.shiftKey && !v.altKey && v.key.toLowerCase() === "b" ? (v.preventDefault(), z("explorer")) : p && !v.altKey && v.key.toLowerCase() === "j" ? (v.preventDefault(), z("bottom")) : p && v.altKey && v.key.toLowerCase() === "i" ? (v.preventDefault(), z("inspector")) : v.key === "F5" ? (v.preventDefault(), v.shiftKey ? pr() : dr()) : v.key === "Escape" && (Y.value = "");
    }
    async function je() {
      a.value = await t.listProjects(), Es.value = t.getStorageStatus();
    }
    async function ut() {
      try {
        await He();
        const v = await rn({
          kind: "template",
          title: "选择功能模板",
          message: "从完整 API 工作流开始，创建后可以修改全部项目文件。",
          value: "hello"
        });
        if (v == null) return;
        const p = r.find((_t) => _t.id === v), b = await fr("新建 WebWindows 功能", "项目名称", p?.name || "新项目");
        if (b == null) return;
        v === jn && Ne("正在读取桌影官方样例源码…");
        const V = v === jn ? await op() : Gd(v), me = await t.createProject({ ...V, displayName: b });
        await je(), await Zt(me.uuid), Ne(`${V.displayName} 项目已创建。`);
      } catch (v) {
        X(v);
      }
    }
    async function Zt(v) {
      if (!v) return;
      const p = ++Qe;
      if (v === l.value?.uuid) return;
      Q.value && await pr(), await He();
      const [b, V] = await Promise.all([t.getProject(v), t.listEntries(v)]), me = b.editorState || {}, _t = (me.openFiles || []).filter((Aa) => V.some((ui) => ui.path === Aa && ui.kind === "file")), Ts = _t.includes(me.activeFile) ? me.activeFile : _t[0] || "", xa = Ts ? await t.readTextFile(v, Ts) : "";
      await He(), p === Qe && (l.value = b, u.value = V, o.value = _t, c.value = Ts, n.value = xa, s.value = c.value, d.value = /* @__PURE__ */ new Set(), ns(), await ga(), await Qr());
    }
    async function Me() {
      if (!l.value) return;
      const v = await fr("重命名项目", "新的项目名称", l.value.displayName);
      if (v != null)
        try {
          l.value = await t.renameProject(l.value.uuid, v), await je(), Ne("项目已重命名。");
        } catch (p) {
          X(p);
        }
    }
    async function et() {
      if (l.value && await sn("删除项目", `永久删除项目“${l.value.displayName}”及其全部文件吗？`))
        try {
          const v = l.value.uuid;
          await t.deleteProject(v), l.value = null, u.value = [], o.value = [], c.value = "", s.value = "", n.value = "", ns(), await je(), a.value.length && await Zt(a.value[0].uuid), Ne("项目已删除。");
        } catch (v) {
          X(v);
        }
    }
    async function ur(v) {
      s.value = v.path, v.kind === "file" && await ct(v.path);
    }
    async function ct(v) {
      if (!l.value) return;
      const p = ve(v), b = ++Qe;
      if (p === c.value) return;
      const V = l.value.uuid;
      await He();
      const me = await t.readTextFile(V, p);
      await He(), !(b !== Qe || l.value?.uuid !== V) && (o.value.includes(p) || o.value.push(p), c.value = p, n.value = me, s.value = p, p === "manifest.json" && await js(me), await Qr());
    }
    async function rs(v, p = "one") {
      if (!l.value || !o.value.length) return;
      const b = l.value.uuid, V = ++Qe;
      if (await He(), V !== Qe || l.value?.uuid !== b) return;
      const me = Ic(o.value, c.value, v, p), _t = me.activeFile !== c.value, Ts = _t ? me.activeFile ? await t.readTextFile(b, me.activeFile) : "" : n.value;
      await He(), !(V !== Qe || l.value?.uuid !== b) && (o.value = me.openFiles, c.value = me.activeFile, s.value = me.activeFile, _t && (n.value = Ts), me.activeFile === "manifest.json" && await js(n.value), await Qr());
    }
    async function tt(v) {
      Y.value = "";
      try {
        await i.value?.runAction(v) || Ne(ae("unsupportedAction"));
      } catch (p) {
        X(p);
      }
    }
    async function ni() {
      if (!l.value || !c.value) {
        n.value = "";
        return;
      }
      n.value = await t.readTextFile(l.value.uuid, c.value), c.value === "manifest.json" && await js(n.value), await Zn();
    }
    function ii(v) {
      n.value = v, c.value && (d.value = new Set(d.value).add(c.value), lr.set(JSON.stringify([l.value.uuid, c.value]), ++Kt), ns(), c.value === "manifest.json" && js(v).catch(X), clearTimeout(Ut), Ut = window.setTimeout(() => He().catch(X), 700));
    }
    async function js(v) {
      const p = ++Ct, b = await Rd(v);
      p === Ct && (y.value = b.manifest, m.value = b.diagnostics);
    }
    async function ga() {
      if (!l.value || !u.value.some((p) => p.path === "manifest.json" && p.kind === "file")) {
        y.value = null, m.value = [];
        return;
      }
      const v = c.value === "manifest.json" ? n.value : await t.readTextFile(l.value.uuid, "manifest.json");
      await js(v);
    }
    async function va(v) {
      c.value !== "manifest.json" && await ct("manifest.json"), ii(`${JSON.stringify(v, null, 2)}
`);
    }
    async function He() {
      if (clearTimeout(Ut), Ut = 0, !l.value || !c.value || !d.value.has(c.value)) return;
      const v = l.value.uuid, p = c.value;
      do
        await g.save({
          projectId: v,
          path: p,
          text: n.value,
          revision: lr.get(JSON.stringify([v, p]))
        });
      while (l.value?.uuid === v && c.value === p && d.value.has(p));
    }
    async function Qr() {
      if (!l.value) return;
      const v = l.value.uuid, p = Qe, b = [c.value, ...l.value.editorState?.recentFiles || []].filter(Boolean), V = await t.saveEditorState(v, {
        openFiles: o.value,
        activeFile: c.value || null,
        recentFiles: [...new Set(b)].slice(0, 20)
      });
      l.value?.uuid === v && p === Qe && (l.value = V);
    }
    function wa() {
      const v = u.value.find((p) => p.path === s.value);
      return v?.kind === "directory" ? v.path : v?.path ? sr(v.path) : "";
    }
    async function cr(v) {
      if (!l.value) return;
      const b = await fr(v === "directory" ? "新建目录" : "新建文件", v === "directory" ? "目录名称" : "文件名称", v === "directory" ? "new-folder" : "new-file.js");
      if (b != null)
        try {
          const V = Gi(wa(), b);
          v === "directory" ? await t.createDirectory(l.value.uuid, V) : await t.createFile(l.value.uuid, V, ""), ns(), u.value = await t.listEntries(l.value.uuid), s.value = V, v === "file" && await ct(V);
        } catch (V) {
          X(V);
        }
    }
    async function oi() {
      const v = u.value.find((b) => b.path === s.value);
      if (!v || !l.value) return;
      const p = await fr("重命名", "新的名称", Tn(v.path));
      if (p != null)
        try {
          await He();
          const b = Gi(sr(v.path), p);
          await t.renameEntry(l.value.uuid, v.path, b), ns(), u.value = await t.listEntries(l.value.uuid), l.value = await t.getProject(l.value.uuid), o.value = l.value.editorState.openFiles, c.value = l.value.editorState.activeFile || "", s.value = b, await ni();
        } catch (b) {
          X(b);
        }
    }
    async function ba() {
      const v = u.value.find((p) => p.path === s.value);
      if (!(!v || !l.value) && await sn("删除文件或目录", `删除“${v.path}”${v.kind === "directory" ? "及其全部内容" : ""}吗？`))
        try {
          await t.deleteEntry(l.value.uuid, v.path), ns(), u.value = await t.listEntries(l.value.uuid), l.value = await t.getProject(l.value.uuid), o.value = l.value.editorState.openFiles, c.value = l.value.editorState.activeFile || "", s.value = c.value, await ni();
        } catch (p) {
          X(p);
        }
    }
    function Ne(v) {
      nt.value = v, Tt.value = "", window.setTimeout(() => {
        nt.value === v && (nt.value = "");
      }, 2400);
    }
    function X(v) {
      console.error("[DeveloperStudio]", v), Vt.value = si(v) && v.recoverable !== !1, nt.value = v?.message || "操作失败。", Tt.value = "error";
    }
    async function ka() {
      if (await sn(
        "修复 Developer Studio 项目存储",
        "这将永久删除当前浏览器中的所有 Developer Studio 项目和文件，并重新创建独立工作区。不会删除其他 WebWindows 数据。继续吗？"
      ))
        try {
          await t.resetStorage(), l.value = null, a.value = [], u.value = [], o.value = [], c.value = "", s.value = "", n.value = "", Vt.value = !1, await je(), Ne("Developer Studio 项目存储已重建，可以重新创建功能。");
        } catch (p) {
          X(p);
        }
    }
    async function en() {
      if (!l.value) throw new Error("请先打开项目。");
      return await He(), qp(t, l.value.uuid);
    }
    async function ai() {
      if (!O.value) {
        O.value = !0;
        try {
          const v = await en(), p = await Ds();
          $.value = await Cn(v, { contracts: p }), j.value = null, Ne($.value.passed ? "项目验证通过。" : `验证发现 ${$.value.errorCount} 个错误。`);
        } catch (v) {
          X(v);
        } finally {
          O.value = !1;
        }
      }
    }
    async function tn() {
      if (!O.value) {
        O.value = !0;
        try {
          const v = await en(), p = await Ds(), { buildProjectPackage: b } = await import("./deterministic-builder-deskshadow-61cdd52.js");
          j.value = await b(v, { contracts: p }), $.value = j.value.validationReport, Ne(j.value.artifactReady ? "确定性 ZIP 构建完成。" : "构建被验证错误阻止。");
        } catch (v) {
          X(v);
        } finally {
          O.value = !1;
        }
      }
    }
    async function li() {
      if (!j.value?.artifactReady || !j.value.zipBytes) return;
      const v = j.value.manifestIdentity, p = `${v?.id || "webwindows-function"}-${v?.version || "build"}`.replace(/[^a-z0-9._-]+/gi, "-"), b = new Blob([j.value.zipBytes], { type: "application/zip" }), V = window.WebWindows?.fileDialog;
      if (typeof V?.saveBlob != "function")
        throw new Error("当前 WebWindows 环境不支持保存到云资料。");
      try {
        const me = await V.saveBlob({
          title: "将 WebWindows 功能包保存到云资料",
          suggestedName: `${p}.zip`,
          extensions: ["zip"],
          purpose: "developer-studio-build-export",
          location: "private"
        }, b);
        me && Ne(`功能包已保存到云资料：${me.path}`);
      } catch (me) {
        X(me);
      }
    }
    function ns() {
      $.value = null, j.value = null;
    }
    async function Pa() {
      U.value = !1, Fe?.dispose().catch(() => {
      }), Ot = new cf({
        onConsole: (v) => {
          const p = Q.value || Fe?.activeSession;
          !p || v?.sessionId !== p.sessionId || v?.snapshotId !== p.snapshotId || (fe.value = [...fe.value, v].slice(-1e3));
        },
        onState: (v) => {
          !Q.value || v?.sessionId !== Q.value.sessionId || (Q.value = { ...Q.value, state: v.state });
        }
      }), Fe = new Df({
        hostClient: Ot,
        onBrokerDiagnostic: (v) => {
          ke.value = [...ke.value, v].slice(-500);
        }
      });
      try {
        await Ot.connect(N.value), U.value = !0;
      } catch (v) {
        X(v);
      }
    }
    async function dr({ reload: v = !1 } = {}) {
      if (!(O.value || !Fe || !U.value)) {
        O.value = !0;
        try {
          ke.value = [];
          const p = await en(), b = await Ds(), V = v && Q.value ? await Fe.reload(p, { contracts: b }) : await Fe.run(p, { contracts: b });
          if ($.value = V.validationReport, j.value = null, Ae.value = V.started ? "console" : "problems", Pe.value = "preview", !V.started) {
            Ne(`Developer Preview 被 ${V.validationReport.errorCount} 个验证错误阻止。`);
            return;
          }
          Q.value = V.session, Ne(v ? "Developer Preview 已从新 Snapshot 重新加载。" : "Developer Preview 已启动。");
        } catch (p) {
          X(p);
        } finally {
          O.value = !1;
        }
      }
    }
    async function pr() {
      if (!(!Fe || !Q.value))
        try {
          await Fe.stop(Q.value.sessionId), Q.value = null, ke.value = [], Ne("Developer Preview 已停止，会话凭据已撤销。");
        } catch (v) {
          X(v);
        }
    }
    function $a() {
      fe.value = [];
    }
    function Ia() {
      Fe?.clearBrokerDiagnostics(), ke.value = [];
    }
    function Sa(v) {
      return v.arguments.map((p) => typeof p == "string" ? p : JSON.stringify(p)).join(" ");
    }
    function qa(v) {
      const p = u.value.find((b) => b.kind === "file" && (v.path === b.path || v.path?.startsWith(`${b.path}$`)));
      p && ct(p.path).catch(X);
    }
    function fr(v, p, b) {
      return rn({ kind: "text", title: v, message: p, value: b });
    }
    function sn(v, p) {
      return rn({ kind: "confirm", title: v, message: p, value: "" });
    }
    function rn(v) {
      return Bt && Bt(null), J.value = { ...v }, new Promise((p) => {
        Bt = p;
      });
    }
    function nn(v) {
      const p = Bt;
      Bt = null, J.value = null, p?.(v);
    }
    return (v, p) => (T(), M("main", {
      class: ue(["developer-studio", x.value]),
      onClick: p[59] || (p[59] = Ks((b) => Y.value = "", ["self"]))
    }, [
      f("header", Wf, [
        p[61] || (p[61] = f("div", { class: "studio-brand" }, [
          f("strong", null, "Developer Studio"),
          f("span", null, "WebWindows Function IDE")
        ], -1)),
        f("div", Rf, [
          f("button", {
            class: "primary",
            type: "button",
            onClick: ut
          }, "＋ 新建功能"),
          f("select", {
            "aria-label": "打开项目",
            value: l.value?.uuid || "",
            onChange: p[0] || (p[0] = (b) => Zt(b.target.value).catch(X))
          }, [
            p[60] || (p[60] = f("option", {
              value: "",
              disabled: ""
            }, "打开项目…", -1)),
            (T(!0), M(ie, null, Ue(a.value, (b) => (T(), M("option", {
              key: b.uuid,
              value: b.uuid
            }, A(b.displayName), 9, Hf))), 128))
          ], 40, Ff),
          f("button", {
            type: "button",
            disabled: !l.value,
            onClick: Me
          }, "重命名", 8, Vf),
          f("button", {
            type: "button",
            disabled: !l.value,
            onClick: et
          }, "删除", 8, Bf)
        ]),
        p[62] || (p[62] = f("span", { class: "toolbar-spacer" }, null, -1)),
        f("div", Uf, [
          f("button", {
            type: "button",
            disabled: !l.value || O.value,
            onClick: ai
          }, "✓ 验证", 8, Kf),
          f("button", {
            class: "build-button",
            type: "button",
            disabled: !l.value || O.value,
            onClick: tn
          }, "构建", 8, Zf),
          f("button", {
            class: "run-button",
            type: "button",
            disabled: !l.value || O.value || !U.value,
            onClick: p[1] || (p[1] = (b) => dr())
          }, "▶ 运行", 8, Jf),
          f("button", {
            type: "button",
            title: "重新运行 (F5)",
            disabled: !Q.value || O.value,
            onClick: p[2] || (p[2] = (b) => dr({ reload: !0 }))
          }, "↻", 8, Gf),
          f("button", {
            type: "button",
            title: "停止 (Shift+F5)",
            disabled: !Q.value,
            onClick: pr
          }, "■", 8, Xf)
        ]),
        f("div", Yf, [
          f("button", {
            type: "button",
            class: ue({ active: ee.value }),
            title: "显示/隐藏项目资源管理器 (Ctrl+B)",
            onClick: p[3] || (p[3] = (b) => z("explorer"))
          }, [
            Ie(Xt, { name: "explorer" })
          ], 2),
          f("button", {
            type: "button",
            class: ue({ active: Ee.value }),
            title: "显示/隐藏底部面板 (Ctrl+J)",
            onClick: p[4] || (p[4] = (b) => z("bottom"))
          }, [
            Ie(Xt, { name: "panel" })
          ], 2),
          f("button", {
            type: "button",
            class: ue({ active: G.value }),
            title: "显示/隐藏检查器 (Ctrl+Alt+I)",
            onClick: p[5] || (p[5] = (b) => z("inspector"))
          }, [
            Ie(Xt, { name: "inspector" })
          ], 2)
        ])
      ]),
      f("nav", Qf, [
        f("div", em, [
          f("button", {
            type: "button",
            onClick: p[6] || (p[6] = (b) => he("file"))
          }, "文件"),
          Y.value === "file" ? (T(), M("div", tm, [
            f("button", {
              type: "button",
              onClick: p[7] || (p[7] = (b) => {
                Y.value = "", ut();
              })
            }, [...p[63] || (p[63] = [
              f("span", null, "新建功能", -1),
              f("kbd", null, "Ctrl+N", -1)
            ])]),
            f("button", {
              type: "button",
              disabled: !l.value,
              onClick: p[8] || (p[8] = (b) => {
                Y.value = "", He().then(() => Ne("已保存。")).catch(X);
              })
            }, [...p[64] || (p[64] = [
              f("span", null, "保存", -1),
              f("kbd", null, "Ctrl+S", -1)
            ])], 8, sm),
            f("button", {
              type: "button",
              disabled: !j.value?.artifactReady,
              onClick: p[9] || (p[9] = (b) => {
                Y.value = "", li();
              })
            }, [...p[65] || (p[65] = [
              f("span", null, "导出到云资料", -1)
            ])], 8, rm),
            p[67] || (p[67] = f("div", { class: "menu-separator" }, null, -1)),
            f("div", nm, [
              f("button", {
                type: "button",
                disabled: !c.value,
                onClick: p[10] || (p[10] = (b) => {
                  Y.value = "", rs(c.value).catch(X);
                })
              }, [
                f("span", null, A(ae("closeSaved")), 1),
                p[66] || (p[66] = f("kbd", null, "Ctrl+W", -1))
              ], 8, im),
              f("button", {
                type: "button",
                disabled: o.value.length < 2,
                onClick: p[11] || (p[11] = (b) => {
                  Y.value = "", rs(c.value, "others").catch(X);
                })
              }, [
                f("span", null, A(ae("closeOthers")), 1)
              ], 8, om),
              f("button", {
                type: "button",
                disabled: !o.value.length,
                onClick: p[12] || (p[12] = (b) => {
                  Y.value = "", rs(c.value, "all").catch(X);
                })
              }, [
                f("span", null, A(ae("closeAll")), 1)
              ], 8, am)
            ])
          ])) : de("", !0)
        ]),
        f("div", lm, [
          f("button", {
            type: "button",
            onClick: p[13] || (p[13] = (b) => he("edit"))
          }, "编辑"),
          Y.value === "edit" ? (T(), M("div", um, [
            f("button", {
              type: "button",
              disabled: !l.value,
              onClick: p[14] || (p[14] = (b) => {
                Y.value = "", cr("file");
              })
            }, [...p[68] || (p[68] = [
              f("span", null, "新建文件", -1)
            ])], 8, cm),
            f("button", {
              type: "button",
              disabled: !l.value,
              onClick: p[15] || (p[15] = (b) => {
                Y.value = "", cr("directory");
              })
            }, [...p[69] || (p[69] = [
              f("span", null, "新建目录", -1)
            ])], 8, dm),
            f("button", {
              type: "button",
              disabled: !s.value,
              onClick: p[16] || (p[16] = (b) => {
                Y.value = "", oi();
              })
            }, [...p[70] || (p[70] = [
              f("span", null, "重命名所选项", -1)
            ])], 8, pm),
            p[81] || (p[81] = f("div", { class: "menu-separator" }, null, -1)),
            f("div", fm, [
              f("button", {
                type: "button",
                disabled: !c.value,
                onClick: p[17] || (p[17] = (b) => tt("undo"))
              }, [
                f("span", null, A(ae("undo")), 1),
                p[71] || (p[71] = f("kbd", null, "Ctrl+Z", -1))
              ], 8, mm),
              f("button", {
                type: "button",
                disabled: !c.value,
                onClick: p[18] || (p[18] = (b) => tt("redo"))
              }, [
                f("span", null, A(ae("redo")), 1),
                p[72] || (p[72] = f("kbd", null, "Ctrl+Shift+Z", -1))
              ], 8, hm),
              f("button", {
                type: "button",
                disabled: !c.value,
                onClick: p[19] || (p[19] = (b) => tt("actions.find"))
              }, [
                f("span", null, A(ae("find")), 1),
                p[73] || (p[73] = f("kbd", null, "Ctrl+F", -1))
              ], 8, ym),
              f("button", {
                type: "button",
                disabled: !c.value,
                onClick: p[20] || (p[20] = (b) => tt("editor.action.startFindReplaceAction"))
              }, [
                f("span", null, A(ae("replace")), 1),
                p[74] || (p[74] = f("kbd", null, "Ctrl+H", -1))
              ], 8, gm),
              p[80] || (p[80] = f("div", { class: "menu-separator" }, null, -1)),
              f("button", {
                type: "button",
                disabled: !c.value,
                onClick: p[21] || (p[21] = (b) => tt("editor.action.triggerSuggest"))
              }, [
                f("span", null, A(ae("suggest")), 1),
                p[75] || (p[75] = f("kbd", null, "Ctrl+Space", -1))
              ], 8, vm),
              f("button", {
                type: "button",
                disabled: !c.value,
                onClick: p[22] || (p[22] = (b) => tt("editor.action.triggerParameterHints"))
              }, [
                f("span", null, A(ae("parameterHints")), 1),
                p[76] || (p[76] = f("kbd", null, "Ctrl+Shift+Space", -1))
              ], 8, wm),
              f("button", {
                type: "button",
                disabled: !c.value,
                onClick: p[23] || (p[23] = (b) => tt("editor.action.formatDocument"))
              }, [
                f("span", null, A(ae("formatDocument")), 1),
                p[77] || (p[77] = f("kbd", null, "Shift+Alt+F", -1))
              ], 8, bm),
              f("button", {
                type: "button",
                disabled: !c.value,
                onClick: p[24] || (p[24] = (b) => tt("editor.action.formatSelection"))
              }, [
                f("span", null, A(ae("formatSelection")), 1),
                p[78] || (p[78] = f("kbd", null, "Ctrl+K Ctrl+F", -1))
              ], 8, km),
              f("button", {
                type: "button",
                disabled: !c.value,
                onClick: p[25] || (p[25] = (b) => tt("editor.action.trimTrailingWhitespace"))
              }, [
                f("span", null, A(ae("trimWhitespace")), 1)
              ], 8, Pm),
              f("button", {
                type: "button",
                disabled: !c.value,
                onClick: p[26] || (p[26] = (b) => tt("editor.action.commentLine"))
              }, [
                f("span", null, A(ae("toggleComment")), 1),
                p[79] || (p[79] = f("kbd", null, "Ctrl+/", -1))
              ], 8, $m)
            ])
          ])) : de("", !0)
        ]),
        f("div", Im, [
          f("button", {
            type: "button",
            onClick: p[27] || (p[27] = (b) => he("view"))
          }, "视图"),
          Y.value === "view" ? (T(), M("div", Sm, [
            f("button", {
              type: "button",
              onClick: p[28] || (p[28] = (b) => z("explorer"))
            }, [
              f("span", null, A(ee.value ? "隐藏" : "显示") + "项目资源管理器", 1),
              p[82] || (p[82] = f("kbd", null, "Ctrl+B", -1))
            ]),
            f("button", {
              type: "button",
              onClick: p[29] || (p[29] = (b) => z("bottom"))
            }, [
              f("span", null, A(Ee.value ? "隐藏" : "显示") + "底部面板", 1),
              p[83] || (p[83] = f("kbd", null, "Ctrl+J", -1))
            ]),
            f("button", {
              type: "button",
              onClick: p[30] || (p[30] = (b) => z("inspector"))
            }, [
              f("span", null, A(G.value ? "隐藏" : "显示") + "检查器", 1),
              p[84] || (p[84] = f("kbd", null, "Ctrl+Alt+I", -1))
            ]),
            p[87] || (p[87] = f("div", { class: "menu-separator" }, null, -1)),
            f("button", {
              type: "button",
              onClick: p[31] || (p[31] = (b) => Z("light"))
            }, [
              p[85] || (p[85] = f("span", null, "浅色主题", -1)),
              f("span", null, A(Re.value === "light" ? "✓" : ""), 1)
            ]),
            f("button", {
              type: "button",
              onClick: p[32] || (p[32] = (b) => Z("dark"))
            }, [
              p[86] || (p[86] = f("span", null, "深色主题", -1)),
              f("span", null, A(Re.value === "dark" ? "✓" : ""), 1)
            ])
          ])) : de("", !0)
        ]),
        f("div", qm, [
          f("button", {
            type: "button",
            onClick: p[33] || (p[33] = (b) => he("build"))
          }, "构建"),
          Y.value === "build" ? (T(), M("div", xm, [
            f("button", {
              type: "button",
              disabled: !l.value || O.value,
              onClick: p[34] || (p[34] = (b) => {
                Y.value = "", ai();
              })
            }, [...p[88] || (p[88] = [
              f("span", null, "验证项目", -1)
            ])], 8, Am),
            f("button", {
              type: "button",
              disabled: !l.value || O.value,
              onClick: p[35] || (p[35] = (b) => {
                Y.value = "", tn();
              })
            }, [...p[89] || (p[89] = [
              f("span", null, "构建功能包", -1),
              f("kbd", null, "Ctrl+Shift+B", -1)
            ])], 8, Em)
          ])) : de("", !0)
        ]),
        f("div", jm, [
          f("button", {
            type: "button",
            onClick: p[36] || (p[36] = (b) => he("run"))
          }, "运行"),
          Y.value === "run" ? (T(), M("div", Tm, [
            f("button", {
              type: "button",
              disabled: !l.value || O.value || !U.value,
              onClick: p[37] || (p[37] = (b) => {
                Y.value = "", dr();
              })
            }, [...p[90] || (p[90] = [
              f("span", null, "运行预览", -1),
              f("kbd", null, "F5", -1)
            ])], 8, Cm),
            f("button", {
              type: "button",
              disabled: !Q.value,
              onClick: p[38] || (p[38] = (b) => {
                Y.value = "", pr();
              })
            }, [...p[91] || (p[91] = [
              f("span", null, "停止预览", -1),
              f("kbd", null, "Shift+F5", -1)
            ])], 8, Om)
          ])) : de("", !0)
        ]),
        f("div", _m, [
          f("button", {
            type: "button",
            onClick: p[39] || (p[39] = (b) => he("language"))
          }, "语言"),
          Y.value === "language" ? (T(), M("div", Mm, [
            (T(), M(ie, null, Ue([{ id: "zh", name: "简体中文" }, { id: "tw", name: "繁體中文" }, { id: "en", name: "English" }, { id: "jp", name: "日本語" }], (b) => f("button", {
              key: b.id,
              type: "button",
              onClick: (V) => ne(b.id)
            }, [
              f("span", null, A(b.name), 1),
              f("span", null, A(Se.value === b.id ? "✓" : ""), 1)
            ], 8, Nm)), 64))
          ])) : de("", !0)
        ]),
        p[92] || (p[92] = f("span", { class: "menubar-spacer" }, null, -1)),
        p[93] || (p[93] = f("span", { class: "menubar-hint" }, "WebWindows 专用开发环境", -1))
      ]),
      l.value ? (T(), M("section", {
        key: 0,
        class: ue(["studio-main", C.value])
      }, [
        vt(f("aside", Lm, [
          f("div", Dm, [
            f("span", null, "项目 · " + A(l.value.displayName), 1),
            f("div", zm, [
              f("button", {
                type: "button",
                title: "新建文件",
                "aria-label": "新建文件",
                onClick: p[40] || (p[40] = (b) => cr("file"))
              }, [
                Ie(Xt, { name: "file-add" })
              ]),
              f("button", {
                type: "button",
                title: "新建目录",
                "aria-label": "新建目录",
                onClick: p[41] || (p[41] = (b) => cr("directory"))
              }, [
                Ie(Xt, { name: "folder-add" })
              ]),
              f("button", {
                type: "button",
                title: "重命名",
                "aria-label": "重命名",
                disabled: !s.value,
                onClick: oi
              }, [
                Ie(Xt, { name: "rename" })
              ], 8, Wm),
              f("button", {
                type: "button",
                title: "删除",
                "aria-label": "删除",
                disabled: !s.value,
                onClick: ba
              }, [
                Ie(Xt, { name: "delete" })
              ], 8, Rm)
            ])
          ]),
          f("div", Fm, [
            (T(!0), M(ie, null, Ue(w.value, (b) => (T(), Cr(lc, {
              key: b.path,
              node: b,
              "selected-path": s.value,
              onSelect: ur
            }, null, 8, ["node", "selected-path"]))), 128))
          ])
        ], 512), [
          [os, ee.value]
        ]),
        f("section", Hm, [
          f("nav", Vm, [
            (T(!0), M(ie, null, Ue(o.value, (b) => (T(), M("div", {
              key: b,
              class: ue(["editor-tab", { active: b === c.value }]),
              "data-i18n-ignore": "",
              "data-path": b,
              title: b,
              onAuxclick: Ks((V) => rs(b).catch(X), ["middle", "prevent"])
            }, [
              f("button", {
                type: "button",
                role: "tab",
                class: "editor-tab-label",
                "aria-selected": b === c.value,
                "aria-label": b,
                onClick: (V) => ct(b).catch(X)
              }, [
                f("span", null, A(xo(Tn)(b)), 1),
                d.value.has(b) ? (T(), M("span", {
                  key: 0,
                  class: "dirty-dot",
                  "aria-label": ae("unsaved")
                }, "•", 8, Km)) : de("", !0)
              ], 8, Um),
              f("button", {
                type: "button",
                class: "editor-tab-close",
                "aria-label": `${ae("closeSaved")}: ${b}`,
                title: ae("closeSaved"),
                onClick: (V) => rs(b).catch(X)
              }, "×", 8, Zm)
            ], 42, Bm))), 128))
          ]),
          f("div", Jm, [
            P.value?.kind === "file" ? (T(), Cr($c, {
              key: 0,
              ref_key: "editorComponent",
              ref: i,
              "project-id": l.value.uuid,
              path: c.value,
              language: q.value,
              value: n.value,
              markers: I.value,
              theme: Re.value,
              "onUpdate:value": ii,
              onSave: p[42] || (p[42] = (b) => He().then(() => Ne("已保存。")).catch(X)),
              onError: X
            }, null, 8, ["project-id", "path", "language", "value", "markers", "theme"])) : (T(), M("div", Gm, [
              p[94] || (p[94] = f("h2", null, "选择文件开始编辑", -1)),
              f("p", Xm, A(ae("emptyHint")), 1)
            ]))
          ]),
          f("footer", Ym, [
            f("span", Qm, A(c.value || "未选择文件"), 1),
            p[95] || (p[95] = f("span", { class: "status-spacer" }, null, -1)),
            f("button", {
              type: "button",
              "data-i18n-ignore": "",
              class: "editor-status-action",
              disabled: !c.value,
              title: `${ae("suggest")} (Ctrl+Space)`,
              onClick: p[43] || (p[43] = (b) => tt("editor.action.triggerSuggest"))
            }, A(ae("suggest")), 9, eh),
            f("button", {
              type: "button",
              "data-i18n-ignore": "",
              class: "editor-status-action",
              disabled: !c.value,
              title: `${ae("formatDocument")} (Shift+Alt+F)`,
              onClick: p[44] || (p[44] = (b) => tt("editor.action.formatDocument"))
            }, A(ae("format")), 9, th),
            f("span", sh, A(ae(d.value.size ? "unsaved" : "autosave")), 1),
            p[96] || (p[96] = f("span", null, "Spaces: 2", -1)),
            p[97] || (p[97] = f("span", null, "UTF-8", -1)),
            f("span", null, A(q.value), 1)
          ])
        ]),
        vt(f("aside", rh, [
          f("div", nh, [
            p[98] || (p[98] = f("span", null, "检查器", -1)),
            f("div", ih, [
              f("button", {
                type: "button",
                class: ue({ active: Pe.value === "manifest" }),
                onClick: p[45] || (p[45] = (b) => Pe.value = "manifest")
              }, "清单", 2),
              f("button", {
                type: "button",
                class: ue({ active: Pe.value === "permissions" }),
                onClick: p[46] || (p[46] = (b) => Pe.value = "permissions")
              }, "权限", 2),
              f("button", {
                type: "button",
                class: ue({ active: Pe.value === "preview" }),
                onClick: p[47] || (p[47] = (b) => Pe.value = "preview")
              }, "预览", 2)
            ])
          ]),
          vt(f("div", oh, [
            f("h2", null, "Manifest " + A(S.value === 2 ? "v2" : S.value === 1 ? "v1" : "unsupported"), 1),
            f("p", ah, "项目 UUID：" + A(l.value.uuid), 1),
            Ie(ld, {
              manifest: y.value,
              diagnostics: m.value,
              language: Se.value,
              "permission-registry": h.value,
              "broker-methods": k.value,
              "onUpdate:manifest": p[48] || (p[48] = (b) => va(b).catch(X)),
              onOpenJson: p[49] || (p[49] = (b) => ct("manifest.json").catch(X))
            }, null, 8, ["manifest", "diagnostics", "language", "permission-registry", "broker-methods"]),
            f("section", lh, [
              p[108] || (p[108] = f("h3", null, "验证结果", -1)),
              $.value ? (T(), M("dl", ch, [
                f("div", null, [
                  p[99] || (p[99] = f("dt", null, "结果", -1)),
                  f("dd", null, A($.value.passed ? "通过" : "阻止"), 1)
                ]),
                f("div", null, [
                  p[100] || (p[100] = f("dt", null, "错误", -1)),
                  f("dd", null, A($.value.errorCount), 1)
                ]),
                f("div", null, [
                  p[101] || (p[101] = f("dt", null, "警告", -1)),
                  f("dd", null, A($.value.warningCount), 1)
                ]),
                f("div", null, [
                  p[102] || (p[102] = f("dt", null, "文件", -1)),
                  f("dd", null, A($.value.packageFacts.fileCount), 1)
                ]),
                f("div", null, [
                  p[103] || (p[103] = f("dt", null, "字节", -1)),
                  f("dd", null, A($.value.packageFacts.unpackedBytes), 1)
                ])
              ])) : (T(), M("p", uh, "尚未创建 Snapshot 验证。")),
              j.value ? (T(), M(ie, { key: 2 }, [
                p[107] || (p[107] = f("h3", null, "构建结果", -1)),
                j.value.artifactReady ? (T(), M("dl", ph, [
                  f("div", null, [
                    p[104] || (p[104] = f("dt", null, "大小", -1)),
                    f("dd", null, A(j.value.zipSize) + " 字节", 1)
                  ]),
                  f("div", null, [
                    p[105] || (p[105] = f("dt", null, "文件", -1)),
                    f("dd", null, A(j.value.fileCount), 1)
                  ]),
                  f("div", fh, [
                    p[106] || (p[106] = f("dt", null, "SHA-256", -1)),
                    f("dd", null, A(j.value.sha256), 1)
                  ])
                ])) : (T(), M("p", dh, "验证未通过，没有生成可发布 ZIP。")),
                f("button", {
                  type: "button",
                  disabled: !j.value.artifactReady,
                  onClick: li
                }, "保存 ZIP 到云资料", 8, mh)
              ], 64)) : de("", !0)
            ])
          ], 512), [
            [os, Pe.value === "manifest"]
          ]),
          vt(f("div", hh, [
            p[109] || (p[109] = f("h2", null, "权限检查器", -1)),
            Ie(dd, {
              manifest: y.value,
              "permission-registry": h.value,
              "broker-methods": k.value,
              "runtime-compatibility": E.value,
              decisions: ke.value
            }, null, 8, ["manifest", "permission-registry", "broker-methods", "runtime-compatibility", "decisions"])
          ], 512), [
            [os, Pe.value === "permissions"]
          ]),
          vt(f("div", yh, [
            f("div", gh, [
              p[110] || (p[110] = f("strong", null, "开发者预览", -1)),
              Q.value ? (T(), M("span", vh, A(Q.value.state) + " · " + A(Q.value.snapshotId), 1)) : (T(), M("span", wh, "无活动会话"))
            ]),
            f("iframe", {
              ref_key: "previewHostFrame",
              ref: N,
              class: "preview-host-frame",
              src: "developer-preview-host.html?v=20260829-1",
              title: "Trusted Developer Preview Host",
              referrerpolicy: "no-referrer",
              onLoad: Pa
            }, null, 544)
          ], 512), [
            [os, Pe.value === "preview"]
          ])
        ], 512), [
          [os, G.value]
        ])
      ], 2)) : (T(), M("section", bh, [
        p[111] || (p[111] = f("h2", null, "创建第一个 WebWindows 功能", -1)),
        p[112] || (p[112] = f("p", null, "项目保存在独立 IndexedDB 工作区，不会写入正式安装或功能目录。", -1)),
        f("button", {
          class: "primary",
          type: "button",
          onClick: ut
        }, "选择模板新建功能")
      ])),
      Vt.value ? (T(), M("section", kh, [
        p[113] || (p[113] = f("div", null, [
          f("strong", null, "项目存储需要修复"),
          f("span", null, "仅在错误持续出现时使用；修复会删除此浏览器中的 Developer Studio 项目。")
        ], -1)),
        f("button", {
          type: "button",
          onClick: ka
        }, "修复项目存储")
      ])) : de("", !0),
      vt(f("section", Ph, [
        f("div", $h, [
          f("button", {
            type: "button",
            class: ue({ active: Ae.value === "problems" }),
            onClick: p[50] || (p[50] = (b) => Ae.value = "problems")
          }, [
            p[114] || (p[114] = ye("问题 ", -1)),
            f("span", null, A(L.value.length), 1)
          ], 2),
          f("button", {
            type: "button",
            class: ue({ active: Ae.value === "console" }),
            onClick: p[51] || (p[51] = (b) => Ae.value = "console")
          }, [
            p[115] || (p[115] = ye("控制台 ", -1)),
            f("span", null, A(fe.value.length), 1)
          ], 2),
          f("button", {
            type: "button",
            class: ue({ active: Ae.value === "broker" }),
            onClick: p[52] || (p[52] = (b) => Ae.value = "broker")
          }, [
            p[116] || (p[116] = ye("权限诊断 ", -1)),
            f("span", null, A(ke.value.length), 1)
          ], 2),
          p[118] || (p[118] = f("span", { class: "bottom-spacer" }, null, -1)),
          Es.value.degraded ? (T(), M("span", Ih, "⚠ 本地兼容存储")) : de("", !0),
          Ae.value === "console" ? (T(), M(ie, { key: 1 }, [
            vt(f("select", {
              "onUpdate:modelValue": p[53] || (p[53] = (b) => lt.value = b),
              "aria-label": "控制台级别"
            }, [
              p[117] || (p[117] = f("option", { value: "all" }, "全部级别", -1)),
              (T(), M(ie, null, Ue(["log", "info", "warn", "error", "debug"], (b) => f("option", {
                key: b,
                value: b
              }, A(b), 9, Sh)), 64))
            ], 512), [
              [Ju, lt.value]
            ]),
            f("button", {
              type: "button",
              onClick: $a
            }, "清除")
          ], 64)) : Ae.value === "broker" ? (T(), M("button", {
            key: 2,
            type: "button",
            onClick: Ia
          }, "清除")) : de("", !0)
        ]),
        Ae.value === "problems" ? (T(), M(ie, { key: 0 }, [
          L.value.length ? de("", !0) : (T(), M("div", qh, "当前 Snapshot 未发现问题。")),
          (T(!0), M(ie, null, Ue(L.value, (b, V) => (T(), M("button", {
            key: `${b.ruleId}:${b.path}:${V}`,
            type: "button",
            class: "problem-row",
            onClick: (me) => qa(b)
          }, [
            f("span", {
              class: ue(["problem-severity", b.severity])
            }, A(b.ruleId), 3),
            f("code", null, A(b.path), 1),
            f("span", null, A(b.message), 1)
          ], 8, xh))), 128))
        ], 64)) : Ae.value === "console" ? (T(), M(ie, { key: 1 }, [
          _.value.length ? de("", !0) : (T(), M("div", Ah, "当前开发者预览尚无控制台输出。")),
          (T(!0), M(ie, null, Ue(_.value, (b) => (T(), M("div", {
            key: `${b.sessionId}:${b.sequence}`,
            class: ue(["console-row", b.level])
          }, [
            f("time", null, A(b.timestamp), 1),
            f("strong", null, A(b.level), 1),
            f("span", null, A(Sa(b)), 1),
            f("code", null, A(b.snapshotId), 1)
          ], 2))), 128))
        ], 64)) : (T(), M(ie, { key: 2 }, [
          ke.value.length ? de("", !0) : (T(), M("div", Eh, "当前预览尚无 Broker 权限诊断。")),
          (T(!0), M(ie, null, Ue(ke.value, (b, V) => (T(), M("div", {
            key: `${b.sessionId}:${b.requestId}:${V}`,
            class: "broker-row"
          }, [
            f("time", null, A(b.timestamp), 1),
            f("code", null, A(b.method || "protocol"), 1),
            f("span", null, A(b.permission || "—"), 1),
            f("span", null, "已声明：" + A(b.declared == null ? "不适用" : b.declared ? "是" : "否"), 1),
            f("span", null, "策略：" + A(b.policyDecision), 1),
            f("span", null, "授权：" + A(b.grantState || "不适用"), 1),
            f("span", null, "能力：" + A(b.capabilityState), 1),
            f("strong", {
              class: ue(b.finalDecision)
            }, A(b.denialReason || b.resultCategory), 3)
          ]))), 128))
        ], 64))
      ], 512), [
        [os, Ee.value]
      ]),
      nt.value ? (T(), M("div", {
        key: 3,
        class: ue(["studio-status", Tt.value]),
        role: "status"
      }, A(nt.value), 3)) : de("", !0),
      J.value ? (T(), M("div", {
        key: 4,
        class: "studio-dialog-backdrop",
        onKeydown: p[58] || (p[58] = Qu((b) => nn(J.value.kind === "confirm" ? !1 : null), ["esc"]))
      }, [
        f("form", {
          class: ue(["studio-dialog", { "studio-template-dialog": J.value.kind === "template" }]),
          onSubmit: p[57] || (p[57] = Ks((b) => nn(J.value.kind === "confirm" ? !0 : J.value.value), ["prevent"]))
        }, [
          f("h2", null, A(J.value.title), 1),
          f("p", null, A(J.value.message), 1),
          J.value.kind === "template" ? (T(), M("fieldset", jh, [
            p[119] || (p[119] = f("legend", { class: "template-picker-label" }, "项目模板", -1)),
            (T(), M(ie, null, Ue(r, (b) => f("label", {
              key: b.id,
              class: ue(["studio-template-card", { selected: J.value.value === b.id }])
            }, [
              vt(f("input", {
                "onUpdate:modelValue": p[54] || (p[54] = (V) => J.value.value = V),
                type: "radio",
                name: "project-template",
                value: b.id
              }, null, 8, Th), [
                [Zu, J.value.value]
              ]),
              f("span", Ch, [
                f("strong", null, A(b.name), 1),
                f("span", null, A(b.description), 1),
                f("span", Oh, [
                  (T(!0), M(ie, null, Ue(b.apis, (V) => (T(), M("code", { key: V }, A(V), 1))), 128))
                ]),
                f("small", null, A(b.preview), 1)
              ])
            ], 2)), 64))
          ])) : de("", !0),
          J.value.kind === "text" ? vt((T(), M("input", {
            key: 1,
            "onUpdate:modelValue": p[55] || (p[55] = (b) => J.value.value = b),
            "aria-label": "输入值",
            autofocus: ""
          }, null, 512)), [
            [Ku, J.value.value]
          ]) : de("", !0),
          f("div", _h, [
            f("button", {
              type: "button",
              onClick: p[56] || (p[56] = (b) => nn(J.value.kind === "confirm" ? !1 : null))
            }, "取消"),
            f("button", Mh, A(J.value.kind === "confirm" ? "确认" : "继续"), 1)
          ])
        ], 34)
      ], 32)) : de("", !0)
    ], 2));
  }
}, Lh = /* @__PURE__ */ la(Nh, [["__scopeId", "data-v-408da7c5"]]);
sc(Lh).mount("#developer-studio-app");
export {
  Ft as a,
  Nr as g,
  xp as s,
  Cn as v
};
