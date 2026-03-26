import express from 'express';
const router = express.Router();

// Simple test route to verify CORS is working
router.get('/test-connection', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Backend is connected and CORS is working!',
    timestamp: new Date().toISOString(),
  });
});

export default router;
