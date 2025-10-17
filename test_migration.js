const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// 测试1: 正常检查
console.log('=== 测试1: 正常完整性检查 ===');
execSync('node check_files.js', { stdio: 'inherit' });

// 测试2: 模拟文件缺失
console.log('\n=== 测试2: 模拟文件缺失 ===');
const testFile = 'uploads/test_missing.mp3';
fs.writeFileSync(testFile, 'test');
execSync('node check_files.js', { stdio: 'inherit' });
fs.unlinkSync(testFile);

// 测试3: 模拟无效记录
console.log('\n=== 测试3: 模拟无效记录 ===');
execSync('sqlite3 music.db "INSERT INTO songs (title, artist, file_path) VALUES (\'Test\', \'Artist\', \'invalid/path.mp3\')"');
execSync('node check_files.js', { stdio: 'inherit' });

// 测试4: 验证备份
console.log('\n=== 测试4: 验证备份 ===');
console.log('备份文件列表:');
console.log(execSync('dir backups', { encoding: 'utf-8' }));

// 测试5: 验证日志
console.log('\n=== 测试5: 验证日志 ===');
console.log('迁移日志内容:');
console.log(fs.readFileSync('migration.log', 'utf-8'));

// 清理测试数据
execSync('sqlite3 music.db "DELETE FROM songs WHERE file_path = \'invalid/path.mp3\'"');