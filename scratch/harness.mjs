var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/.pnpm/pad-end@1.0.2/node_modules/pad-end/index.js
var require_pad_end = __commonJS({
  "node_modules/.pnpm/pad-end@1.0.2/node_modules/pad-end/index.js"(exports, module) {
    "use strict";
    module.exports = function(string, maxLength, fillString) {
      if (string == null || maxLength == null) {
        return string;
      }
      var result = String(string);
      var targetLen = typeof maxLength === "number" ? maxLength : parseInt(maxLength, 10);
      if (isNaN(targetLen) || !isFinite(targetLen)) {
        return result;
      }
      var length = result.length;
      if (length >= targetLen) {
        return result;
      }
      var filled = fillString == null ? "" : String(fillString);
      if (filled === "") {
        filled = " ";
      }
      var fillLen = targetLen - length;
      while (filled.length < fillLen) {
        filled += filled;
      }
      var truncated = filled.length > fillLen ? filled.substr(0, fillLen) : filled;
      return result + truncated;
    };
  }
});

// node_modules/.pnpm/break_infinity.js@2.2.0/node_modules/break_infinity.js/dist/break_infinity.common.js
var require_break_infinity_common = __commonJS({
  "node_modules/.pnpm/break_infinity.js@2.2.0/node_modules/break_infinity.js/dist/break_infinity.common.js"(exports, module) {
    "use strict";
    var t;
    var n = (t = require_pad_end()) && "object" == typeof t && "default" in t ? t.default : t;
    var e = 9e15;
    var r = function() {
      for (var t2 = [], n2 = -323; n2 <= 308; n2++) t2.push(Number("1e" + n2));
      return function(n3) {
        return t2[n3 + 323];
      };
    }();
    var i = function(t2) {
      return t2 instanceof h ? t2 : new h(t2);
    };
    var o = function(t2, n2) {
      return new h().fromMantissaExponent(t2, n2);
    };
    var u = function(t2, n2) {
      return new h().fromMantissaExponent_noNormalize(t2, n2);
    };
    function s(t2, n2, e2, r2) {
      var i2 = n2.mul(e2.pow(r2));
      return h.floor(t2.div(i2).mul(e2.sub(1)).add(1).log10() / e2.log10());
    }
    function a(t2, n2, e2, r2) {
      return n2.mul(e2.pow(r2)).mul(h.sub(1, e2.pow(t2))).div(h.sub(1, e2));
    }
    var h = function() {
      function t2(n2) {
        this.mantissa = NaN, this.exponent = NaN, void 0 === n2 ? (this.m = 0, this.e = 0) : n2 instanceof t2 ? this.fromDecimal(n2) : "number" == typeof n2 ? this.fromNumber(n2) : this.fromString(n2);
      }
      return Object.defineProperty(t2.prototype, "m", { get: function() {
        return this.mantissa;
      }, set: function(t3) {
        this.mantissa = t3;
      }, enumerable: false, configurable: true }), Object.defineProperty(t2.prototype, "e", { get: function() {
        return this.exponent;
      }, set: function(t3) {
        this.exponent = t3;
      }, enumerable: false, configurable: true }), Object.defineProperty(t2.prototype, "s", { get: function() {
        return this.sign();
      }, set: function(t3) {
        if (0 === t3) return this.e = 0, void (this.m = 0);
        this.sgn() !== t3 && (this.m = -this.m);
      }, enumerable: false, configurable: true }), t2.fromMantissaExponent = function(n2, e2) {
        return new t2().fromMantissaExponent(n2, e2);
      }, t2.fromMantissaExponent_noNormalize = function(n2, e2) {
        return new t2().fromMantissaExponent_noNormalize(n2, e2);
      }, t2.fromDecimal = function(n2) {
        return new t2().fromDecimal(n2);
      }, t2.fromNumber = function(n2) {
        return new t2().fromNumber(n2);
      }, t2.fromString = function(n2) {
        return new t2().fromString(n2);
      }, t2.fromValue = function(n2) {
        return new t2().fromValue(n2);
      }, t2.fromValue_noAlloc = function(n2) {
        return n2 instanceof t2 ? n2 : new t2(n2);
      }, t2.abs = function(t3) {
        return i(t3).abs();
      }, t2.neg = function(t3) {
        return i(t3).neg();
      }, t2.negate = function(t3) {
        return i(t3).neg();
      }, t2.negated = function(t3) {
        return i(t3).neg();
      }, t2.sign = function(t3) {
        return i(t3).sign();
      }, t2.sgn = function(t3) {
        return i(t3).sign();
      }, t2.round = function(t3) {
        return i(t3).round();
      }, t2.floor = function(t3) {
        return i(t3).floor();
      }, t2.ceil = function(t3) {
        return i(t3).ceil();
      }, t2.trunc = function(t3) {
        return i(t3).trunc();
      }, t2.add = function(t3, n2) {
        return i(t3).add(n2);
      }, t2.plus = function(t3, n2) {
        return i(t3).add(n2);
      }, t2.sub = function(t3, n2) {
        return i(t3).sub(n2);
      }, t2.subtract = function(t3, n2) {
        return i(t3).sub(n2);
      }, t2.minus = function(t3, n2) {
        return i(t3).sub(n2);
      }, t2.mul = function(t3, n2) {
        return i(t3).mul(n2);
      }, t2.multiply = function(t3, n2) {
        return i(t3).mul(n2);
      }, t2.times = function(t3, n2) {
        return i(t3).mul(n2);
      }, t2.div = function(t3, n2) {
        return i(t3).div(n2);
      }, t2.divide = function(t3, n2) {
        return i(t3).div(n2);
      }, t2.recip = function(t3) {
        return i(t3).recip();
      }, t2.reciprocal = function(t3) {
        return i(t3).recip();
      }, t2.reciprocate = function(t3) {
        return i(t3).reciprocate();
      }, t2.cmp = function(t3, n2) {
        return i(t3).cmp(n2);
      }, t2.compare = function(t3, n2) {
        return i(t3).cmp(n2);
      }, t2.eq = function(t3, n2) {
        return i(t3).eq(n2);
      }, t2.equals = function(t3, n2) {
        return i(t3).eq(n2);
      }, t2.neq = function(t3, n2) {
        return i(t3).neq(n2);
      }, t2.notEquals = function(t3, n2) {
        return i(t3).notEquals(n2);
      }, t2.lt = function(t3, n2) {
        return i(t3).lt(n2);
      }, t2.lte = function(t3, n2) {
        return i(t3).lte(n2);
      }, t2.gt = function(t3, n2) {
        return i(t3).gt(n2);
      }, t2.gte = function(t3, n2) {
        return i(t3).gte(n2);
      }, t2.max = function(t3, n2) {
        return i(t3).max(n2);
      }, t2.min = function(t3, n2) {
        return i(t3).min(n2);
      }, t2.clamp = function(t3, n2, e2) {
        return i(t3).clamp(n2, e2);
      }, t2.clampMin = function(t3, n2) {
        return i(t3).clampMin(n2);
      }, t2.clampMax = function(t3, n2) {
        return i(t3).clampMax(n2);
      }, t2.cmp_tolerance = function(t3, n2, e2) {
        return i(t3).cmp_tolerance(n2, e2);
      }, t2.compare_tolerance = function(t3, n2, e2) {
        return i(t3).cmp_tolerance(n2, e2);
      }, t2.eq_tolerance = function(t3, n2, e2) {
        return i(t3).eq_tolerance(n2, e2);
      }, t2.equals_tolerance = function(t3, n2, e2) {
        return i(t3).eq_tolerance(n2, e2);
      }, t2.neq_tolerance = function(t3, n2, e2) {
        return i(t3).neq_tolerance(n2, e2);
      }, t2.notEquals_tolerance = function(t3, n2, e2) {
        return i(t3).notEquals_tolerance(n2, e2);
      }, t2.lt_tolerance = function(t3, n2, e2) {
        return i(t3).lt_tolerance(n2, e2);
      }, t2.lte_tolerance = function(t3, n2, e2) {
        return i(t3).lte_tolerance(n2, e2);
      }, t2.gt_tolerance = function(t3, n2, e2) {
        return i(t3).gt_tolerance(n2, e2);
      }, t2.gte_tolerance = function(t3, n2, e2) {
        return i(t3).gte_tolerance(n2, e2);
      }, t2.log10 = function(t3) {
        return i(t3).log10();
      }, t2.absLog10 = function(t3) {
        return i(t3).absLog10();
      }, t2.pLog10 = function(t3) {
        return i(t3).pLog10();
      }, t2.log = function(t3, n2) {
        return i(t3).log(n2);
      }, t2.log2 = function(t3) {
        return i(t3).log2();
      }, t2.ln = function(t3) {
        return i(t3).ln();
      }, t2.logarithm = function(t3, n2) {
        return i(t3).logarithm(n2);
      }, t2.pow10 = function(t3) {
        return Number.isInteger(t3) ? u(1, t3) : o(Math.pow(10, t3 % 1), Math.trunc(t3));
      }, t2.pow = function(t3, n2) {
        return "number" == typeof t3 && 10 === t3 && "number" == typeof n2 && Number.isInteger(n2) ? u(1, n2) : i(t3).pow(n2);
      }, t2.exp = function(t3) {
        return i(t3).exp();
      }, t2.sqr = function(t3) {
        return i(t3).sqr();
      }, t2.sqrt = function(t3) {
        return i(t3).sqrt();
      }, t2.cube = function(t3) {
        return i(t3).cube();
      }, t2.cbrt = function(t3) {
        return i(t3).cbrt();
      }, t2.dp = function(t3) {
        return i(t3).dp();
      }, t2.decimalPlaces = function(t3) {
        return i(t3).dp();
      }, t2.affordGeometricSeries = function(t3, n2, e2, r2) {
        return s(i(t3), i(n2), i(e2), r2);
      }, t2.sumGeometricSeries = function(t3, n2, e2, r2) {
        return a(t3, i(n2), i(e2), r2);
      }, t2.affordArithmeticSeries = function(t3, n2, e2, r2) {
        return function(t4, n3, e3, r3) {
          var i2 = n3.add(r3.mul(e3)).sub(e3.div(2)), o2 = i2.pow(2);
          return i2.neg().add(o2.add(e3.mul(t4).mul(2)).sqrt()).div(e3).floor();
        }(i(t3), i(n2), i(e2), i(r2));
      }, t2.sumArithmeticSeries = function(t3, n2, e2, r2) {
        return function(t4, n3, e3, r3) {
          var i2 = n3.add(r3.mul(e3));
          return t4.div(2).mul(i2.mul(2).plus(t4.sub(1).mul(e3)));
        }(i(t3), i(n2), i(e2), i(r2));
      }, t2.efficiencyOfPurchase = function(t3, n2, e2) {
        return function(t4, n3, e3) {
          return t4.div(n3).add(t4.div(e3));
        }(i(t3), i(n2), i(e2));
      }, t2.randomDecimalForTesting = function(t3) {
        if (20 * Math.random() < 1) return u(0, 0);
        var n2 = 10 * Math.random();
        10 * Math.random() < 1 && (n2 = Math.round(n2)), n2 *= Math.sign(2 * Math.random() - 1);
        var e2 = Math.floor(Math.random() * t3 * 2) - t3;
        return o(n2, e2);
      }, t2.prototype.normalize = function() {
        if (this.m >= 1 && this.m < 10) return this;
        if (0 === this.m) return this.m = 0, this.e = 0, this;
        var t3 = Math.floor(Math.log10(Math.abs(this.m)));
        return this.m = -324 === t3 ? 10 * this.m / 1e-323 : this.m / r(t3), this.e += t3, this;
      }, t2.prototype.fromMantissaExponent = function(t3, n2) {
        return isFinite(t3) && isFinite(n2) ? (this.m = t3, this.e = n2, this.normalize(), this) : (t3 = Number.NaN, n2 = Number.NaN, this);
      }, t2.prototype.fromMantissaExponent_noNormalize = function(t3, n2) {
        return this.m = t3, this.e = n2, this;
      }, t2.prototype.fromDecimal = function(t3) {
        return this.m = t3.m, this.e = t3.e, this;
      }, t2.prototype.fromNumber = function(t3) {
        return isNaN(t3) ? (this.m = Number.NaN, this.e = Number.NaN) : t3 === Number.POSITIVE_INFINITY ? (this.m = 1, this.e = e) : t3 === Number.NEGATIVE_INFINITY ? (this.m = -1, this.e = e) : 0 === t3 ? (this.m = 0, this.e = 0) : (this.e = Math.floor(Math.log10(Math.abs(t3))), this.m = -324 === this.e ? 10 * t3 / 1e-323 : t3 / r(this.e), this.normalize()), this;
      }, t2.prototype.fromString = function(t3) {
        if (-1 !== t3.indexOf("e")) {
          var n2 = t3.split("e");
          this.m = parseFloat(n2[0]), this.e = parseFloat(n2[1]), this.normalize();
        } else if ("NaN" === t3) this.m = Number.NaN, this.e = Number.NaN;
        else if (this.fromNumber(parseFloat(t3)), isNaN(this.m)) throw Error("[DecimalError] Invalid argument: " + t3);
        return this;
      }, t2.prototype.fromValue = function(n2) {
        return n2 instanceof t2 ? this.fromDecimal(n2) : "number" == typeof n2 ? this.fromNumber(n2) : "string" == typeof n2 ? this.fromString(n2) : (this.m = 0, this.e = 0, this);
      }, t2.prototype.toNumber = function() {
        if (!isFinite(this.e)) return Number.NaN;
        if (this.e > 308) return this.m > 0 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
        if (this.e < -324) return 0;
        if (-324 === this.e) return this.m > 0 ? 5e-324 : -5e-324;
        var t3 = this.m * r(this.e);
        if (!isFinite(t3) || this.e < 0) return t3;
        var n2 = Math.round(t3);
        return Math.abs(n2 - t3) < 1e-10 ? n2 : t3;
      }, t2.prototype.mantissaWithDecimalPlaces = function(t3) {
        if (isNaN(this.m) || isNaN(this.e)) return Number.NaN;
        if (0 === this.m) return 0;
        var n2 = t3 + 1, e2 = Math.ceil(Math.log10(Math.abs(this.m))), r2 = Math.round(this.m * Math.pow(10, n2 - e2)) * Math.pow(10, e2 - n2);
        return parseFloat(r2.toFixed(Math.max(n2 - e2, 0)));
      }, t2.prototype.toString = function() {
        return isNaN(this.m) || isNaN(this.e) ? "NaN" : this.e >= e ? this.m > 0 ? "Infinity" : "-Infinity" : this.e <= -e || 0 === this.m ? "0" : this.e < 21 && this.e > -7 ? this.toNumber().toString() : this.m + "e" + (this.e >= 0 ? "+" : "") + this.e;
      }, t2.prototype.toExponential = function(t3) {
        if (isNaN(this.m) || isNaN(this.e)) return "NaN";
        if (this.e >= e) return this.m > 0 ? "Infinity" : "-Infinity";
        if (this.e <= -e || 0 === this.m) return "0" + (t3 > 0 ? n(".", t3 + 1, "0") : "") + "e+0";
        if (this.e > -324 && this.e < 308) return this.toNumber().toExponential(t3);
        isFinite(t3) || (t3 = 17);
        var r2 = t3 + 1, i2 = Math.max(1, Math.ceil(Math.log10(Math.abs(this.m))));
        return (Math.round(this.m * Math.pow(10, r2 - i2)) * Math.pow(10, i2 - r2)).toFixed(Math.max(r2 - i2, 0)) + "e" + (this.e >= 0 ? "+" : "") + this.e;
      }, t2.prototype.toFixed = function(t3) {
        return isNaN(this.m) || isNaN(this.e) ? "NaN" : this.e >= e ? this.m > 0 ? "Infinity" : "-Infinity" : this.e <= -e || 0 === this.m ? "0" + (t3 > 0 ? n(".", t3 + 1, "0") : "") : this.e >= 17 ? this.m.toString().replace(".", "").padEnd(this.e + 1, "0") + (t3 > 0 ? n(".", t3 + 1, "0") : "") : this.toNumber().toFixed(t3);
      }, t2.prototype.toPrecision = function(t3) {
        return this.e <= -7 ? this.toExponential(t3 - 1) : t3 > this.e ? this.toFixed(t3 - this.e - 1) : this.toExponential(t3 - 1);
      }, t2.prototype.valueOf = function() {
        return this.toString();
      }, t2.prototype.toJSON = function() {
        return this.toString();
      }, t2.prototype.toStringWithDecimalPlaces = function(t3) {
        return this.toExponential(t3);
      }, t2.prototype.abs = function() {
        return u(Math.abs(this.m), this.e);
      }, t2.prototype.neg = function() {
        return u(-this.m, this.e);
      }, t2.prototype.negate = function() {
        return this.neg();
      }, t2.prototype.negated = function() {
        return this.neg();
      }, t2.prototype.sign = function() {
        return Math.sign(this.m);
      }, t2.prototype.sgn = function() {
        return this.sign();
      }, t2.prototype.round = function() {
        return this.e < -1 ? new t2(0) : this.e < 17 ? new t2(Math.round(this.toNumber())) : this;
      }, t2.prototype.floor = function() {
        return this.e < -1 ? Math.sign(this.m) >= 0 ? new t2(0) : new t2(-1) : this.e < 17 ? new t2(Math.floor(this.toNumber())) : this;
      }, t2.prototype.ceil = function() {
        return this.e < -1 ? Math.sign(this.m) > 0 ? new t2(1) : new t2(0) : this.e < 17 ? new t2(Math.ceil(this.toNumber())) : this;
      }, t2.prototype.trunc = function() {
        return this.e < 0 ? new t2(0) : this.e < 17 ? new t2(Math.trunc(this.toNumber())) : this;
      }, t2.prototype.add = function(t3) {
        var n2, e2, u2 = i(t3);
        if (0 === this.m) return u2;
        if (0 === u2.m) return this;
        if (this.e >= u2.e ? (n2 = this, e2 = u2) : (n2 = u2, e2 = this), n2.e - e2.e > 17) return n2;
        var s2 = Math.round(1e14 * n2.m + 1e14 * e2.m * r(e2.e - n2.e));
        return o(s2, n2.e - 14);
      }, t2.prototype.plus = function(t3) {
        return this.add(t3);
      }, t2.prototype.sub = function(t3) {
        return this.add(i(t3).neg());
      }, t2.prototype.subtract = function(t3) {
        return this.sub(t3);
      }, t2.prototype.minus = function(t3) {
        return this.sub(t3);
      }, t2.prototype.mul = function(n2) {
        if ("number" == typeof n2) return n2 < 1e307 && n2 > -1e307 ? o(this.m * n2, this.e) : o(1e-307 * this.m * n2, this.e + 307);
        var e2 = "string" == typeof n2 ? new t2(n2) : n2;
        return o(this.m * e2.m, this.e + e2.e);
      }, t2.prototype.multiply = function(t3) {
        return this.mul(t3);
      }, t2.prototype.times = function(t3) {
        return this.mul(t3);
      }, t2.prototype.div = function(t3) {
        return this.mul(i(t3).recip());
      }, t2.prototype.divide = function(t3) {
        return this.div(t3);
      }, t2.prototype.divideBy = function(t3) {
        return this.div(t3);
      }, t2.prototype.dividedBy = function(t3) {
        return this.div(t3);
      }, t2.prototype.recip = function() {
        return o(1 / this.m, -this.e);
      }, t2.prototype.reciprocal = function() {
        return this.recip();
      }, t2.prototype.reciprocate = function() {
        return this.recip();
      }, t2.prototype.cmp = function(t3) {
        var n2 = i(t3);
        if (0 === this.m) {
          if (0 === n2.m) return 0;
          if (n2.m < 0) return 1;
          if (n2.m > 0) return -1;
        }
        if (0 === n2.m) {
          if (this.m < 0) return -1;
          if (this.m > 0) return 1;
        }
        if (this.m > 0) return n2.m < 0 || this.e > n2.e ? 1 : this.e < n2.e ? -1 : this.m > n2.m ? 1 : this.m < n2.m ? -1 : 0;
        if (this.m < 0) return n2.m > 0 || this.e > n2.e ? -1 : this.e < n2.e || this.m > n2.m ? 1 : this.m < n2.m ? -1 : 0;
        throw Error("Unreachable code");
      }, t2.prototype.compare = function(t3) {
        return this.cmp(t3);
      }, t2.prototype.eq = function(t3) {
        var n2 = i(t3);
        return this.e === n2.e && this.m === n2.m;
      }, t2.prototype.equals = function(t3) {
        return this.eq(t3);
      }, t2.prototype.neq = function(t3) {
        return !this.eq(t3);
      }, t2.prototype.notEquals = function(t3) {
        return this.neq(t3);
      }, t2.prototype.lt = function(t3) {
        var n2 = i(t3);
        return 0 === this.m ? n2.m > 0 : 0 === n2.m ? this.m <= 0 : this.e === n2.e ? this.m < n2.m : this.m > 0 ? n2.m > 0 && this.e < n2.e : n2.m > 0 || this.e > n2.e;
      }, t2.prototype.lte = function(t3) {
        return !this.gt(t3);
      }, t2.prototype.gt = function(t3) {
        var n2 = i(t3);
        return 0 === this.m ? n2.m < 0 : 0 === n2.m ? this.m > 0 : this.e === n2.e ? this.m > n2.m : this.m > 0 ? n2.m < 0 || this.e > n2.e : n2.m < 0 && this.e < n2.e;
      }, t2.prototype.gte = function(t3) {
        return !this.lt(t3);
      }, t2.prototype.max = function(t3) {
        var n2 = i(t3);
        return this.lt(n2) ? n2 : this;
      }, t2.prototype.min = function(t3) {
        var n2 = i(t3);
        return this.gt(n2) ? n2 : this;
      }, t2.prototype.clamp = function(t3, n2) {
        return this.max(t3).min(n2);
      }, t2.prototype.clampMin = function(t3) {
        return this.max(t3);
      }, t2.prototype.clampMax = function(t3) {
        return this.min(t3);
      }, t2.prototype.cmp_tolerance = function(t3, n2) {
        var e2 = i(t3);
        return this.eq_tolerance(e2, n2) ? 0 : this.cmp(e2);
      }, t2.prototype.compare_tolerance = function(t3, n2) {
        return this.cmp_tolerance(t3, n2);
      }, t2.prototype.eq_tolerance = function(n2, e2) {
        var r2 = i(n2);
        return t2.lte(this.sub(r2).abs(), t2.max(this.abs(), r2.abs()).mul(e2));
      }, t2.prototype.equals_tolerance = function(t3, n2) {
        return this.eq_tolerance(t3, n2);
      }, t2.prototype.neq_tolerance = function(t3, n2) {
        return !this.eq_tolerance(t3, n2);
      }, t2.prototype.notEquals_tolerance = function(t3, n2) {
        return this.neq_tolerance(t3, n2);
      }, t2.prototype.lt_tolerance = function(t3, n2) {
        var e2 = i(t3);
        return !this.eq_tolerance(e2, n2) && this.lt(e2);
      }, t2.prototype.lte_tolerance = function(t3, n2) {
        var e2 = i(t3);
        return this.eq_tolerance(e2, n2) || this.lt(e2);
      }, t2.prototype.gt_tolerance = function(t3, n2) {
        var e2 = i(t3);
        return !this.eq_tolerance(e2, n2) && this.gt(e2);
      }, t2.prototype.gte_tolerance = function(t3, n2) {
        var e2 = i(t3);
        return this.eq_tolerance(e2, n2) || this.gt(e2);
      }, t2.prototype.log10 = function() {
        return this.e + Math.log10(this.m);
      }, t2.prototype.absLog10 = function() {
        return this.e + Math.log10(Math.abs(this.m));
      }, t2.prototype.pLog10 = function() {
        return this.m <= 0 || this.e < 0 ? 0 : this.log10();
      }, t2.prototype.log = function(t3) {
        return Math.LN10 / Math.log(t3) * this.log10();
      }, t2.prototype.log2 = function() {
        return 3.321928094887362 * this.log10();
      }, t2.prototype.ln = function() {
        return 2.302585092994045 * this.log10();
      }, t2.prototype.logarithm = function(t3) {
        return this.log(t3);
      }, t2.prototype.pow = function(n2) {
        var e2, r2 = n2 instanceof t2 ? n2.toNumber() : n2, i2 = this.e * r2;
        if (Number.isSafeInteger(i2) && (e2 = Math.pow(this.m, r2), isFinite(e2) && 0 !== e2)) return o(e2, i2);
        var u2 = Math.trunc(i2), s2 = i2 - u2;
        if (e2 = Math.pow(10, r2 * Math.log10(this.m) + s2), isFinite(e2) && 0 !== e2) return o(e2, u2);
        var a2 = t2.pow10(r2 * this.absLog10());
        return -1 === this.sign() ? 1 === Math.abs(r2 % 2) ? a2.neg() : 0 === Math.abs(r2 % 2) ? a2 : new t2(Number.NaN) : a2;
      }, t2.prototype.pow_base = function(t3) {
        return i(t3).pow(this);
      }, t2.prototype.factorial = function() {
        var n2 = this.toNumber() + 1;
        return t2.pow(n2 / Math.E * Math.sqrt(n2 * Math.sinh(1 / n2) + 1 / (810 * Math.pow(n2, 6))), n2).mul(Math.sqrt(2 * Math.PI / n2));
      }, t2.prototype.exp = function() {
        var n2 = this.toNumber();
        return -706 < n2 && n2 < 709 ? t2.fromNumber(Math.exp(n2)) : t2.pow(Math.E, n2);
      }, t2.prototype.sqr = function() {
        return o(Math.pow(this.m, 2), 2 * this.e);
      }, t2.prototype.sqrt = function() {
        return this.m < 0 ? new t2(Number.NaN) : this.e % 2 != 0 ? o(3.16227766016838 * Math.sqrt(this.m), Math.floor(this.e / 2)) : o(Math.sqrt(this.m), Math.floor(this.e / 2));
      }, t2.prototype.cube = function() {
        return o(Math.pow(this.m, 3), 3 * this.e);
      }, t2.prototype.cbrt = function() {
        var t3 = 1, n2 = this.m;
        n2 < 0 && (t3 = -1, n2 = -n2);
        var e2 = t3 * Math.pow(n2, 1 / 3), r2 = this.e % 3;
        return o(1 === r2 || -1 === r2 ? 2.154434690031883 * e2 : 0 !== r2 ? 4.641588833612778 * e2 : e2, Math.floor(this.e / 3));
      }, t2.prototype.sinh = function() {
        return this.exp().sub(this.negate().exp()).div(2);
      }, t2.prototype.cosh = function() {
        return this.exp().add(this.negate().exp()).div(2);
      }, t2.prototype.tanh = function() {
        return this.sinh().div(this.cosh());
      }, t2.prototype.asinh = function() {
        return t2.ln(this.add(this.sqr().add(1).sqrt()));
      }, t2.prototype.acosh = function() {
        return t2.ln(this.add(this.sqr().sub(1).sqrt()));
      }, t2.prototype.atanh = function() {
        return this.abs().gte(1) ? Number.NaN : t2.ln(this.add(1).div(new t2(1).sub(this))) / 2;
      }, t2.prototype.ascensionPenalty = function(t3) {
        return 0 === t3 ? this : this.pow(Math.pow(10, -t3));
      }, t2.prototype.egg = function() {
        return this.add(9);
      }, t2.prototype.lessThanOrEqualTo = function(t3) {
        return this.cmp(t3) < 1;
      }, t2.prototype.lessThan = function(t3) {
        return this.cmp(t3) < 0;
      }, t2.prototype.greaterThanOrEqualTo = function(t3) {
        return this.cmp(t3) > -1;
      }, t2.prototype.greaterThan = function(t3) {
        return this.cmp(t3) > 0;
      }, t2.prototype.decimalPlaces = function() {
        return this.dp();
      }, t2.prototype.dp = function() {
        if (!isFinite(this.mantissa)) return NaN;
        if (this.exponent >= 17) return 0;
        for (var t3 = this.mantissa, n2 = -this.exponent, e2 = 1; Math.abs(Math.round(t3 * e2) / e2 - t3) > 1e-10; ) e2 *= 10, n2++;
        return n2 > 0 ? n2 : 0;
      }, Object.defineProperty(t2, "MAX_VALUE", { get: function() {
        return c;
      }, enumerable: false, configurable: true }), Object.defineProperty(t2, "MIN_VALUE", { get: function() {
        return p;
      }, enumerable: false, configurable: true }), Object.defineProperty(t2, "NUMBER_MAX_VALUE", { get: function() {
        return f;
      }, enumerable: false, configurable: true }), Object.defineProperty(t2, "NUMBER_MIN_VALUE", { get: function() {
        return m;
      }, enumerable: false, configurable: true }), t2;
    }();
    var c = u(1, e);
    var p = u(1, -e);
    var f = i(Number.MAX_VALUE);
    var m = i(Number.MIN_VALUE);
    module.exports = h;
  }
});

