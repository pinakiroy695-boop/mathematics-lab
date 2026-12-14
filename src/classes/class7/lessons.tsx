import { ModuleId } from '../../types';
import type { LessonSection, ModuleLesson } from '../../modules/types';
import { IntegersLab, FractionsLab, DecimalsLab, RationalsLab, PowersLab, SetsLab } from './labs/number';
import { RatioLab, UnitaryLab, PercentageLab, ShopLab, InterestLab, JourneyLab } from './labs/commercial';
import { TilesLab, BalanceLab, InequalityLab } from './labs/algebra';
import {
  AnglesLab,
  TrianglesLab,
  PythagorasLab,
  CongruenceLab,
  ConstructionLab,
  SymmetryLab,
  SolidsLab,
  PolygonsLab,
  CirclesLab,
} from './labs/geometry';
import { PerimeterLab, AreaLab, SolidMeasureLab } from './labs/mensuration';
import { DataLab, ProbabilityLab } from './labs/data';

type Content = { focus: Record<string, string>; sections: Record<string, LessonSection[]> };

const s = (title: string, body: string, latex?: string): LessonSection => ({ title, body, latex });

/* ------------------------------- Number system ---------------------------- */

const NUMBER: Content = {
  focus: {
    integers:
      'Integers extend the counting numbers in both directions: …, −3, −2, −1, 0, 1, 2, 3, …. The sign tells you which side of zero you are on, and the size tells you how far.',
    fractions:
      'A fraction names part of a whole and also a division: 3/4 means three of four equal parts, and it means 3 ÷ 4. Both readings are useful, and they always agree.',
    decimals:
      'Decimals are fractions written in place-value columns. The digits after the point count tenths, hundredths, thousandths, so 0.37 is exactly 37/100.',
    rationals:
      'A rational number is any number that can be written p/q with p and q integers and q ≠ 0. That includes every integer, every terminating decimal and every fraction.',
    powers:
      'A power is repeated multiplication. In 2⁴ the base is 2 and the exponent 4 says how many copies of the base are multiplied together: 2 × 2 × 2 × 2 = 16.',
    sets:
      'A set is a collection of distinct objects, called its elements. Order and repetition do not matter: {1, 2, 2, 3} is the same set as {3, 1, 2}.',
  },
  sections: {
    integers: [
      s('Order and absolute value', 'On a horizontal number line, values increase to the right. Every negative number is less than every positive number, and −8 < −3 because −8 lies further left. The absolute value |a| is the distance from zero, so |−8| = 8 and |5| = 5.'),
      s('Adding and subtracting', 'Adding a positive integer moves right; adding a negative moves left. Subtracting b is the same as adding −b, so 4 − 7 = 4 + (−7) = −3. When the signs differ, subtract the smaller absolute value from the larger and keep the sign of the larger.', 'a-b=a+(-b)'),
      s('Multiplying and dividing', 'Multiply or divide the absolute values, then decide the sign: same signs give a positive answer, different signs give a negative answer. Division by zero is never allowed, and the order of operations still applies.'),
      s('Properties', 'Integers are closed under addition, subtraction and multiplication; they are not closed under division (3 ÷ 4 is not an integer). Addition and multiplication are commutative and associative, 0 is the additive identity, 1 is the multiplicative identity, and a + (−a) = 0.', 'a(b+c)=ab+ac'),
    ],
    fractions: [
      s('Equivalent fractions and simplest form', 'Multiplying or dividing the numerator and denominator by the same non-zero number gives an equivalent fraction: 3/4 = 6/8 = 9/12. A fraction is in simplest form when the HCF of the numerator and denominator is 1.'),
      s('Comparing fractions', 'Rewrite both fractions with a common denominator and compare the numerators, or compare cross products: a/b < c/d exactly when ad < bc (for positive denominators). A fraction with a larger denominator is not automatically smaller — compare values, not denominators.'),
      s('The four operations', 'To add or subtract, use a common denominator. To multiply, multiply numerators and multiply denominators. To divide, multiply by the reciprocal of the divisor. Always reduce the result.', '\\frac{a}{b}\\div\\frac{c}{d}=\\frac{a}{b}\\times\\frac{d}{c}'),
      s('Fractions as operators', '“2/3 of 3/4” means 2/3 × 3/4 = 6/12 = 1/2. The word “of” signals multiplication, and the answer is a fraction of the original quantity.'),
    ],
    decimals: [
      s('Place value', 'Each column is ten times the one on its right: thousands, hundreds, tens, ones, then tenths, hundredths, thousandths. In 4.286 the 2 is worth 2 tenths and the 8 is worth 8 hundredths.'),
      s('Converting', 'A terminating decimal becomes a fraction by writing the digits over a power of ten and reducing: 0.75 = 75/100 = 3/4. A fraction becomes a decimal by dividing numerator by denominator; if the denominator has only 2s and 5s as prime factors the decimal terminates.'),
      s('Calculating', 'Line up the decimal points for addition and subtraction. For multiplication, multiply as if there were no point, then place the point so that the number of decimal places equals the total in the factors. Dividing by 10, 100 or 1000 moves the point left by 1, 2 or 3 places.'),
    ],
    rationals: [
      s('Standard form', 'A rational number is in standard form when the denominator is positive and the numerator and denominator have no common factor other than 1. So 6/−8 becomes −3/4.'),
      s('On the number line', 'Between any two distinct rational numbers there is always another rational number — their average, for example. This is why the rationals are described as dense.'),
      s('Arithmetic', 'The rules are the fraction rules with signs: use a common denominator for addition and subtraction, multiply straight across, and divide by multiplying by the reciprocal. Keep the negative sign with the numerator.'),
      s('Decimal representation', 'Every rational number has a decimal expansion that either terminates or repeats. 1/4 = 0.25 (terminating); 1/3 = 0.333… (repeating).'),
    ],
    powers: [
      s('Reading a power', 'In aⁿ, a is the base and n is the exponent. The exponent counts factors, not a multiplier: 3⁴ = 3 × 3 × 3 × 3 = 81, not 3 × 4.'),
      s('The laws', 'When the bases are the same, multiplying adds exponents and dividing subtracts them. A power raised to a power multiplies the exponents. These laws follow from counting factors.', 'a^m\\cdot a^n=a^{m+n},\\quad a^m\\div a^n=a^{m-n},\\quad (a^m)^n=a^{mn}'),
      s('Special cases and powers of ten', 'a¹ = a and a⁰ = 1 for any non-zero a, because zero further factors do not change the product. Powers of ten are the basis of place value: 10³ = 1000.', 'a^0=1\\ (a\\neq0)'),
    ],
    sets: [
      s('Notation', 'Sets are named with capital letters and listed in braces. A = {2, 4, 6} is roster form. Set-builder form describes the rule: A = {x : x is an even number less than 7}. The symbol ∈ means “is an element of”.'),
      s('Kinds of sets', 'A finite set has a countable number of elements; an infinite set does not end. The empty set ∅ has no elements. Equal sets contain exactly the same elements; equivalent sets merely have the same number of elements.'),
      s('Cardinality and relationships', 'n(A) is the number of distinct elements. B is a subset of A, written B ⊆ A, when every element of B is also in A. The universal set U contains everything under discussion, and Venn diagrams show the overlap A ∩ B and the union A ∪ B.'),
    ],
  },
};

