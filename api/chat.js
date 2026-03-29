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

  // 2. Call the Gemini AI API
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
  const result = await model.generateContent(message);
  const botResponse = result.response.text();

  // 3. Save the Bot's response to Supabase
  await supabase.from('messages').insert([{ role: 'bot', content: botResponse }]);

  return res.status(200).json({ success: true });
}