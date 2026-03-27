
import { GoogleGenAI, Type } from "@google/genai";
import { CreatorLead, Category, Platform } from "../types";

export async function findCreators(
  categories: Category[], 
  excludedUsernames: string[], 
  limit: number = 10, 
  country: string = 'Global',
  platforms: Platform[] = ['TikTok'],
  customKeyword: string = ''
): Promise<{ creators: CreatorLead[], sources: { title: string, uri: string }[] }> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || process.env.API_KEY });
  
  const categoriesStr = customKeyword ? `Custom Keyword: "${customKeyword}"` : categories.join(', ');
  const platformsStr = platforms.join(', ');
  const excludeStr = excludedUsernames.length > 0 ? `STRICTLY DO NOT use these handles: ${excludedUsernames.join(', ')}.` : '';
  const countryContext = country !== 'Global' 
    ? `The creators MUST be based in or targeting the country: ${country}. Use specific searches like "top ${platformsStr} creators in ${country} ${categoriesStr}" to find them.` 
    : `The creators can be from any country (Global).`;

  const currentDate = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  const prompt = `Act as a "Real-Time Content Creator Audit Specialist". 
TODAY'S DATE: ${currentDate}. 

Your goal is to find as many verified HIGH-TRAFFIC content creators as possible (up to ${limit}) on the following platforms: ${platformsStr}.
The niche/keyword is: ${categoriesStr}.
${countryContext}

SEARCH STRATEGY:
1. Search for "top ${platformsStr} creators ${categoriesStr} ${country} 2025 2026".
2. Search for "most followed ${platformsStr} accounts ${categoriesStr} ${country}".
3. Cross-reference results to ensure they are ACTIVE in the last 7 days.

STRICT VERIFICATION PROTOCOL (REQUIRED):
1. LIVE FOLLOWER/SUBSCRIBER COUNT: Every creator MUST have 50,000+ followers or subscribers AS OF ${currentDate}. Verify this using the most recent search snippets.
2. RECENT ACTIVITY: They MUST have posted content within the last 7 days (since ${new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toLocaleDateString()}). 
3. WORKING LINKS: You MUST provide the EXACT, functional profile URL. 
   - TikTok: https://www.tiktok.com/@username
   - YouTube: https://www.youtube.com/@handle
   - Instagram: https://www.instagram.com/username/
4. ZERO FACEBOOK: Search for "[Username] Facebook". If an official page exists, REJECT.
5. NO HALLUCINATION: If you cannot find a creator with 50k+ followers and a working link, return an empty list rather than fake data.

${excludeStr}

OUTPUT DATA:
Return a JSON array of creators (aim for ${limit}). 
In "verificationNote", state the EXACT follower count seen in search and the date of their MOST RECENT post (e.g., "52.4k followers, last post 2 days ago").

JSON Schema:
{
  "username": "string",
  "profileUrl": "string",
  "followerCount": "string",
  "category": "string",
  "location": "string",
  "verificationNote": "string",
  "platform": "TikTok | YouTube | Instagram"
}`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              username: { type: Type.STRING },
              profileUrl: { type: Type.STRING },
              followerCount: { type: Type.STRING },
              category: { type: Type.STRING },
              location: { type: Type.STRING },
              verificationNote: { type: Type.STRING },
              platform: { type: Type.STRING },
            },
            required: ["username", "profileUrl", "followerCount", "category", "location", "verificationNote", "platform"]
          }
        }
      }
    });

    const text = response.text || "[]";
    let creators: CreatorLead[] = [];
    try {
      creators = JSON.parse(text);
    } catch (e) {
      console.error("Failed to parse JSON response", text);
    }
    
    // Normalize ID for strict blacklist enforcement
    creators = creators.map(c => ({ 
      ...c, 
      id: (c.username || 'unknown').toLowerCase().replace(/[^a-z0-9]/g, '') 
    }));

    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const sources = groundingChunks
      .filter((chunk: any) => chunk.web)
      .map((chunk: any) => ({
        title: chunk.web.title,
        uri: chunk.web.uri
      }));

    return { creators, sources };
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
}
