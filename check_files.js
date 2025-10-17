const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const { exec } = require('child_process');

// 备份数据库
const backupDatabase = () => {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = `backups/music_${timestamp}.db`;
  
  return new Promise((resolve, reject) => {
    exec(`sqlite3 music.db ".backup '${backupPath}'"`, (error) => {
      if (error) return reject(error);
      console.log(`数据库已备份到: ${backupPath}`);
      resolve();
    });
  });
};

const db = new sqlite3.Database('./music.db');

// 获取数据库中的文件路径
db.all("SELECT file_path FROM songs", [], (err, dbFiles) => {
  if (err) throw err;

  // 获取实际文件列表
  const walkDir = (dir) => {
    let results = [];
    const list = fs.readdirSync(dir);
    list.forEach(file => {
      file = path.join(dir, file);
      const stat = fs.statSync(file);
      if (stat && stat.isDirectory()) {
        results = results.concat(walkDir(file));
      } else {
        results.push(file);
      }
    });
    return results;
  };

  const actualFiles = walkDir('uploads')
    .filter(f => ['.mp3','.wav','.ogg'].includes(path.extname(f).toLowerCase()));

  // 对比结果
  const dbPaths = dbFiles.map(f => path.normalize(f.file_path));
  const missingInDb = actualFiles.filter(f => !dbPaths.includes(path.normalize(f)));
  const orphanRecords = dbFiles.filter(f => !fs.existsSync(f.file_path));

  // 记录检查结果
  const logResult = () => {
    const timestamp = new Date().toISOString();
    const result = {
      timestamp,
      fileCount: actualFiles.length,
      dbRecords: dbFiles.length,
      missingInDb: missingInDb.length,
      orphanRecords: orphanRecords.length
    };
    
    fs.appendFileSync('migration.log', 
      `${timestamp} [CHECK] ${JSON.stringify(result)}
`);
  };

  console.log('文件完整性检查结果:');
  console.log(`- 总文件数: ${actualFiles.length}`);
  console.log(`- 数据库记录数: ${dbFiles.length}`);
  console.log(`- 未入库文件: ${missingInDb.length}`);
  console.log(`- 无效记录: ${orphanRecords.length}`);

  // 自动处理异常情况
  if (missingInDb.length > 0 || orphanRecords.length > 0) {
    backupDatabase()
      .then(() => {
        logResult();
        db.close();
      })
      .catch(err => {
        console.error('备份失败:', err);
        logResult();
        db.close();
      });
  } else {
    logResult();
    db.close();
  }
});