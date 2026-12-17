import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
  } from "@/components/ui/dialog"
import {Player, useGameStore} from '../store/gameStore'
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
  } from "@/components/ui/tooltip"
import {formatName} from './AdminGame'

  
export default function ToppersModal({ToppersButtonRef} : {ToppersButtonRef : React.RefObject<HTMLButtonElement>}) {
  const students = useGameStore(state => state.students);
  const sortedStudents = [...students].sort((a, b) => b.score - a.score)

  return (
    <Dialog >
        <DialogTrigger className="hidden" ref={ToppersButtonRef}></DialogTrigger>
        <DialogContent>
            <DialogHeader>
            <DialogTitle className="text-2xl">Leaderboard</DialogTitle>
            <DialogDescription>

        {
          sortedStudents && 
          (
            sortedStudents.length <= 0 ? 
          <div className="flex justify-center items-center h-[300px] text-xl font-bold text-gray-400">
            No participants
          </div>
          :
          <div className="h-[300px] overflow-scroll no-scrollbar">
          {sortedStudents.slice(0, 10).map((player: Player) => (
            <div
              key={player.name}
              className="bg-white w-full mt-2 text-xl rounded-lg py-2 px-1 transition-all duration-200 border border-gray-200 shadow-md max-h-[53px]"
            >
              <div className="flex items-center gap-3 justify-between">
                <div className="flex items-center">
                  <div className="rounded-full">
                    <img
                      src={`https://avatar.iran.liara.run/username?username=${player.name}`}
                      alt="avatar"
                      width={30}
                    />
                  </div>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <h3 className="font-medium ml-2 text-miracle-black flex items-center">
                          {formatName(player.name,20)}
                        </h3>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>{player.name}</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                <div className="flex justify-between items-center h-full">
                  <div className="flex items-center">
                    <span className="text-lg font-bold text-miracle-black">
                      {player.score}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
          </div>
          )
        }


            </DialogDescription>
            </DialogHeader>
        </DialogContent>
    </Dialog>
  )
}
