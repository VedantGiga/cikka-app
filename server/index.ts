import app from './app';
import { env } from './config/env';

const PORT = env.PORT;

app.listen(PORT, () => {
  console.log(`=================================`);
  console.log(`🚀 Cikka Backend Server Started!`);
  console.log(`📡 Listening on: http://localhost:${PORT}`);
  console.log(`🏥 Health Check: http://localhost:${PORT}/api/v1/health`);
  console.log(`⚙️ Environment:  ${env.NODE_ENV}`);
  console.log(`=================================`);
});
