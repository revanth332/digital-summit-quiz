import React, { useContext, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
// import { useSocket } from '../context/SocketContext';
import { Player, useGameStore } from '../store/gameStore';
import { ArrowRight } from 'lucide-react';
import { SocketContext } from '../context/SocketContext';
import dsLogo from '../assets/Digital_Summit_24_Logo_Dark.svg'
import QrCodeScanner from '@/components/QrCodeScanner';


export default function JoinGame() {
  const navigate = useNavigate();
  const socket = useContext(SocketContext);
  const [gameId, setGameId] = useState('');
  const [userName, setUserName] = useState('');
  const [error, setError] = useState('');
  const [useQrScanner, setUseQrScanner] = useState(false);
  const setPlayerName = useGameStore((state) => state.setPlayerName);
  const setPlayerId = useGameStore((state) => state.setPlayerId);
  const [userData, setUserData] = useState<Player | null>(null);

  const handleUserData = (data : any) => {
    const participant : Player = {
      userId : data.Id,
      name : data.FirstName+" "+data.LastName,
      email : data.Email,
      score : 0
    };

    setUserData(participant);
    setUserName(participant.name);
    setUseQrScanner(false);
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const finalUserName = (userData ? userData.name : userName).trim();
    const finalRoomCode = gameId.trim();

    if (!finalRoomCode || !finalUserName) {
      setError('Please fill in both Room Code and Username');
      return;
    }

    const playerId = userData?.userId
      ? Number(userData.userId) || Math.floor(100000 + Math.random() * 900000)
      : Math.floor(100000 + Math.random() * 900000);
    const email = userData?.email || `${finalUserName.toLowerCase().replace(/\s+/g, '')}@quiz.com`;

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
      {useQrScanner ? (
        <div className="flex flex-col items-center">
          <QrCodeScanner handleUserData={handleUserData} />
          <button
            type="button"
            onClick={() => setUseQrScanner(false)}
            className="mt-4 text-sm text-[#2368A0] font-semibold hover:underline"
          >
            &larr; Back to manual entry
          </button>
        </div>
      ) : (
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
                  setGameId(e.target.value);
                  setError('');
                }}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:border-transparent uppercase"
                placeholder="Enter Room Code"
              />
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
                value={userData ? userData.name : userName}
                onChange={(e) => {
                  setUserName(e.target.value);
                  setError('');
                }}
                disabled={Boolean(userData)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:border-transparent"
                placeholder="Enter your username"
              />
              {userData && (
                <button
                  type="button"
                  onClick={() => {
                    setUserData(null);
                    setUserName('');
                  }}
                  className="text-xs text-[#2368A0] mt-1 hover:underline"
                >
                  Clear scanned badge (enter manually)
                </button>
              )}
            </div>

            {error && <p className="text-red-500 text-sm">{error}</p>}

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 bg-miracle-darkBlue hover:bg-miracle-darkBlue/70 text-white py-3 rounded-lg font-semibold transition-colors"
            >
              Join Quiz
              <ArrowRight className="w-5 h-5" />
            </button>

            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => setUseQrScanner(true)}
                className="text-xs text-gray-500 hover:text-miracle-darkBlue transition-colors underline"
              >
                Scan attendee QR badge instead
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}