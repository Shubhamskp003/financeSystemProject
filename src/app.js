require('dotenv').config();
require('./db/schema');
const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./swagger');
const authRoutes      = require('./routes/auth.routes');
const userRoutes      = require('./routes/users.routes');
const recordRoutes    = require('./routes/records.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const app = express();
app.use(cors());
app.use(express.json());
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.use('/api/auth',      authRoutes);
app.use('/api/users',     userRoutes);
app.use('/api/records',   recordRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.get('/', (req, res) => res.json({
  status: 'Finance Dashboard API running',
  docs: 'http://localhost:3000/api-docs'
}));
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong' });
});
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log('Server running at http://localhost:'+PORT);
  console.log('API Docs at http://localhost:'+PORT+'/api-docs');
});
