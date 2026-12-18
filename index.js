import { createServer } from "http";
import { Server } from "socket.io";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import xlsx from "xlsx";
import express from "express";
import multer from "multer";
import cors from "cors";
import axios from "axios";
import dotenv from 'dotenv';
import bodyParser from 'body-parser';
import path from 'path';
import fs from 'fs';
import CryptoJS from "crypto-js";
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
const normalizeGameId = (id) => String(id || "").trim().toUpperCase();

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("create-game", ({ gameId, questions }) => {
    gameId = normalizeGameId(gameId);
    let game = quizzes.get(gameId);
    if (!game) {
      game = {
        host: socket.id,
        players: new Map(),
        questions: questions || [],
        currentQuestion: 0,
        status: "waiting",
        timer: null,
        timerVal: 10,
      };
      quizzes.set(gameId, game);
    } else {
      game.host = socket.id;
      game.questions = questions || [];
      game.currentQuestion = 0;
      game.status = "waiting";
      game.timerVal = 10;
      if (game.timer) {
        clearInterval(game.timer);
        game.timer = null;
      }
    }
    socket.join(gameId);
    console.log(`Game created/updated: ${gameId}, current players: ${game.players.size}`);
  });

  socket.on("create", ({ gameId }, callback) => {
    gameId = normalizeGameId(gameId);
    console.log("create room request:", gameId);

    if (!gameId || !/^[A-Z0-9]+$/.test(gameId)) {
      if (typeof callback === "function") {
        callback({ success: false, error: "Quiz ID must contain only uppercase letters and numbers" });
      }
      return;
    }

    if (quizzes.has(gameId)) {
      callback({ success: false, error: "Quiz Id already exists" });
      return;
    }

    quizzes.set(gameId, {
      host: socket.id,
      players: new Map(),
      questions: [],
      currentQuestion: 0,
      status: "waiting",
      timer: null,
      timerVal: 10,
    });
    socket.join(gameId);
    console.log(`Room registered in memory: ${gameId}`);
    callback({ success: true });
  });

  socket.on("verify-room", (quizId, callback) => {
    quizId = normalizeGameId(quizId);
    if (quizzes.has(quizId)) {
      socket.join(quizId);
      if (typeof callback === "function") callback({ success: true });
    } else {
      if (typeof callback === "function") callback({ success: false });
    }
  });

  socket.on("rejoin-game", ({ gameId, role, playerId }, callback) => {
    gameId = normalizeGameId(gameId);
    if (!quizzes.has(gameId)) {
      if (typeof callback === "function") {
        callback({ success: false, error: "Quiz not found" });
      }
      return;
    }

    const game = quizzes.get(gameId);
    socket.join(gameId);

    if (role === "admin") {
      game.host = socket.id;
    }

    const playersList = Array.from(game.players.values()).map((p) => ({
      name: p.name,
      score: p.score,
      userId: p.userId,
      profilePic: p.profilePic,
    }));

    const currentQuestionData = game.questions[game.currentQuestion] || null;
    const isFinalQuestion =
      game.questions.length > 0 && game.currentQuestion === game.questions.length - 1;

    let playerInfo = null;
    if (playerId && game.players) {
      const p =
        game.players.get(Number(playerId)) ||
        game.players.get(playerId) ||
        game.players.get(String(playerId));
      if (p) {
        const sorted = [...playersList].sort((a, b) => b.score - a.score);
        const rankIdx = sorted.findIndex((sp) => String(sp.userId) === String(playerId));
        playerInfo = {
          name: p.name,
          score: p.score,
          userId: p.userId,
          rank: rankIdx !== -1 ? rankIdx + 1 : 1,
          answeredCurrentQuestion:
            p.answeredQuestions && currentQuestionData
              ? p.answeredQuestions.has(currentQuestionData.id) ||
                p.answeredQuestions.has(String(currentQuestionData.id)) ||
                p.answeredQuestions.has(`idx_${game.currentQuestion}`)
              : false,
        };
      }
    }

    if (typeof callback === "function") {
      callback({
        success: true,
        gameStatus: game.status,
        currentQuestionIndex: game.currentQuestion,
        currentQuestion: currentQuestionData,
        isFinalQuestion,
        totalQuestions: game.questions.length,
        timeLeft: game.timerVal,
        players: playersList,
        player: playerInfo,
        questions: role === "admin" ? game.questions : undefined,
      });
    }
  });

  socket.on("question-status", ({ gameId, currentQuestion }, callback) => {
    gameId = normalizeGameId(gameId);
    const game = quizzes.get(gameId);
    if (!game) {
      callback({ success: false, error: "Quiz not found" });
      return;
    }
    const totalPlayers = game.players.size;
    const question = game.questions[game.currentQuestion];
    if (question && question.id === currentQuestion.id) {
      callback({ success: true, question: question, totalPlayers: totalPlayers });
      return;
    }
    callback({ success: false, error: "Question mismatch" });
  });

  socket.on("getAnswerIndex", ({ gameId, currentQuestion }) => {
    gameId = normalizeGameId(gameId);
    const game = quizzes.get(gameId);
    if (!game) return;

    const question = game.questions[game.currentQuestion];
    if (question && question.id === currentQuestion.id) {
      io.to(gameId).emit("getAnswerIndex", gameId, question.correctAnswer);
    }
  });

  socket.on("join-game", ({ gameId, playerId, playerName, email }, callback) => {
    gameId = normalizeGameId(gameId);

    if (!gameId || !/^[A-Z0-9]+$/.test(gameId)) {
      callback({ success: false, error: "Room Code must contain only uppercase letters and numbers" });
      return;
    }

    const game = quizzes.get(gameId);

    if (!game) {
      callback({ success: false, error: "Quiz not found" });
      return;
    }

    const trimmedName = (playerName || "").trim();
    if (!trimmedName) {
      callback({ success: false, error: "Player name is required" });
      return;
    }

    const pId = Number(playerId);
    if (game.players.has(pId) || game.players.has(playerId)) {
      callback({ success: false, error: "Player session already exists" });
      return;
    }

    // Case-insensitive duplicate name check
    const normalizedName = trimmedName.toLowerCase();
    const isDuplicate = Array.from(game.players.values()).some(
      (p) => (p.name || "").trim().toLowerCase() === normalizedName
    );

    if (isDuplicate) {
      callback({ success: false, error: "Username already taken" });
      return;
    }

    const playerData = {
      userId: pId,
      name: trimmedName,
      email: email,
      score: 0,
    };

    game.players.set(pId, playerData);
    socket.join(gameId);

    io.to(gameId).emit("player-joined", playerData, gameId);
    callback({ success: true });
  });

  socket.on("status", ({ gameId, playerId }, callback) => {
    gameId = normalizeGameId(gameId);
    if (quizzes.has(gameId)) {
      const quiz = quizzes.get(gameId);
      const player = quiz.players.get(Number(playerId)) || quiz.players.get(playerId) || quiz.players.get(String(playerId));
      if (player) {
        const playerArray = Array.from(quiz.players.values());
        const sortedPlayers = playerArray.sort((a, b) => b.score - a.score);
        const playerIndex = sortedPlayers.findIndex((p) => String(p.userId) === String(playerId));
        callback({
          success: true,
          player: {
            score: sortedPlayers[playerIndex]?.score ?? player.score,
            rank: playerIndex !== -1 ? playerIndex + 1 : 1,
          },
        });
        return;
      }
    }
    callback({ success: false, error: "Quiz or player not found" });
  });

  socket.on("game-action", ({ gameId, action }) => {
    gameId = normalizeGameId(gameId);
    console.log("Game action:", gameId, action);
    const game = quizzes.get(gameId);
    if (!game) return;

    switch (action) {
      case "start":
        if (game.status === "paused") {
          game.status = "playing";
          io.to(gameId).emit("game-started", gameId);
          if (game.timer) clearInterval(game.timer);
          let timeLeft = game.timerVal;
          game.timer = setInterval(() => {
            if (timeLeft > 0) {
              timeLeft--;
              game.timerVal = timeLeft;
              io.to(gameId).emit("timer", timeLeft, gameId);
            }
            if (timeLeft <= 0) {
              clearInterval(game.timer);
              game.timer = null;
            }
          }, 1000);
        } else {
          game.status = "playing";
          io.to(gameId).emit("game-started", gameId);
          startQuestion(gameId, "start");
        }
        break;
      case "pause":
        game.status = "paused";
        if (game.timer) {
          clearInterval(game.timer);
          game.timer = null;
        }
        io.to(gameId).emit("game-paused", gameId);
        break;
      case "next":
        game.status = "playing";
        game.currentQuestion++;
        if (game.currentQuestion < game.questions.length) {
          io.to(gameId).emit("game-started", gameId);
          game.timerVal = 10;
          startQuestion(gameId, "next");
        } else {
          endGame(gameId);
        }
        break;
      case "end":
        endGame(gameId);
        break;
    }
  });

  socket.on("admin-logout", ({ gameId }) => {
    gameId = normalizeGameId(gameId);
    if (!gameId) return;
    io.to(gameId).emit("admin-logout", gameId);
    endGame(gameId);
  });

  socket.on("submit-answer", ({ gameId, questionId, answer, playerId }) => {
    gameId = normalizeGameId(gameId);
    const game = quizzes.get(gameId);
    if (!game || game.status !== "playing") return;

    const player = game.players.get(Number(playerId)) || game.players.get(playerId) || game.players.get(String(playerId));
    if (!player) return;

    const currentIdx = game.currentQuestion;
    const question = game.questions[currentIdx];
    if (!question) return;

    // Validate questionId if provided, allowing for string/number conversions or index fallback
    if (
      questionId !== undefined &&
      questionId !== null &&
      question.id !== undefined &&
      question.id !== null &&
      String(question.id) !== String(questionId) &&
      questionId !== `idx_${currentIdx}`
    ) {
      return;
    }

    if (!player.answeredQuestions) {
      player.answeredQuestions = new Set();
    }

    const questionIndexKey = `idx_${currentIdx}`;
    const questionIdKey = question.id !== undefined && question.id !== null ? String(question.id) : null;

    if (
      player.answeredQuestions.has(questionIndexKey) ||
      (questionIdKey && (player.answeredQuestions.has(questionIdKey) || player.answeredQuestions.has(question.id)))
    ) {
      return;
    }

    player.answeredQuestions.add(questionIndexKey);
    if (questionIdKey) {
      player.answeredQuestions.add(questionIdKey);
      player.answeredQuestions.add(question.id);
    }
    if (questionId !== undefined && questionId !== null) {
      player.answeredQuestions.add(questionId);
      player.answeredQuestions.add(String(questionId));
    }

    const numericAnswer = Number(answer);
    game.questions[currentIdx].options = question.options.map((option) =>
      Number(option.id) === numericAnswer ? { ...option, count: option.count + 1 } : option
    );

    if (numericAnswer === Number(question.correctAnswer)) {
      const serverScore = Math.max(0, game.timerVal) * 10;
      player.score += serverScore;
      io.to(gameId).emit("score-update", {
        playerId: player.userId || playerId,
        newScore: player.score,
      }, gameId);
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

// async function saveToExcel(quiz,quizId) {
//   const participants = Array.from(quiz.players.values());
//   const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxtBL-r33P2hdxjg7SnefuLt-Mk7Eg5NGTabMn-AfHQ8gTS0WkN_mcQpOMXaffyDo42/exec"
//   
//   try {
//       const response = await axios.post(GOOGLE_SCRIPT_URL, {
//           quizId,
//           participants
//       });
//       console.log("data added successfully")
//   } 
//   catch (error) {
//       console.error('Error adding data to spreadsheet:', error);
//   }
// }


function startQuestion(gameId, type) {
  const game = quizzes.get(gameId);
  if (!game) return;
  const question = game.questions[game.currentQuestion];
  const isFinalQuestion = game.currentQuestion === game.questions.length - 1;

  if (game.timer) {
    clearInterval(game.timer);
    game.timer = null;
  }

  game.timerVal = 10;
  io.to(gameId).emit("question", question, game.timerVal, type, isFinalQuestion, gameId);

  let timeLeft = game.timerVal;
  game.timer = setInterval(() => {
    if (timeLeft > 0) {
      timeLeft--;
      game.timerVal = timeLeft;
      io.to(gameId).emit("timer", timeLeft, gameId);
    }
    if (timeLeft <= 0) {
      clearInterval(game.timer);
      game.timer = null;
    }
  }, 1000);
}

function endGame(gameId) {
  const game = quizzes.get(gameId);
  if (!game) return;

  game.status = "finished";
  if (game.timer) {
    clearInterval(game.timer);
    game.timer = null;
  }

  const results = Array.from(game.players.entries())
    .map(([id, player]) => ({
      id,
      name: player.name,
      score: player.score,
    }))
    .sort((a, b) => b.score - a.score);

  io.to(gameId).emit("end", gameId);
  io.to(gameId).emit("game-ended", { results });
  // saveToExcel(game, gameId);

  // Retain game state for 60 seconds so finishing players can query status before teardown
  setTimeout(() => {
    quizzes.delete(gameId);
    console.log(`Game ${gameId} cleaned up from memory`);
  }, 60000);
}

// New API endpoint to upload and convert Excel to JSON
app.post("/api/upload-excel", upload.single("file"), (req, res) => {
  console.log("uploaded");
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }
    if (!req.query.quizId) {
      return res.status(400).json({ error: "No gameId uploaded" });
    }
    const workbook = xlsx.readFile(req.file.path);
    // Safely remove the temp file after reading into memory
    try {
      fs.unlinkSync(req.file.path);
    } catch (err) {
      console.error("Error deleting uploaded temp file:", err);
    }

    const sheets = workbook.SheetNames;

    const allData = sheets.flatMap((sheetName) =>
      xlsx.utils.sheet_to_json(workbook.Sheets[sheetName])
    );
    const allDataNew = allData.map((item, index) => {
      return {
        id: item.Id ?? item.id ?? item.ID ?? index + 1,
        question: item.Question,
        options: [
          { id: 0, content: item.Option1, count: 0 },
          { id: 1, content: item.Option2, count: 0 },
          { id: 2, content: item.Option3, count: 0 },
          { id: 3, content: item.Option4, count: 0 },
        ],
        correctAnswer: Number(item.Answer) - 1, // Adjust answer to zero-based index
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
  const quiz = quizzes.get(req.query.quizId)
  if(quiz){
    res.json(quiz.questions);
  }
  if (!quiz) {
    return res.status(404).json({ error: "Game ID not found" });
  }

});

app.post("/api/hubble-login", async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ message: "Username and password are required" });
    }
    const hubbleServerUrl = process.env.HUBBLE_SERVER_URL || process.env.VITE_HUBBLE_SERVER_URL;
    const hubbleKey = process.env.HUBBLE_KEY || process.env.VITE_HUBBLE_KEY;

    if (!hubbleServerUrl || !hubbleKey) {
      return res.status(500).json({ message: "Hubble authentication configuration missing on server" });
    }

    const key = CryptoJS.enc.Utf8.parse(hubbleKey);
    const iv = CryptoJS.enc.Utf8.parse(hubbleKey);
    const encryptedLoginId = CryptoJS.AES.encrypt(CryptoJS.enc.Utf8.parse(username), key, {
      keySize: 128 / 8,
      iv: iv,
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    }).toString();
    const encryptedPassword = CryptoJS.AES.encrypt(CryptoJS.enc.Utf8.parse(password), key, {
      keySize: 128 / 8,
      iv: iv,
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    }).toString();

    const response = await axios.post(
      `${hubbleServerUrl}/employee/login`,
      {
        loginId: encryptedLoginId,
        password: encryptedPassword,
      },
      {
        headers: { "Content-Type": "application/json" },
      }
    );

    return res.status(response.status).json(response.data);
  } catch (err) {
    if (err.response) {
      return res.status(err.response.status).json(err.response.data);
    }
    return res.status(500).json({ message: "Hubble login request failed", error: err.message });
  }
});

// app.get('/push-data', async (req, res) => {
//   const quizId = req.query.quizId;
//   const quiz = quizzes.get(quizId);
//   // const participants = [{name : "revanth",score : 28},{name : "Dharma",score : 78}]
//   const participants = Array.from(quiz.players.values());
//   const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbw6ydTwmbxRTCdDnhZn___OwHpiIJrDyR2URYMviDNThdbAerUKBC2QyhGJAOFbFC92/exec"
//   
//   try {
//       const response = await axios.post(GOOGLE_SCRIPT_URL, {
//           quizId,
//           participants
//       });
//       
//       res.status(201).json(response.data);
//   } 
//   catch (error) {
//       console.error('Error adding data to spreadsheet:', error);
//       res.status(500).json({ error: 'Error adding data to spreadsheet.' });
//   }
// });
app.get('*', function (req, res) {
  res.sendFile(
    path.join(__dirname, 'dist/index.html')
  );
})
const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
