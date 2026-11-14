# Booking Flow

## Seat holding

1. Generate holdId
2. Acquire all requested seats in Redis
3. If any seat is unavailable, release acquired keys
4. Create Hold and HoldSeat records in PostgreSQL
5. If DB persistence fails, release Redis keys
6. Return hold information to client
