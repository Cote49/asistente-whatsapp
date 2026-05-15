const express = require('express');
const twilio = require('twilio');
const Anthropic = require('@anthropic-ai/sdk');

const app = express();
app.use(express.urlencoded({ extended: false }));

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_KEY });

// Memoria simple por número de teléfono
const conversaciones = {};

app.post('/whatsapp', async (req, res) => {
  const mensaje = req.body.Body;
  const numero = req.body.From;

  if (!conversaciones[numero]) conversaciones[numero] = [];
  conversaciones[numero].push({ role: 'user', content: mensaje });

  // Mantener solo los últimos 10 mensajes
  if (conversaciones[numero].length > 10) {
    conversaciones[numero] = conversaciones[numero].slice(-10);
  }

  try {
    const respuesta = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 500,
      system: `Eres un asistente personal inteligente que responde por WhatsApp. 
Eres conciso, amigable y útil. Puedes:
- Crear y recordar listas de tareas
- Ayudar a redactar mensajes y correos
- Responder preguntas
- Dar recordatorios
Responde siempre en español y de forma breve (máximo 3-4 líneas).`,
      messages: conversaciones[numero],
    });

    const textoRespuesta = respuesta.content[0].text;
    conversaciones[numero].push({ role: 'assistant', content: textoRespuesta });

    const twiml = new twilio.twiml.MessagingResponse();
    twiml.message(textoRespuesta);
    res.type('text/xml').send(twiml.toString());

  } catch (error) {
    console.error('Error:', error.message);
    const twiml = new twilio.twiml.MessagingResponse();
    twiml.message('Hubo un error. Intenta de nuevo en un momento.');
    res.type('text/xml').send(twiml.toString());
  }
});

app.get('/', (req, res) => res.send('Asistente WhatsApp activo ✓'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor corriendo en puerto ${PORT}`));
