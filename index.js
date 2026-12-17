import { createServer } from "http";
import { Server } from "socket.io";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import xlsx from "xlsx";
import express from "express";
import multer from "multer";
import cors from "cors";
import axios from "axios";
import dotenv from 'dotenv'
import bodyParser from 'body-parser';
import path from 'path'
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
app.use(express.json());

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

// app.use(cors({ origin: ["http://172.17.10.127:5173"] }));
app.use(cors())

const upload = multer({ dest: "uploads/" }); // Configure multer for file uploads

app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.static(__dirname + '/dist'));
 


const quizzes = new Map();

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("create-game", ({ gameId, questions }) => {
    quizzes.set(gameId, {
      host: socket.id,
      players: new Map(),
      questions: questions || [],
      currentQuestion: 0,
      status: "waiting",
      timer: null,
      timerVal: 20,
    });
    socket.join(gameId);
    console.log(`Game created: ${gameId}`);
    // console.log(quizzes);
  });

  socket.on("create", ({gameId}, callback) => {
    console.log(quizzes,gameId)
    if(quizzes.has(gameId)){
      callback({ success: false, error: "Quiz Id already exists" });
      return;
    }

    callback({ success: true })
  })

  socket.on("verify-room",(quizId,callback) => {
    if(quizzes.has(quizId)){
      callback({ success: true})
    }
    else{
      callback({success:false})
    }
  })

  socket.on("question-status",({gameId, currentQuestion},callback) => {
    const game = quizzes.get(gameId);
    console.log(game)
    if (!game) {
      callback({ success: false, error: "Quiz not found" });
      return;
    }
    const totalPlayers = game.players.size;
    
    
    const question = game.questions[game.currentQuestion];
    console.log(totalPlayers,question,question.id,currentQuestion.id)
    if(question.id === currentQuestion.id){
      callback({success: true,question : question, totalPlayers : totalPlayers})
      return;
    }
  })

  socket.on("getAnswerIndex",({gameId, currentQuestion}) => {
    console.log("reveal")
    const game = quizzes.get(gameId);

    const question = game.questions[game.currentQuestion];
    console.log(question,currentQuestion);
    if(question.id === currentQuestion.id){
      io.emit("getAnswerIndex",gameId,question.correctAnswer)
      return;
    }
  })

  socket.on("join-game", ({ gameId, playerId,playerName,email }, callback) => {
    const game = quizzes.get(gameId);

    if (!game) {
      callback({ success: false, error: "Quiz not found" });
      return;
    }

    if (game.players.has(playerId)) {
      callback({ success: false, error: "Username already exists" });
      return;
    }

    game.players.set(playerId, {
      userId : playerId,
      name: playerName,
      email : email,
      score: 0,
    });
    // console.log(game.players.size())

    socket.join(gameId);
    io.emit("player-joined", {
      userId : playerId,
      name: playerName,
      email : email,
      score: 0,
    },gameId);

    callback({ success: true });
  });

  socket.on("status",({gameId,playerId},callback) => {
    // console.log("status called",gameId,quizzes)
    if(quizzes.has(gameId)){
      // console.log("status called")
      const quiz = quizzes.get(gameId);
      if(quiz.players.has(Number(playerId))){
        const playerArray = Array.from(quiz.players.values());

        // Sort players based on their scores in descending order
        const sortedPlayers = playerArray.sort((a, b) => b.score - a.score);
        const playerIndex = sortedPlayers.findIndex((player,index) => player.userId == playerId)
        console.log(playerIndex)
        callback({success:true,player:{score : sortedPlayers[playerIndex].score,rank : playerIndex+1}})
      }
      else{
        console.log("player not found")
      }
    }
    else{
      console.log("quizId not found")
    }
  })

  socket.on("game-action", ({ gameId, action }) => {
    console.log(gameId,action)
    const game = quizzes.get(gameId);
    if (!game) return;
    switch (action) {
      case "start":
        game.status = "playing";
        io.emit("game-started",gameId);
        startQuestion(gameId, "start");
        break;
      case "pause":
        game.status = "paused";
        console.log("pause");
        if (game.timer) clearInterval(game.timer);
        io.emit("game-paused",gameId);
        break;
      case "next":
        console.log("called")
        game.currentQuestion++;
        if (game.currentQuestion < game.questions.length) {
          io.emit("game-started",gameId);
          game.timerVal = 20;
          startQuestion(gameId, "next");
        } else {
          endGame(gameId);
        }
        break;
      case "end":
        io.emit("end",gameId);
        saveToExcel(game,gameId);
        quizzes.delete(gameId);
        console.log("after deleting",quizzes.get(gameId));
        break;
    }
  });

  socket.on("submit-answer", ({ gameId, questionId, answer,playerId,timeLeft }) => {
    console.log("answer recieved",playerId);
    const game = quizzes.get(gameId);
    if (!game || game.status !== "playing") return;
    const player = game.players.get(Number(playerId));
    console.log(player)
    if (!player) return;

    const question = game.questions[game.currentQuestion];
    console.log(question.id, questionId);
    if (question.id !== questionId) return;
    console.log(answer, question);
    game.questions[game.currentQuestion]["options"] = question.options.map(option => option.id === answer ? {...option,count : option.count+1} : option);
    if (answer === question.correctAnswer) {
      player.score += (timeLeft * 10);
      io.emit("score-update", {
        playerId: playerId,
        newScore: player.score,
      },gameId);
    }
  });

  // socket.on("disconnect", () => {
  //   quizzes.forEach((game, gameId) => {
  //     if (game.players.has(socket.id)) {
  //       game.players.delete(socket.id);
  //       io.to(game.host).emit("player-left", socket.id);
  //     }
  //   });
  // });
});

