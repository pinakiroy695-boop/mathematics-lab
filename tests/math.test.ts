import { describe, expect, it } from 'vitest';
import {
  add, cmp, commonDenominator, decimalString, div, eq, frac, gcd, interpolateMean,
  interpolateScaling, isTerminating, lcm, mul, parseFraction, sub, toDecimal, toDenominator,
} from '../src/mathematics/fractions';
import {
  collectLikeTerms, evaluateExpression, expressionsEquivalent, numericallyEquivalent,
  parseExpression, polyToLatex, substitute, toPoly, variablesOf,
} from '../src/mathematics/algebra';
import {
  interiorAngleSum, exteriorAngleSum, regularInteriorAngle, regularExteriorAngle,
  polygonInteriorAngles, measureQuadrilateral, isConvex, isSelfIntersecting,
  QUADRILATERAL_PRESETS, regularPolygonVertices,
} from '../src/mathematics/geometry';
import {
  cube, cuboid, cylinder, cone, sphere, convertArea, convertLinear, convertVolume,
} from '../src/mathematics/mensuration';
import {
  fromScientific, parseScientific, power, productLaw, quotientLaw, powerOfPowerLaw,
  negativeExponent, toScientific, scientificLatex,
} from '../src/mathematics/exponents';
import {
  addTax, compoundInterest, discount, percentageChange, profitLoss, simpleInterest,
} from '../src/mathematics/percentages';
import { solveLinear } from '../src/mathematics/linear';

describe('fractions', () => {
  it('reduces and normalises signs', () => {
    expect(frac(2, -4)).toEqual({ n: -1, d: 2 });
    expect(frac(-6, -8)).toEqual({ n: 3, d: 4 });
    expect(gcd(48, 18)).toBe(6);
    expect(lcm(4, 6)).toBe(12);
  });

  it('adds, subtracts, multiplies and divides exactly', () => {
    expect(add(frac(1, 2), frac(1, 3))).toEqual(frac(5, 6));
    expect(sub(frac(3, 4), frac(5, 6))).toEqual(frac(-1, 12));
    expect(mul(frac(-2, 3), frac(9, 4))).toEqual(frac(-3, 2));
    expect(div(frac(3, 4), frac(9, 8))).toEqual(frac(2, 3));
  });

  it('rejects division by zero', () => {
    expect(() => div(frac(1, 2), frac(0, 5))).toThrow();
    expect(() => frac(1, 0)).toThrow();
  });

  it('parses student input formats', () => {
    expect(parseFraction('-5/2')).toEqual(frac(-5, 2));
    expect(parseFraction('1 1/2')).toEqual(frac(3, 2));
    expect(parseFraction('0.75')).toEqual(frac(3, 4));
    expect(parseFraction('\u22120.5')).toEqual(frac(-1, 2));
    expect(parseFraction(' 2 / 4 ')).toEqual(frac(1, 2));
    expect(parseFraction('3/0')).toBeNull();
    expect(parseFraction('abc')).toBeNull();
  });

  it('compares negatives correctly', () => {
    expect(cmp(frac(-3, 4), frac(-1, 2))).toBe(-1);
    expect(eq(frac(2, 4), frac(1, 2))).toBe(true);
    expect(toDecimal(frac(-7, 3))).toBeCloseTo(-2.333333, 5);
  });

  it('converts to a common denominator', () => {
    const den = commonDenominator(frac(2, 3), frac(3, 4));
    expect(den).toBe(12);
    expect(toDenominator(frac(2, 3), 12)).toEqual({ n: 8, d: 12 });
  });

  it('identifies terminating decimals', () => {
    expect(isTerminating(frac(3, 8))).toBe(true);
    expect(isTerminating(frac(1, 3))).toBe(false);
    expect(decimalString(frac(1, 3), 4)).toBe('0.3333');
  });

  it('inserts values strictly between two rationals (mean method)', () => {
    const values = interpolateMean(frac(1, 3), frac(1, 2), 4);
    expect(values).toHaveLength(4);
    values.forEach((v) => {
      expect(cmp(v, frac(1, 3))).toBe(1);
      expect(cmp(v, frac(1, 2))).toBe(-1);
    });
    for (let i = 1; i < values.length; i++) expect(cmp(values[i - 1], values[i])).toBe(-1);
  });

  it('inserts values strictly between two rationals (scaling method)', () => {
    const result = interpolateScaling(frac(-1, 2), frac(1, 2), 3);
    expect(result.values).toHaveLength(3);
    result.values.forEach((v) => {
      expect(cmp(v, frac(-1, 2))).toBe(1);
      expect(cmp(v, frac(1, 2))).toBe(-1);
    });
    expect(result.denominator % 2).toBe(0);
  });
});

