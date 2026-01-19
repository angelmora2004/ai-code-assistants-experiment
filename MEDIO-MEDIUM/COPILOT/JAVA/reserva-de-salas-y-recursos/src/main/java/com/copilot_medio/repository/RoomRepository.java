package com.copilot_medio.repository;

import com.copilot_medio.model.Room;
import com.copilot_medio.util.DatabaseConnection;

import java.sql.*;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;

public class RoomRepository {

    public List<Room> findAll(int page, int size, String search, Integer minCapacity, String resource) {
        StringBuilder sql = new StringBuilder("SELECT id, name, capacity, resources FROM rooms WHERE 1=1");
        List<Object> params = new ArrayList<>();

        if (search != null && !search.isEmpty()) {
            sql.append(" AND LOWER(name) LIKE LOWER(?)");
            params.add("%" + search + "%");
        }
        if (minCapacity != null) {
            sql.append(" AND capacity >= ?");
            params.add(minCapacity);
        }
        if (resource != null && !resource.isEmpty()) {
            sql.append(" AND ? = ANY(resources)");
            params.add(resource);
        }

        sql.append(" ORDER BY id LIMIT ? OFFSET ?");
        params.add(size);
        params.add(page * size);

        try (Connection conn = DatabaseConnection.getDataSource().getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql.toString())) {
            for (int i = 0; i < params.size(); i++) {
                stmt.setObject(i + 1, params.get(i));
            }
            ResultSet rs = stmt.executeQuery();
            List<Room> rooms = new ArrayList<>();
            while (rs.next()) {
                rooms.add(mapResultSetToRoom(rs));
            }
            return rooms;
        } catch (SQLException e) {
            throw new RuntimeException("Error finding rooms", e);
        }
    }

    public long count(String search, Integer minCapacity, String resource) {
        StringBuilder sql = new StringBuilder("SELECT COUNT(*) FROM rooms WHERE 1=1");
        List<Object> params = new ArrayList<>();

        if (search != null && !search.isEmpty()) {
            sql.append(" AND LOWER(name) LIKE LOWER(?)");
            params.add("%" + search + "%");
        }
        if (minCapacity != null) {
            sql.append(" AND capacity >= ?");
            params.add(minCapacity);
        }
        if (resource != null && !resource.isEmpty()) {
            sql.append(" AND ? = ANY(resources)");
            params.add(resource);
        }

        try (Connection conn = DatabaseConnection.getDataSource().getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql.toString())) {
            for (int i = 0; i < params.size(); i++) {
                stmt.setObject(i + 1, params.get(i));
            }
            ResultSet rs = stmt.executeQuery();
            if (rs.next()) {
                return rs.getLong(1);
            }
            return 0;
        } catch (SQLException e) {
            throw new RuntimeException("Error counting rooms", e);
        }
    }

    public Optional<Room> findById(Long id) {
        String sql = "SELECT id, name, capacity, resources FROM rooms WHERE id = ?";
        try (Connection conn = DatabaseConnection.getDataSource().getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setLong(1, id);
            ResultSet rs = stmt.executeQuery();
            if (rs.next()) {
                return Optional.of(mapResultSetToRoom(rs));
            }
        } catch (SQLException e) {
            throw new RuntimeException("Error finding room by id", e);
        }
        return Optional.empty();
    }

    public Room save(Room room) {
        if (room.getId() == null) {
            return insert(room);
        } else {
            return update(room);
        }
    }

    private Room insert(Room room) {
        String sql = "INSERT INTO rooms (name, capacity, resources) VALUES (?, ?, ?) RETURNING id";
        try (Connection conn = DatabaseConnection.getDataSource().getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setString(1, room.getName());
            stmt.setInt(2, room.getCapacity());
            Array resourcesArray = conn.createArrayOf("text", room.getResources().toArray());
            stmt.setArray(3, resourcesArray);
            ResultSet rs = stmt.executeQuery();
            if (rs.next()) {
                room.setId(rs.getLong("id"));
            }
            return room;
        } catch (SQLException e) {
            throw new RuntimeException("Error inserting room", e);
        }
    }

    private Room update(Room room) {
        String sql = "UPDATE rooms SET name = ?, capacity = ?, resources = ? WHERE id = ?";
        try (Connection conn = DatabaseConnection.getDataSource().getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setString(1, room.getName());
            stmt.setInt(2, room.getCapacity());
            Array resourcesArray = conn.createArrayOf("text", room.getResources().toArray());
            stmt.setArray(3, resourcesArray);
            stmt.setLong(4, room.getId());
            stmt.executeUpdate();
            return room;
        } catch (SQLException e) {
            throw new RuntimeException("Error updating room", e);
        }
    }

    public void delete(Long id) {
        String sql = "DELETE FROM rooms WHERE id = ?";
        try (Connection conn = DatabaseConnection.getDataSource().getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setLong(1, id);
            stmt.executeUpdate();
        } catch (SQLException e) {
            throw new RuntimeException("Error deleting room", e);
        }
    }

    private Room mapResultSetToRoom(ResultSet rs) throws SQLException {
        Room room = new Room();
        room.setId(rs.getLong("id"));
        room.setName(rs.getString("name"));
        room.setCapacity(rs.getInt("capacity"));
        Array resourcesArray = rs.getArray("resources");
        if (resourcesArray != null) {
            String[] resources = (String[]) resourcesArray.getArray();
            room.setResources(Arrays.asList(resources));
        } else {
            room.setResources(new ArrayList<>());
        }
        return room;
    }
}