// src/lib/decimal.ts
var import_break_infinity = __toESM(require_break_infinity_common(), 1);
function d(value) {
  return new import_break_infinity.default(value);
}
var ZERO = d(0);
var ONE = d(1);

// src/content/quest-book.ts
var REMOVED_GOAL_IDS = [
  "q-wood",
  "q-stone",
  "q-bench",
  "q-pick",
  "q-ore",
  "q-charcoal",
  "q-ingots",
  "q-bronze"
];
var EMPTY = { kind: "all", terms: [] };
var STEAM_PROOF = {
  kind: "proof",
  recipeId: "steam-smelt-copper",
  batches: 6,
  ticks: 30,
  output: { copperIngot: d(12) }
};
var QUESTS = [
  {
    id: "q-tut-table",
    title: "Crafting Time",
    description: "A flat surface turns scavenged material into tools.",
    reward: "Crafting Table installed.",
    glyph: "bench",
    chapter: "Tutorial",
    prerequisite: EMPTY,
    objectives: [{ label: "Install the Crafting Table", event: { kind: "install", stationId: "workbench", target: 1 } }]
  },
  {
    id: "q-tut-flint",
    title: "Where's the Flint?",
    description: "Sparks for the fire starter live in gravel \u2014 scavenge the Forest floor.",
    reward: "2 gravel dug \u2014 sparks in hand.",
    glyph: "ore",
    chapter: "Tutorial",
    prerequisite: { kind: "fact", id: "q-tut-table" },
    objectives: [{ label: "Collect gravel \xD72 in the Forest", event: { kind: "gather", sourceId: "forest-gravel", target: 2 } }]
  },
  {
    id: "q-tut-tools",
    title: "Tools",
    description: "Flint is the first pick head \u2014 craft it from gravel at the bench, then forge the Flint pickaxe in Production.",
    reward: "Flint pickaxe forged \u2014 the first tool is ready.",
    glyph: "pick",
    chapter: "Tutorial",
    prerequisite: { kind: "fact", id: "q-tut-flint" },
    objectives: [
      { label: "Craft Flint pickaxe \xD71", event: { kind: "pickaxe", tier: 1, target: 1 } }
    ]
  },
  {
    id: "q-tut-stone",
    title: "Get That Stone",
    description: "With a Flint pickaxe in hand, the pit face gives up loose cobblestone for the building works.",
    reward: "32 cobblestone banked for the furnace works.",
    glyph: "ore",
    chapter: "Tutorial",
    prerequisite: { kind: "fact", id: "q-tut-tools" },
    objectives: [{ label: "Gather cobblestone \xD732 in the Mine", event: { kind: "gather", sourceId: "mine-stone", target: 32 } }]
  },
  {
    id: "q-tut-leather",
    title: "Rest in Pieces",
    description: "Placeholder hide-and-scavenge stand-in \u2014 the field cache yields leather until the herds arrive.",
    reward: "Placeholder hide-and-scavenge stand-in \u2014 the field cache yields leather until the herds arrive.",
    glyph: "wood",
    chapter: "Tutorial",
    prerequisite: { kind: "fact", id: "q-tut-stone" },
    objectives: [{ label: "Scavenge the field for leather \xD73", event: { kind: "gather", sourceId: "field-scavenge", target: 3 } }]
  },
  {
    id: "q-tut-wool",
    title: "Fluffy and Red",
    description: "Placeholder fiber stand-in \u2014 the field cache yields wool until the flocks arrive.",
    reward: "Placeholder fiber stand-in \u2014 the field cache yields wool until the flocks arrive.",
    glyph: "wood",
    chapter: "Tutorial",
    prerequisite: { kind: "fact", id: "q-tut-leather" },
    objectives: [{ label: "Scavenge the field for wool \xD73", event: { kind: "gather", sourceId: "field-scavenge", target: 3 } }]
  },
  {
    id: "q-tut-fire",
    title: "Fire, Fire, Grandpa!",
    description: "Raise the flint-and-cobblestone hearth and light it \u2014 the first fire of the valley.",
    reward: "Furnace installed \u2014 fire, fire, grandpa!",
    glyph: "furnace",
    chapter: "Tutorial",
    prerequisite: { kind: "fact", id: "q-tut-wool" },
    objectives: [{ label: "Install the furnace", event: { kind: "install", stationId: "furnace", target: 1 } }]
  },
  {
    id: "q-t0-sand",
    title: "Sand: The Gathering",
    description: "Sand is the Stone Age's root \u2014 gather it from the forest floor for bricks and glasswork.",
    reward: "64 sand banked \u2014 coke oven bricks are within reach.",
    glyph: "ore",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-tut-fire" },
    objectives: [{ label: "Gather sand \xD764 in the Forest", event: { kind: "gather", sourceId: "forest-sand", target: 64 } }]
  },
  {
    id: "q-t0-clay",
    title: "Clay: The Gathering",
    description: "Clay lines the riverbanks. Dig it for bricks, buckets and heat-proof gloves.",
    reward: "64 clay banked \u2014 bricks, buckets and gloves await.",
    glyph: "ore",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-tut-fire" },
    objectives: [{ label: "Gather clay \xD764 in the Forest", event: { kind: "gather", sourceId: "forest-clay", target: 64 } }]
  },
  {
    id: "q-t0-coke-oven",
    title: "Getting (Char)coal",
    description: "Shape Unfired Coke Oven Bricks from clay and sand with a wooden form, fire them in the furnace, then craft the controller, casings and hatch and assemble the Coke Oven \u2014 the dreamcraft chain that turns wood and coal into fuel.",
    reward: "Coke Oven multiblock assembled. Wood becomes charcoal; coal becomes coke; every run also yields creosote oil.",
    glyph: "furnace",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-sand" },
    objectives: [
      { label: "Shape Unfired Coke Oven Bricks \xD737", event: { kind: "recipe", recipeId: "craft-unfired-coke-oven-brick", target: 37 } },
      { label: "Install the Coke Oven", event: { kind: "install", stationId: "coke-oven", target: 1 } }
    ]
  },
  {
    id: "q-t0-coke-fuel",
    title: "Finally, Some Powerful Fuel",
    description: "Charcoal from the coke oven \u2014 the Stone Age's first true fuel.",
    reward: "1 charcoal \u2014 the Stone Age's first true fuel.",
    glyph: "furnace",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-coke-oven" },
    objectives: [{ label: "Complete a charcoal batch (charcoal \xD71)", event: { kind: "recipe", recipeId: "make-charcoal", target: 1 } }]
  },
  {
    id: "q-t0-copper-sky",
    title: "Copper Sky, Iron Curtain",
    description: "Flint in hand, the curtain lifts \u2014 copper, tin and coal veins open.",
    reward: "Flint in hand, the curtain lifts \u2014 copper, tin and coal veins open.",
    glyph: "ore",
    chapter: "Stone Age",
    prerequisite: { kind: "all", terms: [{ kind: "fact", id: "q-t0-sand" }, { kind: "fact", id: "q-t0-clay" }] },
    objectives: [{ label: "Collect gravel \xD73 in the Forest", event: { kind: "gather", sourceId: "forest-gravel", target: 3 } }]
  },
  {
    id: "q-t0-basic-processing",
    title: "Basic Processing",
    description: "Bank loose cobblestone from the pit face \u2014 every Stone Age machine starts as rubble.",
    reward: "12 cobblestone banked for the processing works.",
    glyph: "ore",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-copper-sky" },
    objectives: [{ label: "Gather cobblestone \xD712 in the Mine", event: { kind: "gather", sourceId: "mine-stone", target: 12 } }]
  },
  {
    id: "q-t0-mortar",
    title: "Macerator v0.1 Alpha",
    description: "Carve a mortar from stone and flint \u2014 the hand-cranked equivalent of a macerator.",
    reward: "Mortar installed \u2014 the hand-cranked macerator equivalent.",
    glyph: "bench",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-basic-processing" },
    objectives: [{ label: "Craft a mortar", event: { kind: "recipe", recipeId: "craft-mortar", target: 1 } }]
  },
  {
    id: "q-t0-barrel",
    title: "Something to Carry Liquids",
    description: "Shape a clay bucket and fire it in the furnace to finally carry liquids.",
    reward: "A fired clay bucket \u2014 something to carry liquids.",
    glyph: "bench",
    chapter: "Stone Age",
    prerequisite: { kind: "all", terms: [{ kind: "fact", id: "q-t0-mortar" }, { kind: "fact", id: "q-t0-clay" }] },
    objectives: [
      { label: "Shape a clay bucket", event: { kind: "recipe", recipeId: "craft-clay-bucket", target: 1 } },
      { label: "Fire the clay bucket", event: { kind: "recipe", recipeId: "fire-clay-bucket", target: 1 } }
    ]
  },
  {
    id: "q-t0-paper",
    title: "Book Parts",
    description: "Turn wood into pulp at the lathe and press paper \u2014 the parts of a book.",
    reward: "32 pulp and 8 paper \u2014 the book parts are yours.",
    glyph: "book",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-barrel" },
    objectives: [
      { label: "Complete 16 pulp batches (wood-pulp \xD732)", event: { kind: "recipe", recipeId: "lathe-pulp", target: 16 } },
      { label: "Craft paper \xD78", event: { kind: "recipe", recipeId: "craft-paper", target: 8 } }
    ]
  },
  {
    id: "q-t0-upgrade",
    title: "Upgrade 2.0",
    description: "Haul bulk cobblestone for the upgrade works. The crafting table wants a wider bench.",
    reward: "128 cobblestone banked for the upgrade works.",
    glyph: "ore",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-copper-sky" },
    objectives: [{ label: "Gather cobblestone \xD7128 in the Mine", event: { kind: "gather", sourceId: "mine-stone", target: 128 } }]
  },
  {
    id: "q-t0-cotton",
    title: "Cotton, Cotton and More Cotton",
    description: "Scavenge the field cache for cotton and string \u2014 placeholder fibers until the farms and flocks arrive.",
    reward: "Cotton and string scavenged \u2014 placeholder fibers until the farms and flocks arrive.",
    glyph: "wood",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-upgrade" },
    objectives: [
      { label: "Scavenge the field for cotton \xD72", event: { kind: "gather", sourceId: "field-scavenge", target: 2 } },
      { label: "Scavenge the field for string \xD72", event: { kind: "gather", sourceId: "field-scavenge", target: 2 } }
    ]
  },
  {
    id: "q-t0-iron",
    title: "Getting Iron",
    description: "Smelt iron ore into ingots \u2014 the metal of tools, crowbars and blast-furnace bricks.",
    reward: "36 iron ingots \u2014 the tool metal is secured.",
    glyph: "ingot",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-upgrade" },
    objectives: [{ label: "Complete 36 iron smelts (iron ingots \xD736)", event: { kind: "smelt", ingotId: "ironIngot", target: 36 } }]
  },
  {
    id: "q-t0-zinc",
    title: "Options For Finding Zinc",
    description: "Guidance: zinc lies beyond the Stone Age. Prospect later, when the veins run deeper.",
    reward: "Guidance noted \u2014 zinc lies beyond the Stone Age.",
    glyph: "ingot",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-upgrade" },
    objectives: []
  },
  {
    id: "q-t0-redstone",
    title: "Redstone",
    description: "Mine redstone ore, cinnabar and ruby \u2014 the deep veins' glittering trio.",
    reward: "32 redstone ore, 16 cinnabar and 8 ruby gathered.",
    glyph: "ore",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-upgrade" },
    objectives: [
      { label: "Gather redstone ore \xD732 in the Mine", event: { kind: "gather", sourceId: "mine-redstone", target: 32 } },
      { label: "Gather cinnabar \xD716 in the Mine", event: { kind: "gather", sourceId: "mine-cinnabar", target: 16 } },
      { label: "Gather ruby \xD78 in the Mine", event: { kind: "gather", sourceId: "mine-ruby", target: 8 } }
    ]
  },
  {
    id: "q-t0-copper",
    title: "Copper",
    description: "Smelt copper \u2014 the Stone Age's first forged metal.",
    reward: "24 copper ingots \u2014 the Stone Age's first forged metal.",
    glyph: "ingot",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-upgrade" },
    objectives: [
      { label: "Complete 24 copper smelts (copper ingots \xD724)", event: { kind: "smelt", ingotId: "copperIngot", target: 24 } }
    ]
  },
  {
    id: "q-t0-tin",
    title: "Tin",
    description: "Smelt tin ore into ingots. The second half of bronze starts here.",
    reward: "8 tin ingots from the smelts.",
    glyph: "ingot",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-upgrade" },
    objectives: [{ label: "Complete 8 tin smelts (tin ingots \xD78)", event: { kind: "smelt", ingotId: "tinIngot", target: 8 } }]
  },
  {
    id: "q-t0-gloves",
    title: "Don't Burn Your Fingers!",
    description: "Leather and string make oven gloves, so hot bricks can be handled safely.",
    reward: "Oven gloves crafted \u2014 hot brick handling is safe.",
    glyph: "bench",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-cotton" },
    objectives: [
      { label: "Scavenge the field for leather \xD73", event: { kind: "gather", sourceId: "field-scavenge", target: 3 } },
      { label: "Scavenge the field for string \xD73", event: { kind: "gather", sourceId: "field-scavenge", target: 3 } },
      { label: "Craft oven gloves", event: { kind: "recipe", recipeId: "craft-oven-gloves", target: 1 } }
    ]
  },
  {
    id: "q-t0-bronze",
    title: "Making Bronze",
    description: "Alloy copper and tin into bronze \u2014 the age's first true metal.",
    reward: "16 bronze ingots from the alloy batches.",
    glyph: "ingot",
    chapter: "Stone Age",
    prerequisite: { kind: "all", terms: [{ kind: "fact", id: "q-t0-copper" }, { kind: "fact", id: "q-t0-tin" }] },
    objectives: [{ label: "Complete 4 bronze batches (bronze \xD716)", event: { kind: "recipe", recipeId: "alloy-bronze", target: 4 } }]
  },
  {
    id: "q-t0-tools",
    title: "Important Tools",
    description: "Forge the five hand tools \u2014 hammer, wrench, file, screwdriver and saw \u2014 from iron and wood.",
    reward: "Hammer, wrench, file, screwdriver and saw forged.",
    glyph: "pick",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-iron" },
    objectives: [
      { label: "Craft a hammer", event: { kind: "recipe", recipeId: "craft-hammer", target: 1 } },
      { label: "Craft a wrench", event: { kind: "recipe", recipeId: "craft-wrench", target: 1 } },
      { label: "Craft a file", event: { kind: "recipe", recipeId: "craft-file", target: 1 } },
      { label: "Craft a screwdriver", event: { kind: "recipe", recipeId: "craft-screwdriver", target: 1 } },
      { label: "Craft a saw", event: { kind: "recipe", recipeId: "craft-saw", target: 1 } }
    ]
  },
  {
    id: "q-t0-redstone-grind",
    title: "Redstone, Early Game Processing",
    description: "Grind redstone ore at the crafting table, hammer in hand, into fine dust.",
    reward: "32 redstone dust ground from ore.",
    glyph: "furnace",
    chapter: "Stone Age",
    prerequisite: { kind: "all", terms: [{ kind: "fact", id: "q-t0-tools" }, { kind: "fact", id: "q-t0-redstone" }] },
    objectives: [{ label: "Grind redstone dust \xD732", event: { kind: "recipe", recipeId: "grind-redstone", target: 16 } }]
  },
  {
    id: "q-t0-hammer",
    title: "When All You Have is a Hammer...",
    description: "A milestone: with a hammer in hand, every grinding recipe opens.",
    reward: "Milestone noted \u2014 the hammer is in hand.",
    glyph: "pick",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-tools" },
    objectives: []
  },
  {
    id: "q-t0-crowbar",
    title: "Got a Flat Tire?",
    description: "Forge an iron crowbar. No tires exist here yet \u2014 but something will need prying someday.",
    reward: "Iron crowbar forged.",
    glyph: "pick",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-tools" },
    objectives: [{ label: "Craft a crowbar", event: { kind: "recipe", recipeId: "craft-crowbar", target: 1 } }]
  },
  {
    id: "q-t0-coins",
    title: "Coins! Coins! Coins!",
    description: "Ledger note: commerce has no place in the Stone Age \u2014 the vending idea is struck from the game.",
    reward: "Ledger noted \u2014 commerce has no place in the Stone Age.",
    glyph: "ingot",
    chapter: "Stone Age",
    prerequisite: { kind: "fact", id: "q-t0-tools" },
    objectives: []
  },
  {
    id: "q-t0-proceed",
    title: "You Shall Proceed",
    description: "Fire bricks, build the Primitive Blast Furnace and pass the Tier 0 gate. The Steam Age awaits.",
    reward: "Primitive blast furnace installed \u2014 Tier 0 complete; the Steam Age awaits.",
    glyph: "book",
    chapter: "Stone Age",
    prerequisite: {
      kind: "all",
      terms: [
        { kind: "fact", id: "q-t0-bronze" },
        { kind: "fact", id: "q-t0-tools" },
        { kind: "fact", id: "q-t0-hammer" }
      ]
    },
    objectives: [{ label: "Install the Primitive Blast Furnace", event: { kind: "install", stationId: "primitive-blast-furnace", target: 1 } }]
  },
  {
    id: "q-boiler",
    title: "Install a Steam boiler",
    description: "Use 2 bronze ingots and 2 stone to install a boiler. Feed it fuel and water to supply Steam.",
    reward: "Steam boiler installed.",
    glyph: "boiler",
    chapter: "Steam Power",
    prerequisite: { kind: "fact", id: "q-t0-bronze" },
    objectives: [{ label: "Install a Steam boiler", event: { kind: "install", stationId: "steam-boiler", target: 1 } }]
  },
  {
    id: "q-processor",
    title: "Install a Steam processor",
    description: "Use 2 bronze ingots and 2 stone to install the processor for Steam-powered smelting.",
    reward: "Steam processor installed.",
    glyph: "furnace",
    chapter: "Steam Power",
    prerequisite: { kind: "fact", id: "q-t0-bronze" },
    objectives: [{ label: "Install a Steam processor", event: { kind: "install", stationId: "steam-processor", target: 1 } }]
  },
  {
    id: "q-first-steam",
    title: "Finish a Steam batch",
    description: "Supply the Steam processor and run a copper smelt using 1 copper.",
    reward: "2 copper ingots from the batch. Unlocks the next Steam goal.",
    glyph: "ingot",
    chapter: "Steam Power",
    prerequisite: {
      kind: "all",
      terms: [
        { kind: "fact", id: "q-boiler" },
        { kind: "fact", id: "q-processor" }
      ]
    },
    objectives: [{ label: "Complete a Steam copper batch", event: { kind: "recipe", recipeId: "steam-smelt-copper", target: 1 } }]
  },
  {
    id: "q-steam-proven",
    title: "Sustain Steam production",
    description: "Keep Steam copper smelting running. The proof tracks batches, supplied ticks and copper ingots produced.",
    reward: "12 copper ingots from six batches.",
    glyph: "boiler",
    chapter: "Steam Power",
    prerequisite: { kind: "fact", id: "q-first-steam" },
    objectives: [
      { label: "Complete Steam copper batches", event: STEAM_PROOF },
      { label: "Supply processing ticks", event: STEAM_PROOF },
      { label: "Produce copper ingots", event: STEAM_PROOF }
    ]
  }
];
var QUEST_CHAPTERS = (() => {
  const chapters = [];
  for (const quest of QUESTS) {
    const chapter = chapters.find((entry) => entry.name === quest.chapter);
    if (chapter === void 0) chapters.push({ name: quest.chapter, goalIds: [quest.id] });
    else chapter.goalIds.push(quest.id);
  }
  return chapters;
})();
function questEvents(quest) {
  const events = [];
  for (const objective of quest.objectives) {
    if (!events.some((event) => event === objective.event)) events.push(objective.event);
  }
  return events;
}

