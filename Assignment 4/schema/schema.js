const {
  GraphQLSchema,
  GraphQLObjectType,
  GraphQLEnumType,
  GraphQLInputObjectType,
  GraphQLID,
  GraphQLString,
  GraphQLInt,
  GraphQLList,
  GraphQLNonNull,
} = require("graphql");
const resolvers = require("../resolvers/resolvers");

const SeatClassEnum = new GraphQLEnumType({
  name: "SeatClass",
  description: "Available railway ticket seat classes.",
  values: {
    SLEEPER: { value: "SLEEPER", description: "Sleeper Class" },
    AC_3: { value: "AC_3", description: "AC 3 Tier" },
    AC_2: { value: "AC_2", description: "AC 2 Tier" },
  },
});

const BookingStatusEnum = new GraphQLEnumType({
  name: "BookingStatus",
  description: "Current status of a railway ticket booking.",
  values: {
    CONFIRMED: { value: "CONFIRMED", description: "Ticket is confirmed" },
    CANCELLED: { value: "CANCELLED", description: "Ticket has been cancelled" },
  },
});

const TrainType = new GraphQLObjectType({
  name: "Train",
  description: "A railway train with route and live seat availability.",
  fields: () => ({
    id: { type: new GraphQLNonNull(GraphQLID) },
    trainNumber: { type: new GraphQLNonNull(GraphQLString) },
    name: { type: new GraphQLNonNull(GraphQLString) },
    source: { type: new GraphQLNonNull(GraphQLString) },
    destination: { type: new GraphQLNonNull(GraphQLString) },
    availableSeats: { type: new GraphQLNonNull(GraphQLInt) },
  }),
});

const PassengerType = new GraphQLObjectType({
  name: "Passenger",
  description: "A railway passenger with nested booking history.",
  fields: () => ({
    id: { type: new GraphQLNonNull(GraphQLID) },
    name: { type: new GraphQLNonNull(GraphQLString) },
    age: { type: new GraphQLNonNull(GraphQLInt) },
    bookings: {
      type: new GraphQLNonNull(
        new GraphQLList(new GraphQLNonNull(BookingType))
      ),
      resolve: resolvers.passengerBookingsResolver,
    },
  }),
});

const BookingType = new GraphQLObjectType({
  name: "Booking",
  description: "A railway ticket booking with nested train and passenger data.",
  fields: () => ({
    pnr: { type: new GraphQLNonNull(GraphQLID) },
    train: {
      type: new GraphQLNonNull(TrainType),
      resolve: resolvers.bookingTrainResolver,
    },
    passenger: {
      type: new GraphQLNonNull(PassengerType),
      resolve: resolvers.bookingPassengerResolver,
    },
    seatClass: { type: new GraphQLNonNull(SeatClassEnum) },
    status: { type: new GraphQLNonNull(BookingStatusEnum) },
  }),
});

const BookingInputType = new GraphQLInputObjectType({
  name: "BookingInput",
  description: "Input required to book a railway ticket.",
  fields: {
    trainId: { type: new GraphQLNonNull(GraphQLID) },
    passengerId: { type: new GraphQLNonNull(GraphQLID) },
    seatClass: { type: new GraphQLNonNull(SeatClassEnum) },
  },
});

const QueryType = new GraphQLObjectType({
  name: "Query",
  fields: {
    // Required Operation 1
    searchTrains: {
      type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(TrainType))),
      args: {
        source: { type: new GraphQLNonNull(GraphQLString) },
        destination: { type: new GraphQLNonNull(GraphQLString) },
      },
      resolve: resolvers.searchTrainsResolver,
    },
    // Required Operation 2
    bookingByPNR: {
      type: BookingType,
      args: {
        pnr: { type: new GraphQLNonNull(GraphQLID) },
      },
      resolve: resolvers.bookingByPNRResolver,
    },
    // Supplementary queries to support frontend dashboard & dropdowns
    trains: {
      type: new GraphQLNonNull(new GraphQLList(new GraphQLNonNull(TrainType))),
      resolve: resolvers.trainsResolver,
    },
    passengers: {
      type: new GraphQLNonNull(
        new GraphQLList(new GraphQLNonNull(PassengerType))
      ),
      resolve: resolvers.passengersResolver,
    },
    passengerById: {
      type: PassengerType,
      args: {
        id: { type: new GraphQLNonNull(GraphQLID) },
      },
      resolve: resolvers.passengerByIdResolver,
    },
    allBookings: {
      type: new GraphQLNonNull(
        new GraphQLList(new GraphQLNonNull(BookingType))
      ),
      resolve: resolvers.allBookingsResolver,
    },
  },
});

const MutationType = new GraphQLObjectType({
  name: "Mutation",
  fields: {
    // Required Operation 3
    bookTicket: {
      type: new GraphQLNonNull(BookingType),
      args: {
        input: { type: new GraphQLNonNull(BookingInputType) },
      },
      resolve: resolvers.bookTicketResolver,
    },
    // Required Operation 4
    cancelTicket: {
      type: new GraphQLNonNull(BookingType),
      args: {
        pnr: { type: new GraphQLNonNull(GraphQLID) },
      },
      resolve: resolvers.cancelTicketResolver,
    },
  },
});

const schema = new GraphQLSchema({
  query: QueryType,
  mutation: MutationType,
});

module.exports = {
  schema,
};
