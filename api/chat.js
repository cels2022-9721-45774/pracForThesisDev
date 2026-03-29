// api/chat.js
import { GoogleGenerativeAI } from '@google/generative-ai';
import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');

  const { message } = req.body;

  // Initialize Supabase
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
  const supabase = createClient(supabaseUrl, supabaseKey);

  // 1. Save the User's message to Supabase
  await supabase.from('messages').insert([{ role: 'user', content: message }]);

  let botResponse = "";

  try {
    // 2. Try to call the Gemini AI API
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    const result = await model.generateContent(message);
    
    // If successful, save the real response
    botResponse = result.response.text();

  } catch (error) {
    // 3. If the API fails, catch the error so the function doesn't crash
    console.error("Gemini API Error caught:", error);
    
    // Check if it's our specific 429 Quota Error
    if (error.status === 429) {
      botResponse = "Oops! I've hit my speed limit for the minute (or my daily quota). Give me a breather and try again later!";
    } else {
      // A generic fallback for 404s, 500s, or network drops
      botResponse = "Sorry, my brain disconnected for a second. Could you repeat that?";
    }
  }

  // 4. Save the Bot's response to Supabase (either the real one or the error message!)
  await supabase.from('messages').insert([{ role: 'bot', content: botResponse }]);

  return res.status(200).json({ success: true });
}