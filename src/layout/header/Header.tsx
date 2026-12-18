import { useState, useContext } from 'react';
import logo from '../../assets/miracle.png';
import { LogOut, Copy, Check } from "lucide-react";
import { useGameStore } from "../../store/gameStore";
import { useNavigate, useLocation } from 'react-router-dom';
import { SocketContext } from '../../context/SocketContext';

export default function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const socket = useContext(SocketContext);
  const isAuthenticated = useGameStore((state) => state.isAuthenticated);
  const [copied, setCopied] = useState(false);

  const gameId = localStorage.getItem("gameId");
  const userName = localStorage.getItem("userName") || "Admin";
  const playerName = localStorage.getItem("currentPlayerName");

  const isGameRoute =
    location.pathname.startsWith("/admin") ||
    location.pathname.startsWith("/play") ||
    location.pathname.startsWith("/create");

  const handleCopyPin = () => {
    if (!gameId) return;
    navigator.clipboard.writeText(gameId);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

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
              Quiz Arena
            </span>
            <span className="text-[10px] text-slate-400 font-medium tracking-wide">
              Digital Summit
            </span>
          </div>
        </button>
      </div>

      {/* Active Game PIN Pill */}
      {gameId && isGameRoute && (
        <div
          onClick={handleCopyPin}
          title="Click to copy Room PIN"
          className="flex items-center gap-2 bg-slate-50 hover:bg-slate-100 border border-slate-200/90 text-slate-700 px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer transition-colors shadow-2xs active:scale-95"
        >
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span className="text-slate-400 font-normal uppercase tracking-wider text-[10px]">
            PIN:
          </span>
          <span className="font-mono font-bold tracking-wider text-slate-800">
            {gameId}
          </span>
          {copied ? (
            <Check className="h-3.5 w-3.5 text-emerald-600" />
          ) : (
            <Copy className="h-3.5 w-3.5 text-slate-400 hover:text-slate-600" />
          )}
        </div>
      )}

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