/* --------------------------- Commercial mathematics ----------------------- */

const COMMERCIAL: Content = {
  focus: {
    ratio:
      'A ratio compares two quantities of the same kind. 2 : 3 says that for every 2 parts of the first there are 3 parts of the second — it does not say the quantities are 2 and 3.',
    unitary:
      'The unitary method finds the value of a single unit first. Once you know the value of one, any number of units is a multiplication away.',
    percentage:
      'Percent means “per hundred”. 25% is 25/100 = 1/4 = 0.25, so a percentage is simply a fraction with denominator 100.',
    'profit-loss':
      'A shopkeeper buys at the cost price and sells at the selling price. Profit is what remains when the selling price is higher; loss is what is missing when it is lower.',
    'simple-interest':
      'Simple interest is rent paid for borrowed money. It is calculated only on the original principal, so the same interest is earned every year.',
    'speed-time':
      'Speed measures how much distance is covered in each unit of time. It links two quantities, distance and time, in a single relationship.',
  },
  sections: {
    ratio: [
      s('Simplifying ratios', 'Divide every term by the same non-zero number. 12 : 18 divides by 6 to give 2 : 3. The quantities must be in the same unit before the ratio is written; 50 paise : ₹2 becomes 50 : 200 = 1 : 4.'),
      s('Proportion', 'Four quantities are in proportion when two ratios are equal: a : b = c : d, which is equivalent to ad = bc. The outer terms are the extremes and the inner terms the means.', 'a:b=c:d\\iff ad=bc'),
      s('Dividing in a ratio', 'To share a total T in the ratio a : b, add the terms to get the number of parts. One part is T/(a + b), the shares are a parts and b parts, and their sum must return T.'),
    ],
    unitary: [
      s('Direct variation', 'When one quantity increases and the other increases in the same proportion, they vary directly. If 5 notebooks cost ₹100, one costs ₹20 and 8 cost ₹160.'),
      s('Inverse variation', 'When one quantity increases while the other decreases so that their product stays constant, they vary inversely. Twelve workers finish a job in 10 days (120 worker-days), so 15 workers take 8 days.'),
      s('Setting it out', 'Write what is given, find the value of one unit, then multiply. Check that the answer is sensible: more items should cost more, and more workers should take fewer days.'),
    ],
    percentage: [
      s('Converting', 'To turn a fraction into a percentage, multiply by 100: 3/5 = 60%. To turn a percentage into a fraction, divide by 100 and reduce: 35% = 7/20. Decimals follow the same rule.'),
      s('Finding a percentage of a quantity', 'Multiply the quantity by the percentage written as a fraction or decimal: 15% of 240 = 0.15 × 240 = 36.', 'p\\%\\text{ of }x=\\frac{p}{100}x'),
      s('Percentage change', 'Percentage change compares the change with the original value: (change ÷ original) × 100%. A rise from 80 to 100 is a 25% increase, not 20%, because the original is 80.'),
    ],
    'profit-loss': [
      s('The vocabulary', 'CP = cost price, SP = selling price, MP = marked price. Profit = SP − CP when SP > CP; loss = CP − SP when CP > SP. Discount = MP − SP, and it is a percentage of the marked price.'),
      s('Percentages and their bases', 'Profit % and loss % are always calculated on the cost price. Discount % is calculated on the marked price. Using the wrong base is the most common error in this chapter.', '\\text{Profit}\\%=\\frac{\\text{SP}-\\text{CP}}{\\text{CP}}\\times100'),
      s('Working backwards', 'If SP and profit % are known, CP = SP × 100/(100 + profit%). If SP and a discount are known, MP = SP × 100/(100 − discount%).'),
    ],
    'simple-interest': [
      s('The formula', 'Simple interest uses the principal P, the annual rate R as a percentage, and the time T in years: SI = PRT/100. The amount is A = P + SI.', '\\text{SI}=\\frac{P\\times R\\times T}{100}'),
      s('Units of time', 'Months must be converted to years: 6 months = 1/2 year, 9 months = 3/4 year. The rate is annual unless the question says otherwise.'),
      s('Rearranging', 'The same formula gives P = 100 SI/(RT), R = 100 SI/(PT) and T = 100 SI/(PR). Substituting the known values and solving is always safer than memorising three separate formulas.', 'P=\\frac{100\\,\\text{SI}}{RT}'),
    ],
    'speed-time': [
      s('The relationship', 'Speed = distance ÷ time, so distance = speed × time and time = distance ÷ speed. Keep units consistent: km with hours gives km/h.', 'S=\\frac{D}{T}'),
      s('Converting units', '1 km = 1000 m and 1 hour = 3600 s, so 1 km/h = 1000/3600 m/s = 5/18 m/s. To go the other way multiply by 18/5.', '1\\ \\text{km/h}=\\frac{5}{18}\\ \\text{m/s}'),
      s('Graphs and average speed', 'On a distance–time graph, the slope is the speed. A horizontal section means the object is stationary, and a steeper section means it is faster. Average speed uses the total distance and the total time, not the average of the speeds.'),
    ],
  },
};