async function saveToExcel(quiz,quizId) {
  const participants = Array.from(quiz.players.values());
  console.log(participants)
  const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxtBL-r33P2hdxjg7SnefuLt-Mk7Eg5NGTabMn-AfHQ8gTS0WkN_mcQpOMXaffyDo42/exec"
  
  try {
      const response = await axios.post(GOOGLE_SCRIPT_URL, {
          quizId,
          participants
      });
      console.log("data added successfully")
  } 
  catch (error) {
      console.error('Error adding data to spreadsheet:', error);
  }
}


function startQuestion(gameId, type) {
  const game = quizzes.get(gameId);
  if (!game) return;
  const question = game.questions[game.currentQuestion];
  const isFinalQuestion = game.currentQuestion === game.questions.length-1;
  io.emit("question", question, game.timerVal, type, isFinalQuestion,gameId);

  let timeLeft = game.timerVal;
  if (game.timer) clearInterval(game.timer);

  game.timer = setInterval(() => {
    if (timeLeft > 0) timeLeft--;
    game.timerVal = timeLeft;
    io.emit("timer", timeLeft,gameId);
    if (timeLeft <= 0) {

      clearInterval(game.timer);
    }
  }, 1000);
}

function endGame(gameId) {
  const game = quizzes.get(gameId);
  if (!game) return;

  game.status = "finished";
  if (game.timer) clearInterval(game.timer);

  const results = Array.from(game.players.entries())
    .map(([id, player]) => ({
      id,
      name: player.name,
      score: player.score,
    }))
    .sort((a, b) => b.score - a.score);

  io.to(gameId).emit("game-ended", { results });
  quizzes.delete(gameId);
}

// New API endpoint to upload and convert Excel to JSON
app.post("/api/upload-excel", upload.single("file"), (req, res) => {
  console.log("uploaded")
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }
    if (!req.query.quizId) {
      return res.status(400).json({ error: "No gameId uploaded" });
    }
    const workbook = xlsx.readFile(req.file.path);
    const sheets = workbook.SheetNames;

    const allData = sheets.flatMap((sheetName) =>
      xlsx.utils.sheet_to_json(workbook.Sheets[sheetName])
    );
    console.log(allData);
    const allDataNew = allData.map((item) => {
      return {
        id: item.Id,
        question: item.Question,
        options: [{id : 0,content : item.Option1,count : 0}, {id : 1,content : item.Option2,count : 0}, {id : 2,content : item.Option3,count : 0}, {id : 3,content : item.Option4,count : 0}],
        correctAnswer: item.Answer - 1, // Adjust answer to zero-based index
      };
    });

    res.json({
      questions: allDataNew,
    });
  } catch (error) {
    res.status(500).json({ error: "Failed to process Excel file" });
  }
});


app.get("/api/qna", (req, res) => {
  if (!req.query.quizId) {
    return res.status(400).json({ error: "No gameId uploaded" });
  }
  // const quiz = quizData[req.query.gameId];
  console.log(quizzes)
  const quiz = quizzes.get(req.query.quizId)
  if(quiz){
    console.log(quiz)
    res.json(quiz.questions);
  }
  if (!quiz) {
    return res.status(404).json({ error: "Game ID not found" });
  }

});

app.get('/push-data', async (req, res) => {
  const quizId = req.query.quizId;
  const quiz = quizzes.get(quizId);
  // const participants = [{name : "revanth",score : 28},{name : "Dharma",score : 78}]
  const participants = Array.from(quiz.players.values());
  console.log(participants)
  const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbw6ydTwmbxRTCdDnhZn___OwHpiIJrDyR2URYMviDNThdbAerUKBC2QyhGJAOFbFC92/exec"
  

  try {
      const response = await axios.post(GOOGLE_SCRIPT_URL, {
          quizId,
          participants
      });
      
      res.status(201).json(response.data);
  } 
  catch (error) {
      console.error('Error adding data to spreadsheet:', error);
      res.status(500).json({ error: 'Error adding data to spreadsheet.' });
  }
});
app.get('*', function (req, res) {
  console.log(__dirname)
  res.sendFile(
    path.join(__dirname, 'dist/index.html')
  );
})
const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
