import { GoogleGenAI, ThinkingLevel } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export interface FactCheckResult {
  verdict: 'True' | 'False' | 'Misleading' | 'Unverified' | 'Mixed';
  summary: string;
  analysis: string;
  citations: string[];
}

export async function verifyFact(
  input: string,
  type: 'text' | 'image' | 'pdf' | 'url',
  additionalData?: string // Base64 for images/pdfs, content for URLs
): Promise<string> {
  const model = "gemini-3-flash-preview";
  
  let contents: any[] = [];
  
  const systemInstruction = `You are a professional fact-checker for VeriFact AI. 
Your task is to analyze the provided source (text, image, PDF, or URL) and verify the key claims made within.
You MUST use Google Search to cross-reference multiple reliable sources.
Provide your response in a clear, structured way.

Structure your response as follows:
- **Verdict**: [True / False / Misleading / Unverified / Mixed]
- **Summary**: A one-sentence executive summary.
- **Claims Analysis**: List the major claims found and their verification status.
- **Detailed Verification**: Explain the evidence found for or against the claims, citing specific sources.
- **Conclusion**: Final assessment.

Be objective, neutral, and rigorous. If you cannot find definitive proof, state what is unverified.`;

  if (type === 'text') {
    contents = [{ text: `Please fact-check this statement: ${input}` }];
  } else if (type === 'image' && additionalData) {
    contents = [
      {
        inlineData: {
          mimeType: "image/png", // Assuming PNG or standard image
          data: additionalData.split(',')[1] || additionalData,
        }
      },
      { text: "Analyze the information/claims in this image and fact-check them." }
    ];
  } else if (type === 'pdf' && additionalData) {
    contents = [
      {
        inlineData: {
          mimeType: "application/pdf",
          data: additionalData.split(',')[1] || additionalData,
        }
      },
      { text: "Analyze this document and fact-check its key claims." }
    ];
  } else if (type === 'url' && input) {
    contents = [{ text: `Analyze and fact-check the content of this URL: ${input}. Original content provided for context: ${additionalData || 'No content provided'}` }];
  }

  const response = await ai.models.generateContent({
    model,
    contents,
    config: {
      systemInstruction,
      tools: [{ googleSearch: {} }],
      // Use grounding to verify facts against the live web
    }
  });

  return response.text || "No analysis generated.";
}

export async function fetchUrlContent(url: string): Promise<string> {
  try {
    const response = await fetch(`/api/proxy-content?url=${encodeURIComponent(url)}`);
    if (!response.ok) throw new Error('Failed to fetch content');
    return await response.text();
  } catch (error) {
    console.error('Fetch Error:', error);
    return "";
  }
}