/* ---------------------------------- Algebra -------------------------------- */

const ALGEBRA: Content = {
  focus: {
    expressions:
      'An algebraic expression combines numbers, variables and operations, such as 3x + 2y − 5. The variable is a letter standing for a number you have not fixed yet.',
    equations:
      'An equation states that two expressions are equal. Solving it means finding every value of the variable that makes the statement true, while keeping both sides balanced.',
    inequalities:
      'An inequality compares expressions that are not necessarily equal. Its solution is not one number but a whole set of numbers, which is why a number line represents it so well.',
  },
  sections: {
    expressions: [
      s('Terms and coefficients', 'Terms are the parts separated by + and − signs. In 5x² − 3x + 7 the terms are 5x², −3x and 7; the coefficient of x² is 5 and the coefficient of x is −3. A constant term has no variable.'),
      s('Like terms', 'Like terms have exactly the same variable part: 4x and −9x are like terms, but 4x and 4x² are not. Combine like terms by adding or subtracting their coefficients; unlike terms stay separate.', 'ax+bx=(a+b)x'),
      s('Substitution', 'To evaluate an expression, replace each variable with its value and follow the order of operations. Put negative values in brackets: for x = −2, 3x² becomes 3(−2)² = 12, which is positive.'),
      s('Forming expressions', 'Translate words into symbols one step at a time. “Five more than twice a number” is 2n + 5. “The sum of three consecutive integers” is n + (n + 1) + (n + 2) = 3n + 3.'),
    ],
    equations: [
      s('The balance principle', 'Whatever you do to one side must be done to the other. Adding, subtracting, multiplying or dividing both sides by the same non-zero number produces an equivalent equation with the same solution.'),
      s('One and two-step equations', 'Undo operations in reverse order. For 2x + 3 = 11, subtract 3 from both sides to get 2x = 8, then divide both sides by 2 to get x = 4.', 'x=\\frac{c-b}{a},\\ a\\neq0'),
      s('Brackets and verification', 'Expand brackets before collecting terms: 3(x − 2) = 12 becomes 3x − 6 = 12, so x = 6. Always substitute your answer back into the original equation to check both sides agree.'),
      s('Word problems', 'Define the unknown, write the equation from the situation, solve it, and answer the question that was asked — not just the value of x. Check that the answer makes sense in context.'),
    ],
    inequalities: [
      s('Reading the signs', 'x > 3 means every value greater than 3; x ≤ 5 includes 5 itself. An open circle on the number line excludes the boundary, a closed circle includes it.'),
      s('Solving', 'Solve inequalities like equations: add, subtract, multiply or divide both sides. There is one extra rule: multiplying or dividing by a negative number reverses the sign.', '-2x>6\\ \\Rightarrow\\ x<-3'),
      s('Writing solution sets', 'The solution can be written as an inequality (x > 3), in set-builder notation ({x : x > 3}), or shown on a number line. All three describe the same set.'),
    ],
  },
};

