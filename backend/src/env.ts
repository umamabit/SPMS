// Load backend/.env before anything reads process.env (Node 21.7+ built-in, no dotenv needed).
try {
  process.loadEnvFile();
} catch {
  // no .env file: rely on the real environment
}
