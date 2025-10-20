import Phaser from 'phaser';
import {
  GameStateResponse,
  ChoiceResponse,
  CommunityResponse,
  UserRealityState,
  ChoiceOption,
  ButterflyEffect
} from "../shared/types/api.js";

// Game state management
class GameState {
  public userState: UserRealityState | null = null;
  public currentChoice: ChoiceOption | null = null;
  public username: string = 'anonymous';
  public subreddit: string = 'test';
  public isLoading: boolean = true;
  public error: string | null = null;

  constructor() {
    // Extract username and subreddit from URL or context
    // For now, use mock values - will be replaced with actual Reddit context
    this.username = 'testuser';
    this.subreddit = 'test_wardaddy_dev';
  }
}

// API client for communicating with server
class ButterflyAPI {
  async getGameState(subreddit: string, username: string): Promise<GameStateResponse> {
    const response = await fetch(`/api/game/state/${subreddit}/${username}`);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return response.json();
  }

  async makeChoice(username: string, subreddit: string, choice: 'A' | 'B', choiceId: string): Promise<ChoiceResponse> {
    const response = await fetch('/api/game/choice', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ username, subreddit, choice, choiceId }),
    });
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return response.json();
  }

  async getCommunityStats(subreddit: string): Promise<CommunityResponse> {
    const response = await fetch(`/api/game/community/${subreddit}`);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return response.json();
  }
}

// Main Phaser.js game scene
class ButterflyGameScene extends Phaser.Scene {
  private gameState: GameState;
  private api: ButterflyAPI;
  private ambientEmitter!: Phaser.GameObjects.Particles.ParticleEmitter;

  constructor() {
    super({ key: 'ButterflyGameScene' });
    this.gameState = new GameState();
    this.api = new ButterflyAPI();
  }

