
import { motion, AnimatePresence } from 'framer-motion'
import { Card, CardContent } from '@/components/ui/card'
import { Player } from '@/store/gameStore'
import { User } from 'lucide-react'
import { formatName } from '@/pages/AdminGame'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

export default function StudentList({students}:{students : Player []}) {

  const sortedStudents = [...students].sort((a, b) => b.score - a.score)

  return (

      <div className="flex w-full">
        <Card className=" overflow-scroll h-[500px] border-0 no-scrollbar w-full shadow-none">
          <CardContent className='p-0 '>
            <div className='flex w-full items-start flex-wrap gap-2'>
            <AnimatePresence>
              {sortedStudents.map((student) => (
                <motion.div
                  key={student.name}
                  layout
                  initial={{ opacity: 0, y: 50 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -50 }}
                  transition={{ duration: 0.5 }}
                  className={`p-3 mb-2 rounded-lg w-[100%] md:w-[49%] bg-gray-100 dark:bg-gray-800`}
                >
                  <div className="flex justify-between items-center">
                  
                    <span className="font-semibold flex items-center">
                      <div className="h-8 w-8 mr-2 rounded-full bg-blue-100 text-miracle-darkBlue flex items-center justify-center flex-shrink-0 border border-blue-200">
                        <User className="h-4 w-4" />
                      </div>
                      <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                      <h3 className="font-medium ml-2 text-miracle-black">{formatName(student.name,20)}</h3>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>{student.name}</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                      
                    </span>
                    <motion.span
                      key={student.score}
                      initial={{ scale: 1 }}
                      animate={{ scale: 1.2 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                      className="text-lg font-bold text-miracle-black"
                    >
                      {student.score}
                    </motion.span>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            </div>

          </CardContent>
        </Card>
      </div>
  )
}
