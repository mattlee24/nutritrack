const API_URL = 'https://api.openai.com/v1/chat/completions';

export interface AIFoodItem {
  name: string;
  servingSizeGrams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

const SYSTEM_PROMPT = `Analyse this food image. Identify each food item visible and estimate:
- Food name
- Estimated serving size in grams
- Calories
- Protein (g), Carbohydrates (g), Fat (g)
Return a JSON array of objects with keys: name, servingSizeGrams, calories, protein, carbs, fat.
Only return the JSON array, no other text.`;

export async function analyzeFoodImage(imageBase64: string): Promise<AIFoodItem[]> {
  const key = process.env.EXPO_PUBLIC_OPENAI_API_KEY;
  if (!key) throw new Error('OpenAI API key not set');

  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: [
            { type: 'text', text: 'Analyse this image and return the JSON array.' },
            {
              type: 'image_url',
              image_url: { url: `data:image/jpeg;base64,${imageBase64}` },
            },
          ],
        },
      ],
      max_tokens: 1024,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(err || `OpenAI API error: ${res.status}`);
  }

  const data = await res.json();
  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) return [];

  const parsed = JSON.parse(content) as AIFoodItem[];
  return Array.isArray(parsed) ? parsed : [];
}