/* ---------------------------------- Geometry ------------------------------- */

const GEOMETRY: Content = {
  focus: {
    'lines-angles':
      'Angles measure turn. Two rays with a common endpoint form an angle, and the relationships between angles are the vocabulary of all later geometry.',
    triangles:
      'A triangle is the simplest closed figure, yet its angle sum, side relationships and special lines explain a great deal of geometry.',
    pythagoras:
      'In a right-angled triangle the squares on the two shorter sides add to the square on the hypotenuse. This is one of the few facts that holds for every right triangle.',
    congruence:
      'Two figures are congruent when they have exactly the same shape and size — one can be placed on the other and match perfectly.',
    construction:
      'A construction is a drawing made with only a straightedge and a compass. Each mark must be justified by a geometric fact.',
    symmetry:
      'Symmetry is a transformation that leaves a figure looking unchanged. Reflection uses a mirror line; rotation uses a centre and an angle.',
    'solids-views':
      'A solid is three-dimensional, but a drawing is not. Nets, views and isometric sketches are ways of representing a solid on flat paper.',
    polygons:
      'A polygon is a closed plane figure with straight sides. Its interior angle sum depends only on how many sides it has.',
    circles:
      'Every point on a circle is the same distance from its centre. That single fact generates the radius, diameter, circumference and the compass construction.',
  },
  sections: {
    'lines-angles': [
      s('Angle types', 'Angles are acute (less than 90°), right (exactly 90°), obtuse (between 90° and 180°), straight (180°) or reflex (greater than 180°). Two angles that add to 90° are complementary; two that add to 180° are supplementary.'),
      s('Pairs at a point', 'Adjacent angles share a ray. A linear pair adds to 180° because it forms a straight line. Vertically opposite angles are formed by two intersecting lines and are always equal.'),
      s('Parallel lines and a transversal', 'A transversal cutting two parallel lines creates corresponding angles that are equal, alternate interior angles that are equal, and co-interior angles that add to 180°. Every one of these facts depends on the lines being parallel.', '\\text{co-interior sum}=180^{\\circ}'),
    ],
    triangles: [
      s('Classification', 'By sides: equilateral (all three equal), isosceles (two equal) or scalene (all different). By angles: acute, right or obtuse. An equilateral triangle is also equiangular, with every angle 60°.'),
      s('Angle properties', 'The interior angles of any triangle add to 180°. An exterior angle equals the sum of the two interior opposite angles, because it is supplementary to the adjacent interior angle.', '\\angle A+\\angle B+\\angle C=180^{\\circ}'),
      s('Sides and special lines', 'The longest side lies opposite the largest angle. The triangle inequality says any two sides together exceed the third. A median joins a vertex to the midpoint of the opposite side; an altitude is perpendicular to it; a perpendicular bisector is the set of points equidistant from two vertices.'),
    ],
    pythagoras: [
      s('Naming the sides', 'The hypotenuse is the side opposite the right angle and is always the longest side. The other two sides are called the legs, or the base and the perpendicular.'),
      s('The relationship', 'For legs a and b and hypotenuse c, a² + b² = c². A set of three whole numbers satisfying it is a Pythagorean triple, such as 3, 4, 5 or 5, 12, 13.', 'a^2+b^2=c^2'),
      s('Using it', 'To find the hypotenuse, add the squares and take the square root. To find a leg, subtract the other square from the hypotenuse squared. The theorem applies only to right-angled triangles.'),
    ],
    congruence: [
      s('Correspondence', 'Congruent triangles are named in matching order: △ABC ≅ △PQR means A ↔ P, B ↔ Q and C ↔ R. Corresponding sides and angles are then equal.'),
      s('The criteria', 'SSS, SAS, ASA and RHS each give enough information to guarantee congruence. The equal parts must be in the right relative position — for SAS the angle must be between the two given sides.'),
      s('Why AAA fails', 'Three equal angles fix the shape but not the size: an equilateral triangle with side 2 has the same angles as one with side 10. Without a length, congruence cannot be established.'),
    ],
    construction: [
      s('Tools and marks', 'A ruler draws straight lines, a compass draws arcs and transfers lengths, and a protractor measures angles. Construction lines should stay visible as thin arcs and dashes; the final figure is drawn over them.'),
      s('Two fundamental constructions', 'To bisect a segment, draw equal arcs from both endpoints and join the two intersection points: that line is the perpendicular bisector. To bisect an angle, draw an arc across both arms, then equal arcs from those two points; the line from the vertex through their intersection bisects the angle.'),
      s('Constructing triangles', 'A triangle is fixed by SSS, SAS or ASA. Draw the given side first, then use compass arcs for the remaining lengths, or construct the given angle and mark the second side. Check that the triangle inequality holds before starting.'),
    ],
    symmetry: [
      s('Line symmetry', 'A figure has a line of symmetry when reflection in that line maps it onto itself. A square has four; a rectangle has two; a scalene triangle has none.'),
      s('Reflection', 'Reflection in a vertical line x = k sends (x, y) to (2k − x, y); in a horizontal line y = k it sends (x, y) to (x, 2k − y). Distances from the mirror line are preserved, and orientation is reversed.'),
      s('Rotational symmetry', 'A figure has rotational symmetry of order n when it matches itself n times in a full turn, including the final position. The angle of rotation is 360°/n. A square has order 4, not 1, because it matches at 90°, 180°, 270° and 360°.'),
    ],
    'solids-views': [
      s('Faces, edges, vertices', 'A face is a flat surface, an edge is a line where two faces meet, and a vertex is a corner. A cube has 6 faces, 12 edges and 8 vertices; Euler’s relation V − E + F = 2 holds for it.'),
      s('Nets', 'A net is a flat pattern that folds into a solid. A cube has eleven distinct nets, all made of six squares in different arrangements. The net’s area equals the surface area of the solid.'),
      s('Views', 'The front view looks along one horizontal direction, the side view along a perpendicular one, and the top view from above. Each view is a 2D projection and can hide detail that is behind a nearer face.'),
    ],
    polygons: [
      s('The angle sum', 'Split an n-sided polygon into triangles from one vertex: there are n − 2 triangles, so the interior angles sum to (n − 2) × 180°. For a quadrilateral this gives 360°; for a pentagon, 540°.', '(n-2)\\times180^{\\circ}'),
      s('Regular polygons', 'A regular polygon has equal sides and equal angles. Each interior angle is (n − 2)180°/n and each exterior angle is 360°/n. Interior and exterior angles at the same vertex are supplementary.'),
      s('Exterior angles', 'If you walk around a convex polygon, you turn through the exterior angle at each vertex, and the total turn after one circuit is 360°. That is why the exterior angles always sum to 360°.'),
    ],
    circles: [
      s('Parts of a circle', 'The centre is the fixed point, the radius joins it to any point on the circle, and the diameter passes through the centre with both endpoints on the circle, so d = 2r. A chord joins two points on the circle; the diameter is the longest chord.'),
      s('Circumference', 'The circumference is the distance around the circle: C = πd = 2πr. Every circle has the same ratio of circumference to diameter, namely π ≈ 3.14159.', 'C=2\\pi r'),
      s('Drawing a circle', 'A compass set to radius r draws a circle of radius r. Every point on it is exactly r from the centre, which is why arcs from two centres locate points equidistant from both.'),
    ],
  },
};

