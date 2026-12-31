import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import api from './services/api';
import { useAuthStore } from './store/authStore';
import { useRoomStore } from './store/roomStore';

vi.mock('./services/api', () => ({
    default: { get: vi.fn(async () => ({ data: [] })), post: vi.fn(async () => ({ data: {} })) },
}));

const user = { id: 'u1', name: 'Asha', email: 'asha@example.com', created_at: '2026-01-01T00:00:00Z' };
const room = { id: 'r1', name: 'Test Flat', invite_code: 'abc', created_at: '2026-01-01T00:00:00Z', members: [] };

const openApp = (path: string) => {
    window.history.pushState({}, '', path);
    render(<App />);
    return within(screen.getByRole('navigation', { name: 'Main' }));
};

beforeEach(() => {
    useAuthStore.setState({ user, token: 't', isAuthenticated: true });
    useRoomStore.setState({ currentRoom: room, isLoggingChore: false });
});

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

test('the bottom bar opens every page and marks the current one', async () => {
    const bar = openApp('/dashboard');

    await userEvent.click(bar.getByRole('link', { name: 'Activity' }));
    expect(screen.getByRole('heading', { name: 'Activity Feed' })).toBeTruthy();
    expect(bar.getByRole('link', { name: 'Activity' }).getAttribute('aria-current')).toBe('page');

    await userEvent.click(bar.getByRole('link', { name: 'Summary' }));
    expect(screen.getByRole('heading', { name: 'Consumption Summary' })).toBeTruthy();

    await userEvent.click(bar.getByRole('link', { name: 'Dashboard' }));
    expect(screen.getByRole('heading', { name: 'Inventory' })).toBeTruthy();
});

test('cleaning can be logged from the bottom bar', async () => {
    const bar = openApp('/activity');

    await userEvent.click(bar.getByRole('button', { name: 'Log Cleaning' }));
    await userEvent.click(screen.getByRole('button', { name: 'I Cleaned This!' }));

    expect(api.post).toHaveBeenCalledWith('/rooms/r1/chores', { chore_type: 'Kitchen Cleaning' });
});

test.each(['/activity', '/summary'])('%s without an open room leads to the room screen', async (path) => {
    useRoomStore.setState({ currentRoom: null });
    const bar = openApp(path);

    expect(bar.queryByRole('button', { name: 'Log Cleaning' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'No room open' })).toBeTruthy();
    await userEvent.click(screen.getByRole('link', { name: 'Join or create a room' }));
    expect(window.location.pathname).toBe('/dashboard');
});
