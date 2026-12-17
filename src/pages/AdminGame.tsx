import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
// import { useSocket } from '../context/SocketContext';
import { Play, Pause, SkipForward, Users, Timer, Ban, User , MedalIcon, HelpCircle, Layers } from 'lucide-react';
import { Question, useGameStore,Player } from '../store/gameStore';
import QuestionList from '../components/QuestionList';
import { SocketContext } from '../context/SocketContext';
import Student from './Student'
import ToppersModal from './ToppersModal'
import Confetti from 'react-confetti'

import TimerUI from '@/components/TimerUI';
import StudentList from '@/components/StudentList';
import QuizAdminDashboard from './TestStudents';
import { useNavigate } from "react-router-dom";


export const formatName = (name : string, limit : number) => {
  // console.log(name.length)
  return name.length > limit ? name.substring(0, limit) + '...' : name;
}

export default function AdminGame() {
  const navigate = useNavigate();
  const { gameId } = useParams();
  const socket = useContext(SocketContext);
  const students = useGameStore(state => state.students);
  // const [students, setStudents] = useState<Player[]>([
  //   { name: "QQ", score: 0 },
    // { name: "Emma Davis", score: 91 },
    // { name: "Fiona Clark", score: 76 },
    // { name: "George Miller", score: 84 },
    // { name: "Hannah Moore", score: 85 },
    // { name: "Isaac Taylor", score: 90 },
    // { name: "George Millerh", score: 84 },
    // { name: "Hannah Mooreh", score: 85 },
    // { name: "Isaac Taylorh", score: 90 },
    // { name: "George Millerh", score: 84 },
    // { name: "Hannah Mooreh", score: 85 },
    // { name: "Isaac Taylorh", score: 90 },
    // { name: "George Millerh", score: 84 },
    // { name: "Hannah Mooreh", score: 85 },
    // { name: "Isaac Taylorh", score: 90 },
  // ]);

  const gameStatus = useGameStore((state) => state.gameStatus);
  const setGameStatus = useGameStore((state) => state.setGameStatus);
  const questions = useGameStore((state) => state.questions);
  const [timeLeft, setTimeLeft] = useState<number>(10);
  const countRef = useRef<number>(0);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [isGameStarted,setIsGameStarted] = useState(false);
  const [runConfetti,setRunConfetti] = useState(false);
  const ToppersButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const localGameStatus = localStorage.getItem("localGameStatus") as "waiting" | "playing" | "paused" | "finished" | null;
    const localQuestions = localStorage.getItem("localQuestions");
    // console.log(localQuestions)
    const localStudents = localStorage.getItem("localStudents");
    const localcurrentQuestion = localStorage.getItem("localcurrentQuestion");
    const localTimerValue = localStorage.getItem("localTimerValue");
    const localIsGameStarted = localStorage.getItem("localIsGameStarted");

    if(localIsGameStarted){
      setIsGameStarted(JSON.parse(localIsGameStarted))
    }

    if(localTimerValue){
      setTimeLeft(JSON.parse(localTimerValue))
    }

    if(localGameStatus){
      useGameStore.getState().setGameStatus(localGameStatus);
    }
    if(localQuestions){
      useGameStore.getState().setQuestions(JSON.parse(localQuestions));
    }
    if(localStudents){
      useGameStore.getState().setStudents(JSON.parse(localStudents));
      // console.log(useGameStore.getState().students)
    }
    if(localcurrentQuestion){
      const parsed = JSON.parse(localcurrentQuestion);
      countRef.current = parsed;
      setCurrentQuestionIndex(parsed);
    }
  },[])

  const handleTimeLeft= (time : number) => {
    setTimeLeft(time)
  }

  const handleToppers = () => {
    ToppersButtonRef.current?.click();
    // console.log(ToppersButtonRef.current)
    setRunConfetti(true);
    // console.log("clicked")
  }

  // useEffect(()  => {
  //   console.log(countRef.current,questions.length-1)
  //   if(timeLeft === 0 && countRef.current === questions.length - 1){
  //     setGameStatus("finished")
  //     handleToppers();
  //   }
  // },[timeLeft])

  useEffect(() => {
    if (!socket || !gameId) return;

    const handleRejoin = () => {
      socket.emit("rejoin-game", { gameId, role: "admin" }, (res: any) => {
        if (res && res.success) {
          if (res.gameStatus) {
            useGameStore.getState().setGameStatus(res.gameStatus);
            localStorage.setItem("localGameStatus", res.gameStatus);
            if (res.gameStatus === "playing" || res.gameStatus === "paused") {
              setIsGameStarted(true);
              localStorage.setItem("localIsGameStarted", "true");
            }
          }
          if (res.players) {
            useGameStore.getState().setStudents(res.players);
            localStorage.setItem("localStudents", JSON.stringify(res.players));
          }
          if (res.questions && res.questions.length > 0) {
            useGameStore.getState().setQuestions(res.questions);
            localStorage.setItem("localQuestions", JSON.stringify(res.questions));
          }
          if (typeof res.currentQuestionIndex === "number") {
            countRef.current = res.currentQuestionIndex;
            setCurrentQuestionIndex(res.currentQuestionIndex);
            localStorage.setItem("localcurrentQuestion", String(res.currentQuestionIndex));
          }
          if (typeof res.timeLeft === "number") {
            setTimeLeft(res.timeLeft);
            localStorage.setItem("localTimerValue", String(res.timeLeft));
          }
        }
      });
    };

    handleRejoin();
    socket.on("connect", handleRejoin);

    const handlePlayerJoined = (playerData: any, quizId: string) => {
      if (quizId === gameId) {
        useGameStore.setState((prev) => {
          const exists = prev.students.some((p) => String(p.userId) === String(playerData.userId));
          const updated = exists
            ? prev.students.map((p) => (String(p.userId) === String(playerData.userId) ? playerData : p))
            : [...prev.students, playerData];
          localStorage.setItem("localStudents", JSON.stringify(updated));
          return { students: updated };
        });
      }
    };

    const handleScoreUpdate = (
      { playerId, newScore }: { playerId: string | number; newScore: number },
      quizId?: string
    ) => {
      if (!quizId || quizId === gameId) {
        useGameStore.setState((prev) => {
          const updated = prev.students.map((p) =>
            String(p.userId) === String(playerId) ? { ...p, score: newScore } : p
          );
          localStorage.setItem("localStudents", JSON.stringify(updated));
          return { students: updated };
        });
      }
    };

    const handleTimer = (time: number, quizId: string) => {
      if (quizId === gameId) {
        localStorage.setItem("localTimerValue", time + "");
        setTimeLeft(time);
      }
    };

    socket.on("player-joined", handlePlayerJoined);
    socket.on("score-update", handleScoreUpdate);
    socket.on("timer", handleTimer);

    return () => {
      socket.off("connect", handleRejoin);
      socket.off("player-joined", handlePlayerJoined);
      socket.off("score-update", handleScoreUpdate);
      socket.off("timer", handleTimer);
    };
  }, [socket, gameId]);

  // const sortedStudents = useMemo(() => students.sort((a, b) => b.score - a.score),[students])
  const sortedStudents = [...students].sort((a, b) => b.score - a.score)


  const handleGameControl = (action: 'start' | 'pause' | 'next' | 'end') => {
    // console.log(questions.length,socket)
    if (!socket || questions.length === 0) return;

    if(action !== "end"){
      setIsGameStarted(true);
      localStorage.setItem("localIsGameStarted","true");
    }

    switch (action) {
      case 'start':
        socket.emit('game-action', { gameId, action: 'start' });
        localStorage.setItem("localGameStatus","playing");
        setGameStatus('playing');
        break;
      case 'pause':
        socket.emit('game-action', { gameId, action: 'pause' });
        localStorage.setItem("localGameStatus","paused");
        setGameStatus('paused');
        break;
      case 'next': {
        const nextIdx = countRef.current + 1;
        countRef.current = nextIdx;
        setCurrentQuestionIndex(nextIdx);
        setGameStatus('playing');
        localStorage.setItem("localGameStatus", "playing");
        localStorage.setItem("localcurrentQuestion", String(nextIdx));
        socket.emit('game-action', { gameId, action: 'next' });
        break;
      }
      case 'end':
        socket.emit('game-action', { gameId, action: 'end' });
        handleToppers();
        localStorage.setItem("localGameStatus","finished")
        useGameStore.getState().setGameStatus("finished");
        break;
    }
  };

  return (
    <div className='h-full bg-[#EEF7FF]'>
          <div className="overflow-auto w-full h-full lg:grid mx-auto lg:grid-cols-2 lg:grid-rows-1 gap-3 p-2">

            <div className="max-h-[500px] md:max-h-full grid grid-rows-8 md:h-full bg-white mb-3 p-2 xl:p-5 col-span-1 rounded-lg border border-gray-200 md:mb-0">
              <div className="flex flex-col row-span-2 md:row-span-1 md:flex-row md:justify-between items-start gap-4">
                <div className=''>
                  <h1 className="text-2xl font-bold text-miracle-darkBlue">Quiz Control Panel</h1>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <p className="text-xs sm:text-sm text-miracle-darkGrey">
                      Quiz ID: <span className="font-semibold text-miracle-darkBlue">{gameId}</span>
                    </p>
                    <span className="text-gray-300">•</span>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-miracle-darkBlue border border-blue-200">
                      <HelpCircle className="w-3.5 h-3.5 text-[#00aae7]" />
                      {questions.length > 0 ? (
                        isGameStarted && gameStatus !== "finished" ? (
                          <>Question {Math.min(currentQuestionIndex + 1, questions.length)} of {questions.length}</>
                        ) : (
                          <>{questions.length} Questions</>
                        )
                      ) : (
                        <>0 Questions</>
                      )}
                    </span>
                  </div>
                  
                  
                 <ToppersModal ToppersButtonRef={ToppersButtonRef} />
                  
                </div>
                <div className="flex items-start h-full gap-2">
                  {questions.length > 0 && gameStatus !== "finished" && (
                    <>
                      {gameStatus === 'playing' ? (
                        <button
                          onClick={() => handleGameControl('pause')}
                          className="flex w-[150px] items-center gap-2 bg-miracle-darkGrey text-[#ffffff] px-2 py-2 rounded-lg hover:bg-miracle-darkGrey/90 transition-all duration-200 shadow-md"
                        >
                          <Pause className="w-5 h-5" />
                          Pause Quiz
                        </button>
                      ) : isGameStarted ? (
                        <button
                          onClick={() => handleGameControl('start')}
                          className="flex items-center gap-2 bg-[#00aae7] text-[#ffffff] px-2 py-2 rounded-lg hover:bg-[#00aae7]/90 transition-all duration-200 shadow-md"
                        >
                          <Play className="w-5 h-5" />
                          Resume Quiz
                        </button>
                      ) : <button
                      onClick={() => handleGameControl('start')}
                      className="flex items-center gap-2 bg-[#00aae7] text-[#ffffff] px-2 py-2 rounded-lg hover:bg-[#00aae7]/90 transition-all duration-200 shadow-md"
                    >
                      <Play className="w-5 h-5" />
                      Start Quiz
                    </button>}
                    </>
                  )}
                    {
                        gameStatus === 'finished' && <button className='flex items-center gap-2 bg-[#e79600] text-[#ffffff] px-2 py-2 rounded-lg hover:bg-[#e79600]/90 transition-all duration-200 shadow-md' onClick={handleToppers}> <MedalIcon /> Leaderboard</button>
                    }
                </div>
              </div>
              <div className="rounded-lg md:row-span-7 row-span-6 overflow-hidden p-2 px-0">
                <div className="flex flex-row items-center justify-between gap-4 mb-2">
                  <div className='flex gap-2 items-center'>
                    <Users className="w-5 h-5 text-miracle-black" />
                    <h2 className="text-md font-semibold text-miracle-black">
                      Students ({students.length})
                    </h2>
                  </div>
                  {
                    isGameStarted && gameStatus !== "finished" && <TimerUI timeLeft={timeLeft} />
                  }
                  
                </div>
                <div className='h-[95%] no-scrollbar overflow-scroll'>
                {students.length > 0 ? (
                  <StudentList students={sortedStudents} />
                  // <QuizAdminDashboard students={sortedStudents} />
                ) : <div className='flex justify-center md:h-[350px] text-miracle-darkGrey font-bold items-center'>Waiting for Students to join...</div> }
                </div>
                
              </div>
            </div>
            <Confetti
                className='w-screen h-screen z-50'
                colors={['#00aae7','#2368a0','#0d416b','#ef4048','#232527']}
                numberOfPieces={1500}
                recycle={false}
                run={runConfetti}
                />
            <div className='h-full max-h-[500px] md:max-h-full overflow-scroll no-scrollbar pb-2 border rounded-lg border-gray-200 bg-white'>
              <QuestionList currentQuestionIndex={countRef.current} handleGameControl={handleGameControl} timeLeft={timeLeft} handleTimeLeft={handleTimeLeft} isGameStarted={isGameStarted}/>
            </div>
          </div>
    </div>
  );
}