/* -------------------------------- Mensuration ------------------------------ */

const MENSURATION: Content = {
  focus: {
    perimeter:
      'The perimeter is the total length of the boundary. It is measured in units of length, and for a circle the same idea is called the circumference.',
    area:
      'Area measures the amount of surface a shape covers, counted in square units. A square centimetre is the area of a 1 cm by 1 cm square.',
    'volume-surface':
      'Volume measures the space inside a solid in cubic units, while surface area measures the total area of its faces in square units.',
  },
  sections: {
    perimeter: [
      s('Perimeter formulas', 'Add every side. A square has four equal sides, so P = 4a. A rectangle has two lengths and two breadths, so P = 2(l + b). A regular polygon with n sides of length a has P = na.', 'P_{\\text{rect}}=2(l+b)'),
      s('Circles', 'The circumference is C = 2πr or πd. Use 22/7 for quick work, or 3.14 as the question instructs, and keep the units as a length.', 'C=2\\pi r=\\pi d'),
      s('Composite figures and units', 'For a composite boundary, add the lengths that are actually on the outside — internal edges are not part of the perimeter. Convert every dimension to the same unit first: 1 m = 100 cm.'),
    ],
    area: [
      s('Rectangles, squares and triangles', 'A rectangle has area l × b; a square has area a². A triangle is half of a rectangle with the same base and perpendicular height, so A = ½bh. The height must be perpendicular to the chosen base.', 'A_{\\triangle}=\\tfrac12 bh'),
      s('Parallelograms and circles', 'A parallelogram has area b × h, where h is the perpendicular distance between the parallel sides, not the sloping side. A circle has area πr².', 'A=\\pi r^2'),
      s('Composite figures and units', 'Split a composite figure into rectangles, triangles and circles, add or subtract the parts. Areas use square units: 1 cm² = 100 mm², 1 m² = 10 000 cm². Never mix centimetres and metres inside one calculation.'),
    ],
    'volume-surface': [
      s('Volume', 'For a cube of edge a, V = a³. For a cuboid, V = lbh. Volume is measured in cubic units, so a 2 cm cube has volume 8 cm³, not 8 cm.'),
      s('Surface area', 'A cube has six equal square faces, so TSA = 6a². A cuboid has two faces of each of the three sizes, so TSA = 2(lb + bh + hl). Lateral surface area omits the top and bottom.'),
      s('Applications', 'Painting, wrapping and plating use surface area; filling, capacity and displacement use volume. Capacity in litres relates to volume: 1000 cm³ = 1 litre.'),
    ],
  },
};

