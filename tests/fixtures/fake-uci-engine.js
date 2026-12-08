'use strict';

// Local UCI stand-in used by tests/b5.ts. It never downloads a model or needs
// a real Pikafish/NNUE build. B5_UCI_MOVES supplies the bestmove sequence in
// the same order as the test's fixed positions.
import readline from 'node:readline';

const input = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
const moves = (process.env.B5_UCI_MOVES || '')
  .split(',')
  .map((value) => value.trim())
  .filter((value) => value.length > 0);
const mode = process.env.B5_UCI_MODE || 'respond';
const delayMs = Number(process.env.B5_UCI_DELAY_MS || '5');
let searchTimer = null;
let moveIndex = 0;

function send(line) {
  process.stdout.write(line + '\n');
}

function clearSearch() {
  if (searchTimer !== null) {
    clearTimeout(searchTimer);
    searchTimer = null;
  }
}

function startSearch() {
  clearSearch();
  if (mode === 'timeout') {
    send('info depth 1 score cp 0 nodes 1');
    return;
  }
  const answer = () => {
    const move = moveIndex < moves.length ? moves[moveIndex] : '(none)';
    moveIndex += 1;
    send('bestmove ' + move);
    searchTimer = null;
  };
  if (mode === 'slow') {
    searchTimer = setTimeout(answer, Math.max(delayMs, 5000));
    return;
  }
  searchTimer = setTimeout(answer, Math.max(0, delayMs));
}

input.on('line', (rawLine) => {
  const line = rawLine.trim();
  if (line === 'uci') {
    send('id name B5 Fake Pikafish');
    send('id author xiangqi tests');
    send('option name EvalFile type string default <empty>');
    send('uciok');
    return;
  }
  if (line === 'isready') {
    send('readyok');
    return;
  }
  if (line.startsWith('setoption') || line === 'ucinewgame') {
    return;
  }
  if (line.startsWith('position ')) {
    return;
  }
  if (line.startsWith('go ')) {
    startSearch();
    return;
  }
  if (line === 'stop') {
    clearSearch();
    return;
  }
  if (line === 'quit') {
    clearSearch();
    input.close();
    process.exit(0);
  }
});

process.on('SIGTERM', () => {
  clearSearch();
  process.exit(0);
});
