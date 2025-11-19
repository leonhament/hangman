const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

// Serve static files
app.use(express.static('public'));

// Game rooms storage
const gameRooms = new Map();

// Generate random 6-character game code
function generateGameCode() {
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
        code += characters.charAt(Math.floor(Math.random() * characters.length));
    }
    return code;
}

// Create a new game room
function createGameRoom() {
    let code;
    do {
        code = generateGameCode();
    } while (gameRooms.has(code));
    
    const room = {
        code: code,
        players: [],
        gameState: {
            player1: null,
            player2: null,
            currentPlayer: 1,
            gameStarted: false,
            wordsSet: false
        }
    };
    
    gameRooms.set(code, room);
    return room;
}

io.on('connection', (socket) => {
    console.log('New client connected:', socket.id);
    
    // Create a new game room
    socket.on('create-game', (playerName) => {
        const room = createGameRoom();
        
        // Add player to room
        room.players.push({
            id: socket.id,
            name: playerName,
            playerNumber: 1,
            word: '',
            guessedLetters: [],
            wrongGuesses: 0,
            turns: 0,
            completed: false
        });
        
        room.gameState.player1 = room.players[0];
        
        // Join socket room
        socket.join(room.code);
        socket.gameCode = room.code;
        socket.playerNumber = 1;
        
        // Send room code back to creator
        socket.emit('game-created', {
            code: room.code,
            playerNumber: 1
        });
        
        console.log(`Game created with code: ${room.code}`);
    });
    
    // Join an existing game room
    socket.on('join-game', (data) => {
        const { code, playerName } = data;
        const room = gameRooms.get(code.toUpperCase());
        
        if (!room) {
            socket.emit('join-error', 'Game not found');
            return;
        }
        
        if (room.players.length >= 2) {
            socket.emit('join-error', 'Game is full');
            return;
        }
        
        // Add second player to room
        room.players.push({
            id: socket.id,
            name: playerName,
            playerNumber: 2,
            word: '',
            guessedLetters: [],
            wrongGuesses: 0,
            turns: 0,
            completed: false
        });
        
        room.gameState.player2 = room.players[1];
        
        // Join socket room
        socket.join(code.toUpperCase());
        socket.gameCode = code.toUpperCase();
        socket.playerNumber = 2;
        
        // Notify both players
        socket.emit('game-joined', {
            code: code.toUpperCase(),
            playerNumber: 2
        });
        
        io.to(code.toUpperCase()).emit('player-joined', {
            player1: room.gameState.player1.name,
            player2: room.gameState.player2.name
        });
        
        console.log(`Player joined game: ${code.toUpperCase()}`);
    });
    
    // Set words for the game
    socket.on('set-word', (word) => {
        if (!socket.gameCode) return;
        
        const room = gameRooms.get(socket.gameCode);
        if (!room) return;
        
        const player = room.players.find(p => p.id === socket.id);
        if (!player) return;
        
        player.word = word.toUpperCase();
        
        // Check if both players have set their words
        if (room.players.length === 2 && 
            room.players[0].word && 
            room.players[1].word) {
            
            room.gameState.wordsSet = true;
            room.gameState.gameStarted = true;
            
            // Send start signal to both players with their respective words to guess
            io.to(room.players[0].id).emit('game-start', {
                wordToGuess: room.players[1].word,
                currentPlayer: 1
            });
            
            io.to(room.players[1].id).emit('game-start', {
                wordToGuess: room.players[0].word,
                currentPlayer: 1
            });
            
            console.log(`Game ${socket.gameCode} started!`);
        }
    });
    
    // Handle letter guess
    socket.on('guess-letter', (letter) => {
        if (!socket.gameCode) return;
        
        const room = gameRooms.get(socket.gameCode);
        if (!room || !room.gameState.gameStarted) return;
        
        const player = room.players.find(p => p.id === socket.id);
        if (!player || player.playerNumber !== room.gameState.currentPlayer) return;
        
        // Process the guess
        player.guessedLetters.push(letter);
        player.turns++;
        
        // Determine the word the player is guessing
        const targetWord = player.playerNumber === 1 ? 
            room.players[1].word : room.players[0].word;
        
        let correct = targetWord.includes(letter);
        if (!correct) {
            player.wrongGuesses++;
        }
        
        // Check if word is complete
        const wordComplete = targetWord.split('').every(l => 
            player.guessedLetters.includes(l)
        );
        
        // Check if player failed (6 wrong guesses)
        const failed = player.wrongGuesses >= 6;
        
        if (wordComplete || failed) {
            player.completed = true;
        }
        
        // Send update to both players
        io.to(socket.gameCode).emit('game-update', {
            currentPlayer: room.gameState.currentPlayer,
            player1: {
                name: room.players[0].name,
                turns: room.players[0].turns,
                guessedLetters: room.players[0].guessedLetters,
                wrongGuesses: room.players[0].wrongGuesses,
                completed: room.players[0].completed
            },
            player2: {
                name: room.players[1].name,
                turns: room.players[1].turns,
                guessedLetters: room.players[1].guessedLetters,
                wrongGuesses: room.players[1].wrongGuesses,
                completed: room.players[1].completed
            }
        });
        
        // Check if both players are done
        if (room.players[0].completed && room.players[1].completed) {
            // Determine winner
            let winner;
            if (room.players[0].wrongGuesses >= 6 && room.players[1].wrongGuesses >= 6) {
                winner = room.players[0].turns < room.players[1].turns ? 1 : 2;
            } else if (room.players[0].wrongGuesses >= 6) {
                winner = 2;
            } else if (room.players[1].wrongGuesses >= 6) {
                winner = 1;
            } else {
                winner = room.players[0].turns < room.players[1].turns ? 1 : 
                         room.players[0].turns > room.players[1].turns ? 2 : 0;
            }
            
            io.to(socket.gameCode).emit('game-over', {
                winner: winner,
                player1Stats: {
                    name: room.players[0].name,
                    turns: room.players[0].turns,
                    word: room.players[1].word,
                    completed: room.players[0].wrongGuesses < 6
                },
                player2Stats: {
                    name: room.players[1].name,
                    turns: room.players[1].turns,
                    word: room.players[0].word,
                    completed: room.players[1].wrongGuesses < 6
                }
            });
            
            // Clean up the room after a delay
            setTimeout(() => {
                gameRooms.delete(socket.gameCode);
            }, 60000); // Keep room for 1 minute after game ends
        }
    });
    
    // Handle player switching turns
    socket.on('switch-turn', () => {
        if (!socket.gameCode) return;
        
        const room = gameRooms.get(socket.gameCode);
        if (!room || !room.gameState.gameStarted) return;
        
        room.gameState.currentPlayer = room.gameState.currentPlayer === 1 ? 2 : 1;
        
        io.to(socket.gameCode).emit('turn-switched', {
            currentPlayer: room.gameState.currentPlayer
        });
    });
    
    // Handle disconnect
    socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
        
        if (socket.gameCode) {
            const room = gameRooms.get(socket.gameCode);
            if (room) {
                // Notify other player
                socket.to(socket.gameCode).emit('player-disconnected');
                
                // Clean up room
                gameRooms.delete(socket.gameCode);
            }
        }
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log(`Open http://localhost:${PORT} in your browser`);
});
