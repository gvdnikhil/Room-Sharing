// These bugs were in the generated CSS, so the real stylesheet is compiled and checked.
import { expect, test } from 'vitest';
import { render, screen } from '@testing-library/react';
import { compile } from 'tailwindcss';
import tailwindCss from 'tailwindcss/index.css?raw';
import indexCss from './index.css?raw';
import ItemCard from './components/ItemCard';

const buildCss = async (classNames: string[]) => {
    const { build } = await compile(indexCss, {
        loadStylesheet: async (path, base) => ({ path, base, content: tailwindCss }),
    });
    return build(classNames);
};

test('dark styles follow the theme button, not the device setting', async () => {
    const css = await buildCss(['dark:bg-slate-900']);
    expect(css).toContain(':where(.dark, .dark *)');
    expect(css).not.toContain('prefers-color-scheme');
});

test('the delete button is only hidden for people with a mouse', async () => {
    const item = {
        id: 'i1', room_id: 'r1', name: 'Eggs', total_quantity: 30, remaining_quantity: 3,
        unit: 'pieces', created_by: 'u1', created_at: '2026-01-01T00:00:00Z',
    };
    render(<ItemCard item={item} onConsume={() => {}} onRefill={() => {}} onDelete={() => {}} onClick={() => {}} />);
    const classNames = [...screen.getByRole('button', { name: 'Delete Eggs' }).classList];

    const css = await buildCss(classNames);
    const hidingRules = css.split('\n  .').filter((rule) => rule.includes('opacity: 0%'));
    expect(hidingRules).toHaveLength(1);
    expect(hidingRules[0]).toContain('@media (pointer: fine)');
});
