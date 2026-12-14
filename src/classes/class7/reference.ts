import type { CommonMistake, FormulaEntry } from '../../types';

/** Class 7 formula and concept reference. */
export const CLASS7_FORMULAS: FormulaEntry[] = [
  // Number system
  { id: 'c7-int-sign', moduleId: 'ns', title: 'Multiplying and dividing integers', latex: '(-)(-)=+,\\quad (+)(-)=-', note: 'The same signs give a positive result; different signs give a negative result.', tags: ['integers', 'signs'] },
  { id: 'c7-int-sub', moduleId: 'ns', title: 'Subtracting an integer', latex: 'a - b = a + (-b)', note: 'Subtraction is addition of the opposite.', tags: ['integers'] },
  { id: 'c7-frac-add', moduleId: 'ns', title: 'Adding fractions', latex: '\\frac{a}{b}+\\frac{c}{d}=\\frac{ad+bc}{bd}', note: 'Use the LCM of the denominators to keep the numbers small.', tags: ['fractions'] },
  { id: 'c7-frac-div', moduleId: 'ns', title: 'Dividing by a fraction', latex: '\\frac{a}{b}\\div\\frac{c}{d}=\\frac{a}{b}\\times\\frac{d}{c}', note: 'Multiply by the reciprocal; c must not be zero.', tags: ['fractions'] },
  { id: 'c7-dec-pow10', moduleId: 'ns', title: 'Multiplying by a power of ten', latex: 'x\\times10^{n}\\ \\text{moves the point } n \\text{ places right}', note: 'Dividing moves the decimal point left instead.', tags: ['decimals'] },
  { id: 'c7-rat-std', moduleId: 'ns', title: 'Standard form of a rational number', latex: '\\frac{p}{q},\\ q>0,\\ \\gcd(p,q)=1', note: 'Move a negative sign to the numerator and reduce.', tags: ['rational'] },
  { id: 'c7-exp-laws', moduleId: 'ns', title: 'Laws of exponents', latex: 'a^m\\cdot a^n=a^{m+n},\\quad a^m\\div a^n=a^{m-n},\\quad (a^m)^n=a^{mn}', note: 'The base must be the same for the first two laws.', tags: ['exponents'] },
  { id: 'c7-exp-one', moduleId: 'ns', title: 'Zero and first powers', latex: 'a^0=1\\ (a\\neq0),\\quad a^1=a', note: 'A power is repeated multiplication; zero copies multiply to 1.', tags: ['exponents'] },
  { id: 'c7-set-card', moduleId: 'ns', title: 'Cardinal number', latex: 'n(A)=\\text{number of distinct elements of } A', note: 'Repeated elements are written once, so they count once.', tags: ['sets'] },

  // Commercial
  { id: 'c7-ratio-simp', moduleId: 'cm', title: 'Simplifying a ratio', latex: 'a:b=\\frac{a}{g}:\\frac{b}{g},\\quad g=\\gcd(a,b)', note: 'Both terms must be in the same unit first.', tags: ['ratio'] },
  { id: 'c7-ratio-share', moduleId: 'cm', title: 'Dividing in a ratio', latex: '\\text{share}=\\frac{\\text{term}}{\\text{sum of terms}}\\times\\text{total}', note: 'Check that the shares add back to the total.', tags: ['ratio'] },
  { id: 'c7-prop', moduleId: 'cm', title: 'Proportion', latex: 'a:b=c:d\\iff ad=bc', note: 'The product of the extremes equals the product of the means.', tags: ['proportion'] },
  { id: 'c7-unitary', moduleId: 'cm', title: 'Unitary method', latex: '\\text{one unit}=\\frac{\\text{total}}{\\text{number of units}}', note: 'Multiply the unit value by the number of units required.', tags: ['unitary'] },
  { id: 'c7-percent', moduleId: 'cm', title: 'Percentage', latex: 'p\\%=\\frac{p}{100},\\quad p\\%\\text{ of }x=\\frac{p}{100}x', note: 'Percentage is a fraction with denominator 100.', tags: ['percentage'] },
  { id: 'c7-percent-change', moduleId: 'cm', title: 'Percentage change', latex: '\\frac{\\text{change}}{\\text{original}}\\times100\\%', note: 'The original value is always the denominator.', tags: ['percentage'] },
  { id: 'c7-profit', moduleId: 'cm', title: 'Profit and loss', latex: '\\text{Profit}=\\text{SP}-\\text{CP},\\quad \\text{Profit}\\%=\\frac{\\text{SP}-\\text{CP}}{\\text{CP}}\\times100', note: 'Loss uses CP − SP, again over CP.', tags: ['profit'] },
  { id: 'c7-discount', moduleId: 'cm', title: 'Discount', latex: '\\text{Discount}=\\text{MP}-\\text{SP},\\quad \\text{Discount}\\%=\\frac{\\text{MP}-\\text{SP}}{\\text{MP}}\\times100', note: 'Discount is a percentage of the marked price.', tags: ['discount'] },
  { id: 'c7-si', moduleId: 'cm', title: 'Simple interest', latex: '\\text{SI}=\\frac{P\\times R\\times T}{100},\\quad A=P+\\text{SI}', note: 'R is the annual rate and T is in years.', tags: ['interest'] },
  { id: 'c7-si-rearrange', moduleId: 'cm', title: 'Rearranging simple interest', latex: 'P=\\frac{100\\,\\text{SI}}{RT},\\quad R=\\frac{100\\,\\text{SI}}{PT},\\quad T=\\frac{100\\,\\text{SI}}{PR}', note: 'No denominator may be zero.', tags: ['interest'] },
  { id: 'c7-speed', moduleId: 'cm', title: 'Speed, distance, time', latex: 'S=\\frac{D}{T},\\quad D=S\\times T,\\quad T=\\frac{D}{S}', note: 'Keep the units consistent before substituting.', tags: ['speed'] },
  { id: 'c7-speed-conv', moduleId: 'cm', title: 'Converting speed units', latex: '1\\ \\text{km/h}=\\frac{5}{18}\\ \\text{m/s},\\quad 1\\ \\text{m/s}=\\frac{18}{5}\\ \\text{km/h}', note: 'Multiply by 5/18 to go from km/h to m/s.', tags: ['speed'] },

  // Algebra
  { id: 'c7-alg-like', moduleId: 'alg7', title: 'Combining like terms', latex: 'ax+bx=(a+b)x', note: 'Only terms with exactly the same variable part can be combined.', tags: ['expressions'] },
  { id: 'c7-alg-sub', moduleId: 'alg7', title: 'Substitution', latex: '3x+2\\ \\text{at}\\ x=4\\ \\Rightarrow\\ 3(4)+2=14', note: 'Use brackets when the value is negative.', tags: ['substitution'] },
  { id: 'c7-eq-balance', moduleId: 'alg7', title: 'Solving an equation', latex: 'ax+b=c\\ \\Rightarrow\\ x=\\frac{c-b}{a},\\ a\\neq0', note: 'Undo the addition first, then the multiplication.', tags: ['equations'] },
  { id: 'c7-eq-verify', moduleId: 'alg7', title: 'Verification', latex: '\\text{LHS}=2x+3,\\ x=4\\Rightarrow 11=\\text{RHS}', note: 'Substitute the solution into the original equation.', tags: ['equations'] },
  { id: 'c7-ineq-flip', moduleId: 'alg7', title: 'Multiplying an inequality by a negative', latex: 'a<b\\Rightarrow -a>-b', note: 'The inequality sign reverses.', tags: ['inequalities'] },
  { id: 'c7-ineq-line', moduleId: 'alg7', title: 'Number-line notation', latex: 'x>3\\ \\text{open circle},\\quad x\\le3\\ \\text{closed circle}', note: 'Shade the side that contains the solutions.', tags: ['inequalities'] },

  // Geometry
  { id: 'c7-angle-pair', moduleId: 'geo7', title: 'Complementary and supplementary', latex: '\\alpha+\\beta=90^{\\circ},\\quad \\alpha+\\beta=180^{\\circ}', note: 'Complementary pairs make a right angle; supplementary pairs make a straight angle.', tags: ['angles'] },
  { id: 'c7-angle-parallel', moduleId: 'geo7', title: 'Parallel lines and a transversal', latex: '\\text{corresponding }=\\ ,\\quad \\text{alternate interior }=\\ ,\\quad \\text{co-interior sum}=180^{\\circ}', note: 'All of these need the two lines to be parallel.', tags: ['parallel'] },
  { id: 'c7-tri-angle', moduleId: 'geo7', title: 'Angle sum of a triangle', latex: '\\angle A+\\angle B+\\angle C=180^{\\circ}', note: 'True for every triangle in the plane.', tags: ['triangles'] },
  { id: 'c7-tri-ext', moduleId: 'geo7', title: 'Exterior angle', latex: '\\text{exterior}=\\text{sum of the two interior opposite angles}', note: 'The exterior angle and its adjacent interior angle add to 180°.', tags: ['triangles'] },
  { id: 'c7-tri-ineq', moduleId: 'geo7', title: 'Triangle inequality', latex: 'a+b>c,\\quad b+c>a,\\quad c+a>b', note: 'If any one fails, the three lengths cannot form a triangle.', tags: ['triangles'] },
  { id: 'c7-pyth', moduleId: 'geo7', title: 'Pythagoras theorem', latex: 'a^2+b^2=c^2', note: 'c is the hypotenuse, opposite the right angle.', tags: ['pythagoras'] },
  { id: 'c7-congr', moduleId: 'geo7', title: 'Congruence criteria', latex: '\\text{SSS},\\ \\text{SAS},\\ \\text{ASA},\\ \\text{RHS}', note: 'AAA fixes the shape but not the size, so it is not a congruence test.', tags: ['congruence'] },
  { id: 'c7-poly-angle', moduleId: 'geo7', title: 'Angle sum of a polygon', latex: '(n-2)\\times180^{\\circ}', note: 'Regular polygons divide this equally between n angles.', tags: ['polygons'] },
  { id: 'c7-circle', moduleId: 'geo7', title: 'Parts of a circle', latex: 'd=2r,\\quad C=2\\pi r', note: 'The radius is half the diameter.', tags: ['circles'] },
  { id: 'c7-rot-order', moduleId: 'geo7', title: 'Order of rotational symmetry', latex: '\\text{angle of rotation}=\\frac{360^{\\circ}}{\\text{order}}', note: 'A square has order 4, so it maps onto itself every 90°.', tags: ['symmetry'] },

  // Mensuration
  { id: 'c7-per-rect', moduleId: 'men7', title: 'Perimeter', latex: 'P_{\\square}=4a,\\quad P_{\\text{rect}}=2(l+b)', note: 'Perimeter is a length, measured in cm, not cm².', tags: ['perimeter'] },
  { id: 'c7-circ', moduleId: 'men7', title: 'Circumference', latex: 'C=2\\pi r=\\pi d', note: 'Use π ≈ 22/7 or 3.14 as the question specifies.', tags: ['circle'] },
  { id: 'c7-area-rect', moduleId: 'men7', title: 'Area of rectangles and triangles', latex: 'A_{\\text{rect}}=lb,\\quad A_{\\triangle}=\\tfrac12 bh', note: 'The height must be perpendicular to the chosen base.', tags: ['area'] },
  { id: 'c7-area-para', moduleId: 'men7', title: 'Area of a parallelogram', latex: 'A=bh', note: 'Use the perpendicular height, not the sloping side.', tags: ['area'] },
  { id: 'c7-area-circle', moduleId: 'men7', title: 'Area of a circle', latex: 'A=\\pi r^2', note: 'Square the radius before multiplying by π.', tags: ['circle'] },
  { id: 'c7-volume', moduleId: 'men7', title: 'Volume and surface area of a cuboid', latex: 'V=lbh,\\quad \\text{TSA}=2(lb+bh+hl)', note: 'Volume is in cubic units.', tags: ['volume'] },

  // Data
  { id: 'c7-mean', moduleId: 'data7', title: 'Mean', latex: '\\bar{x}=\\frac{\\sum x}{n}', note: 'Divide by how many observations, not by how many distinct values.', tags: ['mean'] },
  { id: 'c7-median', moduleId: 'data7', title: 'Median', latex: '\\text{odd: middle value},\\quad \\text{even: mean of the two middle values}', note: 'Sort the data first.', tags: ['median'] },
  { id: 'c7-mode', moduleId: 'data7', title: 'Mode', latex: '\\text{the value with the highest frequency}', note: 'A data set can have no mode or several modes.', tags: ['mode'] },
  { id: 'c7-prob', moduleId: 'data7', title: 'Theoretical probability', latex: 'P(E)=\\frac{\\text{favourable outcomes}}{\\text{total equally likely outcomes}}', note: '0 ≤ P(E) ≤ 1.', tags: ['probability'] },
  { id: 'c7-relfreq', moduleId: 'data7', title: 'Experimental probability', latex: 'P(E)\\approx\\frac{\\text{times E occurred}}{\\text{number of trials}}', note: 'Relative frequency settles down as the number of trials grows.', tags: ['probability'] },
];

