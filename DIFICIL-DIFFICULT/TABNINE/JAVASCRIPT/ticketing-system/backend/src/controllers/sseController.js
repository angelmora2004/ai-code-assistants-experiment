const sseService = require('../services/sseService');

class SSEController {
  async subscribe(req, res) {
    const { eventId } = req.params;
    
    // Set headers for SSE
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no'); // Disable nginx buffering
    
    // Send initial connection message
    res.write('event: connected\ndata: {"message":"Connected to event updates"}\n\n');
    
    // Add client to SSE service
    sseService.addClient(eventId, res);
    
    // Handle client disconnect
    req.on('close', () => {
      sseService.removeClient(eventId, res);
    });
  }
}

module.exports = new SSEController();