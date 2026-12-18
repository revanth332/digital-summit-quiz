import React, { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGameStore } from '../store/gameStore';
import { ArrowRight } from 'lucide-react';
import { SocketContext } from '../context/SocketContext';
import dsLogo from '../assets/Digital_Summit_24_Logo_Dark.svg';

export default function JoinGame() {
  const navigate = useNavigate();
  const socket = useContext(SocketContext);
  const [gameId, setGameId] = useState('');
  const [userName, setUserName] = useState('');
  const [error, setError] = useState('');
  const setPlayerName = useGameStore((state) => state.setPlayerName);
  const setPlayerId = useGameStore((state) => state.setPlayerId);

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const finalUserName = userName.trim();
    const finalRoomCode = gameId.trim().toUpperCase();

    if (!finalRoomCode || !finalUserName) {
      setError('Please fill in both Room Code and Username');
      return;
    }

    if (!/^[A-Z0-9]+$/.test(finalRoomCode)) {
      setError('Room Code must contain only uppercase letters and numbers (A-Z, 0-9)');
      return;
    }

    const playerId = Math.floor(100000 + Math.random() * 900000);
    const email = `${finalUserName.toLowerCase().replace(/\s+/g, '')}@quiz.com`;

    if (!socket) {
      setError('Socket connection not ready. Please try again.');
      return;
    }

    socket.emit('join-game', {
      gameId: finalRoomCode,
      playerId,
      playerName: finalUserName,
      email
    }, (response: { success: boolean, error?: string }) => {
      if (response.success) {
        [
          "gameId", "currentPlayerName", "currentPlayerId", "currentLocalQuestion",
          "localTimerVaue", "localSelectedAnswer", "localIsAnswerlocked",
          "localIsLastQuestion", "gameStatus", "gameStarted"
        ].forEach((key) => localStorage.removeItem(key));
        localStorage.setItem("gameId", finalRoomCode);
        localStorage.setItem("currentPlayerName", finalUserName);
        localStorage.setItem("currentPlayerId", playerId.toString());
        setPlayerName(finalUserName);
        setPlayerId(playerId.toString());
        navigate(`/play/${finalRoomCode}`);
      } else {
        setError(response.error || 'Failed to join quiz');
      }
    });
  };

  return (
    <div className="min-h-full bg-[#EEF7FF] flex flex-col items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-lg border border-gray-200 shadow-xl p-8">
        <div className="flex justify-center">
          <img src={dsLogo} width={100} alt="Digital Summit" />
        </div>
        <h1 className="text-4xl font-bold text-miracle-darkBlue mb-3 text-center">
          Join Quiz
        </h1>

        <form onSubmit={handleJoin} className="space-y-6">
          <div>
            <label
              htmlFor="gameId"
              className="block text-sm font-medium text-miracle-darkGrey mb-1"
            >
              Room Code
            </label>
            <input
              type="text"
              id="gameId"
              value={gameId}
              onChange={(e) => {
                const upperOnly = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
                setGameId(upperOnly);
                setError('');
              }}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:border-transparent uppercase font-mono tracking-wider"
              placeholder="Enter Room Code"
              autoComplete="off"
            />
            <p className="mt-1 text-xs text-miracle-darkGrey">
              Only capital letters and numbers (A-Z, 0-9)
            </p>
          </div>

          <div>
            <label
              htmlFor="name"
              className="block text-sm font-medium text-miracle-darkGrey mb-1"
            >
              Your Name
            </label>
            <input
              type="text"
              id="name"
              value={userName}
              onChange={(e) => {
                setUserName(e.target.value);
                setError('');
              }}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:border-transparent"
              placeholder="Enter your username"
            />
          </div>

          {error && <p className="text-red-500 text-sm">{error}</p>}

          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 bg-miracle-darkBlue hover:bg-miracle-darkBlue/70 text-white py-3 rounded-lg font-semibold transition-colors"
          >
            Join Quiz
            <ArrowRight className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
}