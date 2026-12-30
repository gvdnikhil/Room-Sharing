import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import api from '../services/api';
import { useAuthStore } from '../store/authStore';
import { useRoomStore } from '../store/roomStore';
import type { Room } from '../types';
import { ChevronRight, DoorOpen, Hash, Home, Loader2 } from 'lucide-react';

const errorMessage = (error: unknown) => {
    const detail = isAxiosError(error) ? error.response?.data?.detail : undefined;
    return typeof detail === 'string' ? detail : 'Something went wrong. Please try again.';
};

const RoomPicker = () => {
    const { user } = useAuthStore();
    const { setRoom } = useRoomStore();
    const queryClient = useQueryClient();
    const [joinCode, setJoinCode] = useState('');
    const [newRoomName, setNewRoomName] = useState('');

    // Keyed by user so the next person to log in on this browser never sees these rooms
    const { data: rooms, isLoading, isError, refetch } = useQuery<Room[]>({
        queryKey: ['rooms', user?.id],
        queryFn: async () => {
            const { data } = await api.get('/rooms');
            return data;
        },
    });

    const openRoom = (room: Room) => {
        queryClient.invalidateQueries({ queryKey: ['rooms'] });
        setRoom(room);
    };

    const joinRoomMutation = useMutation({
        mutationFn: async (invite_code: string) => {
            const { data } = await api.post<Room>('/rooms/join', { invite_code });
            return data;
        },
        onSuccess: openRoom,
    });

    const createRoomMutation = useMutation({
        mutationFn: async (name: string) => {
            const { data } = await api.post<Room>('/rooms', { name });
            return data;
        },
        onSuccess: openRoom,
    });

    const hasRooms = !!rooms?.length;

    return (
        <div className="max-w-2xl mx-auto space-y-8 py-12">
            <div className="text-center">
                <h1 className="text-4xl font-extrabold text-slate-900 dark:text-white mb-4 italic">
                    {hasRooms ? 'Your Rooms' : 'Get Started'}
                </h1>
                <p className="text-slate-600 dark:text-slate-400">
                    {hasRooms ? 'Pick up where you left off, or add another room.' : 'Join an existing room or create a new one for your house.'}
                </p>
            </div>

            {isLoading && (
                <div className="flex justify-center py-4" role="status" aria-label="Loading your rooms">
                    <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
                </div>
            )}

            {isError && (
                <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/30 rounded-2xl text-red-600 dark:text-red-400 text-sm flex items-center justify-between gap-4" role="alert">
                    <span>We couldn't load your rooms.</span>
                    <button onClick={() => refetch()} className="font-bold hover:underline">Try Again</button>
                </div>
            )}

            {hasRooms && (
                <ul className="space-y-3">
                    {rooms.map((room) => (
                        <li key={room.id}>
                            <button
                                onClick={() => openRoom(room)}
                                className="w-full flex items-center space-x-4 p-5 text-left bg-white dark:bg-slate-900 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-md transition-all"
                            >
                                <div className="p-3 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 rounded-2xl flex-shrink-0">
                                    <Home className="w-5 h-5" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-lg font-bold text-slate-900 dark:text-white truncate">{room.name}</p>
                                    <p className="text-sm text-slate-500 dark:text-slate-400 truncate">
                                        {room.members.map((m) => (m.user.id === user?.id ? 'You' : m.user.name)).join(', ')}
                                    </p>
                                </div>
                                <ChevronRight className="w-5 h-5 text-slate-400 flex-shrink-0" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            <div className="grid md:grid-cols-2 gap-6">
                <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800">
                    <div className="flex items-center space-x-3 mb-6">
                        <Hash className="w-5 h-5 text-indigo-500" />
                        <h2 className="text-xl font-bold dark:text-white">Join Room</h2>
                    </div>
                    <div className="space-y-4">
                        <input
                            type="text"
                            placeholder="Enter Invite Code"
                            value={joinCode}
                            onChange={(e) => setJoinCode(e.target.value)}
                            className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 dark:text-white"
                        />
                        <button
                            onClick={() => joinRoomMutation.mutate(joinCode.trim())}
                            disabled={joinRoomMutation.isPending || !joinCode.trim()}
                            className="w-full py-3 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg shadow-indigo-600/20 flex items-center justify-center space-x-2 disabled:opacity-50"
                        >
                            {joinRoomMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <span>Join Room</span>}
                        </button>
                        {joinRoomMutation.isError && (
                            <p className="text-sm text-red-600 dark:text-red-400" role="alert">{errorMessage(joinRoomMutation.error)}</p>
                        )}
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl shadow-sm border border-slate-100 dark:border-slate-800">
                    <div className="flex items-center space-x-3 mb-6">
                        <DoorOpen className="w-5 h-5 text-purple-500" />
                        <h2 className="text-xl font-bold dark:text-white">New Room</h2>
                    </div>
                    <div className="space-y-4">
                        <input
                            type="text"
                            placeholder="Room Name (e.g. 221B Baker St)"
                            value={newRoomName}
                            onChange={(e) => setNewRoomName(e.target.value)}
                            className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl focus:ring-2 focus:ring-purple-500 dark:text-white"
                        />
                        <button
                            onClick={() => createRoomMutation.mutate(newRoomName.trim())}
                            disabled={createRoomMutation.isPending || !newRoomName.trim()}
                            className="w-full py-3 bg-purple-600 text-white rounded-2xl font-bold shadow-lg shadow-purple-600/20 flex items-center justify-center space-x-2 disabled:opacity-50"
                        >
                            {createRoomMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <span>Create Room</span>}
                        </button>
                        {createRoomMutation.isError && (
                            <p className="text-sm text-red-600 dark:text-red-400" role="alert">{errorMessage(createRoomMutation.error)}</p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default RoomPicker;
