const crypto = require('crypto');
const db = require('../db');

// Return all workshops with live bookedCount and availableSeats
function getAllWorkshops() {
  const sql = `
    SELECT
      w.id,
      w.title,
      w.room,
      w.capacity,
      COUNT(b.id) AS bookedCount,
      (w.capacity - COUNT(b.id)) AS availableSeats
    FROM workshops w
    LEFT JOIN bookings b ON b.workshop_id = w.id
    GROUP BY w.id, w.title, w.room, w.capacity
    ORDER BY w.id ASC
  `;
  return db.prepare(sql).all();
}

// Return one workshop by ID with live availability, or null if not found
function getWorkshopById(id) {
  const sql = `
    SELECT
      w.id,
      w.title,
      w.room,
      w.capacity,
      COUNT(b.id) AS bookedCount,
      (w.capacity - COUNT(b.id)) AS availableSeats
    FROM workshops w
    LEFT JOIN bookings b ON b.workshop_id = w.id
    WHERE w.id = ?
    GROUP BY w.id, w.title, w.room, w.capacity
  `;
  return db.prepare(sql).get(id) || null;
}

// Return all bookings joined with workshop title and room for the admin dashboard
function getAllBookingsWithWorkshops() {
  const sql = `
    SELECT
      b.id,
      b.reference,
      b.workshop_id AS workshopId,
      w.title AS workshopTitle,
      w.room AS workshopRoom,
      b.student_name AS studentName,
      b.created_at AS createdAt
    FROM bookings b
    INNER JOIN workshops w ON w.id = b.workshop_id
    ORDER BY b.id DESC
  `;
  return db.prepare(sql).all();
}

function generateBookingReference() {
  return 'BK-' + crypto.randomBytes(4).toString('hex').toUpperCase();
}

// Atomic transaction so two concurrent requests cannot double-book the last seat
const reserveSeatTransaction = db.transaction((workshopId, studentName) => {
  const workshop = db
    .prepare('SELECT id, title, room, capacity FROM workshops WHERE id = ?')
    .get(workshopId);

  if (!workshop) {
    const err = new Error('Workshop not found');
    err.statusCode = 404;
    throw err;
  }

  const countRow = db
    .prepare('SELECT COUNT(*) AS count FROM bookings WHERE workshop_id = ?')
    .get(workshopId);

  if (countRow.count >= workshop.capacity) {
    const err = new Error('Workshop is full');
    err.statusCode = 409;
    throw err;
  }

  const reference = generateBookingReference();

  db.prepare(
    'INSERT INTO bookings (reference, workshop_id, student_name) VALUES (?, ?, ?)'
  ).run(reference, workshopId, studentName);

  const updatedWorkshop = getWorkshopById(workshopId);

  return {
    booking: {
      reference,
      workshopId,
      studentName
    },
    workshop: updatedWorkshop
  };
});

function createBooking(workshopId, studentName) {
  return reserveSeatTransaction.immediate(workshopId, studentName);
}

module.exports = {
  getAllWorkshops,
  getWorkshopById,
  getAllBookingsWithWorkshops,
  createBooking
};