/* ----------------------------------- Data ---------------------------------- */

const DATA: Content = {
  focus: {
    statistics:
      'Data is a collection of observations. Organised in a frequency table and shown in a graph, it becomes something you can read and reason about.',
    probability:
      'Probability compares the number of favourable outcomes with the number of possible outcomes. It puts a number between 0 and 1 on how likely an event is.',
  },
  sections: {
    statistics: [
      s('Collecting and organising', 'Data may be primary (you collect it) or secondary (someone else did). Tally marks group observations in fives, and a frequency table records how often each value occurs.'),
      s('Representing', 'A pictograph uses identical symbols with a key, a bar graph uses bars of equal width with a uniform scale, and a double bar graph compares two data sets side by side. The scale must start at zero and stay uniform, or the graph will mislead.'),
      s('Averages', 'Mean = sum ÷ number of observations. Median is the middle value after sorting (the mean of the two middle values when n is even). Mode is the most frequent value; data may have no mode or several modes.', '\\bar{x}=\\frac{\\sum x}{n}'),
    ],
    probability: [
      s('Experiments and outcomes', 'A random experiment has outcomes you cannot predict with certainty. The sample space is the set of all possible outcomes; an event is a subset of it. A certain event has probability 1, an impossible event has probability 0.'),
      s('Theoretical probability', 'When outcomes are equally likely, P(E) = favourable outcomes ÷ total outcomes. A fair coin gives P(Heads) = 1/2; a fair die gives P(4) = 1/6.', 'P(E)=\\frac{\\text{favourable}}{\\text{total}}'),
      s('Experimental probability', 'Relative frequency = times the event occurred ÷ number of trials. It estimates the probability and gets closer as trials increase, but a short run can differ considerably from the theoretical value.'),
    ],
  },
};

