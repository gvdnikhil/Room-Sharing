import { useQuery } from '@tanstack/react-query';
import api from '../services/api';
import { useAuthStore } from '../store/authStore';
import { useRoomStore } from '../store/roomStore';
import type { ChorePerson, ChoreTurn } from '../types';
import { CHORE_OPTIONS } from './choreOptions';
import { Sparkles } from 'lucide-react';

const daysAgo = (time: string) => {
    const midnight = (date: Date) => new Date(date).setHours(0, 0, 0, 0);
    // Rounded, because a day is 23 or 25 hours long when the clocks change
    const days = Math.round((midnight(new Date()) - midnight(new Date(time))) / 86_400_000);
    if (days <= 0) return 'today';
    return days === 1 ? 'yesterday' : `${days} days ago`;
};

const ChoreTurns = () => {
    const { user } = useAuthStore();
    const { currentRoom, setIsLoggingChore } = useRoomStore();

    const { data: turns, isLoading, isError, refetch } = useQuery<ChoreTurn[]>({
        queryKey: ['chore-turns', currentRoom?.id],
        queryFn: async () => {
            const { data } = await api.get(`/rooms/${currentRoom?.id}/chores/turns`);
            return data;
        },
        enabled: !!currentRoom?.id,
    });

    const nameOf = (person: ChorePerson) => (person.id === user?.id ? 'You' : person.name);

    return (
        <section
            aria-labelledby="chore-turns"
            className="bg-white dark:bg-slate-900 p-6 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-sm"
        >
            <div className="flex items-center justify-between gap-4 mb-4">
                <div>
                    <h2 id="chore-turns" className="text-xl font-bold text-slate-900 dark:text-white">Whose Turn?</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Next is whoever did it longest ago.</p>
                </div>
                <button
                    onClick={() => setIsLoggingChore(true)}
                    className="flex-shrink-0 flex items-center px-4 py-2 bg-purple-600 text-white rounded-xl text-sm font-bold hover:bg-purple-700 transition-all active:scale-95"
                >
                    <Sparkles className="w-4 h-4 mr-2" />
                    I Cleaned
                </button>
            </div>

            {isError ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                    Could not load the chores.{' '}
                    <button onClick={() => refetch()} className="font-bold text-indigo-600 dark:text-indigo-400">Try again</button>
                </p>
            ) : isLoading ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">Loading chores...</p>
            ) : (
                <ul className="grid lg:grid-cols-2 gap-x-8 gap-y-4">
                    {CHORE_OPTIONS.map(({ type, icon: Icon, color }) => {
                        const turn = turns?.find((t) => t.chore_type === type);
                        const isMine = turn?.next_up.id === user?.id;
                        return (
                            <li key={type} className="flex items-center gap-3">
                                <div className={`p-2.5 rounded-xl ${color} text-white flex-shrink-0`}>
                                    <Icon className="w-4 h-4" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="font-semibold text-slate-900 dark:text-white truncate">{type}</p>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                        {turn
                                            ? `Last: ${nameOf(turn.last_done_by)}, ${daysAgo(turn.last_done_at)}`
                                            : 'Not logged yet'}
                                    </p>
                                </div>
                                {turn && (
                                    <span
                                        className={`flex-shrink-0 max-w-[45%] truncate px-3 py-1 rounded-lg text-xs font-bold ${isMine
                                            ? 'bg-purple-600 text-white'
                                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                                            }`}
                                    >
                                        {isMine ? 'Your turn' : `Next: ${turn.next_up.name}`}
                                    </span>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}
        </section>
    );
};

export default ChoreTurns;
