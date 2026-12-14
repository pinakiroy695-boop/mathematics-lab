import { CSSProperties, HTMLAttributes, ReactElement } from 'react';

export interface LetterGlitchProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Up to 8 colours used by glitching letters. */
  glitchColors?: string[];
  /** Colour of letters at rest. */
  baseColor?: string;
  characters?: string;
  fontFamily?: string;
  fontSize?: number;
  spacing?: number;
  density?: number;
  baseOpacity?: number;
  glitchAmount?: number;
  speed?: number;
  smooth?: boolean;
  interactive?: boolean;
  cursorRadius?: number;
  clickEffect?: 'tear' | 'burst' | 'none';
  flow?: number;
  edgeFade?: number;
  centerFade?: number;
  intro?: boolean;
  lightMode?: boolean;
  backgroundColor?: string;
  dpr?: number;
  className?: string;
  style?: CSSProperties;
}

declare function LetterGlitch(props: LetterGlitchProps): ReactElement;

export default LetterGlitch;
