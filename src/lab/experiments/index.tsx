import type { ComponentType } from 'react';
import type { ExperimentViewProps } from './types';
import {
  DecimalPlaceValue,
  FractionLaboratory,
  NumberLineExplorer,
  PercentageVisualiser,
  RatioProportion,
} from './class7-number';
import {
  AlgebraBalance,
  DataHandling,
  GeometryAngles,
  PerimeterArea,
  TriangleExplorer,
} from './class7-more';
import {
  ExpressionBuilder,
  FactorisationLaboratory,
  IdentityVisualiser,
  LinearEquationSolver,
  RationalNumberExplorer,
} from './class8-algebra';
import {
  ComparingQuantities,
  ExponentsExplorer,
  MensurationVisualiser,
  QuadrilateralExplorer,
} from './class8-more';

export const EXPERIMENT_VIEWS: Record<string, ComponentType<ExperimentViewProps>> = {
  'number-line-explorer': NumberLineExplorer,
  'fraction-laboratory': FractionLaboratory,
  'decimal-place-value': DecimalPlaceValue,
  'ratio-proportion': RatioProportion,
  'percentage-visualiser': PercentageVisualiser,
  'algebra-balance': AlgebraBalance,
  'geometry-angles': GeometryAngles,
  'triangle-explorer': TriangleExplorer,
  'perimeter-area': PerimeterArea,
  'data-handling': DataHandling,
  'rational-number-explorer': RationalNumberExplorer,
  'linear-equation-solver': LinearEquationSolver,
  'expression-builder': ExpressionBuilder,
  'identity-visualiser': IdentityVisualiser,
  'factorisation-laboratory': FactorisationLaboratory,
  'quadrilateral-explorer': QuadrilateralExplorer,
  'mensuration-visualiser': MensurationVisualiser,
  'exponents-explorer': ExponentsExplorer,
  'comparing-quantities': ComparingQuantities,
};