// src/content/steam.ts
var HAND_STATION_ID = "hand";
var SMELT_BATCH_SIZE = 8;
var ADMIN_GRANT_AMOUNT = d(100);
var EMPTY2 = { kind: "all", terms: [] };
function toolRecipe(id, tool) {
  return {
    id,
    stationId: "workbench",
    inputs: { ironIngot: d(2), wood: d(2) },
    outputs: { [tool]: d(1) },
    durationTicks: 0,
    requirement: EMPTY2
  };
}
function buildRecipe(id, station, inputs, requirement) {
  return {
    id,
    stationId: HAND_STATION_ID,
    inputs,
    outputs: {},
    durationTicks: 0,
    requirement,
    installsStationId: station
  };
}
var RECIPES = [
  buildRecipe("build-workbench", "workbench", { wood: d(2) }, EMPTY2),
  buildRecipe("build-furnace", "furnace", { flint: d(3), cobblestone: d(6) }, EMPTY2),
  {
    id: "make-charcoal",
    stationId: "coke-oven",
    inputs: { wood: d(1) },
    outputs: { charcoal: d(1), creosote: d(1) },
    durationTicks: 3,
    requirement: { kind: "installed", stationId: "coke-oven" }
  },
  {
    id: "smelt-batch",
    stationId: "furnace",
    inputs: {},
    outputs: {},
    durationTicks: SMELT_BATCH_SIZE,
    requirement: { kind: "installed", stationId: "furnace" }
  },
  {
    id: "alloy-bronze",
    stationId: "furnace",
    inputs: { copperIngot: d(3), tinIngot: d(1) },
    outputs: { "bronze-ingot": d(4) },
    durationTicks: 5,
    requirement: { kind: "installed", stationId: "furnace" }
  },
  buildRecipe("build-boiler", "steam-boiler", { "bronze-ingot": d(2), stone: d(2) }, { kind: "fact", id: "q-t0-bronze" }),
  buildRecipe("build-processor", "steam-processor", { "bronze-ingot": d(2), stone: d(2) }, { kind: "fact", id: "q-t0-bronze" }),
  {
    id: "steam-smelt-copper",
    stationId: "steam-processor",
    inputs: { copper: d(1) },
    outputs: { copperIngot: d(2) },
    durationTicks: 5,
    requirement: {
      kind: "all",
      terms: [
        { kind: "installed", stationId: "steam-boiler" },
        { kind: "installed", stationId: "steam-processor" }
      ]
    }
  },
  buildRecipe("build-coke-oven", "coke-oven", { "coke-oven-controller": d(1), "coke-oven-casing": d(24), "coke-oven-hatch": d(1) }, EMPTY2),
  {
    id: "craft-blank-pattern",
    stationId: "workbench",
    inputs: { paper: d(4) },
    outputs: { "blank-pattern": d(1) },
    durationTicks: 0,
    requirement: EMPTY2
  },
  {
    id: "craft-wooden-brick-form",
    stationId: "workbench",
    inputs: { "blank-pattern": d(1) },
    outputs: { "wooden-brick-form": d(1) },
    durationTicks: 0,
    requirement: EMPTY2,
    tools: ["knife"]
  },
  {
    id: "craft-unfired-coke-oven-brick",
    stationId: "workbench",
    inputs: { clay: d(3), sand: d(5) },
    outputs: { "unfired-coke-oven-brick": d(3) },
    durationTicks: 0,
    requirement: EMPTY2,
    tools: ["wooden-brick-form"]
  },
  {
    id: "fire-coke-oven-brick",
    stationId: "furnace",
    inputs: { "unfired-coke-oven-brick": d(1) },
    outputs: { "coke-oven-brick": d(1) },
    durationTicks: 2,
    requirement: { kind: "installed", stationId: "furnace" }
  },
  {
    id: "craft-chest",
    stationId: "workbench",
    inputs: { flint: d(1), wood: d(8) },
    outputs: { chest: d(1) },
    durationTicks: 0,
    requirement: EMPTY2
  },
  {
    id: "craft-hopper",
    stationId: "workbench",
    inputs: { chest: d(1), "iron-plate": d(5), "iron-gear": d(1) },
    outputs: { hopper: d(1) },
    durationTicks: 0,
    requirement: EMPTY2,
    tools: ["hammer", "file"]
  },
  {
    id: "craft-iron-plate",
    stationId: "workbench",
    inputs: { ironIngot: d(2) },
    outputs: { "iron-plate": d(1) },
    durationTicks: 0,
    requirement: EMPTY2,
    tools: ["hammer"]
  },
  {
    id: "craft-bronze-plate",
    stationId: "workbench",
    inputs: { "bronze-ingot": d(2) },
    outputs: { "bronze-plate": d(1) },
    durationTicks: 0,
    requirement: EMPTY2,
    tools: ["hammer"]
  },
  {
    id: "alloy-iron-gear",
    stationId: "furnace",
    inputs: { ironIngot: d(8) },
    outputs: { "iron-gear": d(1) },
    durationTicks: 5,
    requirement: { kind: "installed", stationId: "furnace" }
  },
  {
    id: "craft-bronze-fluid-pipe",
    stationId: "workbench",
    inputs: { "bronze-plate": d(6) },
    outputs: { "bronze-fluid-pipe": d(2) },
    durationTicks: 0,
    requirement: EMPTY2,
    tools: ["wrench", "hammer"]
  },
  {
    id: "craft-coke-oven-controller",
    stationId: "workbench",
    inputs: { "coke-oven-brick": d(8) },
    outputs: { "coke-oven-controller": d(1) },
    durationTicks: 0,
    requirement: { kind: "installed", stationId: "furnace" }
  },
  {
    id: "craft-coke-oven-casing",
    stationId: "workbench",
    inputs: { "coke-oven-brick": d(4) },
    outputs: { "coke-oven-casing": d(1) },
    durationTicks: 0,
    requirement: EMPTY2
  },
  {
    id: "craft-coke-oven-hatch",
    stationId: "workbench",
    inputs: { "coke-oven-brick": d(6), hopper: d(1), chest: d(1), "bronze-fluid-pipe": d(1) },
    outputs: { "coke-oven-hatch": d(1) },
    durationTicks: 0,
    requirement: EMPTY2
  },
  {
    id: "coke-oven-coke",
    stationId: "coke-oven",
    inputs: { coal: d(1) },
    outputs: { coke: d(1), creosote: d(1) },
    durationTicks: 2,
    requirement: { kind: "installed", stationId: "coke-oven" }
  },
  {
    id: "crush-coal",
    stationId: "workbench",
    inputs: { coal: d(1) },
    outputs: { "coal-dust": d(1) },
    durationTicks: 0,
    requirement: { kind: "installed", stationId: "mortar" }
  },
  {
    id: "craft-flint",
    stationId: "workbench",
    inputs: { gravel: d(3) },
    outputs: { "flint": d(1) },
    durationTicks: 0,
    requirement: EMPTY2
  },
  {
    id: "craft-mortar",
    stationId: "workbench",
    inputs: { stone: d(8), flint: d(1) },
    outputs: {},
    durationTicks: 0,
    requirement: EMPTY2,
    installsStationId: "mortar"
  },
  {
    id: "craft-clay-bucket",
    stationId: "workbench",
    inputs: { clay: d(4) },
    outputs: { "clay-bucket-unfired": d(1) },
    durationTicks: 0,
    requirement: EMPTY2
  },
  {
    id: "fire-clay-bucket",
    stationId: "furnace",
    inputs: { "clay-bucket-unfired": d(1) },
    outputs: { "clay-bucket": d(1) },
    durationTicks: 2,
    requirement: { kind: "installed", stationId: "furnace" }
  },
  {
    id: "smelt-cobblestone",
    stationId: "furnace",
    inputs: { cobblestone: d(1) },
    outputs: { stone: d(1) },
    durationTicks: 1,
    requirement: { kind: "installed", stationId: "furnace" }
  },
  buildRecipe("build-lathe", "lathe", { wood: d(4), stone: d(4) }, { kind: "fact", id: "q-t0-barrel" }),
  {
    id: "lathe-pulp",
    stationId: "lathe",
    inputs: { wood: d(1) },
    outputs: { "wood-pulp": d(2) },
    durationTicks: 2,
    requirement: { kind: "installed", stationId: "lathe" }
  },
  {
    id: "craft-paper",
    stationId: "workbench",
    inputs: { "wood-pulp": d(2) },
    outputs: { paper: d(1) },
    durationTicks: 0,
    requirement: EMPTY2
  },
  {
    id: "craft-oven-gloves",
    stationId: "workbench",
    inputs: { leather: d(1), string: d(1) },
    outputs: { "oven-gloves": d(1) },
    durationTicks: 0,
    requirement: EMPTY2
  },
  {
    id: "fire-brick",
    stationId: "furnace",
    inputs: { clay: d(2) },
    outputs: { brick: d(4) },
    durationTicks: 3,
    requirement: { kind: "installed", stationId: "furnace" }
  },
  buildRecipe("build-primitive-blast-furnace", "primitive-blast-furnace", { brick: d(8), ironIngot: d(2) }, EMPTY2),
  {
    id: "pbf-smelt-iron",
    stationId: "primitive-blast-furnace",
    inputs: { iron: d(3), coke: d(1) },
    outputs: { ironIngot: d(3) },
    durationTicks: 5,
    requirement: { kind: "installed", stationId: "primitive-blast-furnace" }
  },
  toolRecipe("craft-hammer", "hammer"),
  toolRecipe("craft-wrench", "wrench"),
  toolRecipe("craft-file", "file"),
  toolRecipe("craft-screwdriver", "screwdriver"),
  toolRecipe("craft-saw", "saw"),
  toolRecipe("craft-crowbar", "crowbar"),
  toolRecipe("craft-knife", "knife"),
  {
    id: "grind-redstone",
    stationId: "workbench",
    inputs: { "redstone-ore": d(1) },
    outputs: { "redstone-dust": d(2) },
    durationTicks: 0,
    requirement: { kind: "all", terms: [{ kind: "fact", id: "q-t0-tools" }, { kind: "installed", stationId: "mortar" }] }
  }
];
function stationRecipeIds(stationId) {
  return RECIPES.filter((recipe) => recipe.stationId === stationId).map((recipe) => recipe.id);
}
var steamContent = {
  resources: [
    "wood",
    "stone",
    "cobblestone",
    "copper",
    "tin",
    "iron",
    "coal",
    "water",
    "clay",
    "gravel",
    "coal-dust",
    "dirt",
    "charcoal",
    "copperIngot",
    "tinIngot",
    "bronze-ingot",
    "gold",
    "science",
    "sand",
    "flint",
    "coke",
    "creosote",
    "wood-pulp",
    "paper",
    "clay-bucket-unfired",
    "clay-bucket",
    "oven-gloves",
    "ironIngot",
    "goldIngot",
    "brick",
    "redstone-ore",
    "redstone-dust",
    "cinnabar",
    "ruby",
    "hammer",
    "wrench",
    "file",
    "screwdriver",
    "saw",
    "crowbar",
    "cotton",
    "leather",
    "string",
    "wool",
    "rawBeef",
    "rawPorkchop",
    "rawMutton",
    "rawChicken",
    "feathers",
    "egg",
    "slimeball",
    "knife",
    "blank-pattern",
    "wooden-brick-form",
    "unfired-coke-oven-brick",
    "coke-oven-brick",
    "chest",
    "hopper",
    "iron-plate",
    "iron-gear",
    "bronze-plate",
    "bronze-fluid-pipe",
    "coke-oven-controller",
    "coke-oven-casing",
    "coke-oven-hatch"
  ],
  sources: [
    { id: "forest-wood", tab: "Forest", gain: { wood: d(1) }, requirement: EMPTY2 },
    { id: "forest-clay", tab: "Forest", gain: { clay: d(1) }, requirement: EMPTY2 },
    { id: "forest-gravel", tab: "Forest", gain: { gravel: d(1) }, requirement: EMPTY2 },
    { id: "forest-dirt", tab: "Forest", gain: { dirt: d(1) }, requirement: EMPTY2 },
    { id: "forest-sand", tab: "Forest", gain: { sand: d(1) }, requirement: EMPTY2 },
    {
      id: "field-scavenge",
      tab: "Forest",
      gain: { cotton: d(1), leather: d(1), string: d(1), wool: d(1) },
      requirement: EMPTY2
    },
    { id: "mine-stone", tab: "Mine", gain: { cobblestone: d(1) }, requirement: { kind: "pickaxe-tier", minTier: 1 } },
    {
      id: "mine-copper",
      tab: "Mine",
      gain: { copper: d(1) },
      requirement: {
        kind: "any",
        terms: [
          { kind: "fact", id: "q-t0-copper-sky" },
          { kind: "legacy-access", oreId: "copper" }
        ]
      }
    },
    { id: "mine-tin", tab: "Mine", gain: { tin: d(1) }, requirement: { kind: "fact", id: "q-t0-copper-sky" } },
    {
      id: "mine-iron",
      tab: "Mine",
      gain: { iron: d(1) },
      requirement: {
        kind: "any",
        terms: [
          { kind: "fact", id: "q-t0-copper" },
          { kind: "legacy-access", oreId: "iron" }
        ]
      }
    },
    {
      id: "mine-coal",
      tab: "Mine",
      gain: { coal: d(1) },
      requirement: {
        kind: "any",
        terms: [
          { kind: "fact", id: "q-t0-copper-sky" },
          { kind: "legacy-access", oreId: "coal" }
        ]
      }
    },
    {
      id: "mine-gold",
      tab: "Mine",
      gain: { gold: d(1) },
      requirement: { kind: "legacy-access", oreId: "gold" }
    },
    {
      id: "mine-redstone",
      tab: "Mine",
      gain: { "redstone-ore": d(1) },
      requirement: { kind: "fact", id: "q-t0-upgrade" }
    },
    {
      id: "mine-cinnabar",
      tab: "Mine",
      gain: { cinnabar: d(1) },
      requirement: { kind: "fact", id: "q-t0-upgrade" }
    },
    {
      id: "mine-ruby",
      tab: "Mine",
      gain: { ruby: d(1) },
      requirement: { kind: "fact", id: "q-t0-upgrade" }
    },
    { id: "spring-water", tab: "Power", gain: { water: d(1) }, requirement: { kind: "fact", id: "q-t0-bronze" } },
    {
      id: "hand-cow",
      tab: "Hand",
      gain: {},
      requirement: EMPTY2,
      toughness: 10,
      drops: [
        { resource: "rawBeef", min: d(0), max: d(2), chance: 0.5 },
        { resource: "leather", min: d(0), max: d(2), chance: 0.5 }
      ]
    },
    {
      id: "hand-pig",
      tab: "Hand",
      gain: {},
      requirement: EMPTY2,
      toughness: 10,
      drops: [{ resource: "rawPorkchop", min: d(1), max: d(3), chance: 1 }]
    },
    {
      id: "hand-sheep",
      tab: "Hand",
      gain: {},
      requirement: EMPTY2,
      toughness: 8,
      drops: [
        { resource: "wool", min: d(1), max: d(1), chance: 1 },
        { resource: "rawMutton", min: d(1), max: d(2), chance: 1 }
      ]
    },
    {
      id: "hand-chicken",
      tab: "Hand",
      gain: {},
      requirement: EMPTY2,
      toughness: 4,
      drops: [
        { resource: "rawChicken", min: d(0), max: d(1), chance: 0.75 },
        { resource: "feathers", min: d(0), max: d(2), chance: 0.75 },
        { resource: "egg", min: d(1), max: d(1), chance: 0.015625 }
      ]
    },
    {
      id: "hand-slime",
      tab: "Hand",
      gain: {},
      requirement: EMPTY2,
      toughness: 4,
      drops: [{ resource: "slimeball", min: d(0), max: d(2), chance: 0.5 }]
    },
    {
      id: "hand-bat",
      tab: "Hand",
      gain: {},
      requirement: EMPTY2,
      toughness: 6,
      drops: []
    }
  ],
  recipes: RECIPES,
  machines: [
    {
      id: "workbench",
      behavior: "manual",
      allowedRecipeIds: stationRecipeIds("workbench"),
      requirement: EMPTY2,
      maxCount: 1
    },
    {
      id: "furnace",
      behavior: "manual",
      allowedRecipeIds: stationRecipeIds("furnace"),
      requirement: EMPTY2,
      maxCount: Number.MAX_SAFE_INTEGER,
      fuelAlternatives: [
        { resourceId: "charcoal", amount: d(1), paidTicks: 1 },
        { resourceId: "coal", amount: d(1), paidTicks: 1 },
        { resourceId: "creosote", amount: d(0.25), paidTicks: 1, fractional: true },
        { resourceId: "wood", amount: d(4), paidTicks: 1 }
      ]
    },
    {
      id: "steam-boiler",
      behavior: "supply",
      allowedRecipeIds: stationRecipeIds("steam-boiler"),
      requirement: EMPTY2,
      maxCount: 1,
      utilityOutput: { steam: d(6) },
      perTickInputs: { water: d(1) },
      fuelAlternatives: [
        { resourceId: "charcoal", amount: d(1), paidTicks: 10 },
        { resourceId: "coal", amount: d(1), paidTicks: 10 }
      ]
    },
    {
      id: "steam-processor",
      behavior: "batch",
      allowedRecipeIds: stationRecipeIds("steam-processor"),
      requirement: EMPTY2,
      maxCount: 1,
      utilityDemand: { steam: d(4) }
    },
    {
      id: "coke-oven",
      behavior: "manual",
      allowedRecipeIds: stationRecipeIds("coke-oven"),
      requirement: EMPTY2,
      maxCount: 1
    },
    {
      id: "mortar",
      behavior: "manual",
      allowedRecipeIds: stationRecipeIds("mortar"),
      requirement: EMPTY2,
      maxCount: 1
    },
    {
      id: "lathe",
      behavior: "manual",
      allowedRecipeIds: stationRecipeIds("lathe"),
      requirement: EMPTY2,
      maxCount: 1
    },
    {
      id: "primitive-blast-furnace",
      behavior: "manual",
      allowedRecipeIds: stationRecipeIds("primitive-blast-furnace"),
      requirement: EMPTY2,
      maxCount: 1
    }
  ],
  utilities: ["steam"],
  goals: QUESTS.map((quest) => ({
    id: quest.id,
    prerequisite: quest.prerequisite,
    events: questEvents(quest)
  }))
};

