const sequelize = require('./db');

async function check() {
  try {
    await sequelize.authenticate();
    console.log('Connection has been established successfully.');
    
    const [results] = await sequelize.query("SHOW FULL COLUMNS FROM notifications");
    console.log('Notification Table Details:');
    results.forEach(col => {
      console.log(`- ${col.Field}: ${col.Type} (Null: ${col.Null})`);
    });
    
    process.exit(0);
  } catch (error) {
    console.error('Unable to connect to the database:', error);
    process.exit(1);
  }
}

check();
