import { describe, expect, it } from 'vitest';
import { angleAt, angleBisectorDirection, classifyAngle, interiorAngles, toDegrees } from '../src/geometry/engine/angles';
import { circleFromThreePoints, intersectCircles, intersectLineCircle, circumference } from '../src/geometry/engine/circles';
import { classifyQuadrilateral, classifyTriangle } from '../src/geometry/engine/classify';
import { triangleGeometry, triangleOrthocentre } from '../src/geometry/engine/centers';
import { exactLength, exactRadians, formatAngle, formatDecimal, formatSlope, toFraction } from '../src/geometry/engine/format';
import {
  clipLineToRect,
  intersectLines,
  lineThrough,
  perpendicularBisector,
  perpendicularLine,
  pointLineDistance,
  slope,
} from '../src/geometry/engine/lines';
import { area, perimeter, rectangleCorners, regularPolygon, sideLengths, squareFromSide } from '../src/geometry/engine/polygons';
import { dilatePoint, reflectPoint, rotatePoint, transformLine, translatePoint } from '../src/geometry/engine/transform';
import { distance, dot, normalize } from '../src/geometry/engine/vec';

const close = (a: number, b: number, tolerance = 1e-9) => expect(Math.abs(a - b)).toBeLessThan(tolerance);

describe('lines', () => {
  it('constructs a perpendicular through a point that really meets at 90°', () => {
    const base = lineThrough({ x: 0, y: 0 }, { x: 4, y: 0 })!;
    const perpendicular = perpendicularLine(base, { x: 3, y: 2 });
    close(dot(base.dir, perpendicular.dir), 0);
    close(pointLineDistance(perpendicular, { x: 3, y: 2 }), 0);
  });

  it('bisects a segment at right angles, so both ends are equidistant', () => {
    const bisector = perpendicularBisector({ a: { x: 0, y: 0 }, b: { x: 4, y: 0 } })!;
    close(pointLineDistance(bisector, { x: 2, y: 0 }), 0);
    const probe = { x: 2, y: 3 };
    close(distance(probe, { x: 0, y: 0 }), distance(probe, { x: 4, y: 0 }));
    close(pointLineDistance(bisector, probe), 0);
  });

  it('reports parallel lines as having no intersection', () => {
    const first = lineThrough({ x: 0, y: 0 }, { x: 1, y: 0 })!;
    const second = lineThrough({ x: 0, y: 2 }, { x: 1, y: 2 })!;
    expect(intersectLines(first, second).kind).toBe('parallel');
  });

  it('clips an infinite line to the visible rectangle', () => {
    const diagonal = lineThrough({ x: -5, y: -5 }, { x: 5, y: 5 })!;
    const clipped = clipLineToRect(diagonal, -2, -2, 2, 2)!;
    expect(clipped).not.toBeNull();
    close(Math.min(clipped.a.x, clipped.b.x), -2, 1e-6);
    close(Math.max(clipped.a.x, clipped.b.x), 2, 1e-6);
  });

  it('has an undefined slope for vertical lines', () => {
    expect(slope(lineThrough({ x: 1, y: 0 }, { x: 1, y: 5 })!)).toBeNull();
  });
});

describe('angles', () => {
  it('measures a right angle exactly', () => {
    const value = angleAt({ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 0, y: 4 });
    close(value, Math.PI / 2);
    expect(classifyAngle(value)).toBe('right');
  });

  it('bisects an angle into two equal halves', () => {
    const vertex = { x: 0, y: 0 };
    const first = { x: 1, y: 0 };
    const second = { x: 0, y: 1 };
    const dir = angleBisectorDirection(vertex, first, second)!;
    const probe = { x: dir.x, y: dir.y };
    close(angleAt(vertex, first, probe), angleAt(vertex, second, probe));
    close(toDegrees(angleAt(vertex, first, probe)), 45);
  });

  it('classifies reflex and straight angles', () => {
    expect(classifyAngle((3 * Math.PI) / 2)).toBe('reflex');
    expect(classifyAngle(Math.PI)).toBe('straight');
    expect(classifyAngle(Math.PI / 3)).toBe('acute');
  });

  it('sums the interior angles of a triangle to 180°', () => {
    const angles = interiorAngles([
      { x: 0, y: 0 },
      { x: 4, y: 0 },
      { x: 1, y: 3 },
    ]);
    close(angles.reduce((total, value) => total + value, 0), Math.PI, 1e-9);
  });
});

