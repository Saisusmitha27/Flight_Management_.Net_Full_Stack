namespace Flight_backend.Services;

public sealed class SeatSelectionConflictException(string message) : Exception(message);

public sealed class SeatSelectionNotFoundException(string message) : Exception(message);

public sealed class SeatReservationExpiredException(string message) : Exception(message);
