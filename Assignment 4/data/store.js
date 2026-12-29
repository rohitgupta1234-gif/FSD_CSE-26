const INITIAL_TRAINS = [
  {
    id: "1",
    trainNumber: "12951",
    name: "Mumbai Rajdhani Express",
    source: "Delhi",
    destination: "Mumbai",
    availableSeats: 5,
  },
  {
    id: "2",
    trainNumber: "12301",
    name: "Howrah Rajdhani Express",
    source: "Delhi",
    destination: "Kolkata",
    availableSeats: 3,
  },
  {
    id: "3",
    trainNumber: "12002",
    name: "Shatabdi Express",
    source: "Delhi",
    destination: "Chandigarh",
    availableSeats: 4,
  },
  {
    id: "4",
    trainNumber: "12627",
    name: "Karnataka Express",
    source: "Delhi",
    destination: "Bengaluru",
    availableSeats: 2,
  },
];

const INITIAL_PASSENGERS = [
  {
    id: "1",
    name: "Rahul Sharma",
    age: 25,
  },
  {
    id: "2",
    name: "Priya Verma",
    age: 22,
  },
  {
    id: "3",
    name: "Aman Singh",
    age: 30,
  },
];

// Note: Train 1 starts with 5 seats remaining after the seeded PNR1001 booking
const INITIAL_BOOKINGS = [
  {
    pnr: "PNR1001",
    trainId: "1",
    passengerId: "1",
    seatClass: "AC_3",
    status: "CONFIRMED",
  },
];

let trains = INITIAL_TRAINS.map((train) => ({ ...train }));
let passengers = INITIAL_PASSENGERS.map((passenger) => ({ ...passenger }));
let bookings = INITIAL_BOOKINGS.map((booking) => ({ ...booking }));
let nextPnrNumber = 1002;

function getTrains() {
  return trains;
}

function getTrainById(id) {
  return trains.find((train) => train.id === String(id)) || null;
}

function getPassengers() {
  return passengers;
}

function getPassengerById(id) {
  return passengers.find((passenger) => passenger.id === String(id)) || null;
}

function getBookings() {
  return bookings;
}

function getBookingByPNR(pnr) {
  const normalized = String(pnr).trim().toUpperCase();
  return (
    bookings.find((booking) => booking.pnr.toUpperCase() === normalized) || null
  );
}

function getBookingsByPassengerId(passengerId) {
  return bookings.filter((booking) => booking.passengerId === String(passengerId));
}

function generateUniquePNR() {
  let candidate;
  do {
    candidate = `PNR${nextPnrNumber++}`;
  } while (getBookingByPNR(candidate));
  return candidate;
}

function createBookingRecord({ trainId, passengerId, seatClass }) {
  const train = getTrainById(trainId);
  if (!train || train.availableSeats <= 0) {
    return null;
  }

  // Synchronous update ensures seat count and booking stay consistent
  const newBooking = {
    pnr: generateUniquePNR(),
    trainId: train.id,
    passengerId: String(passengerId),
    seatClass,
    status: "CONFIRMED",
  };

  train.availableSeats -= 1;
  bookings.push(newBooking);
  return newBooking;
}

function cancelBookingRecord(pnr) {
  const booking = getBookingByPNR(pnr);
  if (!booking || booking.status === "CANCELLED") {
    return null;
  }

  const train = getTrainById(booking.trainId);
  if (train) {
    train.availableSeats += 1;
  }

  booking.status = "CANCELLED";
  return booking;
}

function resetStore() {
  trains = INITIAL_TRAINS.map((train) => ({ ...train }));
  passengers = INITIAL_PASSENGERS.map((passenger) => ({ ...passenger }));
  bookings = INITIAL_BOOKINGS.map((booking) => ({ ...booking }));
  nextPnrNumber = 1002;
}

function setTrainSeats(trainId, count) {
  const train = getTrainById(trainId);
  if (train && Number.isInteger(count) && count >= 0) {
    train.availableSeats = count;
  }
}

module.exports = {
  INITIAL_TRAINS,
  INITIAL_PASSENGERS,
  INITIAL_BOOKINGS,
  getTrains,
  getTrainById,
  getPassengers,
  getPassengerById,
  getBookings,
  getBookingByPNR,
  getBookingsByPassengerId,
  createBookingRecord,
  cancelBookingRecord,
  resetStore,
  setTrainSeats,
};
