const axios = require('axios');

async function debug() {
  try {
    console.log('Attempting login...');
    const loginRes = await axios.post('http://localhost:5001/api/auth/login', {
      email: 'admin@inturn.com',
      password: 'password123'
    });
    
    const token = loginRes.data.token;
    console.log('Login successful. Token obtained.');
    
    console.log('Fetching notifications...');
    const notifRes = await axios.get('http://localhost:5001/api/notifications', {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('Notifications:', notifRes.data);
    
  } catch (error) {
    if (error.response) {
      console.log('Error Status:', error.response.status);
      console.log('Error Data:', error.response.data);
    } else {
      console.log('Error Message:', error.message);
    }
  }
}

debug();
