export interface GameProps {
  score: number;
  /** An answer: the points it earned, or 0 for one to try again. */
  onAnswer(points: number): void;
}
