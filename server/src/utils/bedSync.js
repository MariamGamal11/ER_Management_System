/**
 * Synchronizes ROOM.status based on the current service_status of its beds.
 * Rooms manually marked as 'Maintenance' are left untouched.
 */
async function syncRoomStatus(conn, roomId) {
  const [[room]] = await conn.query(
    'SELECT room_id, status FROM ROOM WHERE room_id = ?',
    [Number(roomId)]
  );
  if (!room || room.status === 'Maintenance') return;

  const [[counts]] = await conn.query(
    `SELECT
        COUNT(*) AS total_beds,
        SUM(CASE WHEN service_status = 'Available' THEN 1 ELSE 0 END) AS available_beds,
        SUM(CASE WHEN service_status = 'Occupied' THEN 1 ELSE 0 END) AS occupied_beds
     FROM BED
     WHERE room_id = ?`,
    [Number(roomId)]
  );

  const available = Number(counts.available_beds || 0);
  const occupied = Number(counts.occupied_beds || 0);

  let nextStatus = 'Available';
  if (available > 0) {
    nextStatus = 'Available';
  } else if (occupied > 0) {
    nextStatus = 'Occupied';
  }

  if (nextStatus !== room.status) {
    await conn.query('UPDATE ROOM SET status = ? WHERE room_id = ?', [
      nextStatus,
      Number(roomId),
    ]);
  }
}

module.exports = { syncRoomStatus };
