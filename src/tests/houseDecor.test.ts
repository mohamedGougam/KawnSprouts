import { describe, expect, it } from 'vitest';
import { ADAM_HOUSE_SCENE } from '../config/interiorSceneConfig';
import { HOUSE_THEMES, getHouseTheme } from '../config/houseThemes';
import { buildHouseInteriorProps } from '../services/houseDecorService';

const baseProps = ADAM_HOUSE_SCENE.props.filter((p) => p.type !== 'window');

describe('buildHouseInteriorProps', () => {
  it('keeps the room fully furnished without cottage purchases', () => {
    const props = buildHouseInteriorProps(baseProps, []);
    expect(props.some((p) => p.id === 'rug')).toBe(true);
    expect(props.some((p) => p.id === 'shelf')).toBe(true);
    expect(props.some((p) => p.id === 'sofa')).toBe(true);
    expect(props.some((p) => p.id === 'chair')).toBe(true);
  });

  it('adds a visible second chair when extra-chair is owned', () => {
    const props = buildHouseInteriorProps(baseProps, ['extra-chair']);
    const ownedChair = props.find((p) => p.id === 'owned-chair-0');
    expect(ownedChair).toMatchObject({ type: 'chair' });
  });

  it('adds a table-top bear when wooden-toy is owned', () => {
    const props = buildHouseInteriorProps(baseProps, ['wooden-toy']);
    const toy = props.find((p) => p.id === 'owned-toy');
    expect(toy).toMatchObject({ type: 'teddy' });
  });

  it('shows chair and bear together after both purchases', () => {
    const props = buildHouseInteriorProps(baseProps, ['extra-chair', 'wooden-toy']);
    expect(props.some((p) => p.id === 'owned-chair-0')).toBe(true);
    expect(props.some((p) => p.id === 'owned-toy')).toBe(true);
  });
});

describe('house themes', () => {
  it('defines four pastel theme palettes', () => {
    expect(Object.keys(HOUSE_THEMES)).toEqual([
      'cozy-mint',
      'berry-pink',
      'moon-lavender',
      'sunny-meadow',
    ]);
  });

  it('assigns Adam Cozy Mint and Lina Berry Pink', () => {
    expect(getHouseTheme('house-adam').id).toBe('cozy-mint');
    expect(getHouseTheme('house-lina').id).toBe('berry-pink');
    expect(getHouseTheme('house-noor').id).toBe('moon-lavender');
    expect(getHouseTheme('house-sami').id).toBe('sunny-meadow');
  });
});
