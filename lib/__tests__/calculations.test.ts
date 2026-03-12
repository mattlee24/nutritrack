import {
  calculateBMR,
  calculateTDEE,
  calculateCalorieGoal,
  calculateMacroTargets,
  calculateBMI,
  getBMICategory,
  calculateNetCalories,
} from '../calculations';

describe('calculations', () => {
  describe('calculateBMR', () => {
    it('returns higher BMR for male than female at same inputs', () => {
      const male = calculateBMR(70, 170, 30, 'male');
      const female = calculateBMR(70, 170, 30, 'female');
      expect(male).toBeGreaterThan(female);
    });

    it('returns a reasonable BMR for 70kg, 170cm, 30yo male', () => {
      const bmr = calculateBMR(70, 170, 30, 'male');
      expect(bmr).toBeGreaterThan(1500);
      expect(bmr).toBeLessThan(2000);
    });
  });

  describe('calculateTDEE', () => {
    it('multiplies BMR by activity factor', () => {
      const bmr = 1600;
      const sedentary = calculateTDEE(bmr, 'sedentary');
      const active = calculateTDEE(bmr, 'very_active');
      expect(sedentary).toBe(bmr * 1.2);
      expect(active).toBeGreaterThan(sedentary);
    });
  });

  describe('calculateCalorieGoal', () => {
    it('returns TDEE for maintain', () => {
      const tdee = 2000;
      expect(calculateCalorieGoal(tdee, 'maintain', 0)).toBe(2000);
    });

    it('returns lower for lose goal', () => {
      const tdee = 2000;
      const goal = calculateCalorieGoal(tdee, 'lose', 0.5);
      expect(goal).toBeLessThan(tdee);
    });
  });

  describe('calculateMacroTargets', () => {
    it('returns protein/carbs/fat that sum to calorie goal approx', () => {
      const { protein_g, carbs_g, fat_g } = calculateMacroTargets(2000, 'maintain');
      const total = protein_g * 4 + carbs_g * 4 + fat_g * 9;
      expect(total).toBeCloseTo(2000, -1);
    });
  });

  describe('calculateBMI', () => {
    it('returns ~21.6 for 70kg, 170cm', () => {
      const bmi = calculateBMI(70, 170);
      expect(bmi).toBeCloseTo(24.2, 1);
    });
  });

  describe('getBMICategory', () => {
    it('returns underweight for low BMI', () => {
      expect(getBMICategory(17)).toBe('underweight');
    });
    it('returns normal for 18.5-25', () => {
      expect(getBMICategory(22)).toBe('normal');
    });
    it('returns overweight for 25-30', () => {
      expect(getBMICategory(27)).toBe('overweight');
    });
  });

  describe('calculateNetCalories', () => {
    it('returns goal + burned - consumed', () => {
      const net = calculateNetCalories(2000, 300, 1800);
      expect(net).toBe(500);
    });
  });
});
