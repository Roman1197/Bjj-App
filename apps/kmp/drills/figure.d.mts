// Types for figure.mjs, so TypeScript callers (the admin site's drill editor) can draw the people.
import type { Figure, Point, ResolvedPose } from './pose.mjs';

/** One flat shape: a filled polygon, maybe outlined, or (open) just a line. */
export interface Shape {
  pts: Point[];
  fill: string | null;
  edge?: string;
  width?: number;
  open?: boolean;
}

export const SCENE: { wall: string; mat: string; matTop: string; shadow: string; arrow: string };

/** 1 when the chest is on the right of the hip-to-neck line seen pointing up, -1 when on the left. */
export function facing(p: Figure): 1 | -1;

/** The limbs whose knee or elbow points backward for the way the figure faces. */
export function bentWrong(p: Figure): string[];

/** Both people, back to front, as the app draws them. */
export function sceneShapes(pose: ResolvedPose): Shape[];

/** Shapes as SVG path elements. */
export function svgShapes(shapes: Shape[]): string;
