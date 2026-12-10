import asyncio

from google import genai
from google.genai import types

from app.core.config import settings

class GeminiService:

    def __init__(self):

        self.client = genai.Client(
            api_key=settings.GEMINI_API_KEY
        )

    def _generate_response(self, prompt: str):

        response = self.client.models.generate_content(
            model=settings.GEMINI_MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(
                temperature=0.3,
                max_output_tokens=500
            )
        )

        return response.text

    async def generate_response(self, prompt: str):

        return await asyncio.to_thread(
            self._generate_response,
            prompt
        )

gemini_service = GeminiService()