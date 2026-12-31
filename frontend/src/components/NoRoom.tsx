import { Link } from 'react-router-dom';
import { DoorOpen } from 'lucide-react';

interface NoRoomProps {
    message: string;
}

const NoRoom = ({ message }: NoRoomProps) => (
    <div className="max-w-md mx-auto py-16 text-center">
        <DoorOpen className="w-12 h-12 text-indigo-500 mx-auto mb-4" />
        <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">No room open</h1>
        <p className="mt-2 mb-6 text-slate-500 dark:text-slate-400 font-medium">{message}</p>
        <Link
            to="/dashboard"
            className="inline-block px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold shadow-lg shadow-indigo-600/20 transition-colors"
        >
            Join or create a room
        </Link>
    </div>
);

export default NoRoom;
