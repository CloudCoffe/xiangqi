/**
 * Resolution-independent geometry for the 9-file by 10-rank Xiangqi board.
 *
 * Board squares use the canonical core convention from
 * `client/assets/scripts/core/types.ts`: sq = rank * 9 + file, where rank 0 is
 * Black's back rank and rank 9 is Red's back rank. This module deliberately has
 * no Cocos dependency so the coordinate and hit-area contract can be verified
 * in Vitest without an editor installation.
 */

export const BOARD_FILES = 9;
export const BOARD_RANKS = 10;
export const BOARD_SQUARES = BOARD_FILES * BOARD_RANKS;

export interface BoardPoint {
  readonly x: number;
  readonly y: number;
}

export interface BoardSegment {
  readonly kind: 'grid' | 'palace';
  readonly from: BoardPoint;
  readonly to: BoardPoint;
}

export interface BoardLayoutOptions {
  /** Fraction of viewport width reserved for the eight horizontal intervals. */
  readonly widthRatio?: number;
  /** Fraction of viewport height reserved for the nine vertical intervals. */
  readonly heightRatio?: number;
  /** Radius used by nearest-square hit testing, as a fraction of one step. */
  readonly hitRadiusRatio?: number;
}

const DEFAULT_WIDTH_RATIO = 0.9;
const DEFAULT_HEIGHT_RATIO = 0.65;
const DEFAULT_HIT_RADIUS_RATIO = 0.47;

