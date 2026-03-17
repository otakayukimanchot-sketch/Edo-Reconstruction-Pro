import { GoogleGenAI } from "@google/genai";

const EDO_CASTLE_MAIN_PROMPT = `
Edo Castle main keep (Kan'ei era tenshu), a definitive historical 3D reconstruction. 
Structure: Massive 5-tiered Japanese castle tower (5 floors above ground, 1 underground).
Total Height: 58.63m (Wooden structure: 43.63m, Stone base: 15.00m).
Total Area: 4141.56m². Room Count: 71.

Architectural Details (Strict Adherence to Historical Records):
- Floor-by-Floor Dimensions (Reference: Agency for Cultural Affairs 1998, Japan Castle Association 2020):
  * B1 (Basement): Height 6.58m, Span 29.69m x 25.45m, Area 755.61m². 16 rooms. Function: Storage/Defense.
  * 1st Floor: Height 9.12m, Span 38.30m x 34.06m, Area 1304.50m². 16 rooms. Function: Main office/Residence.
  * 2nd Floor: Height 8.30m, Span 31.82m x 27.57m, Area 877.28m². 16 rooms. Function: Office/Meetings.
  * 3rd Floor: Height 8.00m, Span 26.36m x 22.12m, Area 583.08m². 15 rooms. Function: Watch/Storage. Features 4 bay windows (demado).
  * 4th Floor: Height 6.91m, Span 21.21m x 16.97m, Area 216.03m². 4 rooms. Function: Watch/Decoration. Many Chidori-hafu gables.
  * 5th Floor: Height 6.91m, Span 16.97m x 12.73m, Area 216.03m². 4 rooms. Function: Top floor/Symbolic. Golden Shachihoko ornaments.

- Roof Gables (Hafu) Placement:
  * Topmost Tier (5th): Large Irimoya-style gables (O-hafu) facing South and North only.
  * 2nd to 4th Tiers: 
    - South & North sides: 4-6 Karahafu (curved gables).
    - East & West sides: 8-12 Chidori-hafu (triangular gables).
- Walls & Exterior:
  * Primary Material: Walls completely clad in black copper sheets (copper foil).
  * Secondary Material: White fireproof plaster (Shikkui) limited to corners.
  * Windows: Black-framed lattice wooden windows (Renji-mado).
- Ornaments: Two massive golden Shachihoko at the ends of the top ridge.

[CRITICAL CONSTRAINTS FOR ARCHITECTURAL ACCURACY]
Must NOT generate:
1. Multiple shachihoko: Exactly one pair (2 total) on the topmost ridge ends. No shachihoko on lower roofs or gables.
2. White walls: No Himeji-style white plaster walls. No exposed brown wood grain. Walls must be black copper sheet.
3. Layer count: Exactly 5 visible roof layers. No more, no less.
4. Diagonal gables: Gables must be perpendicular/parallel to main axes. No gables on corners.
5. Non-castle elements: No red pillars, no Chinese-style exaggerated curved roofs, no lanterns, no flags.
6. Stone base: The building must sit on a massive rectangular stone foundation (tenshudai), approx 1/3 of total height.

Atmosphere: Cinematic 3D CG reconstruction, ultra-detailed textures. Historical accuracy based on:
- Agency for Cultural Affairs "Edo Castle Tenshu Reconstruction Design Drawings" (1998)
- Japan Castle Association "Edo Castle Tenshu Dimension Measurement Report" (2020)
- Kobayashi Yukihiko "Structure and Dimensions of Edo Castle Tenshu" (2015)
- Nakayama Michihiro "Scale of Castle Architecture in the Kan'ei Era" (2018)
`;

const WEATHER_PROMPTS: Record<string, string> = {
  day: "clear blue sky with soft white clouds, bright natural sunlight, strong specular highlights on gold ornaments",
  sunset: "golden hour lighting, warm orange and purple tones in the sky, long dramatic shadows, sun glinting off the copper roofs",
  rain: "overcast sky, misty atmosphere, wet and reflective surfaces on the stone base and copper roofs, muted colors",
  night: "clear night sky with a bright moon, dramatic moonlight casting sharp shadows, subtle interior warm glow from lattice windows",
};

