# Campus Workshop Bookings — Design Plan (`design.md`)

## A. Talking to the Client (Plain Language)

So instead of keeping a messy paper sign-up sheet at the media lab, we're putting everything on a simple website with three pages: a login page, a student workshop booking page, and an admin dashboard for you to manage and monitor everything.

First, when anyone opens the website, they see the login page with two boxes—one for their username and one for their password—and a Login button. Depending on whether a student or an admin signs in, the site takes them straight to the right page.

If a student logs in, they land on the student workshops page where they can see every single workshop at the media lab—even the ones that already have zero spots left. Clicking on a workshop opens its details—showing which room it takes place in and how many seats are still available—along with a box to type their name and reserve one seat. Right after clicking to reserve, the page tells them clearly whether it worked (with their booking code and the new seat count) or why it couldn't go through.

If you log in as the admin, you land on your own admin dashboard page. From there, you can see at a glance which workshops still have open seats, which ones are completely full, and the exact list of students who reserved seats in each workshop along with their booking references.

Think about yesterday when Maya and Sam both saw the last photography seat at the same time. If both of them open that workshop while one seat is left and click to reserve without refreshing, only the first one who gets through takes that last seat. The second person immediately gets told the workshop is full so nobody double-books the last spot. And because everything—the student and admin accounts, the workshops, and all seat reservations—is saved in a real database file on the computer instead of only in memory, turning the server off and back on won't lose any bookings or mess up the remaining seat counts.

---

## B. Technical Instructions to the AI (No Code)

Build this with Node.js, Express, and SQLite so everything matches the exact behavior across all three pages below. Keep this section purely descriptive with no code and without naming internal architecture labels.

### 1. First Page — Login Screen (`index.html`) & `POST /api/login`

- The login page contains two inputs (`username` and `password`) and a `Login` button.
- Clicking `Login` sends an HTTP `POST` request to `/api/login` with a JSON body containing `username` and `password`.
- The `/api/login` endpoint has no extra auth middlewares blocking it; it takes the JSON body, checks `username` and `password` against the `users` table in the SQLite database (which stores each user's role as `student` or `admin`), and returns JSON with `true`, the user's info, and their `role` if login succeeds, or `false` (plus an error message) otherwise.
- On the frontend, if login succeeds (`true`), redirect `admin` users to the third page (`admin.html`, the admin dashboard) and redirect `student` users to the second page (`workshops.html`, the student workshops and booking screen); if it fails (`false`), stay on the login page and display a clear invalid-credentials error message.

### 2. Second Page — Student Workshops & Booking Screen (`workshops.html`)

- `GET /api/workshops`: Takes no body. Queries SQLite for all workshops (including workshops with `0` seats remaining) along with their room, total capacity, current booked count, and available seats, and returns them in JSON.
- `GET /api/workshops/:id`: Takes the workshop ID from the URL path (`req.params.id`). Queries SQLite for that specific workshop and returns its room, capacity, booked count, and available seats in JSON, or returns `400` if the ID is invalid and `404` if the workshop does not exist.
- `POST /api/workshops/:id/bookings`: Takes the workshop ID from the URL path (`req.params.id`) and a JSON body containing `studentName`. Passes through Express JSON body parsing middleware first, then validates that the workshop ID is valid and `studentName` is a non-empty string after trimming—rejecting missing, non-string, or blank names with `400` and unknown workshops with `404`, leaving the database completely unchanged.
- Inside the booking transaction, check current bookings against the workshop's capacity inside an immediate serialized SQLite write transaction so two concurrent requests for the last seat (like Maya then Sam without refreshing) cannot both succeed. If `availableSeats` is `0`, reject with `409 Conflict` and a JSON error message (`Workshop is full`). Otherwise, generate a unique booking reference, insert one booking row into SQLite, and return `201 Created` with the confirmation, booking reference, and updated workshop seat count.

### 3. Third Page — Admin Dashboard (`admin.html`) & `GET /api/admin/overview`

- The admin dashboard page lets the signed-in admin view the complete status of every workshop (open vs. full, room, total capacity, booked count, and remaining seats) as well as every reservation showing which student booked which workshop, their booking reference, and when they reserved.
- `GET /api/admin/overview`: Takes no body. Queries SQLite for all workshops with their current availability counts and joins the `bookings` table to return the full list of reservations ordered by newest or workshop ID, returning both `workshops` and `bookings` in JSON.
- On the admin frontend, support filtering or viewing reservations per workshop or all together, plus a manual refresh button so the client can see live updates whenever students reserve seats.

### 4. Middleware Order & Selection Data Decision

- Register `express.json()` and `express.static()` middleware in order before mounting the API routes, plus a JSON syntax error handler so malformed JSON returns `400` cleanly.
- When the student workshops page loads, fetch `GET /api/workshops` once so all workshops (including full ones) render immediately with their room and seat availability. When a student selects a workshop, update the selected workshop panel immediately from the fetched data without reloading the whole page (and support fetching `GET /api/workshops/:id`), then refresh the workshop list after every booking `POST` request so the displayed seat count always reflects the true state in SQLite.

---

## C4. Verification Log

1. **Two-tab last-seat test (Portrait Photography):**
   - _Action:_ Maya and Sam both opened Portrait Photography (Lab 2, 1 seat left) in two tabs. Maya booked first, then Sam tried to book without refreshing.
   - _Actual result:_ Maya got the last seat with reference `BK-2DC7BDB1` and seats dropped to `0 of 1`. Sam got `Workshop is full` and no extra seat was booked.

2. **Server restart test:**
   - _Action:_ I stopped the server with `Ctrl + C`, started it again with `npm start`, and refreshed the page.
   - _Actual result:_ Maya's booking (`BK-2DC7BDB1`) and `0 of 1` available seats on Portrait Photography were still saved in SQLite.