  preload() {
    // Create simple colored rectangles for particles
    this.load.image('particle', 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==');
  }

  create() {
    // Set up responsive scaling
    this.scale.on('resize', this.handleResize, this);

    // Create ambient particle emitter
    this.ambientEmitter = this.add.particles(this.scale.width / 2, this.scale.height / 2, 'particle', {
      x: { min: 0, max: this.scale.width },
      y: { min: 0, max: this.scale.height },
      speed: { min: 10, max: 30 },
      scale: { start: 0.1, end: 0.3 },
      alpha: { start: 0.3, end: 0 },
      lifespan: 3000,
      frequency: 200,
      tint: 0xFFFFFF
    });

    // Set up periodic updates
    this.time.addEvent({
      delay: 2000, // Update every 2 seconds
      callback: this.updateGameState,
      callbackScope: this,
      loop: true
    });

    // Initial game state load
    this.loadInitialState();
  }

  private handleResize() {
    // Update particle emitter bounds
    if (this.ambientEmitter) {
      this.ambientEmitter.setPosition(this.scale.width / 2, this.scale.height / 2);
    }
  }

  private async loadInitialState() {
    try {
      const response = await this.api.getGameState(this.gameState.subreddit, this.gameState.username);
      this.gameState.userState = response.userState;
      this.gameState.currentChoice = response.availableChoice;
      this.gameState.isLoading = false;
      this.gameState.error = null;

      this.updateVisuals();
      this.updateUI();
      this.hideLoadingScreen();
    } catch (error) {
      console.error('Failed to load initial state:', error);
      this.gameState.error = error instanceof Error ? error.message : 'Unknown error';
      this.gameState.isLoading = false;
      this.showError(this.gameState.error);
    }
  }

  private async updateGameState() {
    if (this.gameState.isLoading) return;

    try {
      const response = await this.api.getGameState(this.gameState.subreddit, this.gameState.username);
      this.gameState.userState = response.userState;

      // Only update choice if user has choices remaining
      if (response.userState.choicesRemaining > 0 && response.availableChoice) {
        this.gameState.currentChoice = response.availableChoice;
      }

      this.updateVisuals();
      this.updateUI();
    } catch (error) {
      console.error('Failed to update game state:', error);
      // Don't show error for periodic updates, just log it
    }
  }

  private updateVisuals() {
    if (!this.gameState.userState) return;

    const { temperature, energy, inspiration } = this.gameState.userState;

    // Update background color based on temperature
    const tempColor = this.getTemperatureColor(temperature);
    this.cameras.main.setBackgroundColor(tempColor);

    // Update particle system based on energy and inspiration
    this.updateParticles(energy, inspiration, temperature);
  }

  private getTemperatureColor(temperature: number): number {
    // Map temperature (-1 to 1) to color (blue to red)
    const normalizedTemp = (temperature + 1) / 2; // 0 to 1
    const red = Math.floor(normalizedTemp * 255);
    const blue = Math.floor((1 - normalizedTemp) * 255);
    const green = Math.floor(128 + (Math.sin(normalizedTemp * Math.PI) * 64));

    return (red << 16) | (green << 8) | blue;
  }

  private updateParticles(energy: number, inspiration: number, temperature: number) {
    // Update particle density based on energy
    const density = Math.max(0.1, 0.5 + (energy * 0.5));
    this.ambientEmitter.setFrequency(200 / density);

    // Update particle color based on temperature
    const particleColor = this.getTemperatureColor(temperature * 0.5);
    this.ambientEmitter.particleTint = particleColor;

    // Update particle movement based on inspiration
    const speed = Math.max(10, 20 + (inspiration * 20));
    this.ambientEmitter.speedX = { min: -speed, max: speed };
    this.ambientEmitter.speedY = { min: -speed, max: speed };
  }

  private updateUI() {
    if (!this.gameState.userState) return;

    const { username, choicesRemaining, temperature, energy, inspiration } = this.gameState.userState;

    // Update user info
    this.updateElement('username', username);
    this.updateElement('choices-count', choicesRemaining.toString());

    // Update state bars
    this.updateStateBar('temperature-bar', temperature);
    this.updateStateBar('energy-bar', energy);
    this.updateStateBar('inspiration-bar', inspiration);

    // Show/hide choice panel
    if (choicesRemaining > 0 && this.gameState.currentChoice) {
      this.showChoicePanel();
    } else {
      this.hideChoicePanel();
    }
  }

  private updateElement(id: string, text: string) {
    const element = document.getElementById(id);
    if (element) {
      element.textContent = text;
    }
  }

  private updateStateBar(id: string, value: number) {
    const element = document.getElementById(id);
    if (element) {
      // Convert -1 to 1 range to 0 to 100%
      const percentage = ((value + 1) / 2) * 100;
      element.style.width = `${Math.max(0, Math.min(100, percentage))}%`;

      // Update color based on value
      const hue = value > 0 ? 120 : 0; // Green for positive, red for negative
      element.style.background = `hsl(${hue}, 70%, 50%)`;
    }
  }

  private showChoicePanel() {
    const panel = document.getElementById('choice-panel');
    const choiceA = document.getElementById('choice-a');
    const choiceB = document.getElementById('choice-b');

    if (panel && choiceA && choiceB && this.gameState.currentChoice) {
      panel.style.display = 'block';

      // Update choice A
      const choiceAText = choiceA.querySelector('.choice-text') as HTMLElement;
      const choiceADesc = choiceA.querySelector('.choice-description') as HTMLElement;
      if (choiceAText) choiceAText.textContent = this.gameState.currentChoice.optionA.text;
      if (choiceADesc) choiceADesc.textContent = this.gameState.currentChoice.optionA.description;
      choiceA.style.borderColor = this.gameState.currentChoice.optionA.visualHint;

      // Update choice B
      const choiceBText = choiceB.querySelector('.choice-text') as HTMLElement;
      const choiceBDesc = choiceB.querySelector('.choice-description') as HTMLElement;
      if (choiceBText) choiceBText.textContent = this.gameState.currentChoice.optionB.text;
      if (choiceBDesc) choiceBDesc.textContent = this.gameState.currentChoice.optionB.description;
      choiceB.style.borderColor = this.gameState.currentChoice.optionB.visualHint;

      // Add click handlers
      choiceA.onclick = () => this.makeChoice('A');
      choiceB.onclick = () => this.makeChoice('B');
    }
  }

  private hideChoicePanel() {
    const panel = document.getElementById('choice-panel');
    if (panel) {
      panel.style.display = 'none';
    }
  }

  private async makeChoice(choice: 'A' | 'B') {
    if (!this.gameState.currentChoice || !this.gameState.userState) return;

    try {
      this.hideChoicePanel();

      const response = await this.api.makeChoice(
        this.gameState.username,
        this.gameState.subreddit,
        choice,
        this.gameState.currentChoice.id
      );

      // Update game state with response
      this.gameState.userState = response.newUserState;
      this.gameState.currentChoice = null; // Clear current choice

      // Show butterfly effect animation
      this.showButterflyEffect(response.butterfly);

      // Show narrative if available
      if (response.narrative) {
        this.showNarrative(response.narrative);
      }

      this.updateVisuals();
      this.updateUI();
    } catch (error) {
      console.error('Failed to make choice:', error);
      this.showError(error instanceof Error ? error.message : 'Failed to make choice');
    }
  }

  private showButterflyEffect(_butterfly: ButterflyEffect) {
    // Create butterfly effect particle animation
    const butterflyEmitter = this.add.particles(this.scale.width / 2, this.scale.height / 2, 'particle', {
      speed: { min: 50, max: 100 },
      scale: { start: 0.2, end: 0.8 },
      alpha: { start: 1, end: 0 },
      lifespan: 3000,
      quantity: 15,
      tint: [0xFF6B6B, 0x4A90E2, 0x32CD32, 0xFF69B4, 0xFFD700]
    });

    // Remove emitter after animation
    this.time.delayedCall(3000, () => {
      butterflyEmitter.destroy();
    });
  }

  private showNarrative(text: string) {
    const panel = document.getElementById('narrative-panel');
    const textElement = document.getElementById('narrative-text');
    const closeButton = document.getElementById('narrative-close');

    if (panel && textElement && closeButton) {
      textElement.textContent = text;
      panel.style.display = 'block';

      closeButton.onclick = () => {
        panel.style.display = 'none';
      };

      // Auto-hide after 5 seconds
      this.time.delayedCall(5000, () => {
        panel.style.display = 'none';
      });
    }
  }

  private hideLoadingScreen() {
    const loadingScreen = document.getElementById('loading-screen');
    const gameContainer = document.getElementById('game-container');
    const uiOverlay = document.getElementById('ui-overlay');

    if (loadingScreen) loadingScreen.style.display = 'none';
    if (gameContainer) gameContainer.style.display = 'block';
    if (uiOverlay) uiOverlay.style.display = 'block';
  }

  private showError(message: string) {
    const errorPanel = document.getElementById('error-panel');
    const errorMessage = document.getElementById('error-message');
    const retryButton = document.getElementById('retry-button');

    if (errorPanel && errorMessage && retryButton) {
      errorMessage.textContent = message;
      errorPanel.style.display = 'block';

      retryButton.onclick = () => {
        errorPanel.style.display = 'none';
        this.gameState.isLoading = true;
        this.loadInitialState();
      };
    }
  }
}

// Phaser game configuration
const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: window.innerWidth,
  height: window.innerHeight,
  parent: 'game-container',
  backgroundColor: '#667eea',
  scene: ButterflyGameScene,
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false
    }
  }
};

// Initialize the game when the page loads
window.addEventListener('load', () => {
  new Phaser.Game(config);
});
