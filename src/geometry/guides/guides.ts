/**
 * Construction guides.
 *
 * Each guide states its objective, the instruments required and the classical
 * steps. Completion checks look for the constructed relationship in the
 * document — they never draw it for the student, and a guide that cannot detect
 * its result says so instead of claiming success.
 */

import { angleAt } from '../engine/angles';
import { circleFromThreePoints } from '../engine/circles';
import { isPerpendicular, lineThrough, pointLineDistance } from '../engine/lines';
import { distance, GEOM_EPS, midpoint, Vec } from '../engine/vec';
import { Scene } from '../model/evaluate';
import { GeometryDocument } from '../model/types';

export type GuideLevel = 'core' | 'advanced';

export interface ConstructionGuide {
  id: string;
  title: string;
  level: GuideLevel;
  objective: string;
  instruments: string[];
  steps: string[];
  hints: string[];
  expected: string;
  explanation: string;
}

export interface GuideCheck {
  met: boolean;
  detail: string;
}

export const GUIDES: ConstructionGuide[] = [
  {
    id: 'perpendicular-bisector',
    title: 'Perpendicular bisector of a segment',
    level: 'core',
    objective: 'Construct the line that passes through the midpoint of AB at right angles to AB.',
    instruments: ['Compass', 'Ruler'],
    steps: [
      'Place two points A and B and join them with a segment.',
      'Open the compass to a radius greater than half of AB.',
      'Draw an arc from A and an arc of the same radius from B; the arcs cross twice.',
      'Join the two crossing points. That line is the perpendicular bisector.',
    ],
    hints: ['Each arc must have the same radius.', 'The two crossing points are equidistant from A and B.'],
    expected: 'A line through the midpoint of AB, perpendicular to AB.',
    explanation:
      'Every point on the perpendicular bisector is equidistant from A and B. The construction works because the two equal-radius arcs intersect at exactly those equidistant points.',
  },
  {
    id: 'angle-bisector',
    title: 'Bisect an angle',
    level: 'core',
    objective: 'Divide ∠ABC into two equal angles.',
    instruments: ['Compass', 'Ruler'],
    steps: [
      'Construct the angle with vertex B.',
      'With centre B, mark equal distances on both arms.',
      'From those two marks, draw equal arcs that cross inside the angle.',
      'Join B to the crossing point; it bisects the angle.',
    ],
    hints: ['The two arcs must use the same radius.', 'The bisector is the locus of points equidistant from both arms.'],
    expected: 'A ray from the vertex making equal angles with both arms.',
    explanation:
      'The construction builds a rhombus on the two arms; its diagonal bisects the angle at the vertex because the diagonal of a rhombus bisects its vertex angles.',
  },
  {
    id: 'triangle-sss',
    title: 'Triangle from three sides (SSS)',
    level: 'core',
    objective: 'Construct a triangle whose three sides have given lengths.',
    instruments: ['Ruler', 'Compass'],
    steps: [
      'Draw the longest side AB with the ruler.',
      'Set the compass to the second side and draw an arc from A.',
      'Set the compass to the third side and draw an arc from B.',
      'Join the crossing point to A and B.',
    ],
    hints: ['The arcs must cross; if they do not, the sides cannot form a triangle.', 'The two shorter sides must add to more than the longest.'],
    expected: 'A triangle with the three required side lengths.',
    explanation:
      'Two circles intersect in at most two points. Each intersection satisfies both distance conditions at once, which is exactly the third vertex.',
  },
  {
    id: 'triangle-sas',
    title: 'Triangle from two sides and the included angle (SAS)',
    level: 'core',
    objective: 'Construct a triangle from two given sides and the angle between them.',
    instruments: ['Ruler', 'Protractor', 'Compass'],
    steps: [
      'Draw the first side AB.',
      'At A, construct the given angle with the protractor.',
      'Mark the second side along the new arm.',
      'Join the far end to B.',
    ],
    hints: ['The angle must sit between the two given sides.', 'Measure from the first side, not from the vertical.'],
    expected: 'A triangle with the two sides and the included angle as specified.',
    explanation:
      'SAS fixes the triangle up to congruence: once the two sides and the angle between them are fixed, the third side is forced.',
  },
  {
    id: 'triangle-asa',
    title: 'Triangle from two angles and one side (ASA)',
    level: 'core',
    objective: 'Construct a triangle from a given side and the two angles at its ends.',
    instruments: ['Ruler', 'Protractor'],
    steps: [
      'Draw the given side AB.',
      'Construct the first given angle at A.',
      'Construct the second given angle at B, on the same side of AB.',
      'The two arms meet at the third vertex.',
    ],
    hints: ['The two angles must sum to less than 180°.', 'Both angles must be drawn on the same side of the base.'],
    expected: 'A triangle with the required base and base angles.',
    explanation:
      'Two angles determine the third, so ASA also fixes the triangle up to congruence. The arms meet in exactly one point on each side of the base.',
  },
  {
    id: 'perpendicular-through-point',
    title: 'Perpendicular through a point',
    level: 'core',
    objective: 'Construct the line through a given point P perpendicular to a given line l.',
    instruments: ['Compass', 'Ruler', 'Set square'],
    steps: [
      'Draw the line l and mark P (on or off the line).',
      'With centre P, mark two points on l at equal distances from the foot of the perpendicular.',
      'Construct the perpendicular bisector of those two points.',
      'That bisector is the required perpendicular through P.',
    ],
    hints: ['If P is on l, the two marks straddle P.', 'The set square gives a quick check, but the construction is the proof.'],
    expected: 'A line through P meeting l at 90°.',
    explanation:
      'The perpendicular through P is the perpendicular bisector of a segment of l centred at P, so the two constructions are the same object.',
  },
  {
    id: 'parallel-through-point',
    title: 'Parallel through a point',
    level: 'core',
    objective: 'Construct the line through P parallel to a given line l.',
    instruments: ['Ruler', 'Set square', 'Compass'],
    steps: [
      'Draw l and mark P.',
      'Construct a perpendicular to l through P.',
      'Construct a perpendicular to that new line through P.',
      'The second perpendicular is parallel to l.',
    ],
    hints: ['Two lines perpendicular to the same line are parallel.', 'Check with the set square that the angle to l is 0°.'],
    expected: 'A line through P with no intersection with l.',
    explanation:
      'Perpendicularity is transitive in this way: both lines make a right angle with the same transversal, so they are parallel by the corresponding-angles theorem.',
  },
  {
    id: 'circle-three-points',
    title: 'Circle through three points',
    level: 'core',
    objective: 'Construct the circle passing through three non-collinear points.',
    instruments: ['Compass', 'Ruler'],
    steps: [
      'Place three points A, B and C, not in a line.',
      'Construct the perpendicular bisector of AB.',
      'Construct the perpendicular bisector of BC.',
      'Their intersection is the centre; set the compass to it and draw the circle.',
    ],
    hints: ['If the bisectors are parallel, the points are collinear.', 'Both bisectors must pass through the centre.'],
    expected: 'One circle through all three points, centred at their circumcentre.',
    explanation:
      'The centre must be equidistant from A and B, so it lies on the bisector of AB; likewise for BC. The two bisectors meet in exactly one point unless the points are collinear.',
  },
  {
    id: 'regular-hexagon',
    title: 'Construct a regular hexagon',
    level: 'core',
    objective: 'Inscribe a regular hexagon in a circle.',
    instruments: ['Compass', 'Ruler'],
    steps: [
      'Draw a circle and mark a point A on it.',
      'Keeping the same compass radius, step around the circle from A.',
      'The sixth step returns exactly to A.',
      'Join consecutive marks to form the hexagon.',
    ],
    hints: ['Do not change the compass width.', 'A regular hexagon divides the circle into six 60° arcs.'],
    expected: 'A six-sided polygon with equal sides and equal angles, inscribed in the circle.',
    explanation:
      'The chord of a 60° arc equals the radius, because the triangle formed by the centre and two adjacent vertices is equilateral. Stepping the radius therefore divides the circle exactly.',
  },
  {
    id: 'circumcircle',
    title: "A triangle's circumcircle",
    level: 'advanced',
    objective: 'Construct the circle through all three vertices of a triangle.',
    instruments: ['Compass', 'Ruler'],
    steps: [
      'Draw triangle ABC.',
      'Construct the perpendicular bisector of AB.',
      'Construct the perpendicular bisector of BC.',
      'Draw the circle centred where they meet, through A.',
    ],
    hints: ['The third bisector passes through the same point; use it as a check.', 'The centre may lie outside an obtuse triangle.'],
    expected: 'A circle through A, B and C with centre at the circumcentre.',
    explanation:
      'The circumcentre is equidistant from all three vertices, so it is the unique centre of a circle through them. In an obtuse triangle it lies outside the triangle.',
  },
  {
    id: 'incircle',
    title: "A triangle's incircle",
    level: 'advanced',
    objective: 'Construct the circle tangent to all three sides of a triangle.',
    instruments: ['Compass', 'Ruler'],
    steps: [
      'Draw triangle ABC.',
      'Bisect ∠A and ∠B.',
      'Their intersection is the incentre.',
      'Drop a perpendicular from the incentre to any side; that length is the inradius.',
      'Draw the circle with that centre and radius.',
    ],
    hints: ['Bisect two angles; the third bisector meets at the same point.', 'The radius is the perpendicular distance to a side, not to a vertex.'],
    expected: 'A circle inside the triangle touching all three sides.',
    explanation:
      'The incentre is equidistant from all three sides, so a circle centred there with that distance as radius is tangent to each side. That distance is the inradius r = A/s, where s is the semiperimeter.',
  },
  {
    id: 'medians',
    title: "A triangle's medians",
    level: 'advanced',
    objective: 'Construct the three medians and verify that they meet at the centroid.',
    instruments: ['Ruler', 'Compass'],
    steps: [
      'Draw triangle ABC.',
      'Construct the midpoint of each side.',
      'Join each vertex to the midpoint of the opposite side.',
      'The three medians meet at one point, the centroid.',
    ],
    hints: ['A median always joins a vertex to the opposite side.', 'The centroid divides each median in the ratio 2 : 1 from the vertex.'],
    expected: 'Three medians concurrent at the centroid.',
    explanation:
      'The medians of a triangle are concurrent, and the centroid divides each in the ratio 2 : 1 measured from the vertex. It is also the centre of mass of the three vertices.',
  },
];

