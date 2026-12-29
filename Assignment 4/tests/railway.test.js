const request = require("supertest");
const app = require("../server");
const store = require("../data/store");

async function gql(query, variables = {}) {
  return request(app)
    .post("/graphql")
    .set("Content-Type", "application/json")
    .send({ query, variables });
}

beforeEach(() => {
  store.resetStore();
});

describe("Assignment 4 — Railway Ticket Booking GraphQL API", () => {
  describe("searchTrains(source, destination)", () => {
    test("returns matching trains for a valid route", async () => {
      const res = await gql(`
        query {
          searchTrains(source: "Delhi", destination: "Mumbai") {
            id
            trainNumber
            name
            source
            destination
            availableSeats
          }
        }
      `);

      expect(res.status).toBe(200);
      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.searchTrains).toHaveLength(1);
      expect(res.body.data.searchTrains[0]).toEqual({
        id: "1",
        trainNumber: "12951",
        name: "Mumbai Rajdhani Express",
        source: "Delhi",
        destination: "Mumbai",
        availableSeats: 5,
      });
    });

    test("returns an empty array when no train matches the route", async () => {
      const res = await gql(`
        query {
          searchTrains(source: "Chennai", destination: "Jaipur") {
            id
            name
          }
        }
      `);

      expect(res.status).toBe(200);
      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.searchTrains).toEqual([]);
    });

    test("rejects identical or empty source and destination", async () => {
      const sameRes = await gql(`
        query {
          searchTrains(source: "Delhi", destination: "delhi") { id }
        }
      `);
      expect(sameRes.body.errors[0].message).toMatch(/cannot be the same/i);

      const emptyRes = await gql(`
        query {
          searchTrains(source: " ", destination: "Mumbai") { id }
        }
      `);
      expect(emptyRes.body.errors[0].message).toMatch(/required/i);
    });
  });

  describe("bookingByPNR(pnr)", () => {
    test("resolves nested train, passenger, and booking history for PNR1001", async () => {
      const res = await gql(`
        query {
          bookingByPNR(pnr: "PNR1001") {
            pnr
            seatClass
            status
            train {
              id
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
      `);

      expect(res.status).toBe(200);
      expect(res.body.errors).toBeUndefined();
      const booking = res.body.data.bookingByPNR;
      expect(booking.pnr).toBe("PNR1001");
      expect(booking.seatClass).toBe("AC_3");
      expect(booking.status).toBe("CONFIRMED");
      expect(booking.train.trainNumber).toBe("12951");
      expect(booking.passenger.name).toBe("Rahul Sharma");
      expect(booking.passenger.bookings[0].pnr).toBe("PNR1001");
    });

    test("returns null for an unknown PNR", async () => {
      const res = await gql(`
        query {
          bookingByPNR(pnr: "PNR9999") {
            pnr
          }
        }
      `);

      expect(res.status).toBe(200);
      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.bookingByPNR).toBeNull();
    });
  });

  describe("bookTicket(input)", () => {
    test("creates a booking, generates a unique PNR, and decrements seats by 1", async () => {
      const mutation = `
        mutation BookTicket($input: BookingInput!) {
          bookTicket(input: $input) {
            pnr
            seatClass
            status
            train {
              id
              name
              availableSeats
            }
            passenger {
              id
              name
            }
          }
        }
      `;

      const res = await gql(mutation, {
        input: { trainId: "1", passengerId: "2", seatClass: "SLEEPER" },
      });

      expect(res.status).toBe(200);
      expect(res.body.errors).toBeUndefined();
      const booking = res.body.data.bookTicket;
      expect(booking.pnr).toBe("PNR1002");
      expect(booking.status).toBe("CONFIRMED");
      expect(booking.seatClass).toBe("SLEEPER");
      expect(booking.train.availableSeats).toBe(4);
      expect(booking.passenger.name).toBe("Priya Verma");

      const lookupRes = await gql(`
        query {
          bookingByPNR(pnr: "PNR1002") {
            pnr
            status
            passenger { name }
          }
        }
      `);
      expect(lookupRes.body.data.bookingByPNR.pnr).toBe("PNR1002");
      expect(lookupRes.body.data.bookingByPNR.passenger.name).toBe(
        "Priya Verma"
      );
    });

    test("rejects booking when no seats are available", async () => {
      store.setTrainSeats("4", 0);

      const res = await gql(`
        mutation {
          bookTicket(input: { trainId: "4", passengerId: "3", seatClass: AC_2 }) {
            pnr
          }
        }
      `);

      expect(res.body.errors).toBeDefined();
      expect(res.body.errors[0].message).toMatch(/No seats available/i);
      expect(store.getTrainById("4").availableSeats).toBe(0);
      expect(store.getBookings()).toHaveLength(1);
    });

    test("rejects booking with an unknown train ID", async () => {
      const res = await gql(`
        mutation {
          bookTicket(input: { trainId: "999", passengerId: "1", seatClass: AC_3 }) {
            pnr
          }
        }
      `);

      expect(res.body.errors[0].message).toMatch(/Train not found/i);
      expect(store.getBookings()).toHaveLength(1);
    });

    test("rejects booking with an unknown passenger ID", async () => {
      const res = await gql(`
        mutation {
          bookTicket(input: { trainId: "1", passengerId: "999", seatClass: AC_3 }) {
            pnr
          }
        }
      `);

      expect(res.body.errors[0].message).toMatch(/Passenger not found/i);
      expect(store.getTrainById("1").availableSeats).toBe(5);
    });

    test("rejects invalid SeatClass enum values", async () => {
      const res = await gql(`
        mutation {
          bookTicket(input: { trainId: "1", passengerId: "1", seatClass: FIRST_CLASS }) {
            pnr
          }
        }
      `);

      expect(res.body.errors).toBeDefined();
      expect(res.body.errors[0].message).toMatch(/SeatClass/i);
    });
  });

  describe("cancelTicket(pnr)", () => {
    test("cancels a confirmed booking, restores 1 seat, and keeps it in history", async () => {
      const bookRes = await gql(`
        mutation {
          bookTicket(input: { trainId: "2", passengerId: "3", seatClass: AC_2 }) {
            pnr
            train { availableSeats }
          }
        }
      `);
      const pnr = bookRes.body.data.bookTicket.pnr;
      expect(bookRes.body.data.bookTicket.train.availableSeats).toBe(2);

      const cancelRes = await gql(`
        mutation Cancel($pnr: ID!) {
          cancelTicket(pnr: $pnr) {
            pnr
            status
            train { name availableSeats }
            passenger { name }
          }
        }
      `, { pnr });

      expect(cancelRes.body.errors).toBeUndefined();
      expect(cancelRes.body.data.cancelTicket.status).toBe("CANCELLED");
      expect(cancelRes.body.data.cancelTicket.train.availableSeats).toBe(3);

      const verifyRes = await gql(`
        query Check($pnr: ID!) {
          bookingByPNR(pnr: $pnr) {
            pnr
            status
            passenger {
              bookings { pnr status }
            }
          }
        }
      `, { pnr });

      expect(verifyRes.body.data.bookingByPNR.status).toBe("CANCELLED");
      expect(verifyRes.body.data.bookingByPNR.passenger.bookings[0].status).toBe(
        "CANCELLED"
      );
    });

    test("rejects repeated cancellation without restoring seats twice", async () => {
      await gql(`mutation { cancelTicket(pnr: "PNR1001") { pnr status } }`);
      expect(store.getTrainById("1").availableSeats).toBe(6);

      const secondCancel = await gql(`
        mutation { cancelTicket(pnr: "PNR1001") { pnr status } }
      `);

      expect(secondCancel.body.errors[0].message).toMatch(/already been cancelled/i);
      expect(store.getTrainById("1").availableSeats).toBe(6);
    });

    test("returns a clear error when cancelling an unknown PNR", async () => {
      const res = await gql(`
        mutation { cancelTicket(pnr: "PNR8888") { pnr } }
      `);

      expect(res.body.errors[0].message).toMatch(/Booking not found/i);
    });
  });

  describe("Frontend serving", () => {
    test("serves RailConnect dashboard HTML at /", async () => {
      const res = await request(app).get("/");
      expect(res.status).toBe(200);
      expect(res.headers["content-type"]).toMatch(/text\/html/);
      expect(res.text).toContain("RailConnect");
    });
  });
});
