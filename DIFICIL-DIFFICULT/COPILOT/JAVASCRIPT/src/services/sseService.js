import pool from '../db/pool.js';

const clients = new Map(); // eventId -> Set of response objects

export const addEventClient = (eventId, res) => {
  if (!clients.has(eventId)) {
    clients.set(eventId, new Set());
  }
  clients.get(eventId).add(res);

  res.on('close', () => {
    removeEventClient(eventId, res);
  });
};

export const removeEventClient = (eventId, res) => {
  if (clients.has(eventId)) {
    clients.get(eventId).delete(res);
    if (clients.get(eventId).size === 0) {
      clients.delete(eventId);
    }
  }
};

export const broadcastToEvent = (eventId, event, data) => {
  if (clients.has(eventId)) {
    const message = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    clients.get(eventId).forEach(res => {
      try {
        res.write(message);
      } catch (error) {
        console.error('Error broadcasting to client:', error);
      }
    });
  }
};

// Order stream clients
const orderClients = new Map(); // orderId -> Set of response objects

export const addOrderClient = (orderId, res) => {
  if (!orderClients.has(orderId)) {
    orderClients.set(orderId, new Set());
  }
  orderClients.get(orderId).add(res);

  res.on('close', () => {
    removeOrderClient(orderId, res);
  });
};

export const removeOrderClient = (orderId, res) => {
  if (orderClients.has(orderId)) {
    orderClients.get(orderId).delete(res);
    if (orderClients.get(orderId).size === 0) {
      orderClients.delete(orderId);
    }
  }
};

export const broadcastToOrder = (orderId, event, data) => {
  if (orderClients.has(orderId)) {
    const message = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    orderClients.get(orderId).forEach(res => {
      try {
        res.write(message);
      } catch (error) {
        console.error('Error broadcasting to order client:', error);
      }
    });
  }
};

// Queue stream clients
const queueClients = new Map(); // queueId -> Set of response objects

export const addQueueClient = (queueId, res) => {
  if (!queueClients.has(queueId)) {
    queueClients.set(queueId, new Set());
  }
  queueClients.get(queueId).add(res);

  res.on('close', () => {
    removeQueueClient(queueId, res);
  });
};

export const removeQueueClient = (queueId, res) => {
  if (queueClients.has(queueId)) {
    queueClients.get(queueId).delete(res);
    if (queueClients.get(queueId).size === 0) {
      queueClients.delete(queueId);
    }
  }
};

export const broadcastToQueue = (queueId, event, data) => {
  if (queueClients.has(queueId)) {
    const message = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    queueClients.get(queueId).forEach(res => {
      try {
        res.write(message);
      } catch (error) {
        console.error('Error broadcasting to queue client:', error);
      }
    });
  }
};

// Polling for order status changes
export const startOrderPolling = (orderId, res) => {
  let lastStatus = null;
  
  const checkStatus = async () => {
    try {
      const client = await pool.connect();
      try {
        const result = await client.query(
          `SELECT status, paid_at FROM orders WHERE id = $1`,
          [orderId]
        );

        if (result.rows.length > 0) {
          const { status, paid_at } = result.rows[0];
          
          if (status !== lastStatus) {
            lastStatus = status;
            
            // Broadcast status change
            let eventName = 'PaymentProcessing';
            if (status === 'PAID') {
              eventName = 'PaymentSucceeded';
            } else if (status === 'FAILED') {
              eventName = 'PaymentFailed';
            } else if (status === 'EXPIRED') {
              eventName = 'OrderExpired';
            }

            broadcastToOrder(orderId, eventName, { 
              orderId, 
              status, 
              paidAt: paid_at 
            });
          }
        }
      } finally {
        client.release();
      }
    } catch (error) {
      console.error('Error polling order status:', error);
    }
  };

  // Poll every 2 seconds
  const interval = setInterval(checkStatus, 2000);
  
  // Initial check
  checkStatus();

  // Cleanup on disconnect
  res.on('close', () => {
    clearInterval(interval);
  });

  return interval;
};

// Polling for queue position updates
export const startQueuePolling = (queueId, res) => {
  let lastState = null;
  
  const checkQueue = async () => {
    try {
      const client = await pool.connect();
      try {
        const result = await client.query(
          `SELECT position, admitted_at, queue_token FROM queue_entries WHERE id = $1`,
          [queueId]
        );

        if (result.rows.length > 0) {
          const { position, admitted_at, queue_token } = result.rows[0];
          const currentState = JSON.stringify({ position, admitted_at });
          
          if (currentState !== lastState) {
            lastState = currentState;
            
            broadcastToQueue(queueId, 'QueueUpdate', { 
              queueId,
              position, 
              admitted: !!admitted_at,
              queueToken: queue_token 
            });
          }
        }
      } finally {
        client.release();
      }
    } catch (error) {
      console.error('Error polling queue:', error);
    }
  };

  // Poll every 1 second
  const interval = setInterval(checkQueue, 1000);
  
  // Initial check
  checkQueue();

  // Cleanup on disconnect
  res.on('close', () => {
    clearInterval(interval);
  });

  return interval;
};