function assertFinitePositive(value: number, label: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${label} must be a finite positive number, got ${String(value)}`);
  }
}

export function squareAt(file: number, rank: number): number {
  if (!Number.isInteger(file) || !Number.isInteger(rank)) {
    throw new Error(`board coordinates must be integers, got file=${String(file)} rank=${String(rank)}`);
  }
  if (file < 0 || file >= BOARD_FILES || rank < 0 || rank >= BOARD_RANKS) {
    throw new Error(`board coordinate out of range: file=${file} rank=${rank}`);
  }
  return rank * BOARD_FILES + file;
}

export function fileOf(square: number): number {
  if (!Number.isInteger(square) || square < 0 || square >= BOARD_SQUARES) {
    throw new Error(`square out of range: ${String(square)}`);
  }
  return square % BOARD_FILES;
}

export function rankOf(square: number): number {
  if (!Number.isInteger(square) || square < 0 || square >= BOARD_SQUARES) {
    throw new Error(`square out of range: ${String(square)}`);
  }
  return Math.floor(square / BOARD_FILES);
}

function roundCoordinate(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

/**
 * Pure screen-space mapper for one responsive board instance.
 *
 * Coordinates are local to a board root whose anchor is (0.5, 0.5). They are
 * therefore centered around (0, 0), with positive y pointing up as in Cocos UI.
 */
export class BoardLayout {
  readonly viewportWidth: number;
  readonly viewportHeight: number;
  readonly step: number;
  readonly width: number;
  readonly height: number;
  readonly hitRadius: number;
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;

  constructor(width: number, height: number, options: BoardLayoutOptions = {}) {
    assertFinitePositive(width, 'viewport width');
    assertFinitePositive(height, 'viewport height');

    const widthRatio = options.widthRatio ?? DEFAULT_WIDTH_RATIO;
    const heightRatio = options.heightRatio ?? DEFAULT_HEIGHT_RATIO;
    const hitRadiusRatio = options.hitRadiusRatio ?? DEFAULT_HIT_RADIUS_RATIO;
    assertFinitePositive(widthRatio, 'width ratio');
    assertFinitePositive(heightRatio, 'height ratio');
    assertFinitePositive(hitRadiusRatio, 'hit radius ratio');
    if (hitRadiusRatio > 0.5) {
      throw new Error(`hit radius ratio must be <= 0.5, got ${hitRadiusRatio}`);
    }

    this.viewportWidth = width;
    this.viewportHeight = height;
    this.step = Math.min(
      (width * widthRatio) / (BOARD_FILES - 1),
      (height * heightRatio) / (BOARD_RANKS - 1),
    );
    this.width = this.step * (BOARD_FILES - 1);
    this.height = this.step * (BOARD_RANKS - 1);
    this.hitRadius = this.step * hitRadiusRatio;
    this.minX = -this.width / 2;
    this.maxX = this.width / 2;
    this.minY = -this.height / 2;
    this.maxY = this.height / 2;
  }

  /**
   * Map a canonical square to the exact center of its rendered hit area.
   * Flipping reverses ranks and files so Black can play from the bottom.
   */
  pointForSquare(square: number, flipped = false): BoardPoint {
    const file = fileOf(square);
    const rank = rankOf(square);
    const displayFile = flipped ? BOARD_FILES - 1 - file : file;
    const displayRow = flipped ? rank : BOARD_RANKS - 1 - rank;
    return {
      x: roundCoordinate(this.minX + displayFile * this.step),
      y: roundCoordinate(this.minY + displayRow * this.step),
    };
  }

  /**
   * Snap a local touch point to the nearest square. A miss beyond the configured
   * hit radius returns null rather than selecting an unrelated intersection.
   */
  nearestSquare(point: BoardPoint, flipped = false, hitRadius = this.hitRadius): number | null {
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
      return null;
    }
    if (!Number.isFinite(hitRadius) || hitRadius < 0 || hitRadius > this.step / 2) {
      return null;
    }

    const displayFile = Math.round((point.x - this.minX) / this.step);
    const displayRow = Math.round((point.y - this.minY) / this.step);
    if (
      displayFile < 0 ||
      displayFile >= BOARD_FILES ||
      displayRow < 0 ||
      displayRow >= BOARD_RANKS
    ) {
      return null;
    }

    const centerX = this.minX + displayFile * this.step;
    const centerY = this.minY + displayRow * this.step;
    if (Math.hypot(point.x - centerX, point.y - centerY) > hitRadius) {
      return null;
    }

    const file = flipped ? BOARD_FILES - 1 - displayFile : displayFile;
    const rank = flipped ? displayRow : BOARD_RANKS - 1 - displayRow;
    return squareAt(file, rank);
  }

  /** All ten horizontal lines plus split vertical lines that leave the river open. */
  gridSegments(flipped = false): BoardSegment[] {
    const segments: BoardSegment[] = [];
    const left = this.pointForSquare(squareAt(0, BOARD_RANKS - 1), flipped);
    const right = this.pointForSquare(squareAt(BOARD_FILES - 1, BOARD_RANKS - 1), flipped);
    const bottom = this.pointForSquare(squareAt(0, BOARD_RANKS - 1), flipped);
    const top = this.pointForSquare(squareAt(0, 0), flipped);

    const horizontalMin = Math.min(left.x, right.x);
    const horizontalMax = Math.max(left.x, right.x);
    for (let rank = 0; rank < BOARD_RANKS; rank += 1) {
      const point = this.pointForSquare(squareAt(0, rank), flipped);
      segments.push({
        kind: 'grid',
        from: { x: horizontalMin, y: point.y },
        to: { x: horizontalMax, y: point.y },
      });
    }

    const verticalMin = Math.min(bottom.y, top.y);
    const verticalMax = Math.max(bottom.y, top.y);
    for (let file = 0; file < BOARD_FILES; file += 1) {
      const x = this.pointForSquare(squareAt(file, 0), flipped).x;
      if (file === 0 || file === BOARD_FILES - 1) {
        segments.push({
          kind: 'grid',
          from: { x, y: verticalMin },
          to: { x, y: verticalMax },
        });
      } else {
        const bankA = this.pointForSquare(squareAt(file, 5), flipped).y;
        const bankB = this.pointForSquare(squareAt(file, 4), flipped).y;
        const gapMin = Math.min(bankA, bankB);
        const gapMax = Math.max(bankA, bankB);
        segments.push({
          kind: 'grid',
          from: { x, y: verticalMin },
          to: { x, y: gapMin },
        });
        segments.push({
          kind: 'grid',
          from: { x, y: gapMax },
          to: { x, y: verticalMax },
        });
      }
    }
    return segments;
  }

  /** Four diagonal palace connections (two per palace). */
  palaceSegments(flipped = false): BoardSegment[] {
    const lines: BoardSegment[] = [];
    for (const palaceTopRank of [0, 7]) {
      lines.push({
        kind: 'palace',
        from: this.pointForSquare(squareAt(3, palaceTopRank), flipped),
        to: this.pointForSquare(squareAt(5, palaceTopRank + 2), flipped),
      });
      lines.push({
        kind: 'palace',
        from: this.pointForSquare(squareAt(5, palaceTopRank), flipped),
        to: this.pointForSquare(squareAt(3, palaceTopRank + 2), flipped),
      });
    }
    return lines;
  }

  riverCenterY(): number {
    return roundCoordinate(this.minY + 4.5 * this.step);
  }

  riverLabelPoints(flipped = false): readonly [BoardPoint, BoardPoint] {
    const y = this.riverCenterY();
    const direction = flipped ? -1 : 1;
    return [
      { x: roundCoordinate(direction * -this.step * 1.65), y },
      { x: roundCoordinate(direction * this.step * 1.65), y },
    ];
  }
}

/**
 * Self-check used by both tests and runtime diagnostics. The maximum error for
 * all 90 canonical points must remain exactly zero after layout and flip.
 */
export function maxHitAreaCenterError(layout: BoardLayout, flipped = false): number {
  let maximum = 0;
  for (let square = 0; square < BOARD_SQUARES; square += 1) {
    const point = layout.pointForSquare(square, flipped);
    const hit = layout.nearestSquare(point, flipped);
    if (hit !== square) {
      return Number.POSITIVE_INFINITY;
    }
    const center = layout.pointForSquare(square, flipped);
    maximum = Math.max(maximum, Math.hypot(point.x - center.x, point.y - center.y));
  }
  return maximum;
}