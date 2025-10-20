import { describe, test, expect, beforeEach } from 'vitest';
import { ChoiceGenerator } from '../core/choice-generator.js';
import { UserRealityState } from '../../shared/types/game.js';

describe('ChoiceGenerator', () => {
  let generator: ChoiceGenerator;
  let mockUserState: UserRealityState;

  beforeEach(() => {
    generator = ChoiceGenerator.getInstance();
    mockUserState = {
      username: 'testuser',
      subreddit: 'test',
      temperature: 0.0,
      energy: 0.0,
      inspiration: 0.0,
      choicesRemaining: 3,
      lastChoiceTime: 0,
      totalButterfliesCreated: 0,
      colorFilter: 'neutral',
      particleDensity: 0.5,
      backgroundShift: 0.0
    };
  });

  test('should generate valid choice option', () => {
    const choice = generator.generateChoice(mockUserState);
    
    expect(choice).toBeDefined();
    expect(choice.id).toBeDefined();
    expect(choice.type).toBeDefined();
    expect(choice.optionA).toBeDefined();
    expect(choice.optionB).toBeDefined();
    
    // Check option A structure
    expect(choice.optionA.text).toBeDefined();
    expect(choice.optionA.description).toBeDefined();
    expect(choice.optionA.effects).toBeDefined();
    expect(choice.optionA.visualHint).toBeDefined();
    
    // Check option B structure
    expect(choice.optionB.text).toBeDefined();
    expect(choice.optionB.description).toBeDefined();
    expect(choice.optionB.effects).toBeDefined();
    expect(choice.optionB.visualHint).toBeDefined();
  });

  test('should validate choice unlock conditions', () => {
    // Basic choices should always be available
    expect(generator.validateChoiceUnlock('warmth_cold', mockUserState)).toBe(true);
    expect(generator.validateChoiceUnlock('light_dark', mockUserState)).toBe(true);
    
    // Advanced choices require conditions
    expect(generator.validateChoiceUnlock('create_preserve', mockUserState)).toBe(false);
    
    const highInspirationState = { ...mockUserState, inspiration: 0.5 };
    expect(generator.validateChoiceUnlock('create_preserve', highInspirationState)).toBe(true);
  });

  test('should generate unique IDs for each choice', () => {
    const choice1 = generator.generateChoice(mockUserState);
    const choice2 = generator.generateChoice(mockUserState);
    
    expect(choice1.id).not.toBe(choice2.id);
  });

  test('should generate choices with valid visual hints', () => {
    const choice = generator.generateChoice(mockUserState);
    
    expect(choice.optionA.visualHint).toMatch(/^#[0-9A-Fa-f]{6}$/);
    expect(choice.optionB.visualHint).toMatch(/^#[0-9A-Fa-f]{6}$/);
  });
});