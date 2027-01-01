'use strict'
// Mono 24 kHz PCM. Each call records its offset and duration in seconds, then its transcript.
const raceCalls={
  formation: [0.0, 3.57, "One last chance to put some heat in those tyres."],
  start: [3.59, 2.67, "And away they go in São Paulo!"],
  wetStart: [6.28, 2.97, "Away they go! Just look at the spray!"],
  pass: [9.27, 3.27, "Oh, what a move! Straight through on the inside!"],
  through: [12.56, 2.37, "That’s beautifully done. A place gained."],
  loss: [14.95, 3.27, "And they’ve lost the position! Can they fight back?"],
  duel: [18.24, 3.57, "Side by side! Neither one wants to give an inch!"],
  pressure: [21.83, 4.17, "That gap is coming down. We’ve got a fight on our hands."],
  bump: [26.02, 1.9, "Oh! They’ve touched!"],
  wall: [27.94, 2.67, "Into the barrier! That’s a heavy one."],
  pit: [30.63, 3.27, "Here they come into the pits. Watch the crew."],
  exit: [33.92, 3.57, "And away! Now it’s a race to the pit exit."],
  rain: [37.51, 2.97, "Here comes the rain. This could change everything."],
  dry: [40.5, 2.67, "There’s a dry line starting to appear."],
  last: [43.19, 3.57, "Final lap at Interlagos. One more time through the esses."],
  win: [46.78, 2.67, "They’ve done it! Victory in São Paulo!"],
  flag: [49.47, 3.57, "There’s the chequered flag! What a race we’ve had here."],
  retire: [53.06, 3.57, "That’s the end of their race. Heartbreak for the team."]
}
