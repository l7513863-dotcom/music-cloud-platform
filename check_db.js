const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./music.db');

// 检查数据库完整性
db.serialize(() => {
  db.get("PRAGMA integrity_check;", (err, row) => {
    console.log("数据库完整性检查结果:", row);
  });

  // 统计歌曲数量
  db.get("SELECT COUNT(*) as count FROM songs;", (err, row) => {
    console.log("已迁移歌曲数量:", row.count);
    db.close();
  });
});