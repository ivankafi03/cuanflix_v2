export interface GameConfig {
  enabled: boolean
  energyMax: number
  dailyMaxEarning: number
  adUrl: string
  refillCooldown: number
  refillAmount: number

  // Tap
  tapRatio: number

  // Catch
  catchEnergyCost: number
  catchRatio: number
  catchDuration: number

  // Runner
  runnerEnergyCost: number
  runnerRatio: number

  // Match
  matchEnergyCost: number
  matchRatio: number

  // Flappy
  flappyEnergyCost: number
  flappyRatio: number

  // Snake
  snakeEnergyCost: number
  snakeRatio: number

  // Space
  spaceEnergyCost: number
  spaceRatio: number

  // Jump
  jumpEnergyCost: number
  jumpRatio: number

  // Tower
  towerEnergyCost: number
  towerRatio: number

  // Tictactoe
  tictactoeEnergyCost: number
  tictactoeRatio: number

  // Memory (new)
  memoryEnergyCost: number
  memoryRatio: number

  // Breaker (new)
  breakerEnergyCost: number
  breakerRatio: number

  // Archer (new)
  archerEnergyCost: number
  archerRatio: number

  // Poker (new)
  pokerEnergyCost: number
  pokerRakePercent: number
  pokerChipsPerEnergy: number
  pokerChipToRp: number

  // Soccer
  soccerEnergyCost: number
  soccerRatio: number

  // Bolts (Nuts & Bolts)
  boltsEnergyCost: number
  boltsRatio: number

  // Crash
  crashEnergyCost: number
  crashRatio: number

  // Hit
  hitEnergyCost: number
  hitRatio: number

  // Plinko
  plinkoEnergyCost: number
  plinkoRatio: number

  [key: string]: any
}

export interface GameStatus {
  energy: number
  earnedToday: number
  balance: number
  [key: string]: any
}

export interface GameResult {
  score: number
  reward: number
  xp: number
  message: string
  isLimitReached: boolean
}