describe('algebra', () => {
  it('expands products correctly', () => {
    expect(expressionsEquivalent('(x + 3)(x + 2)', 'x^2 + 5x + 6')).toBe(true);
    expect(expressionsEquivalent('(a + b)^2', 'a^2 + 2*a*b + b^2')).toBe(true);
    expect(expressionsEquivalent('(a - b)^2', 'a^2 - 2ab + b^2')).toBe(true);
    expect(expressionsEquivalent('(a + b)(a - b)', 'a^2 - b^2')).toBe(true);
    expect(expressionsEquivalent('(a + b)^2', 'a^2 + b^2')).toBe(false);
  });

  it('evaluates expressions with substitution', () => {
    expect(evaluateExpression('3x^2 - 2x + 1', { x: -2 })).toBe(17);
    expect(evaluateExpression('(x + 1)(x - 1)', { x: 5 })).toBe(24);
    expect(substitute('x/2 + 3', { x: 5 }).exact).toEqual(frac(11, 2));
  });

  it('reports invalid input instead of crashing', () => {
    expect(() => parseExpression('2 +')).toThrow();
    expect(() => parseExpression('3 ** 2')).toThrow();
    expect(() => evaluateExpression('1/0')).toThrow();
    expect(() => evaluateExpression('x^2', {})).toThrow();
  });

  it('collects like terms and prints latex', () => {
    const result = collectLikeTerms('4x^2 + 3x - 9x^2 + 5x');
    expect(result.degree).toBe(2);
    expect(result.latex).toBe('-5x^{2} + 8x');
    expect(polyToLatex(toPoly(parseExpression('2x + 3 - 2x')))).toBe('3');
    expect(variablesOf('2a + b - 3a')).toEqual(['a', 'b']);
  });

  it('rejects expressions with variables in a denominator', () => {
    expect(() => toPoly(parseExpression('1/x'))).toThrow();
  });

  it('can compare numerically as a fallback', () => {
    expect(numericallyEquivalent('2(x + 1)', '2x + 2')).toBe(true);
    expect(numericallyEquivalent('x^2', 'x^3')).toBe(false);
  });
});

