import { describe, expect, it } from 'vitest';
import {
  BOARD_SQUARES,
  BoardLayout,
  maxHitAreaCenterError,
} from '../assets/scripts/ui/board/BoardGeometry';

describe('F1 responsive board geometry', () => {
  it.each([
    [640, 1136],
    [1080, 1920],
  ])('maps all 90 points with zero hit-area error at %ix%i', (width, height) => {
    const layout = new BoardLayout(width, height);

    const segments = layout.gridSegments();
    expect(segments).toHaveLength(26);
    expect(layout.palaceSegments()).toHaveLength(4);
    expect(maxHitAreaCenterError(layout, false)).toBe(0);
    expect(maxHitAreaCenterError(layout, true)).toBe(0);

    const mapped = new Set<number>();
    for (let square = 0; square < BOARD_SQUARES; square += 1) {
      const point = layout.pointForSquare(square);
      const snapped = layout.nearestSquare(point);
      expect(snapped).toBe(square);
      mapped.add(snapped as number);
    }
    expect(mapped.size).toBe(90);
    expect(layout.nearestSquare(layout.pointForSquare(72, true), true)).toBe(72);

    for (const flipped of [false, true]) {
      const oriented = layout.gridSegments(flipped);
      expect(oriented).toHaveLength(26);
      const innerVerticals = oriented.filter(
        (segment) =>
          segment.from.x === segment.to.x &&
          Math.abs(segment.to.y - segment.from.y) < layout.height - 0.001,
      );
      expect(innerVerticals).toHaveLength(14);
      for (let index = 0; index < innerVerticals.length; index += 2) {
        const first = innerVerticals[index];
        const second = innerVerticals[index + 1];
        const firstLow = Math.min(first.from.y, first.to.y);
        const firstHigh = Math.max(first.from.y, first.to.y);
        const secondLow = Math.min(second.from.y, second.to.y);
        const secondHigh = Math.max(second.from.y, second.to.y);
        expect(firstHigh).toBeLessThanOrEqual(secondLow);
        expect(secondLow - firstHigh).toBeCloseTo(layout.step, 10);
        expect(firstLow).toBeCloseTo(layout.minY, 10);
        expect(secondHigh).toBeCloseTo(layout.maxY, 10);
      }
    }
  });

  it('keeps exact centers when a touch lands inside each point hit radius', () => {
    const layout = new BoardLayout(640, 1136);
    const jitter = layout.step * 0.2;
    for (let square = 0; square < BOARD_SQUARES; square += 1) {
      const point = layout.pointForSquare(square);
      expect(layout.nearestSquare({ x: point.x + jitter, y: point.y - jitter })).toBe(square);
    }
  });

  it('mirrors files and ranks when flipped', () => {
    const layout = new BoardLayout(1080, 1920);

    expect(layout.pointForSquare(0, true)).toEqual(layout.pointForSquare(89, false));
    expect(layout.pointForSquare(89, true)).toEqual(layout.pointForSquare(0, false));
    expect(layout.nearestSquare(layout.pointForSquare(72, true), true)).toBe(72);
  });

  it('rejects touches between hit areas and outside the board', () => {
    const layout = new BoardLayout(640, 1136);
    const center = layout.pointForSquare(40);

    expect(layout.nearestSquare({ x: center.x + layout.step, y: center.y })).not.toBe(40);
    expect(layout.nearestSquare({ x: layout.maxX + layout.step * 2, y: 0 })).toBeNull();
  });
});