export const GUIDE_BY_ID: Record<string, ConstructionGuide> = Object.fromEntries(
  GUIDES.map((guide) => [guide.id, guide]),
);

/* ---------------------------------- checks --------------------------------- */

function allPoints(doc: GeometryDocument, scene: Scene): Array<{ id: string; label: string; point: Vec }> {
  return doc.objects
    .filter((object) => object.kind === 'point')
    .map((object) => ({ id: object.id, label: object.label, point: scene.points.get(object.id) }))
    .filter((entry): entry is { id: string; label: string; point: Vec } => Boolean(entry.point));
}

function hasPerpendicularBisector(doc: GeometryDocument, scene: Scene): GuideCheck {
  const points = allPoints(doc, scene);
  for (const lineObject of doc.objects) {
    if (lineObject.kind !== 'line') continue;
    const line = scene.lines.get(lineObject.id);
    if (!line) continue;
    for (let i = 0; i < points.length; i += 1) {
      for (let j = i + 1; j < points.length; j += 1) {
        const base = lineThrough(points[i].point, points[j].point);
        if (!base) continue;
        const mid = midpoint(points[i].point, points[j].point);
        const throughMid = pointLineDistance(line, mid) <= 1e-4;
        if (throughMid && isPerpendicular(line, base, 1e-4)) {
          return { met: true, detail: `${lineObject.label} is the perpendicular bisector of ${points[i].label}${points[j].label}.` };
        }
      }
    }
  }
  return { met: false, detail: 'No line yet passes through the midpoint of two points at right angles to their joining segment.' };
}

