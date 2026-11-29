import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import App from '../App';

const fixtures: Record<string, unknown> = {
  '/auth/me': { id: 1, name: 'Owner', email: 'owner@example.com', role: 'owner', active: true },
  '/dashboard': { today: '2026-11-29', products: [], ingredients: [], due_orders: [], packets_today: '0' },
  '/products': [], '/ingredients': [], '/orders': [], '/batches': [],
  '/receipts': [], '/movements': [], '/lots': [], '/users': [],
};

describe('first-time factory setup', () => {
  it('guides an owner from empty ingredients to a packet draft', async () => {
    vi.stubGlobal('fetch', vi.fn(async (input: string) => {
      const data = fixtures[input.replace(/^\/api/, '')];
      if (data === undefined) throw new Error(`Unexpected API request: ${input}`);
      return new Response(JSON.stringify(data), { status: 200, headers: { 'content-type': 'application/json' } });
    }));

    render(<App />);
    await screen.findByRole('heading', { name: 'Today at the factory' });
    const sidebar = document.querySelector('.sidebar')!;
    fireEvent.click(within(sidebar as HTMLElement).getByRole('button', { name: 'Ingredients' }));
    expect(screen.getByText('Add an ingredient to begin receiving supplies.')).toBeInTheDocument();
    fireEvent.click(document.querySelector('.page-action button')!);
    expect(screen.getByRole('dialog', { name: 'Add ingredient' })).toBeInTheDocument();
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Close' }));

    fireEvent.click(within(sidebar as HTMLElement).getByRole('button', { name: 'Packet catalog' }));
    fireEvent.click(document.querySelector('.page-action button')!);
    const draft = screen.getByRole('dialog', { name: 'Add packet variant' });
    expect(within(draft).getByText(/Save this packet as an inactive draft/)).toBeInTheDocument();
    expect(within(draft).getByRole('option', { name: 'Active' })).toBeDisabled();
    expect(within(draft).getByRole('button', { name: 'Add draft packet' })).toBeInTheDocument();
  });
});
