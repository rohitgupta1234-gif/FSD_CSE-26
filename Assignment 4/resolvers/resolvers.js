const store = require("../data/store");

function searchTrainsResolver(_, { source, destination }) {
  const cleanSource = typeof source === "string" ? source.trim() : "";
  const cleanDestination =
    typeof destination === "string" ? destination.trim() : "";

  if (!cleanSource || !cleanDestination) {
    throw new Error("Both source and destination stations are required.");
  }

  if (cleanSource.toLowerCase() === cleanDestination.toLowerCase()) {
    throw new Error("Source and destination stations cannot be the same.");
  }

  const srcLower = cleanSource.toLowerCase();
  const destLower = cleanDestination.toLowerCase();

  return store
    .getTrains()
    .filter(
      (train) =>
        train.source.toLowerCase() === srcLower &&
        train.destination.toLowerCase() === destLower
    );
}

function bookingByPNRResolver(_, { pnr }) {
  const cleanPnr = typeof pnr === "string" ? pnr.trim() : "";
  if (!cleanPnr) {
    throw new Error("PNR is required.");
  }
  return store.getBookingByPNR(cleanPnr);
}

function bookTicketResolver(_, { input }) {
  if (!input || typeof input !== "object") {
    throw new Error("Booking input is required.");
  }

  const { trainId, passengerId, seatClass } = input;
  const train = store.getTrainById(trainId);
  if (!train) {
    throw new Error("Train not found.");
  }

  const passenger = store.getPassengerById(passengerId);
  if (!passenger) {
    throw new Error("Passenger not found.");
  }

  if (train.availableSeats <= 0) {
    throw new Error("No seats available for the selected train.");
  }

  const booking = store.createBookingRecord({
    trainId: train.id,
    passengerId: passenger.id,
    seatClass,
  });

  if (!booking) {
    throw new Error("No seats available for the selected train.");
  }

  return booking;
}

function cancelTicketResolver(_, { pnr }) {
  const cleanPnr = typeof pnr === "string" ? pnr.trim() : "";
  if (!cleanPnr) {
    throw new Error("PNR is required.");
  }

  const booking = store.getBookingByPNR(cleanPnr);
  if (!booking) {
    throw new Error("Booking not found for the provided PNR.");
  }

  if (booking.status === "CANCELLED") {
    throw new Error("This ticket has already been cancelled.");
  }

  const updated = store.cancelBookingRecord(cleanPnr);
  return updated;
}

module.exports = {
  searchTrainsResolver,
  bookingByPNRResolver,
  bookTicketResolver,
  cancelTicketResolver,
  trainsResolver: () => store.getTrains(),
  passengersResolver: () => store.getPassengers(),
  passengerByIdResolver: (_, { id }) => store.getPassengerById(id),
  allBookingsResolver: () => store.getBookings(),
  bookingTrainResolver: (booking) => store.getTrainById(booking.trainId),
  bookingPassengerResolver: (booking) =>
    store.getPassengerById(booking.passengerId),
  passengerBookingsResolver: (passenger) =>
    store.getBookingsByPassengerId(passenger.id),
};