export const CLASS7_MISTAKES: CommonMistake[] = [
  { moduleId: 'ns', mistake: 'Writing −7 + 4 = −11.', correction: 'Opposite signs subtract: −7 + 4 = −3, moving 4 steps right from −7.' },
  { moduleId: 'ns', mistake: 'Saying −9 > −4 because 9 > 4.', correction: 'On the number line −9 is further left, so −9 < −4.' },
  { moduleId: 'ns', mistake: 'Adding fractions by adding numerators and denominators: 2/3 + 1/4 = 3/7.', correction: 'Use a common denominator: 8/12 + 3/12 = 11/12.' },
  { moduleId: 'ns', mistake: 'Multiplying by 10 moves the decimal point left.', correction: 'Multiplying by 10 moves the point one place to the right; dividing moves it left.' },
  { moduleId: 'ns', mistake: 'Writing 2³ × 2⁴ = 4⁷.', correction: 'The base does not change: 2³ × 2⁴ = 2⁷.' },
  { moduleId: 'ns', mistake: 'Counting a repeated element twice in n(A).', correction: 'A set lists each element once, so n({a, a, b}) = 2.' },
  { moduleId: 'cm', mistake: 'Comparing the ratio 3 : 4 with 5 : 7 by adding.', correction: 'Compare the fractions 3/4 and 5/7 using a common denominator (21/28 < 20/28).' },
  { moduleId: 'cm', mistake: 'Using the selling price as the base for profit percentage.', correction: 'Profit % and loss % are always calculated on the cost price.' },
  { moduleId: 'cm', mistake: 'Calculating discount on the selling price.', correction: 'Discount is a percentage of the marked price.' },
  { moduleId: 'cm', mistake: 'Using T = 6 months as 6 in SI = PRT/100.', correction: 'Convert to years: 6 months = 1/2 year.' },
  { moduleId: 'cm', mistake: 'Mixing km/h with minutes in D = S × T.', correction: 'Convert time to hours or speed to m/s before substituting.' },
  { moduleId: 'alg7', mistake: 'Combining 3x and 4 to get 7x.', correction: '3x and 4 are unlike terms; the expression stays 3x + 4.' },
  { moduleId: 'alg7', mistake: 'Adding 5 to only one side of an equation.', correction: 'Both sides must receive the same operation.' },
  { moduleId: 'alg7', mistake: 'Multiplying both sides of x > 3 by −1 and keeping >.', correction: 'The sign reverses: −x < −3.' },
  { moduleId: 'geo7', mistake: 'Assuming co-interior angles are equal.', correction: 'Co-interior angles add to 180° when the lines are parallel.' },
  { moduleId: 'geo7', mistake: 'Using the sloping side as the height of a triangle or parallelogram.', correction: 'Height is measured perpendicular to the base.' },
  { moduleId: 'geo7', mistake: 'Declaring triangles congruent from AAA.', correction: 'AAA gives the same shape, not the same size.' },
  { moduleId: 'men7', mistake: 'Reporting area in centimetres.', correction: 'Area is measured in square units, e.g. cm².' },
  { moduleId: 'men7', mistake: 'Using the diameter as r in πr².', correction: 'Halve the diameter first: r = d / 2.' },
  { moduleId: 'data7', mistake: 'Finding the median without sorting.', correction: 'Order the observations, then take the middle.' },
  { moduleId: 'data7', mistake: 'Saying a probability of 0.3 means the event happens 3 times in 10 trials.', correction: 'It is the long-run relative frequency, not a guarantee for ten trials.' },
];