function Lab({ topicId }: { topicId: string }) {
  switch (topicId) {
    case 'integers': return <IntegersLab />;
    case 'fractions': return <FractionsLab />;
    case 'decimals': return <DecimalsLab />;
    case 'rationals': return <RationalsLab />;
    case 'powers': return <PowersLab />;
    case 'sets': return <SetsLab />;
    case 'ratio': return <RatioLab />;
    case 'unitary': return <UnitaryLab />;
    case 'percentage': return <PercentageLab />;
    case 'profit-loss': return <ShopLab />;
    case 'simple-interest': return <InterestLab />;
    case 'speed-time': return <JourneyLab />;
    case 'expressions': return <TilesLab />;
    case 'equations': return <BalanceLab />;
    case 'inequalities': return <InequalityLab />;
    case 'lines-angles': return <AnglesLab />;
    case 'triangles': return <TrianglesLab />;
    case 'pythagoras': return <PythagorasLab />;
    case 'congruence': return <CongruenceLab />;
    case 'construction': return <ConstructionLab />;
    case 'symmetry': return <SymmetryLab />;
    case 'solids-views': return <SolidsLab />;
    case 'polygons': return <PolygonsLab />;
    case 'circles': return <CirclesLab />;
    case 'perimeter': return <PerimeterLab />;
    case 'area': return <AreaLab />;
    case 'volume-surface': return <SolidMeasureLab />;
    case 'statistics': return <DataLab />;
    case 'probability': return <ProbabilityLab />;
    default: return null;
  }
}

/** Six Class 7 modules. Class 8 lessons stay in the existing registry. */
export const CLASS7_LESSONS: Partial<Record<ModuleId, ModuleLesson>> = {
  ns: { focus: NUMBER.focus, sections: [], topicSections: NUMBER.sections, Lab },
  cm: { focus: COMMERCIAL.focus, sections: [], topicSections: COMMERCIAL.sections, Lab },
  alg7: { focus: ALGEBRA.focus, sections: [], topicSections: ALGEBRA.sections, Lab },
  geo7: { focus: GEOMETRY.focus, sections: [], topicSections: GEOMETRY.sections, Lab },
  men7: { focus: MENSURATION.focus, sections: [], topicSections: MENSURATION.sections, Lab },
  data7: { focus: DATA.focus, sections: [], topicSections: DATA.sections, Lab },
};

export const CLASS7_LAB_TOPICS: Record<ModuleId, string[]> = {
  ns: ['integers', 'fractions', 'decimals', 'rationals', 'powers', 'sets'],
  cm: ['ratio', 'unitary', 'percentage', 'profit-loss', 'simple-interest', 'speed-time'],
  alg7: ['expressions', 'equations', 'inequalities'],
  geo7: ['lines-angles', 'triangles', 'pythagoras', 'congruence', 'construction', 'symmetry', 'solids-views', 'polygons', 'circles'],
  men7: ['perimeter', 'area', 'volume-surface'],
  data7: ['statistics', 'probability'],
  rational: [],
  linear: [],
  quadrilaterals: [],
  algebra: [],
  mensuration: [],
  exponents: [],
};
