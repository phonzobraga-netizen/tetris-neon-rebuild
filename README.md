# Tetris Neon Rebuild

## Description
Tetris Neon Rebuild is a modern browser remake with hold piece management, ghost projection, and level-scaled gravity.

## Features
- Classic 10x20 board simulation
- Hold mechanic (`C`) with single-hold lock per drop
- Ghost piece projection for precision drops
- Hard drop and soft drop support
- Line clears, score table, and level speed scaling
- Unit-tested engine logic
- Static Vercel-ready deployment setup

## Run
```bash
cd tetris-neon-rebuild
npm run dev
```
Open `http://127.0.0.1:8107/tetris-neon-rebuild/index.html`.

## Test
```bash
cd tetris-neon-rebuild
npm test
```

## Deploy
```bash
cd tetris-neon-rebuild
npx vercel --prod
```

## Inspiration
- https://github.com/jakesgordon/javascript-tetris

## Structure
```text
tetris-neon-rebuild/
  index.html
  styles.css
  app.js
  src/
    tetrisEngine.js
  tests/
    tetrisEngine.test.js
  package.json
  vercel.json
  README.md
```
