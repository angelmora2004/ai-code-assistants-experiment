import express from 'express';
import * as venueService from '../services/venueService.js';
import * as eventService from '../services/eventService.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = express.Router();

// All admin routes require ADMIN role
router.use(authenticate, requireRole('ADMIN'));

// ===== VENUES =====

// Create venue
router.post('/venues', async (req, res, next) => {
  try {
    const { name, layout } = req.body;
    const venue = await venueService.createVenue(name, layout);
    res.status(201).json(venue);
  } catch (error) {
    next(error);
  }
});

// Get all venues
router.get('/venues', async (req, res, next) => {
  try {
    const venues = await venueService.getVenues();
    res.json(venues);
  } catch (error) {
    next(error);
  }
});

// Get venue
router.get('/venues/:id', async (req, res, next) => {
  try {
    const venue = await venueService.getVenue(req.params.id);
    res.json(venue);
  } catch (error) {
    next(error);
  }
});

// Update venue
router.put('/venues/:id', async (req, res, next) => {
  try {
    const { name, layout } = req.body;
    const venue = await venueService.updateVenue(req.params.id, name, layout);
    res.json(venue);
  } catch (error) {
    next(error);
  }
});

// Delete venue
router.delete('/venues/:id', async (req, res, next) => {
  try {
    const result = await venueService.deleteVenue(req.params.id);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

// ===== EVENTS =====

// Create event
router.post('/events', async (req, res, next) => {
  try {
    const { venueId, name, startAt, highDemand, pricingTiers } = req.body;
    const event = await eventService.createEvent(
      venueId,
      name,
      startAt,
      highDemand,
      pricingTiers
    );
    res.status(201).json(event);
  } catch (error) {
    next(error);
  }
});

// Update event
router.put('/events/:id', async (req, res, next) => {
  try {
    const event = await eventService.updateEvent(req.params.id, req.body);
    res.json(event);
  } catch (error) {
    next(error);
  }
});

// Delete event
router.delete('/events/:id', async (req, res, next) => {
  try {
    const result = await eventService.deleteEvent(req.params.id);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

export default router;
