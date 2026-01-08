
import { GoogleGenAI, Type } from "@google/genai";
import { DeviceInfo, DeviceTutorial } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

export const identifyDevices = async (base64Image: string): Promise<DeviceInfo[]> => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: 'image/jpeg',
            data: base64Image,
          },
        },
        {
          text: "Analyze this image and identify all electronic devices or gadgets. For each device, provide a name, category, brief description, and its approximate center position (x and y coordinates from 0 to 100, where 0,0 is top-left and 100,100 is bottom-right). Return ONLY valid JSON as an array of objects.",
        },
      ],
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            name: { type: Type.STRING },
            category: { type: Type.STRING },
            description: { type: Type.STRING },
            position: {
              type: Type.OBJECT,
              properties: {
                x: { type: Type.NUMBER },
                y: { type: Type.NUMBER }
              },
              required: ["x", "y"]
            }
          },
          required: ["id", "name", "category", "description", "position"],
        },
      },
    },
  });

  try {
    return JSON.parse(response.text || "[]");
  } catch (e) {
    console.error("Failed to parse device identification", e);
    return [];
  }
};

export const getTutorial = async (deviceName: string, base64Image: string): Promise<DeviceTutorial | null> => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: 'image/jpeg',
            data: base64Image,
          },
        },
        {
          text: `Provide a structured beginner's usage guide for the "${deviceName}" visible in the image. 
          For EACH step, you MUST provide:
          1. The specific (x, y) coordinates (0-100) where the user should interact with the device (e.g., where a button or screen is located).
          2. An interaction type (one of: 'tap', 'swipe_up', 'swipe_down', 'swipe_left', 'swipe_right', 'press', 'rotate').
          Focus on 4-6 essential operational steps. Return as a JSON object.`,
        }
      ]
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          deviceName: { type: Type.STRING },
          summary: { type: Type.STRING },
          steps: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                instruction: { type: Type.STRING },
                tip: { type: Type.STRING },
                interactionType: { type: Type.STRING },
                position: {
                  type: Type.OBJECT,
                  properties: {
                    x: { type: Type.NUMBER },
                    y: { type: Type.NUMBER }
                  },
                  required: ["x", "y"]
                }
              },
              required: ["title", "instruction", "interactionType", "position"],
            },
          },
        },
        required: ["deviceName", "summary", "steps"],
      },
    },
  });

  try {
    return JSON.parse(response.text || "null");
  } catch (e) {
    console.error("Failed to parse tutorial", e);
    return null;
  }
};
