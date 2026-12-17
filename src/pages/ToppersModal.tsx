import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Player, useGameStore } from "../store/gameStore";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { formatName } from "./AdminGame";
import { Trophy, Crown, Medal, Award, Sparkles, Users, Flame } from "lucide-react";

export default function ToppersModal({
  ToppersButtonRef,
}: {
  ToppersButtonRef: React.RefObject<HTMLButtonElement>;
}) {
  const students = useGameStore((state) => state.students);
  const sortedStudents = [...students].sort((a, b) => b.score - a.score);

  const top1 = sortedStudents[0];
  const top2 = sortedStudents[1];
  const top3 = sortedStudents[2];
  const runnersUp = sortedStudents.slice(3, 10);

  const totalScore = sortedStudents.reduce((sum, p) => sum + p.score, 0);
  const avgScore = sortedStudents.length > 0 ? Math.round(totalScore / sortedStudents.length) : 0;

  return (
    <Dialog>
      <DialogTrigger className="hidden" ref={ToppersButtonRef}></DialogTrigger>
      <DialogContent className="max-w-xl sm:max-w-2xl max-h-[92vh] flex flex-col p-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Celebration Header Banner */}
        <div className="relative bg-gradient-to-r from-[#0d416b] via-[#2368a0] to-[#00aae7] p-6 text-white overflow-hidden flex-shrink-0">
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute -bottom-8 -left-8 w-32 h-32 bg-amber-400/20 rounded-full blur-xl pointer-events-none" />

          <DialogHeader className="relative z-10 text-left">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center shadow-inner backdrop-blur-sm">
                  <Trophy className="w-6 h-6 text-amber-300 animate-pulse" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <DialogTitle className="text-2xl font-black tracking-wide text-white drop-shadow-sm uppercase">
                      Leaderboard
                    </DialogTitle>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider bg-amber-400 text-slate-900 px-2 py-0.5 rounded-full shadow-sm">
                      <Sparkles className="w-3 h-3" /> Toppers
                    </span>
                  </div>
                  <DialogDescription className="text-blue-100 text-xs sm:text-sm font-medium mt-0.5">
                    Top performers and final scores
                  </DialogDescription>
                </div>
              </div>

              {/* Quick stats counter */}
              <div className="hidden sm:flex items-center gap-2 bg-white/10 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/15">
                <Users className="w-4 h-4 text-cyan-200" />
                <span className="text-xs font-semibold text-white">
                  {sortedStudents.length} {sortedStudents.length === 1 ? "Player" : "Players"}
                </span>
              </div>
            </div>
          </DialogHeader>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto no-scrollbar p-4 sm:p-6 space-y-6">
          {sortedStudents.length === 0 ? (
            <div className="flex flex-col justify-center items-center py-16 text-center space-y-3">
              <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 border border-slate-200">
                <Trophy className="w-8 h-8 stroke-[1.5]" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-700">No Participants Yet</h3>
                <p className="text-sm text-slate-400 max-w-xs mt-1">
                  Scores and ranks will appear here as soon as students answer questions.
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* TOP 3 PODIUM */}
              <div className="bg-gradient-to-b from-slate-50/80 to-white rounded-2xl p-4 sm:p-5 border border-slate-100 shadow-sm">
                <div className="grid grid-cols-3 gap-2 sm:gap-4 items-end max-w-md mx-auto pt-6 pb-2">
                  {/* 2ND PLACE (SILVER) */}
                  <div className="flex flex-col items-center">
                    {top2 ? (
                      <>
                        <div className="relative mb-2 flex flex-col items-center">
                          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full ring-4 ring-slate-300 shadow-md overflow-hidden bg-slate-200 flex items-center justify-center">
                            <img
                              src={`https://avatar.iran.liara.run/username?username=${encodeURIComponent(top2.name)}`}
                              alt={top2.name}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                (e.target as HTMLElement).style.display = "none";
                              }}
                            />
                            <span className="font-bold text-slate-600 text-lg">
                              {top2.name.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <span className="absolute -bottom-2 bg-slate-500 text-white text-[10px] sm:text-xs font-black px-2 py-0.5 rounded-full shadow border border-white">
                            2ND
                          </span>
                        </div>
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <p className="text-xs sm:text-sm font-bold text-slate-800 text-center truncate max-w-[85px] sm:max-w-[100px] mt-1">
                                {formatName(top2.name, 12)}
                              </p>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>{top2.name}</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                        <span className="text-[11px] sm:text-xs font-extrabold text-[#2368a0] bg-blue-50 px-2 py-0.5 rounded-md mt-0.5">
                          {top2.score} pts
                        </span>
                        <div className="w-full h-20 sm:h-24 mt-2 bg-gradient-to-t from-slate-200 to-slate-100 rounded-t-xl flex flex-col items-center justify-start pt-2 border-t-2 border-slate-300">
                          <Medal className="w-5 h-5 text-slate-400" />
                          <span className="text-lg font-black text-slate-500">2</span>
                        </div>
                      </>
                    ) : (
                      <div className="w-full h-20 bg-slate-50 rounded-t-xl border border-dashed border-slate-200 opacity-40" />
                    )}
                  </div>

                  {/* 1ST PLACE (GOLD - CHAMPION) */}
                  <div className="flex flex-col items-center -mt-6">
                    {top1 ? (
                      <>
                        <Crown className="w-7 h-7 sm:w-8 sm:h-8 text-amber-500 fill-amber-400 animate-bounce mb-1" />
                        <div className="relative mb-2 flex flex-col items-center">
                          <div className="w-18 h-18 sm:w-20 sm:h-20 rounded-full ring-4 ring-amber-400 shadow-xl shadow-amber-200/50 overflow-hidden bg-amber-50 flex items-center justify-center">
                            <img
                              src={`https://avatar.iran.liara.run/username?username=${encodeURIComponent(top1.name)}`}
                              alt={top1.name}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                (e.target as HTMLElement).style.display = "none";
                              }}
                            />
                            <span className="font-bold text-amber-700 text-xl">
                              {top1.name.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <span className="absolute -bottom-2 bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-900 text-[10px] sm:text-xs font-black px-2.5 py-0.5 rounded-full shadow border border-white">
                            1ST
                          </span>
                        </div>
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <p className="text-sm sm:text-base font-black text-slate-900 text-center truncate max-w-[95px] sm:max-w-[120px] mt-1">
                                {formatName(top1.name, 14)}
                              </p>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>{top1.name}</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                        <span className="text-xs sm:text-sm font-black text-white bg-gradient-to-r from-amber-500 to-yellow-500 px-2.5 py-0.5 rounded-md mt-0.5 shadow-sm">
                          {top1.score} pts
                        </span>
                        <div className="w-full h-28 sm:h-32 mt-2 bg-gradient-to-t from-amber-200/80 to-amber-100/90 rounded-t-xl flex flex-col items-center justify-start pt-2 border-t-2 border-amber-400 shadow-inner">
                          <Trophy className="w-6 h-6 text-amber-500" />
                          <span className="text-2xl font-black text-amber-600">1</span>
                        </div>
                      </>
                    ) : null}
                  </div>

                  {/* 3RD PLACE (BRONZE) */}
                  <div className="flex flex-col items-center">
                    {top3 ? (
                      <>
                        <div className="relative mb-2 flex flex-col items-center">
                          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full ring-4 ring-amber-700/50 shadow-md overflow-hidden bg-amber-50 flex items-center justify-center">
                            <img
                              src={`https://avatar.iran.liara.run/username?username=${encodeURIComponent(top3.name)}`}
                              alt={top3.name}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                (e.target as HTMLElement).style.display = "none";
                              }}
                            />
                            <span className="font-bold text-amber-800 text-lg">
                              {top3.name.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <span className="absolute -bottom-2 bg-amber-700 text-white text-[10px] sm:text-xs font-black px-2 py-0.5 rounded-full shadow border border-white">
                            3RD
                          </span>
                        </div>
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <p className="text-xs sm:text-sm font-bold text-slate-800 text-center truncate max-w-[85px] sm:max-w-[100px] mt-1">
                                {formatName(top3.name, 12)}
                              </p>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>{top3.name}</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                        <span className="text-[11px] sm:text-xs font-extrabold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md mt-0.5">
                          {top3.score} pts
                        </span>
                        <div className="w-full h-16 sm:h-18 mt-2 bg-gradient-to-t from-amber-100 to-orange-50 rounded-t-xl flex flex-col items-center justify-start pt-2 border-t-2 border-amber-600">
                          <Award className="w-5 h-5 text-amber-700" />
                          <span className="text-lg font-black text-amber-700">3</span>
                        </div>
                      </>
                    ) : (
                      <div className="w-full h-16 bg-slate-50 rounded-t-xl border border-dashed border-slate-200 opacity-40" />
                    )}
                  </div>
                </div>
              </div>

              {/* RUNNERS UP LIST (RANKS 4-10) */}
              {runnersUp.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Rankings 4 – {Math.min(10, sortedStudents.length)}
                    </h4>
                    <span className="text-[11px] font-semibold text-slate-400">Score</span>
                  </div>

                  <div className="space-y-1.5">
                    {runnersUp.map((player: Player, index: number) => {
                      const rank = index + 4;
                      return (
                        <div
                          key={player.userId || `${player.name}-${index}`}
                          className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/80 transition-all duration-150"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-7 h-7 rounded-lg bg-white border border-slate-200 text-slate-600 font-black text-xs flex items-center justify-center flex-shrink-0 shadow-sm">
                              #{rank}
                            </span>
                            <div className="w-8 h-8 rounded-full overflow-hidden bg-slate-200 flex items-center justify-center flex-shrink-0">
                              <img
                                src={`https://avatar.iran.liara.run/username?username=${encodeURIComponent(player.name)}`}
                                alt={player.name}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  (e.target as HTMLElement).style.display = "none";
                                }}
                              />
                              <span className="font-bold text-slate-600 text-xs">
                                {player.name.charAt(0).toUpperCase()}
                              </span>
                            </div>
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span className="font-semibold text-sm text-slate-800 truncate">
                                    {formatName(player.name, 22)}
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>{player.name}</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </div>

                          <div className="flex items-center gap-1.5 flex-shrink-0 ml-2">
                            <span className="text-xs font-bold text-slate-800 bg-white border border-slate-200 px-2.5 py-1 rounded-md shadow-sm">
                              {player.score} pts
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Summary Strip */}
        {sortedStudents.length > 0 && (
          <div className="bg-slate-50 border-t border-slate-100 px-6 py-3 flex items-center justify-between text-xs text-slate-600 flex-shrink-0">
            <span className="flex items-center gap-1 font-medium">
              <Users className="w-3.5 h-3.5 text-slate-400" />
              Total Participants: <strong className="text-slate-800">{sortedStudents.length}</strong>
            </span>
            <span className="flex items-center gap-1 font-medium">
              <Flame className="w-3.5 h-3.5 text-amber-500" />
              Highest: <strong className="text-slate-800">{top1?.score ?? 0} pts</strong>
            </span>
            <span className="hidden sm:inline font-medium">
              Average: <strong className="text-slate-800">{avgScore} pts</strong>
            </span>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
