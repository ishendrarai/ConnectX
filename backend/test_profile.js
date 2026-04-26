const axios = require('axios');

async function test() {
  try {
    // 1. Register a test user
    const regRes = await axios.post('http://localhost:5000/api/v1/auth/register', {
      name: 'Test User',
      username: 'test_user_' + Date.now(),
      email: 'test_' + Date.now() + '@example.com',
      password: 'Password123'
    });
    
    const token = regRes.data.data.accessToken;
    console.log('Registered, got token:', token.substring(0, 20) + '...');
    
    // 2. Update profile
    const updateRes = await axios.put('http://localhost:5000/api/v1/auth/me', {
      name: 'Alex Rivera',
      title: 'Digital Architect',
      coverImage: 'linear-gradient(135deg,#10b981,#84cc16)'
    }, {
      headers: { Authorization: 'Bearer ' + token }
    });
    
    console.log('Update Success:', updateRes.data);
  } catch (err) {
    if (err.response) {
      console.error('Update Failed:', JSON.stringify(err.response.data, null, 2));
    } else {
      console.error('Error:', err.message);
    }
  }
}

test();
