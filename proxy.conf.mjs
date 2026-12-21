export default {
  '/api': {
    target: `http://127.0.0.1:${process.env['BE_PORT'] ?? 8000}`,
    secure: false,
  },
};
