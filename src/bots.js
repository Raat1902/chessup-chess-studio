export const BOT_PROFILES = {
  nova: {
    id: 'nova',
    name: 'Nova',
    rating: 650,
    level: 1,
    avatar: 'N',
    intro: "I'm Nova. I play simple chess and look for easy tactics.",
    playerMove: ['Nice development.', 'I see the idea.', 'That gives me something to think about.'],
    botMove: ['I'll keep it simple.', 'Safe move first.', 'My pieces need better squares.'],
    ahead: ['I like my chances here.', 'Careful, your position is getting a bit loose.'],
    behind: ['I need to defend carefully here.', 'You're putting real pressure on me.'],
    end: ['Good game. Let the review show the turning point.']
  },
  mason: {
    id: 'mason',
    name: 'Mason',
    rating: 1000,
    level: 2,
    avatar: 'M',
    intro: 'I'm Mason. I like solid openings and clean trades.',
    playerMove: ['That's a practical move.', 'You're fighting for the center.', 'I need to challenge that plan.'],
    botMove: ['Development first.', 'This keeps the structure healthy.', 'I'll improve my worst piece.'],
    ahead: ['I have a little pressure now.', 'This position feels comfortable for me.'],
    behind: ['I missed something there.', 'You got the better side of that sequence.'],
    end: ['Good game. The middlegame should be interesting to review.']
  },
  aria: {
    id: 'aria',
    name: 'Aria',
    rating: 1400,
    level: 3,
    avatar: 'A',
    intro: 'I'm Aria. I like active pieces, pins, and initiative.',
    playerMove: ['Interesting. That changes the pawn breaks.', 'I need to check the tactics.', 'That move asks a real question.'],
    botMove: ['Pressure first, material later.', 'I want the initiative.', 'This should keep your king busy.'],
    ahead: ['Your position is getting uncomfortable.', 'My activity is starting to matter.'],
    behind: ['I need practical chances.', 'You found a strong continuation.'],
    end: ['Good fight. The review should make the critical moment clear.']
  },
  atlas: {
    id: 'atlas',
    name: 'Atlas',
    rating: 1800,
    level: 4,
    avatar: 'T',
    intro: 'I'm Atlas. I punish loose pieces and slow plans.',
    playerMove: ['A principled choice.', 'That move has strategic bite.', 'I need precision now.'],
    botMove: ['I prefer the clean continuation.', 'That should reduce your options.', 'Small edges can turn into real edges.'],
    ahead: ['The position is turning in my favor.', 'You need accurate defense here.'],
    behind: ['Strong play. I need complications.', 'I underestimated that idea.'],
    end: ['Good game. The review will show where the edge changed.']
  },
  custom: {
    id: 'custom',
    name: 'Custom',
    rating: 1400,
    level: 3,
    avatar: 'C',
    intro: 'Choose my rating and I'll match it.',
    playerMove: ['Got it.', 'Let me calculate.', 'That gives me a position to solve.'],
    botMove: ['Here's my move.', 'I'll try this.', 'The position keeps moving.'],
    ahead: ['I may be ahead here.', 'This looks comfortable for me.'],
    behind: ['I need to improve fast.', 'You have the edge for now.'],
    end: ['Good game. Check the review for the details.']
  }
};

export function botById(id) {
  return BOT_PROFILES[id] || BOT_PROFILES.aria;
}

export function botLine(bot, bucket) {
  const lines = bot[bucket] || bot.playerMove || ['Good move.'];
  return lines[Math.floor(Math.random() * lines.length)];
}