function hasAngleBisector(doc: GeometryDocument, scene: Scene): GuideCheck {
  const angles = doc.objects.filter((object) => object.kind === 'angle');
  for (const lineObject of doc.objects) {
    if (lineObject.kind !== 'line') continue;
    const line = scene.lines.get(lineObject.id);
    if (!line) continue;
    for (const angleObject of angles) {
      const angle = scene.angles.get(angleObject.id);
      if (!angle) continue;
      const first = angleAt(angle.vertex, angle.a, angle.b);
      const second = angleAt(angle.vertex, angle.b, angle.a);
      void second;
      const toA = Math.abs(
        Math.acos(
          Math.min(
            1,
            Math.max(
              -1,
              ((angle.a.x - angle.vertex.x) * line.dir.x + (angle.a.y - angle.vertex.y) * line.dir.y) /
                Math.max(GEOM_EPS, distance(angle.a, angle.vertex)),
            ),
          ),
        ),
      );
      if (Math.abs(toA - first / 2) <= 1e-3) {
        return { met: true, detail: `${lineObject.label} bisects ${angleObject.label}.` };
      }
    }
  }
  return { met: false, detail: 'No constructed line divides an existing measured angle into two equal halves yet.' };
}

function hasTriangle(doc: GeometryDocument, scene: Scene): GuideCheck {
  const triangle = doc.objects.find((object) => {
    if (object.kind !== 'polygon') return false;
    const vertices = scene.polygons.get(object.id);
    return Boolean(vertices && vertices.length === 3);
  });
  return triangle
    ? { met: true, detail: `Triangle ${triangle.label} is constructed.` }
    : { met: false, detail: 'No three-vertex polygon has been constructed yet.' };
}