// src/content/veins.ts
var veinContent = {
  mixes: [
    { id: "Coal", displayName: "Coal", weight: 80, density: 5, size: 32, roles: { primary: "coal", secondary: "coal", inBetween: "coal", sporadic: "lignite" } },
    { id: "LigniteCoal", displayName: "Lignite Coal", weight: 160, density: 7, size: 32, roles: { primary: "lignite", secondary: "lignite", inBetween: "lignite", sporadic: "coal" } },
    { id: "Magnetite", displayName: "Magnetite", weight: 160, density: 2, size: 32, roles: { primary: "magnetite", secondary: "magnetite", inBetween: "iron", sporadic: "vanadiummagnetite" } },
    { id: "Gold", displayName: "Gold", weight: 160, density: 2, size: 32, roles: { primary: "magnetite", secondary: "magnetite", inBetween: "vanadiummagnetite", sporadic: "gold" } },
    { id: "Iron", displayName: "Iron", weight: 120, density: 3, size: 24, roles: { primary: "brownlimonite", secondary: "yellowlimonite", inBetween: "bandediron", sporadic: "malachite" } },
    { id: "Cassiterite", displayName: "Cassiterite", weight: 50, density: 4, size: 24, roles: { primary: "tin", secondary: "tin", inBetween: "cassiterite", sporadic: "tin" } },
    { id: "Copper", displayName: "Copper", weight: 80, density: 3, size: 24, roles: { primary: "chalcopyrite", secondary: "iron", inBetween: "pyrite", sporadic: "copper" } },
    { id: "Salts", displayName: "Salts", weight: 50, density: 2, size: 24, roles: { primary: "rocksalt", secondary: "salt", inBetween: "lepidolite", sporadic: "spodumene" } },
    { id: "Redstone", displayName: "Redstone", weight: 60, density: 2, size: 24, roles: { primary: "redstone", secondary: "redstone", inBetween: "ruby", sporadic: "cinnabar" } },
    { id: "Soapstone", displayName: "Soapstone", weight: 40, density: 2, size: 16, roles: { primary: "soapstone", secondary: "talc", inBetween: "glauconite", sporadic: "pentlandite" } },
    { id: "Diamond", displayName: "Diamond", weight: 40, density: 1, size: 16, roles: { primary: "graphite", secondary: "graphite", inBetween: "diamond", sporadic: "coal" } },
    { id: "Apatite", displayName: "Apatite", weight: 60, density: 2, size: 16, roles: { primary: "apatite", secondary: "apatite", inBetween: "tricalciumphosphate", sporadic: "pyrochlore" } },
    { id: "Lapis", displayName: "Lapis", weight: 40, density: 4, size: 16, roles: { primary: "lazurite", secondary: "sodalite", inBetween: "lapis", sporadic: "calcite" } },
    { id: "Manganese", displayName: "Manganese", weight: 20, density: 2, size: 16, roles: { primary: "grossular", secondary: "spessartine", inBetween: "pyrolusite", sporadic: "tantalite" } },
    { id: "OilSand", displayName: "Oil Sand", weight: 40, density: 5, size: 16, roles: { primary: "oilsands", secondary: "oilsands", inBetween: "oilsands", sporadic: "oilsands" } },
    { id: "CopperTin", displayName: "Copper Tin", weight: 80, density: 3, size: 24, roles: { primary: "chalcopyrite", secondary: "vermiculite", inBetween: "cassiterite", sporadic: "alunite" } },
    { id: "MineralSand", displayName: "Mineral Sand", weight: 80, density: 3, size: 24, roles: { primary: "basalticmineralsand", secondary: "graniticmineralsand", inBetween: "fullersearth", sporadic: "gypsum" } },
    { id: "GarnetTin", displayName: "Garnet Tin", weight: 80, density: 3, size: 24, roles: { primary: "cassiteritesand", secondary: "garnetsand", inBetween: "asbestos", sporadic: "diatomite" } },
    { id: "KaoliniteZeolite", displayName: "Kaolinite Zeolite", weight: 60, density: 4, size: 16, roles: { primary: "kaolinite", secondary: "zeolite", inBetween: "fullersearth", sporadic: "glauconitesand" } },
    { id: "Mica", displayName: "Mica", weight: 20, density: 2, size: 16, roles: { primary: "kyanite", secondary: "mica", inBetween: "cassiterite", sporadic: "pollucite" } },
    { id: "Dolomite", displayName: "Dolomite", weight: 40, density: 4, size: 24, roles: { primary: "dolomite", secondary: "wollastonite", inBetween: "trona", sporadic: "andradite" } }
  ],
  materials: [
    { id: "lignite", displayName: "Lignite Coal", level: 0 },
    { id: "pyrochlore", displayName: "Pyrochlore", level: 0 },
    { id: "coal", displayName: "Coal", level: 1 },
    { id: "chalcopyrite", displayName: "Chalcopyrite", level: 1 },
    { id: "pyrite", displayName: "Pyrite", level: 1 },
    { id: "copper", displayName: "Copper", level: 1 },
    { id: "brownlimonite", displayName: "Brown Limonite", level: 1 },
    { id: "malachite", displayName: "Malachite", level: 1 },
    { id: "rocksalt", displayName: "Rock Salt", level: 1 },
    { id: "salt", displayName: "Salt", level: 1 },
    { id: "cinnabar", displayName: "Cinnabar", level: 1 },
    { id: "soapstone", displayName: "Soapstone", level: 1 },
    { id: "apatite", displayName: "Apatite", level: 1 },
    { id: "lazurite", displayName: "Lazurite", level: 1 },
    { id: "sodalite", displayName: "Sodalite", level: 1 },
    { id: "lapis", displayName: "Lapis", level: 1 },
    { id: "calcite", displayName: "Calcite", level: 1 },
    { id: "grossular", displayName: "Grossular", level: 1 },
    { id: "oilsands", displayName: "Oilsands", level: 1 },
    { id: "basalticmineralsand", displayName: "Basaltic Mineral Sand", level: 1 },
    { id: "graniticmineralsand", displayName: "Granitic Mineral Sand", level: 1 },
    { id: "gypsum", displayName: "Gypsum", level: 1 },
    { id: "cassiteritesand", displayName: "Cassiterite Sand", level: 1 },
    { id: "garnetsand", displayName: "Garnet Sand", level: 1 },
    { id: "asbestos", displayName: "Asbestos", level: 1 },
    { id: "diatomite", displayName: "Diatomite", level: 1 },
    { id: "mica", displayName: "Mica", level: 1 },
    { id: "trona", displayName: "Trona", level: 1 },
    { id: "dolomite", displayName: "Dolomite", level: 1 },
    { id: "andradite", displayName: "Andradite", level: 1 },
    { id: "magnetite", displayName: "Magnetite", level: 2 },
    { id: "iron", displayName: "Iron", level: 2 },
    { id: "vanadiummagnetite", displayName: "Vanadium Magnetite", level: 2 },
    { id: "gold", displayName: "Gold", level: 2 },
    { id: "yellowlimonite", displayName: "Yellow Limonite", level: 2 },
    { id: "bandediron", displayName: "Banded Iron", level: 2 },
    { id: "lepidolite", displayName: "Lepidolite", level: 2 },
    { id: "spodumene", displayName: "Spodumene", level: 2 },
    { id: "ruby", displayName: "Ruby", level: 2 },
    { id: "talc", displayName: "Talc", level: 2 },
    { id: "glauconite", displayName: "Glauconite", level: 2 },
    { id: "pentlandite", displayName: "Pentlandite", level: 2 },
    { id: "graphite", displayName: "Graphite", level: 2 },
    { id: "tricalciumphosphate", displayName: "Tricalcium Phosphate", level: 2 },
    { id: "spessartine", displayName: "Spessartine", level: 2 },
    { id: "pyrolusite", displayName: "Pyrolusite", level: 2 },
    { id: "vermiculite", displayName: "Vermiculite", level: 2 },
    { id: "alunite", displayName: "Alunite", level: 2 },
    { id: "fullersearth", displayName: "Fuller's Earth", level: 2 },
    { id: "kaolinite", displayName: "Kaolinite", level: 2 },
    { id: "zeolite", displayName: "Zeolite", level: 2 },
    { id: "glauconitesand", displayName: "Glauconite Sand", level: 2 },
    { id: "kyanite", displayName: "Kyanite", level: 2 },
    { id: "pollucite", displayName: "Pollucite", level: 2 },
    { id: "wollastonite", displayName: "Wollastonite", level: 2 },
    { id: "tin", displayName: "Tin", level: 3 },
    { id: "cassiterite", displayName: "Cassiterite", level: 3 },
    { id: "tantalite", displayName: "Tantalite", level: 3 },
    { id: "redstone", displayName: "Redstone", level: 4 },
    { id: "diamond", displayName: "Diamond", level: 4 }
  ],
  smeltRecipes: [
    { ingotId: "copperIngot", sources: ["copper", "chalcopyrite", "malachite"] },
    { ingotId: "tinIngot", sources: ["tin", "cassiterite", "cassiteritesand"] },
    { ingotId: "ironIngot", sources: ["iron", "magnetite", "brownlimonite", "yellowlimonite", "bandediron", "graniticmineralsand", "basalticmineralsand"] },
    { ingotId: "goldIngot", sources: ["gold"] }
  ],
  directUseExempt: ["coal", "lignite"],
  pickaxes: [
    { tier: 1, name: "Flint pickaxe", gtnhLevelName: "01-Copper", level: 1, prerequisiteTier: null, inputs: { flint: d(5), wood: d(2) } },
    { tier: 2, name: "Copper pickaxe", gtnhLevelName: "02-Iron", level: 2, prerequisiteTier: 1, inputs: { copperIngot: d(5), wood: d(2) } },
    { tier: 3, name: "Iron pickaxe", gtnhLevelName: "03-Tin", level: 3, prerequisiteTier: 2, inputs: { ironIngot: d(8), wood: d(2) } }
  ],
  tuning: {
    identificationThreshold: 10,
    gridCells: 120,
    gridCols: 15,
    guaranteedPerMix: 2
  }
};
function layerBlockBudget(mix2) {
  return 5 * (Math.ceil(mix2.size / 8) + mix2.density);
}
function validateVeinContent(content) {
  const problems = [];
  const materialIds = new Set(content.materials.map((m) => m.id));
  const levelOf = new Map(content.materials.map((m) => [m.id, m.level]));
  if (content.mixes.length !== 21) problems.push(`mix table size ${content.mixes.length} != 21`);
  const seenMixIds = /* @__PURE__ */ new Set();
  for (const mix2 of content.mixes) {
    if (seenMixIds.has(mix2.id)) problems.push(`duplicate mix id "${mix2.id}"`);
    seenMixIds.add(mix2.id);
    if (!(mix2.weight > 0)) problems.push(`mix "${mix2.id}" weight must be > 0`);
    if (!(mix2.density > 0)) problems.push(`mix "${mix2.id}" density must be > 0`);
    if (!Number.isInteger(mix2.size) || mix2.size <= 0) {
      problems.push(`mix "${mix2.id}" size must be a positive integer`);
    }
    if (layerBlockBudget(mix2) < 3) {
      problems.push(`mix "${mix2.id}" per-layer budget ${layerBlockBudget(mix2)} < 3`);
    }
    for (const key of Object.keys(mix2.roles)) {
      if (!materialIds.has(mix2.roles[key])) {
        problems.push(`mix "${mix2.id}" role ${key} material "${mix2.roles[key]}" not in materials`);
      }
    }
  }
  if (content.materials.length !== 60) problems.push(`material table size ${content.materials.length} != 60`);
  const seenMaterialIds = /* @__PURE__ */ new Set();
  for (const material of content.materials) {
    if (seenMaterialIds.has(material.id)) problems.push(`duplicate material id "${material.id}"`);
    seenMaterialIds.add(material.id);
    if (!Number.isInteger(material.level) || material.level < 0 || material.level > 4) {
      problems.push(`material "${material.id}" level must be an integer 0-4`);
    }
  }
  for (const mix2 of content.mixes) {
    const levels = Object.values(mix2.roles).map((id) => levelOf.get(id));
    if (levels.every((level) => level !== void 0 && level > 3)) {
      problems.push(`mix "${mix2.id}" is unmineable at every tier`);
    }
  }
  if (content.pickaxes.length !== 3) problems.push(`pickaxe table size ${content.pickaxes.length} != 3`);
  const stockIds = /* @__PURE__ */ new Set([
    ...materialIds,
    "wood",
    "flint",
    ...content.smeltRecipes.map((recipe) => recipe.ingotId)
  ]);
  for (const pickaxe of content.pickaxes) {
    if (pickaxe.level !== pickaxe.tier) problems.push(`pickaxe tier ${pickaxe.tier} level must equal its contract level`);
    const expectedPrereq = pickaxe.tier === 1 ? null : pickaxe.tier - 1;
    if (pickaxe.prerequisiteTier !== expectedPrereq) {
      problems.push(`pickaxe tier ${pickaxe.tier} prerequisite chain broken`);
    }
    for (const [id, qty] of Object.entries(pickaxe.inputs)) {
      if (!stockIds.has(id)) problems.push(`pickaxe tier ${pickaxe.tier} input "${id}" is not a known material, gathered resource, or ingot`);
      if (!qty.gt(0)) problems.push(`pickaxe tier ${pickaxe.tier} input "${id}" quantity must be > 0`);
    }
  }
  const seenSources = /* @__PURE__ */ new Set();
  for (const recipe of content.smeltRecipes) {
    if (recipe.sources.length === 0) problems.push(`smelt "${recipe.ingotId}" has no sources`);
    for (const source of recipe.sources) {
      if (!materialIds.has(source)) problems.push(`smelt "${recipe.ingotId}" source "${source}" not in materials`);
      if (seenSources.has(source)) problems.push(`duplicate smelt source "${source}"`);
      seenSources.add(source);
    }
  }
  for (const exempt of content.directUseExempt) {
    if (!materialIds.has(exempt)) problems.push(`direct-use exemption "${exempt}" not in materials`);
  }
  if (Math.floor(content.tuning.gridCells / content.mixes.length) < content.tuning.guaranteedPerMix) {
    problems.push("lattice share infeasible: floor(gridCells / mixes.length) < guaranteedPerMix");
  }
  return problems;
}
var veinProblems = validateVeinContent(veinContent);
if (veinProblems.length > 0) {
  throw new Error(`vein content invalid: ${veinProblems.join("; ")}`);
}

// src/engine/inventory.ts
function subtractInputs(state, inputs) {
  let inventory = state.inventory;
  for (const [resourceId, qty] of Object.entries(inputs)) {
    inventory = { ...inventory, [resourceId]: (inventory[resourceId] ?? ZERO).sub(qty) };
  }
  return { ...state, inventory };
}
function addOutputs(state, outputs) {
  let inventory = state.inventory;
  for (const [resourceId, qty] of Object.entries(outputs)) {
    inventory = { ...inventory, [resourceId]: (inventory[resourceId] ?? ZERO).add(qty) };
  }
  return { ...state, inventory };
}

// src/engine/furnace.ts
function furnaceSmeltables(content) {
  const table = {};
  for (const recipe of veinContent.smeltRecipes) {
    for (const source of recipe.sources) {
      table[source] = { outputId: recipe.ingotId, perUnit: ONE, recipeId: null };
    }
  }
  for (const recipe of furnaceFiringRecipes(content)) {
    const input = Object.entries(recipe.inputs)[0];
    const output = Object.entries(recipe.outputs)[0];
    if (input !== void 0 && output !== void 0) {
      table[input[0]] = { outputId: output[0], perUnit: output[1].div(input[1]), recipeId: recipe.id };
    }
  }
  return table;
}
function furnaceFiringRecipes(content) {
  const allowed = content.machines.find((machine) => machine.id === "furnace")?.allowedRecipeIds ?? [];
  return allowed.filter((id) => id !== "smelt-batch" && !id.startsWith("alloy-")).map((id) => content.recipes.find((recipe) => recipe.id === id)).filter((recipe) => recipe !== void 0);
}
function furnaceFuels(content) {
  return (content.machines.find((machine) => machine.id === "furnace")?.fuelAlternatives ?? []).map((fuel) => ({
    ...fuel,
    orePerUnit: d(SMELT_BATCH_SIZE).div(fuel.amount)
  }));
}
function furnaceLoad(state, index) {
  return state.furnaceWork[index] ?? { ores: {}, fuel: null, fire: null, exhausted: false };
}
function furnaceOreCount(load) {
  return Object.values(load.ores).reduce((sum, amount) => sum.add(amount), ZERO);
}
function furnaceFuelPlan(state, content, load) {
  const fuels = furnaceFuels(content);
  const fuel = fuels.find((candidate) => candidate.resourceId === (load.fuel ?? state.machines.furnace?.selectedFuel)) ?? fuels[0];
  if (!fuel) return null;
  const exact = furnaceOreCount(load).div(fuel.orePerUnit);
  const units = fuel.fractional ? exact : exact.ceil();
  return { fuel, units, capacity: units.mul(fuel.orePerUnit).floor() };
}
function isWholeAmount(amount) {
  return Number.isFinite(amount.mantissa) && Number.isFinite(amount.exponent) && amount.gte(ZERO) && amount.eq(amount.floor());
}
function applyFurnaceCommand(state, command, content) {
  const blocked = (blockReason) => ({ state, blockReason, facts: [] });
  if (!state.furnaces.length) return blocked("locked");
  if (command.kind === "setAllFurnaceFuel") {
    if (!furnaceFuels(content).some((fuel) => fuel.resourceId === command.resourceId)) return blocked("invalid-command");
    if (!(state.inventory[command.resourceId] ?? ZERO).gt(ZERO)) return blocked("missing-input");
    return { state: {
      ...state,
      machines: { ...state.machines, furnace: { ...state.machines.furnace, selectedFuel: command.resourceId } },
      furnaceWork: Object.fromEntries(Object.entries(state.furnaceWork).map(([index2, load2]) => [index2, { ...load2, fuel: null }]))
    }, blockReason: null, facts: [] };
  }
  const index = command.index;
  if (!Number.isInteger(index) || index < 0 || index >= state.furnaces.length) return blocked("invalid-command");
  const load = furnaceLoad(state, index);
  let next = load;
  let working = state;
  if (command.kind === "loadFurnaceOre") {
    const { oreId, amount } = command;
    if (!Object.prototype.hasOwnProperty.call(furnaceSmeltables(content), oreId) || !isWholeAmount(amount) || !amount.gt(ZERO)) return blocked("invalid-command");
    const held = working.inventory[oreId] ?? ZERO;
    if (held.lt(amount)) return blocked("missing-input");
    working = subtractInputs(working, { [oreId]: amount });
    next = { ...load, ores: { ...load.ores, [oreId]: (load.ores[oreId] ?? ZERO).add(amount) } };
  } else if (command.kind === "takeFurnaceOre") {
    if (!Object.prototype.hasOwnProperty.call(load.ores, command.oreId)) return blocked("invalid-command");
    const { [command.oreId]: amount, ...ores } = load.ores;
    working = addOutputs(working, { [command.oreId]: amount });
    next = { ...load, ores };
    if (!Object.keys(ores).length) {
      if (load.fire) {
        const { resourceId, reserved } = load.fire;
        working = addOutputs(working, { [resourceId]: reserved });
      }
      next = { ...next, fire: null, exhausted: false };
    }
  } else if (command.kind === "setFurnaceFuel") {
    if (command.resourceId !== null) {
      if (!furnaceFuels(content).some((fuel) => fuel.resourceId === command.resourceId)) return blocked("invalid-command");
      if (!(working.inventory[command.resourceId] ?? ZERO).gt(ZERO)) return blocked("missing-input");
    }
    next = { ...load, fuel: command.resourceId };
  } else {
    if (load.fire || state.furnaces[index]) return blocked("busy");
    const plan = furnaceFuelPlan(state, content, load);
    if (!plan || plan.capacity.lt(ONE)) return blocked("missing-input");
    const resourceId = plan.fuel.resourceId;
    const held = working.inventory[resourceId] ?? ZERO;
    if (held.lt(plan.units)) return blocked("missing-input");
    working = subtractInputs(working, { [resourceId]: plan.units });
    next = { ...load, fire: { resourceId, reserved: plan.units, heat: ZERO, smelted: ZERO }, exhausted: false };
  }
  return { state: { ...working, furnaceWork: { ...working.furnaceWork, [index]: next } }, blockReason: null, facts: [] };
}
function smeltFurnaceItem(load, fuels, smeltables) {
  const fire = load.fire;
  const oreId = Object.keys(load.ores)[0];
  if (!fire || !oreId) return null;
  const fuel = fuels.find((candidate) => candidate.resourceId === fire.resourceId);
  if (!fuel) return null;
  const entry = smeltables[oreId];
  if (!entry) return null;
  const consumed = fire.heat.lt(ONE) ? fire.reserved.min(ONE) : ZERO;
  const reserved = fire.reserved.sub(consumed);
  const heat = fire.heat.add(consumed.mul(fuel.orePerUnit)).sub(ONE);
  const ores = { ...load.ores, [oreId]: load.ores[oreId].sub(ONE) };
  if (!ores[oreId].gt(ZERO)) delete ores[oreId];
  const waiting = Object.keys(ores).length > 0;
  const continuing = waiting && (heat.gte(ONE) || reserved.gt(ZERO));
  const next = {
    ...load,
    ores,
    fire: continuing ? { ...fire, reserved, heat, smelted: fire.smelted.add(ONE) } : null,
    exhausted: waiting && !continuing
  };
  return { next, outputId: entry.outputId, amount: entry.perUnit, recipeId: entry.recipeId, refund: continuing ? ZERO : reserved, fuelId: fire.resourceId };
}

// src/content/mining.ts
var miningContent = {
  tuning: {
    tapYield: { oreId: "coal", qty: d(1) },
    starterCoalGrant: { oreId: "coal", qty: d(20) },
    starterGenerators: 1,
    starterDrills: 0,
    starterLabs: 0,
    defaultLabSharePercent: 0
  },
  oreTypes: [
    { id: "coal", displayName: "Coal" },
    { id: "iron", displayName: "Iron" },
    { id: "copper", displayName: "Copper" },
    { id: "gold", displayName: "Gold" }
  ],
  generators: [
    {
      id: "coal-generator",
      displayName: "Generator",
      fuelOreId: "coal",
      priceOreId: "coal",
      burnPerSec: d(1),
      powerPerSec: d(2),
      basePrice: d(15),
      priceGrowth: 1.15
    }
  ],
  drills: [
    {
      id: "coal-drill",
      displayName: "Drill",
      digsOreId: "coal",
      priceOreId: "coal",
      powerDrawPerSec: d(1),
      digPerSec: d(3),
      basePrice: d(10),
      priceGrowth: 1.15
    },
    {
      id: "iron-drill",
      displayName: "Iron Drill",
      digsOreId: "iron",
      priceOreId: "coal",
      powerDrawPerSec: d(1),
      digPerSec: d(2),
      basePrice: d(25),
      priceGrowth: 1.15
    },
    {
      id: "copper-drill",
      displayName: "Copper Drill",
      digsOreId: "copper",
      priceOreId: "coal",
      powerDrawPerSec: d(1),
      digPerSec: d(2),
      basePrice: d(40),
      priceGrowth: 1.15
    },
    {
      id: "gold-drill",
      displayName: "Gold Drill",
      digsOreId: "gold",
      priceOreId: "coal",
      powerDrawPerSec: d(1),
      digPerSec: d(2),
      basePrice: d(60),
      priceGrowth: 1.15
    }
  ],
  labs: [
    {
      id: "coal-lab",
      displayName: "Lab",
      priceOreId: "coal",
      powerDrawPerSec: d(2),
      sciencePerSec: d(1),
      basePrice: d(50),
      priceGrowth: 1.15
    }
  ],
  coalResearch: [
    {
      id: "better-engine",
      displayName: "Better engine",
      description: "Each generator makes 3 power.",
      scienceCost: d(200),
      prereqIds: [],
      effect: { kind: "rateOverride", target: "generatorPower", value: d(3) }
    },
    {
      id: "better-drill-bit",
      displayName: "Better drill bit",
      description: "Each drill digs 5 coal per second.",
      scienceCost: d(2e3),
      prereqIds: [],
      effect: { kind: "rateOverride", target: "drillDig", value: d(5) }
    },
    {
      id: "steelworks",
      displayName: "Steelworks",
      description: "Ends the coal era.",
      scienceCost: d(4e4),
      prereqIds: ["better-engine", "better-drill-bit"],
      effect: { kind: "eraGoal" }
    }
  ],
  village: {
    housePriceOreId: "coal",
    basePrice: d(30),
    priceGrowth: 1.3,
    bedsPerHouse: 2,
    arrivalIntervalSec: 30,
    housePowerDraw: d(1),
    maxHouses: 12,
    starterPopulation: 2
  },
  eraEndPreview: {
    eraName: "Industry",
    teaserLine: "Opens the Industry era \u2014 better equipment, deeper shafts, new resources.",
    previewLines: [
      "Steelworks lets you make better equipment, which lets you dig deeper and discover new resources."
    ]
  }
};

