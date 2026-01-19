module.exports = {
  // Hold configuration
  HOLD_EXPIRATION_MINUTES: 10,
  
  // Queue configuration
  QUEUE_BATCH_SIZE: 10,
  QUEUE_PROCESSING_INTERVAL_MS: 30000, // 30 seconds
  QUEUE_ACTIVE_DURATION_MINUTES: 10,
  
  // Order configuration
  ORDER_TIMEOUT_MINUTES: 15,
  
  // Seat status
  SEAT_STATUS: {
    AVAILABLE: 'AVAILABLE',
    HELD: 'HELD',
    SOLD: 'SOLD'
  },
  
  // Event status
  EVENT_STATUS: {
    DRAFT: 'BORRADOR',
    ON_SALE: 'EN_VENTA',
    SOLD_OUT: 'AGOTADO',
    CANCELLED: 'CANCELADO'
  },
  
  // Order status
  ORDER_STATUS: {
    PENDING: 'PENDING',
    PAID: 'PAID',
    FAILED: 'FAILED',
    CANCELLED: 'CANCELLED'
  },
  
  // Queue status
  QUEUE_STATUS: {
    WAITING: 'WAITING',
    ACTIVE: 'ACTIVE',
    EXPIRED: 'EXPIRED',
    COMPLETED: 'COMPLETED'
  },
  
  // User roles
  USER_ROLES: {
    USER: 'USER',
    ADMIN: 'ADMIN'
  },
  
  // SSE events
  SSE_EVENTS: {
    SEAT_HELD: 'SeatHeld',
    SEAT_RELEASED: 'SeatReleased',
    SEAT_SOLD: 'SeatSold',
    EVENT_SOLD_OUT: 'EventSoldOut',
    QUEUE_POSITION_UPDATED: 'QueuePositionUpdated'
  }
};