describe('circles', () => {
  it('finds the unique circle through three non-collinear points', () => {
    const circle = circleFromThreePoints({ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 0, y: 2 })!;
    close(circle.centre.x, 1);
    close(circle.centre.y, 1);
    close(circle.radius, Math.SQRT2);
    for (const point of [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 0, y: 2 }]) {
      close(distance(circle.centre, point), circle.radius);
    }
  });

  it('refuses a circle through collinear points', () => {
    expect(circleFromThreePoints({ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 2 })).toBeNull();
  });

  it('intersects a line in two points, one at a tangent, none outside', () => {
    const circle = { centre: { x: 0, y: 0 }, radius: 2 };
    expect(intersectLineCircle({ point: { x: 0, y: 0 }, dir: { x: 1, y: 0 } }, circle)).toHaveLength(2);
    expect(intersectLineCircle({ point: { x: 0, y: 2 }, dir: { x: 1, y: 0 } }, circle)).toHaveLength(1);
    expect(intersectLineCircle({ point: { x: 0, y: 3 }, dir: { x: 1, y: 0 } }, circle)).toHaveLength(0);
  });

  it('finds both intersections of two equal circles', () => {
    const points = intersectCircles(
      { centre: { x: 0, y: 0 }, radius: 2 },
      { centre: { x: 2, y: 0 }, radius: 2 },
    );
    expect(points).toHaveLength(2);
    for (const point of points) {
      close(distance(point, { x: 0, y: 0 }), 2, 1e-9);
      close(distance(point, { x: 2, y: 0 }), 2, 1e-9);
    }
  });

  it('keeps the circumference formula exact', () => {
    close(circumference(3), 2 * Math.PI * 3);
  });
});

describe('transformations', () => {
  const triangle = [
    { x: 0, y: 0 },
    { x: 3, y: 0 },
    { x: 0, y: 4 },
  ];

  it('reflects across the x-axis and preserves every distance', () => {
    const mirror = { point: { x: 0, y: 0 }, dir: { x: 1, y: 0 } };
    const image = triangle.map((point) => reflectPoint(point, mirror));
    close(image[1].x, 3);
    close(image[1].y, 0);
    close(distance(image[0], image[1]), distance(triangle[0], triangle[1]));
    close(distance(image[1], image[2]), distance(triangle[1], triangle[2]));
    close(
      angleAt(image[0], image[1], image[2]),
      angleAt(triangle[0], triangle[1], triangle[2]),
    );
  });

  it('rotates by 90° about the origin and preserves angles', () => {
    const image = triangle.map((point) => rotatePoint(point, { x: 0, y: 0 }, Math.PI / 2));
    close(image[1].x, 0, 1e-12);
    close(image[1].y, 3, 1e-12);
    close(angleAt(image[0], image[1], image[2]), Math.PI / 2);
  });

  it('translates without changing size or shape', () => {
    const image = triangle.map((point) => translatePoint(point, 5, -2));
    close(area(image), area(triangle));
    close(perimeter(image), perimeter(triangle));
  });

  it('dilates by a factor while keeping similarity', () => {
    const image = triangle.map((point) => dilatePoint(point, { x: 0, y: 0 }, 3));
    close(area(image), area(triangle) * 9);
    close(angleAt(image[0], image[1], image[2]), Math.PI / 2);
    const firstAngles = interiorAngles(triangle);
    const secondAngles = interiorAngles(image);
    firstAngles.forEach((value, index) => close(value, secondAngles[index], 1e-9));
  });

  it('reflects a whole line and keeps it a line', () => {
    const reflected = transformLine(
      lineThrough({ x: 0, y: 1 }, { x: 1, y: 3 })!,
      { kind: 'reflect', line: { point: { x: 0, y: 0 }, dir: { x: 1, y: 0 } }, mode: 'x-axis' },
    );
    close(pointLineDistance(reflected, { x: 0, y: -1 }), 0, 1e-9);
  });
});

describe('polygons', () => {
  it('builds a square with four equal sides and four right angles', () => {
    const square = squareFromSide({ x: 0, y: 0 }, { x: 2, y: 0 });
    const lengths = sideLengths(square);
    lengths.forEach((value) => close(value, 2));
    const angles = interiorAngles(square);
    angles.forEach((value) => close(value, Math.PI / 2));
    close(area(square), 4);
  });

  it('builds an axis-aligned rectangle from opposite corners', () => {
    const rectangle = rectangleCorners({ x: 1, y: 1 }, { x: 5, y: 4 });
    expect(rectangle).toEqual([
      { x: 1, y: 1 },
      { x: 5, y: 1 },
      { x: 5, y: 4 },
      { x: 1, y: 4 },
    ]);
    close(area(rectangle), 12);
    close(perimeter(rectangle), 14);
  });

  it('updates area and perimeter when a vertex moves', () => {
    const before = [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 3 }, { x: 0, y: 3 }];
    const after = [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 6 }, { x: 0, y: 3 }];
    close(area(before), 12);
    close(area(after), 18);
    expect(perimeter(after)).toBeGreaterThan(perimeter(before));
  });

  it('places the vertices of a regular pentagon on one circle', () => {
    const centre = { x: 2, y: -1 };
    const vertex = { x: 5, y: -1 };
    const pentagon = regularPolygon(centre, vertex, 5);
    expect(pentagon).toHaveLength(5);
    pentagon.forEach((point) => close(distance(centre, point), 3, 1e-9));
    const lengths = sideLengths(pentagon);
    lengths.forEach((value) => close(value, lengths[0], 1e-9));
  });
});

