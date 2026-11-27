let adminWorkshops = [];
let adminBookings = [];
let selectedFilter = 'all';

const adminUserBadge = document.getElementById('admin-user-badge');
const adminRefreshBtn = document.getElementById('admin-refresh-btn');
const adminLogoutBtn = document.getElementById('admin-logout-btn');
const adminErrorEl = document.getElementById('admin-error');
const statBookingsEl = document.getElementById('admin-stat-bookings');
const statAvailableEl = document.getElementById('admin-stat-available');
const statOpenEl = document.getElementById('admin-stat-open');
const statFullEl = document.getElementById('admin-stat-full');
const workshopCardsEl = document.getElementById('admin-workshop-cards');
const workshopFilterEl = document.getElementById('workshop-filter');
const filterLabelEl = document.getElementById('filter-label');
const noBookingsMsgEl = document.getElementById('no-bookings-msg');
const bookingsTableWrapEl = document.getElementById('bookings-table-wrap');
const bookingsTbodyEl = document.getElementById('bookings-tbody');

function initAdminSession() {
  const raw = sessionStorage.getItem('loggedInUser');
  if (!raw) {
    window.location.href = '/index.html';
    return;
  }
  try {
    const user = JSON.parse(raw);
    if (user.role !== 'admin') {
      window.location.href = '/workshops.html';
      return;
    }
    adminUserBadge.textContent = `Admin: ${user.fullName || user.username}`;
  } catch (e) {
    window.location.href = '/index.html';
  }
}

function showAdminError(message) {
  adminErrorEl.textContent = message;
  adminErrorEl.hidden = false;
}

function clearAdminError() {
  adminErrorEl.textContent = '';
  adminErrorEl.hidden = true;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function renderAdminStats() {
  const totalBookings = adminBookings.length;
  const availableLeft = adminWorkshops.reduce((sum, w) => sum + Math.max(0, w.availableSeats), 0);
  const openCount = adminWorkshops.filter((w) => w.availableSeats > 0).length;
  const fullCount = adminWorkshops.filter((w) => w.availableSeats <= 0).length;

  statBookingsEl.textContent = String(totalBookings);
  statAvailableEl.textContent = String(availableLeft);
  statOpenEl.textContent = String(openCount);
  statFullEl.textContent = String(fullCount);
}

function renderWorkshopStatusCards() {
  workshopCardsEl.innerHTML = '';

  adminWorkshops.forEach((ws) => {
    const isFull = ws.availableSeats <= 0;
    const isSelected = String(ws.id) === String(selectedFilter);

    const card = document.createElement('div');
    card.className = 'workshop-card admin-workshop-card' + (isSelected ? ' selected' : '');
    card.tabIndex = 0;

    const ratio = ws.capacity > 0 ? Math.min(100, Math.round((ws.bookedCount / ws.capacity) * 100)) : 100;

    card.innerHTML = `
      <div class="workshop-card-top">
        <h3>${escapeHtml(ws.title)}</h3>
        <span class="status-badge ${isFull ? 'status-full' : 'status-open'}">
          ${isFull ? 'FULL' : 'AVAILABLE'}
        </span>
      </div>
      <div class="workshop-card-meta">
        <span><strong>Room:</strong> ${escapeHtml(ws.room)}</span>
        <span><strong>Booked:</strong> ${ws.bookedCount} / ${ws.capacity}</span>
        <span><strong>Left:</strong> ${ws.availableSeats}</span>
      </div>
      <div class="progress-track">
        <div class="progress-fill" style="width: ${ratio}%"></div>
      </div>
    `;

    card.addEventListener('click', () => {
      selectedFilter = isSelected ? 'all' : String(ws.id);
      workshopFilterEl.value = selectedFilter;
      renderWorkshopStatusCards();
      renderBookingsTable();
    });

    workshopCardsEl.appendChild(card);
  });
}

function populateFilterOptions() {
  const previous = selectedFilter;
  workshopFilterEl.innerHTML = '<option value="all">All Workshops</option>';

  adminWorkshops.forEach((ws) => {
    const opt = document.createElement('option');
    opt.value = String(ws.id);
    opt.textContent = `${ws.title} (${ws.room})`;
    workshopFilterEl.appendChild(opt);
  });

  workshopFilterEl.value = previous;
}

function renderBookingsTable() {
  const filtered = selectedFilter === 'all'
    ? adminBookings
    : adminBookings.filter((b) => String(b.workshopId) === String(selectedFilter));

  if (selectedFilter === 'all') {
    filterLabelEl.textContent = `Showing all ${filtered.length} reservation(s)`;
  } else {
    const ws = adminWorkshops.find((w) => String(w.id) === String(selectedFilter));
    filterLabelEl.textContent = ws
      ? `Filtered by ${ws.title} (${filtered.length} reservation(s))`
      : `Filtered (${filtered.length})`;
  }

  bookingsTbodyEl.innerHTML = '';

  if (filtered.length === 0) {
    noBookingsMsgEl.hidden = false;
    bookingsTableWrapEl.hidden = true;
    return;
  }

  noBookingsMsgEl.hidden = true;
  bookingsTableWrapEl.hidden = false;

  filtered.forEach((b) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><span class="ref-code">${escapeHtml(b.reference)}</span></td>
      <td><strong>${escapeHtml(b.studentName)}</strong></td>
      <td>${escapeHtml(b.workshopTitle)}</td>
      <td>${escapeHtml(b.workshopRoom)}</td>
      <td>${escapeHtml(b.createdAt)}</td>
    `;
    bookingsTbodyEl.appendChild(tr);
  });
}

async function loadAdminOverview() {
  clearAdminError();
  try {
    const response = await fetch('/api/admin/overview');
    const data = await response.json();

    if (!response.ok) {
      showAdminError(data.error || 'Failed to load admin overview.');
      return;
    }

    adminWorkshops = data.workshops || [];
    adminBookings = data.bookings || [];

    renderAdminStats();
    populateFilterOptions();
    renderWorkshopStatusCards();
    renderBookingsTable();
  } catch (err) {
    showAdminError('Network error while loading admin overview.');
  }
}

workshopFilterEl.addEventListener('change', (e) => {
  selectedFilter = e.target.value;
  renderWorkshopStatusCards();
  renderBookingsTable();
});

adminRefreshBtn.addEventListener('click', () => {
  loadAdminOverview();
});

adminLogoutBtn.addEventListener('click', () => {
  sessionStorage.removeItem('loggedInUser');
  window.location.href = '/index.html';
});

initAdminSession();
loadAdminOverview();
