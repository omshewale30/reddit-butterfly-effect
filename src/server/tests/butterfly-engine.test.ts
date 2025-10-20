import { describe, test, expect, beforeEach } from 'vitest';
import { ButterflyEngine } from '../core/butterfly-engine.js';
import { UserRealityState } from '../../shared/types/game.js';

describe('ButterflyEngine', () => {
  let engine: ButterflyEngine;
  let mockUserState: UserRealityState;

  beforeEach(() => {
    engine = ButterflyEngine.getInstance();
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

  test('should generate choice for user', () => {
    const choice = engine.generateChoiceForUser(mockUserState);
    
    expect(choice).toBeDefined();
    expect(choice.id).toBeDefined();
    expect(choice.type).toBeDefined();
    expect(choice.optionA).toBeDefined();
    expect(choice.optionB).toBeDefined();
    expect(choice.optionA.text).toBeDefined();
    expect(choice.optionB.text).toBeDefined();
    expect(choice.optionA.effects).toBeDefined();
    expect(choice.optionB.effects).toBeDefined();
  });

  test('should generate choice for user', () => {
    const choice = engine.generateChoiceForUser(mockUserState);
    
    expect(choice).toBeDefined();
    expect(choice.id).toBeDefined();
    expect(choice.type).toBeDefined();
    expect(choice.optionA).toBeDefined();
    expect(choice.optionB).toBeDefined();
    expect(choice.optionA.text).toBeDefined();
    expect(choice.optionB.text).toBeDefined();
    expect(choice.optionA.effects).toBeDefined();
    expect(choice.optionB.effects).toBeDefined();
  });
});