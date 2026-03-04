const axios = require('axios');

async function test() {
  try {
    const res = await axios.get('http://localhost:5001/api/test-notifications');
    console.log('Response:', res.data);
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
