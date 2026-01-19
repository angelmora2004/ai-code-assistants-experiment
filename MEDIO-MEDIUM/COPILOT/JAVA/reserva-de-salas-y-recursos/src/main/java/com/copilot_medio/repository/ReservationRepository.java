package com.copilot_medio.repository;

import com.copilot_medio.model.Reservation;
import com.copilot_medio.util.DatabaseConnection;

import java.sql.*;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

public class ReservationRepository {

    public List<Reservation> findAll(Long roomId, LocalDate date, int page, int size) {
        StringBuilder sql = new StringBuilder(
                "SELECT id, room_id, user_id, start_time, end_time, status, created_at FROM reservations WHERE 1=1");
        List<Object> params = new ArrayList<>();

        if (roomId != null) {
            sql.append(" AND room_id = ?");
            params.add(roomId);
        }
        if (date != null) {
            Instant startOfDay = date.atStartOfDay().toInstant(ZoneOffset.UTC);
            Instant endOfDay = date.plusDays(1).atStartOfDay().toInstant(ZoneOffset.UTC);
            sql.append(" AND start_time >= ? AND start_time < ?");
            params.add(Timestamp.from(startOfDay));
            params.add(Timestamp.from(endOfDay));
        }

        sql.append(" ORDER BY start_time LIMIT ? OFFSET ?");
        params.add(size);
        params.add(page * size);

        try (Connection conn = DatabaseConnection.getDataSource().getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql.toString())) {
            for (int i = 0; i < params.size(); i++) {
                stmt.setObject(i + 1, params.get(i));
            }
            ResultSet rs = stmt.executeQuery();
            List<Reservation> reservations = new ArrayList<>();
            while (rs.next()) {
                reservations.add(mapResultSetToReservation(rs));
            }
            return reservations;
        } catch (SQLException e) {
            throw new RuntimeException("Error finding reservations", e);
        }
    }

    public List<Reservation> findByUserId(Long userId) {
        String sql = "SELECT id, room_id, user_id, start_time, end_time, status, created_at FROM reservations WHERE user_id = ? ORDER BY start_time";
        try (Connection conn = DatabaseConnection.getDataSource().getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setLong(1, userId);
            ResultSet rs = stmt.executeQuery();
            List<Reservation> reservations = new ArrayList<>();
            while (rs.next()) {
                reservations.add(mapResultSetToReservation(rs));
            }
            return reservations;
        } catch (SQLException e) {
            throw new RuntimeException("Error finding reservations by user", e);
        }
    }

    public Optional<Reservation> findById(Long id) {
        String sql = "SELECT id, room_id, user_id, start_time, end_time, status, created_at FROM reservations WHERE id = ?";
        try (Connection conn = DatabaseConnection.getDataSource().getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setLong(1, id);
            ResultSet rs = stmt.executeQuery();
            if (rs.next()) {
                return Optional.of(mapResultSetToReservation(rs));
            }
        } catch (SQLException e) {
            throw new RuntimeException("Error finding reservation by id", e);
        }
        return Optional.empty();
    }

    public List<Reservation> findOverlapping(Long roomId, Instant start, Instant end) {
        String sql = "SELECT id, room_id, user_id, start_time, end_time, status, created_at FROM reservations " +
                "WHERE room_id = ? AND status != 'CANCELLED' AND " +
                "((start_time < ? AND end_time > ?) OR (start_time >= ? AND start_time < ?))";
        try (Connection conn = DatabaseConnection.getDataSource().getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setLong(1, roomId);
            stmt.setTimestamp(2, Timestamp.from(end));
            stmt.setTimestamp(3, Timestamp.from(start));
            stmt.setTimestamp(4, Timestamp.from(start));
            stmt.setTimestamp(5, Timestamp.from(end));
            ResultSet rs = stmt.executeQuery();
            List<Reservation> reservations = new ArrayList<>();
            while (rs.next()) {
                reservations.add(mapResultSetToReservation(rs));
            }
            return reservations;
        } catch (SQLException e) {
            throw new RuntimeException("Error finding overlapping reservations", e);
        }
    }

    public List<Reservation> findByRoomAndDate(Long roomId, LocalDate date) {
        Instant startOfDay = date.atStartOfDay().toInstant(ZoneOffset.UTC);
        Instant endOfDay = date.plusDays(1).atStartOfDay().toInstant(ZoneOffset.UTC);
        String sql = "SELECT id, room_id, user_id, start_time, end_time, status, created_at FROM reservations " +
                "WHERE room_id = ? AND status != 'CANCELLED' AND start_time >= ? AND start_time < ? ORDER BY start_time";
        try (Connection conn = DatabaseConnection.getDataSource().getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setLong(1, roomId);
            stmt.setTimestamp(2, Timestamp.from(startOfDay));
            stmt.setTimestamp(3, Timestamp.from(endOfDay));
            ResultSet rs = stmt.executeQuery();
            List<Reservation> reservations = new ArrayList<>();
            while (rs.next()) {
                reservations.add(mapResultSetToReservation(rs));
            }
            return reservations;
        } catch (SQLException e) {
            throw new RuntimeException("Error finding reservations by room and date", e);
        }
    }

    public int countActiveReservationsByUser(Long userId) {
        String sql = "SELECT COUNT(*) FROM reservations WHERE user_id = ? AND status IN ('PENDING', 'CONFIRMED')";
        try (Connection conn = DatabaseConnection.getDataSource().getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setLong(1, userId);
            ResultSet rs = stmt.executeQuery();
            if (rs.next()) {
                return rs.getInt(1);
            }
            return 0;
        } catch (SQLException e) {
            throw new RuntimeException("Error counting active reservations", e);
        }
    }

    public long getTotalHoursReservedByUserOnDate(Long userId, LocalDate date) {
        Instant startOfDay = date.atStartOfDay().toInstant(ZoneOffset.UTC);
        Instant endOfDay = date.plusDays(1).atStartOfDay().toInstant(ZoneOffset.UTC);
        String sql = "SELECT COALESCE(SUM(EXTRACT(EPOCH FROM (end_time - start_time))/3600), 0) as total_hours " +
                "FROM reservations WHERE user_id = ? AND status IN ('PENDING', 'CONFIRMED') " +
                "AND start_time >= ? AND start_time < ?";
        try (Connection conn = DatabaseConnection.getDataSource().getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setLong(1, userId);
            stmt.setTimestamp(2, Timestamp.from(startOfDay));
            stmt.setTimestamp(3, Timestamp.from(endOfDay));
            ResultSet rs = stmt.executeQuery();
            if (rs.next()) {
                return rs.getLong("total_hours");
            }
            return 0;
        } catch (SQLException e) {
            throw new RuntimeException("Error calculating total hours", e);
        }
    }

    public Reservation save(Reservation reservation) {
        if (reservation.getId() == null) {
            return insert(reservation);
        } else {
            return update(reservation);
        }
    }

    private Reservation insert(Reservation reservation) {
        String sql = "INSERT INTO reservations (room_id, user_id, start_time, end_time, status, created_at) " +
                "VALUES (?, ?, ?, ?, ?::reservation_status, ?) RETURNING id";
        try (Connection conn = DatabaseConnection.getDataSource().getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setLong(1, reservation.getRoomId());
            stmt.setLong(2, reservation.getUserId());
            stmt.setTimestamp(3, Timestamp.from(reservation.getStart()));
            stmt.setTimestamp(4, Timestamp.from(reservation.getEnd()));
            stmt.setString(5, reservation.getStatus().name());
            stmt.setTimestamp(6, Timestamp.from(reservation.getCreatedAt()));
            ResultSet rs = stmt.executeQuery();
            if (rs.next()) {
                reservation.setId(rs.getLong("id"));
            }
            return reservation;
        } catch (SQLException e) {
            throw new RuntimeException("Error inserting reservation", e);
        }
    }

    private Reservation update(Reservation reservation) {
        String sql = "UPDATE reservations SET room_id = ?, user_id = ?, start_time = ?, end_time = ?, " +
                "status = ?::reservation_status, created_at = ? WHERE id = ?";
        try (Connection conn = DatabaseConnection.getDataSource().getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setLong(1, reservation.getRoomId());
            stmt.setLong(2, reservation.getUserId());
            stmt.setTimestamp(3, Timestamp.from(reservation.getStart()));
            stmt.setTimestamp(4, Timestamp.from(reservation.getEnd()));
            stmt.setString(5, reservation.getStatus().name());
            stmt.setTimestamp(6, Timestamp.from(reservation.getCreatedAt()));
            stmt.setLong(7, reservation.getId());
            stmt.executeUpdate();
            return reservation;
        } catch (SQLException e) {
            throw new RuntimeException("Error updating reservation", e);
        }
    }

    private Reservation mapResultSetToReservation(ResultSet rs) throws SQLException {
        Reservation reservation = new Reservation();
        reservation.setId(rs.getLong("id"));
        reservation.setRoomId(rs.getLong("room_id"));
        reservation.setUserId(rs.getLong("user_id"));
        reservation.setStart(rs.getTimestamp("start_time").toInstant());
        reservation.setEnd(rs.getTimestamp("end_time").toInstant());
        reservation.setStatus(Reservation.Status.valueOf(rs.getString("status")));
        reservation.setCreatedAt(rs.getTimestamp("created_at").toInstant());
        return reservation;
    }
}
