import { useContext } from 'react';
import logo from '../../assets/miracle.png';
import { LogOut } from "lucide-react";
import { useGameStore } from "../../store/gameStore";
import { useNavigate, useLocation } from 'react-router-dom';
import { SocketContext } from '../../context/SocketContext';

export default function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const socket = useContext(SocketContext);
  const isAuthenticated = useGameStore((state) => state.isAuthenticated);

  const gameId = localStorage.getItem("gameId");
  const userName = localStorage.getItem("userName") || "Admin";
  const playerName = localStorage.getItem("currentPlayerName");

  const isGameRoute =
    location.pathname.startsWith("/admin") ||
    location.pathname.startsWith("/play") ||
    location.pathname.startsWith("/create");

  const handleLogout = () => {
    if (socket && gameId) {
      socket.emit('game-action', { gameId, action: 'end' });
      socket.emit('admin-logout', { gameId });
    }
    useGameStore.getState().clearState();
    localStorage.clear();
    navigate("/");
  };

  return (
    <header className="row-span-1 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-2xs px-4 sm:px-6 flex items-center justify-between z-30 select-none">
      {/* Brand Identity */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate("/")}
          className="flex items-center gap-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-miracle-mediumBlue rounded-lg p-0.5 transition-opacity hover:opacity-90"
          title="Go to Home"
        >
          <img
            src={logo}
            className="h-8 sm:h-9 w-auto object-contain"
            alt="Miracle Software Systems"
          />
          <div className="hidden sm:block h-6 w-px bg-slate-200" />
          <div className="hidden sm:flex flex-col text-left">
            <span className="text-xs font-bold tracking-wider text-miracle-darkBlue uppercase leading-tight">
              Quiz Master
            </span>
            <span className="text-[10px] text-slate-400 font-medium tracking-wide">
              Digital Summit
            </span>
          </div>
        </button>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        {isAuthenticated ? (
          <>
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200/80 rounded-full pl-1.5 pr-2.5 py-1 text-xs text-slate-700 font-medium">
              <div className="w-5 h-5 rounded-full bg-miracle-darkBlue text-white flex items-center justify-center font-bold text-[10px]">
                {userName.charAt(0).toUpperCase()}
              </div>
              <span className="hidden sm:inline text-slate-800 font-semibold">
                {userName}
              </span>
              <span className="bg-miracle-darkBlue/10 text-miracle-darkBlue text-[10px] font-semibold px-1.5 py-0.2 rounded">
                Host
              </span>
            </div>

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-600 hover:text-miracle-red hover:bg-red-50/80 border border-slate-200 hover:border-red-200 rounded-lg transition-all duration-150 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-miracle-red/30 cursor-pointer"
              title="End session and logout"
            >
              <LogOut className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </>
        ) : playerName && isGameRoute ? (
          <div className="flex items-center gap-1.5 bg-miracle-lightBlue/10 border border-miracle-lightBlue/20 rounded-full px-3 py-1 text-xs text-miracle-darkBlue font-medium">
            <span className="text-slate-500 font-normal">Player:</span>
            <span className="font-semibold text-miracle-darkBlue">{playerName}</span>
          </div>
        ) : null}
      </div>
    </header>
  );
}
