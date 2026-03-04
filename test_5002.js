const axios = require('axios');

async function test() {
  try {
    const health = await axios.get('http://localhost:5002/api/health');
    console.log('Health:', health.data);
    
    const notifs = await axios.get('http://localhost:5002/api/test-notifications');
    console.log('Test Notifs:', notifs.data);
  } catch (error) {
    if (error.response) {
      console.log('Error Status:', error.response.status);
      console.log('Error Data:', error.response.data);
    } else {
      console.log('Error Message:', error.message);
    }
  }
}

test();