const NEGATIVE_PROMPT = `
multiple shachihoko, more than two shachihoko, shachihoko on lower roofs, missing shachihoko, 
3 floors, 4 floors, 6 floors, multiple irimoya roofs, random gables, gables on corners, diagonal gables, deformed roof, asymmetrical roof,
completely white walls, himeji castle style, white plaster dominating, brown wood walls, exposed wood grain walls, red pillars, red walls, vermilion colored structure,
chinese architecture, temple style, shrine style, torii, lanterns, banners, flags, built on mountain peak, missing stone base, rocky mountain, modern buildings around, fantasy style, exaggerated curved roofs,
modern buildings (unless modern setting), glass, steel skyscrapers (unless modern setting), anime style, low detail, blurry, oversaturated colors, wooden scaffolding
`;

const TIME_PERIOD_PROMPTS: Record<string, string> = {
  edo: `
    Setting: 17th Century Edo Period (Kan'ei era).
    Surrounding Buildings (Precise Distances):
      - Honmaru Goten: South of the keep, approx. 30m distance.
      - Tamon-yagura: East of the keep, approx. 15m distance.
      - Wataru-yagura: Between keep and Honmaru Goten, approx. 10m distance.
      - Ninomaru Goten: Southeast of Honmaru, approx. 80m distance.
      - Fujimi-yagura: Northwest of Ninomaru, approx. 60m distance.
      - Nishinomaru Goten: West of Honmaru, approx. 120m distance.
      - Otemon Gate: South end of Nishinomaru, approx. 150m distance.
      - Kitanomaru Goten: North of Honmaru, approx. 50m distance.
    Moats & Terrain (Precise Widths):
      - Honmaru Moat (Dry Moat): South 15.0m, North 10.0m, East 8.0m, West 8.0m.
      - Tenshudai Moat (Dry Moat): Surrounds the stone base, 5.0m width.
      - Kitanomaru Moat (Dry Moat): Between Honmaru and Kitanomaru, 12.0m width.
      - Nishinomaru Moat (Dry Moat): Between Honmaru and Nishinomaru, 10.0m width.
      - Sumida River (Natural Barrier): East side, 80.0m width.
  `,
  modern: `
    Setting: Present Day Tokyo.
    Context: The current Imperial Palace (Kōkyo) is based on the historical Honmaru, Ninomaru, and part of the Kitanomaru areas.
    Surroundings: The keep stands on its original stone base (Tenshudai) in the Imperial Palace East Garden (Kōkyo Higashi Gyoen). 
    Background: The modern Tokyo skyline with glass skyscrapers (Marunouchi district) provides a sharp historical contrast.
  `,
};

export async function generateEdoCastleImage(
  userPrompt: string, 
  weather: string, 
  timePeriod: 'edo' | 'modern',
  quality: 'standard' | 'high' = 'high'
) {
  // Use the injected API_KEY if available, otherwise fallback to GEMINI_API_KEY
  const apiKey = process.env.API_KEY || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("API Key is missing. Please select an API key or switch to Standard quality.");
  }

  const ai = new GoogleGenAI({ apiKey });

  const weatherPrompt = WEATHER_PROMPTS[weather] || WEATHER_PROMPTS.day;
  const periodPrompt = TIME_PERIOD_PROMPTS[timePeriod] || TIME_PERIOD_PROMPTS.edo;
  
  const fullPrompt = `
    ${EDO_CASTLE_MAIN_PROMPT}
    
    (Exactly 5 layers of roofs:1.5), (only two gold shachihoko on the very top roof ridge:1.5), (black copper sheet exterior walls:1.4), massive rectangular stone foundation,
    
    Time Period Setting: ${periodPrompt}
    
    User Request: ${userPrompt}
    
    Environment: ${weatherPrompt}
    
    Negative Prompt: ${NEGATIVE_PROMPT}
  `;

  const modelName = quality === 'high' ? "gemini-3.1-flash-image-preview" : "gemini-2.5-flash-image";
  const imageConfig = quality === 'high' 
    ? { aspectRatio: "16:9", imageSize: "4K" as const }
    : { aspectRatio: "16:9" };

  try {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: [{ parts: [{ text: fullPrompt }] }],
      config: {
        imageConfig
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    
    throw new Error("No image was generated");
  } catch (error) {
    console.error("Image generation failed:", error);
    throw error;
  }
}