describe('geometry', () => {
  it('computes polygon angle sums', () => {
    expect(interiorAngleSum(3)).toBe(180);
    expect(interiorAngleSum(4)).toBe(360);
    expect(interiorAngleSum(8)).toBe(1080);
    expect(exteriorAngleSum()).toBe(360);
    expect(regularInteriorAngle(6)).toBe(120);
    expect(regularExteriorAngle(8)).toBe(45);
    expect(() => interiorAngleSum(2)).toThrow();
  });

  it('measures interior angles of a square and a regular pentagon', () => {
    const square = QUADRILATERAL_PRESETS.find((p) => p.id === 'square')!.build();
    const squareAngles = polygonInteriorAngles(square);
    squareAngles.forEach((angle) => expect(angle).toBeCloseTo(90, 6));

    const pentagon = regularPolygonVertices(5, 100);
    const angles = polygonInteriorAngles(pentagon);
    angles.forEach((angle) => expect(angle).toBeCloseTo(108, 4));
    expect(angles.reduce((s, a) => s + a, 0)).toBeCloseTo(540, 4);
  });

  it('classifies quadrilaterals from measured properties', () => {
    const square = measureQuadrilateral(QUADRILATERAL_PRESETS.find((p) => p.id === 'square')!.build());
    expect(square.kinds).toContain('square');
    expect(square.angleSum).toBeCloseTo(360, 4);
    expect(square.parallelPairs).toHaveLength(2);
    expect(square.diagonals[0]).toBeCloseTo(square.diagonals[1], 4);

    const parallelogram = measureQuadrilateral(QUADRILATERAL_PRESETS.find((p) => p.id === 'parallelogram')!.build());
    expect(parallelogram.kinds).toContain('parallelogram');
    expect(parallelogram.kinds).not.toContain('rectangle');

    const kite = measureQuadrilateral(QUADRILATERAL_PRESETS.find((p) => p.id === 'kite')!.build());
    expect(kite.kinds).toContain('kite');
  });

  it('detects convexity and self-intersection', () => {
    const convex = QUADRILATERAL_PRESETS.find((p) => p.id === 'rectangle')!.build();
    expect(isConvex(convex)).toBe(true);
    const concave = [
      { x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 30 }, { x: 100, y: 100 }, { x: 0, y: 100 },
    ];
    expect(isConvex(concave)).toBe(false);
    const bowtie = [
      { x: 0, y: 0 }, { x: 100, y: 100 }, { x: 100, y: 0 }, { x: 0, y: 100 },
    ];
    expect(isSelfIntersecting(bowtie)).toBe(true);
  });
});

describe('mensuration', () => {
  it('computes cube measurements', () => {
    const result = cube(4, 'cm');
    expect(result.lsa).toBe(64);
    expect(result.tsa).toBe(96);
    expect(result.volume).toBe(64);
  });

  it('computes cuboid measurements', () => {
    const result = cuboid(2, 3, 4, 'cm');
    expect(result.lsa).toBe(40);
    expect(result.tsa).toBe(52);
    expect(result.volume).toBe(24);
  });

  it('computes cylinder measurements with π = 3.14', () => {
    const result = cylinder(2, 5);
    expect(result.volume).toBeCloseTo(Math.PI * 20, 6);
    expect(result.tsa).toBeCloseTo(2 * Math.PI * 2 * 7, 6);
  });

  it('computes cone and sphere measurements', () => {
    const c = cone(3, 4);
    expect(c.slant).toBeCloseTo(5, 8);
    expect(c.lsa).toBeCloseTo(Math.PI * 15, 6);
    expect(c.volume).toBeCloseTo((Math.PI * 9 * 4) / 3, 6);

    const s = sphere(3);
    expect(s.tsa).toBeCloseTo(36 * Math.PI, 6);
    expect(s.volume).toBeCloseTo(36 * Math.PI, 6);
  });

  it('rejects invalid dimensions', () => {
    expect(() => cube(0)).toThrow();
    expect(() => cylinder(-2, 5)).toThrow();
    expect(() => cone(3, 4, 'cm', 2)).toThrow();
    expect(() => sphere(Number.NaN)).toThrow();
  });

  it('converts units correctly', () => {
    expect(convertLinear(1, 'm', 'cm')).toBe(100);
    expect(convertLinear(250, 'mm', 'cm')).toBe(25);
    expect(convertArea(1, 'm²', 'cm²')).toBe(10000);
    expect(convertVolume(1, 'm³', 'cm³')).toBe(1000000);
    expect(convertVolume(2500, 'cm³', 'm³')).toBeCloseTo(0.0025, 9);
  });
});

