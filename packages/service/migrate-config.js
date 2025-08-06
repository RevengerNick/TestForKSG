require('dotenv').config(); // Загружаем .env вручную

module.exports = {
  databaseUrl: `postgres://${process.env.DB_USER}:${process.env.DB_PASSWORD}@${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_DATABASE}`,
  dir: 'migrations',
  migrationsTable: 'pgmigrations',
};