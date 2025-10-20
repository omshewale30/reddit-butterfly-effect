import { ChoiceOption, UserRealityState } from "../../shared/types/api.js";
import { generateUniqueId } from "../utils/helpers.js";

/**
 * Choice generation system that creates contextual binary options
 */
export class ChoiceGenerator {
  private static instance: ChoiceGenerator;

  public static getInstance(): ChoiceGenerator {
    if (!ChoiceGenerator.instance) {
      ChoiceGenerator.instance = new ChoiceGenerator();
    }
    return ChoiceGenerator.instance;
  }

  /**
   * Generate a choice option based on user's current reality state
   */
  generateChoice(userState: UserRealityState): ChoiceOption {
    const availableTypes = this.getAvailableChoiceTypes(userState);
    const choiceType = this.selectRandomChoiceType(availableTypes);

    return this.createChoiceOption(choiceType, userState);
  }

  /**
   * Get available choice types based on user's state and unlock conditions
   */
  private getAvailableChoiceTypes(userState: UserRealityState): string[] {
    const baseTypes = ['warmth_cold', 'light_dark', 'growth_rest'];
    const availableTypes = [...baseTypes];

    // Unlock advanced choices based on state thresholds
    if (Math.abs(userState.temperature) > 0.5 || Math.abs(userState.energy) > 0.5) {
      availableTypes.push('connect_solitude');
    }

    if (userState.inspiration > 0.3) {
      availableTypes.push('create_preserve');
    }

    // Special choices for extreme states
    if (Math.abs(userState.temperature) > 0.8) {
      availableTypes.push('balance_chaos');
    }

    return availableTypes;
  }

  /**
   * Select a random choice type from available options
   */
  private selectRandomChoiceType(availableTypes: string[]): string {
    if (availableTypes.length === 0) {
      return 'warmth_cold'; // Fallback to basic choice
    }
    return availableTypes[Math.floor(Math.random() * availableTypes.length)]!;
  }

  /**
   * Create a choice option for the given type
   */
  private createChoiceOption(choiceType: string, userState: UserRealityState): ChoiceOption {
    const templates = this.getChoiceTemplates(userState);
    const template = templates[choiceType];

    if (!template) {
      // Fallback to basic warmth/cold choice
      return this.createChoiceOption('warmth_cold', userState);
    }

    // Customize choice based on user's current state
    const customizedChoice = this.customizeChoice(template, userState);

    return {
      id: generateUniqueId(),
      type: choiceType,
      ...customizedChoice
    };
  }

  /**
   * Get choice templates for different types
   */
  private getChoiceTemplates(userState: UserRealityState): Record<string, any> {
    return {
      warmth_cold: {
        optionA: {
          text: 'Embrace Warmth',
          description: 'Let warmth flow through your reality',
          effects: { temperature: 0.3, energy: 0.1, inspiration: 0.0 },
          visualHint: '#FF6B6B'
        },
        optionB: {
          text: 'Seek Coolness',
          description: 'Find peace in cooler thoughts',
          effects: { temperature: -0.3, energy: 0.0, inspiration: 0.1 },
          visualHint: '#4A90E2'
        }
      },

      light_dark: {
        optionA: {
          text: 'Brighten the World',
          description: 'Illuminate your surroundings with energy',
          effects: { temperature: 0.1, energy: 0.3, inspiration: 0.1 },
          visualHint: '#FFD700'
        },
        optionB: {
          text: 'Embrace Shadows',
          description: 'Find wisdom in quiet darkness',
          effects: { temperature: -0.1, energy: -0.2, inspiration: 0.2 },
          visualHint: '#4B0082'
        }
      },

      growth_rest: {
        optionA: {
          text: 'Pursue Growth',
          description: 'Push forward with active energy',
          effects: { temperature: 0.2, energy: 0.2, inspiration: 0.1 },
          visualHint: '#32CD32'
        },
        optionB: {
          text: 'Choose Rest',
          description: 'Find strength in peaceful stillness',
          effects: { temperature: -0.1, energy: -0.3, inspiration: 0.2 },
          visualHint: '#9370DB'
        }
      },

      connect_solitude: {
        optionA: {
          text: 'Reach Out',
          description: 'Connect with the energy around you',
          effects: { temperature: 0.2, energy: 0.1, inspiration: 0.2 },
          visualHint: '#FF69B4'
        },
        optionB: {
          text: 'Turn Inward',
          description: 'Find clarity in solitude',
          effects: { temperature: 0.0, energy: -0.1, inspiration: 0.3 },
          visualHint: '#708090'
        }
      },

      create_preserve: {
        optionA: {
          text: 'Create Something New',
          description: 'Channel inspiration into innovation',
          effects: { temperature: 0.1, energy: 0.2, inspiration: 0.3 },
          visualHint: '#FF4500'
        },
        optionB: {
          text: 'Preserve What Is',
          description: 'Honor and maintain existing beauty',
          effects: { temperature: 0.0, energy: -0.1, inspiration: 0.1 },
          visualHint: '#2E8B57'
        }
      },

      balance_chaos: {
        optionA: {
          text: 'Seek Balance',
          description: 'Find equilibrium in the storm',
          effects: {
            temperature: userState.temperature > 0 ? -0.4 : 0.4,
            energy: userState.energy > 0 ? -0.2 : 0.2,
            inspiration: 0.1
          },
          visualHint: '#DAA520'
        },
        optionB: {
          text: 'Embrace Chaos',
          description: 'Let the storm carry you forward',
          effects: {
            temperature: userState.temperature > 0 ? 0.2 : -0.2,
            energy: 0.3,
            inspiration: 0.2
          },
          visualHint: '#DC143C'
        }
      }
    };
  }

  /**
   * Customize choice text and effects based on user's current state
   */
  private customizeChoice(template: any, _userState: UserRealityState): any {
    // For now, return template as-is
    // Future enhancement: customize text based on user's state
    return template;
  }

  /**
   * Validate choice option meets unlock conditions
   */
  validateChoiceUnlock(choiceType: string, userState: UserRealityState): boolean {
    const unlockConditions = {
      warmth_cold: { minTemperature: -1, minEnergy: -1, minInspiration: -1 },
      light_dark: { minTemperature: -1, minEnergy: -1, minInspiration: -1 },
      growth_rest: { minTemperature: -1, minEnergy: -1, minInspiration: -1 },
      connect_solitude: { minTemperature: -1, minEnergy: -1, minInspiration: -1 },
      create_preserve: { minTemperature: -1, minEnergy: -1, minInspiration: 0.3 },
      balance_chaos: { minTemperature: -1, minEnergy: -1, minInspiration: -1 }
    };

    const conditions = unlockConditions[choiceType as keyof typeof unlockConditions];
    if (!conditions) return false;

    return userState.temperature >= conditions.minTemperature &&
      userState.energy >= conditions.minEnergy &&
      userState.inspiration >= conditions.minInspiration;
  }
}

export const choiceGenerator = ChoiceGenerator.getInstance();