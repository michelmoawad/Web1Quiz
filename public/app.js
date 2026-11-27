let workshops = [];
let selectedWorkshopId = null;

const workshopListEl = document.getElementById('workshop-list');
const emptySelectionEl = document.getElementById('empty-selection');
const selectedDetailsEl = document.getElementById('selected-details');
const detailTitleEl = document.getElementById('detail-title');
const detailStatusEl = document.getElementById('detail-status');
const detailRoomEl = document.getElementById('detail-room');
const detailSeatsEl = document.getElementById('detail-seats');
const detailCapacityEl = document.getElementById('detail-capacity');
const detailProgressEl = document.getElementById('detail-progress');
const bookingFormEl = document.getElementById('booking-form');
const studentNameInput = document.getElementById('student-name');
const bookBtn = document.getElementById('book-btn');
const feedbackBoxEl = document.getElementById('feedback-box');
const receiptCardEl = document.getElementById('receipt-card');
const receiptRefEl = document.getElementById('receipt-ref');
const receiptStudentEl = document.getElementById('receipt-student');
const receiptWorkshopEl = document.getElementById('receipt-workshop');
const receiptRemainingEl = document.getElementById('receipt-remaining');
const currentUserBadgeEl = document.getElementById('current-user-badge');
const refreshBtn = document.getElementById('refresh-btn');
const logoutBtn = document.getElementById('logout-btn');
const statTotalEl = document.getElementById('stat-total');
const statOpenEl = document.getElementById('stat-open');
const statSeatsEl = document.getElementById('stat-seats');

// Verify signed-in user from login page
function initUserSession() {
  const raw = sessionStorage.getItem('loggedInUser');
  if (!raw) {
    window.location.href = '/index.html';
    return;
  }
  try {
    const user = JSON.parse(raw);
    currentUserBadgeEl.textContent = `Signed in as ${user.fullName || user.username}`;
    if (!studentNameInput.value && user.fullName && user.role === 'student') {
      studentNameInput.value = user.fullName;
    }
  } catch (e) {
    window.location.href = '/index.html';
  }
}

function showFeedback(message, type) {
  feedbackBoxEl.textContent = message;
  feedbackBoxEl.className = 'alert ' + (type === 'success' ? 'alert-success' : 'alert-error');
  feedbackBoxEl.hidden = false;
}

function clearFeedback() {
  feedbackBoxEl.textContent = '';
  feedbackBoxEl.hidden = true;
}

function updateSummaryStats() {
  const total = workshops.length;
  const openCount = workshops.filter((w) => w.availableSeats > 0).length;
  const remainingSeats = workshops.reduce((sum, w) => sum + Math.max(0, w.availableSeats), 0);

  statTotalEl.textContent = String(total);
  statOpenEl.textContent = String(openCount);
  statSeatsEl.textContent = String(remainingSeats);
}

function renderWorkshopList() {
  workshopListEl.innerHTML = '';

  workshops.forEach((ws) => {
    const isSelected = ws.id === selectedWorkshopId;
    const isFull = ws.availableSeats <= 0;

    const card = document.createElement('div');
    card.className = 'workshop-card' + (isSelected ? ' selected' : '');
    card.tabIndex = 0;
    card.setAttribute('role', 'button');

    const topRow = document.createElement('div');
    topRow.className = 'workshop-card-top';

    const title = document.createElement('h3');
    title.textContent = ws.title;

    const badge = document.createElement('span');
    badge.className = 'status-badge ' + (isFull ? 'status-full' : 'status-open');
    badge.textContent = isFull
      ? 'Full (0 left)'
      : `${ws.availableSeats} seat${ws.availableSeats === 1 ? '' : 's'} left`;

    topRow.appendChild(title);
    topRow.appendChild(badge);

    const meta = document.createElement('div');
    meta.className = 'workshop-card-meta';
    meta.innerHTML = `
      <span><strong>Room:</strong> ${escapeHtml(ws.room)}</span>
      <span><strong>Capacity:</strong> ${ws.capacity}</span>
      <span><strong>Booked:</strong> ${ws.bookedCount}</span>
    `;

    card.appendChild(topRow);
    card.appendChild(meta);

    card.addEventListener('click', () => selectWorkshop(ws.id));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectWorkshop(ws.id);
      }
    });

    workshopListEl.appendChild(card);
  });
}

function renderSelectedWorkshop() {
  const ws = workshops.find((item) => item.id === selectedWorkshopId);
  if (!ws) {
    emptySelectionEl.hidden = false;
    selectedDetailsEl.hidden = true;
    return;
  }

  emptySelectionEl.hidden = true;
  selectedDetailsEl.hidden = false;

  const isFull = ws.availableSeats <= 0;
  detailTitleEl.textContent = ws.title;
  detailStatusEl.textContent = isFull ? 'Full' : 'Open';
  detailStatusEl.className = 'status-badge ' + (isFull ? 'status-full' : 'status-open');
  detailRoomEl.textContent = ws.room;
  detailSeatsEl.textContent = `${ws.availableSeats} of ${ws.capacity}`;
  detailCapacityEl.textContent = `${ws.capacity} seat${ws.capacity === 1 ? '' : 's'}`;

  const ratio = ws.capacity > 0 ? Math.min(100, Math.round((ws.bookedCount / ws.capacity) * 100)) : 100;
  detailProgressEl.style.width = `${ratio}%`;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function selectWorkshop(id) {
  selectedWorkshopId = id;
  clearFeedback();
  renderWorkshopList();
  renderSelectedWorkshop();
}

async function loadWorkshops() {
  try {
    const response = await fetch('/api/workshops');
    const data = await response.json();

    if (!response.ok) {
      showFeedback(data.error || 'Failed to load workshops.', 'error');
      return;
    }

    workshops = data.workshops || [];
    updateSummaryStats();
    renderWorkshopList();
    renderSelectedWorkshop();
  } catch (err) {
    showFeedback('Network error while loading workshops.', 'error');
  }
}

bookingFormEl.addEventListener('submit', async (e) => {
  e.preventDefault();
  clearFeedback();

  if (!selectedWorkshopId) {
    showFeedback('Please select a workshop first.', 'error');
    return;
  }

  const studentName = studentNameInput.value;
  bookBtn.disabled = true;
  bookBtn.textContent = 'Reserving...';

  try {
    const response = await fetch(`/api/workshops/${selectedWorkshopId}/bookings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ studentName })
    });

    const data = await response.json();

    if (!response.ok) {
      await loadWorkshops();
      showFeedback(data.error || 'Booking failed.', 'error');
      return;
    }

    await loadWorkshops();
    showFeedback(
      `Seat reserved! Reference ${data.booking.reference} (${data.workshop.availableSeats} seat(s) remaining).`,
      'success'
    );

    receiptRefEl.textContent = data.booking.reference;
    receiptStudentEl.textContent = data.booking.studentName;
    receiptWorkshopEl.textContent = `${data.workshop.title} (${data.workshop.room})`;
    receiptRemainingEl.textContent = `${data.workshop.availableSeats} of ${data.workshop.capacity}`;
    receiptCardEl.hidden = false;
  } catch (err) {
    showFeedback('Network error while submitting booking.', 'error');
  } finally {
    bookBtn.disabled = false;
    bookBtn.textContent = 'Reserve One Seat';
  }
});

refreshBtn.addEventListener('click', () => {
  clearFeedback();
  loadWorkshops();
});

logoutBtn.addEventListener('click', () => {
  sessionStorage.removeItem('loggedInUser');
  window.location.href = '/index.html';
});

initUserSession();
loadWorkshops();
