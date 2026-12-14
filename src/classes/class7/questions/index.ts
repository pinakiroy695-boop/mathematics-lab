import type { Generator } from '../../../practice/generators';
import number from './number';
import commercial from './commercial';
import algebra from './algebra';
import geometry from './geometry';
import mensuration from './mensuration';
import data from './data';

/** Every Class 7 topic has at least one deterministic generator. */
export const CLASS7_GENERATORS: Record<string, Record<string, Generator>> = {
  ns: number,
  cm: commercial,
  alg7: algebra,
  geo7: geometry,
  men7: mensuration,
  data7: data,
};

export const CLASS7_GENERATOR_TOPIC_COUNT = Object.values(CLASS7_GENERATORS).reduce(
  (sum, module) => sum + Object.keys(module).length,
  0,
);
