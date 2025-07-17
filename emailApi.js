import express from 'express';
// Email API temporarily disabled. To enable, restore nodemailer logic.
// This endpoint is a placeholder for future email alert functionality.
const app = express();
app.use(express.json());

app.post('/api/send-alert', (req, res) => {
  res.status(501).json({ error: 'Email alert functionality is currently disabled.' });
});

export default app;