describe('classification', () => {
  it('recognises an equilateral triangle', () => {
    const result = classifyTriangle({ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 1, y: Math.sqrt(3) });
    expect(result.sideType).toBe('equilateral');
    expect(result.angleType).toBe('acute');
  });

  it('recognises a right isosceles triangle', () => {
    const result = classifyTriangle({ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 0, y: 2 });
    expect(result.sideType).toBe('isosceles');
    expect(result.angleType).toBe('right');
  });

  it('recognises a square and a rhombus separately', () => {
    const square = classifyQuadrilateral([
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      { x: 2, y: 2 },
      { x: 0, y: 2 },
    ]);
    expect(square.type).toBe('square');
    expect(square.rightAngleCount).toBe(4);

    const rhombus = classifyQuadrilateral([
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      { x: 3, y: Math.sqrt(3) },
      { x: 1, y: Math.sqrt(3) },
    ]);
    expect(rhombus.type).toBe('rhombus');
    expect(rhombus.allSidesEqual).toBe(true);
    expect(rhombus.rightAngleCount).toBe(0);
  });

  it('recognises a trapezium and a kite', () => {
    const trapezium = classifyQuadrilateral([
      { x: 0, y: 0 },
      { x: 6, y: 0 },
      { x: 4, y: 2 },
      { x: 1, y: 2 },
    ]);
    expect(trapezium.type).toBe('trapezium');

    const kite = classifyQuadrilateral([
      { x: 0, y: 0 },
      { x: 2, y: 1 },
      { x: 0, y: 4 },
      { x: -2, y: 1 },
    ]);
    expect(kite.type).toBe('kite');
  });
});

describe('triangle centres', () => {
  const geometry = triangleGeometry({ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 0, y: 3 });

  it('computes a 3-4-5 triangle with area 6', () => {
    close(geometry.area, 6);
    close(geometry.perimeter, 12);
    close(geometry.angles.a, Math.PI / 2);
  });

  it('places the circumcentre at the hypotenuse midpoint with radius 2.5', () => {
    const centre = geometry.centres.circumcentre.point!;
    close(centre.x, 2);
    close(centre.y, 1.5);
    close(geometry.circumcircle!.radius, 2.5);
  });

  it('places the orthocentre at the right-angled vertex', () => {
    const orthocentre = triangleOrthocentre({ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 0, y: 3 })!;
    close(orthocentre.x, 0);
    close(orthocentre.y, 0);
  });

  it('gives the incentre distance 1 from every side (r = area / semiperimeter)', () => {
    const incentre = geometry.centres.incentre.point!;
    close(geometry.centres.incentre.circle!.radius, 1);
    close(distance(incentre, { x: 0, y: 0 }), Math.SQRT2, 1e-9);
    close(geometry.centres.centroid.point!.x, 4 / 3);
  });

  it('refuses centres for collinear vertices', () => {
    const degenerate = triangleGeometry({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 });
    expect(degenerate.valid).toBe(false);
    expect(degenerate.centres.circumcentre.point).toBeNull();
    expect(degenerate.centres.circumcentre.reason).toBeTruthy();
  });
});

describe('formatting exact and approximate values', () => {
  it('recognises simple fractions', () => {
    expect(exactLength(0.75)).toBe('3/4');
    expect(toFraction(0.125)).toEqual({ n: 1, d: 8 });
  });

  it('recognises surds', () => {
    expect(exactLength(Math.SQRT2)).toBe('√2');
    expect(exactLength(2 * Math.sqrt(3))).toBe('2√3');
    expect(exactLength(3)).toBe('3');
  });

  it('writes angles as rational multiples of π', () => {
    expect(exactRadians(Math.PI / 3)).toBe('π/3');
    expect(exactRadians((3 * Math.PI) / 4)).toBe('3π/4');
    expect(formatAngle(Math.PI / 2, 'deg', 2).text).toBe('90°');
    expect(formatAngle(Math.PI / 2, 'rad', 2).text).toBe('π/2');
  });

  it('marks a decimal as approximate and formats a vertical slope', () => {
    expect(formatAngle(1, 'deg', 2).exact).toBe(false);
    expect(formatDecimal(1.239, 2)).toBe('1.24');
    expect(formatSlope(null)).toContain('vertical');
  });
});

describe('numerical safety', () => {
  it('normalises a zero-length vector to null instead of NaN', () => {
    expect(normalize({ x: 0, y: 0 })).toBeNull();
  });

  it('rejects a degenerate perpendicular bisector', () => {
    expect(perpendicularBisector({ a: { x: 1, y: 1 }, b: { x: 1, y: 1 } })).toBeNull();
  });
});
