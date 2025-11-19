# Online Multiplayer Hangman Game

A real-time, two-player Hangman game that works over the internet using game codes for matchmaking.

## Features

- **Game Codes**: Players create or join games using 6-character codes
- **Real-time Gameplay**: Live updates using WebSocket connections
- **Turn-based System**: Players take turns guessing their assigned words
- **Score Tracking**: Winner determined by fewest turns used
- **Responsive Design**: Works on desktop and mobile devices

## How to Play

1. **Player 1** creates a game and receives a unique game code
2. **Player 2** joins using the game code
3. Both players secretly enter words for each other to guess
4. Players take turns guessing their assigned words
5. The player who uses fewer turns wins!

## Local Setup

### Prerequisites
- Node.js (v14 or higher)
- npm (comes with Node.js)

### Installation

1. Navigate to the project directory:
```bash
cd hangman-server
```

2. Install dependencies:
```bash
npm install
```

3. Start the server:
```bash
npm start
```

4. Open your browser and go to:
```
http://localhost:3000
```

5. Share your computer's IP address with friends to play over local network:
```
http://YOUR_LOCAL_IP:3000
```

## Deployment Options

### Option 1: Deploy to Render (Free)

1. Create account at [render.com](https://render.com)
2. Create a new Web Service
3. Connect your GitHub repository
4. Configure:
   - Build Command: `npm install`
   - Start Command: `npm start`
5. Deploy!

### Option 2: Deploy to Railway

1. Create account at [railway.app](https://railway.app)
2. Create new project from GitHub
3. Railway will auto-detect Node.js and deploy
4. Get your public URL from the Settings tab

### Option 3: Deploy to Heroku

1. Install Heroku CLI
2. Create a `Procfile` with content: `web: node server.js`
3. Run:
```bash
heroku create your-app-name
git push heroku main
```

### Option 4: Deploy to Glitch

1. Go to [glitch.com](https://glitch.com)
2. Create new project → Import from GitHub
3. Your app will be live at `https://your-project-name.glitch.me`

### Option 5: Deploy to Replit

1. Create account at [replit.com](https://replit.com)
2. Create new Repl → Import from GitHub
3. Click "Run" and your app will be hosted automatically

## Environment Variables

For production, you may want to set:
- `PORT`: Server port (default: 3000)

## Game Architecture

- **Frontend**: HTML5, CSS3, JavaScript, Socket.io Client
- **Backend**: Node.js, Express, Socket.io
- **Communication**: WebSockets for real-time updates
- **State Management**: Server-side game state with room-based isolation

## Game Flow

1. **Menu** → Create or Join game
2. **Waiting Room** → Share code and wait for opponent
3. **Word Setup** → Both players set secret words
4. **Game** → Take turns guessing letters
5. **Results** → Show winner based on turn count

## Security Features

- Game codes are randomly generated and unique
- Words are never sent to the wrong player
- Rooms are cleaned up after games end
- Input validation on both client and server

## Troubleshooting

- **Connection Issues**: Check firewall settings for port 3000
- **Can't Join Game**: Ensure game code is entered correctly (case-insensitive)
- **Game Not Starting**: Both players must submit their words

## Future Enhancements

- Difficulty levels (word categories)
- Tournament mode
- Spectator mode
- Chat feature
- Word hints
- Statistics tracking
- Custom word lists

## License

MIT