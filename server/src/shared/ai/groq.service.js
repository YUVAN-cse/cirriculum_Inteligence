const { GROQ_API_KEY, GROQ_MODEL } = require('../../config/env');

const GROQ_ENDPOINT =
  'https://api.groq.com/openai/v1/chat/completions';

async function createChatCompletion({
  systemPrompt,
  userPrompt,
  temperature = 0.2,
  maxTokens = 2500
}) {
  if (!GROQ_API_KEY) {
    const err = new Error(
      'GROQ_API_KEY is not configured on the server'
    );
    err.statusCode = 503;
    throw err;
  }

  const finalSystemPrompt = `${systemPrompt}

IMPORTANT:
Return ONLY valid JSON.
Do not use markdown.
Do not wrap the JSON in \`\`\`json fences.
The response must be a valid JSON object.`;

  let response;

  try {
    response = await fetch(GROQ_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${GROQ_API_KEY}`
      },
      body: JSON.stringify({
        model: GROQ_MODEL || 'llama-3.1-8b-instant',
        temperature,
        max_tokens: maxTokens,

        response_format: {
          type: 'json_object'
        },

        messages: [
          {
            role: 'system',
            content: finalSystemPrompt
          },
          {
            role: 'user',
            content: userPrompt
          }
        ]
      })
    });
  } catch (networkErr) {
    console.error('[Groq Network Error]', networkErr);

    const err = new Error(
      `Failed to reach the Groq API: ${networkErr.message}`
    );

    err.statusCode = 502;
    throw err;
  }

  const bodyText = await response.text();

  if (!response.ok) {
    console.error('[Groq API Error]', {
      status: response.status,
      body: bodyText
    });

    const err = new Error(
      `Groq API request failed with status ${response.status}: ${bodyText.slice(
        0,
        500
      )}`
    );

    // Preserve useful HTTP status information
    if (response.status === 401) {
      err.statusCode = 503;
    } else if (response.status === 429) {
      err.statusCode = 503;
    } else {
      err.statusCode = 502;
    }

    throw err;
  }

  let json;

  try {
    json = JSON.parse(bodyText);
  } catch (parseErr) {
    console.error('[Groq Response Parse Error]', {
      body: bodyText.slice(0, 1000)
    });

    const err = new Error(
      'Groq returned an invalid JSON response'
    );

    err.statusCode = 502;
    throw err;
  }

  const content = json?.choices?.[0]?.message?.content;

  if (!content) {
    console.error('[Groq Empty Response]', json);

    const err = new Error(
      'Groq API returned an empty response'
    );

    err.statusCode = 502;
    throw err;
  }

  return content;
}

module.exports = {
  createChatCompletion
};