import { GoogleGenAI, Type } from "@google/genai";

// En Vite, las variables definidas en 'define' se inyectan globalmente.
// Usamos un fallback seguro para evitar errores de compilación.
const apiKey = typeof process !== 'undefined' ? process.env.GEMINI_API_KEY : (import.meta.env.VITE_GEMINI_API_KEY || "");

const ai = new GoogleGenAI({ apiKey: apiKey || "" });

export interface AnalysisResult {
  customerName: string;
  orderId: string;
  category: "Devolución" | "Entrega fallida" | "Cambio de talla" | "Facturación" | "Otro";
  isPartner: boolean;
  isFraudSuspected: boolean;
  isImageOnly: boolean;
  hasMultipleRequests: boolean;
  isMissingCriticalData: boolean;
  erpStatus: "online" | "maintenance";
  confidenceScore: number;
  summary: string;
  suggestedResponse: string;
}

export async function analyzeEmail(emailContent: string): Promise<AnalysisResult> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [
      {
        role: "user",
        parts: [
          {
            text: `Actúa como un experto en soporte técnico de Zalando. Analiza el siguiente email y devuelve un JSON estructurado.
            
            REGLAS DE CLASIFICACIÓN Y EXCEPCIONES:
            1. Clasifica en: Devolución, Entrega fallida, Cambio de talla, Facturación.
            2. Extrae Nombre y ID de Pedido (ej. #12345678).
            3. Detecta EXCEPCIONES (Mapa TO-BE):
               - isMissingCriticalData: Si no hay ID de pedido ni email de compra claro.
               - isImageOnly: Si el cliente dice que adjunta una imagen o captura sin texto legible.
               - hasMultipleRequests: Si pide varias cosas (ej. devolución + queja transporte).
               - isPartner: Si el pedido es de un "Partner" externo.
               - isFraudSuspected: Comportamiento inusual o sospecha de fraude.
            4. erpStatus: Simula el estado del ERP (90% online, 10% maintenance).
            5. confidenceScore: 0-100.
            
            Email:
            """
            ${emailContent}
            """`
          }
        ]
      }
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          customerName: { type: Type.STRING },
          orderId: { type: Type.STRING },
          category: { type: Type.STRING, enum: ["Devolución", "Entrega fallida", "Cambio de talla", "Facturación", "Otro"] },
          isPartner: { type: Type.BOOLEAN },
          isFraudSuspected: { type: Type.BOOLEAN },
          isImageOnly: { type: Type.BOOLEAN },
          hasMultipleRequests: { type: Type.BOOLEAN },
          isMissingCriticalData: { type: Type.BOOLEAN },
          erpStatus: { type: Type.STRING, enum: ["online", "maintenance"] },
          confidenceScore: { type: Type.NUMBER },
          summary: { type: Type.STRING },
          suggestedResponse: { type: Type.STRING }
        },
        required: ["customerName", "orderId", "category", "isPartner", "isFraudSuspected", "isImageOnly", "hasMultipleRequests", "isMissingCriticalData", "erpStatus", "confidenceScore", "summary", "suggestedResponse"]
      }
    }
  });

  try {
    return JSON.parse(response.text || "{}") as AnalysisResult;
  } catch (error) {
    console.error("Error parsing Gemini response:", error);
    throw new Error("No se pudo analizar el email correctamente.");
  }
}
