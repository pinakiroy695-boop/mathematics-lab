/** Every experiment view receives the class-scoped completion record. */
export interface ExperimentViewProps {
  completed: boolean;
  onComplete: () => void;
}
