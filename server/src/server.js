const path = require('node:path');

require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const requiredEnvironmentVariables = [
  'GEMINI_API_KEY',
  'QDRANT_URL',
  'QDRANT_API_KEY',
];
const missingEnvironmentVariables = requiredEnvironmentVariables.filter(
  (name) => !process.env[name],
);

if (missingEnvironmentVariables.length > 0) {
  throw new Error(`Missing required environment variables: ${missingEnvironmentVariables.join(', ')}`);
}

const app = require('./app');
const port = Number(process.env.PORT) || 3000;

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
