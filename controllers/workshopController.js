const workshopModel = require('../models/workshopModel');

function parseWorkshopId(rawId) {
  if (!/^[1-9]\d*$/.test(String(rawId))) {
    return null;
  }
  return Number(rawId);
}

// GET /api/workshops
function listWorkshops(req, res) {
  try {
    const workshops = workshopModel.getAllWorkshops();
    return res.status(200).json({ workshops });
  } catch (err) {
    console.error('Error listing workshops:', err);
    return res.status(500).json({ error: 'Failed to load workshops' });
  }
}

// GET /api/workshops/:id
function getWorkshop(req, res) {
  const workshopId = parseWorkshopId(req.params.id);
  if (!workshopId) {
    return res.status(400).json({ error: 'Invalid workshop ID' });
  }

  try {
    const workshop = workshopModel.getWorkshopById(workshopId);
    if (!workshop) {
      return res.status(404).json({ error: 'Workshop not found' });
    }
    return res.status(200).json({ workshop });
  } catch (err) {
    console.error('Error getting workshop:', err);
    return res.status(500).json({ error: 'Failed to load workshop' });
  }
}

// POST /api/workshops/:id/bookings
function bookWorkshopSeat(req, res) {
  const workshopId = parseWorkshopId(req.params.id);
  if (!workshopId) {
    return res.status(400).json({ error: 'Invalid workshop ID' });
  }

  const rawName = req.body ? req.body.studentName : undefined;

  if (typeof rawName !== 'string') {
    return res.status(400).json({ error: 'Student name must be a text string' });
  }

  const trimmedName = rawName.trim();
  if (trimmedName.length === 0) {
    return res.status(400).json({ error: 'Student name cannot be blank' });
  }

  try {
    const result = workshopModel.createBooking(workshopId, trimmedName);
    return res.status(201).json({
      message: 'Booking confirmed',
      booking: result.booking,
      workshop: result.workshop
    });
  } catch (err) {
    if (err.statusCode === 404 || err.statusCode === 409) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    console.error('Error creating booking:', err);
    return res.status(500).json({ error: 'Failed to create booking' });
  }
}

// GET /api/admin/overview
function getAdminOverview(req, res) {
  try {
    const workshops = workshopModel.getAllWorkshops();
    const bookings = workshopModel.getAllBookingsWithWorkshops();
    return res.status(200).json({ workshops, bookings });
  } catch (err) {
    console.error('Error loading admin overview:', err);
    return res.status(500).json({ error: 'Failed to load admin overview' });
  }
}

module.exports = {
  listWorkshops,
  getWorkshop,
  bookWorkshopSeat,
  getAdminOverview
};