// src/engine/legacy.ts
function researchedOverride(target, researchedIds) {
  for (const item of miningContent.coalResearch) {
    if (item.effect.kind !== "rateOverride") continue;
    if (item.effect.target !== target) continue;
    if (researchedIds.includes(item.id)) return item.effect.value;
  }
  return null;
}
function legacyTickRates(state) {
  const legacy2 = state.legacy;
  const gen = miningContent.generators[0];
  const lab = miningContent.labs[0];
  if (legacy2 === void 0 || gen === void 0 || lab === void 0) return null;
  const fuelBalance = state.inventory[gen.fuelOreId] ?? ZERO;
  const demand = d(legacy2.generatorCount).mul(gen.burnPerSec);
  const fuelBurned = legacy2.generatorCount > 0 && fuelBalance.gt(ZERO) ? demand.lt(fuelBalance) ? demand : fuelBalance : ZERO;
  const starved = legacy2.generatorCount <= 0 || fuelBalance.lte(ZERO);
  const power = starved ? ZERO : d(legacy2.generatorCount).mul(researchedOverride("generatorPower", legacy2.researchedIds) ?? gen.powerPerSec);
  let science = ZERO;
  let labsRunning = 0;
  let remaining = ZERO;
  if (power.gt(ZERO)) {
    const labBudget = power.mul(d(legacy2.labSharePercent)).div(d(100)).floor();
    labsRunning = Math.min(legacy2.labCount, labBudget.div(lab.powerDrawPerSec).floor().toNumber());
    if (labsRunning > 0) science = d(labsRunning).mul(lab.sciencePerSec);
    remaining = power.sub(labBudget);
  }
  const fleets = [];
  miningContent.drills.forEach((fleet, index) => {
    const owned = legacy2.drillCounts[fleet.digsOreId] ?? 0;
    if (owned <= 0) return;
    let running = 0;
    if (remaining.gt(ZERO)) {
      const capacity = remaining.div(fleet.powerDrawPerSec).floor();
      running = capacity.lt(d(owned)) ? capacity.toNumber() : owned;
      if (running > 0) remaining = remaining.sub(d(running).mul(fleet.powerDrawPerSec));
    }
    const digRate = index === 0 ? researchedOverride("drillDig", legacy2.researchedIds) ?? fleet.digPerSec : fleet.digPerSec;
    fleets.push({ oreId: fleet.digsOreId, owned, running, rate: d(running).mul(digRate) });
  });
  return { fuelOreId: gen.fuelOreId, fuelBurned, power, science, labsRunning, fleets };
}
function settleLegacyTick(state) {
  const legacy2 = state.legacy;
  if (legacy2 === void 0 || !legacy2.enabled) return state;
  const rates = legacyTickRates(state);
  if (rates === null) return state;
  let inventory = state.inventory;
  let science = legacy2.science;
  let changed = false;
  if (rates.fuelBurned.gt(ZERO)) {
    inventory = { ...inventory, [rates.fuelOreId]: (inventory[rates.fuelOreId] ?? ZERO).sub(rates.fuelBurned) };
    changed = true;
  }
  if (rates.labsRunning > 0) {
    science = science.add(rates.science);
    changed = true;
  }
  for (const fleet of rates.fleets) {
    if (fleet.running <= 0) continue;
    inventory = { ...inventory, [fleet.oreId]: (inventory[fleet.oreId] ?? ZERO).add(fleet.rate) };
    changed = true;
  }
  if (!changed) return state;
  return { ...state, inventory, legacy: { ...legacy2, science } };
}

// src/engine/power.ts
var PRODUCER_OFFLINE_CAP_MS = 8 * 3600 * 1e3;

