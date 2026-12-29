# Assignment 4 — Railway Ticket Booking GraphQL API

## Objective

Build a multi-relational **GraphQL API** using **Express.js** and **`express-graphql`** to manage trains, passengers, and ticket bookings with nested queries, enums, seat-availability validation, and ticket cancellation — accompanied by the **RailConnect** booking dashboard.

## Technologies Used

- **Backend:** Node.js, Express.js, `express-graphql`, GraphQL (`graphql@15.8.0`)
- **Frontend:** HTML5, CSS3, Vanilla JavaScript (`fetch` API)
- **Testing:** Jest, Supertest

## Project Structure

```text
FSD_CSE-26/
└── Assignment 4/
    ├── package.json
    ├── package-lock.json
    ├── .gitignore
    ├── README.md
    ├── server.js
    ├── data/
    │   └── store.js
    ├── resolvers/
    │   └── resolvers.js
    ├── schema/
    │   └── schema.js
    ├── public/
    │   ├── index.html
    │   ├── style.css
    │   └── script.js
    └── tests/
        └── railway.test.js
```

## GraphQL Schema Overview

- **`Train`**: `id: ID!`, `trainNumber: String!`, `name: String!`, `source: String!`, `destination: String!`, `availableSeats: Int!`
- **`Passenger`**: `id: ID!`, `name: String!`, `age: Int!`, `bookings: [Booking!]!` *(nested)*
- **`Booking`**: `pnr: ID!`, `train: Train!` *(nested)*, `passenger: Passenger!` *(nested)*, `seatClass: SeatClass!`, `status: BookingStatus!`
- **`SeatClass` Enum**: `SLEEPER`, `AC_3`, `AC_2`
- **`BookingStatus` Enum**: `CONFIRMED`, `CANCELLED`
- **`BookingInput`**: `{ trainId: ID!, passengerId: ID!, seatClass: SeatClass! }`

### Required Operations

| Type | Operation | Purpose |
|---|---|---|
| Query | `searchTrains(source: String!, destination: String!): [Train!]!` | Filter trains by route and inspect live seats |
| Query | `bookingByPNR(pnr: ID!): Booking` | Fetch nested ticket, train, and passenger info |
| Mutation | `bookTicket(input: BookingInput!): Booking!` | Validate seats, deduct 1 seat, generate unique PNR |
| Mutation | `cancelTicket(pnr: ID!): Booking!` | Mark booking `CANCELLED` and restore 1 seat once |

### Supplementary Queries (for the Dashboard UI)

- `trains: [Train!]!`
- `passengers: [Passenger!]!`
- `passengerById(id: ID!): Passenger`
- `allBookings: [Booking!]!`

## Installation & Running

```bash
cd "Assignment 4"
npm install
npm start
```

- **Frontend Dashboard:** `http://localhost:3000`
- **GraphQL API & GraphiQL:** `http://localhost:3000/graphql`
- **Run Automated Tests:** `npm test`

## Example Queries & Mutations

### 1. Search Trains

```graphql
query SearchTrains {
  searchTrains(source: "Delhi", destination: "Mumbai") {
    id
    trainNumber
    name
    source
    destination
    availableSeats
  }
}
```

### 2. Find Booking by PNR (Nested Query)

```graphql
query FindBooking {
  bookingByPNR(pnr: "PNR1001") {
    pnr
    seatClass
    status
    train {
      trainNumber
      name
      source
      destination
      availableSeats
    }
    passenger {
      id
      name
      age
      bookings {
        pnr
        status
      }
    }
  }
}
```

### 3. Book Ticket

```graphql
mutation BookTicket {
  bookTicket(input: {
    trainId: "1"
    passengerId: "2"
    seatClass: SLEEPER
  }) {
    pnr
    seatClass
    status
    train { name availableSeats }
    passenger { name }
  }
}
```

### 4. Cancel Ticket

```graphql
mutation CancelTicket {
  cancelTicket(pnr: "PNR1001") {
    pnr
    status
    train { name availableSeats }
    passenger { name }
  }
}
```

## Sample Initial Data

- **Trains:**
  - `1`: `12951` — Mumbai Rajdhani Express (Delhi → Mumbai, **5 seats remaining** after seeded `PNR1001`)
  - `2`: `12301` — Howrah Rajdhani Express (Delhi → Kolkata, 3 seats)
  - `3`: `12002` — Shatabdi Express (Delhi → Chandigarh, 4 seats)
  - `4`: `12627` — Karnataka Express (Delhi → Bengaluru, 2 seats)
- **Passengers:** `1` Rahul Sharma (25), `2` Priya Verma (22), `3` Aman Singh (30)
- **Seeded Booking:** `PNR1001` — Train `1` (`12951`), Passenger `1` (Rahul Sharma), `AC_3`, `CONFIRMED`

## Storage Limitation

This assignment uses an **in-memory JavaScript store** (`data/store.js`). All bookings, cancellations, and seat counts reset when the server restarts.

## Error Messages

- `No seats available for the selected train.`
- `Train not found.`
- `Passenger not found.`
- `Booking not found for the provided PNR.`
- `This ticket has already been cancelled.`
- `Both source and destination stations are required.`
- `Source and destination stations cannot be the same.`

## GitHub Repository

- **Repository:** https://github.com/rohitgupta1234-gif/FSD_CSE-26
- **Assignment Folder:** https://github.com/rohitgupta1234-gif/FSD_CSE-26/tree/main/Assignment%204

## Future Improvements

- Persist trains, passengers, and bookings in PostgreSQL or MongoDB.
- Add authentication and passenger-scoped booking history.
- Add fare calculation and downloadable ticket receipts.