function hasPerpendicularThroughPoint(doc: GeometryDocument, scene: Scene): GuideCheck {
  for (const lineObject of doc.objects) {
    if (lineObject.kind !== 'line') continue;
    const line = scene.lines.get(lineObject.id);
    if (!line) continue;
    for (const other of doc.objects) {
      if (other.kind !== 'line' || other.id === lineObject.id) continue;
      const base = scene.lines.get(other.id);
      if (base && isPerpendicular(line, base, 1e-4)) {
        return { met: true, detail: `${lineObject.label} ⊥ ${other.label}.` };
      }
    }
  }
  return { met: false, detail: 'No pair of constructed lines is perpendicular yet.' };
}

function hasParallelThroughPoint(doc: GeometryDocument, scene: Scene): GuideCheck {
  const lines = doc.objects.filter((object) => object.kind === 'line');
  for (let i = 0; i < lines.length; i += 1) {
    for (let j = i + 1; j < lines.length; j += 1) {
      const first = scene.lines.get(lines[i].id);
      const second = scene.lines.get(lines[j].id);
      if (!first || !second) continue;
      const parallel = Math.abs(first.dir.x * second.dir.y - first.dir.y * second.dir.x) <= 1e-4;
      if (parallel) return { met: true, detail: `${lines[i].label} ∥ ${lines[j].label}.` };
    }
  }
  return { met: false, detail: 'No pair of constructed lines is parallel yet.' };
}

function hasCircleThroughPoints(doc: GeometryDocument, scene: Scene): GuideCheck {
  const points = allPoints(doc, scene);
  for (const object of doc.objects) {
    if (object.kind !== 'circle') continue;
    const circle = scene.circles.get(object.id);
    if (!circle) continue;
    const onCircle = points.filter((entry) => Math.abs(distance(entry.point, circle.centre) - circle.radius) <= 1e-4);
    if (onCircle.length >= 3) {
      return { met: true, detail: `${object.label} passes through ${onCircle.slice(0, 3).map((entry) => entry.label).join(', ')}.` };
    }
  }
  return { met: false, detail: 'No circle yet passes through three constructed points.' };
}

function hasRegularPolygon(doc: GeometryDocument, scene: Scene, sides?: number): GuideCheck {
  for (const object of doc.objects) {
    if (object.kind !== 'polygon') continue;
    const vertices = scene.polygons.get(object.id);
    if (!vertices) continue;
    if (sides && vertices.length !== sides) continue;
    const lengths = vertices.map((point, index) => distance(point, vertices[(index + 1) % vertices.length]));
    const equal = lengths.every((value) => Math.abs(value - lengths[0]) <= 1e-4);
    if (equal && (!sides || vertices.length === sides)) {
      return { met: true, detail: `${object.label} has ${vertices.length} equal sides.` };
    }
  }
  return { met: false, detail: sides ? `No regular ${sides}-sided polygon detected yet.` : 'No regular polygon detected yet.' };
}