// src/engine/rng.ts
var UINT32_MAX_EXCLUSIVE = 4294967296;
function hashSeed(seed) {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
function mix(seed, counter) {
  let value = hashSeed(seed) + Math.imul(counter + 1, 2654435769) >>> 0;
  value ^= value >>> 16;
  value = Math.imul(value, 2246822507) >>> 0;
  value ^= value >>> 13;
  value = Math.imul(value, 3266489909) >>> 0;
  value ^= value >>> 16;
  return value >>> 0;
}
function createRng(seedSource) {
  return { seed: String(seedSource), counter: 0 };
}
function nextRng(rng) {
  const counter = Number.isInteger(rng.counter) && rng.counter >= 0 ? rng.counter : 0;
  const value = mix(rng.seed, counter) / UINT32_MAX_EXCLUSIVE;
  return { value, rng: { seed: rng.seed, counter: counter + 1 } };
}
function rollDecimal(rng, min, max, luck = d(0)) {
  if (min.gt(max)) {
    throw new Error(`Invalid Decimal range ${min.toString()}..${max.toString()}`);
  }
  const roll = nextRng(rng);
  const clampedLuck = import_break_infinity.default.max(0, import_break_infinity.default.min(1, luck));
  const biased = d(roll.value).mul(d(1).sub(clampedLuck)).add(clampedLuck);
  const value = min.add(max.sub(min).mul(biased)).round();
  return { value: import_break_infinity.default.max(min, import_break_infinity.default.min(max, value)), rng: roll.rng };
}

// src/engine/utility.ts
function requirementMet(state, req) {
  switch (req.kind) {
    case "fact":
      return state.facts[req.id] === true;
    case "installed":
      return state.machines[req.stationId]?.installed === true;
    case "legacy-access":
      return state.legacy !== void 0;
    case "pickaxe-tier":
      return state.pickaxeTier >= req.minTier;
    case "any":
      return req.terms.some((term) => requirementMet(state, term));
    case "all":
      return req.terms.every((term) => requirementMet(state, term));
  }
}
function batchRecipeOf(content, def) {
  const recipeId = def.allowedRecipeIds[0];
  if (recipeId === void 0) return null;
  return content.recipes.find((r) => r.id === recipeId) ?? null;
}
function amountAvailable(state, resourceId, qty) {
  return (state.inventory[resourceId] ?? ZERO).gte(qty);
}
function machineOrder(a, b) {
  if (b.ms.priority !== a.ms.priority) return b.ms.priority - a.ms.priority;
  if (a.ms.placement !== b.ms.placement) return a.ms.placement - b.ms.placement;
  return a.def.id.localeCompare(b.def.id);
}
function utilityTopoOrder(content) {
  const edges = /* @__PURE__ */ new Map();
  const indegree = /* @__PURE__ */ new Map();
  for (const utilityId of content.utilities) {
    indegree.set(utilityId, 0);
    edges.set(utilityId, /* @__PURE__ */ new Set());
  }
  for (const def of content.machines) {
    if (!def.conversion) continue;
    edges.get(def.conversion.from)?.add(def.conversion.to);
    indegree.set(def.conversion.to, (indegree.get(def.conversion.to) ?? 0) + 1);
  }
  const order = [];
  const queue = content.utilities.filter((u) => (indegree.get(u) ?? 0) === 0);
  while (queue.length > 0) {
    const current = queue.shift();
    order.push(current);
    for (const next of edges.get(current) ?? []) {
      const remaining = (indegree.get(next) ?? 1) - 1;
      indegree.set(next, remaining);
      if (remaining === 0) queue.push(next);
    }
  }
  for (const utilityId of content.utilities) {
    if (!order.includes(utilityId)) order.push(utilityId);
  }
  return order;
}
function batchDemands(plan, def, ms) {
  if (!ms.enabled) return false;
  if (ms.batchRecipeId !== null) return true;
  if (ms.runMode === "off") return false;
  const recipe = batchRecipeOf(plan.content, def);
  if (recipe === null) return false;
  if (!requirementMet(plan.state, recipe.requirement)) return false;
  return Object.entries(recipe.inputs).every(([resourceId, qty]) => amountAvailable(plan.state, resourceId, qty));
}
function demandForUtility(plan, utilityId) {
  let total = ZERO;
  for (const { def, ms } of plan.machines) {
    if (def.behavior === "batch") {
      if (batchDemands(plan, def, ms)) total = total.add(def.utilityDemand?.[utilityId] ?? ZERO);
    } else if (def.behavior === "convert" && def.conversion !== void 0 && plan.engaged.has(def.id) && def.conversion.from === utilityId) {
      total = total.add(def.conversion.fromRate);
    }
  }
  return total;
}
function computeEngagement(plan) {
  let changed = true;
  while (changed) {
    changed = false;
    for (const { def, ms } of plan.machines) {
      if (def.behavior !== "convert" || def.conversion === void 0) continue;
      if (plan.engaged.has(def.id) || !ms.enabled) continue;
      if (demandForUtility(plan, def.conversion.to).gt(0)) {
        plan.engaged.add(def.id);
        changed = true;
      }
    }
  }
}
function consumerDemand(plan, um, utilityId) {
  const { def, ms } = um;
  if (def.behavior === "batch") {
    if (!batchDemands(plan, def, ms)) return null;
    return def.utilityDemand?.[utilityId] ?? null;
  }
  if (def.behavior === "convert" && def.conversion !== void 0 && plan.engaged.has(def.id) && def.conversion.from === utilityId) {
    return def.conversion.fromRate;
  }
  return null;
}
function supplyMachineOutcome(plan, def, ms, utilityId) {
  if (!ms.enabled) return { ok: false, blocker: "disabled" };
  if (demandForUtility(plan, utilityId).lte(0)) return { ok: false, blocker: "no-order" };
  for (const [resourceId, qty] of Object.entries(def.perTickInputs ?? {})) {
    if (!amountAvailable(plan.state, resourceId, qty)) return { ok: false, blocker: "no-water" };
  }
  if (ms.paidBurnTicks === 0) {
    const alt = (def.fuelAlternatives ?? []).find((f) => f.resourceId === ms.selectedFuel);
    if (alt === void 0) return { ok: false, blocker: "no-fuel" };
    const held = plan.state.inventory[alt.resourceId] ?? ZERO;
    if (held.lt(alt.amount)) return { ok: false, blocker: "no-fuel" };
    if (held.sub(alt.amount).lt(d(ms.reserve))) return { ok: false, blocker: "fuel-reserved" };
  }
  return { ok: true, blocker: null };
}
function batchBlocker(plan, def, ms) {
  if (ms.batchRecipeId !== null) return "insufficient-utility";
  if (ms.runMode === "off") return "no-order";
  const recipe = batchRecipeOf(plan.content, def);
  if (recipe === null) return "no-order";
  if (!requirementMet(plan.state, recipe.requirement)) return "locked";
  const missing = Object.entries(recipe.inputs).some(
    ([resourceId, qty]) => !amountAvailable(plan.state, resourceId, qty)
  );
  if (missing) return "missing-input";
  return "insufficient-utility";
}
function allocateUtilities(state, content) {
  const machines = [];
  for (const def of content.machines) {
    const ms = state.machines[def.id];
    if (!ms || !ms.installed || def.behavior === "manual") continue;
    machines.push({ def, ms });
  }
  const plan = {
    state,
    content,
    machines,
    engaged: /* @__PURE__ */ new Set(),
    granted: /* @__PURE__ */ new Set(),
    newBurns: /* @__PURE__ */ new Set(),
    startingBatches: /* @__PURE__ */ new Set(),
    inputAllocated: /* @__PURE__ */ new Set(),
    supplyBlockers: {},
    reservations: [],
    blockers: {},
    rates: {}
  };
  for (const utilityId of content.utilities) {
    plan.rates[utilityId] = { supply: ZERO, request: ZERO, allocated: ZERO, unused: ZERO };
  }
  computeEngagement(plan);
  for (const utilityId of utilityTopoOrder(content)) {
    let supply = ZERO;
    const sorted = [...machines].sort(machineOrder);
    for (const um of sorted) {
      const { def, ms } = um;
      if (def.behavior !== "supply") continue;
      const outRate = def.utilityOutput?.[utilityId];
      if (outRate === void 0) continue;
      const outcome = supplyMachineOutcome(plan, def, ms, utilityId);
      if (!outcome.ok) {
        if (plan.supplyBlockers[def.id] === void 0 && outcome.blocker !== null) {
          plan.supplyBlockers[def.id] = outcome.blocker;
        }
        continue;
      }
      supply = supply.add(outRate);
      plan.granted.add(def.id);
      if (ms.paidBurnTicks === 0) plan.newBurns.add(def.id);
    }
    for (const um of machines) {
      const { def } = um;
      if (def.behavior !== "convert" || def.conversion === void 0) continue;
      if (def.conversion.to !== utilityId) continue;
      if (!plan.inputAllocated.has(def.id)) continue;
      supply = supply.add(def.conversion.toRate);
    }
    const consumers = [];
    for (const um of sorted) {
      const demand = consumerDemand(plan, um, utilityId);
      if (demand !== null) consumers.push({ um, demand });
    }
    let request = ZERO;
    let allocated = ZERO;
    let remaining = supply;
    for (const { um, demand } of consumers) {
      request = request.add(demand);
      if (remaining.gte(demand)) {
        remaining = remaining.sub(demand);
        allocated = allocated.add(demand);
        plan.granted.add(um.def.id);
        if (um.def.behavior === "convert") plan.inputAllocated.add(um.def.id);
        if (um.def.behavior === "batch" && um.ms.batchRecipeId === null) {
          plan.startingBatches.add(um.def.id);
        }
      }
    }
    plan.rates[utilityId] = { supply, request, allocated, unused: remaining };
  }
  for (const um of machines) {
    const { def, ms } = um;
    if (plan.granted.has(def.id)) {
      plan.blockers[def.id] = null;
      continue;
    }
    if (!ms.enabled) {
      plan.blockers[def.id] = "disabled";
      continue;
    }
    if (def.behavior === "supply") {
      plan.blockers[def.id] = plan.supplyBlockers[def.id] ?? "no-order";
      continue;
    }
    if (def.behavior === "batch") {
      plan.blockers[def.id] = batchBlocker(plan, def, ms);
      continue;
    }
    plan.blockers[def.id] = plan.engaged.has(def.id) ? "insufficient-utility" : "no-order";
  }
  for (const um of [...machines].sort(machineOrder)) {
    const { def, ms } = um;
    if (!plan.granted.has(def.id)) continue;
    if (def.behavior === "supply" && plan.newBurns.has(def.id)) {
      const alt = (def.fuelAlternatives ?? []).find((f) => f.resourceId === ms.selectedFuel);
      if (alt !== void 0) {
        plan.reservations.push({ machineId: def.id, resourceId: alt.resourceId, amount: alt.amount });
      }
    }
    for (const [resourceId, qty] of Object.entries(def.perTickInputs ?? {})) {
      plan.reservations.push({ machineId: def.id, resourceId, amount: qty });
    }
    if (def.behavior === "batch" && plan.startingBatches.has(def.id)) {
      const recipe = batchRecipeOf(plan.content, def);
      if (recipe !== null) {
        for (const [resourceId, qty] of Object.entries(recipe.inputs)) {
          plan.reservations.push({ machineId: def.id, resourceId, amount: qty });
        }
      }
    }
  }
  const machineBlockers = {};
  for (const machineId of Object.keys(state.machines)) machineBlockers[machineId] = null;
  for (const um of machines) machineBlockers[um.def.id] = plan.blockers[um.def.id] ?? null;
  const ordered = [...machines].sort(machineOrder);
  const utilities = content.utilities.map((utilityId) => {
    const rate = plan.rates[utilityId];
    return {
      utilityId,
      supply: rate.supply,
      request: rate.request,
      allocated: rate.allocated,
      unused: rate.unused
    };
  });
  return {
    reservations: plan.reservations,
    utilities,
    grantedMachineIds: ordered.filter((um) => plan.granted.has(um.def.id)).map((um) => um.def.id),
    blockedMachineIds: ordered.filter((um) => (plan.blockers[um.def.id] ?? null) !== null).map((um) => um.def.id),
    machineBlockers
  };
}

// src/engine/steam.ts
var TICK_MS = 1e3;
function machineDefaults(def) {
  return {
    installed: false,
    enabled: false,
    runMode: "off",
    batchRecipeId: null,
    batchTicksRemaining: 0,
    batchCounted: false,
    paidBurnTicks: 0,
    selectedFuel: def?.fuelAlternatives?.[0]?.resourceId ?? null,
    reserve: 0,
    priority: 0,
    placement: 0
  };
}
function createInitialSteamState(nowMs, content) {
  const inventory = {};
  for (const resourceId of content.resources) inventory[resourceId] = ZERO;
  const machines = {};
  for (const machine of content.machines) machines[machine.id] = machineDefaults(machine);
  const facts = {};
  for (const goal of content.goals) facts[goal.id] = false;
  return {
    inventory,
    machines,
    furnaces: [],
    furnaceWork: {},
    manualBatch: null,
    proof: { batches: 0, ticks: 0, output: {} },
    facts,
    counters: {},
    rng: createRng(`steam-${nowMs}`),
    cursorMs: nowMs,
    remainderMs: 0,
    pickaxeTier: 0
  };
}
function counterKey(goalId, index) {
  return `${goalId}#${index}`;
}
function bumpCounters(state, content, matches) {
  let counters = state.counters;
  let copied = false;
  for (const goal of content.goals) {
    goal.events.forEach((event, index) => {
      if (!matches(event)) return;
      if (!copied) {
        counters = { ...counters };
        copied = true;
      }
      const key = counterKey(goal.id, index);
      counters[key] = (counters[key] ?? 0) + 1;
    });
  }
  return copied ? { ...state, counters } : state;
}
function settleGoals(state, content, isDone) {
  let current = state;
  let changed = true;
  while (changed) {
    changed = false;
    for (const goal of content.goals) {
      if (current.facts[goal.id] === true) continue;
      if (!requirementMet(current, goal.prerequisite)) continue;
      if (!isDone(goal, current)) continue;
      current = { ...current, facts: { ...current.facts, [goal.id]: true } };
      changed = true;
    }
  }
  return current;
}
function settleFacts(state, content) {
  return settleGoals(
    state,
    content,
    (goal, current) => goal.events.every((event, index) => {
      if (event.kind === "proof") return false;
      return (current.counters[counterKey(goal.id, index)] ?? 0) >= event.target;
    })
  );
}
function hasProofEvent(goal) {
  return goal.events.some((event) => event.kind === "proof");
}
function evaluateProof(state, content) {
  return settleGoals(state, content, (goal, current) => {
    if (!hasProofEvent(goal)) return false;
    return goal.events.every((event) => {
      if (event.kind !== "proof") return true;
      if (current.proof.batches < event.batches) return false;
      if (current.proof.ticks < event.ticks) return false;
      return Object.entries(event.output).every(
        ([resourceId, qty]) => (current.proof.output[resourceId] ?? ZERO).gte(qty)
      );
    });
  });
}
function newlyFacts(before, after) {
  const facts = [];
  for (const [goalId, value] of Object.entries(after.facts)) {
    if (value === true && before.facts[goalId] !== true) facts.push(goalId);
  }
  return facts;
}
function deltaFor(before, after, content) {
  const delta = {};
  for (const resourceId of content.resources) {
    delta[resourceId] = (after.inventory[resourceId] ?? ZERO).sub(before.inventory[resourceId] ?? ZERO);
  }
  return delta;
}
function allMachineBlockers(state) {
  const blockers = {};
  for (const machineId of Object.keys(state.machines)) blockers[machineId] = null;
  return blockers;
}
function zeroSummary(state, content, elapsedMs) {
  return {
    elapsedMs,
    simulatedTicks: 0,
    inventoryDelta: deltaFor(state, state, content),
    completedRecipeCounts: {},
    machineBlockers: allMachineBlockers(state),
    wonDuringReplay: false
  };
}
function settleMachineTick(state, content) {
  const plan = allocateUtilities(state, content);
  const attemptActive = state.proof.batches > 0 || state.proof.ticks > 0 || Object.values(state.machines).some((ms) => ms.batchCounted && ms.batchRecipeId !== null);
  if (plan.grantedMachineIds.length === 0 && plan.reservations.length === 0 && !attemptActive) {
    return { state, completedRecipeCounts: {}, machineBlockers: plan.machineBlockers };
  }
  const granted = new Set(plan.grantedMachineIds);
  let inventory = state.inventory;
  for (const reservation of plan.reservations) {
    inventory = {
      ...inventory,
      [reservation.resourceId]: (inventory[reservation.resourceId] ?? ZERO).sub(reservation.amount)
    };
  }
  let machines = state.machines;
  let countedAdvanced = false;
  const completed = [];
  for (const def of content.machines) {
    const ms = machines[def.id];
    if (!ms || !ms.installed || !granted.has(def.id)) continue;
    if (def.behavior === "supply") {
      let paid = ms.paidBurnTicks;
      if (paid === 0) {
        const alt = (def.fuelAlternatives ?? []).find((f) => f.resourceId === ms.selectedFuel);
        if (alt !== void 0) paid = alt.paidTicks;
      }
      machines = { ...machines, [def.id]: { ...ms, paidBurnTicks: Math.max(0, paid - 1) } };
    } else if (def.behavior === "batch") {
      let next = ms;
      if (next.batchRecipeId === null) {
        const recipe = batchRecipeOf(content, def);
        if (recipe === null) continue;
        next = {
          ...next,
          batchRecipeId: recipe.id,
          batchTicksRemaining: recipe.durationTicks,
          batchCounted: next.runMode === "repeat"
        };
      }
      const ticksRemaining = next.batchTicksRemaining - 1;
      if (ticksRemaining > 0) {
        machines = { ...machines, [def.id]: { ...next, batchTicksRemaining: ticksRemaining } };
        if (next.batchCounted) countedAdvanced = true;
      } else {
        const recipe = content.recipes.find((r) => r.id === next.batchRecipeId);
        if (next.batchCounted) countedAdvanced = true;
        let cleared = {
          ...next,
          batchRecipeId: null,
          batchTicksRemaining: 0,
          batchCounted: false
        };
        if (cleared.runMode === "once") cleared = { ...cleared, runMode: "off" };
        machines = { ...machines, [def.id]: cleared };
        if (recipe !== void 0) completed.push({ recipe, counted: next.batchCounted });
      }
    }
  }
  let current = { ...state, inventory, machines };
  if (countedAdvanced) {
    current = { ...current, proof: { ...current.proof, ticks: current.proof.ticks + 1 } };
  }
  const completedRecipeCounts = {};
  for (const { recipe, counted } of completed) {
    current = addOutputs(current, recipe.outputs);
    completedRecipeCounts[recipe.id] = (completedRecipeCounts[recipe.id] ?? 0) + 1;
    if (counted) {
      const output = { ...current.proof.output };
      for (const [resourceId, qty] of Object.entries(recipe.outputs)) {
        output[resourceId] = (output[resourceId] ?? ZERO).add(qty);
      }
      current = {
        ...current,
        proof: { ...current.proof, batches: current.proof.batches + 1, output }
      };
    }
    current = bumpCounters(current, content, (event) => event.kind === "recipe" && event.recipeId === recipe.id);
    for (const factId of recipe.emitsFactIds ?? []) {
      current = { ...current, facts: { ...current.facts, [factId]: true } };
    }
    current = settleFacts(current, content);
    current = evaluateProof(current, content);
  }
  if (attemptActive && !countedAdvanced) {
    let machinesReset = current.machines;
    for (const [machineId, ms] of Object.entries(current.machines)) {
      if (ms.batchCounted && ms.batchRecipeId !== null) {
        machinesReset = { ...machinesReset, [machineId]: { ...ms, batchCounted: false } };
      }
    }
    current = { ...current, proof: { batches: 0, ticks: 0, output: {} }, machines: machinesReset };
  }
  return { state: current, completedRecipeCounts, machineBlockers: plan.machineBlockers };
}
function advanceSteam(state, nowMs, content) {
  if (!Number.isInteger(nowMs) || nowMs < state.cursorMs) {
    return { state, summary: zeroSummary(state, content, 0) };
  }
  const elapsedMs = nowMs - state.cursorMs;
  const totalMs = state.remainderMs + elapsedMs;
  const capped = totalMs > PRODUCER_OFFLINE_CAP_MS;
  const ticks = Math.floor((capped ? PRODUCER_OFFLINE_CAP_MS : totalMs) / TICK_MS);
  if (ticks === 0) {
    return { state, summary: zeroSummary(state, content, elapsedMs) };
  }
  if (state.manualBatch !== null && !content.recipes.some((r) => r.id === state.manualBatch?.recipeId)) {
    return { state, summary: zeroSummary(state, content, 0) };
  }
  let current = state;
  const slots = [state.manualBatch, ...state.furnaces];
  const furnaceWork = { ...state.furnaceWork };
  const burningFurnaces = new Set(Object.keys(furnaceWork).map(Number).filter((index) => furnaceWork[index].fire));
  const smeltingFuels = burningFurnaces.size ? furnaceFuels(content) : [];
  const smeltables = burningFurnaces.size ? furnaceSmeltables(content) : {};
  const active = new Set(slots.flatMap((batch, index) => batch ? [index] : []));
  const completedRecipeCounts = {};
  const firstBlockers = {};
  for (let i = 0; i < ticks; i++) {
    for (const index of active) {
      const batch = slots[index];
      if (!batch) continue;
      if (batch.ticksRemaining > 1) {
        slots[index] = { ...batch, ticksRemaining: batch.ticksRemaining - 1 };
        continue;
      }
      active.delete(index);
      slots[index] = null;
      const recipe = content.recipes.find((r) => r.id === batch.recipeId);
      if (!recipe) continue;
      const gains = {};
      for (const [id, qty] of Object.entries(batch.gain ?? {})) gains[id] = d(qty);
      current = addOutputs(addOutputs(current, recipe.outputs), gains);
      completedRecipeCounts[recipe.id] = (completedRecipeCounts[recipe.id] ?? 0) + 1;
      for (const factId of recipe.emitsFactIds ?? []) {
        current = { ...current, facts: { ...current.facts, [factId]: true } };
      }
      let counted = bumpCounters(current, content, (event) => event.kind === "recipe" && event.recipeId === recipe.id);
      for (const [ingotId, qty] of Object.entries(batch.gain ?? {})) {
        for (let i2 = 0; i2 < qty; i2++) {
          counted = bumpCounters(counted, content, (event) => event.kind === "smelt" && event.ingotId === ingotId);
        }
      }
      current = settleFacts(counted, content);
    }
    for (const index of burningFurnaces) {
      const result = smeltFurnaceItem(furnaceWork[index], smeltingFuels, smeltables);
      if (!result) continue;
      furnaceWork[index] = result.next;
      if (!result.next.fire) burningFurnaces.delete(index);
      if (result.refund.gt(ZERO)) current = addOutputs(current, { [result.fuelId]: result.refund });
      current = addOutputs(current, { [result.outputId]: result.amount });
      let counted = bumpCounters(current, content, (event) => event.kind === "smelt" && event.ingotId === result.outputId);
      if (result.recipeId !== null) counted = bumpCounters(counted, content, (event) => event.kind === "recipe" && event.recipeId === result.recipeId);
      current = settleFacts(counted, content);
    }
    const machineTick = settleMachineTick(current, content);
    current = machineTick.state;
    for (const [recipeId, count] of Object.entries(machineTick.completedRecipeCounts)) {
      completedRecipeCounts[recipeId] = (completedRecipeCounts[recipeId] ?? 0) + count;
    }
    for (const [machineId, reason] of Object.entries(machineTick.machineBlockers)) {
      if (reason !== null && firstBlockers[machineId] === void 0) firstBlockers[machineId] = reason;
    }
    current = settleLegacyTick(current);
  }
  current = {
    ...current,
    manualBatch: slots[0],
    furnaces: slots.slice(1),
    furnaceWork,
    cursorMs: capped ? nowMs : state.cursorMs + ticks * TICK_MS,
    remainderMs: capped ? 0 : totalMs % TICK_MS
  };
  const machineBlockers = {};
  for (const machineId of Object.keys(state.machines)) {
    machineBlockers[machineId] = firstBlockers[machineId] ?? null;
  }
  const wonDuringReplay = content.goals.some(
    (goal) => hasProofEvent(goal) && state.facts[goal.id] !== true && current.facts[goal.id] === true
  );
  return {
    state: current,
    summary: {
      elapsedMs,
      simulatedTicks: ticks,
      inventoryDelta: deltaFor(state, current, content),
      completedRecipeCounts,
      machineBlockers,
      wonDuringReplay
    }
  };
}
function rollDrops(state, drops) {
  let rng = state.rng;
  const gains = {};
  for (const drop of drops) {
    const chance = nextRng(rng);
    rng = chance.rng;
    if (chance.value >= drop.chance) continue;
    const amount = rollDecimal(rng, drop.min, drop.max);
    rng = amount.rng;
    gains[drop.resource] = (gains[drop.resource] ?? ZERO).add(amount.value);
  }
  return { gains, rng };
}
function applyGather(state, sourceId, content) {
  const source = content.sources.find((s) => s.id === sourceId);
  if (!source) return { state, blockReason: "invalid-command", facts: [] };
  if (!requirementMet(state, source.requirement)) return { state, blockReason: "locked", facts: [] };
  const rolled = source.drops === void 0 ? null : rollDrops(state, source.drops);
  const withRng = rolled === null ? state : { ...state, rng: rolled.rng };
  const gathered = bumpCounters(
    addOutputs(withRng, rolled === null ? source.gain : rolled.gains),
    content,
    (event) => event.kind === "gather" && event.sourceId === source.id
  );
  return { state: settleFacts(gathered, content), blockReason: null, facts: [] };
}
function applyAdjust(state, gain, spend) {
  let inventory = state.inventory;
  for (const [resourceId, qty] of Object.entries(spend)) {
    const have = inventory[resourceId] ?? ZERO;
    if (have.lt(qty)) return { state, blockReason: "missing-input", facts: [] };
    inventory = { ...inventory, [resourceId]: have.sub(qty) };
  }
  return { state: addOutputs({ ...state, inventory }, gain), blockReason: null, facts: [] };
}
function installationFull(state, content, id) {
  if (id !== "furnace") return state.machines[id]?.installed === true;
  return state.furnaces.length >= (content.machines.find((m) => m.id === id)?.maxCount ?? 1);
}
function furnaceFuelSpend(state, content) {
  const alternatives = content.machines.find((m) => m.id === "furnace")?.fuelAlternatives ?? [];
  const selected = state.machines.furnace?.selectedFuel;
  const alt = alternatives.find((f) => f.resourceId === selected) ?? alternatives[0];
  if (alt === void 0) return null;
  return { resourceId: alt.resourceId, amount: alt.amount };
}
function applyStartRecipe(state, recipeId, content) {
  if (recipeId === "smelt-batch") return { state, blockReason: "invalid-command", facts: [] };
  const recipe = content.recipes.find((r) => r.id === recipeId);
  if (!recipe) return { state, blockReason: "invalid-command", facts: [] };
  const stationId = recipe.stationId;
  if (stationId !== HAND_STATION_ID && state.machines[stationId]?.installed !== true) {
    return { state, blockReason: "locked", facts: [] };
  }
  if (!requirementMet(state, recipe.requirement)) return { state, blockReason: "locked", facts: [] };
  if (recipe.oneTime === true && (recipe.emitsFactIds ?? []).some((factId) => state.facts[factId] === true)) {
    return { state, blockReason: "locked", facts: [] };
  }
  const installId = recipe.installsStationId;
  if (installId !== void 0 && installationFull(state, content, installId)) {
    return { state, blockReason: "already-installed", facts: [] };
  }
  const slot = stationId === "furnace" ? state.furnaces.findIndex((legacy2, index) => !legacy2 && !state.furnaceWork[index]?.fire) : void 0;
  if (recipe.durationTicks > 0 && (slot === void 0 ? state.manualBatch !== null : slot < 0)) {
    return { state, blockReason: "busy", facts: [] };
  }
  for (const [resourceId, qty] of Object.entries(recipe.inputs)) {
    if ((state.inventory[resourceId] ?? ZERO).lt(qty)) return { state, blockReason: "missing-input", facts: [] };
  }
  for (const toolId of recipe.tools ?? []) {
    if ((state.inventory[toolId] ?? ZERO).lt(1)) return { state, blockReason: "missing-input", facts: [] };
  }
  const fuel = stationId === "furnace" && recipe.durationTicks > 0 ? furnaceFuelSpend(state, content) : null;
  if (fuel !== null && (state.inventory[fuel.resourceId] ?? ZERO).lt(fuel.amount)) {
    return { state, blockReason: "missing-input", facts: [] };
  }
  let next = subtractInputs(state, recipe.inputs);
  if (fuel !== null) next = subtractInputs(next, { [fuel.resourceId]: fuel.amount });
  if (recipe.durationTicks === 0) {
    if (installId !== void 0) {
      if (installId === "furnace") next = { ...next, furnaces: [...next.furnaces, null] };
      const installDef = content.machines.find((m) => m.id === installId);
      const placement = 1 + Math.max(0, ...Object.values(next.machines).map((ms) => ms.placement));
      next = {
        ...next,
        machines: next.machines[installId]?.installed ? next.machines : { ...next.machines, [installId]: { ...machineDefaults(installDef), installed: true, placement } }
      };
      next = bumpCounters(next, content, (event) => event.kind === "install" && event.stationId === installId);
    }
    for (const factId of recipe.emitsFactIds ?? []) {
      next = { ...next, facts: { ...next.facts, [factId]: true } };
    }
    next = bumpCounters(next, content, (event) => event.kind === "recipe" && event.recipeId === recipe.id);
    return { state: settleFacts(addOutputs(next, recipe.outputs), content), blockReason: null, facts: [] };
  }
  const batch = { recipeId: recipe.id, ticksRemaining: recipe.durationTicks };
  if (slot === void 0) next = { ...next, manualBatch: batch };
  else {
    const furnaces = [...next.furnaces];
    furnaces[slot] = batch;
    next = { ...next, furnaces };
  }
  return { state: next, blockReason: null, facts: [] };
}
function applySmeltBatch(state, command, content) {
  if (state.machines.furnace?.installed !== true) {
    return { state, blockReason: "locked", facts: [] };
  }
  const slot = state.furnaces.findIndex((legacy2, index) => !legacy2 && !state.furnaceWork[index]?.fire);
  if (slot < 0) return { state, blockReason: "busy", facts: [] };
  const entries = Object.entries(command.ores);
  if (entries.length === 0) return { state, blockReason: "invalid-command", facts: [] };
  let total = 0;
  const gain = {};
  const spend = {};
  for (const [oreId, qty] of entries) {
    if (!Number.isSafeInteger(qty) || qty < 1) return { state, blockReason: "invalid-command", facts: [] };
    const recipe = veinContent.smeltRecipes.find((entry) => entry.sources.includes(oreId));
    if (recipe === void 0) return { state, blockReason: "invalid-command", facts: [] };
    total += qty;
    if (total > SMELT_BATCH_SIZE) return { state, blockReason: "invalid-command", facts: [] };
    gain[recipe.ingotId] = (gain[recipe.ingotId] ?? 0) + qty;
    spend[oreId] = d(qty);
  }
  const fuel = furnaceFuelSpend(state, content);
  if (fuel === null) return { state, blockReason: "missing-input", facts: [] };
  spend[fuel.resourceId] = fuel.amount;
  for (const [resourceId, qty] of Object.entries(spend)) {
    if ((state.inventory[resourceId] ?? ZERO).lt(qty)) return { state, blockReason: "missing-input", facts: [] };
  }
  const furnaces = [...state.furnaces];
  furnaces[slot] = { recipeId: "smelt-batch", ticksRemaining: total, gain };
  const next = subtractInputs({ ...state, furnaces }, spend);
  return { state: next, blockReason: null, facts: [] };
}
function machineGate(state, machineId, content) {
  const def = content.machines.find((m) => m.id === machineId);
  if (!def) return { ok: false, transition: { state, blockReason: "invalid-command", facts: [] } };
  const ms = state.machines[def.id];
  if (!ms?.installed) return { ok: false, transition: { state, blockReason: "locked", facts: [] } };
  return { ok: true, def, ms };
}
function applyRunMachine(state, command, content) {
  const gate = machineGate(state, command.machineId, content);
  if (!gate.ok) return gate.transition;
  const { def, ms } = gate;
  if (command.mode === "once" && ms.batchRecipeId !== null) {
    return { state, blockReason: "busy", facts: [] };
  }
  const next = { ...ms, enabled: true, runMode: command.mode };
  return { state: { ...state, machines: { ...state.machines, [def.id]: next } }, blockReason: null, facts: [] };
}
function applyStopRepeat(state, command, content) {
  const gate = machineGate(state, command.machineId, content);
  if (!gate.ok) return gate.transition;
  const { def, ms } = gate;
  const next = { ...ms, runMode: "off" };
  return { state: { ...state, machines: { ...state.machines, [def.id]: next } }, blockReason: null, facts: [] };
}
function applyToggleMachine(state, command, content) {
  const gate = machineGate(state, command.machineId, content);
  if (!gate.ok) return gate.transition;
  const { def, ms } = gate;
  const next = { ...ms, enabled: !ms.enabled };
  return { state: { ...state, machines: { ...state.machines, [def.id]: next } }, blockReason: null, facts: [] };
}
function applySetFuel(state, command, content) {
  const gate = machineGate(state, command.machineId, content);
  if (!gate.ok) return gate.transition;
  const { def, ms } = gate;
  if (!(def.fuelAlternatives ?? []).some((f) => f.resourceId === command.resourceId)) {
    return { state, blockReason: "invalid-command", facts: [] };
  }
  const next = { ...ms, selectedFuel: command.resourceId };
  return { state: { ...state, machines: { ...state.machines, [def.id]: next } }, blockReason: null, facts: [] };
}
function applySetReserve(state, command, content) {
  const gate = machineGate(state, command.machineId, content);
  if (!gate.ok) return gate.transition;
  const { def, ms } = gate;
  if (!Number.isInteger(command.amount) || command.amount < 0) {
    return { state, blockReason: "invalid-command", facts: [] };
  }
  const next = { ...ms, reserve: command.amount };
  return { state: { ...state, machines: { ...state.machines, [def.id]: next } }, blockReason: null, facts: [] };
}
function applyAdminGrant(state, scope, content) {
  const grantResources = scope === "resources" || scope === "all";
  const grantMaterials = scope === "materials" || scope === "all";
  const grantStations = scope === "stations" || scope === "all";
  const grantQuests = scope === "quests" || scope === "all";
  let inventory = state.inventory;
  if (grantResources || grantMaterials) {
    const ids = /* @__PURE__ */ new Set([
      ...grantResources ? content.resources : [],
      ...grantMaterials ? veinContent.materials.map((material) => material.id) : []
    ]);
    const grants = {};
    for (const resourceId of ids) grants[resourceId] = ADMIN_GRANT_AMOUNT;
    inventory = addOutputs(state, grants).inventory;
  }
  let machines = state.machines;
  let furnaces = state.furnaces;
  if (grantStations) {
    for (const def of content.machines) {
      if (machines[def.id]?.installed === true) continue;
      const placement = 1 + Math.max(0, ...Object.values(machines).map((ms) => ms.placement));
      machines = { ...machines, [def.id]: { ...machineDefaults(def), installed: true, placement } };
      if (def.id === "furnace" && furnaces.length < def.maxCount) furnaces = [...furnaces, null];
    }
  }
  let facts = state.facts;
  let counters = state.counters;
  let proof = state.proof;
  if (grantQuests) {
    for (const goal of content.goals) {
      facts = { ...facts, [goal.id]: true };
      for (const [index, event] of goal.events.entries()) {
        if (event.kind === "proof") {
          if (proof.batches < event.batches || proof.ticks < event.ticks) {
            proof = {
              ...proof,
              batches: Math.max(proof.batches, event.batches),
              ticks: Math.max(proof.ticks, event.ticks)
            };
          }
          const output = { ...proof.output };
          for (const [resourceId, qty] of Object.entries(event.output)) {
            if ((output[resourceId] ?? ZERO).lt(qty)) output[resourceId] = qty;
          }
          proof = { ...proof, output };
        } else {
          const key = counterKey(goal.id, index);
          if ((counters[key] ?? 0) < event.target) counters = { ...counters, [key]: event.target };
        }
      }
    }
  }
  const next = settleFacts({ ...state, inventory, machines, furnaces, facts, counters, proof }, content);
  return { state: next, blockReason: null, facts: [] };
}
function applySteamCommand(state, command, content) {
  if (!Number.isInteger(command.nowMs)) {
    return { state, blockReason: "invalid-command", facts: [] };
  }
  const clockFreeGather = command.kind === "gather" && content.sources.some((source) => source.id === command.sourceId && source.drops !== void 0);
  const settled = clockFreeGather ? state : advanceSteam(state, command.nowMs, content).state;
  let applied;
  switch (command.kind) {
    case "tick":
      applied = { state: settled, blockReason: null, facts: [] };
      break;
    case "gather":
      applied = applyGather(settled, command.sourceId, content);
      break;
    case "adjust":
      applied = applyAdjust(settled, command.gain, command.spend);
      break;
    case "adminGrant":
      applied = applyAdminGrant(settled, command.scope, content);
      break;
    case "startRecipe":
      applied = applyStartRecipe(settled, command.recipeId, content);
      break;
    case "startSmeltBatch":
      applied = applySmeltBatch(settled, command, content);
      break;
    case "loadFurnaceOre":
    case "takeFurnaceOre":
    case "setFurnaceFuel":
    case "startFurnace":
    case "setAllFurnaceFuel":
      applied = applyFurnaceCommand(settled, command, content);
      break;
    case "runMachine":
      applied = applyRunMachine(settled, command, content);
      break;
    case "stopRepeat":
      applied = applyStopRepeat(settled, command, content);
      break;
    case "toggleMachine":
      applied = applyToggleMachine(settled, command, content);
      break;
    case "setFuel":
      applied = applySetFuel(settled, command, content);
      break;
    case "pickaxeCrafted": {
      const tiered = { ...settled, pickaxeTier: Math.max(settled.pickaxeTier, command.tier) };
      applied = {
        state: settleFacts(
          bumpCounters(tiered, content, (event) => event.kind === "pickaxe" && event.tier === command.tier),
          content
        ),
        blockReason: null,
        facts: []
      };
      break;
    }
    case "setReserve":
      applied = applySetReserve(settled, command, content);
      break;
    default:
      applied = (command, { state: settled, blockReason: "invalid-command", facts: [] });
      break;
  }
  return { ...applied, facts: newlyFacts(state, applied.state) };
}

// src/engine/save/schema.ts
var CURRENT_SAVE_VERSION = 21;
var STEAM_SAVE_VERSION = 30;
function parseDecimal(value, field) {
  if (typeof value !== "string") throw new Error(`Expected string for ${field}, got ${typeof value}`);
  const result = d(value);
  if (!Number.isFinite(result.mantissa) || !Number.isFinite(result.exponent)) {
    throw new Error(`Malformed Decimal for ${field}: "${value}"`);
  }
  return result;
}
function serializeDecimalMap(map) {
  const out = {};
  for (const [key, value] of Object.entries(map)) out[key] = value.toString();
  return out;
}
function serializeSteam(state) {
  const machines = {};
  for (const [machineId, ms] of Object.entries(state.machines)) machines[machineId] = { ...ms };
  const serialized = {
    inventory: serializeDecimalMap(state.inventory),
    machines,
    furnaces: state.furnaces.map((batch) => batch && { ...batch }),
    furnaceWork: Object.fromEntries(Object.entries(state.furnaceWork).map(([index, load]) => [index, {
      ...load,
      ores: serializeDecimalMap(load.ores),
      fire: load.fire && {
        resourceId: load.fire.resourceId,
        reserved: load.fire.reserved.toString(),
        heat: load.fire.heat.toString(),
        smelted: load.fire.smelted.toString()
      }
    }])),
    manualBatch: state.manualBatch === null ? null : { ...state.manualBatch },
    proof: {
      batches: state.proof.batches,
      ticks: state.proof.ticks,
      output: serializeDecimalMap(state.proof.output)
    },
    facts: { ...state.facts },
    counters: { ...state.counters },
    rng: { ...state.rng },
    cursorMs: state.cursorMs,
    remainderMs: state.remainderMs,
    pickaxeTier: state.pickaxeTier
  };
  const legacy2 = state.legacy;
  if (legacy2 !== void 0) {
    serialized.legacy = {
      enabled: legacy2.enabled,
      generatorCount: legacy2.generatorCount,
      drillCounts: { ...legacy2.drillCounts },
      labCount: legacy2.labCount,
      science: legacy2.science.toString(),
      labSharePercent: legacy2.labSharePercent,
      tapOreId: legacy2.tapOreId,
      researchedIds: [...legacy2.researchedIds],
      rng: { ...legacy2.rng }
    };
  }
  return serialized;
}
function toSteamEnvelope(state, nowMs) {
  return { version: STEAM_SAVE_VERSION, savedAt: nowMs, state: serializeSteam(state) };
}

// src/engine/save/migrate.ts
function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function requireFiniteNumber(value, field) {
  if (typeof value !== "number" || !Number.isFinite(value)) throw new Error(`invalid ${field}`);
  return value;
}
function requireCount(value, field) {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    throw new Error(`invalid ${field}`);
  }
  return value;
}
function requireBoolean(value, field) {
  if (typeof value !== "boolean") throw new Error(`invalid ${field}`);
  return value;
}
function parseDecimalMap(raw, field) {
  if (!isPlainObject(raw)) throw new Error(`invalid ${field}`);
  const out = {};
  for (const [key, value] of Object.entries(raw)) {
    if (key === "__proto__" || key === "constructor" || key === "prototype") continue;
    const qty = parseDecimal(value, `${field}.${key}`);
    if (qty.lt(ZERO)) throw new Error(`negative balance for "${key}"`);
    out[key] = qty;
  }
  return out;
}
function parseRng(raw, where) {
  if (!isPlainObject(raw)) throw new Error(`invalid ${where}.rng`);
  if (typeof raw.seed !== "string") throw new Error(`invalid ${where}.rng.seed`);
  return { seed: raw.seed, counter: requireCount(raw.counter, `${where}.rng.counter`) };
}
function parseDrillCounts(raw, where) {
  const knownFleets = new Set(miningContent.drills.map((f) => f.digsOreId));
  const coalFleet = miningContent.drills[0].digsOreId;
  const rawCounts = raw.drillCounts;
  if (rawCounts !== void 0) {
    if (!isPlainObject(rawCounts)) throw new Error(`invalid ${where}.drillCounts`);
    const out = {};
    for (const [fleetId, value] of Object.entries(rawCounts)) {
      const count = requireCount(value, `${where}.drillCounts.${fleetId}`);
      if (!knownFleets.has(fleetId) && count > 0) {
        throw new Error(`unsupported equipment mapping: unknown fleet "${fleetId}"`);
      }
      out[fleetId] = count;
    }
    return out;
  }
  if (raw.drillCount !== void 0) {
    return { [coalFleet]: requireCount(raw.drillCount, `${where}.drillCount`) };
  }
  return { [coalFleet]: miningContent.tuning.starterDrills };
}
function parseResearchIds(raw, where) {
  if (raw === void 0) return [];
  if (!Array.isArray(raw)) throw new Error(`invalid ${where}.researchedIds`);
  const out = [];
  for (const entry of raw) {
    if (typeof entry !== "string") throw new Error(`invalid ${where}.researchedIds entry`);
    out.push(entry);
  }
  return out;
}
function parseLegacyFields(raw, where) {
  const generatorCount = requireCount(raw.generatorCount, `${where}.generatorCount`);
  const labCount = requireCount(raw.labCount, `${where}.labCount`);
  const drillCounts = parseDrillCounts(raw, where);
  const tapOreId = typeof raw.tapOreId === "string" && miningContent.oreTypes.some((o) => o.id === raw.tapOreId) ? raw.tapOreId : miningContent.tuning.tapYield.oreId;
  const share = raw.labSharePercent;
  if (typeof share !== "number" || !Number.isFinite(share) || share < 0 || share > 100) {
    throw new Error(`invalid ${where}.labSharePercent`);
  }
  const science = parseDecimal(raw.science, `${where}.science`);
  if (science.lt(ZERO)) throw new Error(`negative ${where}.science`);
  const researchedIds = parseResearchIds(raw.researchedIds, where);
  return { generatorCount, drillCounts, labCount, science, labSharePercent: share, tapOreId, researchedIds };
}
function seedCatalogResources(inventory, content) {
  for (const resourceId of content.resources) {
    if (!(resourceId in inventory)) inventory[resourceId] = ZERO;
  }
}
function migrateV21ToSteam(raw, nowMs, content) {
  if (!isPlainObject(raw)) throw new Error("Envelope is not an object");
  if (raw.version !== CURRENT_SAVE_VERSION) {
    throw new Error(`unsupported save version ${String(raw.version)}; expected ${CURRENT_SAVE_VERSION}`);
  }
  requireFiniteNumber(raw.savedAt, "savedAt");
  if (!isPlainObject(raw.state)) throw new Error("invalid state");
  requireFiniteNumber(raw.state.lastTick, "lastTick");
  const rng = parseRng(raw.state.rng, "state");
  if (!isPlainObject(raw.state.mine)) throw new Error("invalid mine");
  const mine = raw.state.mine;
  if (!isPlainObject(mine.power)) throw new Error("invalid mine.power");
  const inventory = parseDecimalMap(mine.inventory, "mine.inventory");
  seedCatalogResources(inventory, content);
  const legacy2 = {
    enabled: false,
    ...parseLegacyFields(mine.power, "mine.power"),
    rng
  };
  const base = createInitialSteamState(nowMs, content);
  return { ...base, inventory, legacy: legacy2 };
}
function parseMachineState(machineId, raw, content) {
  if (!isPlainObject(raw)) throw new Error(`invalid machine "${machineId}"`);
  const def = content.machines.find((m) => m.id === machineId);
  const installed = requireBoolean(raw.installed, `${machineId}.installed`);
  const enabled = requireBoolean(raw.enabled, `${machineId}.enabled`);
  if (raw.runMode !== "off" && raw.runMode !== "once" && raw.runMode !== "repeat") {
    throw new Error(`invalid runMode for machine "${machineId}"`);
  }
  let batchRecipeId = null;
  if (raw.batchRecipeId !== void 0 && raw.batchRecipeId !== null) {
    if (typeof raw.batchRecipeId !== "string" || !content.recipes.some((r) => r.id === raw.batchRecipeId)) {
      throw new Error(`unknown active recipe "${String(raw.batchRecipeId)}"`);
    }
    batchRecipeId = raw.batchRecipeId;
  }
  const batchTicksRemaining = requireCount(raw.batchTicksRemaining, `${machineId}.batchTicksRemaining`);
  const batchCounted = requireBoolean(raw.batchCounted, `${machineId}.batchCounted`);
  const paidBurnTicks = requireCount(raw.paidBurnTicks, `${machineId}.paidBurnTicks`);
  let selectedFuel = null;
  if (raw.selectedFuel !== void 0 && raw.selectedFuel !== null) {
    if (typeof raw.selectedFuel !== "string" || !(def?.fuelAlternatives ?? []).some((f) => f.resourceId === raw.selectedFuel)) {
      throw new Error(`unknown fuel "${String(raw.selectedFuel)}" for machine "${machineId}"`);
    }
    selectedFuel = raw.selectedFuel;
  }
  const reserve = requireCount(raw.reserve, `${machineId}.reserve`);
  const priority = requireCount(raw.priority, `${machineId}.priority`);
  const placement = requireCount(raw.placement, `${machineId}.placement`);
  return {
    installed,
    enabled,
    runMode: raw.runMode,
    batchRecipeId,
    batchTicksRemaining,
    batchCounted,
    paidBurnTicks,
    selectedFuel,
    reserve,
    priority,
    placement
  };
}
function deserializeSteamState(raw, content) {
  if (!isPlainObject(raw)) throw new Error("invalid steam state");
  const base = createInitialSteamState(0, content);
  const inventory = parseDecimalMap(raw.inventory, "inventory");
  seedCatalogResources(inventory, content);
  const machines = { ...base.machines };
  if (!isPlainObject(raw.machines)) throw new Error("invalid machines");
  for (const [machineId, value] of Object.entries(raw.machines)) {
    if (!content.machines.some((m) => m.id === machineId)) {
      throw new Error(`unknown active machine "${machineId}"`);
    }
    machines[machineId] = parseMachineState(machineId, value, content);
  }
  function parseBatch(value, furnace) {
    if (value === null) return null;
    if (!isPlainObject(value)) throw new Error("invalid batch");
    const recipe = content.recipes.find((r) => r.id === value.recipeId);
    const ticksRemaining = requireCount(value.ticksRemaining, "batch.ticksRemaining");
    if (!recipe || recipe.stationId === "furnace" !== furnace || ticksRemaining < 1 || ticksRemaining > recipe.durationTicks || !machines[recipe.stationId]?.installed || content.machines.find((m) => m.id === recipe.stationId)?.behavior !== "manual") {
      throw new Error(`invalid active recipe "${String(value.recipeId)}"`);
    }
    let gain;
    if (value.gain !== void 0) {
      if (!isPlainObject(value.gain)) throw new Error("invalid batch gain");
      gain = {};
      for (const [resourceId, qty] of Object.entries(value.gain)) {
        gain[resourceId] = requireCount(qty, `batch.gain.${resourceId}`);
      }
    }
    return { recipeId: recipe.id, ticksRemaining, gain };
  }
  const manualBatch = parseBatch(raw.manualBatch ?? null, false);
  if (!Array.isArray(raw.furnaces) || Boolean(machines.furnace?.installed) !== raw.furnaces.length > 0) {
    throw new Error("invalid furnace count");
  }
  const furnaces = raw.furnaces.map((value) => parseBatch(value, true));
  const furnaceWork = {};
  if (raw.furnaceWork !== void 0) {
    if (!isPlainObject(raw.furnaceWork)) throw new Error("invalid furnace work");
    const fuelIds = new Set(furnaceFuels(content).map((fuel) => fuel.resourceId));
    const smeltables = furnaceSmeltables(content);
    for (const [key, value] of Object.entries(raw.furnaceWork)) {
      const index = Number(key);
      if (!Number.isInteger(index) || String(index) !== key || index < 0 || index >= furnaces.length || !isPlainObject(value)) {
        throw new Error("invalid furnace slot");
      }
      const ores = parseDecimalMap(value.ores, "furnace ores");
      for (const [oreId, qty] of Object.entries(ores)) {
        if (!Object.prototype.hasOwnProperty.call(smeltables, oreId) || !isWholeAmount(qty) || !qty.gt(ZERO)) throw new Error("invalid loaded ore");
      }
      const fuel = value.fuel;
      if (fuel !== null && (typeof fuel !== "string" || !fuelIds.has(fuel))) throw new Error("invalid furnace fuel");
      let fire = null;
      if (value.fire !== null) {
        const source = value.fire;
        if (!isPlainObject(source) || typeof source.resourceId !== "string" || !fuelIds.has(source.resourceId) || !Object.keys(ores).length || furnaces[index] !== null) throw new Error("invalid furnace fire");
        const reserved = parseDecimal(source.reserved, "reserved furnace fuel");
        const heat = parseDecimal(source.heat, "furnace heat");
        const smelted = parseDecimal(source.smelted, "smelted ore");
        if (reserved.lt(ZERO) || !isWholeAmount(heat) || !isWholeAmount(smelted) || !reserved.add(heat).gt(ZERO)) {
          throw new Error("invalid furnace fuel reserve");
        }
        fire = { resourceId: source.resourceId, reserved, heat, smelted };
      }
      furnaceWork[index] = { ores, fuel, fire, exhausted: requireBoolean(value.exhausted, "furnace.exhausted") };
    }
  }
  if (!isPlainObject(raw.proof)) throw new Error("invalid proof");
  const batches = requireCount(raw.proof.batches, "proof.batches");
  const proofTicks = requireCount(raw.proof.ticks, "proof.ticks");
  const proofOutput = parseDecimalMap(raw.proof.output, "proof.output");
  const facts = {};
  if (!isPlainObject(raw.facts)) throw new Error("invalid facts");
  for (const [goalId, value] of Object.entries(raw.facts)) {
    if (!content.goals.some((g) => g.id === goalId)) throw new Error(`unknown goal "${goalId}"`);
    facts[goalId] = requireBoolean(value, `facts.${goalId}`);
  }
  const counters = {};
  if (!isPlainObject(raw.counters)) throw new Error("invalid counters");
  for (const [key, value] of Object.entries(raw.counters)) {
    const sep = key.lastIndexOf("#");
    const goalId = sep === -1 ? key : key.slice(0, sep);
    if (!content.goals.some((g) => g.id === goalId)) throw new Error(`unknown goal "${goalId}"`);
    if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
      throw new Error(`invalid counter "${key}"`);
    }
    counters[key] = value;
  }
  const cursorMs = requireFiniteNumber(raw.cursorMs, "cursorMs");
  const remainderMs = requireCount(raw.remainderMs, "remainderMs");
  if (remainderMs >= 1e3) throw new Error("remainderMs must be < 1000");
  let legacy2;
  if (raw.legacy !== void 0 && raw.legacy !== null) {
    if (!isPlainObject(raw.legacy)) throw new Error("invalid legacy record");
    legacy2 = {
      enabled: requireBoolean(raw.legacy.enabled, "legacy.enabled"),
      ...parseLegacyFields(raw.legacy, "legacy"),
      rng: parseRng(raw.legacy.rng, "legacy")
    };
  }
  const pickaxeTier = typeof raw.pickaxeTier === "number" && Number.isSafeInteger(raw.pickaxeTier) && raw.pickaxeTier >= 0 ? raw.pickaxeTier : 0;
  const rng = raw.rng !== void 0 ? parseRng(raw.rng, "state") : base.rng;
  return {
    ...base,
    inventory,
    machines,
    furnaces,
    furnaceWork,
    manualBatch,
    proof: { batches, ticks: proofTicks, output: proofOutput },
    facts: { ...base.facts, ...facts },
    counters,
    rng,
    cursorMs,
    remainderMs,
    pickaxeTier,
    legacy: legacy2
  };
}
var STEAM_PREVIOUS_SAVE_VERSION = 22;
var REMOVED_SMELT_RECIPES = {
  "smelt-copper": "copperIngot",
  "smelt-tin": "tinIngot",
  "smelt-iron": "ironIngot"
};
var RENAMED_INGOT_RESOURCES = {
  "copper-ingot": "copperIngot",
  "tin-ingot": "tinIngot",
  "iron-ingot": "ironIngot"
};
function rewriteSmeltBatch(value) {
  if (!isPlainObject(value) || typeof value.recipeId !== "string") return value;
  const ingotId = REMOVED_SMELT_RECIPES[value.recipeId];
  if (ingotId === void 0) return value;
  return { ...value, recipeId: "smelt-batch", gain: { [ingotId]: 1 } };
}
function grantCharcoal(inventory, batches) {
  const current = inventory["charcoal"] === void 0 ? "0" : inventory["charcoal"];
  return { ...inventory, charcoal: parseDecimal(String(current), "inventory.charcoal").add(d(batches * 2)).toString() };
}
function resolveCharcoalFurnaceSlots(raw) {
  if (!Array.isArray(raw.furnaces)) return raw;
  let batches = 0;
  const furnaces = raw.furnaces.map((value) => {
    if (isPlainObject(value) && value.recipeId === "make-charcoal") {
      batches += 1;
      return null;
    }
    return value;
  });
  if (batches === 0) return raw;
  return { ...raw, furnaces, inventory: grantCharcoal(isPlainObject(raw.inventory) ? raw.inventory : {}, batches) };
}
function resolveCharcoalManualBatch(raw) {
  const batch = raw.manualBatch;
  if (!isPlainObject(batch) || batch.recipeId !== "make-charcoal") return raw;
  return { ...raw, manualBatch: null, inventory: grantCharcoal(isPlainObject(raw.inventory) ? raw.inventory : {}, 1) };
}
function defaultFurnaceFuel(state, content) {
  if (!isPlainObject(state)) return state;
  const alternatives = content.machines.find((m) => m.id === "furnace")?.fuelAlternatives ?? [];
  if (alternatives.length === 0 || !isPlainObject(state.machines) || !isPlainObject(state.machines.furnace)) {
    return state;
  }
  const furnace = state.machines.furnace;
  const selected = furnace.selectedFuel;
  if (typeof selected === "string" && alternatives.some((f) => f.resourceId === selected)) return state;
  const inventory = isPlainObject(state.inventory) ? state.inventory : {};
  const owned = alternatives.find((f) => {
    const value = inventory[f.resourceId];
    return value !== void 0 && parseDecimal(String(value), `inventory.${f.resourceId}`).gt(ZERO);
  });
  return {
    ...state,
    machines: {
      ...state.machines,
      furnace: { ...furnace, selectedFuel: owned?.resourceId ?? alternatives[0].resourceId }
    }
  };
}
function mergeRenamedIngotKeys(source) {
  const merged = { ...source };
  for (const [oldKey, newKey] of Object.entries(RENAMED_INGOT_RESOURCES)) {
    const oldQty = merged[oldKey];
    if (oldQty === void 0) continue;
    delete merged[oldKey];
    merged[newKey] = parseDecimal(merged[newKey] ?? "0", newKey).add(parseDecimal(oldQty, oldKey)).toString();
  }
  return merged;
}
function renameIngotResources(state) {
  if (!isPlainObject(state.inventory)) return state;
  const next = { ...state, inventory: mergeRenamedIngotKeys(state.inventory) };
  if (isPlainObject(state.proof) && isPlainObject(state.proof.output)) {
    next.proof = { ...state.proof, output: mergeRenamedIngotKeys(state.proof.output) };
  }
  return next;
}
function stripRemovedGoalTracking(state) {
  const result = { ...state };
  if (isPlainObject(state.facts)) {
    const facts = {};
    for (const [goalId, value] of Object.entries(state.facts)) {
      if (!REMOVED_GOAL_IDS.includes(goalId)) facts[goalId] = value;
    }
    result.facts = facts;
  }
  if (isPlainObject(state.counters)) {
    const counters = {};
    for (const [key, value] of Object.entries(state.counters)) {
      const sep = key.lastIndexOf("#");
      const goalId = sep === -1 ? key : key.slice(0, sep);
      if (!REMOVED_GOAL_IDS.includes(goalId)) counters[key] = value;
    }
    result.counters = counters;
  }
  return result;
}
function resumeSteamSave(raw, nowMs, content) {
  if (!isPlainObject(raw)) return { ok: false, raw, reason: "Envelope is not an object" };
  if (typeof raw.version !== "number") return { ok: false, raw, reason: "Missing/invalid version" };
  if (typeof raw.savedAt !== "number" || !Number.isFinite(raw.savedAt)) {
    return { ok: false, raw, reason: "Missing/invalid savedAt" };
  }
  if (!isPlainObject(raw.state)) return { ok: false, raw, reason: "Missing/invalid state" };
  if (raw.version === STEAM_SAVE_VERSION || raw.version === 29 || raw.version === 28 || raw.version === 27) {
    try {
      const state = deserializeSteamState(raw.state, content);
      const replay = advanceSteam(state, nowMs, content);
      return { ok: true, state: replay.state, summary: replay.summary };
    } catch (err) {
      return { ok: false, raw, reason: err instanceof Error ? err.message : String(err) };
    }
  }
  if (raw.version === STEAM_PREVIOUS_SAVE_VERSION || raw.version === 23) {
    try {
      const base = raw.version === 23 ? raw.state : stripRemovedGoalTracking(raw.state);
      const old = resolveCharcoalManualBatch({ ...renameIngotResources(base), manualBatch: rewriteSmeltBatch(base.manualBatch) });
      const batch = old.manualBatch;
      const smelting = isPlainObject(batch) && content.recipes.some((r) => r.id === batch.recipeId && r.stationId === "furnace");
      const installed = isPlainObject(old.machines) && isPlainObject(old.machines.furnace) && old.machines.furnace.installed === true;
      const state = deserializeSteamState({
        ...old,
        manualBatch: smelting ? null : batch,
        furnaces: installed || smelting ? [smelting ? batch : null] : []
      }, content);
      const replay = advanceSteam(state, nowMs, content);
      return { ok: true, state: replay.state, summary: replay.summary };
    } catch (err) {
      return { ok: false, raw, reason: err instanceof Error ? err.message : String(err) };
    }
  }
  if (raw.version === 24) {
    try {
      const renamed = resolveCharcoalFurnaceSlots(renameIngotResources(raw.state));
      const furnaces = Array.isArray(renamed.furnaces) ? renamed.furnaces.map(rewriteSmeltBatch) : renamed.furnaces;
      const state = deserializeSteamState({ ...renamed, furnaces }, content);
      const replay = advanceSteam(state, nowMs, content);
      return { ok: true, state: replay.state, summary: replay.summary };
    } catch (err) {
      return { ok: false, raw, reason: err instanceof Error ? err.message : String(err) };
    }
  }
  if (raw.version === 25) {
    try {
      const state = deserializeSteamState(resolveCharcoalFurnaceSlots(raw.state), content);
      const replay = advanceSteam(state, nowMs, content);
      return { ok: true, state: replay.state, summary: replay.summary };
    } catch (err) {
      return { ok: false, raw, reason: err instanceof Error ? err.message : String(err) };
    }
  }
  if (raw.version === 26) {
    try {
      const state = deserializeSteamState(defaultFurnaceFuel(raw.state, content), content);
      const replay = advanceSteam(state, nowMs, content);
      return { ok: true, state: replay.state, summary: replay.summary };
    } catch (err) {
      return { ok: false, raw, reason: err instanceof Error ? err.message : String(err) };
    }
  }
  if (raw.version === CURRENT_SAVE_VERSION) {
    try {
      const state = migrateV21ToSteam(
        { version: raw.version, savedAt: raw.savedAt, state: raw.state },
        nowMs,
        content
      );
      return { ok: true, state, summary: zeroSummary(state, content, 0) };
    } catch (err) {
      return { ok: false, raw, reason: err instanceof Error ? err.message : String(err) };
    }
  }
  return { ok: false, raw, reason: `unsupported save version ${raw.version}` };
}

