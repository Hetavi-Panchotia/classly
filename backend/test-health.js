const http = require('http');
const app = require('./server');

console.log('Testing Classly backend routes...');

// Mount dummy test server on ephemeral port
const server = app.listen(0, '127.0.0.1', () => {
  const port = server.address().port;
  console.log(`Test server running on port ${port}`);

  http.get(`http://127.0.0.1:${port}/api/health`, (res) => {
    let body = '';
    res.on('data', (chunk) => { body += chunk; });
    res.on('end', () => {
      console.log('Status code:', res.statusCode);
      console.log('Response body:', body);
      
      const parsed = JSON.parse(body);
      if (parsed.success && parsed.data.status === 'ok') {
        console.log('Health check test passed successfully!');
        server.close(() => {
          process.exit(0);
        });
      } else {
        console.error('Health check verification failed.');
        server.close(() => {
          process.exit(1);
        });
      }
    });
  }).on('error', (err) => {
    console.error('HTTP Request error:', err.message);
    server.close(() => {
      process.exit(1);
    });
  });
});