describe('exponents and standard form', () => {
  it('converts numbers to standard form', () => {
    expect(toScientific(4500000)).toEqual({ mantissa: 4.5, exponent: 6 });
    expect(toScientific(0.00032).mantissa).toBeCloseTo(3.2, 10);
    expect(toScientific(0.00032).exponent).toBe(-4);
    expect(toScientific(-4500)).toEqual({ mantissa: -4.5, exponent: 3 });
    expect(() => toScientific(0)).toThrow();
  });

  it('converts back from standard form', () => {
    expect(fromScientific({ mantissa: 3.2, exponent: -4 })).toBeCloseTo(0.00032, 12);
    expect(parseScientific('4.5 x 10^6')).toEqual({ mantissa: 4.5, exponent: 6 });
    expect(parseScientific('3.2e-4')).toEqual({ mantissa: 3.2, exponent: -4 });
    expect(scientificLatex({ mantissa: 4.5, exponent: 6 })).toContain('10^{6}');
  });

  it('applies the laws of exponents', () => {
    expect(power(2, 5)).toBe(32);
    expect(power(2, -3)).toBe(0.125);
    expect(() => power(0, -1)).toThrow();
    expect(productLaw(2, 3, 4).value).toBe(128);
    expect(quotientLaw(3, 5, 2).value).toBe(27);
    expect(powerOfPowerLaw(2, 2, 3).value).toBe(64);
    expect(negativeExponent(2, 3).value).toBe(0.125);
    expect(() => quotientLaw(0, 3, 2)).toThrow();
  });
});

describe('comparing quantities', () => {
  it('computes percentage change', () => {
    expect(percentageChange(250, 300).percent).toBe(20);
    expect(percentageChange(250, 300).direction).toBe('increase');
    expect(percentageChange(100, 80).direction).toBe('decrease');
    expect(percentageChange(100, 100).direction).toBe('none');
    expect(() => percentageChange(0, 10)).toThrow();
  });

  it('computes discount and tax', () => {
    expect(discount(1200, 25).discount).toBe(300);
    expect(discount(1200, 25).sellingPrice).toBe(900);
    expect(addTax(800, 18).tax).toBe(144);
    expect(addTax(800, 18).total).toBe(944);
  });

  it('computes profit, loss and equality', () => {
    expect(profitLoss(480, 552).percent).toBeCloseTo(15, 8);
    expect(profitLoss(500, 450).outcome).toBe('loss');
    expect(profitLoss(500, 500).outcome).toBe('none');
    expect(profitLoss(500, 500).percent).toBe(0);
  });

  it('builds a compound interest schedule', () => {
    const result = compoundInterest(10000, 10, 2, 'annual');
    expect(result.amount).toBeCloseTo(12100, 6);
    expect(result.interest).toBeCloseTo(2100, 6);
    expect(result.schedule).toHaveLength(2);
    expect(result.schedule[0].closing).toBeCloseTo(11000, 6);
    expect(result.schedule[1].opening).toBeCloseTo(11000, 6);
  });

  it('compounds half-yearly and handles part periods', () => {
    const half = compoundInterest(10000, 10, 1, 'half-yearly');
    expect(half.amount).toBeCloseTo(11025, 6);
    expect(half.schedule).toHaveLength(2);
    const part = compoundInterest(1000, 10, 0.5, 'annual');
    expect(part.schedule).toHaveLength(1);
    expect(part.interest).toBeCloseTo(50, 6);
    expect(part.fractionalNote).toBeTruthy();
    expect(simpleInterest(1000, 10, 2).amount).toBe(1200);
  });
});

describe('linear equations', () => {
  it('solves and verifies equations exactly', () => {
    const result = solveLinear('3x + 5', '17');
    expect(result.status).toBe('unique');
    expect(result.exactSolution).toEqual(frac(4, 1));
    expect(result.check?.left).toBeCloseTo(17, 8);
    expect(result.check?.right).toBeCloseTo(17, 8);
    expect(result.steps.length).toBeGreaterThan(3);
  });

  it('handles variables on both sides, brackets and fractions', () => {
    expect(solveLinear('5x - 4', '2x + 11').exactSolution).toEqual(frac(5, 1));
    expect(solveLinear('2(x - 3)', '10').exactSolution).toEqual(frac(8, 1));
    expect(solveLinear('x/2 + 3', '7').exactSolution).toEqual(frac(8, 1));
  });

  it('reports degenerate cases honestly', () => {
    expect(solveLinear('2(x + 1)', '2x + 2').status).toBe('infinite');
    expect(solveLinear('x + 1', 'x + 2').status).toBe('none');
  });
});
