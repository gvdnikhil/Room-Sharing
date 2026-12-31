import { NavLink } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { useRoomStore } from '../store/roomStore';
import { navItems } from './navItems';

const tabClass = 'flex-1 flex flex-col items-center justify-center gap-1 text-xs font-bold transition-colors';

// Navigation for screens too narrow for the links in the Navbar
const BottomNav = () => {
    const { currentRoom, setIsLoggingChore } = useRoomStore();

    return (
        <nav
            aria-label="Main"
            className="lg:hidden fixed bottom-0 inset-x-0 z-50 h-16 flex bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800"
        >
            {navItems.map((item) => (
                <NavLink
                    key={item.path}
                    to={item.path}
                    className={({ isActive }) => `${tabClass} ${isActive
                        ? 'text-indigo-600 dark:text-indigo-400'
                        : 'text-slate-500 dark:text-slate-400'
                        }`}
                >
                    <item.icon className="w-5 h-5" />
                    {item.name}
                </NavLink>
            ))}

            {currentRoom && (
                <button
                    onClick={() => setIsLoggingChore(true)}
                    className={`${tabClass} text-purple-600 dark:text-purple-400`}
                >
                    <Sparkles className="w-5 h-5" />
                    Log Cleaning
                </button>
            )}
        </nav>
    );
};

export default BottomNav;