// scratch/harness.ts
var S = steamContent;
function gathers(sourceId, fromMs, count, spacingMs = 1e3) {
  return Array.from({ length: count }, (_, i) => ({
    nowMs: fromMs + i * spacingMs,
    action: { kind: "gather", sourceId }
  }));
}
function recipeBatches(recipeId, fromMs, count, spacingMs) {
  return Array.from({ length: count }, (_, i) => ({
    nowMs: fromMs + i * spacingMs,
    action: { kind: "startRecipe", recipeId }
  }));
}
function smeltBatches(ores, fromMs, spacingMs) {
  return ores.map((batch, i) => ({
    nowMs: fromMs + i * spacingMs,
    action: { kind: "startSmeltBatch", ores: { ...batch } }
  }));
}
function at(nowMs, ...actions) {
  return actions.map((action) => ({ nowMs, action }));
}
var schedule = [
  ...gathers("forest-wood", 0, 96, 0),
  ...gathers("forest-sand", 0, 192, 0),
  ...gathers("forest-clay", 0, 128, 0),
  ...gathers("forest-gravel", 0, 18, 0),
  ...gathers("mine-stone", 0, 128, 0),
  ...gathers("field-scavenge", 0, 3, 0),
  ...gathers("mine-coal", 0, 40, 0),
  ...at(128e3, { kind: "startRecipe", recipeId: "build-workbench" }),
  ...recipeBatches("craft-flint", 135e3, 3, 1e3),
  ...at(138e3, { kind: "adjust", gain: { stone: d(16) }, spend: {} }),
  ...at(14e4, { kind: "startRecipe", recipeId: "build-furnace" }),
  ...at(141e3, { kind: "setAllFurnaceFuel", resourceId: "coal" }),
  ...at(251e3, { kind: "startRecipe", recipeId: "craft-flint" }),
  ...at(252e3, { kind: "startRecipe", recipeId: "craft-mortar" }),
  ...gathers("mine-copper", 252e3, 31, 0),
  ...gathers("mine-tin", 252e3, 8, 0),
  ...gathers("mine-redstone", 252e3, 32, 0),
  ...gathers("mine-cinnabar", 252e3, 16, 0),
  ...gathers("mine-ruby", 252e3, 8, 0),
  ...at(253e3, { kind: "startRecipe", recipeId: "craft-clay-bucket" }),
  ...at(254e3, { kind: "startRecipe", recipeId: "fire-clay-bucket" }),
  ...at(258e3, { kind: "startRecipe", recipeId: "build-lathe" }),
  ...recipeBatches("lathe-pulp", 259e3, 16, 2e3),
  ...recipeBatches("craft-paper", 292e3, 8, 1e3),
  ...at(301e3, { kind: "startRecipe", recipeId: "craft-oven-gloves" }),
  ...at(302e3, { kind: "startRecipe", recipeId: "craft-blank-pattern" }),
  ...smeltBatches([{ copper: 8 }, { copper: 8 }, { copper: 8 }], 303e3, 8e3),
  ...smeltBatches([{ tin: 8 }], 327e3, 8e3),
  ...gathers("mine-iron", 328e3, 36, 0),
  ...recipeBatches("alloy-bronze", 336e3, 4, 5e3),
  ...smeltBatches([{ iron: 8 }, { iron: 8 }, { iron: 8 }, { iron: 8 }, { iron: 4 }], 357e3, 8e3),
  ...at(401e3, { kind: "startRecipe", recipeId: "craft-hammer" }),
  ...at(402e3, { kind: "startRecipe", recipeId: "craft-wrench" }),
  ...at(403e3, { kind: "startRecipe", recipeId: "craft-file" }),
  ...at(404e3, { kind: "startRecipe", recipeId: "craft-screwdriver" }),
  ...at(405e3, { kind: "startRecipe", recipeId: "craft-saw" }),
  ...at(406e3, { kind: "startRecipe", recipeId: "craft-crowbar" }),
  ...at(407e3, { kind: "startRecipe", recipeId: "craft-knife" }),
  ...at(408e3, { kind: "startRecipe", recipeId: "craft-wooden-brick-form" }),
  ...recipeBatches("craft-unfired-coke-oven-brick", 409e3, 37, 1e3),
  ...at(
    446e3,
    { kind: "loadFurnaceOre", index: 0, oreId: "unfired-coke-oven-brick", amount: d(110) },
    { kind: "startFurnace", index: 0 }
  ),
  ...at(
    557e3,
    { kind: "startRecipe", recipeId: "craft-flint" },
    { kind: "startRecipe", recipeId: "craft-flint" },
    { kind: "startRecipe", recipeId: "craft-chest" },
    { kind: "startRecipe", recipeId: "craft-chest" },
    { kind: "startRecipe", recipeId: "craft-iron-plate" },
    { kind: "startRecipe", recipeId: "craft-iron-plate" },
    { kind: "startRecipe", recipeId: "craft-iron-plate" },
    { kind: "startRecipe", recipeId: "craft-iron-plate" },
    { kind: "startRecipe", recipeId: "craft-iron-plate" }
  ),
  ...at(558e3, { kind: "startRecipe", recipeId: "alloy-iron-gear" }),
  ...at(564e3, { kind: "startRecipe", recipeId: "craft-hopper" }),
  ...Array.from({ length: 6 }, (_, i) => ({
    nowMs: 565e3,
    action: { kind: "startRecipe", recipeId: "craft-bronze-plate" }
  })),
  ...at(566e3, { kind: "startRecipe", recipeId: "craft-bronze-fluid-pipe" }),
  ...at(567e3, { kind: "startRecipe", recipeId: "craft-coke-oven-controller" }),
  ...Array.from({ length: 24 }, (_, i) => ({
    nowMs: 568e3,
    action: { kind: "startRecipe", recipeId: "craft-coke-oven-casing" }
  })),
  ...at(569e3, { kind: "startRecipe", recipeId: "fire-brick" }),
  ...at(573e3, { kind: "startRecipe", recipeId: "fire-brick" }),
  ...at(577e3, { kind: "startRecipe", recipeId: "craft-coke-oven-hatch" }),
  ...gathers("spring-water", 6e5, 35, 100),
  ...at(606e3, { kind: "startRecipe", recipeId: "build-coke-oven" }),
  ...at(607e3, { kind: "startRecipe", recipeId: "make-charcoal" }),
  ...at(
    608e3,
    { kind: "startRecipe", recipeId: "build-primitive-blast-furnace" },
    ...Array.from({ length: 16 }, () => ({ kind: "startRecipe", recipeId: "grind-redstone" }))
  ),
  ...Array.from({ length: 35 }, (_, k) => {
    const t = 61e4 + k * 3e3;
    const batch = [{ nowMs: t, action: { kind: "startRecipe", recipeId: "make-charcoal" } }];
    if (t === 622e3) batch.push(...at(623e3, { kind: "startRecipe", recipeId: "build-boiler" }), ...at(624e3, { kind: "startRecipe", recipeId: "build-processor" }));
    if (t === 631e3) batch.push(...at(632e3, { kind: "toggleMachine", machineId: "steam-boiler" }, { kind: "runMachine", machineId: "steam-processor", mode: "once" }));
    if (t === 637e3) batch.push(...at(637e3, { kind: "runMachine", machineId: "steam-processor", mode: "repeat" }));
    return batch;
  }).flat()
];
function withTutorialDone(state) {
  const facts = { ...state.facts };
  for (const quest of QUESTS) {
    if (quest.chapter === "Tutorial") facts[quest.id] = true;
  }
  return { ...state, facts };
}
function apply(state, step) {
  const transition = applySteamCommand(state, { ...step.action, nowMs: step.nowMs }, S);
  if (transition.blockReason !== null) {
    throw new Error(`step at ${step.nowMs} (${JSON.stringify(step.action)}) blocked: ${transition.blockReason}`);
  }
  return transition.state;
}
function run(upToMs) {
  let state = withTutorialDone({ ...createInitialSteamState(0, S), pickaxeTier: 1 });
  let last = -1;
  for (const step of schedule) {
    if (step.nowMs < last) throw new Error(`schedule not monotonic at ${step.nowMs} (after ${last})`);
    last = step.nowMs;
    if (upToMs !== void 0 && step.nowMs > upToMs) break;
    state = apply(state, step);
  }
  if (upToMs !== void 0) state = advanceSteam(state, upToMs, S).state;
  return state;
}
function stock(state, id) {
  return (state.inventory[id] ?? ZERO).toString();
}
var WATCH = [
  "wood",
  "sand",
  "clay",
  "gravel",
  "cobblestone",
  "stone",
  "coal",
  "charcoal",
  "creosote",
  "copper",
  "tin",
  "iron",
  "copperIngot",
  "tinIngot",
  "ironIngot",
  "bronze-ingot",
  "flint",
  "paper",
  "wood-pulp",
  "clay-bucket",
  "redstone-ore",
  "redstone-dust",
  "cinnabar",
  "ruby",
  "brick",
  "unfired-coke-oven-brick",
  "coke-oven-brick",
  "knife",
  "blank-pattern",
  "wooden-brick-form",
  "chest",
  "hopper",
  "iron-plate",
  "iron-gear",
  "bronze-plate",
  "bronze-fluid-pipe",
  "coke-oven-controller",
  "coke-oven-casing",
  "coke-oven-hatch",
  "water"
];
function dump(label, state) {
  const parts = WATCH.map((id) => `${id}=${stock(state, id)}`).filter((p) => !p.endsWith("=0"));
  console.log(`
== ${label} (cursor ${state.cursorMs}) ==`);
  console.log(parts.join(" "));
  const facts = Object.entries(state.facts).filter(([, v]) => v).map(([k]) => k).sort();
  console.log(`facts(${facts.length}): ${facts.join(" ")}`);
  console.log(`manualBatch=${JSON.stringify(state.manualBatch)} furnaces=${JSON.stringify(state.furnaces)}`);
  console.log(`furnaceWork0=${JSON.stringify(state.furnaceWork[0] ?? null, (k, v) => typeof v?.toString === "function" ? v.toString() : v)}`);
}
console.log("== full run ==");
var full = run();
console.log(`complete, cursor ${full.cursorMs}`);
var milestones = [14e4, 141e3, 252e3, 256e3, 302e3, 327e3, 335e3, 397e3, 401e3, 406e3, 445e3, 446e3, 556e3, 557e3, 563e3, 604e3, 606e3, 607e3, 608e3, 623e3, 625e3, 628400, 632e3, 637e3];
for (const ms of milestones) {
  dump(`at ${ms}`, run(ms));
}
console.log("\n== replays from 637 ==");
var base637 = run(637e3);
for (const target of [666e3, 667e3, 668e3]) {
  const r = advanceSteam(base637, target, S);
  console.log(`637->${target}: ticks=${r.summary.simulatedTicks} copperIngot=${stock(r.state, "copperIngot")} copper=${stock(r.state, "copper")} water=${stock(r.state, "water")} charcoal=${stock(r.state, "charcoal")} paid=${r.state.machines["steam-boiler"]?.paidBurnTicks} proof=${r.state.proof.batches}/${r.state.proof.ticks} proven=${r.state.facts["q-steam-proven"]} won=${r.summary.wonDuringReplay} smeltCopper=${r.summary.completedRecipeCounts["steam-smelt-copper"]}`);
}
var cap = advanceSteam(base637, 637e3 + 9 * 3600 * 1e3, S);
console.log(`637->cap: ticks=${cap.summary.simulatedTicks} copperIngot=${stock(cap.state, "copperIngot")} water=${stock(cap.state, "water")} charcoal=${stock(cap.state, "charcoal")} proven=${cap.state.facts["q-steam-proven"]}`);
console.log("\n== missingInput (652 + zero copper) ==");
var mi = run(652e3);
mi = { ...mi, inventory: { ...mi.inventory, copper: ZERO } };
console.log(`at652: water=${stock(mi, "water")} charcoal=${stock(mi, "charcoal")}`);
var mi2 = advanceSteam(mi, 653e3, S).state;
console.log(`at653: water=${stock(mi2, "water")} charcoal=${stock(mi2, "charcoal")}`);
mi2 = applySteamCommand(mi2, { kind: "gather", sourceId: "mine-copper", nowMs: 653e3 }, S).state;
mi2 = advanceSteam(mi2, 654e3, S).state;
console.log(`at654: water=${stock(mi2, "water")} charcoal=${stock(mi2, "charcoal")} proofTicks=${mi2.proof.ticks} batchRem=${mi2.machines["steam-processor"]?.batchTicksRemaining}`);
console.log("\n== fuel change test (637 -> setFuel coal -> 643) ==");
var fc = run(637e3);
fc = applySteamCommand(fc, { kind: "setFuel", machineId: "steam-boiler", resourceId: "coal", nowMs: 637e3 }, S).state;
fc = { ...fc, inventory: { ...fc.inventory, coal: d(2) } };
fc = advanceSteam(fc, 643e3, S).state;
console.log(`at643: paid=${fc.machines["steam-boiler"]?.paidBurnTicks} coal=${stock(fc, "coal")} charcoal=${stock(fc, "charcoal")}`);
console.log("\n== same-timestamp 632 test ==");
var st = run(628400);
st = applySteamCommand(st, { kind: "toggleMachine", machineId: "steam-boiler", nowMs: 632e3 }, S).state;
st = applySteamCommand(st, { kind: "runMachine", machineId: "steam-processor", mode: "once", nowMs: 632e3 }, S).state;
console.log(`cursor=${st.cursorMs} paid=${st.machines["steam-boiler"]?.paidBurnTicks} batch=${st.machines["steam-processor"]?.batchRecipeId} copper=${stock(st, "copper")} water=${stock(st, "water")} charcoal=${stock(st, "charcoal")}`);
var st2 = advanceSteam(st, 633e3, S).state;
console.log(`at633: batchRem=${st2.machines["steam-processor"]?.batchTicksRemaining} paid=${st2.machines["steam-boiler"]?.paidBurnTicks}`);
console.log("\n== v23 retime (base 606000) ==");
var v23base = run(606e3);
var env = toSteamEnvelope(v23base, 606e3);
var legacy = { ...env, version: 23, state: {
  ...env.state,
  furnaces: void 0,
  inventory: { ...env.state.inventory, wood: "2", flint: "3", cobblestone: "6", charcoal: "0" },
  manualBatch: { recipeId: "make-charcoal", ticksRemaining: 3 }
} };
var migrated = resumeSteamSave(legacy, 606e3, S);
if (!migrated.ok) throw new Error(`v23: ${migrated.reason}`);
console.log(`migrated: furnaces=${JSON.stringify(migrated.state.furnaces)} manual=${JSON.stringify(migrated.state.manualBatch)} charcoal=${stock(migrated.state, "charcoal")} creosote=${stock(migrated.state, "creosote")}`);
var startCmd = (s, recipeId) => applySteamCommand(s, { kind: "startRecipe", recipeId, nowMs: 606e3 }, S);
var built = startCmd(migrated.state, "build-furnace");
console.log(`build-furnace: block=${built.blockReason} flint=${stock(built.state, "flint")} cobble=${stock(built.state, "cobblestone")} furnaces=${JSON.stringify(built.state.furnaces)}`);
var started = startCmd(built.state, "make-charcoal");
console.log(`make-charcoal: block=${started.blockReason} wood=${stock(started.state, "wood")} batch=${JSON.stringify(started.state.manualBatch)}`);
var busy = startCmd(started.state, "make-charcoal");
console.log(`second: block=${busy.blockReason} wood=${stock(busy.state, "wood")}`);
var loaded = resumeSteamSave(toSteamEnvelope(busy.state, 606e3), 609e3, S);
if (!loaded.ok) throw new Error(`v23 replay: ${loaded.reason}`);
console.log(`at609: furnaces=${JSON.stringify(loaded.state.furnaces)} manual=${JSON.stringify(loaded.state.manualBatch)} charcoal=${stock(loaded.state, "charcoal")} creosote=${stock(loaded.state, "creosote")}`);
var again = resumeSteamSave(toSteamEnvelope(loaded.state, 609e3), 611e3, S);
if (!again.ok) throw new Error(`v23 again: ${again.reason}`);
console.log(`at611: charcoal=${stock(again.state, "charcoal")}`);
console.log("\n== v29 rng (base 606000) ==");
var walked = run(606e3);
var v29env = JSON.parse(JSON.stringify(toSteamEnvelope(walked, 606e3)));
delete v29env.state.rng;
v29env.version = 29;
var v29 = resumeSteamSave(v29env, 606e3, S);
if (!v29.ok) throw new Error(`v29: ${v29.reason}`);
console.log(`rng=${JSON.stringify(v29.state.rng)} furnace=${v29.state.machines["furnace"]?.installed} cokeOven=${v29.state.facts["q-t0-coke-oven"]}`);
console.log("\n== quest count ==");
console.log(`QUESTS.length=${QUESTS.length}`);
console.log("\n== manual.test compressed block ==");
{
  let s = withTutorialDone({ ...createInitialSteamState(0, S), pickaxeTier: 1 });
  let t = 0;
  const gather = (sourceId, count) => {
    for (let i = 0; i < count; i++) {
      const r = applySteamCommand(s, { kind: "gather", sourceId, nowMs: t }, S);
      if (r.blockReason !== null) throw new Error(`block gather ${sourceId}: ${r.blockReason}`);
      s = r.state;
      t += 1e3;
    }
  };
  const craft = (recipeId) => {
    const r = applySteamCommand(s, { kind: "startRecipe", recipeId, nowMs: t }, S);
    if (r.blockReason !== null) throw new Error(`block craft ${recipeId}: ${r.blockReason}`);
    s = r.state;
    t += 1;
  };
  const cmd = (action) => {
    const r = applySteamCommand(s, { ...action, nowMs: t }, S);
    if (r.blockReason !== null) throw new Error(`block ${JSON.stringify(action)}: ${r.blockReason}`);
    s = r.state;
    t += 1;
    return r;
  };
  gather("forest-sand", 185);
  console.log(`sand fact=${s.facts["q-t0-sand"]} sand=${stock(s, "sand")}`);
  gather("forest-clay", 115);
  console.log(`clay fact=${s.facts["q-t0-clay"]} sky=${s.facts["q-t0-copper-sky"]} fuel=${s.facts["q-t0-coke-fuel"]}`);
  gather("forest-gravel", 3);
  console.log(`after gravel\xD73: sky=${s.facts["q-t0-copper-sky"]} fuel=${s.facts["q-t0-coke-fuel"]}`);
  gather("forest-wood", 14);
  gather("mine-coal", 20);
  gather("mine-stone", 128);
  gather("forest-gravel", 25);
  console.log(`gathered: wood=${stock(s, "wood")} coal=${stock(s, "coal")} cobble=${stock(s, "cobblestone")} gravel=${stock(s, "gravel")} basic=${s.facts["q-t0-basic-processing"]} upgrade=${s.facts["q-t0-upgrade"]}`);
  const bench = cmd({ kind: "startRecipe", recipeId: "build-workbench" });
  console.log(`bench block=${bench.blockReason} facts=${JSON.stringify(bench.facts)} wood=${stock(s, "wood")}`);
  for (let i = 0; i < 3; i++) {
    craft("craft-flint");
  }
  console.log(`flint=${stock(s, "flint")} gravel=${stock(s, "gravel")}`);
  const furnace = cmd({ kind: "startRecipe", recipeId: "build-furnace" });
  console.log(`furnace block=${furnace.blockReason} flint=${stock(s, "flint")} cobble=${stock(s, "cobblestone")} facts=${JSON.stringify(furnace.facts)}`);
  craft("craft-flint");
  craft("craft-flint");
  craft("craft-flint");
  console.log(`extra flint\xD73: flint=${stock(s, "flint")} gravel=${stock(s, "gravel")}`);
  cmd({ kind: "setAllFurnaceFuel", resourceId: "coal" });
  cmd({ kind: "loadFurnaceOre", index: 0, oreId: "cobblestone", amount: d(20) });
  console.log(`loaded cobble: held=${stock(s, "cobblestone")} load=${JSON.stringify(s.furnaceWork[0]?.ores)}`);
  const lit = cmd({ kind: "startFurnace", index: 0 });
  console.log(`lit block=${lit.blockReason} coal=${stock(s, "coal")}`);
  s = advanceSteam(s, t + 2e4, S).state;
  t += 20001;
  console.log(`smelted: stone=${stock(s, "stone")} cobble=${stock(s, "cobblestone")} coal=${stock(s, "coal")}`);
  craft("craft-mortar");
  console.log(`mortar: stone=${stock(s, "stone")} flint=${stock(s, "flint")} fact=${s.facts["q-t0-mortar"]}`);
  cmd({ kind: "startRecipe", recipeId: "craft-clay-bucket" });
  console.log(`bucket shaped: clay=${stock(s, "clay")} bucket=${stock(s, "clay-bucket")}`);
  cmd({ kind: "startRecipe", recipeId: "fire-clay-bucket" });
  s = advanceSteam(s, t + 2e3, S).state;
  t += 2001;
  console.log(`bucket fired: bucket=${stock(s, "clay-bucket")} clay=${stock(s, "clay")} coal=${stock(s, "coal")} barrel=${s.facts["q-t0-barrel"]}`);
  cmd({ kind: "startRecipe", recipeId: "build-lathe" });
  console.log(`lathe: wood=${stock(s, "wood")} stone=${stock(s, "stone")}`);
  for (let i = 0; i < 4; i++) {
    const r = applySteamCommand(s, { kind: "startSmeltBatch", ores: { wood: 0 }, nowMs: t }, S);
    break;
  }
  for (let i = 0; i < 4; i++) {
    const r = applySteamCommand(s, { kind: "startRecipe", recipeId: "lathe-pulp", nowMs: t }, S);
    if (r.blockReason !== null) throw new Error(`block lathe-pulp ${i}: ${r.blockReason}`);
    s = r.state;
    t += 2e3;
  }
  console.log(`pulp: wood=${stock(s, "wood")} pulp=${stock(s, "wood-pulp")}`);
  for (let i = 0; i < 4; i++) {
    craft("craft-paper");
  }
  console.log(`paper=${stock(s, "paper")} pulp=${stock(s, "wood-pulp")}`);
  gather("mine-copper", 32);
  for (let i = 0; i < 4; i++) {
    const r = applySteamCommand(s, { kind: "startSmeltBatch", ores: { copper: 8 }, nowMs: t }, S);
    if (r.blockReason !== null) throw new Error(`block copper smelt ${i}: ${r.blockReason}`);
    s = r.state;
    t += 8e3;
  }
  console.log(`copper smelted: copper=${stock(s, "copper")} copperIngot=${stock(s, "copperIngot")} coal=${stock(s, "coal")} quest-copper=${s.facts["q-t0-copper"]}`);
  gather("mine-iron", 8);
  {
    const r = applySteamCommand(s, { kind: "startSmeltBatch", ores: { iron: 8 }, nowMs: t }, S);
    if (r.blockReason !== null) throw new Error(`block iron smelt: ${r.blockReason}`);
    s = r.state;
    t += 8e3;
  }
  s = advanceSteam(s, t, S).state;
  console.log(`iron smelted: iron=${stock(s, "iron")} ironIngot=${stock(s, "ironIngot")} coal=${stock(s, "coal")} furnaceWork=${JSON.stringify(s.furnaceWork[0])}`);
  craft("craft-knife");
  console.log(`knife=${stock(s, "knife")} wood=${stock(s, "wood")} ironIngot=${stock(s, "ironIngot")}`);
  craft("craft-blank-pattern");
  craft("craft-wooden-brick-form");
  console.log(`pattern=${stock(s, "blank-pattern")} form=${stock(s, "wooden-brick-form")} paper=${stock(s, "paper")}`);
  for (let i = 0; i < 37; i++) {
    craft("craft-unfired-coke-oven-brick");
  }
  console.log(`shaped: unfired=${stock(s, "unfired-coke-oven-brick")} clay=${stock(s, "clay")} sand=${stock(s, "sand")} counter0=${s.counters["q-t0-coke-oven#0"]} quest=${s.facts["q-t0-coke-oven"]}`);
  cmd({ kind: "loadFurnaceOre", index: 0, oreId: "unfired-coke-oven-brick", amount: d(110) });
  const fire = cmd({ kind: "startFurnace", index: 0 });
  console.log(`fire: coal=${stock(s, "coal")} reserved=${s.furnaceWork[0]?.fire?.reserved.toString()} unfired=${stock(s, "unfired-coke-oven-brick")}`);
  s = advanceSteam(s, t + 11e4, S).state;
  t += 110001;
  console.log(`fired: brick=${stock(s, "brick")} coal=${stock(s, "coal")} fire=${JSON.stringify(s.furnaceWork[0]?.fire ?? null)}`);
  cmd({ kind: "adjust", gain: { "coke-oven-controller": d(1), "coke-oven-casing": d(24), "coke-oven-hatch": d(1) }, spend: {} });
  const oven = cmd({ kind: "startRecipe", recipeId: "build-coke-oven" });
  console.log(`oven block=${oven.blockReason} facts=${JSON.stringify(oven.facts.filter((f) => !f.startsWith("q-tut-")))} controller=${stock(s, "coke-oven-controller")} casing=${stock(s, "coke-oven-casing")} hatch=${stock(s, "coke-oven-hatch")} installed=${s.machines["coke-oven"]?.installed}`);
  const woodBefore = stock(s, "wood");
  craft("make-charcoal");
  s = advanceSteam(s, t + 3e3, S).state;
  t += 3001;
  console.log(`charcoal: amount=${stock(s, "charcoal")} wood=${stock(s, "wood")} (was ${woodBefore}) creosote=${stock(s, "creosote")} fuel-quest=${s.facts["q-t0-coke-fuel"]}`);
  const coal1 = applySteamCommand(s, { kind: "gather", sourceId: "mine-coal", nowMs: t }, S);
  const copper1 = applySteamCommand(coal1.state, { kind: "gather", sourceId: "mine-copper", nowMs: t }, S);
  const tin1 = applySteamCommand(copper1.state, { kind: "gather", sourceId: "mine-tin", nowMs: t }, S);
  console.log(`gates: coal=${stock(coal1.state, "coal")} copper=${stock(copper1.state, "copper")} tin=${stock(tin1.state, "tin")} blocks=${JSON.stringify([coal1.blockReason, copper1.blockReason, tin1.blockReason])}`);
  console.log(`final facts: clay=${s.facts["q-t0-clay"]} upgrade=${s.facts["q-t0-upgrade"]} basic=${s.facts["q-t0-basic-processing"]} sky=${s.facts["q-t0-copper-sky"]} oven=${s.facts["q-t0-coke-oven"]} fuel=${s.facts["q-t0-coke-fuel"]}`);
}
console.log("\n== budget mixed legacy (637 base) ==");
{
  const base = run(637e3);
  console.log(`copper=${stock(base, "copper")} copperIngot=${stock(base, "copperIngot")} charcoal=${stock(base, "charcoal")} boiler=${base.machines["steam-boiler"]?.installed} runMode=${base.machines["steam-processor"]?.runMode}`);
  const end = advanceSteam(base, 637e3 + 28800 * 1e3, S);
  console.log(`END: copperIngot=${stock(end.state, "copperIngot")} water=${stock(end.state, "water")} charcoal=${stock(end.state, "charcoal")} proven=${end.state.facts["q-steam-proven"]}`);
}
