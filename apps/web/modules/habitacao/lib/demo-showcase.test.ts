import { describe, expect, it } from 'vitest';
import { DEMO_SHOWCASE, withDemoShowcase } from './demo-showcase';
import type { HousingPropertyRow } from '../services/housing-client';

function realRow(n: number): HousingPropertyRow {
  return {
    id: `real-${n}`,
    code: `KTK-REAL-000${n}`,
    title: `Casa real ${n}`,
    property_type: 'apartment',
    purpose: 'rent',
    province: 'Luanda',
    city: 'Luanda',
    address_line: null,
    status: 'active',
    notes: null,
    price_aoa: 100000,
    bedrooms: 2,
    cover_image_url: null,
    is_demo: false,
    created_at: '2026-12-01T00:00:00.000Z',
  };
}

describe('demo showcase', () => {
  it('keeps at most five demos and puts real listings first', () => {
    const mixed = withDemoShowcase([realRow(1), realRow(2)], [], []);
    expect(mixed).toHaveLength(5);
    expect(mixed[0]?.is_demo).toBe(false);
    expect(mixed[1]?.is_demo).toBe(false);
    expect(mixed.filter((row) => row.is_demo)).toHaveLength(3);
    expect(DEMO_SHOWCASE).toHaveLength(5);
  });

  it('removes demos from the main list when real supply is enough', () => {
    const real = [1, 2, 3, 4, 5].map(realRow);
    const mixed = withDemoShowcase(real, DEMO_SHOWCASE, []);
    expect(mixed).toHaveLength(5);
    expect(mixed.every((row) => !row.is_demo)).toBe(true);
  });
});