function hasCircumcircle(doc: GeometryDocument, scene: Scene): GuideCheck {
  for (const object of doc.objects) {
    if (object.kind !== 'polygon') continue;
    const vertices = scene.polygons.get(object.id);
    if (!vertices || vertices.length !== 3) continue;
    const expected = circleFromThreePoints(vertices[0], vertices[1], vertices[2]);
    if (!expected) continue;
    for (const circleObject of doc.objects) {
      if (circleObject.kind !== 'circle') continue;
      const circle = scene.circles.get(circleObject.id);
      if (!circle) continue;
      if (distance(circle.centre, expected.centre) <= 1e-3 && Math.abs(circle.radius - expected.radius) <= 1e-3) {
        return { met: true, detail: `${circleObject.label} passes through all three vertices of ${object.label}.` };
      }
    }
  }
  return { met: false, detail: 'No circle yet passes through all three vertices of a constructed triangle.' };
}

function hasIncircle(doc: GeometryDocument, scene: Scene): GuideCheck {
  for (const object of doc.objects) {
    if (object.kind !== 'polygon') continue;
    const vertices = scene.polygons.get(object.id);
    if (!vertices || vertices.length !== 3) continue;
    for (const circleObject of doc.objects) {
      if (circleObject.kind !== 'circle') continue;
      const circle = scene.circles.get(circleObject.id);
      if (!circle) continue;
      const gaps = vertices.map((point, index) => {
        const next = vertices[(index + 1) % vertices.length];
        const base = lineThrough(point, next);
        return base ? Math.abs(pointLineDistance(base, circle.centre) - circle.radius) : Infinity;
      });
      if (gaps.every((gap) => gap <= 1e-3) && gaps.length === 3) {
        return { met: true, detail: `${circleObject.label} is tangent to all three sides of ${object.label}.` };
      }
    }
  }
  return { met: false, detail: 'No circle is yet tangent to all three sides of a triangle.' };
}

function hasMedians(doc: GeometryDocument, scene: Scene): GuideCheck {
  for (const object of doc.objects) {
    if (object.kind !== 'polygon') continue;
    const vertices = scene.polygons.get(object.id);
    if (!vertices || vertices.length !== 3) continue;
    for (const lineObject of doc.objects) {
      if (lineObject.kind !== 'line' && lineObject.kind !== 'segment') continue;
      const line = scene.lines.get(lineObject.id);
      if (!line) continue;
      for (let index = 0; index < 3; index += 1) {
        const vertex = vertices[index];
        const mid = midpoint(vertices[(index + 1) % 3], vertices[(index + 2) % 3]);
        const onVertex = pointLineDistance(line, vertex) <= 1e-4;
        const onMid = pointLineDistance(line, mid) <= 1e-4;
        if (onVertex && onMid) {
          return { met: true, detail: `${lineObject.label} is a median of ${object.label}.` };
        }
      }
    }
  }
  return { met: false, detail: 'No median yet joins a vertex to the midpoint of the opposite side.' };
}

const CHECKS: Record<string, (doc: GeometryDocument, scene: Scene) => GuideCheck> = {
  'perpendicular-bisector': hasPerpendicularBisector,
  'angle-bisector': hasAngleBisector,
  'triangle-sss': (doc, scene) => hasTriangle(doc, scene),
  'triangle-sas': (doc, scene) => hasTriangle(doc, scene),
  'triangle-asa': (doc, scene) => hasTriangle(doc, scene),
  'perpendicular-through-point': hasPerpendicularThroughPoint,
  'parallel-through-point': hasParallelThroughPoint,
  'circle-three-points': hasCircleThroughPoints,
  'regular-hexagon': (doc, scene) => hasRegularPolygon(doc, scene, 6),
  circumcircle: hasCircumcircle,
  incircle: hasIncircle,
  medians: hasMedians,
};

export function checkGuide(guideId: string, doc: GeometryDocument, scene: Scene): GuideCheck {
  const check = CHECKS[guideId];
  if (!check) return { met: false, detail: 'This guide has no automatic check; compare your construction with the expected result.' };
  try {
    return check(doc, scene);
  } catch {
    return { met: false, detail: 'The check could not read the construction; compare it with the expected result.' };
  }
}
