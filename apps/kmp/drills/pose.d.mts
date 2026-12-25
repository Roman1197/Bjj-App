// Types for pose.mjs, so TypeScript callers (the admin site's drill editor) can use the model.
export type Point = [number, number];
export type Limb = [number, number] | { to: Point; bend?: 1 | -1 };

/** A figure as written in drills.json: any field may be missing until merged with a base. */
export interface FigureInput {
  hip?: Point;
  torso?: number;
  neck?: Point;
  head?: number;
  armN?: Limb;
  armF?: Limb;
  legN?: Limb;
  legF?: Limb;
}

/** A figure after solving: plain angles only. */
export interface Figure {
  hip: Point;
  torso: number;
  head: number;
  armN: [number, number];
  armF: [number, number];
  legN: [number, number];
  legF: [number, number];
}

export interface Joints {
  hip: Point;
  neck: Point;
  head: Point;
  armN: Point[];
  armF: Point[];
  legN: Point[];
  legF: Point[];
}

export interface ResolvedPose {
  a: Figure;
  /** Null in a solo drill: an exercise done alone. */
  b: Figure | null;
  front: 'a' | 'b';
}

export interface StepInput {
  from?: string;
  caption?: string;
  front?: 'a' | 'b';
  a?: FigureInput;
  b?: FigureInput;
  arrows?: Array<[number, number, number, number]>;
}

export const BONES: {
  torso: number;
  neck: number;
  head: number;
  upperArm: number;
  forearm: number;
  thigh: number;
  shin: number;
};
export const MAT: number;
export function joints(p: Figure): Joints;
export function reach(
  origin: Point,
  to: Point,
  l1: number,
  l2: number,
  bend: number,
): [number, number];
export function solve(p: FigureInput): Figure;
export function merge(base: FigureInput, over?: FigureInput): FigureInput;
export function resolveStep(
  library: Record<string, { front?: 'a' | 'b'; a: FigureInput; b: FigureInput }>,
  step: StepInput,
): ResolvedPose;
export function validatePose(p: Figure, where: string): string[];
export function extent(p: Figure): Point[];
export function frameFor(
  poses: ResolvedPose[],
  aspect?: number,
  pad?: number,
): [number, number, number, number];
